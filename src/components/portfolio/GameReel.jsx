import { msg } from '../../i18n/portfolio.js'
import { localPath, isEnglish, otherLocale } from '../../i18n/routes.js'
import { useEffect, useImperativeHandle, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { LuPlay, LuDownload, LuLink, LuScanSearch } from 'react-icons/lu'
import { demos, demosFor, captions, chapterAt, clock, startTime } from '../../data/gameEvidence.js'
import { copyText } from '../../utils/clipboard.js'

const otherDemos = demosFor(otherLocale)

export default function GameReel({ entry, overview = false, initialTime, onTime, ref }) {
  const { search } = useLocation()
  const isTrial = entry.asset === 'playtest'
  const demo = isTrial ? demos.fakeos : demos.town
  const initial = initialTime ?? (overview ? 0 : startTime(search, demo.duration))
  const preview = initial || demo.preview || 0
  const [elapsed, setElapsed] = useState(preview)
  const video = useRef(null)
  const screen = useRef(null)
  const [chapter, setChapter] = useState(chapterAt(demo.chapters, preview))
  const [started, setStarted] = useState(initial > 0)
  const [failed, setFailed] = useState(false)
  const [share, setShare] = useState('')
  const [original, setOriginal] = useState(false)
  const src = '/portfolio/' + demo.asset + '.mp4'
  const [, , note] = demo.chapters[chapter]

  useEffect(() => {
    if (!initial) return
    video.current.pause()
    setElapsed(Math.floor(initial))
    video.current.currentTime = initial
    setStarted(true)
    setChapter(chapterAt(demo.chapters, initial))
  }, [initial])

  useEffect(() => {
    if (share !== 'copied') return
    const timer = setTimeout(() => setShare(''), 2400)
    return () => clearTimeout(timer)
  }, [share])

  useImperativeHandle(ref, () => ({
    play: () => jump(video.current.ended ? 0 : video.current.currentTime),
    pause: () => video.current.pause(),
  }))

  function updateTime(event) {
    const el = event.currentTarget
    setElapsed(Math.floor(el.currentTime))
    if (el.paused || el.seeking) onTime?.(Math.floor(Math.min(el.currentTime, demo.duration - 0.1) * 10) / 10)
    else onTime?.(Math.floor(el.currentTime))
    setChapter(chapterAt(demo.chapters, el.currentTime))
  }
  async function jump(seconds) {
    const el = video.current
    onTime?.(seconds)
    setElapsed(Math.floor(seconds))
    setShare('')
    setStarted(true)
    setChapter(chapterAt(demo.chapters, seconds))
    el.pause()
    el.currentTime = seconds
    const rect = screen.current.getBoundingClientRect()
    if (isTrial && (rect.top < 0 || rect.bottom > window.innerHeight)) {
      screen.current.scrollIntoView({ block: 'center' })
    }
    try {
      await el.play()
    } catch (e) {
      if (e.name !== 'AbortError' && e.name !== 'NotAllowedError') setFailed(true)
    }
  }
  async function copyMoment() {
    const url = new URL(localPath(entry.path), window.location.origin)
    const current = started ? video.current.currentTime : preview
    if (current) url.searchParams.set('t', Math.floor(Math.min(current, demo.duration - 0.1) * 10) / 10)
    setShare((await copyText(url.href)) ? 'copied' : url.href)
  }
  return (
    <>
      <section className="reel" id={overview && !isTrial ? 'town-reel' : 'reel'} aria-label={demo.name + msg('recordingSuffix')}>
        <div className="reel-screen" ref={screen}>
          <div className="reel-film" data-asset={demo.asset}>
            <video
              ref={video}
              controls={started}
              playsInline
              preload={started ? 'auto' : 'none'}
              src={src}
              poster={started ? undefined : '/portfolio/' + demo.poster}
              aria-label={demo.name + msg('silentFootage')}
              onTimeUpdate={updateTime}
              onPause={updateTime}
              onError={() => setFailed(true)}
            >
              <track kind="captions" srcLang={isEnglish ? 'en' : 'zh'} label={isEnglish ? 'English steps' : '中文步骤摘要'} src={captions(demo)} />
              <track kind="captions" srcLang={isEnglish ? 'zh' : 'en'} label={isEnglish ? '中文步骤摘要' : 'English steps'}
                src={captions(isTrial ? otherDemos.fakeos : otherDemos.town)} />
            </video>
            {!started && !failed && (
              <button
                className="reel-play"
                aria-label={msg('play') + demo.name + msg('gameplaySuffix')}
                onClick={async () => {
                  await jump(0)
                  video.current?.focus({ preventScroll: true })
                }}
              >
                <span>
                  <LuPlay aria-hidden fill="currentColor" />
                </span>
              </button>
            )}
            {failed && (
              <div className="reel-error" role="alert">
                {msg('playbackFailed')}<a href={src}>{msg('openMp4')}</a>
              </div>
            )}
          </div>

          <div className="film-actions">
            <span>
              {isTrial ? msg('playtestExcerpt') : msg('gameplay')}　{clock(demo.duration)}
            </span>
            {isTrial && (
              <button
                aria-pressed={original}
                onClick={() => {
                  video.current.defaultPlaybackRate = video.current.playbackRate = original ? 1 : 0.5
                  setOriginal(!original)
                }}
              >
                {original ? msg('backTo2') : msg('originalSpeed')}
              </button>
            )}
            <button onClick={copyMoment}>
              <LuLink aria-hidden />
              {share === 'copied' ? msg('copied') : msg('copyTimestamp')}
            </button>
            <a href={src} download>
              <LuDownload aria-hidden />
              {msg('downloadVideo')}
            </a>
          </div>
          {share && share !== 'copied' && (
            <input aria-label={msg('copyTimestampLinkManually')} readOnly value={share} onFocus={(e) => e.target.select()} />
          )}
        </div>
        <div className="reel-script">
          <div className="script-heading">
            <h2>{isTrial ? msg('agentActions') : demo.title}</h2>
            <time>
              {!started && isTrial ? msg('preview') : ''}
              {clock(elapsed)}
            </time>
          </div>
          <ol aria-label={msg('videoTimeline')}>
            {demo.chapters.map(([time, label], i) => (
              <li key={time}>
                <button
                  aria-label={clock(time) + ' ' + label}
                  aria-current={i === chapter ? 'step' : undefined}
                  disabled={failed}
                  onClick={() => jump(time)}
                >
                  <time dateTime={'PT' + time + 'S'}>{clock(time)}</time>
                  <strong>{label}</strong>
                  {i === chapter && <LuPlay aria-hidden fill="currentColor" />}
                </button>
              </li>
            ))}
          </ol>
          <div className="reel-note">
            <span>
              <LuScanSearch aria-hidden />
              {msg('whatToWatchFor')}
            </span>
            <p aria-live="polite">{note}</p>
          </div>
          <small>
            {isTrial ? 'Playwright　/　' + (original ? msg('normalSpeedLabel') : msg('speed')) + msg('originalCaptions') : demo.label}
          </small>
        </div>
      </section>
      {isTrial && !overview && <PlaytestResults />}
    </>
  )
}

function PlaytestResults() {
  return (
    <>
      <section id="feedback" tabIndex={-1} className="folio-chapter trial-stats">
        <h2>{msg('twoIndependentBlindPlaytests')}</h2>
        <p>
          {msg('blindPlaytestOverview')}
        </p>
        <div className="bench-pair">
          <div>
            <h3>{msg('run1')}</h3>
            <strong>{msg('about17Min')}</strong>
            <p>{msg('runOne')}</p>
          </div>
          <div>
            <h3>{msg('run2')}</h3>
            <strong>{msg('about20Min')}</strong>
            <p>{msg('runTwo')}</p>
          </div>
        </div>
      </section>
      <section id="performance" className="folio-chapter" tabIndex={-1}>
        <h2>{msg('multiWindowPerformance')}</h2>
        <p>
          {msg('performanceSetup')}
        </p>
        <p>{msg('renderOptimization')}</p>
        <div className="bench-pair">
          <div>
            <h3>{msg('before')}</h3>
            <strong>531 ms</strong>
          </div>
          <div>
            <h3>{msg('after')}</h3>
            <strong>373 ms</strong>
          </div>
        </div>
        <p>{msg('performanceResult')}</p>
        <p>
          {msg('measurementScope')}
        </p>
      </section>
      <section id="permissions" tabIndex={-1} className="folio-chapter">
        <h2>{msg('rulesAndBlindPlaytestPermissions')}</h2>
        <p>{msg('engineDescription')}</p>
        <div className="bench-pair">
          <div>
            <h3>{msg('developerAccess')}</h3>
            <p>{msg('developerTools')}</p>
          </div>
          <div>
            <h3>{msg('agentsUsePlaywright')}</h3>
            <p>{msg('playtestAccess')}</p>
          </div>
        </div>
      </section>
    </>
  )
}
