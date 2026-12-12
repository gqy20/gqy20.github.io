import { LuCircleAlert, LuRotateCw, LuLoaderCircle } from 'react-icons/lu'
import { createContext, useContext, useLayoutEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { prepareText } from '../../utils/reading.js'
import { remember } from './ambience.js'
import { turnPage } from './turnPage.js'

const loaders = {
  '/courses/git': () => import('../GitCourse'),
  '/projects': () => import('../Projects'),
  '/blog': () => import('../Blog'),
  '/journey': () => import('../Journey'),
  '/archive': () => import('../Hero'),
}

const Visit = createContext(null)

// A paper has one pending destination. Closing it, changing the recommendation,
// or choosing a different link invalidates the previous request.
export function PaperLinks({ children, active }) {
  const { key, state, pathname, search } = useLocation()
  const navigate = useNavigate()
  const sequence = useRef(0)
  const [pending, setPending] = useState(null)
  const [message, setMessage] = useState(null)
  function cancel() {
    sequence.current++
    setPending(null)
    setMessage(null)
  }
  useLayoutEffect(() => {
    cancel()
    return () => { sequence.current++ }
  }, [key, active])
  useLayoutEffect(() => {
    if (!message || pending) return
    const clear = () => setMessage(null)
    const timer = setTimeout(clear, 8000)
    return () => clearTimeout(timer)
  }, [message, pending])

  async function visit(path, post, top) {
    if (!active || pending === path) return
    const token = ++sequence.current
    const current = () => token === sequence.current
    setPending(path)
    setMessage(null)
    const feedback = setTimeout(() => {
      if (current()) setMessage({ text: post ? '打开笔记…' : '正在打开页面…' })
    }, 160)
    const slow = setTimeout(() => {
      if (current()) setMessage({ text: '加载较慢…' })
    }, 2200)
    try {
      const page = post ? import('../BlogPost') : loaders[path.split('?')[0]]()
      const body = post ? prepareText(post.id).catch(() => null) : null
      const [, text] = await Promise.all([page, body])
      if (!current()) return
      if (post && !text) {
        setMessage({ text: '正文未能加载', retry: () => visit(path, post, top) })
        return
      }
      remember(key, { path, top })
      const sourcePanel = pathname === '/about' ? 'about' : state?.desk?.panel || 'projects'
      turnPage('out', () => {
        if (current()) navigate(path, { state: { sourcePanel, sourcePath: pathname + search } })
      })
    } catch {
      if (current()) setMessage({ text: '页面未能加载', refresh: true })
    } finally {
      clearTimeout(feedback)
      clearTimeout(slow)
      if (current()) setPending(null)
    }
  }

  return <Visit.Provider value={{ pending, visit }}>
    {children}
    {message && <div className="paper-feedback">
      {pending ? <LuLoaderCircle className="paper-spinner" aria-hidden /> : <LuCircleAlert aria-hidden />}
      <span role={pending ? 'status' : 'alert'}>{message.text}</span>
      {message.retry && <button onClick={message.retry}><LuRotateCw aria-hidden />重试正文</button>}
      {message.refresh && <button onClick={() => location.reload()}>刷新此页</button>}
      {pending && <button onClick={cancel}>取消</button>}
    </div>}
  </Visit.Provider>
}

export default function StudyLink({ to, post, children, ...props }) {
  const { pending, visit } = useContext(Visit)
  const path = post ? '/blog/' + post.slug : to
  function click(event) {
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return
    event.preventDefault()
    visit(path, post, event.currentTarget.closest('.sheet-scroll')?.scrollTop || 0)
  }
  return <a {...props} href={'#' + path} onClick={click} aria-busy={pending === path}>{children}</a>
}
