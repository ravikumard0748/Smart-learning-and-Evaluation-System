import React from 'react'

export default function Navbar() {
  return (
    <header className="rounded-3xl border border-white/10 bg-white/5 px-6 py-5 shadow-glow backdrop-blur-xl">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.35em] text-orange-300/90">
            AI Learning Suite
          </p>
          <h1 className="mt-2 text-2xl font-bold text-white sm:text-3xl">
            Smart Learning and Automated Evaluation System
          </h1>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-300">
            One AI tutor platform to generate study content, run topic-based tests, detect weak areas, track progress, and guide continuous improvement.
          </p>
        </div>

        <div className="flex items-center gap-3 self-start rounded-full border border-orange-400/25 bg-orange-400/10 px-4 py-2 text-sm text-orange-100">
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 shadow-[0_0_18px_rgba(52,211,153,0.8)]" />
          Live AI assistant ready
        </div>
      </div>
    </header>
  )
}
