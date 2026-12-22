/**
 * Optional Express API server for Paytm WalletWise.
 *
 * The frontend runs fully standalone using localStorage + local rule-based AI engines.
 * Start this server (`npm run server`) only if you want to connect an optional server-side
 * LLM API key without ever exposing secrets to the browser.
 */
import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'

dotenv.config()

const app = express()
const PORT = Number(process.env.PORT || 3001)

app.use(cors())
app.use(express.json({ limit: '1mb' }))

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'paytm-walletwise-api',
    mode: process.env.OPENAI_API_KEY || process.env.GEMINI_API_KEY ? 'llm-enabled' : 'local-rules-only',
    database: process.env.DATABASE_URL ? 'configured' : 'localStorage-demo',
  })
})

/**
 * Optional LLM proxy endpoint. Never returns mock/invented transactions.
 * Returns HTTP 501 when no API key is configured so the frontend falls back cleanly
 * to its deterministic local data-retrieval engine.
 */
app.post('/api/assistant', async (req, res) => {
  const { question, summaryContext } = req.body ?? {}
  if (!question || typeof question !== 'string') {
    return res.status(400).json({ error: 'Missing question string.' })
  }

  const openaiKey = process.env.OPENAI_API_KEY
  if (!openaiKey) {
    return res.status(501).json({
      error: 'No LLM API key configured on server; use frontend local rule engine.',
    })
  }

  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${openaiKey}`,
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
        temperature: 0.2,
        messages: [
          {
            role: 'system',
            content:
              'You are Paytm WalletWise AI Assistant, a careful fintech demo assistant. Only reference the provided summaryContext data. Never invent transactions, claim money is definitely lost, or give guaranteed investment advice. Format amounts in INR (₹).',
          },
          {
            role: 'user',
            content: `User Question: ${question}\n\nProvided Data Context:\n${JSON.stringify(summaryContext ?? {}, null, 2)}`,
          },
        ],
      }),
    })

    if (!response.ok) {
      return res.status(502).json({ error: 'Upstream LLM request failed.' })
    }
    const data = await response.json()
    const answer = data?.choices?.[0]?.message?.content
    if (!answer) {
      return res.status(502).json({ error: 'Empty response from LLM provider.' })
    }
    return res.json({ answer, source: 'Optional Backend LLM (Server-side Key)' })
  } catch {
    return res.status(500).json({ error: 'Failed to reach LLM provider.' })
  }
})

app.listen(PORT, () => {
  console.log(`Paytm WalletWise optional API listening on http://localhost:${PORT}`)
})
