import { useEffect, useImperativeHandle, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { LuPlay, LuDownload, LuLink, LuScanSearch } from 'react-icons/lu'
import { demos, captions, chapterAt, clock, startTime } from '../../data/gameEvidence.js'
import { copyText } from '../../utils/clipboard.js'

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
              画面解读
            </span>
            <p aria-live="polite">{note}</p>
          </div>
          <small>
            {isTrial ? 'Playwright　/　' + (original ? '原速' : '2 倍速') + '　/　原始解说字幕' : demo.label}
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
        <h2>两次独立盲玩</h2>
        <p>
          《潮落之前》七章主线的首次游玩设计时长约 120
          分钟，尚无真人计时对照。两名智能体从新存档独立通关，到达同一结局。用 CLI
          重放后，两局的最终状态分别与各自原局一致。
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
      </section>
      <section id="performance" className="folio-chapter" tabIndex={-1}>
        <h2>多窗口性能优化</h2>
        <p>
          两局试玩后段都出现了卡顿。我用同一存档的副本，按固定顺序修改草稿、打开文书再关窗。窗口数从 9 个增加到 25
          个，再恢复到 9 个，观察操作耗时如何变化。
        </p>
        <p>排查发现，无关状态的变化也会触发文件柜和阅读器重绘。我缩小了订阅范围，让未变化的窗口复用原有数据。</p>
        <div className="bench-pair">
          <div>
            <h3>优化前</h3>
            <strong>531 ms</strong>
          </div>
          <div>
            <h3>优化后</h3>
            <strong>373 ms</strong>
          </div>
        </div>
        <p>打开文书耗时 P95 降低约 30%。计时从发出打开操作开始，到正文挂载后经过两个动画帧结束。</p>
        <p>
          两路 1440p 画面同时录制，每路保留 9 个原有窗口，另有 16 个最小化的阅读窗。以上只比较 25
          个窗口时的结果，优化前后各测 240 次。
        </p>
      </section>
      <section id="permissions" tabIndex={-1} className="folio-chapter">
        <h2>规则引擎与盲玩权限</h2>
        <p>剧情作者通过 YAML 内容包配置谜题和解锁条件。CLI 和 Electron 客户端共用同一套 TypeScript 规则引擎。</p>
        <div className="bench-pair">
          <div>
            <h3>开发者用 CLI 验证规则</h3>
            <p>检查关卡依赖、模拟剧情分支，逐步重放操作，对照每一步的判定和状态变化。</p>
          </div>
          <div>
            <h3>智能体用 Playwright 操作界面</h3>
            <p>智能体只能看屏幕、点击和输入，不能读取答案、存档或规则引擎的内部状态。</p>
          </div>
        </div>
      </section>
    </>
  )
}
