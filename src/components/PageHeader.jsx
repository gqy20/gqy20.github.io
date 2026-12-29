import { useTranslation } from 'react-i18next'
import { i18n } from '../i18n/index.js'
import '../i18n/common.js'
import LanguageLink from './ui/LanguageLink.jsx'
import { TerminalButton } from "./QuickTerminal.jsx"
import { useLayoutEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import { LuGithub } from 'react-icons/lu'
import HomeMark from './ui/HomeMark.jsx'
import { useSectionLinks } from '../hooks/useSectionLinks.js'
import { GITHUB_URL } from '../data/social.js'
import { SearchButton } from './ui/SiteSearch.jsx'
import { ThemeSlot } from './ThemeToggle.jsx'
import './PageHeader.css'

const links = [
  ['projects', 'projects'],
  ['blog', 'blog'],
  ['courses/git', 'courses'],
  ['about', 'about'],
]

// Routes mount their own headers. Keep only the last committed position for the next slide.
let previousSection = -1

export default function PageHeader({ open, onLogo, languageHref, onLanguageSwitch }) {
  const { t: msg } = useTranslation('common', { i18n })
  const { pathname } = useLocation()
  const section = pathname.startsWith('/topics/') ? 'blog' : pathname.startsWith('/portfolio') ? 'projects' : pathname.split('/')[1]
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
  const link = useSectionLinks()
  const home = !!open
  function handle(event, action) {
    if (!action || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    action()
  }

  return (
    <header className={'site-masthead ' + (home ? 'plan-header' : 'page-header')}>
      <div className="masthead-origin">
        <HomeMark className="plan-logo" home={home} onClick={(event) => handle(event, onLogo)} />
      </div>
      <nav className="masthead-links" aria-label={home ? msg('homeNavigation') : msg('mainNavigation')}>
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
            {...link(path)}
            aria-current={section === path.split('/')[0] ? 'page' : undefined}
            aria-haspopup={path === 'about' ? 'dialog' : undefined}
            {...(path === "about" && home ? {onClick:event => handle(event, () => open("about"))} : {})}
          >
            {msg(label)}
          </a>
        ))}
      </nav>
      <div className="masthead-tools" role="group" aria-label={msg('quickActions')}>
        <LanguageLink href={languageHref} onSwitch={onLanguageSwitch} />
        <TerminalButton />
        <SearchButton />
        <a href={GITHUB_URL} target="_blank" rel="noreferrer" aria-label="GitHub" data-tip="GitHub">
          <LuGithub aria-hidden />
        </a>
      </div>
      <ThemeSlot />
    </header>
  )
}
