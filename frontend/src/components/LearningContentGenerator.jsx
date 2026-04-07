import React, { useState } from 'react'
import { generateLearningContent } from '../services/api'

function Spinner() {
  return <div className="h-5 w-5 animate-spin rounded-full border-2 border-white/25 border-t-orange-400" />
}

function renderList(items) {
  if (!Array.isArray(items) || items.length === 0) {
    return <p className="text-sm text-slate-300">No items provided.</p>
  }

  return (
    <ul className="space-y-2 text-sm text-slate-200">
      {items.map((item, index) => (
        <li key={`${item}-${index}`} className="rounded-xl border border-white/10 bg-white/5 px-3 py-2">
          {item}
        </li>
      ))}
    </ul>
  )
}

function LevelBlock({ title, data }) {
  return (
    <article className="space-y-4 rounded-2xl border border-white/10 bg-slate-950/50 p-4">
      <h3 className="text-lg font-semibold text-white">{title}</h3>
      <p className="text-sm leading-6 text-slate-200">{data?.explanation || 'No explanation generated.'}</p>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-2">
          <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Key Concepts</p>
          {renderList(data?.key_concepts)}
        </div>
        <div className="space-y-2">
          <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Examples</p>
          {renderList(data?.examples)}
        </div>
      </div>

      <div className="space-y-2">
        <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Use Cases</p>
        {renderList(data?.use_cases)}
      </div>

      <div className="rounded-xl border border-white/10 bg-white/5 p-3 text-sm text-slate-200">
        <span className="font-semibold text-white">Summary:</span> {data?.summary || 'No summary generated.'}
      </div>
    </article>
  )
}

export default function LearningContentGenerator() {
  const [topic, setTopic] = useState('Machine Learning')
  const [includePractice, setIncludePractice] = useState(true)
  const [numPracticeQuestions, setNumPracticeQuestions] = useState(5)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [content, setContent] = useState(null)

  const handleGenerate = async (event) => {
    event.preventDefault()
    setLoading(true)
    setError('')
    setContent(null)

    try {
      const data = await generateLearningContent({
        topic,
        include_practice_questions: includePractice,
        num_practice_questions: Number(numPracticeQuestions),
      })
      setContent(data.learning_content ?? data)
    } catch (err) {
      setError(err?.response?.data?.error || err.message || 'Failed to generate learning content')
    } finally {
      setLoading(false)
    }
  }

  const levels = content?.content || {}
  const practiceQuestions = Array.isArray(content?.practice_questions) ? content.practice_questions : []

  return (
    <section className="space-y-6 rounded-3xl border border-white/10 bg-white/5 p-6 shadow-2xl backdrop-blur-xl">
      <div>
        <p className="text-sm font-semibold text-orange-300">Study Content Generation</p>
        <h2 className="mt-1 text-2xl font-bold text-white">Build structured content from beginner to advanced</h2>
        <p className="mt-2 max-w-3xl text-sm text-slate-300">
          Generate complete topic notes with explanations, examples, use cases, concept summaries, and optional practice questions.
        </p>
      </div>

      <form onSubmit={handleGenerate} className="grid gap-4 rounded-2xl border border-white/10 bg-slate-950/40 p-5 lg:grid-cols-4">
        <label className="space-y-2 lg:col-span-2">
          <span className="text-xs uppercase tracking-[0.2em] text-slate-400">Topic</span>
          <input
            value={topic}
            onChange={(event) => setTopic(event.target.value)}
            className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-white outline-none transition focus:border-orange-400/50"
            placeholder="Enter topic"
          />
        </label>

        <label className="space-y-2">
          <span className="text-xs uppercase tracking-[0.2em] text-slate-400">Practice Questions</span>
          <select
            value={includePractice ? 'yes' : 'no'}
            onChange={(event) => setIncludePractice(event.target.value === 'yes')}
            className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-white outline-none transition focus:border-orange-400/50"
          >
            <option value="yes" className="bg-slate-950">
              Yes
            </option>
            <option value="no" className="bg-slate-950">
              No
            </option>
          </select>
        </label>

        <label className="space-y-2">
          <span className="text-xs uppercase tracking-[0.2em] text-slate-400">Count</span>
          <input
            type="number"
            min="1"
            max="15"
            value={numPracticeQuestions}
            onChange={(event) => setNumPracticeQuestions(event.target.value)}
            className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-white outline-none transition focus:border-orange-400/50"
          />
        </label>

        <div className="lg:col-span-4">
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-5 py-3 font-semibold text-white transition hover:bg-orange-400 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {loading && <Spinner />}
            Generate Learning Path
          </button>
        </div>
      </form>

      {error && <div className="rounded-2xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">{error}</div>}

      {content && (
        <div className="space-y-5">
          <div className="rounded-2xl border border-white/10 bg-slate-950/50 p-4">
            <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Topic Summary</p>
            <p className="mt-2 text-sm leading-6 text-slate-200">{content.overall_summary || 'No overall summary generated.'}</p>
          </div>

          <div className="grid gap-4">
            <LevelBlock title="Beginner" data={levels.beginner} />
            <LevelBlock title="Intermediate" data={levels.intermediate} />
            <LevelBlock title="Advanced" data={levels.advanced} />
          </div>

          {includePractice && (
            <div className="space-y-4 rounded-2xl border border-white/10 bg-slate-950/50 p-4">
              <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Practice Questions</p>
              {practiceQuestions.length > 0 ? (
                practiceQuestions.map((item, index) => (
                  <article key={`${item.question}-${index}`} className="rounded-xl border border-white/10 bg-white/5 p-4">
                    <p className="text-sm font-semibold text-white">
                      {index + 1}. {item.question}
                    </p>
                    <p className="mt-2 text-xs text-slate-400">Subtopic: {item.subtopic || 'General'}</p>
                    <p className="mt-2 text-sm text-slate-200">
                      <span className="font-semibold text-white">Answer:</span> {item.correct_answer || 'Not provided'}
                    </p>
                    <p className="mt-2 text-sm text-slate-300">
                      <span className="font-semibold text-white">Explanation:</span> {item.explanation || 'Not provided'}
                    </p>
                  </article>
                ))
              ) : (
                <p className="text-sm text-slate-300">No practice questions were returned.</p>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  )
}
