import { Link } from "react-router-dom"
import { projectPath } from "../utils/findContent.js"
import { LuPlay } from 'react-icons/lu'
import { ChapterIndex } from './ui/FoldMenu.jsx'
import ReturnLink from './study/ReturnLink.jsx'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useProjectsData } from '../hooks/useProjectsData.js'
import blogIndex from '../data/blog/index.json'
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
  { id: 'about',     num: '01', label: 'ABOUT', text: '自述' },
  { id: 'stack',     num: '02', label: 'STACK', text: '技术栈' },
  { id: 'now',       num: '03', label: 'NOW', text: '在做的事' },
  { id: 'work',      num: '04', label: 'WORK', text: '代表作' },
  { id: 'course',    num: '05', label: 'COURSE', text: '课程' },
  { id: 'stages',    num: '06', label: 'STAGES', text: '成长历程' },
  { id: 'writing',   num: '07', label: 'WRITING', text: '文章' },
  { id: 'elsewhere', num: '08', label: 'ELSEWHERE', text: '联系方式' },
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
  'TrumanWorld': 'AI 居民拥有记忆、关系和自由意志的社会模拟',
  'biotools_agent': '基于 Claude Agent SDK 的生物信息学仓库分析 Agent',
  'IssueLab':    '让数字分身在 GitHub Issues 中协作的多智能体网络',
}

const AGENT_STACK = [
  {
    name: 'Claude Agent SDK',
    role: '可执行的 Python Agent 工作流',
    detail: '14 个项目覆盖 SDK 0.1.18 到 0.2.110 的完整迭代，并在 TrendPluse 中形成生产级重试、超时、指标和结构化输出模式。',
    projects: ['IssueLab', 'rss2cubox', 'manim-agent', 'mind', 'biotools_agent'],
  },
  {
    name: 'Koog',
    role: 'Android 端 Agent 运行时',
    detail: '在 Aura 中接入 Koog 0.8.0，构建可流式对话、可调用本地工具、带记忆和关系状态的 Android AI 陪伴应用。',
    projects: ['Aura'],
  },
  {
    name: 'LangGraph',
    role: '多主体状态编排与世界演化',
    detail: '支撑 TrumanWorld 的记忆、关系、规则治理、事件时间线和多 Agent 协同。',
    projects: ['TrumanWorld'],
  },
  {
    name: 'MCP / FastMCP',
    role: '把外部能力包装成 Agent 工具',
    detail: '把文献、网页、生物数据和领域分析能力接入 Agent 的上下文与行动链路。',
    projects: ['article-mcp', 'crawl-mcp', 'genome-mcp', 'protein-mcp'],
  },
  {
    name: 'Claude Code Skills / Plugins',
    role: '扩展 AI 编程工作台',
    detail: '围绕 Claude Code 做技能、插件和使用数据分析，让开发流程本身变成可增强对象。',
    projects: ['Skills_demo', 'cc_plugins', 'cc-insights'],
  },
  {
    name: 'GitHub Issues',
    role: '可追踪的多 Agent 协作空间',
    detail: '把讨论、分歧、观点演化和最终结论沉淀在 Issues 中，而不是只保留一次性答案。',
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

export default function Hero({ onRun }) {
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
          <ReturnLink to="/about" label="关于我" />
          <h1 className="home-name">
            <span className="home-name__zh">葛庆宇</span>
            <span className="home-name__en">Qingyu Ge</span>
          </h1>
          <p className="home-role">AI Agent 工程 · 开源工具开发</p>
          <button
            type="button"
            className="home-run-trigger"
            aria-haspopup="dialog"
            onClick={() => onRun('intro')}
          >
            <LuPlay aria-hidden />运行 Agent 演示
          </button>
        </div>

        <nav
          id="home-section-nav"
          className="home-nav"
          aria-label="主要章节"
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

        <nav className="home-pages" aria-label="页面导航">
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
            从生物信息学到智能体工程，我用 MCP 和 Claude Agent SDK 开发文献检索与多智能体协作工具。
            {projectData && <>目前有 <em className="js-stat">{projectData.totalProjects}</em> 个项目，
            收获 <em className="js-stat">{projectData.totalStars}</em> 颗 stars。</>}
          </p>
          {error && <p role="alert">项目数据未能加载 <button className="state-button" onClick={retry}>重试</button></p>}
          <p>
            我想知道，智能体能否稳定地调用工具、管理上下文，并留下可复核的记录？
          </p>
          <p>
            我用 Claude Agent SDK 构建了 <em>14</em> 个 Python 项目，
            覆盖了 SDK 从 0.1.18 到 0.2.110 的迭代周期——
            <a href="#/blog/260629_agent_sdk_patterns">复盘沉淀出的 9 个模式</a>。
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
            <a href="#/projects">查看全部 {projectData?.totalProjects} 个项目</a>
          </p>
        </SectionShell>

        <SectionShell id="course" num="05" label="COURSE" delay={0.23}>
          <a href="#/courses/git" className="home-course-feature">
            <div className="home-course-feature__visual" aria-hidden="true">
              <GitCourseGraph compact />
            </div>
            <div className="home-course-feature__copy">
              <span className="home-course-feature__label">{GIT_COURSE.episodes.length} 集 · {GIT_COURSE.totalDuration} · 4K</span>
              <h3>看得见的 Git</h3>
              <p>从对象、暂存区和 commit 开始，一路画到 branch、HEAD、merge、rebase 与撤销。</p>
              <span className="home-course-feature__link">进入课程</span>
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
                  <span className="home-stage__outputs-label">关键产出</span>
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
            {projectData?.lastUpdated && <span>项目数据更新于 {projectData.lastUpdated.slice(0, 10)}</span>}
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
      <p className="work-card__desc">{project.description}</p>
      <div className="work-card__meta">
        <span className="work-card__lang"><LanguageIcon language={project.language} /></span>
        <span className="work-card__category">{project.category}</span>
      </div>
    </Link>
  )
}
