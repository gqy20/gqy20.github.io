import { msg } from '../i18n/projects.js'
import { localPath } from '../i18n/routes.js'
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { LuPlay, LuPause, LuCheck, LuFileText, LuGitBranch, LuChartColumn, LuOrbit } from 'react-icons/lu'
import { usePreviewMotion } from '../hooks/usePreviewMotion.js'
import { useLaunchLab } from '../hooks/useLaunchLab.js'
import { ProjectLink } from './ProjectLinks.jsx'
import ProjectScene from './study/ProjectScene.jsx'
import GitCourseGraph from './GitCourseGraph.jsx'
import './study/ProjectScene.css'
import './JourneyPreview.css'

const CitationPreview = lazy(() => import('./lab/CitationPreview.jsx'))
const labs = { 'mcp-builder': 'article-mcp', collaboration: 'issuelab', 'agent-society': 'trumanworld' }

function Wave({ moving, reduced }) {
  const [index, choose] = useState(0)
  const [playing, toggle] = useState(true)
  const parts = [msg('title'), msg('keywords'), msg('abstract')]
  return (
    <div className="jp-wave">
      <div className="jp-page" aria-hidden="true">
        <LuFileText />
        <small>pub2tts</small>
        {parts.map((name, i) => (
          <i key={name} data-current={i === index} />
        ))}
      </div>
      <svg viewBox="0 0 460 150" aria-hidden="true" key={index}>
        {Array.from({ length: 82 }, (_, i) => {
          const x = i / 81
          const height =
            3 +
            Math.sin(Math.PI * x) ** 0.7 *
              (16 + 43 * Math.cos(i * 0.12 + index) ** 2) *
              (0.25 + 0.75 * Math.abs(Math.sin(i * 11.37 + index)))
          return (
            <path
              key={i}
              d={'M' + (7 + i * 5.5) + ' ' + (75 - height) + 'v' + 2 * height}
              style={{
                animationDelay: -i * 0.07 + 's',
                animationPlayState: playing && moving ? 'running' : 'paused',
              }}
            />
          )
        })}
      </svg>
      <div className="jp-picker">
        {!reduced && (
          <button aria-label={playing ? msg('pauseWaveform') : msg('playWaveform')} onClick={() => toggle(!playing)}>
            {playing ? <LuPause /> : <LuPlay />}
          </button>
        )}
        {parts.map((part, i) => (
          <button key={part} aria-pressed={index === i} onClick={() => choose(i)}>
            {part}
          </button>
        ))}
      </div>
    </div>
  )
}

function Agent({ moving }) {
  const [step, set] = useState(0)
  const [manual, pause] = useState(false)
  const actions = [msg('findRecords'), msg('selectPapers'), msg('saveFiles')]
  useEffect(() => {
    if (!moving || manual || step === 2) return
    const timeout = setTimeout(() => set(step + 1), 1900)
    return () => clearTimeout(timeout)
  }, [step, manual, moving])
  return (
    <div className="jp-agent">
      <div className="jp-prompt">
        <strong>~/papers</strong>　pdfget　<small>{msg('simulation')}</small>
      </div>
      <div className="jp-agent-body" key={step}>
        <span>{[msg('previewResults'), msg('previewSelection'), msg('previewFiles')][step]}</span>
        {['memory', 'retrieval', 'agents'].map((name, i) => (
          <div key={name}>
            {step === 0 ? <LuFileText /> : <LuCheck />}
            {step === 2
              ? 'papers/' + name + '.pdf'
              : ['Memory in agents', 'Retrieval and context', 'Agent collaboration'][i]}
          </div>
        ))}
      </div>
      <div className="jp-picker">
        {actions.map((name, i) => (
          <button
            key={name}
            aria-pressed={step === i}
            onClick={() => {
              pause(true)
              set(i)
            }}
          >
            {name}
          </button>
        ))}
      </div>
    </div>
  )
}

const works = [
  [msg('gitCourse'), LuGitBranch, 'vid-agent'],
  [msg('trail'), LuOrbit, 'slingshot'],
  [msg('chart'), LuChartColumn, 'dsh-figure-workbench'],
]
function Creation() {
  const [index, set] = useState(0)
  const visual =
    index === 0 ? (
      <GitCourseGraph />
    ) : (
      <svg viewBox="0 0 430 210" aria-hidden="true">
        {index === 1
          ? [0, 1, 2].map((i) => (
              <path
                key={i}
                d={'M25 174 Q190 ' + (-110 + i * 65) + ' 405 174'}
                fill="none"
                stroke={i === 0 ? 'var(--dt-accent)' : 'var(--dt-muted)'}
                strokeWidth="2.5"
                pathLength="1"
                className="jp-arc"
                style={{ animationDelay: i * 0.15 + 's' }}
              />
            ))
          : Array.from({ length: 12 }, (_, i) => (
              <rect
                x={20 + i * 33}
                y={174 - (((i * 37) % 120) + 25)}
                width="20"
                height={((i * 37) % 120) + 25}
                rx="4"
                key={i}
                className="jp-bar"
                fill={i % 3 ? 'var(--dt-muted)' : 'var(--dt-accent)'}
                style={{ animationDelay: i * 0.04 + 's' }}
              />
            ))}
      </svg>
    )
  return (
    <div className="jp-create">
      {index === 0 ? (
        <a href={localPath('/courses/git/')} aria-label={msg('openGitVisualized')}>
          {visual}
        </a>
      ) : (
        <ProjectLink name={works[index][2]} description={works[index][0]}>
          <span>{works[index][2]}</span>
          {visual}
        </ProjectLink>
      )}
      <div className="jp-picker">
        {works.map(([title, Icon], i) => (
          <button key={title} aria-pressed={index === i} onClick={() => set(i)}>
            <Icon />
            {title}
          </button>
        ))}
      </div>
    </div>
  )
}

export default function JourneyPreview({ id, active }) {
  const ref = useRef(null)
  const [seen, show] = useState(active)
  const { visible, reduced } = usePreviewMotion()
  const project = labs[id]
  const launch = useLaunchLab(project)
  useEffect(() => {
    if (!window.IntersectionObserver) {
      show(true)
      return
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          show(true)
          observer.disconnect()
        }
      },
      { rootMargin: '240px' },
    )
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [])
  const moving = active && visible && !reduced
  return (
    <div className="journey-work" ref={ref} data-motion={moving}>
      {(seen || active) && (
        <Suspense fallback={null}>
          {id === 'consumer' ? (
            <Wave reduced={reduced} moving={moving} />
          ) : id === 'agent-builder' ? (
            <Agent moving={moving} />
          ) : id === 'making' ? (
            <Creation />
          ) : project === 'article-mcp' ? (
            <CitationPreview launch={launch} />
          ) : (
            <ProjectScene project={project} active={moving} launch={launch} />
          )}
        </Suspense>
      )}
    </div>
  )
}
