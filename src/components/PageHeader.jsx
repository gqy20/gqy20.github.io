import { useLayoutEffect, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { LuGithub, LuTerminal } from 'react-icons/lu'
import { PiGraphLight } from 'react-icons/pi'
import { GITHUB_URL } from '../data/social.js'
import ReturnLink from './study/ReturnLink.jsx'
import { SearchButton } from './ui/SiteSearch.jsx'
import { ThemeSlot } from './ThemeToggle.jsx'
import './PageHeader.css'

const links = [
  ['projects', '项目'],
  ['blog', '博客'],
  ['courses/git', '课程'],
  ['about', '关于'],
]

// Routes mount their own headers. Keep only the last committed position for the next slide.
let previousSection = -1

export default function PageHeader({ open, onLogo, returnControl }) {
  const { pathname, state } = useLocation()
  const section = pathname.split('/')[1]
  const active = links.findIndex(([path]) => section === path.split('/')[0])
  const cursor = useRef(null)
  useLayoutEffect(() => {
    const from = previousSection
    previousSection = active
    if (
      from < 0 ||
      active < 0 ||
      from === active ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    )
      return
    cursor.current?.animate?.(
      [from, active].map((index) => ({ transform: 'translateX(' + index * 100 + '%)' })),
      { duration: 280, easing: 'cubic-bezier(.22,.76,.26,1)' },
    )
  }, [active])
  const navigate = useNavigate()
  const standalone = window.location.pathname !== '/'
  const home = !!open
  function handle(event, action) {
    if (!action || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    action()
  }

  return (
    <header className={'site-masthead ' + (home ? 'plan-header' : 'page-header')}>
      <div className="masthead-origin">
        <a
          className="plan-logo"
          href={standalone ? '/' : '#/'}
          aria-label={home ? 'gqy20' : '返回首页'}
          onClick={(e) => handle(e, onLogo)}
        >
          <PiGraphLight aria-hidden />
          gqy20
        </a>
        {returnControl || (!home && state?.sourcePanel && <ReturnLink className="page-header__home" />)}
      </div>
      <nav className="masthead-links" aria-label={home ? '首页导航' : '主导航'}>
        <span
          className="masthead-cursor"
          ref={cursor}
          aria-hidden
          hidden={active < 0}
          style={{ transform: 'translateX(' + active * 100 + '%)' }}
        />
        {links.map(([path, label]) => (
          <a
            key={path}
            href={'/' + path + '/'}
            aria-current={section === path.split('/')[0] ? 'page' : undefined}
            aria-haspopup={path === 'about' ? 'dialog' : undefined}
            onClick={(e) =>
              handle(
                e,
                path === 'about' && home
                  ? () => open('about')
                  : standalone
                    ? null
                    : () => navigate('/' + path),
              )
            }
          >
            {label}
          </a>
        ))}
      </nav>
      <div className="masthead-tools" role="group" aria-label="快捷操作">
        {home && (
          <button
            className="plan-terminal"
            type="button"
            aria-label="快捷终端"
            data-tip="终端"
            data-key="`"
            aria-keyshortcuts="`"
            aria-haspopup="dialog"
            onClick={() => open('quick-terminal')}
          >
            <LuTerminal aria-hidden />
          </button>
        )}
        <SearchButton />
        <a href={GITHUB_URL} target="_blank" rel="noreferrer" aria-label="GitHub" data-tip="GitHub">
          <LuGithub aria-hidden />
        </a>
      </div>
      <ThemeSlot />
    </header>
  )
}
