import { msg } from '../i18n/common.js'
import { localPath } from '../i18n/routes.js'
import { LuRotateCw, LuWifiOff, LuCircleAlert } from 'react-icons/lu'
import Signature from './ui/Signature.js'
import { usePointerLight } from '../hooks/usePointerLight'
import { Component, useEffect, useState } from 'react'
import ReturnLink from './study/ReturnLink.jsx'
import './Recovery.css'

export function useOffline() {
  const [offline, setOffline] = useState(() => !navigator.onLine)
  useEffect(() => {
    const update = () => setOffline(!navigator.onLine)
    window.addEventListener('online', update)
    window.addEventListener('offline', update)
    return () => {
      window.removeEventListener('online', update)
      window.removeEventListener('offline', update)
    }
  }, [])
  return offline
}

export function Pending({ label, slow = msg('stillLoading'), skeleton = false, quiet = skeleton }) {
  const [waiting, setWaiting] = useState(false)
  const offline = useOffline()
  useEffect(() => {
    const timer = setTimeout(() => setWaiting(true), 2200)
    return () => clearTimeout(timer)
  }, [])
  return <div className="pending-state" role="status">
    <span className={quiet && !offline && !waiting ? "sr-only" : undefined}>{offline ? msg('youreOfflineCheckYourConnection') : waiting ? slow : label}</span>
    {skeleton && <div className="paper-lines" aria-hidden="true"><i /><i /><i /></div>}
  </div>
}

export function InlineNotice({ title, action, onRetry, children }) {
  const offline = useOffline()
  const Icon = offline ? LuWifiOff : LuCircleAlert
  return (
    <div className="inline-notice">
      <div className="notice-label" role="alert"><Icon aria-hidden />{offline ? msg('youreOffline') : title}</div>
      <div className="state-actions">
        {onRetry && <button onClick={onRetry}><LuRotateCw aria-hidden />{action}</button>}
        {children}
      </div>
    </div>
  )
}

function PageNotice({ code, title, actions }) {
  const [missing, setMissing] = useState(false)
  const paper = usePointerLight(true)
  return <section ref={paper} className="page-notice">
    <div className="paper-light" aria-hidden data-light />
    <header><a className="home-mark" href={localPath('/')} aria-label="gqy20"><Signature /></a><small>{code}</small></header>
    <div className="notice-content">
      <div className="notice-copy">
        <h1>{title}</h1>
        <nav aria-label={msg('availableActions')}>{actions}</nav>
      </div>
      {!missing && <img src="/study/unplugged.webp" width="880" height="587" alt=""
        onError={() => setMissing(true)} />}
    </div>
  </section>
}

export function MissingPage({ article = false }) {
  return <PageNotice code="404" title={article ? msg('articleUnavailable') : msg('pageUnavailable')}
    actions={<>
      <ReturnLink to={article ? '/blog' : '/'} label={article ? msg('allPosts') : msg('backHome')} />
    </>} />
}

function PageFailed() {
  const offline = useOffline()
  return <PageNotice code={offline ? 'OFFLINE' : 'LOAD ERROR'}
    title={offline ? msg('connectionLost') : msg('pageLoadError')}
    actions={<>
      <button onClick={() => window.location.reload()}><LuRotateCw aria-hidden />{msg('reloadThisPage')}</button>
      <ReturnLink />
    </>} />
}
export class RecoveryBoundary extends Component {
  state = { failed: false, path: this.props.path }
  static getDerivedStateFromProps(props, state) {
    return props.path !== state.path ? { failed: false, path: props.path } : null
  }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    if (!this.state.failed) return this.props.children
    if (this.props.local) return this.props.local
    return <PageFailed />
  }
}
