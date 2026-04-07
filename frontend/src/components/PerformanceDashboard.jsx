import React, { useMemo, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { getProgress } from '../services/api'

const COLORS = ['#f97316', '#fb923c', '#fdba74', '#f59e0b', '#facc15', '#38bdf8']

function Spinner() {
  return <div className="h-5 w-5 animate-spin rounded-full border-2 border-white/25 border-t-orange-400" />
}

export default function PerformanceDashboard() {
  const [topicFilter, setTopicFilter] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [progress, setProgress] = useState(null)

  const topicImprovement = useMemo(() => progress?.topic_improvement || [], [progress])
  const timeline = useMemo(
    () =>
      (progress?.timeline || []).map((entry, index) => ({
        test: index + 1,
        topic: entry.topic,
        score: Number(entry.score_percent) || 0,
      })),
    [progress],
  )

  const handleLoad = async (event) => {
    event.preventDefault()
    setLoading(true)
    setError('')

    try {
      const data = await getProgress(topicFilter.trim() || undefined)
      setProgress(data)
    } catch (err) {
      setError(err?.response?.data?.error || err.message || 'Failed to load progress data')
      setProgress(null)
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="space-y-6 rounded-3xl border border-white/10 bg-white/5 p-6 shadow-2xl backdrop-blur-xl">
      <div>
        <p className="text-sm font-semibold text-orange-300">User Progress Tracking</p>
        <h2 className="mt-1 text-2xl font-bold text-white">Analyze test history and improvement over time</h2>
        <p className="mt-2 max-w-2xl text-sm text-slate-300">
          Load saved test data to view trendlines, topic-wise improvement, and frequently weak areas based on actual quiz submissions.
        </p>
      </div>

      <form onSubmit={handleLoad} className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-slate-950/40 p-5 md:flex-row md:items-end">
        <label className="flex-1 space-y-2">
          <span className="text-xs uppercase tracking-[0.2em] text-slate-400">Optional Topic Filter</span>
          <input
            value={topicFilter}
            onChange={(event) => setTopicFilter(event.target.value)}
            className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-white outline-none transition focus:border-orange-400/50"
            placeholder="Example: Machine Learning"
          />
        </label>

        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-orange-500 px-5 py-3 font-semibold text-white transition hover:bg-orange-400 disabled:cursor-not-allowed disabled:opacity-70"
        >
          {loading && <Spinner />}
          Load Progress
        </button>
      </form>

      {error && <div className="rounded-2xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">{error}</div>}

      {progress?.summary && (
        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-white/10 bg-slate-950/40 p-4">
            <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Tests Taken</p>
            <p className="mt-2 text-3xl font-bold text-white">{progress.summary.tests_taken}</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-slate-950/40 p-4">
            <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Average Score</p>
            <p className="mt-2 text-3xl font-bold text-white">{progress.summary.average_score_percent}%</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-slate-950/40 p-4">
            <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Active Filter</p>
            <p className="mt-2 text-lg font-semibold text-white">{progress.summary.topic_filter || 'All Topics'}</p>
          </div>
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-2">
        <div className="rounded-2xl border border-white/10 bg-slate-950/40 p-5">
          <h3 className="text-lg font-semibold text-white">Score Trend by Test</h3>
          <div className="mt-4 h-80">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={timeline}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.16)" />
                <XAxis dataKey="test" stroke="#cbd5e1" tick={{ fill: '#cbd5e1', fontSize: 12 }} />
                <YAxis domain={[0, 100]} stroke="#cbd5e1" tick={{ fill: '#cbd5e1', fontSize: 12 }} />
                <Tooltip
                  contentStyle={{
                    background: '#0f172a',
                    border: '1px solid rgba(148,163,184,0.2)',
                    borderRadius: '12px',
                    color: '#e2e8f0',
                  }}
                />
                <Line type="monotone" dataKey="score" stroke="#fb923c" strokeWidth={3} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-slate-950/40 p-5">
          <h3 className="text-lg font-semibold text-white">Topic Improvement</h3>
          <div className="mt-4 h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topicImprovement}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.16)" />
                <XAxis dataKey="topic" stroke="#cbd5e1" tick={{ fill: '#cbd5e1', fontSize: 12 }} />
                <YAxis stroke="#cbd5e1" tick={{ fill: '#cbd5e1', fontSize: 12 }} />
                <Tooltip
                  contentStyle={{
                    background: '#0f172a',
                    border: '1px solid rgba(148,163,184,0.2)',
                    borderRadius: '12px',
                    color: '#e2e8f0',
                  }}
                />
                <Bar dataKey="improvement" radius={[10, 10, 0, 0]}>
                  {topicImprovement.map((entry, index) => (
                    <Cell key={`${entry.topic}-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-white/10 bg-slate-950/40 p-5">
        <h3 className="text-lg font-semibold text-white">Frequently Weak Areas</h3>
        {Array.isArray(progress?.frequent_weak_areas) && progress.frequent_weak_areas.length > 0 ? (
          <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {progress.frequent_weak_areas.map((item, index) => (
              <div key={`${item.subtopic}-${index}`} className="rounded-xl border border-white/10 bg-white/5 p-4">
                <p className="text-sm font-semibold text-white">{item.subtopic}</p>
                <p className="mt-2 text-sm text-slate-300">Detected in {item.occurrences} test(s)</p>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-3 text-sm text-slate-300">No weak areas recorded yet. Submit quizzes to build analytics.</p>
        )}
      </div>
    </section>
  )
}
