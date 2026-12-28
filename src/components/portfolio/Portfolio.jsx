import { useLayoutEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { LuPlay, LuArrowUpRight } from 'react-icons/lu'
import { casePages, indexPage, townPage, fakePage, harnessPath, toolsPath } from '../../data/portfolio.js'
import { demos, clock } from '../../data/gameEvidence.js'
import PageHeader from '../PageHeader.jsx'
import { usePageSound } from '../Soundscape.jsx'
import GameReel from './GameReel.jsx'
import TownStudy from './TownStudy.jsx'
import './Portfolio.css'

const experiments = [
  ['PoolHall', '改变击球条件，观察出杆偏差。', '/#/study?studio=pool'],
  ['Werewolf', '切换角色，查看不同玩家掌握的信息。', '/#/study?studio=wolf'],
  ['IssueLab', '暂停讨论，对照不同评审的意见。', '/#/study?project=issuelab&lab=1'],
]
function Collection() {
  return (
    <>
      <header className="folio-intro">
        <span className="folio-kicker">葛庆宇　/　技术作品集</span>
        <h1>{indexPage.title}</h1>
        <p>{indexPage.description}</p>
      </header>
      <div className="folio-projects">
        {casePages.map((entry, i) => {
          const demo = entry === townPage ? demos.town : demos.fakeos
          return (
            <article key={entry.path}>
              <a className="work-cover" href={entry.path} aria-label={'观看 ' + entry.title + ' 实录'}>
                <img src={'/portfolio/' + entry.asset + '.jpg'} alt="" width="768" height="432" />
                <span>
                  <LuPlay aria-hidden fill="currentColor" />
                  实录　{clock(demo.duration)}
                </span>
              </a>
              <header>
                <small>0{i + 1}</small>
                <h2>
                  <a href={entry.path}>{entry.title}</a>
                </h2>
                <span>{entry.role}</span>
              </header>
              <p>{entry.description}</p>
              <div className="folio-links">
                <a href={entry.path + '#' + entry.section}>{entry.action}</a>
                {entry === townPage ? (
                  <a href={harnessPath}>智能体运行时</a>
                ) : (
                  <a href={toolsPath}>CLI 与盲玩权限</a>
                )}
              </div>
            </article>
          )
        })}
      </div>
      <section className="folio-chapter">
        <h2>更多智能体实验</h2>
        <div className="folio-more">
          {experiments.map(([name, summary, href]) => (
            <a key={href} href={href}>
              <strong>{name}</strong>
              <span>{summary}</span>
              <LuArrowUpRight aria-hidden />
            </a>
          ))}
        </div>
      </section>
      <div className="folio-links">
        <a href="/journey/">开发历程</a>
        <a href="/projects/cc-insights/">cc-insights</a>
        <a href="/projects/zotero_cli/">zotero_cli</a>
        <a href="/courses/git/">Git 课程</a>
      </div>
    </>
  )
}
function Case({ entry }) {
  const town = entry === townPage
  const next = town ? fakePage : townPage
  return (
    <>
      <nav className="case-nav" aria-label="作品集导航">
        <a href={indexPage.path}>技术作品集</a>
        <a href={next.path}>另一个项目 · {next.title}</a>
      </nav>
      <header className="case-heading">
        <h1>{entry.title}</h1>
        <div>
          <strong>{entry.role}</strong>
          <small>{entry.tech}</small>
        </div>
        {town ? (
          <a href="https://github.com/gqy20/TrumanWorld">
            GitHub 源码 <LuArrowUpRight aria-hidden />
          </a>
        ) : (
          <span>私有项目</span>
        )}
      </header>
      <p className="case-intro">{entry.description}</p>
      <nav className="folio-links case-shortcuts" aria-label="案例章节">
        <a href={'#' + entry.section}>{entry.action}</a>
        {town ? (
          <>
            <a href="#harness">决策与架构</a>
            <a href="#notebook">四种身份的笔记</a>
            <a href="#engineering">实机性能</a>
          </>
        ) : (
          <a href="#permissions">CLI 与盲玩权限</a>
        )}
      </nav>
      <GameReel key={entry.asset} entry={entry} />
      {town && <TownStudy />}
      <div className="folio-links case-footer">
        <a href={indexPage.path}>全部作品</a>
        {town && <a href="/#/study?project=trumanworld&lab=1">进入微型小镇</a>}
        <a href={next.path}>
          继续看 {next.title} · {next.role}
        </a>
      </div>
    </>
  )
}

export default function Portfolio({ entry }) {
  const { hash, pathname } = useLocation()
  usePageSound('silent')
  useLayoutEffect(() => {
    const section = document.getElementById(hash.slice(1))
    if (section) {
      section.scrollIntoView({ block: 'start' })
      section.focus({ preventScroll: true })
    } else window.scrollTo(0, 0)
  }, [hash, pathname])
  return (
    <section className="folio-page">
      <PageHeader />
      <div className="folio-shell">{entry === indexPage ? <Collection /> : <Case entry={entry} />}</div>
    </section>
  )
}
