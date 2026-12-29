import LanguageLink from './ui/LanguageLink.jsx'
import { profiles } from '../data/projectProfiles.js'
import { isEnglish } from '../i18n/routes.js'
import { categoryLabel } from '../data/categories.js'
import { msg } from '../i18n/archive.js'
import { TerminalButton } from "./QuickTerminal.jsx"
import { tagline, interests } from '../data/identity.js'
import { Link } from "react-router-dom"
import { projectPath } from "../utils/findContent.js"
import { ChapterIndex } from './ui/FoldMenu.jsx'
import HomeMark from './ui/HomeMark.jsx'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useProjectsData } from '../hooks/useProjectsData.js'
import blogIndex from '../data/blog/index.js'
import { SOCIAL_LINKS } from '../data/social.js'
import { timelineStages } from '../data/timeline.js'
import { GIT_COURSE } from '../data/gitCourse.js'
import LanguageIcon from './LanguageIcon.jsx'
import AgentWorkflow from './AgentWorkflow.jsx'
import GitCourseGraph from './GitCourseGraph.jsx'
import { observeHomeSections } from '../utils/homeSectionObservers.js'
import './Hero.css'

const archiveOrigin = { sourcePanel:"archive", sourcePath:"/archive" }
const SECTIONS = [
  { id: 'about',     num: '01', label: 'ABOUT', text: msg('bio') },
  { id: 'stack',     num: '02', label: 'STACK', text: msg('stack') },
  { id: 'now',       num: '03', label: 'NOW', text: msg('now') },
  { id: 'work',      num: '04', label: 'WORK', text: msg('selectedWork') },
  { id: 'course',    num: '05', label: 'COURSE', text: msg('courses') },
  { id: 'stages',    num: '06', label: 'STAGES', text: msg('journey') },
  { id: 'writing',   num: '07', label: 'WRITING', text: msg('blog') },
  { id: 'elsewhere', num: '08', label: 'ELSEWHERE', text: msg('contact') },
]

const PAGE_LINKS = [
  { href: '#/projects', label: 'PROJECTS' },
  { href: '#/courses/git', label: 'COURSES' },
  { href: '#/blog',    label: 'BLOG' },
  { href: '#/journey', label: 'JOURNEY' },
]

const NOW_PROJECTS = ['TrumanWorld', 'biotools_agent', 'IssueLab']

const SELECTED_WORK = [
  'TrumanWorld', 'article-mcp', 'IssueLab',
  'Aura', 'zotero_cli', 'cc-insights',
]

const NOW_DESC = {
  'TrumanWorld': msg('town'),
  'biotools_agent': msg('researchAgent'),
  'IssueLab':    msg('lab'),
}

const AGENT_STACK = [
  {
    name: 'Claude Agent SDK',
    role: msg('pythonAgentWorkflows'),
    detail: msg('python'),
    projects: ['IssueLab', 'rss2cubox', 'manim-agent', 'mind', 'biotools_agent'],
  },
  {
    name: 'Koog',
    role: msg('androidAgentRuntime'),
    detail: msg('android'),
    projects: ['Aura'],
  },
  {
    name: 'LangGraph',
    role: msg('multiAgentWorldsAndState'),
    detail: msg('world'),
    projects: ['TrumanWorld'],
  },
  {
    name: 'MCP / FastMCP',
    role: msg('toolsForAgents'),
    detail: msg('tools'),
    projects: ['article-mcp', 'crawl-mcp', 'genome-mcp', 'protein-mcp'],
  },
  {
    name: 'Claude Code Skills / Plugins',
    role: msg('toolsForAiCoding'),
    detail: msg('coding'),
    projects: ['Skills_demo', 'cc_plugins', 'cc-insights'],
  },
  {
    name: 'GitHub Issues',
    role: msg('collaborationWithARecord'),
    detail: msg('issues'),
    projects: ['IssueLab'],
  },
]

function ModelScopeIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M2.667 5.333V8H0v5.333h2.667v-2.666H.5V8.5h2.166v2.166h2.666V8H8V5.333Zm0 8v5.334H8V16H5.333v-2.667Zm13.333-8V8h2.667v2.667h2.666V8.5H23.5v2.166h-2.166v2.666H24V8h-2.667V5.333Zm5.333 8h-2.666V16H16v2.667h5.333zM8 10.667v2.666h2.667v-2.666zm2.667 2.666V16h2.666v-2.667zm2.666 0H16v-2.666h-2.667z" />
    </svg>
  )
}

function isExternal(url) {
  return url.startsWith('http') || url.startsWith('mailto:')
}

export default function Hero() {
  const { data: projectData, loading, error, retry } = useProjectsData()
  const rootRef = useRef(null)
  const [activeSection, setActiveSection] = useState('about')

  const projectsByName = useMemo(() => {
    if (!projectData?.allProjects) return {}
    return Object.fromEntries(projectData.allProjects.map(p => [p.name, p]))
  }, [projectData])

  useEffect(() => {
    return observeHomeSections(rootRef.current, setActiveSection)
  }, [loading])

  const selectSection = (id) => {
    const section = document.getElementById(id)
    section?.focus({ preventScroll: true })
    section?.scrollIntoView({
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      block: 'start',
    })
  }


  const getStackProjectUrl = (project) => {
    return projectsByName[project] ? projectPath(project) : null
  }

  return (
    <div className="home" ref={rootRef}>
      <aside className="home-sidebar">
        <div className="home-identity">
          <div className="archive-tools"><HomeMark compact /><LanguageLink /><TerminalButton /></div>
          <h1 className="home-name">
            <span lang="zh-CN" className="home-name__zh">葛庆宇</span>
            <span lang="en" className="home-name__en">Qingyu Ge</span>
          </h1>
          <p className="home-role">{msg('aiAgentEngineeringOpenSource')}</p>
        </div>

        <nav
          id="home-section-nav"
          className="home-nav"
          aria-label={msg('chapters')}
        >
          {SECTIONS.map(s => (
            <a
              key={s.id}
              href={`#${s.id}`}
              className={`home-nav__link ${activeSection === s.id ? 'is-active' : ''}`}
              onClick={(e) => { e.preventDefault(); selectSection(s.id) }}
            >
              <span className="home-nav__bar" />
              <span className="home-nav__num">{s.num}</span>
              <span className="home-nav__label">{s.label}</span>
            </a>
          ))}
        </nav>

        <nav className="home-pages" aria-label={msg('pageNavigation')}>
          {PAGE_LINKS.map(link => (
            <a
              key={link.href}
              href={link.href}
              className="home-page-link"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="home-socials">
          {SOCIAL_LINKS.map(link => {
            const Icon = link.icon === 'modelscope' ? ModelScopeIcon : link.icon
            return (
              <a
                key={link.name}
                href={link.url}
                className="home-social"
                target={isExternal(link.url) ? '_blank' : undefined}
                rel={isExternal(link.url) ? 'noopener noreferrer' : undefined}
                aria-label={link.name}
                data-tip={link.name}
              >
                <Icon />
              </a>
            )
          })}
        </div>
      </aside>

      <div className="home-main">
        <ChapterIndex id="archive-chapters" activeId={activeSection} onSelect={selectSection} items={SECTIONS} />
        <SectionShell id="about" num="01" label="ABOUT" delay={0.05}>
          <p>
            {tagline} {interests}{' '}
            {projectData && <>{msg('iMaintain')} <em className="js-stat">{projectData.totalProjects}</em> {msg('projectsWith')} <em className="js-stat">{projectData.totalStars}</em> {msg('stars')}</>}
          </p>
          {error && <p role="alert">{msg('couldntLoadProjects')} <button className="state-button" onClick={retry}>{msg('retry')}</button></p>}
          <p>
            {msg('question')}
          </p>
          <p>
            {msg('iBuilt')} <em>14</em> {msg('sdkRange')}
            <a href="#/blog/260629_agent_sdk_patterns">{msg('ninePatternsIFound')}</a>{msg('period')}
          </p>
        </SectionShell>

        <SectionShell id="stack" num="02" label="STACK" delay={0.1}>
          <AgentWorkflow />
          <div className="home-stack-grid">
            {AGENT_STACK.map(item => (
              <article key={item.name} className="stack-card">
                <div className="stack-card__head">
                  <h3 className="stack-card__name">{item.name}</h3>
                  <span className="stack-card__role">{item.role}</span>
                </div>
                <p className="stack-card__detail">{item.detail}</p>
                {item.projects.length > 0 && (
                  <p className="stack-card__projects">
                    {item.projects.map(project => {
                      const url = getStackProjectUrl(project)
                      if (!url) return <span key={project}>{project}</span>
                      return (
                        <Link
                          key={project}
                          to={url} state={archiveOrigin}
                        >
                          {project}
                        </Link>
                      )
                    })}
                  </p>
                )}
              </article>
            ))}
          </div>
        </SectionShell>

        <SectionShell id="now" num="03" label="NOW" delay={0.15}>
          <ul className="home-now-list">
            {NOW_PROJECTS.map(name => {
              const p = projectsByName[name]
              if (!p) return null
              return (
                <li key={name}>
                  <Link to={projectPath(p.name)} state={archiveOrigin} className="home-now-item">
                    <span className="home-now-item__name">{p.name}</span>
                    <span className="home-now-item__meta">
                      {p.stars > 0 && <span className="home-now-item__stars">{p.stars}★</span>}
                      <span className="home-now-item__lang"><LanguageIcon language={p.language} /></span>
                    </span>
                    <span className="home-now-item__desc">{NOW_DESC[name] || p.description}</span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </SectionShell>

        <SectionShell id="work" num="04" label="WORK" delay={0.2}>
          <div className="home-work-grid">
            {SELECTED_WORK.map(name => {
              const p = projectsByName[name]
              if (!p) return null
              return <WorkCard key={name} project={p} />
            })}
          </div>
          <p className="home-work-more">
            <a href="#/projects">{msg('viewAll')} {projectData?.totalProjects} {msg('projects')}</a>
          </p>
        </SectionShell>

        <SectionShell id="course" num="05" label="COURSE" delay={0.23}>
          <a href="#/courses/git" className="home-course-feature">
            <div className="home-course-feature__visual" aria-hidden="true">
              <GitCourseGraph compact />
            </div>
            <div className="home-course-feature__copy">
              <span className="home-course-feature__label">{GIT_COURSE.episodes.length} {msg('episodes')} {GIT_COURSE.totalDuration}</span>
              <h3>{msg('gitVisualized')}</h3>
              <p>{msg('gitIntro')}</p>
              <span className="home-course-feature__link">{msg('openCourse')}</span>
            </div>
          </a>
        </SectionShell>

        <SectionShell id="stages" num="06" label="STAGES" delay={0.25}>
          <ol className="home-stages">
            {timelineStages.map((stage, i) => (
              <li key={stage.id} className="home-stage">
                <div className="home-stage__head">
                  <span className="home-stage__num">{String(i + 1).padStart(2, '0')}</span>
                  <h3 className="home-stage__name">{stage.label}</h3>
                  <span className="home-stage__range">{stage.period}</span>
                </div>
                <p className="home-stage__desc">{stage.theme}</p>
                <p className="home-stage__outputs">
                  <span className="home-stage__outputs-label">{msg('keyProjects')}</span>
                  {stage.projects.slice(0, 3).map((p, i2) => (
                    <span key={p.name} className="home-stage__output">
                      {i2 > 0 && <span className="home-stage__sep">·</span>}
                      {p.name}
                    </span>
                  ))}
                </p>
                <p className="home-stage__learned">{stage.stageInsight}</p>
              </li>
            ))}
          </ol>
        </SectionShell>

        <SectionShell id="writing" num="07" label="WRITING" delay={0.3}>
          <ul className="home-writing-list">
            {blogIndex.posts.map(post => (
              <li key={post.id}>
                <a href={`#/blog/${post.slug}`} className="home-writing-item">
                  <span className="home-writing-item__date">{post.date.replace(/-/g, '.')}</span>
                  <span className="home-writing-item__title">{post.title}</span>
                  <span className="home-writing-item__time">{post.readTime}</span>
                </a>
              </li>
            ))}
          </ul>
        </SectionShell>

        <SectionShell id="elsewhere" num="08" label="ELSEWHERE" delay={0.35}>
          <ul className="home-elsewhere-list">
            {SOCIAL_LINKS.map(link => (
              <li key={link.name}>
                <a
                  href={link.url}
                  target={isExternal(link.url) ? '_blank' : undefined}
                  rel={isExternal(link.url) ? 'noopener noreferrer' : undefined}
                  className="home-elsewhere-item"
                >
                  <span className="home-elsewhere-item__name">{link.name}</span>
                  <span className="home-elsewhere-item__url">{link.label}</span>
                </a>
              </li>
            ))}
          </ul>

          <footer className="home-footer">
            {projectData?.lastUpdated && <span>{msg('projectDataUpdated')} {projectData.lastUpdated.slice(0, 10)}</span>}
          </footer>
        </SectionShell>
      </div>
    </div>
  )
}

function SectionShell({ id, num, label, delay, children }) {
  return (
    <section
      id={id}
      tabIndex={-1}
      className="home-section"
      style={{ '--home-reveal-delay': `${delay}s` }}
    >
      <header className="home-section__head">
        <span className="home-section__num">{num}</span>
        <h2 className="home-section__title">{label}</h2>
        <span className="home-section__rule" />
      </header>
      <div className="home-section__body">{children}</div>
    </section>
  )
}

function WorkCard({ project }) {
  return (
    <Link
      to={projectPath(project.name)} state={archiveOrigin}
      className="work-card"
    >
      <span className="work-card__marker" aria-hidden="true" />
      <div className="work-card__head">
        <h3 className="work-card__name">{project.name}</h3>
        {project.stars > 0 && <span className="work-card__stars">{project.stars}★</span>}
      </div>
      <p className="work-card__desc">{isEnglish ? profiles[project.name]?.summary || project.description : project.description}</p>
      <div className="work-card__meta">
        <span className="work-card__lang"><LanguageIcon language={project.language} /></span>
        <span className="work-card__category">{categoryLabel(project.category)}</span>
      </div>
    </Link>
  )
}
