import { msg } from '../../i18n/study.js'
import LanguageLink from '../ui/LanguageLink.jsx'
import { localPath } from '../../i18n/routes.js'
import { townPage, projectLabel } from '../../data/portfolio.js'
import { TerminalButton } from "../QuickTerminal.jsx"
import { showcasePath } from "../../data/showcase.js"
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { LuGithub, LuEllipsis, LuMessagesSquare, LuPackage, LuLink2, LuCheck,
  LuMonitor, LuImages, LuBookMarked, LuLayoutGrid } from "react-icons/lu"
import { SoundButton } from '../Soundscape.jsx'
import HomeMark from '../ui/HomeMark.jsx'
import RoomMark from '../ui/RoomMark.jsx'
import { SearchButton } from '../ui/SiteSearch.jsx'
import { useSectionLinks } from '../../hooks/useSectionLinks.js'
import FoldMenu from '../ui/FoldMenu.jsx'
import { copyText } from '../../utils/clipboard.js'
import { GITHUB_URL } from '../../data/social.js'
import { featured } from './featured.js'
import ProjectScene from './ProjectScene.jsx'
import blog from '../../data/blog/index.js'
import { readingNote } from './readingNotes.js'

function ProjectTools({ id, repo, evidence, href, EvidenceIcon }) {
  const [compact,setCompact] = useState(()=>window.matchMedia('(max-width: 900px)').matches)
  useEffect(()=>{
    const media=window.matchMedia('(max-width: 900px)')
    const resize=()=>setCompact(media.matches)
    media.addEventListener('change',resize)
    return ()=>media.removeEventListener('change',resize)
  },[])
  const [status, setStatus] = useState('')
  const label = msg('copyProjectLink')
  const url = window.location.origin + localPath(showcasePath(id))
  useEffect(() => {
    if (status !== 'copied') return
    const timer = setTimeout(() => setStatus(''), 1800)
    return () => clearTimeout(timer)
  }, [status])
  function links(close){
    return <>
      <a href={repo} onClick={close} target="_blank" rel="noreferrer" data-tip={compact ? undefined : msg('sourceOnGithub')} aria-label={msg('sourceCode')}>
        <LuGithub aria-hidden />{compact && msg('sourceOnGithub')}
      </a>
      {href && <a href={href} aria-label={evidence} data-tip={compact ? undefined : evidence} onClick={close} target="_blank" rel="noreferrer">
        <EvidenceIcon aria-hidden />{compact && evidence}
      </a>}
      <div className="project-share">
        <button type="button" data-tip={compact || status ? undefined : label} data-copied={status === 'copied' || undefined} aria-label={label}
          onClick={async () => setStatus(await copyText(url) ? 'copied' : 'manual')}>
          {status === 'copied' ? <LuCheck aria-hidden/> : <LuLink2 aria-hidden/>}
          {compact && status!=='copied' && label}
          <span role="status">{status==='copied'?msg('copied'):''}</span>
        </button>
        {status === 'manual' && <input aria-label={msg('copyLinkManually')} autoFocus readOnly
          onFocus={e => e.currentTarget.select()} value={url} onBlur={() => setStatus('')} />}
      </div>
    </>
  }
  return compact ? <div className="cover-tools"><SoundButton /><FoldMenu className="project-more" id="project-options" label={msg('moreProjectActions')}
    trigger={<LuEllipsis aria-hidden />}>{links}</FoldMenu></div>
    : <div className="project-tools" role="group" aria-label={msg('projectResources')}><SoundButton />{links()}</div>
}

const sources = {
  trumanworld: [LuImages, msg('townScreenshot'), GITHUB_URL + "/TrumanWorld/blob/main/docs/images/world-view.jpg"],
  issuelab: [LuMessagesSquare, msg('discussion61'), GITHUB_URL + '/IssueLab/issues/61'],
  'article-mcp': [LuPackage, 'PyPI', 'https://pypi.org/project/article-mcp/'],
}

export default function FeaturedCover({ navigation, page = false }) {
  const { desk, changeProject, back } = navigation
  const link = useSectionLinks(page)
  const { project: id } = desk
  const { name, question, text, action, topic } = featured.find(item => item.id === id)
  const url = GITHUB_URL + "/" + name
  const [EvidenceIcon, evidence, href] = sources[id]
  const [searchTerm, setSearchTerm]=useState('')
  const scroll = useRef(null)
  const scene = id === "article-mcp" ? { query:searchTerm.trim() } : {}
  useLayoutEffect(() => { scroll.current.scrollTop = 0 }, [id])

  const { pathname, search } = useLocation()
  const start = useRef(null)
  const current = featured.findIndex(item => item.id === id)
  const post = blog.posts.find(item => item.projects?.includes(name.toLowerCase()))
  const parent = desk.fromStudio ? msg('workstation') : desk.fromAbout ? msg('notebook') : navigation.inside ? msg('study') : msg('home')
  useEffect(() => {
    if (desk.lab || navigator.connection?.saveData) return
    const timer = setTimeout(() => import("../lab/Laboratory.jsx").catch(() => {}), id === "article-mcp" ? 0 : 200)
    return () => clearTimeout(timer)
  }, [desk.lab, id])
  function cycle(delta) {
    changeProject(featured[(current + delta + featured.length) % featured.length].id)
  }
  useEffect(() => {
    if (desk.lab) return
    function move(event) {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
          event.target.closest?.('input,textarea,select,[contenteditable],.fold-menu') ||
          document.querySelector('.home-console[open],.site-search[open],.project-more [aria-expanded=true]')) return
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
      event.preventDefault()
      cycle(event.key === 'ArrowLeft' ? -1 : 1)
    }
    document.addEventListener('keydown', move)
    return () => document.removeEventListener('keydown', move)
  })
  function launch(options) {
    const box = scroll.current.querySelector(".project-intro > :last-child")?.getBoundingClientRect()
    const frame = box?.width && box.height ? {
      x:(box.x + box.width/2) / innerWidth, y:(box.y + box.height/2) / innerHeight,
      width:box.width / innerWidth, height:box.height / innerHeight,
    } : null
    navigation.laboratory(id, false, { ...options, frame })
  }

  return <div className="bench cover" data-project={id}>
    <header className="bench-top">
      {page ? <HomeMark compact /> : <button className="cover-origin" aria-label={msg('backTo') + parent} data-tip={parent} onClick={back}>
        {desk.fromStudio ? <LuMonitor aria-hidden /> : <RoomMark />}
      </button>}
      <LanguageLink />
      {page && <><TerminalButton /><SearchButton /></>}
      <ProjectTools key={id} id={id} repo={url} {...{evidence,href,EvidenceIcon}}/>
    </header>
    <div className="sheet-scroll bench-body" ref={scroll}
      onTouchStart={event => {
        start.current = event.touches.length === 1 && !event.target.closest('input,button,a') ? event.touches[0] : null
      }}
      onTouchEnd={event => {
        const from = start.current
        start.current = null
        if (!from) return
        const dx = event.changedTouches[0].clientX - from.clientX
        const dy = event.changedTouches[0].clientY - from.clientY
        if (Math.abs(dx) > Math.max(62,Math.abs(dy)*2)) cycle(dx < 0 ? 1 : -1)
      }}>
      <div className="project-intro" key={id}>
        <div className="bench-copy" aria-live="polite">
          <small>{topic}</small>
          <h2 id="sheet-title" tabIndex={-1}>{question}</h2>
          <p>{text}</p>
          <div className="project-actions">
            <button className="ink-action" data-lab onClick={() => launch(scene)}>{action}</button>
          </div>
          <div className="cover-reading">
            {id === 'trumanworld' && <a href={localPath(townPage.path+'#reel')}>{msg('ue5Gameplay')}</a>}
            {id === 'trumanworld' && <a href={localPath(townPage.path+'#stages')}>{msg('meetingExperimentAndReplay')}</a>}
            {post && <Link to={'/blog/'+post.slug} state={{ sourcePanel:page ? 'profile' : 'projects', sourcePath:pathname+search }}>
              <LuBookMarked/>{readingNote(post)[0]}</Link>}
            {id === 'article-mcp' && <a href={url+'#5-个核心工具'} target="_blank" rel="noreferrer"><LuBookMarked/>{msg('toolDefinitions')}</a>}
          </div>
        </div>
        <ProjectScene project={id} term={searchTerm} setTerm={setSearchTerm} active={!desk.lab} launch={launch}/>
      </div>
    </div>
    <nav aria-label={msg('featuredProjects')} className="bench-nav">
      {featured.map(({ name, id: tab, topic, Icon }) => (
        <button key={tab} aria-label={projectLabel(name) + ' ' + topic} aria-pressed={id === tab}
          onClick={() => { if (id !== tab) changeProject(tab) }}>
          <Icon aria-hidden /><span>{projectLabel(name)}</span>
        </button>
      ))}
      <a {...link("projects")} aria-label={msg('projectDirectory')} data-tip={msg('allProjects')} className="cover-directory"><LuLayoutGrid aria-hidden /></a>
    </nav>
  </div>
}
