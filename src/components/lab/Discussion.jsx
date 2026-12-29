import { msg } from '../../i18n/lab.js'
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
    // Keep personal edits verbatim. Use the new language for the default question.
    remember(key, { ...next, question: next.question === thread.prompt ? undefined : next.question })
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
      <div className="issue-history" aria-label={msg('discussionLog')}>
        <small>{msg('discussionLog')}</small>
        <div className="thread-days" aria-label={msg('commentsByUtcDate')}>
          {thread.stats.days.map((day) => (
            <i
              key={day.day}
              data-tip={day.day + ' · ' + day.count + msg('comments', { count: day.count })}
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
              <b aria-label={i > furthest ? msg('waitingForTurn') : undefined}>{i <= furthest ? v.title : '···'}</b>
            </span>
            {draft.links.includes(v.link) && <LuCheck aria-label={msg('quoted')} />}
          </button>
        ))}
      </div>
      <div className="voice-detail" onPointerDown={pause} onFocus={pause}>
        <Transcript {...{ thread, player }} />
        {!ended && <div className="voice-evidence">
          <p>{thread.summary}</p>
          {exploreTown && thread.number === 61 && <button onClick={exploreTown}>{msg('newsSimulation')}</button>}
          {thread.contrast.filter(i=>i!==active).map(i=><button key={i} onClick={()=>jump(i)}>{msg('compare')}{thread.voices[i].role}｜{thread.voices[i].title}</button>)}
        </div>}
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
            {msg('quoteDisagreementAndAsk')}
          </button>
        ) : (
          <div className="voice-actions">
            <button className="lab-primary" aria-pressed={included} onClick={() => toggle(speaker.link)}>
              {included ? <LuCheck /> : <LuPlus />}
              {included ? msg('quoted') : msg('quoteThisView')}
            </button>
            <a href={speaker.link} target="_blank" rel="noreferrer">
              {msg('originalComment')}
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
        {msg('draft')} {draft.links.length} <span>{editing ? msg('collapse') : msg('edit')}</span>
      </button>
      {editing && (
        <div className="issue-draft" onFocus={pause}>
          <textarea
            aria-label={msg('followUpQuestion')}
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
            <pre aria-label={msg('markdownPreview')}>{text}</pre>
          )}
          <small>{msg('localDraft')}</small>
          <button
            className="lab-primary"
            disabled={!draft.links.length || !draft.question.trim()}
            onClick={async () => setCopy(await copyText(text))}
          >
            {copy ? <LuCheck /> : <LuCopy />}
            {copy ? msg('copied') : msg('copyRequest')}
          </button>
          {copy === false && (
            <textarea
              rows={6}
              aria-label={msg('copyRequestManually')}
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
          {msg('myReviewList')}
        </button>
      )}
      <button className="atlas-catalog" onClick={browse}>
        {msg('findEvidenceOnTheGraph')}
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
          msg('discussionSummary')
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
      <h2>{ended ? msg('whatEvidenceIsMissing') : speaker.title}</h2>
      <p>{ended ? thread.summary : speaker.body}</p>
      {!ended && speaker.mentions.length > 0 && (
        <div className="voice-mentions">{msg('mentions')} {speaker.mentions.join(' ')}</div>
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
      return { issue:thread.number, voice:player.index, mask, text:"#"+thread.number+" · "+(thread.voices[player.index]?.title || msg('discussionSummary')) }
    }
    return () => { capture.current = null }
  }, [capture, visible, thread, player, mask])
  const { index, furthest, ended, running, jump, toggle, speed, faster, meter } = player
  const control = ended ? msg('replayDiscussion') : running ? msg('pauseDiscussion') : msg('resumeDiscussion')
  return (
    <div className="lab-workspace discussion" data-running={running} data-ended={ended}>
      <div className="lab-stage">
        <nav className="issue-switch" aria-label={msg('caseStudies')}>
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
              Issue #{thread.number} · {msg('shareExcerpts', { count: thread.stats.count })}
            </span>
            <strong>{thread.title}</strong>
            <p>{thread.lead}</p>
          </a>
          <div className="issue-voices" role="group" aria-label={msg('selectAComment')}>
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
          <div className="issue-controls" role="group" aria-label={msg('discussionPlayback')}>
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
            <button className="issue-rate" aria-label={msg('discussionSpeed') + speed + msg('speedSuffix')} onClick={faster}>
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
