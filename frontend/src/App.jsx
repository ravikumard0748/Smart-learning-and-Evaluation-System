import React from 'react'
import { BrowserRouter, Navigate, NavLink, Route, Routes } from 'react-router-dom'
import Navbar from './components/Navbar'
import QuizGenerator from './components/QuizGenerator'
import AnswerEvaluator from './components/AnswerEvaluator'
import StudyPlanGenerator from './components/StudyPlanGenerator'
import TutorChat from './components/TutorChat'
import PerformanceDashboard from './components/PerformanceDashboard'
import LearningContentGenerator from './components/LearningContentGenerator'
import DocumentLearningRag from './components/DocumentLearningRag'

const navItems = [
  { label: 'Learning Platform', path: '/learning-content' },
  { label: 'Document Learning + RAG', path: '/document-rag' },
  { label: 'Quiz Generator', path: '/quiz' },
  { label: 'Answer Evaluator', path: '/evaluate' },
  { label: 'Study Plan', path: '/study-plan' },
  { label: 'Tutor Chat', path: '/tutor' },
  { label: 'Performance Dashboard', path: '/performance' },
]

function Shell({ children }) {
  return (
    <div className="min-h-screen text-slate-100">
      <div className="mx-auto flex min-h-screen w-full max-w-[1600px] gap-6 p-4 lg:p-6">
        <aside className="hidden w-72 shrink-0 lg:block">
          <div className="sticky top-6 space-y-4">
            <div className="rounded-3xl border border-white/10 bg-white/5 p-4 backdrop-blur-xl">
              <p className="text-xs uppercase tracking-[0.35em] text-slate-400">Navigation</p>
              <nav className="mt-4 space-y-2">
                {navItems.map((item) => (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    className={({ isActive }) =>
                      [
                        'block rounded-2xl px-4 py-3 text-sm font-medium transition',
                        isActive
                          ? 'bg-orange-500 text-white shadow-lg shadow-orange-500/20'
                          : 'border border-white/10 bg-slate-950/40 text-slate-200 hover:border-orange-400/40 hover:bg-white/5',
                      ].join(' ')
                    }
                  >
                    {item.label}
                  </NavLink>
                ))}
              </nav>
            </div>
            <div className="rounded-3xl border border-white/10 bg-gradient-to-br from-orange-500/20 to-slate-950/60 p-4 shadow-glow backdrop-blur-xl">
              <p className="text-xs uppercase tracking-[0.35em] text-orange-200/80">System Status</p>
              <p className="mt-3 text-sm leading-6 text-slate-100">
                Flask backend, LangChain engine, and React client are wired for quiz generation, tutoring, and performance analytics.
              </p>
            </div>
          </div>
        </aside>

        <main className="flex min-w-0 flex-1 flex-col gap-6">
          <Navbar />
          <div className="lg:hidden rounded-3xl border border-white/10 bg-white/5 p-4 backdrop-blur-xl">
            <nav className="flex gap-2 overflow-x-auto pb-1 scrollbar-thin">
              {navItems.map((item) => (
                <NavLink
                  key={item.path}
                  to={item.path}
                  className={({ isActive }) =>
                    [
                      'whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium transition',
                      isActive
                        ? 'bg-orange-500 text-white'
                        : 'border border-white/10 bg-slate-950/40 text-slate-200',
                    ].join(' ')
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </div>
          <div className="min-w-0">{children}</div>
        </main>
      </div>
    </div>
  )
}

export default function App() {
  return (
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <Shell>
        <Routes>
          <Route path="/" element={<Navigate to="/learning-content" replace />} />
          <Route path="/learning-content" element={<LearningContentGenerator />} />
          <Route path="/document-rag" element={<DocumentLearningRag />} />
          <Route path="/quiz" element={<QuizGenerator />} />
          <Route path="/evaluate" element={<AnswerEvaluator />} />
          <Route path="/study-plan" element={<StudyPlanGenerator />} />
          <Route path="/tutor" element={<TutorChat />} />
          <Route path="/performance" element={<PerformanceDashboard />} />
          <Route path="*" element={<Navigate to="/learning-content" replace />} />
        </Routes>
      </Shell>
    </BrowserRouter>
  )
}
