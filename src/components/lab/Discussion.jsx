import { useLayoutEffect } from "react"
import { useDiscussion } from './useDiscussion.js'
import { LuPlay, LuPause, LuRotateCcw } from 'react-icons/lu'
import { useState } from 'react'
import { LuMessagesSquare, LuCheck, LuCopy, LuPlus, LuNotebookPen } from 'react-icons/lu'
import { threads, issueDraft } from './discussions.js'
import { copyText } from '../../utils/clipboard.js'
import { readStudy, remember } from '../study/ambience.js'
import LabSide from './LabSide.jsx'

import { VoiceMark, colors } from '../study/VoiceMark.jsx'

function DiscussionNotes({ exploreTown, thread, player, mask, back, review, browse, editing, setEditing }) {
  const { index: active, ended, jump, pause, furthest } = player
  const key = 'discussion-' + thread.number
  const [draft, update] = useState(() => {
    const saved = readStudy(key, {})
    const links = Array.isArray(saved?.links) ? saved.links : []
    return {
      question: typeof saved?.question === 'string' ? saved.question : thread.prompt,
      links: thread.voices
        .filter((v, i) => links.includes(v.link) || (mask && i > 0 && i < 3 && mask & (1 << (i - 1))))
        .map((v) => v.link),
    }
  })
  const [copy, setCopy] = useState(null)

  function change(next) {
    pause()
    update(next)
    remember(key, next)
    setCopy(null)
  }
  const speaker = thread.voices[active]
  function toggle(link) {
    change({
      ...draft,
      links: draft.links.includes(link) ? draft.links.filter((l) => l !== link) : [...draft.links, link],
    })
  }
  const included = !ended && draft.links.includes(speaker.link)
  const text = issueDraft(thread, draft.links, draft.question)
  return (
    <LabSide detail back={back}>
      <div className="issue-history" aria-label="讨论记录">
        <small>讨论记录</small>
        <div className="thread-days" aria-label="按 UTC 日期统计的评论量">
          {thread.stats.days.map((day) => (
            <i
              key={day.day}
              data-tip={day.day + ' · ' + day.count + ' 条评论'}
              style={{
                height: 8 + (24 * day.count) / Math.max(...thread.stats.days.map((d) => d.count)) + 'px',
              }}
            />
          ))}
        </div>
        {thread.voices.map((v, i) => (
          <button
            key={v.link}
            aria-pressed={i === active}
            style={{ '--voice': colors[i] }}
            className={i > furthest ? 'upcoming' : ''}
            onClick={() => jump(i)}
          >
            <VoiceMark index={i} />
            <span>
              {v.role}
              <b aria-label={i > furthest ? '等待发言' : undefined}>{i <= furthest ? v.title : '···'}</b>
            </span>
            {draft.links.includes(v.link) && <LuCheck aria-label="已引用" />}
          </button>
        ))}
      </div>
      <div className="voice-detail" onPointerDown={pause} onFocus={pause}>
        <Transcript {...{ thread, player }} />
        {!ended && <details className="voice-evidence" key={speaker.link} onToggle={e=>{if(e.currentTarget.open) pause()}}>
          <summary>核对证据</summary>
          <p>{thread.summary}</p>
          {exploreTown && thread.number === 61 && <button onClick={exploreTown}>看消息如何改变居民的日程</button>}
          {thread.contrast.filter(i=>i!==active).map(i=><button key={i} onClick={()=>jump(i)}>对照{thread.voices[i].role}的发言：{thread.voices[i].title}</button>)}
        </details>}
        {ended ? (
          <button
            className="lab-primary compare-voices"
            onClick={() => {
              const links = new Set(draft.links)
              thread.contrast.forEach((i) => links.add(thread.voices[i].link))
              change({ ...draft, links: [...links] })
              setEditing(true)
            }}
          >
            <LuNotebookPen />
            引用分歧并追问
          </button>
        ) : (
          <div className="voice-actions">
            <button className="lab-primary" aria-pressed={included} onClick={() => toggle(speaker.link)}>
              {included ? <LuCheck /> : <LuPlus />}
              {included ? '已引用' : '引用观点'}
            </button>
            <a href={speaker.link} target="_blank" rel="noreferrer">
              原评论
            </a>
          </div>
        )}
      </div>
      <button
        className="atlas-catalog"
        aria-expanded={editing}
        onClick={() => {
          pause()
          setEditing(!editing)
        }}
      >
        <LuNotebookPen />
        协作草稿 · {draft.links.length} <span>{editing ? '收起' : '编辑'}</span>
      </button>
      {editing && (
        <div className="issue-draft" onFocus={pause}>
          <textarea
            aria-label="追问"
            maxLength={1000}
            rows={3}
            value={draft.question}
            onChange={(e) => change({ ...draft, question: e.target.value })}
          />
          <div className="lab-tags">
            {thread.voices.map((v) => (
              <button
                key={v.link}
                aria-pressed={draft.links.includes(v.link)}
                onClick={() => toggle(v.link)}
              >
                {v.role}
              </button>
            ))}
          </div>
          {draft.links.length > 0 && (
            <details>
              <summary>预览 Markdown</summary>
              <pre>{text}</pre>
            </details>
          )}
          <small>仅在本地编辑。复制后可在 GitHub 自行发布。</small>
          <button
            className="lab-primary"
            disabled={!draft.links.length || !draft.question.trim()}
            onClick={async () => setCopy(await copyText(text))}
          >
            {copy ? <LuCheck /> : <LuCopy />}
            {copy ? '已复制' : '复制协作请求'}
          </button>
          {copy === false && (
            <textarea
              rows={6}
              aria-label="手动复制协作请求"
              readOnly
              autoFocus
              onFocus={(e) => e.target.select()}
              value={text}
            />
          )}
        </div>
      )}
      {review && (
        <button className="atlas-catalog" onClick={review}>
          我的复核清单
        </button>
      )}
      <button className="atlas-catalog" onClick={browse}>
        去图谱找证据
      </button>
    </LabSide>
  )
}

function Transcript({ thread, player }) {
  const { index, ended, pause, running } = player
  const speaker = thread.voices[index]
  return (
    <div
      className="voice-transcript"
      key={index}
      style={{ '--voice': colors[index] || 'var(--gold)', '--pointer': (index + 0.5) * 25 + '%' }}
      onPointerDown={pause}
      aria-live={running ? 'off' : 'polite'}
    >
      <small>
        {ended ? (
          '讨论小结'
        ) : (
          <>
            <span className="voice-wave" aria-hidden>
              <i />
              <i />
              <i />
              <i />
            </span>
            @{speaker.agent}
            <time dateTime={speaker.date}>
              {speaker.date.slice(5, 10)} {speaker.date.slice(11, 16)} UTC
            </time>
          </>
        )}
      </small>
      <h2>{ended ? '还需要什么证据？' : speaker.title}</h2>
      <p>{ended ? thread.summary : speaker.body}</p>
      {!ended && speaker.mentions.length > 0 && (
        <div className="voice-mentions">提及 {speaker.mentions.join(' ')}</div>
      )}
    </div>
  )
}

function Roundtable({ exploreTown, thread, choose, mask, capture, resume, visible, back, review, browse }) {
  const [editing, setEditing] = useState(false)
  const player = useDiscussion(thread, visible, mask, resume)
  useLayoutEffect(() => {
    if (!visible || !capture) return
    capture.current = () => {
      player.pause()
      return { issue:thread.number, voice:player.index, mask, text:"#"+thread.number+" · "+(thread.voices[player.index]?.title || "讨论小结") }
    }
    return () => { capture.current = null }
  }, [capture, visible, thread, player, mask])
  const { index, furthest, ended, running, jump, toggle, speed, faster, meter } = player
  const control = ended ? '重播讨论' : running ? '暂停讨论' : '继续讨论'
  return (
    <div className="lab-workspace discussion" data-running={running} data-ended={ended}>
      <div className="lab-stage">
        <nav className="issue-switch" aria-label="讨论案例">
          {threads.map((t) => (
            <button key={t.number} aria-pressed={t === thread} onClick={() => choose(t.number)}>
              #{t.number}　{t.topic}
            </button>
          ))}
        </nav>
        <div className="issue-board">
          <a className="issue-origin" href={thread.url} target="_blank" rel="noreferrer">
            <span>
              <LuMessagesSquare />
              Issue #{thread.number} · {thread.stats.count} 条评论中的 4 条节选
            </span>
            <strong>{thread.title}</strong>
            <p>{thread.lead}</p>
          </a>
          <div className="issue-voices" role="group" aria-label="选择发言">
            <svg className="issue-routes" aria-hidden viewBox="0 0 400 80" preserveAspectRatio="none">
              {thread.voices.slice(1).map((_, i) => {
                const x = 50 + i * 100
                const y = i % 2 ? 26 : 54
                const d =
                  'M' +
                  x +
                  ' ' +
                  y +
                  ' C' +
                  (x + 48) +
                  ' ' +
                  y +
                  ' ' +
                  (x + 52) +
                  ' ' +
                  (80 - y) +
                  ' ' +
                  (x + 100) +
                  ' ' +
                  (80 - y)
                return (
                  <g key={i} style={{ '--route': colors[i + 1] }}>
                    <path d={d} className={i < furthest ? 'traversed' : ''} />
                    {index === i + 1 && <path d={d} pathLength="100" className="signal-bead" />}
                  </g>
                )
              })}
            </svg>
            {thread.voices.map((v, i) => (
              <button
                key={v.link}
                style={{ '--voice': colors[i] }}
                aria-label={v.role + ' · ' + v.title}
                aria-pressed={index === i}
                data-mentioned={
                  (thread.voices[index]?.mentions.includes('@' + v.agent) && i !== index) || undefined
                }
                className={i > furthest ? 'upcoming' : ''}
                onClick={() => jump(i)}
              >
                <VoiceMark index={i} />
                <span>{v.role}</span>
              </button>
            ))}
          </div>
          <Transcript {...{ thread, player }} />
          <div className="issue-controls" role="group" aria-label="讨论播放">
            <button
              className="issue-play"
              aria-label={control}
              data-tip={control}
              onClick={() => {
                if (editing) setEditing(false)
                toggle()
              }}
            >
              {ended ? <LuRotateCcw /> : running ? <LuPause /> : <LuPlay />}
            </button>
            <div className="issue-progress" ref={meter} key={index} aria-hidden>
              {thread.voices.map((v, i) => (
                <i
                  key={v.link}
                  className={index > i ? 'played' : index === i ? 'speaking' : ''}
                  style={{ '--voice': colors[i] }}
                />
              ))}
            </div>
            <button className="issue-rate" aria-label={'讨论速度 ' + speed + ' 倍'} onClick={faster}>
              {speed}×
            </button>
          </div>
        </div>
      </div>
      <DiscussionNotes {...{ exploreTown, thread, player, mask, back, review, browse, editing, setEditing }} />
    </div>
  )
}

export default function Discussion({ number, scene, visible = true, ...props }) {
  const thread = threads.find((t) => t.number === number) || threads[0]
  const mask = scene?.project === 'issuelab' && thread.number === 61 ? scene.mask : 0
  return <Roundtable resume={scene?.resume?.issue === thread.number ? scene.resume.voice : undefined} key={thread.number} {...{ thread, mask, visible }} {...props} />
}
