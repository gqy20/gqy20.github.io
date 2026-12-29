import { msg } from '../../i18n/study.js'
import { usePreviewMotion } from "../../hooks/usePreviewMotion.js"
import { RecoveryBoundary } from '../Recovery.jsx'
import { lazy, Suspense, useState, useEffect } from 'react'
import { LuSearch, LuArrowRight } from 'react-icons/lu'

import { threads } from '../lab/discussions.js'
import { VoiceMark } from './VoiceMark.jsx'

function DiscussionPreview({ active, launch }) {
  const [turn, setTurn] = useState(0)
  const {visible, reduced} = usePreviewMotion()
  const [paused, pause] = useState(false)
  useEffect(() => {
    if (!active || turn >= 3 || paused || reduced || !visible) return
    const timer = setInterval(() => {
      setTurn((t) => Math.min(t + 1, 3))
    }, 3400)
    return () => clearInterval(timer)
  }, [active, turn, paused, reduced, visible])
  return (
    <div className="scene-discussion" onMouseEnter={() => pause(true)} onMouseLeave={() => pause(false)} onFocus={() => pause(true)} onBlur={() => pause(false)}>
      {threads.map((thread, i) => {
        const title = i === 0 ? msg('areThreeBudgetsEnough') : msg('abstractDisagreement')
        const voice = thread.voices[reduced ? 2 : turn]
        return (
          <button key={thread.number} onClick={() => launch({ issue: thread.number })}>
            <small>
              #{thread.number} · {thread.topic}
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

export default function ProjectScene({ project, active, launch, term, setTerm }) {
  if (project === 'trumanworld')
    return (
      <div className="scene-town">
        <RecoveryBoundary local={<></>}>
          <Suspense fallback={null}>
            <TownPreview active={active} launch={launch} />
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
        {[msg('memory'), 'Agent', msg('evaluation'), msg('retrieval')].map((t) => (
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
          aria-label={msg('searchResearchTopics')}
          placeholder={msg('topicPlaceholder')}
          value={term}
          maxLength={160}
          onChange={(e) => setTerm(e.target.value)}
        />
        <button aria-label={msg('search')}>
          <LuArrowRight />
        </button>
      </form>
    </div>
  )
}
