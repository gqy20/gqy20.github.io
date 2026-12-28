import { useLayoutEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { casePages, indexPage, townPage, fakePage } from '../../data/portfolio.js'
import { demos, paths, startTime } from '../../data/gameEvidence.js'
import PageHeader from '../PageHeader.jsx'
import { usePageSound } from '../Soundscape.jsx'
import GameReel from './GameReel.jsx'
import TownStudy from './TownStudy.jsx'
import './Portfolio.css'

// A town movie's t parameter and the trial's t parameter refer to different clips.
function initialVisit(entry, search) {
  const params = new URLSearchParams(search)
  const power = params.get('power')
  const trial = entry === townPage ? '?t=' + params.get('trial') : search
  return {
    power: paths.some((p) => p.id === power) ? power : 'long',
    time: startTime(trial, demos.fakeos.duration),
  }
}
function destination(entry, visit, hash = '') {
  const params = new URLSearchParams()
  if (visit.power !== 'long') params.set('power', visit.power)
  if (visit.time) params.set(entry === townPage ? 'trial' : 't', visit.time)
  return entry.path + (params.size ? '?' + params : '') + hash
}
function WorkNav({ entry, visit }) {
  const overview = entry === indexPage
  const { search } = useLocation()
  const [active, setActive] = useState(overview ? townPage : entry)
  useLayoutEffect(() => {
    if (!overview) return
    const trial = document.getElementById('fakeos')
    function update() {
      setActive(trial.getBoundingClientRect().top < window.innerHeight * 0.42 ? fakePage : townPage)
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    return () => window.removeEventListener('scroll', update)
  }, [overview])
  return (
    <div className="folio-nav folio-shell">
      {overview ? (
        <h1>{indexPage.title}</h1>
      ) : (
        <a className="work-link" href={destination(indexPage, visit, entry === fakePage ? '#fakeos' : '#stages')}>
          技术作品集
        </a>
      )}
      <nav aria-label="作品集导航">
        {casePages.map((page) => {
          const hash = page === townPage ? '#compare' : '#fakeos'
          return overview || page === entry ? (
            <Link key={page.path} to={{ search, hash }} aria-current={page === active ? 'location' : undefined}>
              {page.title}
            </Link>
          ) : (
            <a href={destination(page, visit)} key={page.path}>
              {page.title}
            </a>
          )
        })}
      </nav>
      <a className="catalog-return" href="/projects/">
        项目目录
      </a>
    </div>
  )
}

function Trial({ overview, visit, onTime, initial }) {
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
            <Title>{fakePage.title}</Title>
          </div>
          <p>{fakePage.description}</p>
        </header>
        <GameReel entry={fakePage} overview={overview} initialTime={initial} onTime={onTime} />
        {overview && (
          <div className="folio-links">
            <a href={destination(fakePage, visit)}>单独打开 fakeOS</a>
            <a href={destination(fakePage, visit, '#performance')}>多窗口性能实测</a>
            <a href={destination(fakePage, visit, '#permissions')}>规则引擎与盲玩权限</a>
          </div>
        )}
      </div>
    </section>
  )
}

export default function Portfolio({ entry }) {
  const { hash, pathname, search, key } = useLocation()
  const overview = entry === indexPage
  const [initial] = useState(() => window.history.state?.portfolioVisit ?? initialVisit(entry, search))
  const restore = useRef(window.history.state?.portfolioScroll)
  const [visit, setVisit] = useState(initial)
  usePageSound('silent')
  useLayoutEffect(() => {
    // Keep back/forward specific to this history entry. New visits start from the URL.
    history.replaceState({ ...history.state, portfolioVisit: visit }, '')
  }, [visit, key])
  useLayoutEffect(() => {
    if (Number.isFinite(restore.current)) {
      window.scrollTo(0, restore.current)
      restore.current = null
      return
    }
    const section = document.getElementById(hash.slice(1))
    if (section) {
      section.scrollIntoView({ block: 'start' })
      section.focus({ preventScroll: true })
    } else window.scrollTo(0, 0)
  }, [hash, pathname, key])
  const other = entry === townPage ? fakePage : townPage
  return (
    <>
      <PageHeader />
      <section
        className="folio-page"
        onClickCapture={(event) => {
          const link = event.target.closest('a[href]')
          if (
            link &&
            link.origin === location.origin &&
            link.pathname !== location.pathname &&
            !link.hasAttribute('download')
          ) {
            history.replaceState({ ...history.state, portfolioScroll: scrollY }, '')
          }
        }}
        onPlayCapture={(event) => {
          for (const video of event.currentTarget.querySelectorAll('video')) {
            if (video !== event.target && !video.paused) video.pause()
          }
        }}
      >
        <WorkNav entry={entry} visit={visit} />
        {entry !== fakePage && (
          <TownStudy
            overview={overview}
            selected={visit.power}
            onSelect={(power) => setVisit((v) => ({ ...v, power }))}
            detailPath={destination(townPage, visit)}
          />
        )}
        {entry !== townPage && (
          <Trial
            overview={overview}
            visit={visit}
            initial={initial.time}
            onTime={(time) => setVisit((v) => (v.time === time ? v : { ...v, time }))}
          />
        )}
        <footer className="folio-footer folio-shell">
          <nav aria-label="更多作品">
            {!overview && (
              <a href={destination(indexPage, visit, entry === fakePage ? '#fakeos' : '#stages')}>返回作品集</a>
            )}
            {!overview && <a href={destination(other, visit)}>继续看 {other.title}</a>}
            <a href="/projects/?view=all">开源项目目录</a>
            <button onClick={() => window.scrollTo(0, 0)}>回到顶部</button>
          </nav>
        </footer>
      </section>
    </>
  )
}
