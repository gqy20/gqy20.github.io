import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { LuPlay, LuDownload, LuLink, LuZoomIn, LuX } from 'react-icons/lu'
import { demos, captions, chapterAt, clock, startTime } from '../../data/gameEvidence.js'
import { copyText } from '../../utils/clipboard.js'

export default function GameReel({ entry }) {
  const { search } = useLocation()
  const isTrial = entry.asset === 'playtest'
  const demo = isTrial ? demos.fakeos : demos.town
  const initial = startTime(search, demo.duration)
  const video = useRef(null)
  const screen = useRef(null)
  const [chapter, setChapter] = useState(chapterAt(demo.chapters, initial))
  const [started, setStarted] = useState(initial > 0)
  const [failed, setFailed] = useState(false)
  const [share, setShare] = useState('')
  const [original, setOriginal] = useState(false)
  const src = '/portfolio/' + demo.asset + '.mp4'
  const [, , note] = demo.chapters[chapter]

  useEffect(() => {
    if (!initial) return
    video.current.pause()
    video.current.currentTime = initial
    setStarted(true)
    setChapter(chapterAt(demo.chapters, initial))
  }, [initial])

  useEffect(() => {
    if (share !== 'copied') return
    const timer = setTimeout(() => setShare(''), 2400)
    return () => clearTimeout(timer)
  }, [share])

  async function jump(seconds, freeze = false) {
    const el = video.current
    setShare('')
    setStarted(true)
    setChapter(chapterAt(demo.chapters, seconds))
    el.pause()
    el.currentTime = seconds
    const rect = screen.current.getBoundingClientRect()
    if (freeze || rect.top < 0 || rect.bottom > window.innerHeight) {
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
    const current = video.current.currentTime
    if (current) url.searchParams.set('t', Math.floor(Math.min(current, demo.duration - 0.1) * 10) / 10)
    setShare((await copyText(url.href)) ? 'copied' : url.href)
  }
  return (
    <>
      <section className="reel" id="reel" aria-label={demo.name + ' 录像'}>
        <div className="reel-screen" ref={screen}>
          <div className="reel-film" data-asset={demo.asset}>
            <video
              ref={video}
              controls={started}
              playsInline
              preload={started ? 'auto' : 'none'}
              src={src}
              poster={started ? undefined : '/portfolio/' + demo.asset + '.jpg'}
              aria-label={demo.name + ' 无声实机录像'}
              onTimeUpdate={(e) => setChapter(chapterAt(demo.chapters, e.currentTarget.currentTime))}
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
                <small>播放实录　{clock(demo.duration)}</small>
              </button>
            )}
            {failed && (
              <div className="reel-error" role="alert">
                播放失败，<a href={src}>直接打开 MP4</a>
              </div>
            )}
          </div>
          <p className="reel-note" aria-live="polite">
            <time>{clock(demo.chapters[chapter][0])}</time>
            {note}
          </p>
          <div className="film-actions">
            {isTrial && (
              <button
                aria-pressed={original}
                onClick={() => {
                  video.current.playbackRate = original ? 1 : 0.5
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
          <h2>{demo.title}</h2>
          <p>{demo.intro}</p>
          <ol aria-label="录像时间线">
            {demo.chapters.map(([time, label], i) => (
              <li key={time}>
                <button
                  aria-label={clock(time) + ' ' + label}
                  aria-current={i === chapter ? 'step' : undefined}
                  disabled={failed}
                  onClick={() => jump(time, isTrial && time === 36)}
                >
                  <time dateTime={'PT' + time + 'S'}>{clock(time)}</time>
                  <strong>{label}</strong>
                  {isTrial && time === 36 ? (
                    <small>定格</small>
                  ) : (
                    i === chapter && <LuPlay aria-hidden fill="currentColor" />
                  )}
                </button>
              </li>
            ))}
          </ol>
          <small>{demo.label}</small>
        </div>
      </section>
      {isTrial && <Feedback jump={jump} video={video} />}
    </>
  )
}

const frames = [
  { second: 31, label: '首次查询', description: '未查到「查 季伯指印」' },
  { second: 36, label: '更换问法', description: '上方显示回复，下方恢复为季伯的引导文字。' },
]
function Feedback({ jump, video }) {
  const dialog = useRef(null)
  const [frame, select] = useState(frames[1])
  return (
    <section className="folio-chapter" id="feedback" tabIndex={-1}>
      <div className="folio-kicker">试玩复盘　/　《潮落之前》</div>
      <h2>查询成功了，智能体却误读了提示</h2>
      <p>
        第 31 秒，查询返回“未查到”。5
        秒后，智能体在解说里说旧提示还在。逐帧回看，窗口已经显示新回复，输入框上方也恢复了引导文字。
      </p>
      <div className="frame-pair">
        {frames.map((f) => (
          <figure key={f.second}>
            <button
              className="frame-zoom"
              aria-label={'放大 ' + clock(f.second) + ' 画面'}
              onClick={() => {
                video.current.pause()
                select(f)
                dialog.current.showModal()
              }}
            >
              <img
                loading="lazy"
                src={'/portfolio/query-' + f.second + '.jpg'}
                width="762"
                height="716"
                alt={f.description}
              />
              <LuZoomIn aria-hidden />
            </button>
            <figcaption>
              <button className="folio-action" onClick={() => jump(f.second, true)}>
                回看 {clock(f.second)}
              </button>
              {f.label} · {f.description}
            </figcaption>
          </figure>
        ))}
      </div>
      <dialog className="zoom-view" ref={dialog} aria-label="查询窗口局部放大">
        <div>
          <strong>
            {clock(frame.second)}　{frame.label}
          </strong>
          <button aria-label="关闭放大" onClick={() => dialog.current.close()}>
            <LuX aria-hidden />
          </button>
        </div>
        <div className="zoom-pan" tabIndex={0} aria-label="放大画面，可滚动查看">
          <img src={'/portfolio/query-' + frame.second + '.jpg'} alt={frame.description} />
        </div>
        <div>
          {frames.map((f) => (
            <button key={f.second} aria-pressed={frame === f} onClick={() => select(f)}>
              {clock(f.second)} {f.label}
            </button>
          ))}
        </div>
      </dialog>
      <div className="folio-links">
        <button
          onClick={() => {
            jump(36)
          }}
        >
          从 00:36 继续播放
        </button>
      </div>
      <div className="trial-stats">
        <h3>两次独立盲玩</h3>
        <p>
          两局都从新存档开始，完成《潮落之前》七章，到达同一结局。用 CLI 重放两局操作，最终状态分别与原局一致。
        </p>
        <div className="bench-pair">
          <div>
            <h3>第一局 · 1440p</h3>
            <strong>约 17 分钟</strong>
            <p>重放校验 705 步</p>
          </div>
          <div>
            <h3>第二局 · 1080p</h3>
            <strong>约 20 分钟</strong>
            <p>重放校验 604 步</p>
          </div>
        </div>
      </div>
      <section id="permissions" tabIndex={-1} className="folio-chapter">
        <div className="folio-kicker">开发工具　/　权限设计</div>
        <h2>同一次查询，谁能看到什么？</h2>
        <p>
          我把剧情放进 YAML
          内容包，让作者可以独立修改谜题。命令行和桌面客户端共用一套规则引擎，但试玩者不能直接读取游戏状态。
        </p>
        <div className="bench-pair">
          <div>
            <h3>开发者 · CLI</h3>
            <p>
              用 <code>dispatch</code> 提交查询，<code>state</code> 核对状态，<code>replay</code>{' '}
              逐步重放。这样能确认查询命中了哪条规则。
            </p>
          </div>
          <div>
            <h3>盲玩智能体 · Playwright</h3>
            <p>
              只看游戏窗口，靠点击和输入查证。它看到了新回复，却仍担心上一次查询失败。把这些解说与录屏同步，开发者就能回到当时的界面核实。
            </p>
          </div>
        </div>
      </section>
    </section>
  )
}
