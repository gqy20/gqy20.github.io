import Signature from '../../ui/Signature.js'
import StudyWindow from './StudyWindow.jsx'
import { CommandShelf, Directory, TouchKeys } from './CommandShelf.jsx'
import { suggested, relatedCommands } from './Suggestions.js'
import './Console.css'
import { msg } from '../../../i18n/terminal.js'
import { contextFor, pageFiles } from './pageContext.js'
import { SoundButton } from '../../Soundscape.jsx'
import { cycleFocus } from './cycleFocus.js'
import { CommandGuide, Preview, Syntax } from './CommandGuide.jsx'
import { useDiscovery } from './useDiscovery.js'
import { suggestion } from './discovery.js'
import Exhibit from './Exhibits.jsx'
import './Discovery.css'
import Playground from './Playground.jsx'
import { useProjectsData } from '../../../hooks/useProjectsData.js'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { completions, runCommand, parseInput } from './shell.js'
import Ascii from './Ascii.jsx'
import './Terminal.css'
import { LuBookOpen, LuBot, LuCircleHelp, LuFolderGit2, LuMoon, LuSun, LuActivity } from 'react-icons/lu'
import { readStudy, sceneAt, scenes } from '../ambience.js'
import notes from '../../../data/blog/index.js'

function Prompt({ cwd, pending, ai, session, context, total, scene, project }) {
  const path = '~' + (cwd === '/' ? '' : cwd)
  const Weather = scene === 'night' ? LuMoon : LuSun
  const task = cwd === '/pool' ? context?.poolStatus : cwd === '/wolf' ? context?.wolfStatus : null
  return (
    <div className="sh-prompt">
      <span className="sh-host">
        {ai ? (
          msg('aiSession')
        ) : (
          <>
            gqy20<span>@study</span>
          </>
        )}
      </span>
      <em>{path}</em>
      {pending && <small>· {pending}</small>}
      {session && (
        <>
          <span className="sh-env">
            {ai ? (
              <>
                <span data-tip={msg('agentsInThisSession')}>
                  <LuBot />
                  {session.members?.length || 0}
                </span>
                <span data-tip={msg('sessionMemories')}>
                  <LuBookOpen />
                  {session.memory?.length || 0}
                </span>
              </>
            ) : task ? (
              <span>
                <LuActivity />
                {task}
              </span>
            ) : project ? (
              <>
                {project.language !== 'Unknown' && (
                  <span data-tip={msg('primaryLanguage')}>{project.language}</span>
                )}
                {project.latestRelease?.tagName && (
                  <span data-tip={msg('latestRelease')}>{project.latestRelease.tagName}</span>
                )}
              </>
            ) : (
              <>
                {total != null && (
                  <span data-tip={msg('projects')}>
                    <LuFolderGit2 />
                    {total}
                  </span>
                )}
                <span data-tip={msg('blog')}>
                  <LuBookOpen />
                  {notes.posts.length}
                </span>
              </>
            )}
            {!ai && !!session.members?.length && (
              <span data-tip={msg('agentsInThisSession')}>
                <LuBot />
                {session.members.length}
              </span>
            )}
            {!!context?.tasks && !task && (
              <span data-tip={msg('runningTasks')}>
                <LuActivity />
                {context.tasks}
              </span>
            )}
          </span>
          <span className="sh-scene" data-tip={scenes[scene]}>
            <Weather />
            qsh
          </span>
        </>
      )}
    </div>
  )
}

function keysFor(job) {
  if (job.animation) return msg('motionKeys')
  if (job.experiment) {
    if (['sky', 'stars'].includes(job.experiment)) return msg('starKeys')
    const tap = {
      maze: msg('setGoal'),
      life: msg('drawCells'),
      sand: msg('placeMaterial'),
      bonsai: msg('changeSeason'),
      swarm: msg('follow'),
    }
    return msg('arrowsEnter') + tap[job.experiment] + msg('spacePause')
  }
  if (job.watch) return msg('watchKeys')
  return {
    related: msg('relatedKeys'),
    graph: msg('graphKeys'),
    orbit: msg('orbitKeys'),
    skills: msg('skillsKeys'),
    papers: msg('paperKeys'),
    society: msg('societyKeys'),
    debate: msg('debateKeys'),
    memory: msg('memoryKeys'),
    coffee: msg('enterForAReadingPick'),
    whoami: msg('enterToOpenAbout'),
  }[job.exhibit]
}

export default function Terminal({
  files: workspace,
  action,
  session,
  update,
  draft,
  setDraft,
  context,
  caret,
}) {
  const { lines, history, cwd, mode = false } = session
  const { data } = useProjectsData()
  const total = data?.totalProjects ?? data?.allProjects?.length
  const project = data?.allProjects?.find((item) => cwd === '/projects/' + item.name)
  const files = { ...workspace, ...pageFiles }
  const modeTime = readStudy('time', 'auto')
  const scene = modeTime === 'auto' ? sceneAt(new Date().getHours()) : modeTime
  const mirror = useRef(null)
  const [atEnd, setAtEnd] = useState(true)
  const [composing, setComposing] = useState(false)
  const [running, setRunning] = useState(() => session.returnView ?? null)
  useLayoutEffect(() => {
    if (session.returnView) update({ ...session, returnView: null })
  }, [session, update])
  const [options, setOptions] = useState([])
  const [choice, choose] = useState(0)
  const beforeMenu = useRef('')
  const menu = useRef(null)
  useLayoutEffect(() => {
    const list = menu.current
    const item = list?.children[choice]
    if (!item) return
    const bounds = list.getBoundingClientRect()
    const rect = item.getBoundingClientRect()
    if (rect.top < bounds.top) list.scrollTop += rect.top - bounds.top
    else if (rect.bottom > bounds.bottom) list.scrollTop += rect.bottom - bounds.bottom
  }, [choice, options])
  const input = useRef(null)
  const log = useRef(null)
  const entry = useRef(null)
  const stage = useRef(null)
  const keyboard = useRef(null)
  const sceneName =
    running?.experiment ||
    running?.animation ||
    (['orbit', 'graph', 'society'].includes(running?.exhibit) ? running.exhibit : null)
  const immersive = Boolean(sceneName)
  const guideRange = useRef(null)
  const restoreRange = useRef(caret?.current ?? null)
  useLayoutEffect(() => {
    const field = input.current
    return () => {
      if (caret)
        caret.current = field.value
          ? [field.selectionStart, field.selectionEnd, field.selectionDirection]
          : null
    }
  }, [caret])
  const savedScroll = useRef(null)
  const followLive = useRef(true)
  const cursor = useRef(history.length)
  const saved = useRef('')
  const [hovered, setHovered] = useState('')
  const [parameter, setParameter] = useState('')
  const free = !mode && !draft && !running && !composing && !options.length && !context?.tasks
  const discover = useDiscovery(scene, free, !lines.length && !history.length)
  const { guide, setGuide, selection, setSelection, interrupt, intro, idle, typing } = discover
  const dispatch = useRef(null)
  const suspended = useRef(null)
  const candidate = guide ? hovered : selection ? typing : ''
  const [highlight, highlightRow] = useState(-1)
  const { picks, recent } = suggested(cwd, history, mode)
  const hasDraft = !!draft
  const welcome = !mode && !running && !lines.length
  const showPicks = !guide && !running && !composing && !selection && !options.length && atEnd
  const spawned = lines.at(-1)?.spawned
  const crew = [
    [mode ? '/society' : 'ai society', msg('qCrew')],
    [mode ? '/debate' : 'ai debate', msg('qLink')],
  ]
  const rows = !showPicks ? [] : draft ? relatedCommands(draft, mode) : welcome ? picks : spawned ? crew : []
  const selected = rows[highlight]?.[0]
  const directory = lines.at(-1)?.listing
  const promptReady = !running && !guide && !composing && !selection
  const greeting = { day: 'helloDay', noon: 'helloNoon', dusk: 'helloDusk', night: 'helloNight' }[scene]
  const idleCommand = idle === 'first' ? discover.command : 'projects --orbit'
  // Debounce only the canvas, not the editor or its position.
  const showParameter =
    !composing &&
    !guide &&
    !running &&
    !options.length &&
    atEnd &&
    !draft.includes('\n') &&
    /^(?:swarm |bonsai --seed |sky --|life --|sand --|(?:ai |\/)spawn \d+\s*\|)/.test(draft)
  useEffect(() => {
    if (!showParameter) {
      setParameter('')
      return
    }
    const timer = setTimeout(() => setParameter(draft), 260)
    return () => clearTimeout(timer)
  }, [draft, showParameter])
  const matches = !composing && atEnd && !draft.includes('\n') ? completions(draft, cwd, files, mode) : []
  const completion = matches.length === 1 ? matches[0] : ''
  const proposed = suggestion(draft, history, mode)
  const target = selected || proposed || completion || (idle && !draft ? idleCommand : '')
  const hint =
    !composing && !options.length && atEnd && !candidate && target.startsWith(draft)
      ? target.slice(draft.length)
      : ''
  const live = running?.watch && runCommand(running.watch, cwd, files, history).text

  // With history above the prompt, open suggestions into the larger free
  // space. Their height must not move the editor as matches come and go.
  useLayoutEffect(() => {
    const area = entry.current
    const viewport = log.current
    let previousHeight = viewport.clientHeight
    function place() {
      if (!input.current) return
      // The software keyboard can change the layout after visualViewport fires.
      // Reveal the focused editor only on shrink, never on a history scroll.
      if (
        viewport.clientHeight < previousHeight &&
        viewport.closest('[data-keyboard]') &&
        document.activeElement === input.current
      ) {
        const clipped = input.current.getBoundingClientRect().bottom - viewport.getBoundingClientRect().bottom
        if (clipped > 0) viewport.scrollTop += clipped + 12
      }
      previousHeight = viewport.clientHeight
      const top = area.getBoundingClientRect().top - viewport.getBoundingClientRect().top + viewport.scrollTop
      const above = hasDraft && !welcome && top > viewport.clientHeight / 2
      area.toggleAttribute('data-above', above)
      area.style.setProperty(
        '--available',
        Math.max(0, Math.min(top, viewport.clientHeight - input.current.form.offsetHeight) - 40) + 'px',
      )
    }
    place()
    if (!window.ResizeObserver) return
    const observer = new ResizeObserver(place)
    observer.observe(viewport)
    return () => observer.disconnect()
  }, [hasDraft, welcome, lines])

  // A command or a return from a running scene reveals the prompt. Background
  // UI updates (previews, hints, idle cues) never take over history scrolling.
  useLayoutEffect(() => {
    if (immersive) return
    const el = log.current
    el.scrollTop = lines.length || running ? el.scrollHeight : 0
    followLive.current = true
  }, [lines, running, immersive])

  useLayoutEffect(() => {
    if (live && followLive.current) log.current.scrollTop = log.current.scrollHeight
  }, [live])

  useLayoutEffect(() => {
    if (guide || savedScroll.current == null) return
    log.current.scrollTop = savedScroll.current
    savedScroll.current = null
  }, [guide])

  useLayoutEffect(() => {
    if (running || guide || (!draft && highlight < 0)) return
    const field = input.current
    entry.current.removeAttribute('data-reading')
    const range = document.createRange()
    if (!range.getBoundingClientRect) return
    range.setStart(mirror.current.firstChild, field.selectionStart)
    range.collapse(true)
    const caret = range.getBoundingClientRect()
    const box = log.current.getBoundingClientRect()
    if (entry.current.hasAttribute('data-above') && caret.bottom > box.bottom - 20)
      log.current.scrollTop = log.current.scrollHeight
    else if (caret.bottom > box.bottom - 20) log.current.scrollTop += caret.bottom - box.bottom + 24
    else if (caret.top < box.top) log.current.scrollTop += caret.top - box.top - 16
    const active = log.current.querySelector('.q-pick[data-active=true]')
    if (active) active.scrollIntoView?.({ block: 'nearest' })
  }, [draft, highlight])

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
    highlightRow(-1)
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
    if (guide) return
    if (running) {
      ;(stage.current || log.current).focus({ preventScroll: true })
      return
    }
    const field = input.current
    field.focus({ preventScroll: true })
    const range = restoreRange.current
    if (range) {
      field.setSelectionRange(...range)
      setAtEnd(range[0] === field.value.length && range[1] === field.value.length)
      restoreRange.current = null
    }
  }, [running, guide])

  function resetInput() {
    highlightRow(-1)
    setAtEnd(true)
    setDraft('')
    setOptions([])
    saved.current = ''
  }

  function stop() {
    setRunning(null)
    resetInput()
    if (suspended.current) {
      setDraft(suspended.current.draft)
      restoreRange.current = suspended.current.range
      suspended.current = null
    }
  }

  function openGuide() {
    highlightRow(-1)
    const field = input.current
    const el = log.current
    savedScroll.current = el.scrollTop
    guideRange.current = [field.selectionStart, field.selectionEnd, field.selectionDirection]
    interrupt()
    setOptions([])
    setGuide(true)
  }

  function chooseCommand(cmd, insert, fromKeyboard = false) {
    setGuide(false)
    setRunning(null)
    setHovered('')
    savedScroll.current = null
    if (insert) {
      suspended.current = null
      restoreRange.current = [cmd.length, cmd.length, 'none']
      editLine(cmd)
    } else if (fromKeyboard || discover.reduced || cmd === 'demo') {
      submit(cmd, true)
    } else {
      setSelection(cmd)
    }
  }

  // Cancel the scheduled action on any input, including composition and paste.
  useLayoutEffect(() => {
    dispatch.current = submit
  })
  useEffect(() => {
    if (!selection) return
    const timer = setTimeout(
      () => {
        if (!document.hidden) dispatch.current(selection, true)
        else setSelection('')
      },
      selection.length * 16 + 110,
    )
    return () => clearTimeout(timer)
  }, [selection, setSelection])

  function submit(value, fromGuide = false) {
    interrupt()
    let line = !mode && directory && /^\d+$/.test(value.trim()) ? 'open ' + value.trim() : value
    const name = line.trim().toLowerCase()
    if (['?', 'help', 'ai help', '/help'].includes(name)) {
      resetInput()
      return openGuide()
    }
    if (!mode && name === 'demo') {
      if (!fromGuide) resetInput()
      discover.setIntro(true)
      return
    }
    if (!mode && name === 'shuffle') line = runCommand('shuffle', cwd, files, history).shuffle
    if (!line.trim()) return resetInput()
    const command = mode ? 'ai ' + line.replace(/^\//, '') : line
    const result = runCommand(command, cwd, files, history, {
      ...session,
      ...context,
      total,
      scene,
      project,
    })
    if (result.pending) return newline()
    if (result.guide) return openGuide()
    if (result.demo) {
      resetInput()
      discover.setIntro(true)
      return
    }
    const job = result.watch || result.animation || result.experiment || result.exhibit
    const previousDraft = fromGuide ? draft : ''
    const next = [...history, line].slice(-40)
    const output =
      result.action === 'clear'
        ? []
        : [
            ...lines,
            {
              cwd,
              line,
              ai: mode,
              listing: result.listing,
              spawned: result.members && !job,
              text:
                result.exhibit || result.listing
                  ? undefined
                  : result.members && !job
                    ? result.members.length +
                      msg('memberCount') +
                      result.members.slice(0, 8).join(' · ') +
                      (result.members.length > 8 ? ' …' : '')
                    : result.text,
            },
          ].slice(-40)
    const updated = {
      ...session,
      lines: output,
      returnView: null,
      failed: !!result.error,
      history: next,
      cwd: result.cwd || cwd,
      manualDirectory: result.cwd ? result.cwd !== '/' : session.manualDirectory,
      mode: result.mode ?? mode,
      members: result.members ?? session.members,
      memory: result.memory ?? session.memory,
      branch: result.branch ?? session.branch,
    }
    update(updated)
    cursor.current = next.length
    resetInput()
    if (job) {
      suspended.current = previousDraft ? { draft: previousDraft, range: guideRange.current } : null
      setRunning(result)
    } else if (previousDraft) {
      setDraft(previousDraft)
      if (guideRange.current) input.current.setSelectionRange(...guideRange.current)
    }
    if (result.action && result.action !== 'clear') action(result.action, updated)
  }

  useLayoutEffect(() => {
    const viewport = window.visualViewport
    if (!viewport) return
    const shell = log.current.closest('.st-shell')
    if (!shell) return
    function resize() {
      const cropped = viewport.scale === 1 && window.innerHeight - viewport.height > 90
      shell.style.setProperty('--viewport-height', cropped ? viewport.height + 'px' : '100%')
      shell.style.setProperty('--viewport-top', cropped ? viewport.offsetTop + 'px' : '0px')
      shell.toggleAttribute('data-keyboard', cropped)
    }
    resize()
    viewport.addEventListener('resize', resize)
    viewport.addEventListener('scroll', resize)
    return () => {
      viewport.removeEventListener('resize', resize)
      viewport.removeEventListener('scroll', resize)
    }
  }, [])
  function key(e) {
    if (e.nativeEvent.isComposing || composing || e.keyCode === 229) {
      // Leave native IME confirmation alone. A plain Enter delivered before
      // compositionend would otherwise insert a newline in the textarea.
      if (e.key === 'Enter' && !e.nativeEvent.isComposing && e.keyCode !== 229) e.preventDefault()
      e.stopPropagation()
      return
    }
    const wasAutomatic = intro || selection || idle === 'saver'
    interrupt()
    if (selection && e.key === 'Enter') {
      e.preventDefault()
      submit(selection, true)
      return
    }
    if (wasAutomatic && e.key === 'Escape') {
      e.preventDefault()
      e.stopPropagation()
      return
    }
    if (running && e.key === 'Tab') return cycleFocus(e, stage.current)
    if (!immersive && ((e.key === '?' && !draft && !running) || e.key === 'F1')) {
      e.preventDefault()
      e.stopPropagation()
      openGuide()
      return
    }
    if (!running && e.target.closest('button') && e.key !== 'Escape') return
    if (mode && !running && !options.length && e.key === 'Escape') {
      e.preventDefault()
      e.stopPropagation()
      update({ ...session, mode: false })
      resetInput()
      return
    }
    const cancel =
      e.ctrlKey && e.key.toLowerCase() === 'c' && (immersive || !window.getSelection()?.toString())
    if (running) {
      if (cancel || ['Escape', 'q'].includes(e.key)) {
        e.preventDefault()
        e.stopPropagation()
        stop()
        return
      }
      if (
        e.defaultPrevented ||
        e.altKey ||
        e.metaKey ||
        e.ctrlKey ||
        e.target.closest('input,select,textarea') ||
        (e.target.closest('a,button') && ['Enter', ' '].includes(e.key))
      )
        return
      const handle = () => {
        if (keyboard.current?.(e.key, e)) return true
        if (running.exhibit && ['coffee', 'whoami'].includes(running.exhibit) && e.key === 'Enter') {
          stage.current.querySelector('.q-exhibit button')?.click()
          return true
        }
        if (running.watch && ['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp'].includes(e.key)) {
          log.current.scrollTop +=
            (e.key.endsWith('Down') ? 1 : -1) * (e.key.startsWith('Page') ? log.current.clientHeight : 44)
          return true
        }
        return false
      }
      if (handle()) {
        e.preventDefault()
        e.stopPropagation()
        if (e.key.startsWith('Arrow')) stage.current?.focus({ preventScroll: true })
      }
      return
    }
    const field = input.current
    if (e.target === field && !options.length && !draft && directory && e.key === 'ArrowDown') {
      e.preventDefault()
      log.current.querySelector('.q-directory [data-current]')?.focus()
      return
    }
    if (
      rows.length &&
      !showParameter &&
      e.target === field &&
      !e.shiftKey &&
      !e.altKey &&
      !e.ctrlKey &&
      !e.metaKey
    ) {
      if (
        (e.key === 'ArrowDown' && cursor.current === history.length) ||
        (e.key === 'ArrowUp' && highlight >= 0)
      ) {
        e.preventDefault()
        highlightRow((highlight + (e.key === 'ArrowDown' ? 1 : -1) + rows.length) % rows.length)
        return
      }
      if (selected && ['Tab', 'Enter', 'Escape'].includes(e.key)) {
        e.preventDefault()
        e.stopPropagation()
        highlightRow(-1)
        if (e.key === 'Tab') editLine(selected)
        if (e.key === 'Enter') submit(selected)
        return
      }
    }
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
      highlightRow(-1)
      setDraft(history[cursor.current] ?? saved.current)
      setOptions([])
    } else if (
      atEnd &&
      !e.shiftKey &&
      (e.key === 'Tab' || (e.key === 'ArrowRight' && input.current.selectionStart === draft.length && hint))
    ) {
      if (e.key === 'ArrowRight' && hint) {
        e.preventDefault()
        editLine(target)
      } else if (matches.length > 1 || hint) {
        e.preventDefault()
        beforeMenu.current = draft
        choose(0)
        if (matches.length > 1) setOptions(matches)
        else editLine(completion && completion !== draft ? completion : target)
      }
    }
  }

  return (
    <section
      className="st-terminal"
      data-scene={scene}
      data-welcome={welcome || undefined}
      data-immersive={immersive || undefined}
      aria-label={msg('virtualTerminal')}
      ref={log}
      tabIndex={-1}
      onKeyDown={key}
      onPointerDown={(e) => {
        if (!e.target.closest('button,.q-guide')) interrupt()
      }}
      onScroll={({ currentTarget: el }) => {
        followLive.current = el.scrollHeight - el.clientHeight - el.scrollTop < 8
        // Scrolling up reveals the history underneath the floating choices.
        entry.current.toggleAttribute('data-reading', !followLive.current)
      }}
      onWheel={() => {
        if (idle || intro) interrupt()
      }}
      onClick={(e) => {
        if (e.target.closest('button, a, input, textarea, .q-guide') || window.getSelection()?.toString())
          return
        if (running) stage.current?.focus({ preventScroll: true })
        else if (!running && !guide) input.current.focus({ preventScroll: true })
      }}
    >
      {!immersive && !guide && (
        <div className="q-brand" aria-hidden="true">
          <Signature compact /> <b>gqy20</b> <span>/</span> qsh
        </div>
      )}
      <button
        className={'sh-help' + (idle === 'cue' || intro ? ' cue' : '')}
        type="button"
        aria-label={msg('commandHelp')}
        aria-keyshortcuts="? F1"
        title={msg('exploreHint')}
        aria-expanded={guide}
        aria-haspopup="dialog"
        hidden={immersive || guide}
        onClick={openGuide}
      >
        <LuCircleHelp aria-hidden />
        <span>{msg('qHelp')}</span>
      </button>
      {guide && (
        <CommandGuide
          ai={mode}
          cwd={cwd}
          picks={picks}
          recent={recent}
          onPreview={setHovered}
          choose={chooseCommand}
          saver={discover.saver}
          toggleSaver={discover.toggleSaver}
          onClose={() => {
            restoreRange.current = guideRange.current
            setGuide(false)
            setHovered('')
          }}
        />
      )}
      {(welcome || intro) && !immersive && (
        <div className={'q-welcome' + (intro ? ' q-intro' : '')} inert={guide}>
          <div className="q-greeting">
            <small>{cwd === '/' ? msg('studyWelcome') : msg('qPage')}</small>
            <h2>{cwd === '/' ? msg(greeting) : contextFor(cwd)?.title || cwd}</h2>
            <span>{msg('siteCounts', { projects: total ?? '…', posts: notes.posts.length })}</span>
          </div>
          <StudyWindow scene={scene} wake={() => submit('cat')} />
        </div>
      )}
      <div role="log" className="st-log" inert={guide || !!running}>
        {lines.map(({ cwd, line, text, ai, listing }, i) => (
          <div key={i}>
            <Prompt cwd={cwd} ai={ai} />
            <div className="sh-command">
              <span aria-hidden>%</span>
              <span>
                <Syntax text={line} ai={ai} />
              </span>
            </div>
            {listing && (
              <Directory
                listing={listing}
                current={i === lines.length - 1}
                run={submit}
                onExit={() => input.current.focus()}
                open={(path) => action({ path }, session)}
              />
            )}
            {text && <pre>{text}</pre>}
          </div>
        ))}
      </div>
      {running && (
        <div
          className={immersive ? 'sh-job q-stage' : 'sh-job'}
          ref={stage}
          tabIndex={-1}
          inert={guide}
          role={immersive ? 'dialog' : 'region'}
          aria-modal={immersive || undefined}
          aria-label={immersive ? sceneName + msg('fullscreenSuffix') : msg('commandOutput')}
        >
          {immersive && (
            <div className="q-stage-head">
              <span>{sceneName}</span>
              <small className="q-key-tip">{keysFor(running)}</small>
              <SoundButton />
              <button
                onClick={stop}
                type="button"
                aria-label={msg('stopCurrentCommand')}
                aria-keyshortcuts="Escape Control+c q"
                title={msg('terminalExitHelp')}
              >
                esc
              </button>
            </div>
          )}
          {!immersive && <small className="q-key-tip">{keysFor(running)}</small>}
          {running.exhibit ? (
            <Exhibit
              job={running}
              follow={(name) => submit(mode ? '/' + name : 'ai ' + name)}
              remember={(result) => {
                update({ ...session, memory: [...(session.memory || []), result].slice(-12) })
                setRunning({ exhibit: 'memory' })
              }}
              keyboard={keyboard}
              projects={data?.allProjects || []}
              session={session}
              action={action}
            />
          ) : running.experiment ? (
            <Playground job={running} keyboard={keyboard} />
          ) : running.animation ? (
            <Ascii name={running.animation} keyboard={keyboard} fullscreen />
          ) : (
            <pre className="st-live">{live}</pre>
          )}
          {!immersive && (
            <button className="q-stop" onClick={stop} aria-label={msg('stopCurrentCommand')}>
              <kbd>Esc</kbd> {msg('qStop')}
            </button>
          )}
        </div>
      )}
      <div className="q-input-area" ref={entry}>
        <form
          className="sh-line"
          inert={guide || immersive}
          onSubmit={(e) => {
            e.preventDefault()
            if (!running && !composing) submit(draft)
          }}
        >
          {!running && (
            <Prompt
              cwd={cwd}
              ai={mode}
              session={session}
              context={context}
              total={total}
              scene={scene}
              project={project}
              pending={draft.includes('\n') && parseInput(draft).pending}
            />
          )}
          <div className="sh-command" hidden={!!running}>
            <span aria-hidden className={session.failed ? 'sh-failed' : undefined}>
              {session.failed ? '×' : '%'}
            </span>
            <div
              className="sh-editor"
              data-painted={(!composing && !!(draft || candidate || hint)) || undefined}
            >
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
                onCompositionStart={() => {
                  interrupt()
                  setComposing(true)
                }}
                onCompositionEnd={() => setComposing(false)}
                onSelect={(e) =>
                  setAtEnd(e.target.selectionStart === draft.length && e.target.selectionEnd === draft.length)
                }
                ref={input}
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
                placeholder=" "
                maxLength={4096}
                aria-label={msg('terminalCommand')}
                aria-controls={options.length ? 'sh-list' : undefined}
                aria-activedescendant={options.length ? 'sh-option-' + choice : undefined}
                value={draft}
                readOnly={!!running}
                enterKeyHint="go"
                onChange={(e) => {
                  interrupt()
                  if (!composing && e.target.value === '?' && !draft) return openGuide()
                  highlightRow(-1)
                  setDraft(e.target.value)
                  if (options.length) {
                    choose(0)
                    setOptions(completions(e.target.value, cwd, files, mode))
                  }
                  cursor.current = history.length
                }}
              />
              {!composing && (
                <div className="q-ink" aria-hidden>
                  {candidate ? (
                    <span className={guide ? 'q-suggest' : 'q-typed'}>
                      <Syntax text={candidate} ai={mode} />
                    </span>
                  ) : (
                    <>
                      <Syntax text={draft} ai={mode} />
                      {hint && <span className="q-hint">{hint}</span>}
                      {!draft && !hint && welcome && <span className="q-placeholder">{msg('qInput')}</span>}
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </form>
        {session.failed && !draft && promptReady && (
          <button className="q-error-help" onClick={openGuide}>
            <code aria-hidden>{'( o.o )'}</code>
            {msg('qUnknown')}
          </button>
        )}
        <div className="q-feedback">
          {!!rows.length && !showParameter && (
            <CommandShelf cwd={cwd} rows={rows} active={highlight} typed={!!draft} submit={submit} />
          )}
          {showParameter && parameter && !selection && (
            <div className="q-parameter">
              <Preview command={parameter} />
            </div>
          )}
          {!!options.length && (
            <div className="sh-hints" role="listbox" id="sh-list" ref={menu} aria-label={msg('completions')}>
              {options.map((cmd, i) => (
                <button
                  key={cmd}
                  role="option"
                  id={'sh-option-' + i}
                  aria-selected={choice === i}
                  tabIndex={-1}
                  onClick={() => {
                    editLine(cmd)
                    input.current.focus()
                  }}
                >
                  {cmd}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
      {promptReady && (
        <TouchKeys
          canRun={!!(selected || draft.trim() || options.length)}
          canGoBack={!!history.length || highlight >= 0 || !!options.length}
          dispatch={(name) => {
            const field = input.current
            field.focus({ preventScroll: true })
            if (name === 'Tab' && !draft && !hint && !selected) return openGuide()
            field.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true }))
          }}
        />
      )}
      {idle === 'cat' && (
        <button className="q-idle-cat" onClick={() => submit('cat')} aria-label={msg('playWithTheCat')}>
          {' /\\_/\\  \n( o.o ) \n > ^ <  '}
        </button>
      )}
      {idle === 'saver' && (
        <button
          className="q-saver"
          onPointerMove={() => interrupt()}
          onClick={() => interrupt()}
          aria-label={msg('exitScreensaver')}
        >
          <Ascii name="rain" />
        </button>
      )}
    </section>
  )
}
