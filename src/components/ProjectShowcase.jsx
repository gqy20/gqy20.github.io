import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { LuCat } from 'react-icons/lu'
import { CatTask } from './BitCatTask.jsx'
import { usePreviewMotion } from '../hooks/usePreviewMotion.js'
import { profiles } from '../data/projectProfiles.js'
import { ProjectLink, SourceLinks, LanguageMark } from './ProjectLinks.jsx'
import { featured } from './study/featured.js'
import { projectSearch } from './study/links.js'
import ProjectScene from './study/ProjectScene.jsx'
import './study/ProjectScene.css'

const CitationPreview = lazy(() => import('./lab/CitationPreview.jsx'))
const displayName = (name) => (name === 'bitcat' ? 'BitCat' : name)
const sceneFor = (name) => featured.find((item) => item.name === name)

export default function ProjectShowcase({ projects, selected, select }) {
  const navigate = useNavigate()
  const { visible, reduced } = usePreviewMotion()
  const timers = useRef(null)
  const [onscreen, setOnscreen] = useState(true)
  const frame = useRef(null)
  function cancel() {
    clearTimeout(timers.current)
  }
  useEffect(() => {
    if (!frame.current || !window.IntersectionObserver) return cancel
    const observer = new IntersectionObserver(([entry]) => setOnscreen(entry.isIntersecting))
    observer.observe(frame.current)
    return () => {
      cancel()
      observer.disconnect()
    }
  }, [projects.length])
  const project = projects.find((p) => p.name === selected) || projects[0]
  if (!project) return <p>暂无精选作品</p>
  const { name, language } = project
  const scene = sceneFor(name)
  const story = profiles[name] || project.narrative
  const moving = visible && onscreen && !reduced

  function launch(options = {}) {
    const desk = {
      panel: 'projects',
      project: scene.id,
      lab: true,
      depth: 0,
      scene: { project: scene.id, ...options },
      issueNumber: options.issue,
      inspect: options.paper,
    }
    const path = '/study' + projectSearch(desk)
    if (window.location.pathname !== '/') window.location.assign('/#' + path)
    else navigate(path, { state: { desk, fromCatalog: true } })
  }

  function pick(next) {
    cancel()
    if (next !== name) select(next)
  }

  return (
    <section ref={frame} className="featured-projects" aria-label="精选项目">
      <div className="featured-showcase" key={name}>
        <div className="showcase-copy">
          <div className="showcase-id">
            <ProjectLink name={name} className="showcase-name">
              {displayName(name)}
            </ProjectLink>
            <LanguageMark language={language} />
          </div>
          <h2>
            <ProjectLink name={name}>
              {name === 'TrumanWorld' ? (
                <>
                  <span>一个有记忆的</span> <span>AI 小镇</span>
                </>
              ) : (
                story.title
              )}
            </ProjectLink>
          </h2>
          <p>{story.summary}</p>
          <div className="showcase-actions">
            {scene ? (
              <button className="showcase-visit" onClick={() => launch()}>
                {scene.action}
              </button>
            ) : (
              <ProjectLink name={name} className="showcase-visit">
                查看项目
              </ProjectLink>
            )}
            <SourceLinks project={project} />
          </div>
        </div>
        <div className="showcase-stage" data-scene={scene?.id || 'bitcat'} data-moving={moving}>
          {name === 'bitcat' ? (
            <CatTask />
          ) : scene?.id === 'article-mcp' ? (
            <Suspense fallback={null}>
              <CitationPreview launch={launch} />
            </Suspense>
          ) : (
            <ProjectScene project={scene?.id} active={moving} launch={launch} />
          )}
        </div>
      </div>
      <nav
        className="showcase-picks"
        aria-label="切换精选项目"
        onKeyDown={(event) => {
          if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
          event.preventDefault()
          const index = projects.indexOf(project)
          const target =
            event.key === 'Home'
              ? 0
              : event.key === 'End'
                ? projects.length - 1
                : (index + (event.key === 'ArrowRight' ? 1 : -1) + projects.length) % projects.length
          pick(projects[target].name)
          event.currentTarget.children[target].focus({ preventScroll: true })
        }}
      >
        {projects.map((item) => {
          const Icon = sceneFor(item.name)?.Icon || LuCat
          return (
            <button
              key={item.id}
              aria-pressed={item === project}
              onPointerEnter={(event) => {
                if (
                  event.pointerType !== 'mouse' ||
                  frame.current.querySelector('.featured-showcase:focus-within')
                )
                  return
                cancel()
                timers.current = setTimeout(() => pick(item.name), 135)
              }}
              onPointerLeave={cancel}
              onPointerCancel={cancel}
              onClick={() => pick(item.name)}
            >
              <Icon aria-hidden />
              {displayName(item.name)}
            </button>
          )
        })}
      </nav>
    </section>
  )
}
