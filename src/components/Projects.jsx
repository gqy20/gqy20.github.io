import { msg } from '../i18n/projects.js'
import { isEnglish, localPath } from '../i18n/routes.js'
import { indexPage, projectLabel } from '../data/portfolio.js'
import { LanguageMark, SourceLinks, ProjectLink } from './ProjectLinks.jsx'
import { lazy, Suspense, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { LuArrowDownWideNarrow, LuCheck, LuSearch, LuStar, LuX } from 'react-icons/lu'
import { useCatalog } from '../hooks/useCatalog.js'
import { useProjectsData } from '../hooks/useProjectsData.js'
import { getProjectViewModel, PORTFOLIO_TRACKS } from '../utils/portfolioProjects.js'
import { readStudy, remember } from './study/ambience.js'
import PageHeader from './PageHeader.jsx'
import { InlineNotice, Pending } from './Recovery.jsx'
import FoldMenu from './ui/FoldMenu.jsx'
import './Projects.css'

const Showcase = lazy(() => import('./ProjectShowcase.jsx'))
const sorts = { updated: msg('updatedSort'), stars: 'Stars', name: 'A–Z' }

export default function Projects() {
  const { data, loading, error, retry } = useProjectsData()
  const { root, params, update } = useCatalog(!!data)
  const { key } = useLocation()
  const input = useRef(null)
  const searchButton = useRef(null)
  const q = params.get('q') || ''
  const sort = Object.hasOwn(sorts, params.get('sort')) ? params.get('sort') : 'updated'
  const track =
    PORTFOLIO_TRACKS.find((t) => t.id === params.get('track') && t.id !== 'featured')?.id || 'all'
  const directory = !!q.trim() || params.get('view') === 'all' || track !== 'all' || sort !== 'updated'
  const [searching, setSearching] = useState(!!q)
  const [pick, setPick] = useState(() => readStudy('showcase:' + key, 'TrumanWorld'))
  const previousDirectory = useRef(null)
  const restore = useRef(null)
  const model = useMemo(
    () =>
      getProjectViewModel(data?.allProjects || [], {
        searchTerm: q,
        selectedTrack: track,
        sortBy: sort,
      }),
    [data, q, track, sort],
  )
  const total = data?.allProjects.length

  useLayoutEffect(() => {
    if (input.current && input.current !== document.activeElement) input.current.value = q
    if (restore.current != null) {
      window.scrollTo(0, restore.current)
      restore.current = null
    }
  }, [q, key])

  function selectProject(name) {
    setPick(name)
    remember('showcase:' + key, name)
  }

  function changeView(all) {
    if (all === directory) return
    if (!all) {
      previousDirectory.current = { q, track, sort, y: window.scrollY }
      setSearching(false)
      restore.current = 0
      update({ view: null, q: null, track: null, sort: null })
    } else {
      const last = previousDirectory.current
      setSearching(!!last?.q)
      restore.current = last?.y ?? 0
      update({
        view: 'all',
        q: last?.q,
        track: last?.track === 'all' ? null : last?.track,
        sort: last?.sort === 'updated' ? null : last?.sort,
      })
    }
  }

  function search(value) {
    restore.current = 0
    update({ q: value || null })
  }
  function closeSearch() {
    if (q) search('')
    setSearching(false)
    searchButton.current?.focus({ preventScroll: true })
  }
  function filter(values) {
    restore.current = 0
    update({ view: 'all', ...values })
  }

  const pending = loading ? (
    <ProjectPlaceholder directory={directory} />
  ) : (
    error && <InlineNotice title={msg('couldntLoadProjects')} onRetry={retry} action={msg('retry')} />
  )

  return (
    <section className="projects" ref={root}>
      <PageHeader />
      <div className="projects-shell">
        <div className="catalog-tools">
          <h1>{directory && !isEnglish ? msg('openSourceProjects') : msg('projects')}</h1>
          <div className="catalog-views"><div className="catalog-tabs" role="group" aria-label={msg('projectView')} data-all={directory}>
            <button aria-pressed={!directory} onClick={() => changeView(false)}>
              {msg('featured')}
            </button>
            <button aria-label={msg('allProjects')} aria-pressed={directory} onClick={() => changeView(true)}>
              {msg('all')}{!directory && <small>{total ?? '…'}</small>}
            </button>
          </div>
          <a className="catalog-games" href={localPath(indexPage.path)} aria-label={indexPage.title}>{msg('gameAi')}</a></div>
          <div className="catalog-actions">
            <div className="catalog-search" data-open={searching}>
              <button
                type="button"
                aria-label={msg('searchProjects')}
                aria-expanded={searching}
                ref={searchButton}
                aria-controls="catalog-query"
                onClick={() => {
                  if (searching) return closeSearch()
                  setSearching(true)
                  requestAnimationFrame(() => input.current?.focus({ preventScroll: true }))
                }}
              >
                {searching ? <LuX aria-hidden /> : <LuSearch aria-hidden />}
              </button>
              <input
                id="catalog-query"
                ref={input}
                type="search"
                aria-label={msg('searchProjects')}
                placeholder={msg('nameSkillOrKeyword')}
                defaultValue={q}
                tabIndex={searching ? 0 : -1}
                aria-hidden={!searching}
                onChange={(e) => {
                  if (!e.nativeEvent.isComposing) search(e.target.value)
                }}
                onCompositionEnd={(e) => search(e.currentTarget.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape' && !e.nativeEvent.isComposing && e.keyCode !== 229) {
                    e.preventDefault()
                    e.stopPropagation()
                    closeSearch()
                  }
                }}
              />
            </div>
            <FoldMenu
              id="catalog-sort"
              label={msg('sortProjects')}
              className="catalog-sort"
              trigger={<LuArrowDownWideNarrow aria-hidden />}
            >
              {(close) =>
                Object.entries(sorts).map(([value, label]) => (
                  <button
                    key={value}
                    aria-pressed={sort === value}
                    onClick={() => {
                      close()
                      filter({ sort: value === 'updated' ? null : value })
                    }}
                  >
                    {label}
                    {sort === value && <LuCheck aria-hidden />}
                  </button>
                ))
              }
            </FoldMenu>
          </div>
        </div>

        {directory ? (
          <section className="project-browser" aria-label={msg('projectDirectory')}>
            <nav className="capability-filter" aria-label={msg('filterBySkill')}>
              {[
                {
                  id: 'all',
                  label: msg('allTracks'),
                  shortLabel: msg('allTracks'),
                  count: model.trackCounts.reduce((sum, t) => sum + t.count, 0),
                },
                ...model.trackCounts,
              ].map((t) => (
                <button
                  key={t.id}
                  aria-pressed={track === t.id}
                  aria-label={t.label + (data ? ' ' + t.count : '')}
                  onClick={() => {
                    if (track !== t.id) filter({ track: t.id === 'all' ? null : t.id })
                  }}
                >
                  <span className="track-wide">{t.label}</span>
                  <span className="track-short">{t.shortLabel}</span>
                  <small>{data ? t.count : '…'}</small>
                </button>
              ))}
            </nav>
            <div className="directory-results">
              <span className="sr-only" role="status">
                {data && msg('matchCount', { count: model.filtered.length })}
              </span>
              {pending ||
                (model.filtered.length ? (
                  <ol key={track + sort} className="directory-list" data-sort={sort}>
                    {model.filtered.map((project) => (
                      <DirectoryItem key={project.id} project={project} />
                    ))}
                  </ol>
                ) : (
                  <div className="project-state">
                    <h2>{msg('noMatchingProjects')}</h2>
                    <button
                      onClick={() => {
                        setSearching(false)
                        filter({ q: null, track: null, sort: null })
                      }}
                    >
                      {msg('clearFilters')}
                    </button>
                  </div>
                ))}
            </div>
          </section>
        ) : (
          pending || (
            <Suspense fallback={<ProjectPlaceholder />}>
              <Showcase projects={model.featured} selected={pick} select={selectProject} />
            </Suspense>
          )
        )}
      </div>
    </section>
  )
}

function ProjectPlaceholder({ directory }) {
  return (
    <div className={directory ? 'catalog-loading' : 'catalog-loading catalog-loading-featured'}>
      <Pending label={msg('loadingProjects')} quiet />
      <div className="paper-lines" aria-hidden>
        <i />
        <i />
        <i />
      </div>
    </div>
  )
}

function DirectoryItem({ project }) {
  const { name, narrative, portfolioTrack, language, updatedAt, stars, isArchived } = project
  const title = narrative.title !== portfolioTrack.label ? narrative.title : narrative.summary
  return (
    <li className="directory-item">
      <ProjectLink name={name} className="directory-project-name" description={title}>{projectLabel(name)}</ProjectLink>
      <span className="directory-title">{title}</span>
      <div className="directory-meta">
        {isArchived && <small>{msg('archived')}</small>}
        <LanguageMark language={language} />
        <span className="directory-stars">
          <LuStar aria-label="Stars" />
          {stars ?? 0}
        </span>
        {updatedAt && <time dateTime={updatedAt}>{updatedAt.slice(0, 10).replaceAll('-', '.')}</time>}
      </div>
      <SourceLinks project={project} />
    </li>
  )
}
