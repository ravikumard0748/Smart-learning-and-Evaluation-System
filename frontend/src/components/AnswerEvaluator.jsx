import React, { useState } from 'react'
import { evaluateAnswer } from '../services/api'

function Spinner() {
  return <div className="h-5 w-5 animate-spin rounded-full border-2 border-white/25 border-t-orange-400" />
}

export default function AnswerEvaluator() {
  const [question, setQuestion] = useState('What is the capital of France?')
  const [studentAnswer, setStudentAnswer] = useState('Paris')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)

  const handleEvaluate = async (event) => {
    event.preventDefault()
    setLoading(true)
    setError('')
    setResult(null)

    try {
      const data = await evaluateAnswer({ question, student_answer: studentAnswer })
      setResult(data)
    } catch (err) {
      setError(err?.response?.data?.error || err.message || 'Failed to evaluate answer')
    } finally {
      setLoading(false)
    }
  }

  const score = Number(result?.score ?? 0)
  const scoreWidth = Math.max(0, Math.min(100, score * 10))

  return (
    <section className="space-y-6 rounded-3xl border border-white/10 bg-white/5 p-6 shadow-2xl backdrop-blur-xl">
      <div>
        <p className="text-sm font-semibold text-orange-300">Automated Answer Evaluator</p>
        <h2 className="mt-1 text-2xl font-bold text-white">Review a student response with AI feedback</h2>
        <p className="mt-2 max-w-2xl text-sm text-slate-300">
          Submit a question and a response to get a fair score, direct feedback, and the correct explanation.
        </p>
      </div>

      <form onSubmit={handleEvaluate} className="space-y-4 rounded-2xl border border-white/10 bg-slate-950/40 p-5">
        <label className="space-y-2 block">
          <span className="text-xs uppercase tracking-[0.2em] text-slate-400">Question</span>
          <textarea
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            rows="4"
            className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-white outline-none transition focus:border-orange-400/50"
            placeholder="Enter the question"
          />
        </label>

        <label className="space-y-2 block">
          <span className="text-xs uppercase tracking-[0.2em] text-slate-400">Student Answer</span>
          <textarea
            value={studentAnswer}
            onChange={(event) => setStudentAnswer(event.target.value)}
            rows="4"
            className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-white outline-none transition focus:border-orange-400/50"
            placeholder="Enter the student's answer"
          />
        </label>

        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-5 py-3 font-semibold text-white transition hover:bg-orange-400 disabled:cursor-not-allowed disabled:opacity-70"
        >
          {loading && <Spinner />}
          Evaluate Answer
        </button>
      </form>

      {error && <div className="rounded-2xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">{error}</div>}

      {result && (
        <div className="space-y-5 rounded-2xl border border-emerald-400/20 bg-emerald-400/10 p-5">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-emerald-200/70">Grade</p>
              <p className="mt-1 text-4xl font-bold text-white">{result.grade || 'N/A'}</p>
            </div>
            <div className="w-full md:max-w-md">
              <div className="mb-2 flex items-center justify-between text-sm text-slate-200">
                <span>Score</span>
                <span>{score}/10</span>
              </div>
              <div className="h-3 overflow-hidden rounded-full bg-slate-800">
                <div className="h-full rounded-full bg-gradient-to-r from-orange-500 to-emerald-400" style={{ width: `${scoreWidth}%` }} />
              </div>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-white/10 bg-slate-950/50 p-4">
              <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Feedback</p>
              <p className="mt-2 text-sm leading-6 text-slate-200">{result.feedback || 'No feedback returned.'}</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-slate-950/50 p-4">
              <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Correct Explanation</p>
              <p className="mt-2 text-sm leading-6 text-slate-200">{result.correct_explanation || 'No explanation returned.'}</p>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
