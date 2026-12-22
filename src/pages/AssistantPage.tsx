import * as React from 'react'
import { Bot, Send, ShieldCheck, Sparkles, Trash2 } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { useWallet } from '@/context/WalletContext'
import { SUGGESTED_QUESTIONS } from '@/lib/assistantEngine'

export function AssistantPage() {
  const { state, askAssistant, clearAssistantHistory } = useWallet()
  const [input, setInput] = React.useState('')
  const [loading, setLoading] = React.useState(false)
  const bottomRef = React.useRef<HTMLDivElement>(null)

  React.useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [state.assistantMessages.length])

  const send = async (text: string) => {
    if (!text.trim() || loading) return
    setLoading(true)
    setInput('')
    await askAssistant(text)
    setLoading(false)
  }

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[#0B1F3A]">
            AI Financial Assistant
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Data-retrieval assistant grounded strictly in your WalletWise records.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="success">
            <ShieldCheck className="h-3 w-3" />
            {state.settings.aiMode === 'optional-llm'
              ? 'Optional LLM + Local Fallback'
              : 'Local Rule Engine (Zero API Key)'}
          </Badge>
          <Button size="sm" variant="outline" onClick={clearAssistantHistory}>
            <Trash2 className="h-3.5 w-3.5" />
            Clear
          </Button>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Suggested Prompts Sidebar */}
        <Card className="h-fit p-5 lg:col-span-4">
          <div className="flex items-center gap-2 text-sm font-bold text-[#0B1F3A]">
            <Sparkles className="h-4 w-4 text-[#0070E0]" />
            Try Asking
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Every answer is computed directly from your live transactions, bills, pockets, and
            refund cases. Never invents data.
          </p>
          <div className="mt-4 flex flex-col gap-2">
            {SUGGESTED_QUESTIONS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => void send(q)}
                className="rounded-xl border border-slate-200 bg-[#F8FBFF] px-3.5 py-2.5 text-left text-xs font-semibold text-[#0058B3] transition-colors hover:border-[#0070E0] hover:bg-[#EBF4FC]"
              >
                {q}
              </button>
            ))}
          </div>
        </Card>

        {/* Conversation Panel */}
        <Card className="flex h-[560px] flex-col overflow-hidden lg:col-span-8">
          <div className="flex items-center justify-between border-b border-slate-100 bg-[#002970] px-5 py-3.5 text-white">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/15">
                <Bot className="h-4 w-4 text-[#5FD3FF]" />
              </div>
              <div>
                <p className="text-sm font-bold">WalletWise Analyst</p>
                <p className="text-[11px] text-sky-200">
                  Connected to {state.transactions.length} transactions &amp; {state.refundCases.length} refund cases
                </p>
              </div>
            </div>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto bg-[#F4F8FC] p-5">
            {state.assistantMessages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-line ${
                    msg.role === 'user'
                      ? 'bg-[#0070E0] text-white shadow-sm'
                      : 'border border-slate-200 bg-white text-[#0B1F3A] shadow-sm'
                  }`}
                >
                  {msg.content.replace(/\*\*/g, '')}
                  {msg.highlights && msg.highlights.length > 0 && (
                    <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                      {msg.highlights.map((h) => (
                        <div
                          key={h.label}
                          className="rounded-xl border border-slate-100 bg-[#F4F8FC] px-3 py-2"
                        >
                          <p className="text-[10px] font-medium text-slate-500">{h.label}</p>
                          <p className="mt-0.5 text-xs font-extrabold text-[#002970] tabular-nums">
                            {h.value}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                  {msg.sourceLabel && (
                    <p className="mt-2 text-[10px] font-semibold text-slate-400">
                      {msg.sourceLabel}
                    </p>
                  )}
                </div>
              </div>
            ))}
            <div ref={bottomRef} />
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault()
              void send(input)
            }}
            className="flex items-center gap-2.5 border-t border-slate-100 bg-white p-4"
          >
            <Input
              id="assistant-input"
              placeholder="Ask e.g. 'How much did I spend on food?' or 'Which refund is pending?'"
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
            <Button type="submit" disabled={!input.trim() || loading}>
              <Send className="h-4 w-4" />
              Ask
            </Button>
          </form>
        </Card>
      </div>
    </div>
  )
}
