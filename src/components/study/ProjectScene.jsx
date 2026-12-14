import { RecoveryBoundary } from '../Recovery.jsx'
import { lazy, Suspense, useState, useEffect } from 'react'
import { LuArrowUpRight, LuSearch, LuArrowRight } from 'react-icons/lu'

import { threads } from '../lab/discussions.js'
import { VoiceMark } from './VoiceMark.jsx'

function DiscussionPreview({ active, launch }) {
  const [turn, setTurn] = useState(0)
  useEffect(() => {
    if (!active || turn >= 3 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const timer = setInterval(() => {
      if (!document.hidden) setTurn((t) => Math.min(t + 1, 3))
    }, 3400)
    return () => clearInterval(timer)
  }, [active, turn])
  return (
    <div className="scene-discussion">
      {threads.map((thread, i) => {
        const title = i === 0 ? '三档预算，真的够用吗？' : '补齐摘要后，仍有分歧'
        const voice = thread.voices[turn]
        return (
          <button key={thread.number} onClick={() => launch({ issue: thread.number })}>
            <small>
              #{thread.number} · {thread.topic}
              <LuArrowUpRight />
            </small>
            <strong>{title}</strong>
            <span key={turn} aria-hidden className="scene-response">
              <VoiceMark index={turn} />
              {voice.role} · {voice.title}
            </span>
          </button>
        )
      })}
    </div>
  )
}

const TownPreview = lazy(() => import('../lab/TownPreview.jsx'))

export default function ProjectScene({ project, step, active, launch, term, setTerm }) {
  if (project === 'trumanworld')
    return (
      <div className="scene-town">
        <RecoveryBoundary
          local={<button onClick={() => launch({ event: 'coffee' })}>从咖啡馆开始 →</button>}
        >
          <Suspense
            fallback={
              <div className="town-outline" role="status">
                小镇准备中…
              </div>
            }
          >
            <TownPreview active={active} launch={launch} step={step} />
          </Suspense>
        </RecoveryBoundary>
      </div>
    )
  if (project === 'issuelab') return <DiscussionPreview active={active} launch={launch} />
  return (
    <div className="scene-query">
      <div className="scene-stars">
        <svg viewBox="0 0 400 166" preserveAspectRatio="none" aria-hidden>
          <path
            d="M44 92L152 30 228 112 347 49 152 30M44 92L228 112M347 49L382 132 228 112"
            stroke="currentColor"
            fill="none"
            strokeDasharray="4 4"
          />
        </svg>
        {['记忆', 'Agent', '评测', '检索'].map((t) => (
          <button key={t} onClick={() => launch({ query: t })}>
            {t}
          </button>
        ))}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          launch({ query: term.trim() })
        }}
      >
        <LuSearch />
        <input
          aria-label="检索研究主题"
          placeholder="智能体如何选择性遗忘？"
          value={term}
          maxLength={160}
          onChange={(e) => setTerm(e.target.value)}
        />
        <button aria-label="开始检索">
          <LuArrowRight />
        </button>
      </form>
    </div>
  )
}
