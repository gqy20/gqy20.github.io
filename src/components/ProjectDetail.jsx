import { msg } from '../i18n/projects.js'
import { localPath } from '../i18n/routes.js'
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
import blog from '../data/blog/index.js'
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
        {loading ? <div className="profile-hero" role="status"><h1>{name}</h1><div className="profile-placeholder" aria-label={msg('loadingProject')} /></div> :
          error ? <InlineNotice title={msg('couldntLoadThisProject')} action={msg('reload')} onRetry={retry} /> :
          <><h1>{msg('projectNotFound')}</h1><Link to="/projects?view=all">{msg('browseProjects')}</Link></>}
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
          {isArchived && <span>{msg('archived')}</span>}
        </div>
        <h1 tabIndex={-1} ref={heading}>{name}</h1>
        {profile?.title && <h2>{profile.title}</h2>}
        {summary && <p>{summary}</p>}
        {example && <p className="profile-example">{example}</p>}
        <div className="profile-actions">
          {handsOn && <Link to={'/study?studio=' + handsOn}>{msg('tryInTheWorkstation')}</Link>}
          {name === 'vid-agent' && <Link to="/courses/git">{msg('watchTheGitCourse')}</Link>}
          <a href={url} target="_blank" rel="noreferrer"><LuGithub aria-hidden />GitHub</a>
          {homepage && homepage !== url && <a href={homepage} target="_blank" rel="noreferrer">{getLinkText(homepage)}</a>}
        </div>
      </div>
      {name === "bitcat" ? <CatTask /> : profile?.steps ? <ProjectDemo profile={profile} /> :
        <div className="profile-archive"><LuLayers aria-hidden /><span>{project.fullName || name}</span>
          {updatedAt && <time dateTime={updatedAt}>{msg('updated')} {updatedAt.slice(0,10)}</time>}</div>}
    </div>
    <ReadingLinks posts={posts} className="profile-notes" heading={msg('relatedPosts')}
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
      if (document.querySelector("#root[data-project]")) return window.location.replace(localPath(showcasePath(id)))
      navigate('/projects/' + project.name, { replace:true, state })
    },
    laboratory(project, research, options) {
      const desk = { panel:'projects', project, lab:true, depth:0, issueNumber:options.issue,
        scene:{ project, ...options } }
      if (document.querySelector("#root[data-project]")) return window.location.assign(localPath("/#/study" + projectSearch(desk)))
      navigate('/study' + projectSearch(desk), { state:{ desk, fromCatalog:true } })
    },
  }
  return <section className="featured-page">
    <FeaturedCover navigation={navigation} page />
  </section>
}
