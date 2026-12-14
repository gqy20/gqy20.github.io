import { SoundButton } from "../Soundscape.jsx"
import { usePointerLight } from '../../hooks/usePointerLight.js'
import { useProjectsData } from '../../hooks/useProjectsData.js'
import CourseCover from '../CourseCover.jsx'
import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { RecoveryBoundary } from '../Recovery.jsx'
import { useLocation } from 'react-router-dom'
import {
  LuPlay, LuGithub, LuClock,
  LuEllipsis, LuMessagesSquare, LuPackage, LuCoffee, LuFilm, LuLayers, LuGitFork, LuLibrary, LuShuffle, LuPin,
  LuBookmark, LuLink2, LuCheck, LuFiles, LuFileSearch, LuClipboardCheck,
  LuUserRound, LuNetwork, LuBookOpen, LuDatabase, LuSearch, LuListFilter,
} from 'react-icons/lu'
import { copyText } from '../../utils/clipboard.js'
import { projectLink } from './links.js'
import { lastVisit, savedProgress } from './visits.js'
import blog from '../../data/blog/index.json'
import { timelineStages } from '../../data/timeline.js'
import { PROJECT_TRACES } from '../../data/projectTraces.js'
import { GIT_COURSE } from '../../data/gitCourse.js'
import { GITHUB_URL } from '../../data/social.js'
import { getRuntimeSupportIssue } from '../../utils/godotRuntime.js'
import { readStudy } from './ambience.js'
import { featured } from './featured.js'
import FoldMenu from '../ui/FoldMenu.jsx'
import SheetGrip from './SheetGrip.jsx'
import BackControl from '../ui/BackControl.jsx'
import { readingNote } from './readingNotes.js'
import About from './About.jsx'
import Drawer from './Drawer.jsx'
import { simulate, TrialPreview, townFrame } from './Experiment.jsx'
import StudyLink, { PaperLinks } from './StudyLink.jsx'
import './Folio.css'
import StudioFrame from './studio/Frame.jsx'
import ProjectScene from './ProjectScene.jsx'
import './ProjectScene.css'

function ProjectTools({ desk, repo, evidence, href, EvidenceIcon }) {
  const [compact,setCompact] = useState(()=>window.matchMedia('(max-width: 900px)').matches)
  useEffect(()=>{
    const media=window.matchMedia('(max-width: 900px)')
    const resize=()=>setCompact(media.matches)
    media.addEventListener('change',resize)
    return ()=>media.removeEventListener('change',resize)
  },[])
  const [status, setStatus] = useState('')
  const label = desk.trial != null ? '复制模拟结果链接' : desk.step == null ? '复制项目链接' : '复制当前步骤链接'
  const url = projectLink(desk)
  useEffect(() => {
    if (status !== 'copied') return
    const timer = setTimeout(() => setStatus(''), 1800)
    return () => clearTimeout(timer)
  }, [status])
  function links(close){
    return <>
      <SoundButton />
      <a href={repo} onClick={close} target="_blank" rel="noreferrer" data-tip={compact ? undefined : 'GitHub 源码'} aria-label="源代码">
        <LuGithub aria-hidden />{compact && 'GitHub 源码'}
      </a>
      {href && <a href={href} aria-label={evidence} data-tip={compact ? undefined : evidence} onClick={close} target="_blank" rel="noreferrer">
        <EvidenceIcon aria-hidden />{compact && evidence}
      </a>}
      <div className="project-share">
        <button type="button" data-tip={compact || status ? undefined : label} data-copied={status === 'copied' || undefined} aria-label={label}
          onClick={async () => setStatus(await copyText(url) ? 'copied' : 'manual')}>
          {status === 'copied' ? <LuCheck aria-hidden/> : <LuLink2 aria-hidden/>}
          {compact && status!=='copied' && label}
          <span role="status">{status==='copied'?'已复制':''}</span>
        </button>
        {status === 'manual' && <input aria-label="手动复制链接" autoFocus readOnly
          onFocus={e => e.currentTarget.select()} value={url} onBlur={() => setStatus('')} />}
      </div>
    </>
  }
  return compact ? <FoldMenu className="project-more" id="project-options" label="更多项目操作"
    trigger={<LuEllipsis aria-hidden />}>{links}</FoldMenu>
    : <div className="project-tools" role="group" aria-label="项目资源">{links()}</div>
}

const sources = {
  issuelab: [LuMessagesSquare, '讨论 #61', GITHUB_URL + '/IssueLab/issues/61'],
  'article-mcp': [LuPackage, 'PyPI', 'https://pypi.org/project/article-mcp/'],
}

const fallbackIcons = {
  trumanworld: [LuClock, LuUserRound, LuNetwork, LuBookOpen],
  issuelab: [LuFiles, LuFileSearch, LuSearch, LuClipboardCheck],
  'article-mcp': [LuSearch, LuDatabase, LuListFilter, LuFiles],
}

const loadStudio = () => import('./studio/Studio.jsx')
const Studio = lazy(loadStudio)

function Workbench({ navigation }) {
  const { data } = useProjectsData()
  const { desk, changeProject, selectStep, run, back } = navigation
  const { project: id, step } = desk
  const support = desk.issue || getRuntimeSupportIssue({ probe: false })
  const { name, question, text, action, topic } = featured.find(item => item.id === id)
  const url = data?.allProjects?.find(item => item.name === name)?.url || GITHUB_URL + '/' + name
  const [EvidenceIcon, evidence, href] = step != null && id === 'issuelab'
    ? [LuMessagesSquare, '讨论 #188', GITHUB_URL + '/IssueLab/issues/188']
    : sources[id] || []
  const steps = PROJECT_TRACES[id]
  const [searchTerm, setSearchTerm]=useState('')
  const [missingArt, setMissingArt] = useState(false)
  const [, heading, body] = steps[step] || [null, question, text]
  const playing = step != null
  const trial = desk.trial != null && simulate(id, desk.trial)
  const scroll = useRef(null)
  const experimenting = !!trial
  const scene = id === 'article-mcp' ? {query:searchTerm.trim()}
    : id === 'trumanworld' && playing ? townFrame(step) : playing && id==='issuelab' ? {issue:188} : {}
  useLayoutEffect(() => { scroll.current.scrollTop = 0 }, [id, step, experimenting])

  return <div className="bench">
    <div className="bench-top">
      {(playing || trial) && <BackControl label="项目" onClick={back} />}
      {desk.fromStudio && !playing && !trial && <BackControl label="工作站" onClick={back} />}
      <nav aria-label="精选项目" className="bench-nav">
        {featured.map(({ name, id: tab, topic, Icon }) => (
          <button key={tab} aria-label={name + ' ' + topic} aria-pressed={id === tab}
            onClick={() => { if (id !== tab) changeProject(tab) }}>
            <Icon aria-hidden />{name}
          </button>
        ))}
      </nav>
      <ProjectTools key={id + ':' + step + ':' + desk.trial} desk={desk} repo={url} {...{evidence,href,EvidenceIcon}}/>
    </div>
    <div className={'sheet-scroll bench-body' + (trial ? ' in-trial' : '')} ref={scroll}>
      {trial ? <TrialPreview project={id} trial={trial}
        toggle={i => navigation.put({ ...desk, trial: desk.trial ^ (1 << i) }, true)} /> : <>
        <div className="project-intro" key={id}>
        <div className="bench-copy" aria-live="polite">
          <small>{playing ? String(step+1).padStart(2,"0")+" / 04" : topic}</small>
          <h2 id="sheet-title" tabIndex={-1}>{heading}</h2>
          <p key={id + step}>{body}</p>
          <div className="project-actions">
            <button className="ink-action" data-lab data-tip={support === "secure-context" ? "完整演示需 HTTPS，可在此体验" : undefined} onClick={() => navigation.laboratory(id,false,scene)}>{action}</button>
            {!playing && !support && <button className="watch-demo" data-run onClick={() => run(id)}><LuPlay aria-hidden />观看演示</button>}
          </div>
        </div>
        <ProjectScene project={id} term={searchTerm} setTerm={setSearchTerm} step={step} active={!desk.lab && !desk.run} launch={(options)=>navigation.laboratory(id,false,options)}/>
        </div>
        {playing && <div className={'sheet-steps steps-' + id} role="group" aria-label="项目步骤">
          {steps.map(([label], i) => {
            const Icon = fallbackIcons[id][i]
            return <button key={i} aria-current={step === i ? 'step' : undefined}
              onClick={() => selectStep(i)}>
              <i aria-hidden>{missingArt ? <Icon /> :
                <img src="/study/steps.webp" alt="" draggable={false} onError={() => setMissingArt(true)} />}</i>
              <span>{label}</span>
            </button>
          })}
        </div>}
      </>}
    </div>
    {trial && <button className="ink-action trial-continue" data-lab onClick={() => navigation.laboratory(id,false,{mask:desk.trial})}>{action}</button>}
  </div>
}

const covers = {
  '260721_manim_agent': LuFilm, '260629_agent_sdk_patterns': LuLayers,
  '260628_git_claude_hooks': LuGitFork, '260627_rag_kb_survey': LuLibrary,
}

function Shelf({ book }) {
  const last = lastVisit('article')
  return <>
    <div className="sheet-heading">
      <h2 id="sheet-title" tabIndex={-1}>技术笔记</h2>
      <StudyLink to="/blog">全部文章</StudyLink>
    </div>
    <div className="sheet-scroll shelf-list">
      {blog.posts.map(post => {
        const Cover = covers[post.id] || LuLibrary
        const progress = savedProgress(post.slug)
        return <StudyLink key={post.slug} post={post} className="sheet-row" data-picked={post.slug === book || undefined}
          aria-label={post.title + (last === post.slug ? '，上次阅读' : '')}>
          <i className="note-cover"><Cover aria-hidden />
            {last === post.slug && <LuBookmark className="last-mark" aria-label="上次阅读" fill="currentColor" />}
          </i>
          <span>{readingNote(post)[0]}</span>
          <small>{progress ? '续读 ' + progress.percent + '%' : post.readTime}</small>
        </StudyLink>
      })}
    </div>
  </>
}

function Corkboard() {
  return <>
    <div className="sheet-heading">
      <h2 id="sheet-title" tabIndex={-1}>成长历程</h2>
      <StudyLink to="/journey">完整时间线</StudyLink>
    </div>
    <div className="sheet-scroll board-notes">
      {timelineStages.map((stage, i) => (
        <StudyLink key={stage.id} to={'/journey?stage=' + stage.id}>
          <LuPin aria-hidden /><small>{stage.period}</small>
          <h3>{stage.theme}</h3>
          <p>{stage.projects.filter(p => p.highlight).map(p => p.name).slice(0, 2).join(' · ') || stage.projects[0].name}</p>
          <img onError={e => { e.currentTarget.hidden = true }} src={'/study/preview/' + ['day','noon','dusk','night'][i] + '.webp'} alt="" />
        </StudyLink>
      ))}
    </div>
  </>
}

const lessons = {
  '01': 'Git 保存了什么？', '02': 'git add 与暂存区', '03': '拆开一次提交', '04': '分支为什么这么快？',
  '05': 'HEAD 指向谁？', '06': '合并与冲突', '07': 'rebase 如何改写历史', '08': '三种撤销方式',
}

function Notebook() {
  return <>
    <div className="sheet-heading">
      <h2 id="sheet-title" tabIndex={-1}>{GIT_COURSE.title}</h2>
      <StudyLink to="/courses/git">进入课程</StudyLink>
    </div>
    <div className="sheet-scroll episodes">
      {GIT_COURSE.episodes.map(ep => ep.url ?
        <a href={ep.url} target="_blank" rel="noreferrer" className="sheet-row" key={ep.number}
          aria-label={'第 ' + ep.number + ' 集，' + ep.title + '，' + ep.duration}>
          <CourseCover episode={ep} />
          <span><small>{ep.number}　·　{ep.duration}</small>{lessons[ep.number] || ep.title}</span>
        </a> : <div className="sheet-row pending" key={ep.number}><CourseCover episode={ep} /><span><small>{ep.number}　·　待发布</small>{lessons[ep.number] || ep.title}</span></div>)}
    </div>
  </>
}

function Coffee({ navigation }) {
  const index = navigation.desk.pick
  const post = blog.posts[index]
  const [title, teaser] = readingNote(post)
  function shuffle() {
    const advance = 1 + Math.floor(Math.random() * (blog.posts.length - 1))
    navigation.put({ ...navigation.desk, pick: (index + advance) % blog.posts.length }, true)
  }
  return <>
    <div className="sheet-scroll coffee-paper" aria-live="polite" key={index}>
      <LuCoffee aria-hidden />
      <small><LuClock aria-hidden />{post.readTime}</small>
      <h2 id="sheet-title" tabIndex={-1}>{title}</h2>
      <p>{teaser}</p>
    </div>
    <div className="sheet-actions">
      <StudyLink post={post} className="ink-action">开始阅读</StudyLink>
      <button onClick={shuffle} disabled={blog.posts.length < 2}><LuShuffle aria-hidden />换一篇</button>
    </div>
  </>
}

// Hold the last paper briefly on history POP, so browser Back also animates out.
export default function FolioLayer({ navigation, ...props }) {
  const active = !!navigation.desk?.panel
  useEffect(() => {
    if (navigation.inside && !active && !navigator.connection?.saveData) {
      loadStudio().catch(() => {}) // Opening the computer will retry.
    }
  }, [navigation.inside, active])
  const [previous, setPrevious] = useState(null)
  useLayoutEffect(() => {
    if (active) {
      setPrevious(navigation)
      return
    }
    if (!previous) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setPrevious(null)
      return
    }
    const duration = previous.desk.panel === "studio" && !previous.desk.quick ? 470 : 300
    const timer = setTimeout(() => setPrevious(null), duration)
    return () => clearTimeout(timer)
  }, [active, navigation, previous])
  const current = active ? navigation : previous
  useLayoutEffect(() => {
    if (!current) navigation.restoreFocus()
  }, [current, navigation.restoreFocus])
  if (!current) return null
  return <Folio key={current.desk.fromStudio ? 'studio' : current.desk.panel} navigation={current} leaving={!active} {...props} />
}

function Folio({ navigation, visible, leaving, ambience }) {
  const { desk, close, back } = navigation
  const { panel, origin } = desk
  useLayoutEffect(() => {
    if (!navigation.inside || !visible || !origin || desk.quick) return
    const layer = document.querySelector(".study-layer")
    if (!layer) return
    layer.querySelector(".study-room").style.transformOrigin = origin.x + "px " + origin.y + "px"
    layer.dataset.focus = panel
    return () => { delete layer.dataset.focus }
  }, [navigation.inside, visible, origin, panel, desk.quick])
  const dialog = useRef(null)
  useLayoutEffect(() => {
    if (!leaving) return
    // Changing CSS direction alone leaves a finished animation at its end.
    for (const animation of dialog.current.getAnimations?.() || []) {
      if (animation.effect?.getTiming().direction === "reverse") animation.currentTime = 0
    }
  }, [leaving])
  const paper = usePointerLight(visible && !leaving)
  const { key } = useLocation()
  const saved = useRef(readStudy(key))
  const returning = useRef(false)

  useLayoutEffect(() => {
    if (!visible) {
      returning.current = desk.lab ? 'lab' : 'run'
      return
    }
    const node = dialog.current
    node.showModal()
    const runButton = returning.current && node.querySelector(returning.current === 'lab' ? '[data-lab]' : '[data-run]')
    returning.current = false
    const target = saved.current?.path || (desk.book && '/blog/' + desk.book)
    const savedLink = target && [...node.querySelectorAll('a')].find(a => a.hash === '#' + target)
    if (runButton) runButton.focus({ preventScroll: true })
    else if (savedLink) {
      if (saved.current) node.querySelector('.sheet-scroll').scrollTop = saved.current.top
      else savedLink.scrollIntoView?.({ block: 'nearest' })
      savedLink.focus({ preventScroll: true })
    } else node.querySelector('h2')?.focus({ preventScroll: true })
    return () => node.close()
  }, [visible])

  function content() {
    if (panel === 'studio' || desk.fromStudio) {
      const projects = () => desk.quick ? navigation.terminalRoute('projects') : navigation.open('projects')
      const fallback = (failed) => desk.fromStudio ? null : <StudioFrame back={back} projects={projects}>
        <div className="st-loading" role={failed ? "alert" : "status"}>
          {failed ? "工作站未能打开，可先浏览精选项目。" : "›_"}
        </div>
      </StudioFrame>
      // The project panel is available even while the optional games are loading.
      return <>
        <RecoveryBoundary path={panel} local={fallback(true) || <></>}>
          <Suspense fallback={fallback(false)}>
            <Studio back={back} projects={projects} app={desk.fromStudio ? 'projects' : desk.app || 'desktop'}
              onRoute={navigation.terminalRoute}
              quick={desk.quick}
              overlayMode={desk.overlay}
              navigateOverlay={overlay => navigation.put({ ...desk, overlay }, !!desk.overlay)}
              navigateApp={app => navigation.put({ ...desk, app, quick:false, overlay: null }, !!desk.app)} />
          </Suspense>
        </RecoveryBoundary>
        {desk.fromStudio && <Workbench navigation={navigation} />}
      </>
    }
    if (panel === 'projects') return <Workbench navigation={navigation} />
    if (panel === 'articles') return <Shelf book={desk.book} />
    if (panel === 'history') return <Corkboard />
    if (panel === 'coffee') return <Coffee navigation={navigation} />
    if (panel === 'course') return <Notebook />
    if (panel === 'about') return <About navigation={navigation} />
    if (panel === 'drawer') return <Drawer ambience={ambience} close={close} openLab={navigation.laboratory} />
    return <Shelf />
  }

  return (
    <dialog className={'study-sheet paper-' + panel + (desk.quick ? ' home-console' : '') + (desk.fromStudio ? ' from-studio' : '') + (leaving ? ' closing' : '')} ref={dialog} aria-labelledby="sheet-title"
      style={origin && { '--ox': origin.x + 'px', '--oy': origin.y + 'px', '--monitor-w':origin.width ? origin.width / window.innerWidth : .12, '--monitor-h':origin.height ? origin.height / window.innerHeight : .12 }}
      onCancel={e => {
        e.preventDefault()
        if (leaving) return
        const overlay = dialog.current.querySelector('[data-terminal-close]')
        if (overlay) overlay.click()
        else back()
      }}
      onClick={e => { if (!leaving && e.target === e.currentTarget) close() }}>
      <div className="sheet-paper" ref={paper}>
        <div className="paper-light" data-light aria-hidden />
        {panel !== "studio" && panel !== "projects" && <SoundButton />}
        {panel!=='studio' && <SheetGrip onDismiss={back} />}
        <PaperLinks active={visible && !leaving}>{content()}</PaperLinks>
      </div>
    </dialog>
  )
}
