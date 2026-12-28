import { useEffect, useImperativeHandle, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { LuPlay, LuDownload, LuLink, LuZoomIn, LuX, LuScanSearch } from 'react-icons/lu'
import { demos, captions, chapterAt, clock, startTime } from '../../data/gameEvidence.js'
import { copyText } from '../../utils/clipboard.js'

export default function GameReel({ entry, overview = false, initialTime, onTime, ref }) {
  const { search } = useLocation()
  const isTrial = entry.asset === 'playtest'
  const demo = isTrial ? demos.fakeos : demos.town
  const initial = initialTime ?? (overview ? 0 : startTime(search, demo.duration))
  const preview = initial || demo.preview || 0
  const stopAt = useRef(null)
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
    stopAt.current = null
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
    if (stopAt.current !== null && el.currentTime >= stopAt.current) {
      const end = stopAt.current
      stopAt.current = null
      el.pause()
      el.currentTime = end
    }
    setElapsed(Math.floor(el.currentTime))
    if (el.paused || el.seeking) onTime?.(Math.floor(Math.min(el.currentTime, demo.duration - 0.1) * 10) / 10)
    else onTime?.(Math.floor(el.currentTime))
    setChapter(chapterAt(demo.chapters, el.currentTime))
  }
  async function jump(seconds, freeze = false, end = null) {
    const el = video.current
    stopAt.current = end
    onTime?.(seconds)
    setElapsed(Math.floor(seconds))
    setShare('')
    setStarted(true)
    setChapter(chapterAt(demo.chapters, seconds))
    el.pause()
    el.currentTime = seconds
    const rect = screen.current.getBoundingClientRect()
    if (isTrial && (freeze || rect.top < 0 || rect.bottom > window.innerHeight)) {
      screen.current.scrollIntoView({ block: 'center' })
    }
    if (freeze) {
      el.focus({ preventScroll: true })
      return
    }
    try {
      await el.play()
    } catch (e) {
      if (e.name !== 'AbortError' && e.name !== 'NotAllowedError') setFailed(true)
    }
  }
  async function copyMoment() {
    const url = new URL(entry.path, window.location.origin)
    const current = started ? video.current.currentTime : preview
    if (current) url.searchParams.set('t', Math.floor(Math.min(current, demo.duration - 0.1) * 10) / 10)
    setShare((await copyText(url.href)) ? 'copied' : url.href)
  }
  return (
    <>
      <section className="reel" id={overview && !isTrial ? 'town-reel' : 'reel'} aria-label={demo.name + ' 录像'}>
        <div className="reel-screen" ref={screen}>
          <div className="reel-film" data-asset={demo.asset}>
            <video
              ref={video}
              controls={started}
              playsInline
              preload={started ? 'auto' : 'none'}
              src={src}
              poster={started ? undefined : '/portfolio/' + demo.poster}
              aria-label={demo.name + ' 无声实机录像'}
              onTimeUpdate={updateTime}
              onPause={updateTime}
              onSeeking={(e) => {
                if (
                  e.currentTarget.currentTime < frames[0].second ||
                  e.currentTarget.currentTime > frames[1].second
                )
                  stopAt.current = null
              }}
              onError={() => setFailed(true)}
            >
              <track kind="captions" srcLang="zh" label="中文步骤摘要" src={captions(demo)} />
            </video>
            {!started && !failed && (
              <button
                className="reel-play"
                aria-label={'播放 ' + demo.name + ' 实机录像'}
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
                播放失败，<a href={src}>直接打开 MP4</a>
              </div>
            )}
          </div>

          <div className="film-actions">
            <span>
              {isTrial ? '试玩节选' : '实机录像'}　{clock(demo.duration)}
            </span>
            {isTrial && (
              <button
                aria-pressed={original}
                onClick={() => {
                  video.current.defaultPlaybackRate = video.current.playbackRate = original ? 1 : 0.5
                  setOriginal(!original)
                }}
              >
                {original ? '切回 2 倍速' : '按原速看'}
              </button>
            )}
            <button onClick={copyMoment}>
              <LuLink aria-hidden />
              {share === 'copied' ? '已复制' : '复制时间点'}
            </button>
            <a href={src} download>
              <LuDownload aria-hidden />
              下载视频
            </a>
          </div>
          {share && share !== 'copied' && (
            <input aria-label="手动复制时间点链接" readOnly value={share} onFocus={(e) => e.target.select()} />
          )}
        </div>
        <div className="reel-script">
          <div className="script-heading">
            <h2>{isTrial ? '智能体操作' : demo.title}</h2>
            <time>
              {!started && isTrial ? '预览　' : ''}
              {clock(elapsed)}
            </time>
          </div>
          <ol aria-label="录像时间线">
            {demo.chapters.map(([time, label], i) => (
              <li key={time}>
                <button
                  aria-label={clock(time) + ' ' + label}
                  aria-current={i === chapter ? 'step' : undefined}
                  disabled={failed}
                  onClick={() => jump(time, isTrial && time === frames[1].second)}
                >
                  <time dateTime={'PT' + time + 'S'}>{clock(time)}</time>
                  <strong>{label}</strong>
                  {isTrial && time === frames[1].second ? (
                    <small>定格</small>
                  ) : (
                    i === chapter && <LuPlay aria-hidden fill="currentColor" />
                  )}
                </button>
              </li>
            ))}
          </ol>
          <div className="reel-note">
            <span>
              <LuScanSearch aria-hidden />
              画面解读
            </span>
            <p aria-live="polite">{note}</p>
          </div>
          <small>
            {isTrial ? 'Playwright　/　' + (original ? '原速' : '2 倍速') + '　/　原始解说字幕' : demo.label}
          </small>
        </div>
      </section>
      {isTrial && <Feedback jump={jump} video={video} overview={overview} />}
    </>
  )
}

const frames = [
  { second: 31, label: '首次查询', description: '输入框上方显示“未查到「查 季伯指印」”。' },
  { second: 36, label: '更换问法', description: '提示区恢复为“季伯留笺”，旧的“未查到”已消失。' },
]

function Feedback({ jump, video, overview }) {
  const dialog = useRef(null)
  const [frame, select] = useState(frames[1])
  const src = '/portfolio/query-' + frame.second + '.jpg'
  const choices = (
    <div className="frame-tabs" role="group" aria-label="对照查询画面">
      {frames.map((f) => (
        <button key={f.second} aria-pressed={frame === f} onClick={() => select(f)}>
          {clock(f.second)}　{f.label}
        </button>
      ))}
    </div>
  )
  return (
    <section className="folio-chapter" id="feedback" tabIndex={-1}>
      <div className="feedback-layout">
        <div>
          <h2>旧提示还在吗？</h2>
          <p>
            第 36 秒，智能体在解说中说旧提示还在。录屏显示，查询窗口已经给出新回复，输入框上方也恢复了引导文字。
          </p>
          <button
            className="work-play"
            onClick={() => {
              select(frames[1])
              jump(frames[0].second, false, frames[1].second)
            }}
          >
            <LuPlay aria-hidden fill="currentColor" />
            回看这 5 秒
          </button>
          <div className="folio-links">
            {frames.map((f) => (
              <button
                key={f.second}
                onClick={() => {
                  select(f)
                  jump(f.second, true)
                }}
              >
                回看 {clock(f.second)}
              </button>
            ))}
          </div>
        </div>
        <div>
          {choices}
          <button
            className="frame-zoom"
            aria-label={'放大 ' + clock(frame.second) + ' 画面'}
            onClick={() => {
              video.current.pause()
              dialog.current.showModal()
            }}
          >
            <img loading="lazy" src={src} alt={frame.description} width="762" height="716" />
            <LuZoomIn aria-hidden />
          </button>
          <p className="frame-note" aria-live="polite">
            {frame.description}
          </p>
        </div>
      </div>
      <dialog
        className="zoom-view"
        ref={dialog}
        aria-label="查看完整查询窗口"
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close()
        }}
      >
        <div className="movie-head">
          <strong>
            {clock(frame.second)}　{frame.label}
          </strong>
          <button aria-label="关闭放大" onClick={() => dialog.current.close()}>
            <LuX aria-hidden />
          </button>
        </div>
        <img src={src} alt={frame.description} />
        {choices}
        <p aria-live="polite">{frame.description}</p>
      </dialog>
      {!overview && (
        <>
          <div className="trial-stats">
            <h3>两次独立盲玩</h3>
            <p>
              两局都从新存档开始，完成《潮落之前》七章，到达同一结局。用 CLI 重放两局操作，最终状态分别与原局一致。
            </p>
            <div className="bench-pair">
              <div>
                <h3>第一局</h3>
                <strong>约 17 分钟</strong>
                <p>1440p 录像，重放校验 705 步</p>
              </div>
              <div>
                <h3>第二局</h3>
                <strong>约 20 分钟</strong>
                <p>1080p 录像，重放校验 604 步</p>
              </div>
            </div>
          </div>
          <section id="permissions" tabIndex={-1} className="folio-chapter">
            <h2>同一次查询，谁能看到什么？</h2>
            <p>
              我把剧情和谜题放进 YAML 内容包，让作者独立修改。命令行与 Electron 桌面端共用一套 TypeScript
              规则引擎，试玩者只能看到游戏窗口。
            </p>
            <div className="bench-pair">
              <div>
                <h3>开发者用 CLI 验证规则</h3>
                <p>
                  用 <code>dispatch</code> 提交查询，<code>state</code> 核对状态，<code>replay</code>{' '}
                  逐步重放。这样能确认查询命中了哪条规则。
                </p>
              </div>
              <div>
                <h3>智能体用 Playwright 操作界面</h3>
                <p>
                  只看游戏窗口，靠点击和输入查证。它看到了新回复，却仍担心上一次查询失败。把这些解说与录屏同步，开发者就能回到当时的界面核实。
                </p>
              </div>
            </div>
          </section>
        </>
      )}
    </section>
  )
}
