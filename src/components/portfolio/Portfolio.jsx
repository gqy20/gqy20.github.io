import { useLayoutEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { SiGithub } from 'react-icons/si'
import { casePages, indexPage, townPage, fakePage } from '../../data/portfolio.js'
import { GITHUB_URL } from '../../data/social.js'
import HomeMark from '../ui/HomeMark.jsx'
import { usePageSound } from '../Soundscape.jsx'
import { TerminalButton } from '../QuickTerminal.jsx'
import { SearchButton } from '../ui/SiteSearch.jsx'
import { ThemeSlot } from '../ThemeToggle.jsx'
import GameReel from './GameReel.jsx'
import TownStudy from './TownStudy.jsx'
import './Portfolio.css'

function WorkNav({ entry }) {
  const overview = entry === indexPage
  const [active, setActive] = useState(overview ? townPage : entry)
  useLayoutEffect(() => {
    if (!overview) return
    const trial = document.getElementById('fakeos')
    function update() {
      setActive(trial.getBoundingClientRect().top < window.innerHeight * 0.4 ? fakePage : townPage)
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    return () => window.removeEventListener('scroll', update)
  }, [overview])
  return (
    <header className="folio-nav folio-shell">
      <HomeMark />
      <nav aria-label="作品集导航">
        {casePages.map((page) => {
          const hash = page === townPage ? '#compare' : '#fakeos'
          return overview || page === entry ? (
            <Link key={page.path} to={hash} aria-current={page === active ? 'location' : undefined}>
              {page.title}
            </Link>
          ) : (
            <a href={page.path} key={page.path}>
              {page.title}
            </a>
          )
        })}
      </nav>
      <a className="folio-author" href={GITHUB_URL} aria-label="葛庆宇的 GitHub">
        <SiGithub aria-hidden />
        <span>葛庆宇</span>
      </a>
    </header>
  )
}

function Trial({ overview }) {
  const Title = overview ? 'h2' : 'h1'
  return (
    <section className="folio-trial" id="fakeos" tabIndex={-1}>
      <div className="folio-shell">
        <header className="trial-heading">
          <div>
            <div className="work-label">
              <span>闭源</span>
              {fakePage.role}
            </div>
            <Title>fakeOS</Title>
          </div>
          <p>{fakePage.description}</p>
        </header>
        <GameReel entry={fakePage} overview={overview} />
        {overview && (
          <a className="work-link" href={fakePage.path}>
            单独打开 fakeOS
          </a>
        )}
      </div>
    </section>
  )
}

export default function Portfolio({ entry }) {
  const { hash, pathname } = useLocation()
  const overview = entry === indexPage
  usePageSound('silent')
  useLayoutEffect(() => {
    const section = document.getElementById(hash.slice(1))
    if (section) {
      section.scrollIntoView({ block: 'start' })
      section.focus({ preventScroll: true })
    } else window.scrollTo(0, 0)
  }, [hash, pathname])
  return (
    <section
      className={'folio-page ' + (entry === fakePage ? 'trial-only' : 'town-first')}
      onPlayCapture={(event) => {
        for (const video of event.currentTarget.querySelectorAll('video')) {
          if (video !== event.target && !video.paused) video.pause()
        }
      }}
    >
      <WorkNav key={entry.path} entry={entry} />
      {overview && <h1 className="folio-hidden">{indexPage.title}</h1>}
      {entry !== fakePage && <TownStudy overview={overview} />}
      {entry !== townPage && <Trial overview={overview} />}
      <footer className="folio-footer">
        <div className="folio-shell">
          <nav aria-label="更多作品">
            {!overview && <a href={indexPage.path}>技术作品集</a>}
            {entry === townPage && <a href="/#/study?project=trumanworld&lab=1">进入微型小镇</a>}
            {!overview && (
              <a href={entry === townPage ? fakePage.path : townPage.path}>
                继续看 {entry === townPage ? 'fakeOS' : 'Truman World'}
              </a>
            )}
            <a href="/projects/">全部项目</a>
            <a href="/journey/">开发历程</a>
            <button onClick={() => window.scrollTo(0, 0)}>回到顶部</button>
          </nav>
          <div className="masthead-tools">
            <TerminalButton />
            <SearchButton />
            <ThemeSlot />
          </div>
        </div>
      </footer>
    </section>
  )
}
