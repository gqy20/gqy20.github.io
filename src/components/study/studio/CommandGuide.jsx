import { msg } from '../../../i18n/terminal.js'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { cycleFocus } from './cycleFocus.js'
import { LuKeyboard, LuMonitor, LuSearch } from 'react-icons/lu'
import { commands, runCommand } from './shell.js'
import { skills } from './assistant.js'
import { contextFor } from './pageContext.js'
import { profiles } from '../../../data/projectProfiles.js'
import { groups } from './discovery.js'
import { scenes } from './scenes.js'
import Ascii from './Ascii.jsx'

export function Syntax({ text, ai }) {
  let head = !ai,
    assistant = ai
  // Preserve every character so the caret, selection and IME stay in the native textarea.
  const parts = text.match(/\s+|"(?:\\[\s\S]|[^"\\])*"?|'[^']*'?|\||(?:\\[\s\S]|[^\s"'|\\])+|\\/g) || []
  return parts.map((part, i) => {
    if (/^\s/.test(part)) return part
    let kind = 'word'
    if (part === '|') {
      kind = 'pipe'
      head = true
      assistant = false
    } else if (head || assistant) {
      const name = part.replace(/^\//, '').toLowerCase()
      const list = assistant ? skills : commands
      kind = list.includes(name)
        ? 'cmd'
        : list.some((c) => c.startsWith(name)) || (assistant && !part.startsWith('/'))
          ? 'word'
          : 'invalid'
      assistant = head && name === 'ai'
      head = false
    } else if (/^['"]/.test(part)) kind = 'string'
    else if (/^-?\d+(\.\d+)?$/.test(part)) kind = 'number'
    else if (part.startsWith('-')) kind = 'flag'
    return (
      <span key={i} className={'q-' + kind}>
        {part}
      </span>
    )
  })
}

function MiniScene({ job }) {
  const ref = useRef(null)
  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const scene = scenes[job.experiment](ctx, job.options)
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    let frame,
      last = 0,
      t = 0
    function draw(now) {
      if (document.hidden) return
      const dt = Math.min(0.1, (now - last) / 1000)
      if (!last || dt >= 1 / 24) {
        last = now
        t += dt
        ctx.clearRect(0, 0, 800, 420)
        scene.paint(
          t,
          { x: 0.5 + 0.24 * Math.sin(t), y: 0.5 + 0.15 * Math.cos(t), down: false },
          dt,
          reduced.matches,
        )
      }
      if (!reduced.matches) frame = requestAnimationFrame(draw)
    }
    function sync() {
      cancelAnimationFrame(frame)
      last = 0
      draw(performance.now())
    }
    sync()
    document.addEventListener('visibilitychange', sync)
    reduced.addEventListener?.('change', sync)
    return () => {
      cancelAnimationFrame(frame)
      reduced.removeEventListener?.('change', sync)
      document.removeEventListener('visibilitychange', sync)
    }
  }, [job])
  return <canvas width="800" height="420" ref={ref} />
}

// Never execute user input to generate a preview. Only visual commands from
// the local interpreter are eligible, including the single supported pipeline.
export function previewJob(command) {
  const value = command.trim().replace(/^\/spawn /, 'ai spawn ')
  if (
    !/^(?:(?:sky|stars|bonsai|sand|swarm|life|maze|rain|cat|sl|donut)(?:\s+[^|]+)?|ai spawn \d+\s*\|\s*swarm(?:\s+--\w+)?)$/.test(
      value,
    )
  )
    return null
  const job = runCommand(value, '/', {}, [])
  if (job.experiment === 'bonsai') job.options.seed ??= '42'
  return job.experiment || job.animation ? job : null
}

export function Preview({ command, sketch = false, cwd = '/' }) {
  const job = useMemo(() => previewJob(command), [command])
  if (!job)
    return sketch ? (
      <div className="q-preview" aria-hidden>
        <Sketch command={command} cwd={cwd} />
      </div>
    ) : null
  return (
    <div aria-hidden className="q-preview">
      {job.experiment ? <MiniScene job={job} /> : <Ascii name={job.animation} compact />}
    </div>
  )
}

// Small passive sketches for the inspector. They do not navigate, spawn a
// task, load the paper catalogue, or consult the user's terminal history.
function Sketch({ command, cwd }) {
  const cmd = command.replace(/^\//, 'ai ')
  if (cmd === 'coffee')
    return (
      <div className="q-cup">
        <i />
      </div>
    )
  if (cmd === 'ai society')
    return (
      <svg className="q-mini-town" viewBox="0 0 240 120">
        <path
          d="M28 64 73 21 136 40 205 27 181 90 107 102 28 64M73 21 107 102 136 40 181 90"
          stroke="#487b88"
          fill="none"
          strokeDasharray="4 3"
        />
        {[
          [28, 64],
          [73, 21],
          [107, 102],
          [136, 40],
          [181, 90],
          [205, 27],
        ].map(([x, y], i) => (
          <g key={x} transform={'translate(' + x + ' ' + y + ')'} style={{ animationDelay: i * 0.33 + 's' }}>
            <circle r="14" fill="#1e434d" />
            <path d="M-7 -2 0 -8 7 -2V6H2V0H-2V6H-7Z" fill="currentColor" />
          </g>
        ))}
      </svg>
    )
  if (cmd === 'projects --orbit' || cmd === 'projects' || cmd === 'papers') {
    return (
      <svg className="q-mini-orbit" viewBox="0 0 220 100">
        {[20, 33, 46].map((r) => (
          <circle key={r} cx="110" cy="50" r={r} stroke="#33545b" fill="none" />
        ))}
        {Array.from({ length: 21 }, (_, i) => {
          const a = (i * Math.PI * 2) / 21,
            r = 20 + (i % 3) * 13
          return (
            <circle
              key={i}
              cx={110 + Math.cos(a) * r}
              cy={50 + Math.sin(a) * r}
              r={i % 3 ? 2 : 3}
              fill={i % 3 ? '#87e6d1' : '#ffbc7d'}
            />
          )
        })}
      </svg>
    )
  }
  const prefix = 'open /projects/'
  const project = cmd.startsWith(prefix) && profiles[cmd.slice(prefix.length)]
  if (project)
    return (
      <div className="q-guide-project">
        <b>{cmd.slice(prefix.length)}</b>
        <p>{project.summary}</p>
      </div>
    )
  const page = contextFor(cwd)
  if (cmd === 'cat README.md' && page) return <p className="q-mini-readme">{page.readme.slice(0, 160)}</p>
  const lines =
    cmd === 'pwd'
      ? [cwd]
      : (cmd === 'ls' || cmd === 'related') && page?.items.length
        ? page.items.slice(0, 3).map((item, i) => '0' + (i + 1) + '  ' + item.title)
        : cmd.startsWith('ai ') || cmd === 'ai'
          ? ['Miso   ──╮', 'Nova   ──┼──  local', 'Echo   ──╯']
          : cmd === 'git graph'
            ? ['●──●──╮', '   ╰──●──●──●', '      ╰──●']
            : cmd === 'whoami' || cmd === 'neofetch'
              ? [' /\\_/\\', '( o.o )  gqy20', ' > ^ <']
              : ['~' + (cwd === '/' ? '' : cwd), '❯ ' + command]
  return (
    <div className="q-mini-lines">
      {lines.map((line, i) => (
        <div key={i}>{line}</div>
      ))}
    </div>
  )
}
const categories = ['tryIt', 'agents', 'explore', 'motion', 'workstation', 'commands', 'all']

function Shortcuts() {
  const shortcuts = [
    ['↑ ↓', msg('qHistory')],
    ['← →', msg('qSwitch')],
    ['Tab', msg('qFill')],
    ['Enter', msg('qRun')],
    ['Shift + Enter', msg('qNewline')],
    ['Ctrl + C', msg('qCancel')],
    ['Ctrl + L', msg('qClear')],
    ['? / F1', msg('exploreCommands')],
  ]
  return (
    <section className="q-shortcuts" aria-label={msg('qShortcuts')}>
      <h3>{msg('qShortcuts')}</h3>
      <dl>
        {shortcuts.map(([key, label]) => (
          <div key={key}>
            <dt>{label}</dt>
            <dd>
              <kbd>{key}</kbd>
            </dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

export function CommandGuide({ ai, cwd, picks, recent, onPreview, onClose, choose, saver, toggleSaver }) {
  const [query, setQuery] = useState('')
  const [shortcuts, setShortcuts] = useState(false)
  const [index, setIndex] = useState(0)
  const [group, setGroup] = useState(ai ? 'agents' : 'tryIt')
  const search = useRef(null)
  const list = useRef(null)
  const tabs = useRef(null)
  const items = useMemo(() => {
    const needle = query.trim().toLowerCase()
    if (group === 'qRecent' && !needle) return recent
    if (!ai && group === 'tryIt' && !needle)
      return [...picks, ...groups[0][1].filter(([cmd]) => !picks.some(([pick]) => cmd === pick))]
    const matches = groups
      .flatMap(([name, entries]) => {
        if (ai && name !== 'agents' && name !== 'tryIt') return []
        if (!ai && !needle && group !== name && group !== 'all') {
          if (name === 'tryIt' && group === 'agents') return entries.filter(([cmd]) => cmd.startsWith('ai '))
          return []
        }
        return entries
          .filter(([cmd]) => !ai || cmd.startsWith('ai '))
          .map(([cmd, desc]) => [ai ? '/' + cmd.slice(3) : cmd, desc])
      })
      .filter(([cmd, desc]) => (cmd + ' ' + desc).toLowerCase().includes(needle))
    if (ai || !needle) return matches
    const projects = Object.entries(profiles)
      .filter(([name, p]) => (name + ' ' + p.title).toLowerCase().includes(needle))
      .map(([name, p]) => ['open /projects/' + name, p.title])
    return [...matches, ...projects]
  }, [group, ai, query, picks, recent])
  const tabsToShow = recent.length ? [...categories, 'qRecent'] : categories
  const command = shortcuts ? '' : items[index]?.[0] || ''
  const [preview, setPreview] = useState('')
  useLayoutEffect(() => {
    search.current.focus({ preventScroll: true })
  }, [])
  useEffect(() => {
    onPreview(command)
    const timer = setTimeout(() => setPreview(command), 200)
    return () => clearTimeout(timer)
  }, [command, onPreview])
  function move(next) {
    if (!items.length) return
    const i = (next + items.length) % items.length
    setIndex(i)
    search.current.focus({ preventScroll: true })
    list.current.children[i]?.scrollIntoView?.({ block: 'nearest' })
  }
  function switchGroup(name) {
    setGroup(name)
    setIndex(0)
    list.current.scrollTop = 0
    tabs.current?.children[tabsToShow.indexOf(name)]?.scrollIntoView?.({
      block: 'nearest',
      inline: 'nearest',
    })
    search.current.focus({ preventScroll: true })
  }
  function dismiss() {
    if (!shortcuts) return onClose()
    setShortcuts(false)
    search.current.focus({ preventScroll: true })
  }
  function key(e) {
    e.stopPropagation()
    if (e.nativeEvent.isComposing || e.keyCode === 229) return
    if (e.key === 'Escape') {
      e.preventDefault()
      dismiss()
      return
    }
    if (e.key === 'Tab' && (e.shiftKey || e.target !== search.current || !command)) {
      return cycleFocus(e, e.currentTarget)
    }
    if (shortcuts || e.altKey || e.metaKey || e.ctrlKey || e.shiftKey) return
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      if (query) return
      e.preventDefault()
      if (ai) return move(index + (e.key === 'ArrowRight' ? 1 : -1))
      const next = tabsToShow.indexOf(group) + (e.key === 'ArrowRight' ? 1 : -1)
      switchGroup(tabsToShow[(next + tabsToShow.length) % tabsToShow.length])
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      move(index + (e.key === 'ArrowDown' ? 1 : -1))
    } else if (e.key === 'PageDown' || e.key === 'PageUp') {
      e.preventDefault()
      const rows = Math.max(
        1,
        Math.floor(list.current.clientHeight / (list.current.firstChild?.offsetHeight || 40)),
      )
      move(Math.max(0, Math.min(items.length - 1, index + (e.key === 'PageDown' ? rows : -rows))))
    } else if (!query && ['Home', 'End'].includes(e.key)) {
      e.preventDefault()
      move(e.key === 'Home' ? 0 : items.length - 1)
    } else if (e.target !== search.current) {
      return
    } else if (((e.key === 'Tab' && !e.shiftKey) || e.key === 'Enter') && command) {
      e.preventDefault()
      choose(command, e.key === 'Tab', true)
    }
  }
  return (
    <div
      className="q-shade"
      onClick={(e) => {
        e.stopPropagation()
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <section
        className="q-guide"
        role="dialog"
        aria-modal="true"
        aria-label={msg('exploreCommands')}
        onKeyDown={key}
      >
        <div className="q-search">
          <LuSearch aria-hidden />
          <input
            type="search"
            role="combobox"
            aria-expanded={!shortcuts}
            aria-autocomplete="list"
            ref={search}
            placeholder={ai ? msg('searchAssistantCommands') : msg('searchCommandsOrActivities')}
            aria-label={msg('searchCommands')}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            value={query}
            aria-controls={shortcuts ? undefined : 'q-list'}
            aria-activedescendant={command ? 'q-item-' + index : undefined}
            onChange={(e) => {
              setQuery(e.target.value)
              setIndex(0)
              setShortcuts(false)
              if (list.current) list.current.scrollTop = 0
            }}
          />
          <button
            aria-label={msg('qShortcuts')}
            title={msg('qShortcuts')}
            aria-pressed={shortcuts}
            onClick={() => (shortcuts ? dismiss() : setShortcuts(true))}
          >
            <LuKeyboard aria-hidden />
          </button>
          <button
            aria-pressed={saver}
            onClick={toggleSaver}
            aria-label={msg('idleScreensaver')}
            title={msg('screensaverHint')}
          >
            <LuMonitor aria-hidden />
          </button>
          <button
            onClick={dismiss}
            aria-label={shortcuts ? msg('exploreCommands') : msg('closeCommandPanel')}
          >
            esc
          </button>
        </div>
        {shortcuts ? (
          <Shortcuts />
        ) : (
          <>
            {!ai && !query.trim() && (
              <div className="q-groups" ref={tabs} role="group" aria-label={msg('commandCategories')}>
                {tabsToShow.map((name) => (
                  <button key={name} aria-pressed={group === name} onClick={() => switchGroup(name)}>
                    {name === 'commands' ? msg('shellTab') : msg(name)}
                  </button>
                ))}
              </div>
            )}
            <div className="q-list" id="q-list" ref={list} role="listbox" aria-label={msg('commands')}>
              {items.map(([cmd, desc], i) => (
                <button
                  key={cmd}
                  role="option"
                  aria-selected={i === index}
                  id={'q-item-' + i}
                  tabIndex={-1}
                  onPointerMove={(e) => {
                    if (e.pointerType === 'mouse' && (e.movementX || e.movementY)) setIndex(i)
                  }}
                  onClick={(e) => {
                    if (e.detail && window.matchMedia('(pointer: coarse)').matches) setIndex(i)
                    else choose(cmd, false)
                  }}
                >
                  <b>{cmd}</b>
                  <span>{desc}</span>
                </button>
              ))}
              {!items.length && <p>{msg('noMatchingCommands')}</p>}
            </div>
            {command && (
              <div className="q-sample">
                <b>{command}</b>
                {preview ? <Preview command={preview} sketch cwd={cwd} /> : <div className="q-preview" />}
                <div>
                  <button onClick={() => choose(command, true)}>{msg('tabInsert')}</button>
                  <button onClick={() => choose(command, false)}>{msg('run')}</button>
                </div>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  )
}
