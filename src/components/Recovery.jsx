import { LuRotateCw, LuWifiOff, LuCircleAlert, LuGithub, LuLibrary } from 'react-icons/lu'
import { PiGraphLight } from 'react-icons/pi'
import { usePointerLight } from '../hooks/usePointerLight'
import { Component, useEffect, useState } from 'react'
import { GITHUB_URL } from '../data/social.js'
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

export function Pending({ label, slow = '加载较慢，仍在尝试…', skeleton = false, quiet = skeleton }) {
  const [waiting, setWaiting] = useState(false)
  const offline = useOffline()
  useEffect(() => {
    const timer = setTimeout(() => setWaiting(true), 2200)
    return () => clearTimeout(timer)
  }, [])
  return <div className="pending-state" role="status">
    <span className={quiet && !offline && !waiting ? "sr-only" : undefined}>{offline ? '已离线，请检查网络。' : waiting ? slow : label}</span>
    {skeleton && <div className="paper-lines" aria-hidden="true"><i /><i /><i /></div>}
  </div>
}

export function InlineNotice({ title, action, onRetry, children }) {
  const offline = useOffline()
  const Icon = offline ? LuWifiOff : LuCircleAlert
  return (
    <div className="inline-notice">
      <div className="notice-label" role="alert"><Icon aria-hidden />{offline ? '已离线，请检查网络' : title}</div>
      <div className="state-actions">
        {onRetry && <button onClick={onRetry}><LuRotateCw aria-hidden />{action}</button>}
        {children}
      </div>
    </div>
  )
}

function PageNotice({ code, title, detail, actions }) {
  const [missing, setMissing] = useState(false)
  const paper = usePointerLight(true)
  return <section ref={paper} className="page-notice">
    <div className="paper-light" aria-hidden data-light />
    <header><a href="#/"><PiGraphLight aria-hidden />gqy20</a><small>{code}</small></header>
    <div className="notice-content">
      <div className="notice-copy">
        <h1>{title}</h1>
        {detail && <p>{detail}</p>}
        <nav aria-label="可用操作">{actions}</nav>
      </div>
      {!missing && <img src="/study/unplugged.webp" width="880" height="587" alt=""
        onError={() => setMissing(true)} />}
    </div>
  </section>
}

export function MissingPage({ article = false }) {
  return <PageNotice code="404" title={article ? '没找到这篇笔记' : '没找到这个页面'}
    actions={<>
      <ReturnLink to={article ? '/blog' : '/'} label={article ? '全部文章' : '返回首页'} />
      <a href="#/study"><LuLibrary aria-hidden />进入书房</a>
    </>} />
}

function PageFailed() {
  const offline = useOffline()
  return <PageNotice code={offline ? 'OFFLINE' : 'LOAD ERROR'}
    title={offline ? '网络已断开' : '页面暂时打不开'}
    detail={offline ? '连接恢复后再试。' : '检查网络，或刷新获取最新页面。'}
    actions={<>
      <button onClick={() => window.location.reload()}><LuRotateCw aria-hidden />刷新此页</button>
      <ReturnLink />
      <a href={GITHUB_URL} aria-label="GitHub" data-tip="GitHub"><LuGithub aria-hidden /></a>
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
