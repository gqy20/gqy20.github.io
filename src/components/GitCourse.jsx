import { usePageSound } from './Soundscape.jsx'
import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { LuPlay, LuRotateCw, LuX, LuLink2, LuCheck, LuFlaskConical, LuListVideo } from 'react-icons/lu'
import { copyText } from '../utils/clipboard.js'
import PageHeader from './PageHeader.jsx'
import CourseCover from './CourseCover.jsx'
import LessonPreview from './LessonPreview.jsx'
import GitCourseTitleMark from './GitCourseTitleMark.jsx'
import { GIT_COURSE as course, gitExperiments as experiments, getBilibiliPlayerUrl } from '../data/gitCourse.js'
import './GitCourse.css'

const GitLab = lazy(() => import('./git-lab/GitLab.jsx'))
const key = 'gqy20:git-lesson'
const compactLayout = '(max-width:900px), (max-height:540px)'

function Directory({ compact, drawer, children }) {
  if (!compact)
    return (
      <aside className="lesson-directory" aria-label="课程目录">
        {children}
      </aside>
    )
  return (
    <dialog
      className="lesson-directory lesson-drawer"
      ref={drawer}
      aria-label="课程目录"
      onClick={(e) => {
        if (e.target !== e.currentTarget) return
        const box = e.currentTarget.getBoundingClientRect()
        if (e.clientY < box.top || e.clientX < box.left || e.clientX > box.right) e.currentTarget.close()
      }}
    >
      <header>
        <strong>课程目录</strong>
        <button aria-label="收起目录" onClick={() => drawer.current.close()}>
          <LuX />
        </button>
      </header>
      {children}
    </dialog>
  )
}
function lastLesson() {
  try {
    return JSON.parse(localStorage.getItem(key)) || {}
  } catch {
    return {}
  }
}

export default function GitCourse() {
  const { search, state } = useLocation()
  const navigate = useNavigate()
  const params = new URLSearchParams(search)
  const [saved] = useState(lastLesson)
  const number = params.get('episode') || saved.number
  const lesson = course.episodes.find((e) => e.number === number) || course.episodes[0]
  const [compact, setCompact] = useState(() => window.matchMedia(compactLayout).matches)
  const [browsing, setBrowsing] = useState(null)
  const currentLesson = useRef(null)
  const season = (compact && browsing) || lesson.season
  const episodes = course.episodes.filter((e) => e.season === season)
  const position = course.episodes.indexOf(lesson)
  const [playing, setPlaying] = useState(false)
  const [peek, setPeek] = useState(null)
  const previewTimer = useRef(null)
  function clearPeek() {
    clearTimeout(previewTimer.current)
    setPeek(null)
  }
  function preview(e) {
    clearPeek()
    if (!playing && !lab && lesson !== e) previewTimer.current = setTimeout(() => setPeek(e), 220)
  }
  useEffect(() => () => clearTimeout(previewTimer.current), [])
  const [retry, reload] = useState(0)
  const [shared, setShared] = useState(null)
  const drawer = useRef(null)
  const play = useRef(null)
  const close = useRef(null)
  const hasLab = experiments.has(lesson.number)
  const lab = hasLab && params.get('mode') === 'lab'
  const [visited, setVisited] = useState(null)
  const shareURL =
    window.location.origin + '/courses/git/?episode=' + lesson.number + (lab ? '&mode=lab' : '')
  usePageSound(playing && !lab ? 'silent' : 'courses')

  useLayoutEffect(() => {
    window.scrollTo(0, 0)
    const media = window.matchMedia(compactLayout)
    function resize() {
      drawer.current?.close()
      setCompact(media.matches)
      setBrowsing(null)
      clearPeek()
    }
    media.addEventListener('change', resize)
    return () => media.removeEventListener('change', resize)
  }, [])
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify({ number: lesson.number }))
    } catch {
      /* optional */
    }
    if (lab) {
      setPlaying(false)
      setVisited(lesson.number)
    }
    setShared(null)
  }, [lesson.number, lab])
  useEffect(() => {
    if (shared !== 'copied') return
    const id = setTimeout(() => setShared(null), 1500)
    return () => clearTimeout(id)
  }, [shared])
  useLayoutEffect(() => {
    if (playing) close.current?.focus({ preventScroll: true })
  }, [playing])
  function stop() {
    setPlaying(false)
    requestAnimationFrame(() => play.current?.focus({ preventScroll: true }))
  }
  function select(e, practice = false, autoplay = true) {
    drawer.current?.close()
    setBrowsing(null)
    clearPeek()
    setPlaying(!practice && autoplay)
    if (e.number !== lesson.number || practice !== !!lab) {
      navigate(
        { search: '?episode=' + e.number + (practice ? '&mode=lab' : '') },
        { replace: true, state, preventScrollReset: true },
      )
    }
  }

  return (
    <section
      className="git-course-page" data-lesson={lesson.number}
      data-practice={!!lab}
      onKeyDown={(e) => {
        if (drawer.current?.open) return
        if (playing && e.key === 'Escape' && !e.defaultPrevented) {
          e.preventDefault()
          stop()
        }
      }}
    >
      <PageHeader />
      <div className="lesson-shell">
        <header className="lesson-heading">
          <h1>
            看得见的 <GitCourseTitleMark />
          </h1>
          {hasLab && (
            <div className="lesson-modes" role="group" aria-label="学习方式" data-lab-mode={!!lab}>
              <button aria-pressed={!lab} onClick={() => select(lesson)}>
                <LuPlay aria-hidden /> 视频
              </button>
              <button aria-pressed={!!lab} onClick={() => select(lesson, true)}>
                <LuFlaskConical aria-hidden /> 动手试试
              </button>
            </div>
          )}
          <span>
            {course.episodes.length} 集 · {course.totalDuration}
          </span>
        </header>
        <div className="lesson-layout">
          <div className="lesson-main">
            <div className="lesson-stage">
              {(lab || visited === lesson.number) && (
                <div className="lesson-practice" hidden={!lab}>
                  <Suspense
                    fallback={
                      <div className="git-loading" role="status">
                        准备实验…
                      </div>
                    }
                  >
                    <GitLab number={lesson.number} key={lesson.number} />
                  </Suspense>
                </div>
              )}
              {!lab && (
                <div className="lesson-screen" id="lesson-screen">
                  {playing ? (
                    <iframe
                      key={lesson.bvid + retry}
                      src={getBilibiliPlayerUrl(lesson.bvid)}
                      title={'播放：' + lesson.title}
                      allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
                      referrerPolicy="strict-origin-when-cross-origin"
                    />
                  ) : (
                    <button
                      className="lesson-cover"
                      aria-label={'播放第 ' + lesson.number + ' 集：' + lesson.title}
                      ref={play}
                      onClick={() => setPlaying(true)}
                    >
                      <CourseCover key={lesson.number} episode={lesson} />
                      <span className="lesson-play">
                        <LuPlay aria-hidden />
                      </span>
                      {peek && <LessonPreview episode={peek} key={peek.number} />}
                    </button>
                  )}
                </div>
              )}
            </div>
            <div className="lesson-foot">
              <small>EP.{lesson.number}</small>
              <strong>{lesson.short}</strong>
              <div>
                <a href={lesson.url} target="_blank" rel="noreferrer">
                  B 站观看
                </a>
                {playing && (
                  <button
                    data-tip="重新加载"
                    aria-label="重新加载播放器"
                    onClick={() => reload((n) => n + 1)}
                  >
                    <LuRotateCw />
                  </button>
                )}
                <button
                  aria-label={shared === 'copied' ? '已复制' : '复制本集链接'}
                  data-tip={shared === 'copied' ? '已复制' : '复制本集链接'}
                  onClick={async () => setShared((await copyText(shareURL)) ? 'copied' : 'manual')}
                >
                  {shared === 'copied' ? <LuCheck /> : <LuLink2 />}
                </button>
                {playing && (
                  <button ref={close} data-tip="收起播放器" aria-label="收起播放器" onClick={stop}>
                    <LuX />
                  </button>
                )}
              </div>
            </div>
            {shared === 'manual' && (
              <input
                autoFocus
                aria-label="本集链接"
                value={shareURL}
                readOnly
                onFocus={(e) => e.target.select()}
                onBlur={() => setShared(null)}
              />
            )}
            <div className="lesson-summary">
              <h2>{lesson.title}</h2>
              <p>{lesson.description}</p>
            </div>
            {compact && (
              <nav className="lesson-mobile" aria-label="切换课程">
                <button
                  disabled={!position}
                  onClick={() => select(course.episodes[position - 1], false, playing)}
                >
                  上一集
                </button>
                <button
                  aria-haspopup="dialog"
                  onClick={() => {
                    setBrowsing(null)
                    drawer.current.showModal()
                    currentLesson.current?.focus()
                  }}
                >
                  <LuListVideo />
                  课程目录
                </button>
                <button
                  disabled={position === course.episodes.length - 1}
                  onClick={() => select(course.episodes[position + 1], false, playing)}
                >
                  下一集
                </button>
              </nav>
            )}
          </div>
          <Directory compact={compact} drawer={drawer}>
            <nav
              className="lesson-seasons"
              style={{
                '--count': course.seasons.length,
                '--selection': course.seasons.indexOf(season),
              }}
              aria-label="选择季度"
            >
              {course.seasons.map((name) => (
                <button
                  key={name}
                  aria-pressed={name === season}
                  onClick={() => {
                    if (compact) setBrowsing(name)
                    else if (lesson.season !== name)
                      select(
                        course.episodes.find((e) => e.season === name),
                        false,
                        false,
                      )
                  }}
                >
                  {name}
                </button>
              ))}
            </nav>
            <ol data-current={season === lesson.season} style={{ '--selection': episodes.indexOf(lesson) }}>
              {episodes.map((e) => (
                <li
                  key={e.number}
                  onPointerEnter={(event) => {
                    if (!compact && event.pointerType === 'mouse') preview(e)
                  }}
                  onPointerLeave={clearPeek}
                  onFocus={() => !compact && preview(e)}
                  onBlur={clearPeek}
                >
                  <button
                    onClick={() => select(e)}
                    aria-current={e === lesson ? 'step' : undefined}
                    ref={e === lesson ? currentLesson : undefined}
                    aria-label={'播放第 ' + e.number + ' 集 ' + e.short}
                  >
                    <small>{e.number}</small>
                    <span>{e.short}</span>
                    <time>{e.duration}</time>
                  </button>
                  {experiments.has(e.number) && (
                    <button
                      className="lesson-lab-link"
                      aria-label={'练习第 ' + e.number + ' 集'}
                      data-tip="动手试试"
                      onClick={() => select(e, true)}
                    >
                      <LuFlaskConical />
                    </button>
                  )}
                </li>
              ))}
            </ol>
            <a className="lesson-maker" href="/projects/vid-agent/">
              制作工具　vid-agent
            </a>
          </Directory>
        </div>
      </div>
    </section>
  )
}
