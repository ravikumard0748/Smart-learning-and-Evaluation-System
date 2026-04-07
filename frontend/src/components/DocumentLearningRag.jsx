import React, { useMemo, useState } from 'react'
import { askQuestionFromDocument, generateLearningFromDocument } from '../services/api'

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

export default function DocumentLearningRag() {
  const [topic, setTopic] = useState('Document Topic')
  const [documentText, setDocumentText] = useState('')
  const [includePractice, setIncludePractice] = useState(true)
  const [numPracticeQuestions, setNumPracticeQuestions] = useState(5)

  const [learnLoading, setLearnLoading] = useState(false)
  const [askLoading, setAskLoading] = useState(false)
  const [error, setError] = useState('')

  const [learningContent, setLearningContent] = useState(null)
  const [question, setQuestion] = useState('What are the main points in this document?')
  const [answer, setAnswer] = useState('')
  const [retrievedChunks, setRetrievedChunks] = useState([])

  const charCount = useMemo(() => documentText.length, [documentText])

  const handleFileUpload = async (event) => {
    const file = event.target.files?.[0]
    if (!file) {
      return
    }

    const allowedExtensions = ['txt', 'md', 'csv', 'json']
    const extension = file.name.split('.').pop()?.toLowerCase()

    if (!allowedExtensions.includes(extension || '')) {
      setError('Please upload a text-based file (.txt, .md, .csv, .json) or paste the document content.')
      return
    }

    try {
      setError('')
      const text = await file.text()
      setDocumentText(text)
    } catch (uploadError) {
      setError(uploadError?.message || 'Failed to read file')
    }
  }

  const handleGenerateFromDocument = async (event) => {
    event.preventDefault()
    setError('')
    setLearningContent(null)

    if (documentText.trim().length < 50) {
      setError('Please provide at least 50 characters of document content.')
      return
    }

    setLearnLoading(true)
    try {
      const data = await generateLearningFromDocument({
        topic,
        document_text: documentText,
        include_practice_questions: includePractice,
        num_practice_questions: Number(numPracticeQuestions),
      })
      setLearningContent(data.learning_content ?? data)
    } catch (requestError) {
      setError(requestError?.response?.data?.error || requestError?.message || 'Failed to generate document learning content')
    } finally {
      setLearnLoading(false)
    }
  }

  const handleAskDocument = async (event) => {
    event.preventDefault()
    setError('')

    if (documentText.trim().length < 50) {
      setError('Please provide at least 50 characters of document content before asking a question.')
      return
    }

    if (!question.trim()) {
      setError('Please enter a question for the document.')
      return
    }

    setAskLoading(true)
    setAnswer('')
    setRetrievedChunks([])

    try {
      const data = await askQuestionFromDocument({
        question,
        document_text: documentText,
      })
      setAnswer(data.answer || '')
      setRetrievedChunks(Array.isArray(data.retrieved_chunks) ? data.retrieved_chunks : [])
    } catch (requestError) {
      setError(requestError?.response?.data?.error || requestError?.message || 'Failed to answer from document')
    } finally {
      setAskLoading(false)
    }
  }

  const levels = learningContent?.content || {}
  const practiceQuestions = Array.isArray(learningContent?.practice_questions) ? learningContent.practice_questions : []

  return (
    <section className="space-y-6 rounded-3xl border border-white/10 bg-white/5 p-6 shadow-2xl backdrop-blur-xl">
      <div>
        <p className="text-sm font-semibold text-orange-300">Document Learning + RAG</p>
        <h2 className="mt-1 text-2xl font-bold text-white">Learn from your document and ask contextual questions</h2>
        <p className="mt-2 max-w-3xl text-sm text-slate-300">
          Upload or paste document text, generate structured study content, and ask questions answered from retrieved document chunks.
        </p>
      </div>

      <div className="space-y-3 rounded-2xl border border-white/10 bg-slate-950/40 p-5">
        <label className="space-y-2">
          <span className="text-xs uppercase tracking-[0.2em] text-slate-400">Upload document text file</span>
          <input
            type="file"
            accept=".txt,.md,.csv,.json"
            onChange={handleFileUpload}
            className="block w-full text-sm text-slate-300 file:mr-4 file:rounded-lg file:border-0 file:bg-orange-500 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white hover:file:bg-orange-400"
          />
        </label>

        <label className="space-y-2">
          <span className="text-xs uppercase tracking-[0.2em] text-slate-400">Or paste document content</span>
          <textarea
            rows="9"
            value={documentText}
            onChange={(event) => setDocumentText(event.target.value)}
            placeholder="Paste your document content here"
            className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-white outline-none transition focus:border-orange-400/50"
          />
        </label>
        <p className="text-xs text-slate-400">Characters: {charCount}</p>
      </div>

      {error && <div className="rounded-2xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">{error}</div>}

      <form onSubmit={handleGenerateFromDocument} className="grid gap-4 rounded-2xl border border-white/10 bg-slate-950/40 p-5 lg:grid-cols-4">
        <label className="space-y-2 lg:col-span-2">
          <span className="text-xs uppercase tracking-[0.2em] text-slate-400">Topic Label</span>
          <input
            value={topic}
            onChange={(event) => setTopic(event.target.value)}
            className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-white outline-none transition focus:border-orange-400/50"
            placeholder="Optional topic name"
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
            disabled={learnLoading}
            className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-5 py-3 font-semibold text-white transition hover:bg-orange-400 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {learnLoading && <Spinner />}
            Generate Learning From Document
          </button>
        </div>
      </form>

      <form onSubmit={handleAskDocument} className="space-y-3 rounded-2xl border border-white/10 bg-slate-950/40 p-5">
        <label className="space-y-2">
          <span className="text-xs uppercase tracking-[0.2em] text-slate-400">Ask from document (RAG)</span>
          <textarea
            rows="3"
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-white outline-none transition focus:border-orange-400/50"
            placeholder="Ask a question that should be answered from the uploaded document"
          />
        </label>

        <button
          type="submit"
          disabled={askLoading}
          className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-5 py-3 font-semibold text-white transition hover:bg-orange-400 disabled:cursor-not-allowed disabled:opacity-70"
        >
          {askLoading && <Spinner />}
          Ask Document
        </button>
      </form>

      {answer && (
        <div className="space-y-4 rounded-2xl border border-white/10 bg-slate-950/50 p-4">
          <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Document Answer</p>
          <p className="whitespace-pre-wrap text-sm leading-6 text-slate-200">{answer}</p>

          {retrievedChunks.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Retrieved Chunks</p>
              {retrievedChunks.map((chunk, index) => (
                <div key={`chunk-${index}`} className="rounded-xl border border-white/10 bg-white/5 p-3 text-xs text-slate-300">
                  <span className="font-semibold text-white">Chunk {index + 1}:</span> {chunk}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {learningContent && (
        <div className="space-y-5">
          <div className="rounded-2xl border border-white/10 bg-slate-950/50 p-4">
            <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Document Summary</p>
            <p className="mt-2 text-sm leading-6 text-slate-200">{learningContent.overall_summary || 'No overall summary generated.'}</p>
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
