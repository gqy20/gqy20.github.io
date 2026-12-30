import { msg } from '../i18n/common.js'
import { isHomeDocument } from '../i18n/routes.js'
import {
  createContext,
  lazy,
  Suspense,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { LuTerminal } from 'react-icons/lu'
import { RecoveryBoundary } from './Recovery.jsx'
import { remember } from './study/ambience.js'
import './QuickTerminal.css'

const Studio = lazy(() => import('./study/studio/Studio.jsx'))
const Quick = createContext(null)
const pages = {
  study: '/study',
  projects: '/projects',
  blog: '/blog',
  about: '/about',
  courses: '/courses/git',
  journey: '/journey',
}

export function useQuickTerminal() {
  return useContext(Quick)
}

export function TerminalButton() {
  const terminal = useQuickTerminal()
  return (
    <button
      type="button"
      className="plan-terminal"
      aria-label={msg('quickTerminal')}
      data-tip={msg('terminal')}
      data-key="`"
      aria-keyshortcuts="`"
      aria-haspopup="dialog"
      onBlur={(event) => { delete event.currentTarget.dataset.restored }}
      onClick={(event) => terminal?.open(event.currentTarget)}
    >
      <LuTerminal aria-hidden />
    </button>
  )
}

// A session lives in this React tree. Never serialize typed commands into a URL or browser storage.
export function TerminalProvider({ children }) {
  const session = useRef(null)
  const origin = useRef(null)
  const [active, setActive] = useState(false)
  const open = useCallback((trigger) => {
    if (document.querySelector('.home-console[open],.paper-studio[open],.site-search[open]')) return
    origin.current = trigger
    setActive(true)
  }, [])
  useEffect(() => {
    function shortcut(event) {
      if (
        event.key !== '`' ||
        event.defaultPrevented ||
        event.repeat ||
        event.isComposing ||
        event.keyCode === 229 ||
        event.ctrlKey ||
        event.altKey ||
        event.metaKey ||
        event.shiftKey ||
        event.target.closest?.('input,textarea,select,[contenteditable],.studio,.home-console')
      )
        return
      if (
        document.querySelector(
          'dialog[open]:not(.study-sheet,.laboratory),.fold-trigger[aria-expanded=true]',
        )
      )
        return
      event.preventDefault()
      open(document.activeElement)
    }
    window.addEventListener('keydown', shortcut)
    return () => window.removeEventListener('keydown', shortcut)
  }, [open])
  return (
    <Quick.Provider value={{ active, open, session, origin, close: () => setActive(false) }}>
      {children}
    </Quick.Provider>
  )
}

export function TerminalLayer() {
  const terminal = useQuickTerminal()
  const location = useLocation()
  const resume = useRef(null)
  const lastRoute = useRef(location)
  // A canonical project page loads a different document. Keep only the public
  // planet and camera on the departing history entry, never command text.
  useLayoutEffect(() => {
    function restoreOrbit() {
      const snapshot = window.history.state?.orbitReturn
      if (!snapshot) return
      const state = { ...window.history.state }
      delete state.orbitReturn
      window.history.replaceState(state, '')
      const shell = terminal.session.current?.shell || {lines:[],history:[],cwd:'/'}
      terminal.session.current = { shell:{ ...shell, returnView:{exhibit:'orbit',snapshot} } }
      terminal.open(document.activeElement)
    }
    restoreOrbit()
    window.addEventListener('pageshow', restoreOrbit)
    return () => window.removeEventListener('pageshow', restoreOrbit)
  }, [terminal.open, terminal.session])
  // Native dialog restoration happens during removal. Finish only after React
  // has committed the underlying page, never on a different history entry.
  useLayoutEffect(() => {
    if (terminal.active) return
    const trigger = terminal.origin.current
    terminal.origin.current = null
    if (lastRoute.current.key !== location.key || !trigger?.isConnected || trigger.closest('[inert]')) return
    if (trigger.matches('.plan-terminal')) trigger.dataset.restored = 'true'
    trigger.focus({ preventScroll: true })
  }, [terminal.active, terminal.origin, location.key])
  useLayoutEffect(() => {
    const previous = lastRoute.current
    if (previous.key === location.key) return
    lastRoute.current = location
    if (resume.current === location.key) {
      resume.current = null
      terminal.open(document.activeElement)
    } else if (terminal.active && previous.pathname !== location.pathname) terminal.close()
  }, [location, terminal])
  return terminal.active ? <ConsoleDialog terminal={terminal} resume={resume} location={location} /> : null
}

function ConsoleDialog({ terminal, resume, location }) {
  const modal = useRef(null)
  const navigate = useNavigate()
  const { pathname, search, key, state } = location
  const [view, setView] = useState('terminal')
  const close = () => (view === 'terminal' ? terminal.close() : setView('terminal'))
  useLayoutEffect(() => {
    const node = modal.current
    const trigger = terminal.origin.current
    node.showModal()
    node.querySelector('.st-terminal textarea:not([readonly])')?.focus({ preventScroll: true })
    return () => {
      // Suppress the hint even if close() synchronously sends focusin.
      if (trigger?.matches?.('.plan-terminal')) trigger.dataset.restored = 'true'
      node.close()
    }
  }, [terminal.origin])

  function route(command) {
    const path = command?.project
      ? '/projects/' + encodeURIComponent(command.project)
      : command?.path || pages[command]
    if (!path) return
    const snapshot = terminal.session.current?.shell?.returnView?.snapshot
    if (snapshot && path.toLowerCase() === pathname.replace(/\/$/,'').toLowerCase()) return
    if (snapshot && !isHomeDocument())
      window.history.replaceState({...window.history.state,orbitReturn:snapshot},'')
    terminal.close()
    if (path === pathname + search || path === pathname.replace(/\/$/, '') + search) return
    // A canonical URL loads another document and loses router state.
    if (!isHomeDocument() && path.startsWith('/blog/')) {
      remember('terminalArticle', { path, time: Date.now() })
    }
    resume.current = key
    navigate(path, { state: { sourcePanel: 'terminal', sourcePath: pathname + search } })
  }

  const fallback = (
    <div className="quick-opening">
      <span>›_</span>
      <button onClick={terminal.close}>esc</button>
    </div>
  )
  return (
    <dialog
      ref={modal}
      className="study-sheet paper-studio home-console"
      aria-label={msg('quickTerminal')}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
    >
      <div className="sheet-paper">
        <RecoveryBoundary
          local={
            <div className="quick-opening">
              {msg('couldntLoadTheTerminal')}<button onClick={terminal.close}>{msg('close')}</button>
            </div>
          }
        >
          <Suspense fallback={fallback}>
            <Studio
              quick
              app={view}
              back={close}
              navigateApp={setView}
              projects={() => route('projects')}
              onRoute={route}
              terminalSession={terminal.session}
              page={{
                pathname,
                search,
                desk: state?.desk,
                lesson: document.querySelector('.git-course-page')?.dataset.lesson,
              }}
            />
          </Suspense>
        </RecoveryBoundary>
      </div>
    </dialog>
  )
}
