import { useLocation } from 'react-router-dom'
import { lazy, Suspense, useLayoutEffect, useEffect, useState, useMemo, useRef } from 'react'
import ReturnLink from './study/ReturnLink.jsx'
import { useProjectsData } from '../hooks/useProjectsData.js'
import { timelineStages } from '../data/timeline.js'
import { RecoveryBoundary } from './Recovery.jsx'
import './TimelineSection.css'

const TimelineMotion = lazy(() => import('./TimelineMotion.jsx'))

/* show featured items if any are flagged, otherwise fall back to first 3 */
function pickFeatured(arr) {
  const flagged = (arr || []).filter(x => x.featured)
  if (flagged.length) return flagged
  return (arr || []).slice(0, 3)
}

export default function TimelineSection() {
  const { data: projectData } = useProjectsData()
  const [activeStage, setActiveStage] = useState(timelineStages[0]?.id)
  const sectionRef = useRef(null)
  const { search } = useLocation()
  useLayoutEffect(() => {
    const id = new URLSearchParams(search).get('stage')
    if (!timelineStages.some(s => s.id === id)) {
      window.scrollTo(0, 0)
      return
    }
    document.getElementById('stage-' + id)?.scrollIntoView({ block: 'start', behavior: 'instant' })
  }, [search])

  const projectsByName = useMemo(() => {
    const projects = projectData?.allProjects || []
    return new Map(projects.map(p => [p.name, p]))
  }, [projectData])

  const getProject = (name) => projectsByName.get(name)

  /* drive the dial highlight by which panel dominates the viewport */
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter(e => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)
        if (visible[0]) {
          setActiveStage(visible[0].target.id.replace('stage-', ''))
        }
      },
      { rootMargin: '-25% 0px -50% 0px', threshold: [0, 0.5, 1] }
    )
    timelineStages.forEach(s => {
      const el = document.getElementById(`stage-${s.id}`)
      if (el) observer.observe(el)
    })
    return () => observer.disconnect()
  }, [])

  const handleNavClick = (stageId) => {
    document.getElementById(`stage-${stageId}`)?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' })
  }

  /* page-flip 翻页已移除：改为连续滚动（参考 Seiter Design 时间线）*/

  return (
    <section className="tl-section" id="timeline" ref={sectionRef}>
      <RecoveryBoundary local={<></>}>
        <Suspense fallback={null}><TimelineMotion sectionRef={sectionRef} /></Suspense>
      </RecoveryBoundary>
      {/* Vertical dial — sticky, aligned with panel content */}
      <aside className="tl-dial-col" aria-label="阶段导航">
        <nav className="tl-dial">
          <ReturnLink className="tl-dial__home" label="首页" />
          <h1 className="tl-dial__page-title"><span className="dial-desktop">成长历程</span><span className="dial-mobile">{timelineStages.find(stage => stage.id === activeStage)?.label}</span></h1>
          <div className="tl-dial__track">
            <span className="tl-dial__progress" aria-hidden="true" />
            {timelineStages.map((stage, i) => {
              const isActive = activeStage === stage.id
              return (
                <button
                  key={stage.id}
                  type="button"
                  onClick={() => handleNavClick(stage.id)}
                  aria-label={`第${i+1}阶段 · ${stage.label}`}
                  className={`tl-dial__item ${isActive ? 'is-active' : ''}`}
                  aria-current={isActive ? 'true' : undefined}
                >
                  <span className="tl-dial__num">{String(i + 1).padStart(2, '0')}</span>
                  <span className="tl-dial__label">{stage.label}</span>
                </button>
              )
            })}
          </div>
          <span className="tl-dial__footer">
            {timelineStages.findIndex(s => s.id === activeStage) + 1} / {timelineStages.length}
          </span>
        </nav>
      </aside>

      {/* Panels — one per stage, page-flip container */}
      <div className="tl-panels">
        {timelineStages.map((stage, i) => (
          <TimelinePanel
            key={stage.id}
            stage={stage}
            index={i}
            getProject={getProject}
          />
        ))}
      </div>
    </section>
  )
}

function TimelinePanel({ stage, index, getProject }) {
  const events = useMemo(() => pickFeatured(stage.industryEvents), [stage])
  const projects = useMemo(() => pickFeatured(stage.projects), [stage])

  return (
    <article
      className="tl-panel"
      id={`stage-${stage.id}`}
      data-stagenum={String(index + 1).padStart(2, '0')}
    >
      {/* ── Left Anchor ── */}
      <div className="tl-panel__anchor">
        <span className="tl-panel__anchor-num">{String(index + 1).padStart(2, '0')}</span>
        <h2 className="tl-panel__title">{stage.label}</h2>
        <div className="tl-panel__meta">
          <span className="tl-panel__period">{stage.period}</span>
          {stage.theme && <span className="tl-panel__theme">{stage.theme}</span>}
        </div>
        {stage.industryContext && (
          <p className="tl-panel__context">{stage.industryContext}</p>
        )}
      </div>

      {/* ── Right Content (flowing items) ── */}
      <div className="tl-panel__content">
        {events.length > 0 && (
          <>
            <span className="tl-section-label tl-section-label--world">AI 世界</span>
            <div className="tl-items-row">
              {events.map((e, i) => (
                <div key={i} className="tl-event">
                  <span className="tl-event__date">{e.date}</span>
                  <h4 className="tl-event__title">{e.title}</h4>
                  <p className="tl-event__desc">{e.description}</p>
                </div>
              ))}
            </div>
          </>
        )}

        {projects.length > 0 && (
          <>
            <span className="tl-section-label tl-section-label--me">我的开发</span>
            <div className="tl-items-row">
              {projects.map((p, i) => {
                const proj = getProject(p.name)
                const cls = [
                  'tl-project',
                  p.isHero && 'tl-project--hero',
                  p.highlight && 'tl-project--highlight',
                ].filter(Boolean).join(' ')
                return (
                  <a
                    key={i}
                    href={proj?.url || '#'}
                    target={proj?.url ? '_blank' : undefined}
                    rel={proj?.url ? 'noreferrer' : undefined}
                    className={cls}
                  >
                    <div className="tl-project__head">
                      <span className="tl-project__date">{p.date}</span>
                      {proj?.stars > 0 && (
                        <span className="tl-project__stars">{proj.stars}★</span>
                      )}
                      {p.isHero && <span className="tl-project__badge">主角</span>}
                    </div>
                    <h4 className="tl-project__title">{p.name}</h4>
                    <p className="tl-project__desc">{p.description}</p>
                    {p.tags?.length > 0 && (
                      <div className="tl-project__tags">
                        {p.tags.map(t => (
                          <span key={t} className="tl-tag">{t}</span>
                        ))}
                      </div>
                    )}
                  </a>
                )
              })}
            </div>
          </>
        )}

        {stage.stageInsight && (
          <p className="tl-panel__insight">{stage.stageInsight}</p>
        )}
      </div>
    </article>
  )
}
