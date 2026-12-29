import { msg } from '../i18n/projects.js'
import { localPath } from '../i18n/routes.js'
import { townPage, projectLabel } from '../data/portfolio.js'
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { useLaunchLab } from '../hooks/useLaunchLab.js'
import { LuCat } from 'react-icons/lu'
import { CatTask } from './BitCatTask.jsx'
import { usePreviewMotion } from '../hooks/usePreviewMotion.js'
import { profiles } from '../data/projectProfiles.js'
import { ProjectLink, SourceLinks, LanguageMark } from './ProjectLinks.jsx'
import { featured } from './study/featured.js'
import ProjectScene from './study/ProjectScene.jsx'
import './study/ProjectScene.css'

const CitationPreview = lazy(() => import('./lab/CitationPreview.jsx'))
const displayName = (name) => (name === 'bitcat' ? 'BitCat' : projectLabel(name))
const sceneFor = (name) => featured.find((item) => item.name === name)

export default function ProjectShowcase({ projects, selected, select }) {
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
  const launch = useLaunchLab(sceneFor(project?.name)?.id)
  if (!project) return <p>{msg('noFeaturedProjectsYet')}</p>
  const { name, language } = project
  const scene = sceneFor(name)
  const story = profiles[name] || project.narrative
  const moving = visible && onscreen && !reduced


  function pick(next) {
    cancel()
    if (next !== name) select(next)
  }

  return (
    <section ref={frame} className="featured-projects" aria-label={msg('featuredProjects')}>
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
                  <span>{msg('anAiTown')}</span> <span>{msg('withAMemory')}</span>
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
                {msg('viewProject')}
              </ProjectLink>
            )}
            <SourceLinks project={project} />
            {scene?.id === 'trumanworld' && <a className="showcase-reel" href={localPath(townPage.path+'#reel')}>{msg('ue5Gameplay')}</a>}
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
        aria-label={msg('switchFeaturedProject')}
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
