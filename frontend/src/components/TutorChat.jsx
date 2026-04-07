import React, { useMemo, useRef, useState } from 'react'
import { askTutor } from '../services/api'

function Spinner() {
  return <div className="h-5 w-5 animate-spin rounded-full border-2 border-white/25 border-t-orange-400" />
}

export default function TutorChat() {
  const [message, setMessage] = useState('Explain the difference between speed and velocity with examples.')
  const [chatHistory, setChatHistory] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const scrollRef = useRef(null)

  const visibleMessages = useMemo(() => chatHistory, [chatHistory])

  const handleSend = async (event) => {
    event.preventDefault()
    const trimmed = message.trim()
    if (!trimmed || loading) {
      return
    }

    setLoading(true)
    setError('')

    const nextHistory = [...chatHistory, { role: 'user', content: trimmed }]
    setChatHistory(nextHistory)
    setMessage('')

    try {
      const data = await askTutor({
        question: trimmed,
        chat_history: nextHistory,
      })
      setChatHistory((current) => [...current, { role: 'assistant', content: data.answer }])
      requestAnimationFrame(() => {
        scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' })
      })
    } catch (err) {
      setError(err?.response?.data?.error || err.message || 'Failed to get tutor response')
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="space-y-6 rounded-3xl border border-white/10 bg-white/5 p-6 shadow-2xl backdrop-blur-xl">
      <div>
        <p className="text-sm font-semibold text-orange-300">AI Doubt Solver</p>
        <h2 className="mt-1 text-2xl font-bold text-white">Chat with a patient tutor</h2>
        <p className="mt-2 max-w-2xl text-sm text-slate-300">
          Ask any school or college question and keep the full conversation history in one thread.
        </p>
      </div>

      <div ref={scrollRef} className="max-h-[32rem] space-y-4 overflow-y-auto rounded-2xl border border-white/10 bg-slate-950/40 p-4 scrollbar-thin">
        {visibleMessages.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/10 bg-white/5 p-6 text-sm text-slate-300">
            Start a conversation to see the tutor explain concepts step by step.
          </div>
        ) : (
          visibleMessages.map((entry, index) => (
            <div key={`${entry.role}-${index}`} className={`flex ${entry.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-6 shadow-lg ${
                  entry.role === 'user'
                    ? 'bg-orange-500 text-white'
                    : 'border border-white/10 bg-white/5 text-slate-100'
                }`}
              >
                <div className="mb-1 text-[10px] uppercase tracking-[0.28em] opacity-70">
                  {entry.role === 'user' ? 'Student' : 'Tutor'}
                </div>
                <p className="whitespace-pre-wrap">{entry.content}</p>
              </div>
            </div>
          ))
        )}
      </div>

      {error && <div className="rounded-2xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">{error}</div>}

      <form onSubmit={handleSend} className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-slate-950/40 p-4 lg:flex-row">
        <textarea
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          rows="3"
          className="flex-1 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-white outline-none transition focus:border-orange-400/50"
          placeholder="Ask your doubt here"
        />
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-orange-500 px-5 py-3 font-semibold text-white transition hover:bg-orange-400 disabled:cursor-not-allowed disabled:opacity-70 lg:self-end"
        >
          {loading && <Spinner />}
          Send
        </button>
      </form>
    </section>
  )
}
