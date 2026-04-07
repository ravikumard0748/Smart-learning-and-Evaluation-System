import React, { useState } from 'react'
import { generateStudyPlan } from '../services/api'

function Spinner() {
  return <div className="h-5 w-5 animate-spin rounded-full border-2 border-white/25 border-t-orange-400" />
}

export default function StudyPlanGenerator() {
  const [subject, setSubject] = useState('Mathematics')
  const [weakTopics, setWeakTopics] = useState('Algebra, fractions, word problems')
  const [hoursPerDay, setHoursPerDay] = useState(2)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [plan, setPlan] = useState(null)

  const handleGenerate = async (event) => {
    event.preventDefault()
    setLoading(true)
    setError('')
    setPlan(null)

    try {
      const data = await generateStudyPlan({
        subject,
        weak_topics: weakTopics,
        hours_per_day: Number(hoursPerDay),
      })
      setPlan(data.study_plan ?? data)
    } catch (err) {
      setError(err?.response?.data?.error || err.message || 'Failed to generate study plan')
    } finally {
      setLoading(false)
    }
  }

  const days = Array.isArray(plan?.days) ? plan.days : []

  return (
    <section className="space-y-6 rounded-3xl border border-white/10 bg-white/5 p-6 shadow-2xl backdrop-blur-xl">
      <div>
        <p className="text-sm font-semibold text-orange-300">Personalized Study Plan</p>
        <h2 className="mt-1 text-2xl font-bold text-white">Get a 7-day learning roadmap</h2>
        <p className="mt-2 max-w-2xl text-sm text-slate-300">
          Tell the system what subject to focus on, what the student struggles with, and how much time is available.
        </p>
      </div>

      <form onSubmit={handleGenerate} className="grid gap-4 rounded-2xl border border-white/10 bg-slate-950/40 p-5 lg:grid-cols-3">
        <label className="space-y-2">
          <span className="text-xs uppercase tracking-[0.2em] text-slate-400">Subject</span>
          <input
            value={subject}
            onChange={(event) => setSubject(event.target.value)}
            className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-white outline-none transition focus:border-orange-400/50"
          />
        </label>

        <label className="space-y-2 lg:col-span-2">
          <span className="text-xs uppercase tracking-[0.2em] text-slate-400">Weak Topics</span>
          <input
            value={weakTopics}
            onChange={(event) => setWeakTopics(event.target.value)}
            className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-white outline-none transition focus:border-orange-400/50"
          />
        </label>

        <label className="space-y-2">
          <span className="text-xs uppercase tracking-[0.2em] text-slate-400">Hours Per Day</span>
          <input
            type="number"
            min="1"
            max="12"
            value={hoursPerDay}
            onChange={(event) => setHoursPerDay(event.target.value)}
            className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-white outline-none transition focus:border-orange-400/50"
          />
        </label>

        <div className="lg:col-span-3">
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-5 py-3 font-semibold text-white transition hover:bg-orange-400 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {loading && <Spinner />}
            Generate Study Plan
          </button>
        </div>
      </form>

      {error && <div className="rounded-2xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">{error}</div>}

      {plan && (
        <div className="space-y-5 rounded-2xl border border-white/10 bg-slate-950/50 p-5">
          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-xl border border-white/10 bg-white/5 p-4">
              <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Subject</p>
              <p className="mt-2 text-lg font-semibold text-white">{plan.subject ?? subject}</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 p-4">
              <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Weak Topics</p>
              <p className="mt-2 text-lg font-semibold text-white">{plan.weak_topics ?? weakTopics}</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 p-4">
              <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Hours Per Day</p>
              <p className="mt-2 text-lg font-semibold text-white">{plan.hours_per_day ?? hoursPerDay} hrs</p>
            </div>
          </div>

          {days.length > 0 ? (
            <div className="grid gap-4 lg:grid-cols-2">
              {days.map((day, index) => (
                <article key={`${day.day || 'day'}-${index}`} className="rounded-2xl border border-white/10 bg-white/5 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="text-lg font-semibold text-white">{day.day || `Day ${index + 1}`}</h3>
                    <span className="rounded-full bg-orange-400/15 px-3 py-1 text-xs font-semibold text-orange-200">
                      Focused Session
                    </span>
                  </div>
                  <p className="mt-3 text-sm text-slate-300">
                    <span className="font-semibold text-white">Focus:</span> {day.focus || 'Study target not provided.'}
                  </p>
                  <p className="mt-2 text-sm text-slate-300">
                    <span className="font-semibold text-white">Tasks:</span> {Array.isArray(day.tasks) ? day.tasks.join(', ') : day.tasks || 'No tasks returned.'}
                  </p>
                  <p className="mt-2 text-sm text-slate-300">
                    <span className="font-semibold text-white">Goal:</span> {day.goal || 'No goal returned.'}
                  </p>
                </article>
              ))}
            </div>
          ) : (
            <pre className="overflow-x-auto rounded-2xl border border-white/10 bg-slate-900/80 p-4 text-sm text-slate-200 scrollbar-thin">
              {JSON.stringify(plan, null, 2)}
            </pre>
          )}
        </div>
      )}
    </section>
  )
}
