import { projectSearchInfo } from "../data/projectSearch.js"
import { CatTask } from "./BitCatTask.jsx"
import { showcasePath } from "../data/showcase.js"
import { useLayoutEffect, useRef } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { LuGithub, LuLayers } from 'react-icons/lu'
import PageHeader from './PageHeader.jsx'
import { InlineNotice } from './Recovery.jsx'
import { useProjectsData } from '../hooks/useProjectsData.js'
import { getPortfolioTrack } from '../utils/portfolioProjects.js'
import { getLinkText } from '../utils/projectUtils.js'
import { profiles } from '../data/projectProfiles.js'
import blog from '../data/blog/index.json'
import { featured } from './study/featured.js'
import { projectSearch } from './study/links.js'
import ReadingLinks from './ReadingLinks.jsx'
import { readStudy, remember } from './study/ambience.js'
import { usePageSound } from './Soundscape.jsx'
import FeaturedCover from "./study/FeaturedCover.jsx"
import ProjectDemo from './ProjectDemo.jsx'
import './ProjectDetail.css'


export default function ProjectDetail() {
  const { name } = useParams()
  const { data, loading, error, retry } = useProjectsData()
  const project = data?.allProjects.find(p => p.name.toLowerCase() === name.toLowerCase())
  const demo = featured.find(item => item.name.toLowerCase() === name.toLowerCase())
  usePageSound(demo?.id || 'projects')
  if (demo) return <FeaturedPage demo={demo} />
  return <section className="project-detail">
    <PageHeader />
    {project ? <Profile key={name} project={project} /> :
      <div className="profile-wrap">
        {loading ? <div className="profile-hero" role="status"><h1>{name}</h1><div className="profile-placeholder" aria-label="读取项目" /></div> :
          error ? <InlineNotice title="项目暂时无法读取" action="重新加载" onRetry={retry} /> :
          <><h1>没找到这个项目</h1><Link to="/projects?view=all">浏览项目目录</Link></>}
      </div>}
  </section>
}

function Profile({ project }) {
  const { name, language, url, homepage, isArchived, license, updatedAt } = project
  const profile = profiles[name]
  const example = projectSearchInfo[name.toLowerCase()]?.[1]
  const { key, pathname } = useLocation()
  const heading = useRef(null)
  const posts = blog.posts.filter(post => post.published !== false && post.projects?.includes(name.toLowerCase()))
  const summary = profile?.summary || (!project.description?.includes('暂无描述') && project.description)
  useLayoutEffect(() => {
    window.scrollTo(0, readStudy('profile:' + key, 0))
    heading.current.focus({ preventScroll:true })
    return () => remember('profile:' + key, window.scrollY)
  }, [key])
  const handsOn = { poolhall:'pool', werewolf:'wolf' }[name]
  return <div className="profile-wrap">
    <div className="profile-hero">
      <div className="profile-text">
        <div className="profile-meta">
          <strong>{getPortfolioTrack(project).label}</strong>
          {language && language !== 'Unknown' && <span>{language}</span>}
          {license && license !== 'Other' && <span>{license}</span>}
          {isArchived && <span>已归档</span>}
        </div>
        <h1 tabIndex={-1} ref={heading}>{name}</h1>
        {profile?.title && <h2>{profile.title}</h2>}
        {summary && <p>{summary}</p>}
        {example && <details className="profile-example"><summary>使用场景</summary><p>{example}</p></details>}
        <div className="profile-actions">
          {handsOn && <Link to={'/study?studio=' + handsOn}>在工作站体验</Link>}
          {name === 'vid-agent' && <Link to="/courses/git">观看 Git 课程</Link>}
          <a href={url} target="_blank" rel="noreferrer"><LuGithub aria-hidden />GitHub</a>
          {homepage && homepage !== url && <a href={homepage} target="_blank" rel="noreferrer">{getLinkText(homepage)}</a>}
        </div>
      </div>
      {name === "bitcat" ? <CatTask /> : profile?.steps ? <ProjectDemo profile={profile} /> :
        <div className="profile-archive"><LuLayers aria-hidden /><span>{project.fullName || name}</span>
          {updatedAt && <time dateTime={updatedAt}>更新于 {updatedAt.slice(0,10)}</time>}</div>}
    </div>
    <ReadingLinks posts={posts} className="profile-notes" heading="相关文章"
      state={{ sourcePanel: 'profile', sourcePath: pathname }} />
  </div>
}

function FeaturedPage({ demo }) {
  const navigate = useNavigate()
  const { state } = useLocation()
  const navigation = {
    desk: { project:demo.id },
    changeProject(id) {
      const project = featured.find(item => item.id === id)
      if (document.querySelector("#root[data-project]")) return window.location.replace(showcasePath(id))
      navigate('/projects/' + project.name, { replace:true, state })
    },
    laboratory(project, research, options) {
      const desk = { panel:'projects', project, lab:true, depth:0, issueNumber:options.issue,
        scene:{ project, ...options } }
      if (document.querySelector("#root[data-project]")) return window.location.assign("/#/study" + projectSearch(desk))
      navigate('/study' + projectSearch(desk), { state:{ desk, fromCatalog:true } })
    },
  }
  return <section className="featured-page">
    <FeaturedCover navigation={navigation} page />
  </section>
}
