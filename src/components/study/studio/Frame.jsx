import { useLayoutEffect, useRef } from 'react'
import {
  LuArrowLeft,
  LuFolderOpen,
  LuTerminal,
  LuMaximize2,
  LuMinimize2,
  LuMoon,
  LuCircleDot,
  LuPanelTop,
} from 'react-icons/lu'
import Wallpaper from './Wallpaper.jsx'
import './Studio.css'
import './Desktop.css'

const apps = [
  ['terminal', '终端', LuTerminal],
  ['pool', '台球厅', LuCircleDot],
  ['wolf', '狼人杀', LuMoon],
  ['projects', '精选项目', LuFolderOpen],
]

export default function Frame({
  view = 'loading',
  quick,
  expanded,
  toggleQuick,
  terminal,
  terminalButton,
  overlay,
  setOverlay,
  leave,
  switchView,
  poolActive,
  wolfActive,
  shell,
  cat,
  children,
  back,
  projects,
}) {
  const desktop = view === 'desktop'
  const full = view === 'terminal' || overlay === 'max'
  const folder = view === 'projects'
  const root = useRef(null)
  const previous = useRef(view)
  const wasOverlay = useRef(overlay)
  useLayoutEffect(() => {
    const node = root.current
    if (overlay || quick) {
      const editor = node.querySelector('textarea:not([readonly])') || node.querySelector('.st-terminal')
      editor?.focus({ preventScroll: true })
    } else if (wasOverlay.current && previous.current === view) {
      terminalButton?.current?.focus({ preventScroll: true })
    }
    wasOverlay.current = overlay
  }, [overlay, view, terminalButton, quick, expanded])
  useLayoutEffect(() => {
    const node = root.current
    if (!node) return
    if (previous.current !== view && !terminal) {
      const focus = desktop
        ? node.querySelector('[data-app="' + previous.current + '"]')
        : node.querySelector('h2')
      focus?.focus({ preventScroll: true })
      for (const el of node.querySelectorAll('.st-body,.st-game,.st-aside')) el.scrollTop = 0
    }
    previous.current = view
  }, [view, terminal])
  useLayoutEffect(() => {
    if (!switchView) return
    function onKey(e) {
      const dialog = root.current?.closest('dialog')
      if (e.defaultPrevented || e.isComposing || e.keyCode === 229 || (dialog && !dialog.open) || folder)
        return
      if (e.key === 'Escape') {
        e.preventDefault()
        leave()
      } else if (
        e.key === '\x60' &&
        !e.ctrlKey &&
        !e.altKey &&
        !e.metaKey &&
        !e.shiftKey &&
        (!e.target.closest?.('input,textarea,[contenteditable]') || ((quick || overlay) && !e.target.value))
      ) {
        if (view === 'terminal' && !quick) return
        e.preventDefault()
        if (quick || overlay) leave()
        else setOverlay('drop')
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [overlay, view, leave, setOverlay, switchView, folder, quick])
  const returnLabel = desktop || !switchView ? '返回书房' : '返回工作站'
  const close = leave || back
  return (
    <div
      ref={root}
      className={'studio ws-' + view + (full ? ' is-terminal' : '') + (overlay === 'drop' ? ' is-drop' : '')}
    >
      {desktop && <Wallpaper />}
      {!folder && (
        <header className="st-head">
          {!full && (
            <button aria-label={returnLabel} onClick={close}>
              <LuArrowLeft />
              {desktop ? '书房' : '桌面'}
            </button>
          )}
          <h2 id="sheet-title" tabIndex={-1}>
            {full ? '终端' : desktop ? '工作站' : apps.find(([id]) => id === view)?.[1] || '工作站'}
          </h2>
          {!full && <span className="st-local">本地模拟</span>}
          {!switchView && <button onClick={projects}>精选项目</button>}
          {!full && switchView && (
            <button
              ref={terminalButton}
              aria-label="下拉终端"
              data-tip="下拉终端" data-key="`" aria-keyshortcuts="`"
              className="st-quick"
              onClick={() => setOverlay('drop')}
            >
              <LuPanelTop />
            </button>
          )}
        </header>
      )}
      {terminal && (
        <section className="st-shell" aria-label="终端窗口">
          <div className="st-shell-tools">
            {quick && (
              <button data-tip={expanded ? "缩小终端" : "展开终端"} aria-label={expanded ? '缩小终端' : '展开终端'} onClick={toggleQuick}>
                {expanded ? <LuMinimize2 /> : <LuMaximize2 />}
              </button>
            )}
            {overlay && (
              <button
                aria-label={full ? '缩小终端' : '展开终端'}
                data-tip={full ? "缩小终端" : "展开终端"}
                onClick={() => setOverlay(full ? 'drop' : 'max')}
              >
                {full ? <LuMinimize2 /> : <LuMaximize2 />}
              </button>
            )}
            <button
              aria-label="收起"
              data-tip="收起终端" data-key="Esc" aria-keyshortcuts="Escape"
              data-drop-close={overlay || undefined}
              onClick={close}
            >
              esc
            </button>
          </div>
          {shell}
        </section>
      )}
      {children}
      {!folder && !full && switchView && (
        <>
          <div className="st-companion">{cat}</div>
          <nav className="st-dock" aria-label="工作站应用">
            {apps.map(([id, title, Icon]) => (
              <button
                key={id}
                data-app={id}
                aria-pressed={view === id}
                onClick={() => {
                  if (id === 'terminal' && !desktop) setOverlay('max')
                  else switchView(id)
                }}
              >
                <Icon aria-hidden />
                <span>{title}</span>
                {((id === 'pool' && poolActive) || (id === 'wolf' && wolfActive)) && <i aria-hidden />}
              </button>
            ))}
          </nav>
        </>
      )}
    </div>
  )
}
