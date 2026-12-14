import { projectPath } from "../utils/findContent.js"
import { turnPage } from "./study/turnPage.js"
import { useLayoutEffect, useMemo, useRef } from 'react'
import { useCatalog } from '../hooks/useCatalog.js'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { LuChevronDown } from 'react-icons/lu'
import './ui/FoldMenu.css'
import {
  FaArchive,
  FaCode,
  FaExternalLinkAlt,
  FaGithub,
  FaSearch
} from 'react-icons/fa'
import {
  SiCplusplus,
  SiGo,
  SiHtml5,
  SiJavascript,
  SiJupyter,
  SiKotlin,
  SiPython,
  SiRuby,
  SiRust,
  SiShell,
  SiSwift,
  SiTypescript
} from 'react-icons/si'
import './Projects.css'
import PageHeader from './PageHeader'
import { ProjectVisual } from './DeferredVisuals'
import { getProjectViewModel, PORTFOLIO_TRACKS } from '../utils/portfolioProjects'
import { getExternalLinkIcon, getLinkText, normalizeDescription } from '../utils/projectUtils'
import { useProjectsData } from '../hooks/useProjectsData.js'

import { InlineNotice, Pending } from './Recovery.jsx'
import { featured } from './study/featured.js'
import { GITHUB_URL } from '../data/social.js'

const Projects = () => {
  const { data: projectsData, loading, error, retry } = useProjectsData()
  const { root, params, update } = useCatalog(!!projectsData)
  const input = useRef(null)
  const searchTerm = params.get('q') || ''
  const sortBy = ['name', 'stars'].includes(params.get('sort')) ? params.get('sort') : 'updated'
  const selectedTrack = PORTFOLIO_TRACKS.find(t => t.id === params.get('track') && t.id !== 'featured')?.id || 'all'
  const directory = !!searchTerm.trim() || params.get('view') === 'all' || selectedTrack !== 'all' || sortBy !== 'updated'
  const visiblePerGroup = Math.max(2, Math.min(100, Number.parseInt(params.get('limit'), 10) || 2))
  const viewModel = useMemo(() => getProjectViewModel(projectsData?.allProjects || [], {
    searchTerm, selectedTrack, sortBy
  }), [projectsData, searchTerm, selectedTrack, sortBy])
  const groups = viewModel.directoryGroups
  const previewSize = selectedTrack === 'all' ? visiblePerGroup : Math.max(8, visiblePerGroup)
  const expanded = new Set(params.get('open')?.split(',').filter(Boolean))
  const visible = groups.reduce((sum, group) =>
    sum + (expanded.has(group.id) ? group.projects.length : Math.min(group.projects.length, previewSize)), 0)
  const total = viewModel.filtered.length
  // Browser input (including composition) must not wait for route transitions.
  useLayoutEffect(() => {
    if (input.current && input.current !== document.activeElement) input.current.value = searchTerm
  }, [searchTerm])

  function filter(values) {
    if (values.q === null) input.current.value = ''
    update({ limit: null, open: null, q: input.current.value, ...values })
  }

  function toggleGroup(id) {
    const next = new Set(expanded)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    update({ open: [...next].join(',') })
  }

  const totalProjects = projectsData?.totalProjects ?? projectsData?.allProjects.length
  const pending = loading ? <ProjectPlaceholder directory={directory} /> : error && (
    <>
      <InlineNotice title="完整目录未能加载" onRetry={retry} action="重试目录" />
      <div className="directory-preview">
        {featured.map(({ name, topic, Icon }) => (
          <a key={name} href={GITHUB_URL + "/" + name} target="_blank" rel="noreferrer">
            <Icon aria-hidden /><strong>{name}</strong><span>{topic}</span>
          </a>
        ))}
      </div>
    </>
  )

  return (
    <section className="projects" ref={root}>
      <PageHeader />
      <div className="projects-shell">
        {/* Inline hero */}
        <div className="projects-hero">
          <h1 className="page-header__heading">开源项目</h1>
          <p className="page-header__lede">
            智能体、科研工具与自动化 · {totalProjects ?? '…'} 个项目
          </p>
        </div>

        <div className="catalog-tools">
          <div className="catalog-tabs">
            <button aria-pressed={!directory} onClick={() => filter({ view: null, q: null, track: null, sort: null })}>精选</button>
            <button aria-pressed={directory} onClick={() => filter({ view: 'all', track: null })}>全部项目</button>
          </div>
          <label className="search-box">
            <FaSearch aria-hidden />
            <input ref={input} type="search" aria-label="搜索项目" placeholder="搜索项目、能力或关键词"
              defaultValue={searchTerm} onChange={e => {
                if (!e.nativeEvent.isComposing) filter({ q: e.target.value })
              }} onCompositionEnd={e => filter({ q: e.currentTarget.value })} />
          </label>
        </div>

        {!directory ? (
        <section className="featured-projects" aria-label="精选项目">
          {pending || <div className="featured-grid">
            {viewModel.featured.slice(0, 4).map((project, index) => (
              <ProjectShowcase
                key={project.id}
                project={project}
                index={index}
              />
            ))}
          </div>}
        </section>
        ) : (
        <section className="project-browser" aria-label="项目目录">
          <div className="sort-control" role="group" aria-label="项目排序方式">
            {[['updated', '最近更新'], ['stars', 'Stars'], ['name', 'A–Z']].map(([value, label]) => (
              <button key={value} className={sortBy === value ? 'is-active' : ''}
                aria-pressed={sortBy === value} onClick={() => filter({ sort: value, view: 'all' })}>
                {label}
              </button>
            ))}
          </div>
          <div className="capability-filter" aria-label="按能力筛选项目">
            <button
              type="button"
              className={selectedTrack === 'all' ? 'is-active' : ''}
              aria-pressed={selectedTrack === 'all'}
              onClick={() => filter({ track: null, view: 'all' })}
            >
              全部 <span>{!projectsData ? '…' : viewModel.trackCounts.reduce((sum, track) => sum + track.count, 0)}</span>
            </button>
            {viewModel.trackCounts.filter(track => !projectsData || track.count > 0 || selectedTrack === track.id).map(track => (
              <button
                type="button"
                key={track.id}
                className={selectedTrack === track.id ? 'is-active' : ''}
                aria-pressed={selectedTrack === track.id}
                onClick={() => filter({ track: track.id, view: 'all' })}
              >
                {track.shortLabel} <span>{projectsData ? track.count : '…'}</span>
              </button>
            ))}
          </div>

          {pending || (groups.length > 0 ? (
            <>
              <div className="directory-summary" aria-live="polite">
                显示 {visible} / {total} 个项目
              </div>
              <div className="project-directory">
              {groups.map(group => (
                <DirectoryGroup
                  key={group.id}
                  group={group}
                  previewSize={previewSize}
                  expanded={expanded.has(group.id)}
                  toggle={() => toggleGroup(group.id)}
                />
              ))}
              </div>
            </>
          ) : (
            <div className="project-state">
              <FaSearch />
              <h3>没有匹配的项目</h3>
              <button onClick={() => filter({ q: null, track: null, sort: null, view: 'all' })}>重置筛选</button>
            </div>
          ))}
        </section>
        )}

        {projectsData?.lastUpdated && <footer className="data-footer">
          数据最后更新：{new Date(projectsData.lastUpdated).toLocaleString('zh-CN')}
        </footer>}
      </div>
    </section>
  )
}

function ProjectPlaceholder({ directory }) {
  const lines = <div aria-hidden className="paper-lines"><i /><i /><i /></div>
  return <>
    <Pending label="正在读取完整目录…" quiet />
    {directory ? (
      <div className="directory-list directory-placeholder">{lines}{lines}</div>
    ) : (
      <div className="featured-grid" aria-hidden>
        <div className="featured-showcase featured-showcase--lead">
          <div className="featured-showcase__content">{lines}</div>
          <div className="project-visual visual-paper" />
        </div>
      </div>
    )}
  </>
}

function DirectoryGroup({ group, previewSize, expanded, toggle }) {
  const rest = group.projects.slice(previewSize)
  const panel = 'more-' + group.id
  const start = useRef(72)
  function change(event) {
    const top = event.currentTarget.parentElement.getBoundingClientRect().top
    if (!expanded) start.current = top
    else if (top < 0) {
      const returnTo = Math.min(start.current, window.innerHeight * .65)
      window.scrollTo({ top: window.scrollY + top - returnTo, behavior: 'instant' })
    }
    toggle()
  }
  return (
  <section className="directory-group" aria-labelledby={`directory-${group.id}`}>
    <div className="directory-group-heading">
      <h3 id={`directory-${group.id}`}>{group.label}</h3>
      <span>{group.projects.length} 个项目</span>
    </div>
    <div className="directory-list">
      {group.projects.slice(0, previewSize).map(project => (
        <DirectoryItem key={project.id} project={project} />
      ))}
    </div>
    {rest.length > 0 && <div className="directory-rest">
      <button type="button" className="directory-more" aria-expanded={expanded} aria-controls={panel}
        aria-label={group.label + (expanded ? '，收起' : '，展开其余 ' + rest.length + ' 个项目')}
        onClick={change}>
        {expanded ? '收起' + group.label : '还有 ' + rest.length + ' 个'}
        <LuChevronDown className="fold-chevron" aria-hidden />
      </button>
      <div className="directory-reveal" id={panel} inert={!expanded} aria-hidden={!expanded}>
        <div className="directory-list">
          {rest.map(project => <DirectoryItem key={project.id} project={project} />)}
        </div>
      </div>
    </div>}
  </section>
  )
}

const DirectoryItem = ({ project }) => {
  const narrative = project.narrative
  const homepageIcon = getExternalLinkIcon(project.homepage)
  const hasDistinctTitle = narrative.title !== project.portfolioTrack.label
  const capabilities = narrative.built
    .filter(item => item?.toLowerCase() !== project.language?.toLowerCase())
    .slice(0, 2)

  return (
    <article className="directory-item">
      <div className="directory-main">
        <span className="directory-title-line">
          <ProjectLink name={project.name} className="directory-project-name" />
          {hasDistinctTitle && <span className="directory-narrative-title">{narrative.title}</span>}
        </span>
        <em>{narrative.summary || normalizeDescription(project.description, project.name)}</em>
        {capabilities.length > 0 && (
          <span className="directory-capabilities">
            {capabilities.map(item => <small key={item}>{item}</small>)}
          </span>
        )}
      </div>
      <div className="directory-meta">
        {project.isArchived && <span><FaArchive /> 已归档</span>}
        <LanguageMark language={project.language} />
        <time dateTime={project.updatedAt}>{formatProjectDate(project.updatedAt)}</time>
        <a href={project.url} target="_blank" rel="noopener noreferrer" aria-label={`${project.name} GitHub`}>
          <FaGithub />
        </a>
        {project.homepage && (
          <a href={project.homepage} target="_blank" rel="noopener noreferrer" aria-label={`${project.name} 外部链接`}>
            {homepageIcon === 'pypi' ? 'PyPI' : <FaExternalLinkAlt />}
          </a>
        )}
      </div>
    </article>
  )
}

const LANGUAGE_ICONS = {
  'c++': SiCplusplus,
  go: SiGo,
  html: SiHtml5,
  javascript: SiJavascript,
  'jupyter notebook': SiJupyter,
  kotlin: SiKotlin,
  python: SiPython,
  ruby: SiRuby,
  rust: SiRust,
  shell: SiShell,
  swift: SiSwift,
  typescript: SiTypescript
}

const LanguageMark = ({ language }) => {
  const label = language || 'Unknown'
  const Icon = LANGUAGE_ICONS[label.toLowerCase()] || FaCode

  return (
    <span className="language-mark" aria-label={`主要语言：${label}`}>
      <Icon aria-hidden="true" />
      {label}
    </span>
  )
}

const formatProjectDate = (value) => {
  if (!value) return '日期未知'
  return new Intl.DateTimeFormat('zh-CN', { year: 'numeric', month: '2-digit' }).format(new Date(value))
}

const ProjectShowcase = ({ project, index }) => {
  const demo = featured.find(p => p.name === project.name)
  const narrative = project.narrative
  const isLead = index === 0
  const primaryUrl = project.homepage || project.url
  const primaryLabel = project.homepage ? getLinkText(project.homepage) : '查看源码'

  return (
    <article className={`featured-showcase ${isLead ? 'featured-showcase--lead' : ''}`}>
      <ProjectVisual projectName={project.name} />
      <div className="featured-showcase__content">
        <div className="featured-showcase__meta">
          <span>{project.portfolioTrack.shortLabel}</span>
          <span>{project.language || 'Unknown'}</span>
          {project.latestRelease?.tagName && <span>{project.latestRelease.tagName}</span>}
          {project.isArchived && <em><FaArchive /> 已归档</em>}
        </div>
        <ProjectLink name={project.name} className="featured-showcase__repo" />
        <h3><ProjectLink name={project.name}>{narrative.title}</ProjectLink></h3>
        <p className="featured-showcase__summary">
          {narrative.summary || normalizeDescription(project.description, project.name)}
        </p>
        <div className="featured-showcase__built" aria-label="核心构建内容">
          {narrative.built.slice(0, isLead ? 5 : 3).map(item => <span key={item}>{item}</span>)}
        </div>
        <div className="featured-showcase__actions">
          {demo && <Link to={'/study?project=' + demo.id + '&lab=1'} state={{ fromCatalog: true }} className="featured-replay">
            <demo.Icon aria-hidden />{demo.action}
          </Link>}
          <a
            className="featured-showcase__primary"
            href={primaryUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            {primaryLabel}
          </a>
          {project.homepage && (
            <a
              href={project.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${project.name} GitHub 源码`}
              data-tip="GitHub 源码"
            >
              <FaGithub />
            </a>
          )}
        </div>
      </div>
    </article>
  )
}

export default Projects

function ProjectLink({ name, className, children }) {
  const { pathname, search } = useLocation()
  const navigate = useNavigate()
  const path = projectPath(name)
  return <Link to={path} className={className} data-project-link={name + ':' + (className || 'title')} onClick={event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return
    event.preventDefault()
    event.currentTarget.setAttribute('data-project-origin', '')
    turnPage('out', () => navigate(path, { state:{ sourcePanel:'catalog', sourcePath:pathname + search } }))
  }}>{children || name}</Link>
}
