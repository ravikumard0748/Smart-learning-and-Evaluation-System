import React, { useState } from 'react'
import { generateQuiz, submitTest } from '../services/api'

const difficulties = ['Easy', 'Medium', 'Hard']

function normalizeAnswer(value) {
  return String(value ?? '').trim().toLowerCase()
}

function Spinner() {
  return <div className="h-5 w-5 animate-spin rounded-full border-2 border-white/25 border-t-orange-400" />
}

export default function QuizGenerator() {
  const [topic, setTopic] = useState('Photosynthesis')
  const [difficulty, setDifficulty] = useState('Medium')
  const [numQuestions, setNumQuestions] = useState(5)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [questions, setQuestions] = useState([])
  const [answers, setAnswers] = useState({})
  const [submitted, setSubmitted] = useState(false)
  const [score, setScore] = useState(null)
  const [analysis, setAnalysis] = useState(null)

  const handleGenerate = async (event) => {
    event.preventDefault()
    setLoading(true)
    setError('')
    setSubmitted(false)
    setScore(null)
    setAnswers({})
    setAnalysis(null)

    try {
      const data = await generateQuiz({ topic, difficulty, num_questions: Number(numQuestions) })
      const quizQuestions = Array.isArray(data.questions) ? data.questions : []
      setQuestions(quizQuestions)
    } catch (err) {
      setError(err?.response?.data?.error || err.message || 'Failed to generate quiz')
      setQuestions([])
    } finally {
      setLoading(false)
    }
  }

  const handleSelect = (questionIndex, option) => {
    setAnswers((current) => ({
      ...current,
      [questionIndex]: option,
    }))
  }

  const handleSubmit = async () => {
    const correctCount = questions.reduce((total, question, index) => {
      const selected = normalizeAnswer(answers[index])
      const correct = normalizeAnswer(question.correct_answer)
      return total + (selected === correct ? 1 : 0)
    }, 0)

    setScore(correctCount)
    setSubmitted(true)

    try {
      const responses = questions.map((question, index) => ({
        question: question.question,
        topic: question.topic || topic,
        subtopic: question.subtopic || 'General',
        selected_answer: answers[index] || '',
        correct_answer: question.correct_answer,
        explanation: question.explanation,
      }))

      const data = await submitTest({
        topic,
        responses,
      })
      setAnalysis(data)
    } catch (err) {
      setAnalysis(null)
      setError(err?.response?.data?.error || err.message || 'Failed to analyze submitted quiz')
    }
  }

  const scorePercent = score === null || questions.length === 0 ? 0 : Math.round((score / questions.length) * 100)

  return (
    <section className="space-y-6 rounded-3xl border border-white/10 bg-white/5 p-6 shadow-2xl backdrop-blur-xl">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-sm font-semibold text-orange-300">Smart Quiz Generator</p>
          <h2 className="mt-1 text-2xl font-bold text-white">Create MCQs and score them instantly</h2>
          <p className="mt-2 max-w-2xl text-sm text-slate-300">
            Generate a focused quiz, answer the questions, and see your performance with explanations.
          </p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-slate-950/70 px-4 py-3 text-sm text-slate-300">
          {questions.length > 0 ? `${questions.length} questions loaded` : 'No quiz generated yet'}
        </div>
      </div>

      <form onSubmit={handleGenerate} className="grid gap-4 rounded-2xl border border-white/10 bg-slate-950/40 p-4 lg:grid-cols-4">
        <label className="space-y-2 lg:col-span-2">
          <span className="text-xs uppercase tracking-[0.2em] text-slate-400">Topic</span>
          <input
            value={topic}
            onChange={(event) => setTopic(event.target.value)}
            className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-white outline-none transition focus:border-orange-400/50"
            placeholder="Enter a topic"
          />
        </label>

        <label className="space-y-2">
          <span className="text-xs uppercase tracking-[0.2em] text-slate-400">Difficulty</span>
          <select
            value={difficulty}
            onChange={(event) => setDifficulty(event.target.value)}
            className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-white outline-none transition focus:border-orange-400/50"
          >
            {difficulties.map((level) => (
              <option key={level} value={level} className="bg-slate-950">
                {level}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-2">
          <span className="text-xs uppercase tracking-[0.2em] text-slate-400">Questions</span>
          <input
            type="number"
            min="1"
            max="10"
            value={numQuestions}
            onChange={(event) => setNumQuestions(event.target.value)}
            className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-white outline-none transition focus:border-orange-400/50"
          />
        </label>

        <div className="lg:col-span-4 flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-5 py-3 font-semibold text-white transition hover:bg-orange-400 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {loading && <Spinner />}
            Generate Quiz
          </button>
          {questions.length > 0 && (
            <button
              type="button"
              onClick={handleSubmit}
              className="rounded-xl border border-emerald-400/30 bg-emerald-400/10 px-5 py-3 font-semibold text-emerald-200 transition hover:bg-emerald-400/15"
            >
              Submit Answers
            </button>
          )}
        </div>
      </form>

      {error && <div className="rounded-2xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">{error}</div>}

      {score !== null && (
        <div className="grid gap-4 rounded-2xl border border-emerald-400/20 bg-emerald-400/10 p-5 md:grid-cols-3">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-emerald-200/70">Score</p>
            <p className="mt-2 text-3xl font-bold text-white">
              {score}/{questions.length}
            </p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-emerald-200/70">Accuracy</p>
            <p className="mt-2 text-3xl font-bold text-white">{scorePercent}%</p>
          </div>
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-slate-950/50 px-4 py-4 md:col-span-1">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Status</p>
              <p className="mt-1 text-sm text-slate-200">{submitted ? 'Answers evaluated' : 'In progress'}</p>
            </div>
            <div className="h-16 w-16 rounded-full border-4 border-emerald-400/30" style={{ borderTopColor: '#34d399' }}>
              <div className="flex h-full items-center justify-center text-sm font-bold text-white">{scorePercent}%</div>
            </div>
          </div>
        </div>
      )}

      {analysis && (
        <div className="space-y-4 rounded-2xl border border-orange-400/30 bg-orange-400/10 p-5">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-orange-200/80">Personalized Feedback</p>
            <p className="mt-2 text-sm leading-6 text-slate-100">{analysis.feedback || 'No feedback generated.'}</p>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-white/10 bg-slate-950/50 p-4">
              <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Weak Areas</p>
              {Array.isArray(analysis?.test_analysis?.weak_areas) && analysis.test_analysis.weak_areas.length > 0 ? (
                <ul className="mt-3 space-y-2 text-sm text-slate-200">
                  {analysis.test_analysis.weak_areas.map((item, index) => (
                    <li key={`${item.subtopic}-${index}`} className="rounded-xl border border-white/10 bg-white/5 px-3 py-2">
                      {item.subtopic}: {item.incorrect}/{item.total} incorrect ({item.accuracy}% accuracy)
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 text-sm text-slate-300">No weak areas detected in this test.</p>
              )}
            </div>

            <div className="rounded-xl border border-white/10 bg-slate-950/50 p-4">
              <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Adaptive Suggestions</p>
              <div className="mt-3 space-y-3 text-sm text-slate-200">
                <p>
                  <span className="font-semibold text-white">Revise:</span>{' '}
                  {Array.isArray(analysis?.adaptive_suggestions?.revise_topics)
                    ? analysis.adaptive_suggestions.revise_topics.join(', ')
                    : 'No revision topics suggested.'}
                </p>
                <p>
                  <span className="font-semibold text-white">Study Content:</span>{' '}
                  {Array.isArray(analysis?.adaptive_suggestions?.additional_study_content)
                    ? analysis.adaptive_suggestions.additional_study_content.join(' | ')
                    : 'No extra content suggested.'}
                </p>
                <p>
                  <span className="font-semibold text-white">Practice Plan:</span>{' '}
                  {Array.isArray(analysis?.adaptive_suggestions?.practice_questions_plan)
                    ? analysis.adaptive_suggestions.practice_questions_plan.join(' | ')
                    : 'No practice plan suggested.'}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {questions.length > 0 && (
        <div className="space-y-4">
          {questions.map((question, index) => (
            <article key={`${question.question}-${index}`} className="rounded-2xl border border-white/10 bg-slate-950/50 p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <h3 className="text-lg font-semibold text-white">
                  {index + 1}. {question.question}
                </h3>
                {submitted && (
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      normalizeAnswer(answers[index]) === normalizeAnswer(question.correct_answer)
                        ? 'bg-emerald-400/15 text-emerald-200'
                        : 'bg-rose-400/15 text-rose-200'
                    }`}
                  >
                    {normalizeAnswer(answers[index]) === normalizeAnswer(question.correct_answer) ? 'Correct' : 'Review'}
                  </span>
                )}
              </div>

              <div className="mt-4 grid gap-3 md:grid-cols-2">
                {question.options?.map((option, optionIndex) => {
                  const optionId = `${index}-${optionIndex}`
                  const isSelected = answers[index] === option
                  const isCorrect = submitted && normalizeAnswer(option) === normalizeAnswer(question.correct_answer)
                  const isWrongSelection = submitted && isSelected && !isCorrect

                  return (
                    <label
                      key={optionId}
                      className={`cursor-pointer rounded-xl border px-4 py-3 transition ${
                        isCorrect
                          ? 'border-emerald-400/50 bg-emerald-400/15'
                          : isWrongSelection
                          ? 'border-rose-400/50 bg-rose-400/15'
                          : 'border-white/10 bg-white/5 hover:border-orange-400/40'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <input
                          type="radio"
                          name={`question-${index}`}
                          checked={isSelected}
                          onChange={() => handleSelect(index, option)}
                          className="h-4 w-4 accent-orange-500"
                        />
                        <span className="text-sm text-slate-100">{option}</span>
                      </div>
                    </label>
                  )
                })}
              </div>

              {submitted && (
                <div className="mt-4 rounded-xl border border-white/10 bg-white/5 p-4 text-sm text-slate-300">
                  <p>
                    <span className="font-semibold text-white">Correct answer:</span> {question.correct_answer}
                  </p>
                  <p className="mt-2">
                    <span className="font-semibold text-white">Explanation:</span> {question.explanation}
                  </p>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  )
}
