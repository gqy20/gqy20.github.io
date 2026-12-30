import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { LuArrowDown, LuArrowUpRight, LuGithub, LuPlay, LuX } from 'react-icons/lu'
import LanguageLink from '../ui/LanguageLink.jsx'
import { msg } from '../../i18n/portfolio.js'
import { localPath, locale, otherLocale } from '../../i18n/routes.js'
import { paths, demos, clock, startTime, meetingFilm, trailerCaptions } from '../../data/gameEvidence.js'
import { townPage } from '../../data/portfolio.js'
import GameReel from './GameReel.jsx'
import MeetingReplay from './MeetingReplay.jsx'
import Notebook from './Notebook.jsx'

function TownHero({ overview, onIntervene }) {
  const { search } = useLocation()
  const dialog = useRef(null)
  const video = useRef(null)
  const [failed, setFailed] = useState(false)
  const [hypothetical, setHypothetical] = useState(false)
  function syncFilm(event) {
    setHypothetical(event.currentTarget.currentTime >= meetingFilm.hypotheticalAt)
  }
  const Title = overview ? 'h2' : 'h1'
  return (
    <header className="town-land">
      <img src="/portfolio/truman-meeting.jpg" alt="" width="1920" height="1080" fetchPriority="high" />
      <div className="town-lead">
        <span>{townPage.role}</span>
        <Title>{townPage.title}</Title>
        <div className="town-tools">
          <button className="work-play" aria-haspopup="dialog" onClick={() => {
            dialog.current.showModal()
            video.current?.play().catch(error => {
              if (error.name !== 'AbortError' && error.name !== 'NotAllowedError') setFailed(true)
            })
          }}>
            <LuPlay fill="currentColor" aria-hidden /> {msg('film')} <time>{clock(meetingFilm.duration)}</time>
          </button>
          <Link to={{ search, hash: '#stages' }} onClick={onIntervene}>{msg('intervene')} <LuArrowDown aria-hidden /></Link>
        </div>
      </div>
      <dialog className="meeting-film" ref={dialog} aria-label={msg('filmTitle')}
        onClick={e => { if (e.target === dialog.current) dialog.current.close() }}
        onClose={() => video.current?.pause()}>
        <div className="movie-head">
          <div aria-live="polite">
            <strong>{msg(hypothetical ? 'promoHypothesis' : 'filmTitle')}</strong>
            {hypothetical && !failed && <span className="film-question" aria-description={msg('promoQuestion')}>{msg('promoPrediction')}</span>}
          </div>
          <button onClick={() => dialog.current.close()} aria-label={msg('closeRecording')}><LuX /></button>
        </div>
        {failed ? <p role="alert">{msg('playbackFailed')}<a href={meetingFilm.src}>{msg('openMp4')}</a></p> :
          <video ref={video} controls playsInline preload="none" src={meetingFilm.src}
            onTimeUpdate={syncFilm} onSeeked={syncFilm} onError={() => setFailed(true)}>
            {[locale, otherLocale].map(lang =>
              <track key={lang} kind="subtitles" srcLang={lang} label={msg('promoTrack', { lng: lang })}
                src={trailerCaptions(lang)} default={lang === locale && lang === 'zh-CN'} />
            )}
          </video>}
      </dialog>
    </header>
  )
}

// Keep the original recording's shared timestamps independent of the narrated film.
function Investigation() {
  const movie = useRef(null)
  const dialog = useRef(null)
  const { search, hash } = useLocation()
  const [seconds, setSeconds] = useState(() => startTime(search, demos.town.duration))
  function watch(at) {
    dialog.current.showModal()
    movie.current.play(at)
  }
  useEffect(() => {
    if (hash === '#reel') watch()
    else if (!hash && startTime(search, demos.town.duration)) dialog.current.showModal()
  }, [search, hash])
  return (
    <>
      <Notebook watch={watch} />
      <dialog className="town-movie" aria-label={msg('theApartmentBlackout')} ref={dialog}
        onClose={() => movie.current.pause()}
        onClick={e => { if (e.target === dialog.current) dialog.current.close() }}>
        <div className="movie-head">
          <strong>{msg('theApartmentBlackout')}</strong>
          <LanguageLink href={localPath(townPage.path, otherLocale) + (seconds ? '?t=' + seconds : '#reel')} />
          <button onClick={() => dialog.current.close()} aria-label={msg('closeRecording')}><LuX /></button>
        </div>
        <GameReel ref={movie} entry={townPage} onTime={setSeconds} />
      </dialog>
    </>
  )
}

export function DecisionLab({ overview = false, selected, onSelect, detailPath = townPage.path }) {
  const { search } = useLocation()
  const replay = useRef(null)
  const [local, setLocal] = useState(() => new URLSearchParams(search).get('power'))
  const run = paths.find(p => p.id === (selected ?? local)) ?? paths.find(p => p.id === 'long')
  return (
    <section id="compare" tabIndex={-1}>
      <TownHero overview={overview} onIntervene={() => replay.current.cutPower()} />
      <MeetingReplay ref={replay} run={run} choose={onSelect ?? setLocal} />
      {overview && <div className="folio-links">
        <a href={detailPath + '#notebook'}>{msg('revealNotes')} <LuArrowUpRight /></a>
      </div>}
    </section>
  )
}

export default function TownStudy({ overview, ...selection }) {
  return (
    <section className="folio-town">
      <div className="folio-shell">
        <DecisionLab overview={overview} {...selection} />
        {!overview && <Investigation />}
        <div className="town-references">
          <a href={localPath('/#/study?project=trumanworld&lab=1')}>{msg('townSimulation')} <LuArrowUpRight /></a>
          <a href="https://github.com/gqy20/TrumanWorld"><LuGithub /> GitHub</a>
        </div>
      </div>
    </section>
  )
}
