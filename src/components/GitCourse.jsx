import { usePageSound } from './Soundscape.jsx'
import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { LuPlay, LuRotateCw, LuX, LuLink2, LuCheck, LuFlaskConical } from 'react-icons/lu'
import { copyText } from '../utils/clipboard.js'
import PageHeader from './PageHeader.jsx'
import CourseCover from './CourseCover.jsx'
import LessonPreview from './LessonPreview.jsx'
import GitCourseTitleMark from './GitCourseTitleMark.jsx'
import { GIT_COURSE as course, getBilibiliPlayerUrl } from '../data/gitCourse.js'
import './GitCourse.css'

const GitLab = lazy(() => import('./git-lab/GitLab.jsx'))
const experiments = new Set(['02', '04', '08'])
const key = 'gqy20:git-lesson'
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
  const episodes = course.episodes.filter((e) => e.season === lesson.season)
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
  const display = useRef(null)
  const play = useRef(null)
  const close = useRef(null)
  const hasLab = experiments.has(lesson.number)
  const lab = hasLab && (params.has('episode') ? params.get('mode') === 'lab' : saved.lab === true)
  const [visited, setVisited] = useState(null)
  const shareURL =
    window.location.origin + '/courses/git/?episode=' + lesson.number + (lab ? '&mode=lab' : '')
  usePageSound(playing && !lab ? 'silent' : 'courses')

  useLayoutEffect(() => {
    window.scrollTo(0, 0)
  }, [])
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify({ number: lesson.number, lab: !!lab }))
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
  function select(e, practice = false) {
    clearPeek()
    if (e.number !== lesson.number || practice !== !!lab) {
      if (practice) setPlaying(false)
      navigate(
        { search: '?episode=' + e.number + (practice ? '&mode=lab' : '') },
        { replace: true, state, preventScrollReset: true },
      )
    }
    if (display.current?.getBoundingClientRect().top < 0) {
      display.current.scrollIntoView({
        block: 'start',
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
      })
    }
  }

  return (
    <section
      className="git-course-page"
      onKeyDown={(e) => {
        if (playing && e.key === 'Escape' && !e.defaultPrevented) {
          e.preventDefault()
          stop()
        }
      }}
    >
      <PageHeader />
      <div className="lesson-shell" ref={display}>
        <header className="lesson-heading">
          <h1>
            看得见的 <GitCourseTitleMark />
          </h1>
          {hasLab && (
            <div className="lesson-modes" role="group" aria-label="学习方式" data-lab-mode={!!lab}>
              <button aria-pressed={!lab} onClick={() => select(lesson)}>
                观看
              </button>
              <button aria-pressed={!!lab} onClick={() => select(lesson, true)}>
                动手试试
              </button>
            </div>
          )}
          <span>
            {course.episodes.length} 集 · {course.totalDuration}
          </span>
        </header>
        <div className="lesson-layout">
          <div className="lesson-main">
            {(lab || visited === lesson.number) && (
              <div hidden={!lab}>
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
            <div className="lesson-foot">
              <small>EP.{lesson.number}</small>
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
            <h2>{lesson.title}</h2>
            <p>{lesson.description}</p>
          </div>
          <aside className="lesson-directory" aria-label="课程目录">
            <nav
              className="lesson-seasons"
              style={{
                '--count': course.seasons.length,
                '--selection': course.seasons.indexOf(lesson.season),
              }}
              aria-label="选择季度"
            >
              {course.seasons.map((season) => (
                <button
                  key={season}
                  aria-pressed={lesson.season === season}
                  onClick={() => {
                    if (lesson.season !== season) select(course.episodes.find((e) => e.season === season))
                  }}
                >
                  {season}
                </button>
              ))}
            </nav>
            <ol style={{ '--selection': episodes.indexOf(lesson) }}>
              {episodes.map((e) => (
                <li
                  key={e.number}
                  onPointerEnter={(event) => {
                    if (event.pointerType === 'mouse') preview(e)
                  }}
                  onPointerLeave={clearPeek}
                  onFocus={() => preview(e)}
                  onBlur={clearPeek}
                >
                  <button
                    onClick={() => select(e, lab && experiments.has(e.number))}
                    aria-current={e === lesson ? 'step' : undefined}
                    aria-label={'第 ' + e.number + ' 集 ' + e.short}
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
          </aside>
        </div>
      </div>
    </section>
  )
}
