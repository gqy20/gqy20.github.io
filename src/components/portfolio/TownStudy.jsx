import LanguageLink from '../ui/LanguageLink.jsx'
import { msg } from '../../i18n/portfolio.js'
import { localPath, otherLocale } from '../../i18n/routes.js'
import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { LuPlay, LuX, LuMapPin, LuClock3, LuMapPinOff } from 'react-icons/lu'
import { paths, integration, architecture, demos, clock, startTime } from '../../data/gameEvidence.js'
import { townPage } from '../../data/portfolio.js'
import GameReel from './GameReel.jsx'
import MeetingMap from './MeetingMap.jsx'
import Notebook from './Notebook.jsx'

const stages = [msg('agreement'), msg('change'), msg('decision'), msg('meetingStage')]
const descriptions = {
  normal: [msg('squareOpen'), msg('leaveAsPlanned')],
  brief: [msg('oneSuggestsAChange'), msg('powerReturnsFirst')],
  long: [msg('oneSuggestsAChange'), msg('theOtherAgrees')],
}

function TownMovie({ overview }) {
  const movie = useRef(null)
  const dialog = useRef(null)
  const { search, hash } = useLocation()
  const [seconds, setSeconds] = useState(() => overview ? 0 : startTime(search, demos.town.duration))
  useEffect(() => {
    if (!overview && (hash === '#reel' || (!hash && startTime(search, demos.town.duration)))) {
      dialog.current.showModal()
      if (hash === '#reel') movie.current.play()
    }
  }, [overview, search, hash])
  return (
    <>
      <button
        className="work-play"
        aria-label={msg('playTownVideo')}
        aria-haspopup="dialog"
        onClick={() => {
          dialog.current.showModal()
          movie.current.play()
        }}
      >
        <LuPlay aria-hidden fill="currentColor" />
        {msg('ue5Gameplay')}<time>{clock(demos.town.duration)}</time>
      </button>
      <dialog
        className="town-movie"
        aria-label={msg('theApartmentBlackout')}
        ref={dialog}
        onClose={() => movie.current.pause()}
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close()
        }}
      >
        <div className="movie-head">
          <strong>Truman World</strong>
          <LanguageLink href={localPath(townPage.path, otherLocale) + (seconds ? '?t=' + seconds : '#reel')} />
          <button onClick={() => dialog.current.close()} aria-label={msg('closeRecording')}>
            <LuX aria-hidden />
          </button>
        </div>
        <GameReel onTime={setSeconds} ref={movie} entry={townPage} overview={overview} />
      </dialog>
    </>
  )
}

function TownHero({ run, overview }) {
  const Title = overview ? 'h2' : 'h1'
  return (
    <div className="town-land">
      <div className="town-lead">
        <div className="work-label">
          <span>{msg('openSource')}</span>
          {townPage.role}
        </div>
        <Title>{townPage.title}</Title>
        <p>{townPage.description}</p>
        <div className="town-tools">
          <TownMovie overview={overview} />
          <a className="work-link" href={localPath('/#/study?project=trumanworld&lab=1')}>
            {msg('townSimulation')}
          </a>
          <a className="work-link" href="https://github.com/gqy20/TrumanWorld">
            {msg('source')}
          </a>
        </div>
      </div>
      <MeetingMap run={run} key={run.id} />
    </div>
  )
}

const conditions = { normal: LuMapPin, brief: LuClock3, long: LuMapPinOff }

export function DecisionLab({ overview = false, selected: choice, onSelect, detailPath = townPage.path }) {
  const { search } = useLocation()
  const [localSelection, setLocalSelection] = useState(() => {
    const power = new URLSearchParams(search).get('power')
    return paths.some((path) => path.id === power) ? power : 'long'
  })
  const selected = choice ?? localSelection
  const choose = onSelect ?? setLocalSelection
  const [phase, setPhase] = useState(1)
  const run = paths.find((p) => p.id === selected)
  const [change, action] = descriptions[run.id]
  const active = [
    [msg('theDayBefore'), msg('meetingPlan'), msg('sharedSave')],
    [
      msg('beforeDeparture'),
      change,
      selected === 'normal'
        ? msg('availableVenue')
        : msg('unavailableVenue'),
    ],
    [msg('decisionMade'), action, run.result + msg('period')],
    [msg('meeting'), run.time + ' · ' + run.place, run.events.at(-1)[1] + msg('period')],
  ][phase]
  return (
    <section id="compare" tabIndex={-1}>
      <TownHero run={run} overview={overview} />
      <div className="town-experiment" id="stages" tabIndex={-1}>
        <div>
          <h2>{msg('meetingQuestion')}</h2>
          <p>{msg('meetingSetup')}</p>
        </div>
        <div className="scenario-compare" role="group" aria-label={msg('chooseAMeetingRecord')}>
          {paths.map((path) => {
            const Icon = conditions[path.id]
            return (
              <button
                key={path.id}
                aria-label={path.name}
                aria-pressed={run === path}
                onClick={() => choose(path.id)}
              >
                <Icon aria-hidden />
                <span>
                  {path.name}
                  <strong>
                    <time>{path.time}</time> {path.place}
                  </strong>
                </span>
              </button>
            )
          })}
        </div>
      </div>
      <p className="town-outcome" aria-live="polite">
        <b>{run.name}</b>
        {run.result}{msg('period')}
        <span className="folio-hidden">
          {run.time}{msg('comma')}{run.place}
        </span>
      </p>
      {overview ? (
        <div className="folio-links">
          <a href={detailPath + '#stages'}>{msg('replayMeeting')}</a>
          <a href={detailPath + '#harness'}>{msg('decisionsAndArchitecture')}</a>
          <a href={detailPath + '#notebook'}>{msg('fourNotebooks')}</a>
          <a href={detailPath + '#engineering'}>{msg('performance')}</a>
        </div>
      ) : (
        <>
          <div className="phase-bar" role="group" aria-label={msg('compareStages')}>
            {stages.map((name, i) => (
              <button aria-pressed={phase === i} key={name} onClick={() => setPhase(i)}>
                {name}
              </button>
            ))}
          </div>
          <div className="phase-panel">
            <div aria-live="polite">
              <small>
                {run.name}　/　{active[0]}
              </small>
              <h3>{active[1]}</h3>
              <p>{active[2]}</p>
            </div>
            <div className="decision-controls">
              <button disabled={!phase} onClick={() => setPhase(phase - 1)}>
                {msg('previousStep')}
              </button>
              <button onClick={() => setPhase((phase + 1) % stages.length)}>
                {phase === 3 ? msg('replayFromStart') : msg('nextStep')}
              </button>
            </div>
          </div>
          <div className="folio-links">
            <a href={integration + '#三组跨日赴约'}>{msg('threeMeetingLogs')}</a>
            <a href="#notebook">{msg('investigationNotes')}</a>
            <a href="#harness">{msg('decisionsAndArchitecture')}</a>
            <a href="#engineering">{msg('performance')}</a>
          </div>
        </>
      )}
    </section>
  )
}

const pipeline = [
  [
    msg('perception'),
    msg('blackoutInTheSquare'),
    msg('perceptionEvent'),
    msg('perceptionScope'),
  ],
  [
    msg('memory'),
    msg('yesterdaysAgreement'),
    msg('memoryEvent'),
    msg('memoryScope'),
  ],
  [
    msg('proposal'),
    msg('oneSuggestsMoving'),
    msg('proposalEvent'),
    msg('proposalScope'),
  ],
  [
    msg('confirmation'),
    msg('theOtherAccepts'),
    msg('confirmationEvent'),
    msg('confirmationComparison'),
  ],
  [
    msg('action'),
    msg('cafeArrival'),
    msg('actionSteps'),
    msg('actionTrace'),
  ],
]
export function Harness() {
  const [stage, setStage] = useState(0)
  const [, title, fact, mechanism] = pipeline[stage]
  return (
    <section className="folio-chapter" id="harness" tabIndex={-1}>
      <h2>{msg('decisionQuestion')}</h2>
      <p>
        {msg('decisionIntro')}
      </p>
      <div className="folio-inspector">
        <div className="layer-stack" role="group" aria-label={msg('decisionSequence')}>
          {pipeline.map(([label, topic], i) => (
            <button key={label} aria-pressed={stage === i} onClick={() => setStage(i)}>
              <small>0{i + 1}</small>
              {label}
              <span>{topic}</span>
            </button>
          ))}
        </div>
        <div className="layer-note" aria-live="polite">
          <small>{msg('longOutage')} {pipeline[stage][0]}</small>
          <h3>{title}</h3>
          <p>{fact}</p>
          <p>{mechanism}</p>
          <a href={integration + '#三组跨日赴约'}>{msg('viewEventSource')}</a>
        </div>
      </div>
      <div className="bench-pair">
        <div>
          <h3>{msg('separateStoriesAndEngine')}</h3>
          <p>
            {msg('storyDescription')}
          </p>
        </div>
        <div>
          <h3>{msg('modelRouting')}</h3>
          <p>{msg('routingTest')}</p>
        </div>
      </div>
      <div className="folio-links">
        <a href={architecture}>{msg('runtimeDesign')}</a>
        <a href="https://github.com/gqy20/TrumanWorld/tree/main/scenarios">{msg('sceneConfiguration')}</a>
        <a href={integration + '#30-人真实请求分流抽查'}>{msg('routingLog')}</a>
      </div>
    </section>
  )
}

export default function TownStudy({ overview, ...selection }) {
  return (
    <section className="folio-town">
      <div className="folio-shell">
        <DecisionLab overview={overview} {...selection} />
        {!overview && <Notebook />}
        {!overview && (
          <>
            <Harness />
            <section className="folio-chapter" id="engineering">
              <h2>{msg('investigatingLongFramesInUe5')}</h2>
              <p>
                {msg('islandLoading')}
              </p>
              <p>
                {msg('gcDiagnosis')}
              </p>
              <div className="bench-pair">
                <div>
                  <h3>{msg('gcRetests')}</h3>
                  <strong>{msg('gcTimes')}</strong>
                  <p>
                    {msg('gcTestSetup')}
                  </p>
                </div>
                <div>
                  <h3>{msg('responseTime')}</h3>
                  <strong>{msg('medianTime')}</strong>
                  <p>
                    {msg('responseTestSetup')}
                  </p>
                </div>
              </div>
              <div className="folio-links">
                <a href={integration + '#人物交互-int-020'}>{msg('interactionTestLog')}</a>
                <a href="https://github.com/gqy20/TrumanWorld/tree/main/tools/unreal">{msg('ue5ProjectScripts')}</a>
              </div>
            </section>
          </>
        )}
      </div>
    </section>
  )
}
