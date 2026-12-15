import FeaturedCover from "./FeaturedCover.jsx"
import { SoundButton } from "../Soundscape.jsx"
import { usePointerLight } from '../../hooks/usePointerLight.js'
import CourseCover from '../CourseCover.jsx'
import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { RecoveryBoundary } from '../Recovery.jsx'
import { useLocation } from 'react-router-dom'
import {
  LuClock,
  LuCoffee, LuFilm, LuLayers, LuGitFork, LuLibrary, LuShuffle, LuPin,
  LuBookmark,
} from 'react-icons/lu'
import { lastVisit, savedProgress } from './visits.js'
import blog from '../../data/blog/index.json'
import { timelineStages } from '../../data/timeline.js'
import { GIT_COURSE } from '../../data/gitCourse.js'
import { readStudy } from './ambience.js'
import SheetGrip from './SheetGrip.jsx'
import { readingNote } from './readingNotes.js'
import About from './About.jsx'
import Drawer from './Drawer.jsx'
import StudyLink, { PaperLinks } from './StudyLink.jsx'
import './Folio.css'
import StudioFrame from './studio/Frame.jsx'
import './ProjectScene.css'
import './FeaturedCover.css'

const loadStudio = () => import("./studio/Studio.jsx")
const Studio = lazy(loadStudio)

const covers = {
  '260721_manim_agent': LuFilm, '260629_agent_sdk_patterns': LuLayers,
  '260628_git_claude_hooks': LuGitFork, '260627_rag_kb_survey': LuLibrary,
}

function Shelf({ book }) {
  const last = lastVisit('article')
  return <>
    <div className="sheet-heading">
      <h2 id="sheet-title" tabIndex={-1}>书架</h2>
      <StudyLink to="/blog">博客</StudyLink>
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
      returning.current = true
      return
    }
    const node = dialog.current
    node.showModal()
    const labButton = returning.current && node.querySelector("[data-lab]")
    returning.current = false
    const target = saved.current?.path || (desk.book && '/blog/' + desk.book)
    const savedLink = target && [...node.querySelectorAll('a')].find(a => a.hash === '#' + target)
    if (labButton) labButton.focus({ preventScroll: true })
    else if (savedLink) {
      if (saved.current) node.querySelector('.sheet-scroll').scrollTop = saved.current.top
      else savedLink.scrollIntoView?.({ block: 'nearest' })
      savedLink.focus({ preventScroll: true })
    } else (node.querySelector('.st-terminal textarea:not([readonly])') || node.querySelector('h2'))?.focus({ preventScroll: true })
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
              terminalSession={navigation.terminalSession}
              entryKey={key}
              quick={desk.quick}
              overlayMode={desk.overlay}
              navigateOverlay={overlay => navigation.put({ ...desk, overlay }, !!desk.overlay)}
              navigateApp={app => navigation.put({ ...desk, app, quick:false, overlay: null }, !!desk.app)} />
          </Suspense>
        </RecoveryBoundary>
        {desk.fromStudio && <FeaturedCover navigation={navigation} />}
      </>
    }
    if (panel === 'projects') return <FeaturedCover navigation={navigation} />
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
