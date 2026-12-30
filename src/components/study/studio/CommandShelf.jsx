import { useState } from 'react'
import {
  LuArrowUpRight,
  LuCornerDownLeft,
  LuOrbit,
  LuNetwork,
  LuCoffee,
  LuTerminal,
  LuFolder,
  LuFileText,
} from 'react-icons/lu'
import { msg } from '../../../i18n/terminal.js'
import { Preview } from './CommandGuide.jsx'

const icons = { 'projects --orbit': LuOrbit, 'ai society': LuNetwork, coffee: LuCoffee, related: LuNetwork }
export function CommandShelf({ cwd, rows, submit, active, typed }) {
  const [hover, setHover] = useState(null)
  const preview =
    rows[hover ?? active]?.[0] || (typed && rows[0]?.[0] === 'projects' ? 'projects --orbit' : rows[0]?.[0])
  return (
    <div className="q-shelf" data-typed={typed || undefined} onMouseLeave={() => setHover(null)}>
      <div className="q-picks">
        {rows.map(([cmd, label], i) => {
          const Icon = icons[cmd] || LuTerminal
          return (
            <button
              className="q-pick"
              key={cmd}
              type="button"
              data-active={i === active}
              onMouseMove={() => setHover(i)}
              onFocus={() => setHover(i)}
              onBlur={() => setHover(null)}
              onClick={() => submit(cmd)}
            >
              <Icon aria-hidden />
              <b>{cmd}</b>
              <span>{label}</span>
              <LuCornerDownLeft aria-hidden />
            </button>
          )
        })}
      </div>
      {preview && <Preview command={preview} sketch cwd={cwd} />}
    </div>
  )
}

export function Directory({ listing, open, run, current, onExit }) {
  const [selected, select] = useState(-1)
  return (
    <div className="q-directory">
      {listing.extras.length > 0 && (
        <div className="q-files">
          {listing.extras.map((file) => {
            const folder = file.endsWith('/')
            const Icon = folder ? LuFolder : LuFileText
            return (
              <button key={file} onClick={() => run((folder ? 'cd ' : 'cat ') + listing.base + file)}>
                <Icon aria-hidden />
                {file}
              </button>
            )
          })}
        </div>
      )}
      <div
        role="group"
        aria-label={msg('qSuggestions')}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            event.preventDefault()
            onExit()
            return
          }
          if (!['ArrowDown', 'ArrowUp'].includes(event.key)) return
          event.preventDefault()
          event.stopPropagation()
          const group = event.currentTarget
          const at = Array.prototype.indexOf.call(group.children, document.activeElement)
          group.children[
            (at + (event.key === 'ArrowDown' ? 1 : -1) + group.children.length) % group.children.length
          ].focus()
        }}
      >
        {listing.items.map((item, i) => (
          <button
            key={item.path}
            data-current={current || undefined}
            tabIndex={i === Math.max(0, selected) ? 0 : -1}
            onFocus={() => select(i)}
            onClick={() => open(item.path)}
          >
            <small>{String(i + 1).padStart(2, '0')}</small>
            <span>{item.title}</span>
            <code>{item.dir}</code>
            <LuArrowUpRight aria-hidden />
          </button>
        ))}
      </div>
    </div>
  )
}

// Only supplement a visible software keyboard. Physical keys go through the same handler.
export function TouchKeys({ dispatch, canRun, canGoBack }) {
  return (
    <div className="q-touch-keys" onPointerDown={(event) => event.preventDefault()}>
      <button onClick={() => dispatch('ArrowUp')} aria-label={msg('qPrev')} disabled={!canGoBack}>
        ↑
      </button>
      <button onClick={() => dispatch('ArrowDown')} aria-label={msg('qNext')}>
        ↓
      </button>
      <button onClick={() => dispatch('Tab')} aria-label={msg('qFill')}>
        Tab
      </button>
      <button onClick={() => dispatch('Enter')} aria-label={msg('qEnter')} disabled={!canRun}>
        ↵
      </button>
    </div>
  )
}
