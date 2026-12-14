import Playground from './Playground.jsx'
import { useProjectsData } from '../../../hooks/useProjectsData.js'
import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { completions, runCommand, parseInput } from './shell.js'
import Ascii from './Ascii.jsx'
import './Terminal.css'
import { LuBookOpen, LuBot, LuCircleHelp, LuFolderGit2, LuMoon, LuSun, LuActivity } from 'react-icons/lu'
import { readStudy, sceneAt, scenes } from '../ambience.js'
import notes from '../../../data/blog/index.json'
import { profiles } from '../../../data/projectProfiles.js'

function Prompt({ cwd, pending, ai, session, context, total, scene, project, help }) {
  const path = '~' + (cwd === '/' ? '' : cwd)
  const Weather = scene === 'night' ? LuMoon : LuSun
  const task = cwd === '/pool' ? context?.poolStatus : cwd === '/wolf' ? context?.wolfStatus : null
  return (
    <div className="sh-prompt">
      <span className="sh-host">{ai ? '✳ ai · 本地模拟' : <>gqy20<span>@study</span></>}</span>
      <em>{path}</em>
      {pending && <small>· {pending}</small>}
      {session && <>
        <span className="sh-env">
          {ai ? <>
            <span data-tip="本次会话的智能体"><LuBot />{session.members?.length || 0}</span>
            <span data-tip="本次会话的记忆"><LuBookOpen />{session.memory?.length || 0}</span>
          </> : task ? <span><LuActivity />{task}</span> : project ? <>
            {project.language !== 'Unknown' && <span data-tip="项目主要语言">{project.language}</span>}
            {project.latestRelease?.tagName && <span data-tip="最新发布">{project.latestRelease.tagName}</span>}
          </> : <>
            {total != null && <span data-tip="收录项目"><LuFolderGit2 />{total}</span>}
            <span data-tip="技术笔记"><LuBookOpen />{notes.posts.length}</span>
          </>}
          {!ai && !!session.members?.length && <span data-tip="本次会话的智能体"><LuBot />{session.members.length}</span>}
          {!!context?.tasks && !task && <span data-tip="进行中的任务"><LuActivity />{context.tasks}</span>}
        </span>
        <span className="sh-scene" data-tip={scenes[scene]}><Weather />qsh</span>
        <button className="sh-help" type="button" aria-label="命令帮助" data-tip="help" onClick={help}>
          <LuCircleHelp aria-hidden />
        </button>
      </>}
    </div>
  )
}



export default function Terminal({ files: workspace, action, session, update, draft, setDraft, context }) {
  const { lines, history, cwd, mode = false } = session
  const { data } = useProjectsData()
  const total = data?.totalProjects ?? data?.allProjects?.length
  const project = data?.allProjects?.find(item => cwd === '/projects/' + item.name)
  const catalog = useMemo(() => Object.fromEntries((data?.allProjects || []).map(item => [
    '/projects/' + item.name + '/README.md',
    [item.name, profiles[item.name]?.summary || item.description, item.url].join('\n'),
  ])), [data])
  const files = { ...workspace, ...catalog }
  const modeTime = readStudy('time', 'auto')
  const scene = modeTime === 'auto' ? sceneAt(new Date().getHours()) : modeTime
  const mirror = useRef(null)
  const [atEnd, setAtEnd] = useState(true)
  const [composing, setComposing] = useState(false)
  const [running, setRunning] = useState(null)
  const [options, setOptions] = useState([])
  const [choice, choose] = useState(0)
  const beforeMenu = useRef("")
  const menu = useRef(null)
  useLayoutEffect(() => {
    menu.current?.querySelector("[aria-selected=true]")?.scrollIntoView?.({block:"nearest"})
  }, [choice, options])
  const input = useRef(null)
  const log = useRef(null)
  const cursor = useRef(history.length)
  const saved = useRef('')
  const matches = !composing && atEnd && !draft.includes('\n') ? completions(draft, cwd, files, mode) : []
  const hint = !composing && atEnd && matches.length === 1 ? matches[0].slice(draft.length) : ''
  const live = running?.watch && runCommand(running.watch, cwd, files, history).text

  useLayoutEffect(() => {
    log.current.scrollTop = log.current.scrollHeight
  }, [lines, running, live, options])

  useLayoutEffect(() => {
    if (running) return
    const field = input.current
    const range = document.createRange()
    if (!range.getBoundingClientRect) return
    range.setStart(mirror.current.firstChild, field.selectionStart)
    range.collapse(true)
    const caret = range.getBoundingClientRect()
    const box = log.current.getBoundingClientRect()
    if (caret.bottom > box.bottom - 20) log.current.scrollTop += caret.bottom - box.bottom + 24
    else if (caret.top < box.top) log.current.scrollTop -= box.top - caret.top + 16
  }, [draft, running])

  // The mirror has the exact same text metrics as the editor, including CJK.
  // Let the browser navigate visual rows before switching to shell history.
  function atBoundary(up) {
    const field = input.current
    if (field.selectionStart !== field.selectionEnd) return false
    const node = mirror.current.firstChild
    if (!node || !draft) return true
    const range = document.createRange()
    if (!range.getBoundingClientRect) return true
    range.setStart(node, Math.min(field.selectionStart, node.length))
    range.collapse(true)
    const caret = range.getBoundingClientRect()
    const box = mirror.current.getBoundingClientRect()
    const height = parseFloat(window.getComputedStyle(field).lineHeight)
    return up ? caret.top < box.top + height : caret.bottom > box.bottom - height
  }

  function editLine(change) {
    setDraft(change)
    setOptions([])
    cursor.current = history.length
    setAtEnd(true)
  }

  function newline() {
    const field = input.current
    const pos = field.selectionStart
    editLine(draft.slice(0, pos) + '\n' + draft.slice(field.selectionEnd))
    requestAnimationFrame(() => input.current?.setSelectionRange(pos + 1, pos + 1))
  }

  useLayoutEffect(() => {
    if (running) log.current.focus({ preventScroll: true })
    else input.current.focus({ preventScroll: true })
  }, [running])

  function resetInput() {
    setAtEnd(true)
    setDraft('')
    setOptions([])
    saved.current = ''
    input.current.focus()
  }

  function stop() {
    setRunning(null)
    resetInput()
  }

  function submit(value) {
    const line = value
    if (!line.trim()) return resetInput()
    const command = mode ? 'ai ' + line.replace(/^\//, '') : line
    const result = runCommand(command, cwd, files, history, {
      ...session,
      ...context,
      total, scene, project,
    })
    if (result.pending) return newline()
    const next = [...history, line].slice(-40)
    const output =
      result.action === 'clear' ? [] : [...lines, { cwd, line, ai: mode, text: result.text }].slice(-40)
    const updated = {
      ...session,
      lines: output,
      failed: !!result.error,
      history: next,
      cwd: result.cwd || cwd,
      mode: result.mode ?? mode,
      members: result.members ?? session.members,
      memory: result.memory ?? session.memory,
      branch: result.branch ?? session.branch,
    }
    update(updated)
    cursor.current = next.length
    resetInput()
    if (result.watch || result.animation || result.experiment) setRunning(result)
    if (result.action && result.action !== 'clear') action(result.action, updated)
  }

  function key(e) {
    if (e.nativeEvent.isComposing || composing || e.keyCode === 229) {
      e.stopPropagation()
      return
    }
    if (mode && !running && !options.length && e.key === 'Escape') {
      e.preventDefault()
      e.stopPropagation()
      update({ ...session, mode: false })
      resetInput()
      return
    }
    const cancel = e.ctrlKey && e.key.toLowerCase() === 'c' && !window.getSelection()?.toString()
    if (running) {
      if (cancel || ['Escape', 'q'].includes(e.key) || (e.key === 'Enter' && !e.target.closest('button'))) {
        e.preventDefault()
        e.stopPropagation()
        stop()
      }
      return
    }
    const field = input.current
    if (options.length && e.target === field) {
      if (e.key === 'Escape') {
        e.preventDefault()
        e.stopPropagation()
        editLine(beforeMenu.current)
        return
      }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault()
        choose((choice + (e.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length)
        return
      }
      if (e.key === 'Tab' || e.key === 'Enter') {
        e.preventDefault()
        editLine(options[choice])
        return
      }
    }
    if (e.key === 'Enter' && e.target === field) {
      e.preventDefault()
      if (e.shiftKey || e.altKey) newline()
      else submit(draft)
      return
    }
    if (e.ctrlKey && (e.key === 'a' || e.key === 'e')) {
      e.preventDefault()
      const p = field.selectionStart
      const end = draft.indexOf('\n', p)
      const next = e.key === 'a' ? draft.slice(0, p).lastIndexOf('\n') + 1 : end < 0 ? draft.length : end
      field.setSelectionRange(next, next)
      return
    }
    if (cancel) {
      e.preventDefault()
      cursor.current = history.length
      resetInput()
    } else if (e.ctrlKey && e.key === 'l') {
      e.preventDefault()
      update({ ...session, lines: [] })
      setOptions([])
    } else if (e.ctrlKey && e.key === 'd' && !draft) {
      e.preventDefault()
      action('exit')
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      if (e.shiftKey || !atBoundary(e.key === 'ArrowUp')) return
      e.preventDefault()
      if (cursor.current === history.length) saved.current = draft
      cursor.current = Math.max(0, Math.min(history.length, cursor.current + (e.key === 'ArrowUp' ? -1 : 1)))
      setDraft(history[cursor.current] ?? saved.current)
      setOptions([])
    } else if (
      atEnd &&
      !e.shiftKey &&
      (e.key === 'Tab' || (e.key === 'ArrowRight' && input.current.selectionStart === draft.length && hint))
    ) {
      if (hint || (matches.length > 1 && !options.length)) {
        e.preventDefault()
        if (hint) setDraft(matches[0])
        beforeMenu.current = draft
        choose(0)
        setOptions(hint ? [] : matches)
      }
    }
  }

  return (
    <section
      className="st-terminal"
      aria-label="虚拟终端"
      ref={log}
      tabIndex={-1}
      onKeyDown={key}
      onClick={(e) => {
        if (!running && !e.target.closest('button') && !window.getSelection()?.toString())
          input.current.focus()
      }}
    >
      <div role="log" className="st-log">
        {lines.map(({ cwd, line, text, ai }, i) => (
          <div key={i}>
            <Prompt cwd={cwd} ai={ai} />
            <div className="sh-command">
              <span aria-hidden>%</span>
              <span>{line}</span>
            </div>
            {text && <pre>{text}</pre>}
          </div>
        ))}
      </div>
      {running && (
        <div className="sh-job">
          {running.experiment ? (
            <Playground job={running} />
          ) : running.animation ? (
            <Ascii name={running.animation} />
          ) : (
            <pre className="st-live">{live}</pre>
          )}
          <button onClick={stop} aria-label="停止当前命令">
            ^C
          </button>
        </div>
      )}
      <form
        className="sh-line"
        onSubmit={(e) => {
          e.preventDefault()
          if (!running && !composing) submit(draft)
        }}
      >
        {!running && (
          <Prompt cwd={cwd} ai={mode} session={session} context={context} total={total} scene={scene}
            project={project} help={() => {
              submit(mode ? '/help' : 'help')
              setDraft(draft)
            }} pending={draft.includes('\n') && parseInput(draft).pending} />
        )}
        <div className="sh-command" hidden={!!running}>
          <span aria-hidden className={session.failed ? 'sh-failed' : undefined}>{session.failed ? '×' : '%'}</span>
          <div className="sh-editor">
            {draft.includes('\n') && (
              <div className="sh-continuations" aria-hidden>
                {draft.split('\n').map((line, i) => (
                  <div key={i}>{line || '\u200b'}</div>
                ))}
              </div>
            )}
            <div ref={mirror} aria-hidden className="sh-size">
              {draft + '\u200b'}
            </div>
            <textarea
              rows={1}
              autoCorrect="off"
              onCompositionStart={() => setComposing(true)}
              onCompositionEnd={() => setComposing(false)}
              onSelect={(e) => setAtEnd(e.target.selectionStart === draft.length)}
              ref={input}
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              placeholder=" "
              maxLength={4096}
              aria-label="终端命令"
              aria-controls={options.length ? "sh-list" : undefined}
              aria-activedescendant={options.length ? "sh-option-"+choice : undefined}
              value={draft}
              readOnly={!!running}
              enterKeyHint="go"
              onChange={(e) => {
                setDraft(e.target.value)
                if (options.length) {
                  choose(0)
                  setOptions(completions(e.target.value,cwd,files,mode))
                }
                cursor.current = history.length
              }}
            />
            {hint && (
              <span className="sh-ghost" aria-hidden>
                <span>{draft}</span>
                {hint}
              </span>
            )}
          </div>
        </div>
      </form>
      {!!options.length && (
        <div className="sh-hints" role="listbox" id="sh-list" ref={menu} aria-label="补全候选">
          {options.map((cmd,i) => (
            <button
              key={cmd}
              role="option" id={"sh-option-"+i} aria-selected={choice === i} tabIndex={-1}
              onClick={() => {
                setDraft(cmd)
                setOptions([])
                input.current.focus()
              }}
            >
              {cmd}
            </button>
          ))}
        </div>
      )}
    </section>
  )
}
