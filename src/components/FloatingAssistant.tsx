import * as React from 'react'
import { Bot, Send, Sparkles, Trash2, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useWallet } from '@/context/WalletContext'
import { SUGGESTED_QUESTIONS } from '@/lib/assistantEngine'

export function FloatingAssistant() {
  const [open, setOpen] = React.useState(false)
  const [input, setInput] = React.useState('')
  const [sending, setSending] = React.useState(false)
  const { state, askAssistant, clearAssistantHistory } = useWallet()
  const scrollRef = React.useRef<HTMLDivElement>(null)

  React.useEffect(() => {
    if (open && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [open, state.assistantMessages.length])

  const send = async (text: string) => {
    if (!text.trim() || sending) return
    setSending(true)
    setInput('')
    await askAssistant(text)
    setSending(false)
  }

  return (
    <>
      <button
        id="floating-ai-btn"
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open AI Financial Assistant"
        className="fixed bottom-5 right-5 z-40 flex items-center gap-2 rounded-full bg-[#002970] px-4 py-3 text-sm font-semibold text-white shadow-xl shadow-[#002970]/25 transition-all hover:-translate-y-0.5 hover:bg-[#0070E0]"
      >
        <Sparkles className="h-4 w-4 text-[#5FD3FF]" />
        <span className="hidden sm:inline">Ask WalletWise AI</span>
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-[#061426]/35 backdrop-blur-[1px]"
            onClick={() => setOpen(false)}
          />
          <aside className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-slate-200 bg-white shadow-2xl animate-drawer-in">
            <div className="flex items-center justify-between border-b border-slate-100 bg-[#002970] px-5 py-4 text-white">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15">
                  <Bot className="h-5 w-5 text-[#5FD3FF]" />
                </div>
                <div>
                  <h2 className="text-sm font-bold">WalletWise AI Assistant</h2>
                  <p className="text-[11px] text-sky-200">
                    Grounded in your live demo records
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={clearAssistantHistory}
                  title="Clear chat"
                  className="rounded-lg p-1.5 text-sky-200 hover:bg-white/10 hover:text-white"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close AI Assistant"
                  className="rounded-lg p-1.5 text-sky-200 hover:bg-white/10 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div
              ref={scrollRef}
              className="flex-1 space-y-3 overflow-y-auto bg-[#F4F8FC] p-4"
            >
              {state.assistantMessages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-line ${
                      msg.role === 'user'
                        ? 'bg-[#0070E0] text-white'
                        : 'border border-slate-200 bg-white text-[#0B1F3A] shadow-sm'
                    }`}
                  >
                    {msg.content.replace(/\*\*/g, '')}
                    {msg.highlights && msg.highlights.length > 0 && (
                      <div className="mt-2.5 grid grid-cols-2 gap-1.5">
                        {msg.highlights.map((h) => (
                          <div
                            key={h.label}
                            className="rounded-lg bg-[#F4F8FC] px-2.5 py-1.5"
                          >
                            <div className="text-[10px] font-medium text-slate-500">
                              {h.label}
                            </div>
                            <div className="text-xs font-bold text-[#002970] tabular-nums">
                              {h.value}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                    {msg.sourceLabel && (
                      <p className="mt-2 text-[10px] font-medium text-slate-400">
                        {msg.sourceLabel}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="border-t border-slate-100 bg-white p-3">
              <div className="mb-2.5 flex gap-1.5 overflow-x-auto pb-1">
                {SUGGESTED_QUESTIONS.slice(0, 4).map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => void send(q)}
                    className="shrink-0 rounded-full border border-sky-200 bg-[#EBF4FC] px-2.5 py-1 text-[11px] font-semibold text-[#0058B3] hover:bg-[#DCEBFA]"
                  >
                    {q}
                  </button>
                ))}
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  void send(input)
                }}
                className="flex items-center gap-2"
              >
                <Input
                  placeholder="Ask about spending, refunds, bills..."
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                />
                <Button type="submit" size="icon" disabled={!input.trim() || sending}>
                  <Send className="h-4 w-4" />
                </Button>
              </form>
            </div>
          </aside>
        </div>
      )}
    </>
  )
}
