import { msg } from '../../../i18n/terminal.js'
import { pageDirectory, resumeShell } from "./pageContext.js"
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import {
  LuMoon,
  LuPlay,
  LuPause,
  LuShuffle,
  LuRotateCcw,
  LuSkipForward,
  LuWorkflow,
  LuCheck,
} from 'react-icons/lu'
import { readStudy, remember } from '../ambience.js'
import { tables, proposals, shoot, relayShots, routeInfo } from './pool.js'
import { names, newCase, review, statement, contradiction, traceClaims } from './council.js'
import Table, { colors } from './Table.jsx'
import Terminal from './Terminal.jsx'
import BitCat from './BitCat.jsx'
import Frame from './Frame.jsx'

const agents = ['Codex', 'Claude']
const fresh = { index: 0, error: 0.6, selected: 0, stage: 'ready', scores: [null, null], paused: false }
const points = (score) =>
  score == null ? msg('ready') : score < 0 ? msg('scratch1') : score ? msg('scored') + score : msg('miss')
const seats = (ids) => ids.map((i) => names[i]).join(' · ') || msg('none')
const nextClaim = (w) => ({ ...w, count: Math.min(5, w.count + 1) })
const blankShell = { lines: [], history: [], cwd: '/' }
// Only the current in-tab excursion can resume. Never write terminal history to storage.
let returningShell = null

function IconButton({ icon: Icon, label, ...props }) {
  return (
    <button data-tip={label} aria-label={label} {...props}>
      <Icon aria-hidden />
    </button>
  )
}

export default function Studio({
  terminalSession,
  page,
  entryKey,
  back,
  projects,
  app,
  navigateApp,
  overlayMode,
  navigateOverlay,
  onRoute,
  quick,
}) {
  const [localApp, setLocalApp] = useState('desktop')
  const view = app ?? localApp
  const [localOverlay, setLocalOverlay] = useState(null)
  const overlay = navigateOverlay ? overlayMode : localOverlay
  const setOverlay = navigateOverlay || setLocalOverlay
  const [draft, setDraft] = useState(() => terminalSession?.current?.draft || '')
  const caret = useRef(terminalSession?.current?.caret?.current ?? null)
  const terminal = view === 'terminal' || !!overlay
  const desktop = view === 'desktop'
  const [pool, setPool] = useState(() => readStudy('studio-pool', fresh))
  const [wolf, setWolf] = useState(() => readStudy('studio-wolf') || newCase())
  const [shell, setShell] = useState(() => {
    if (entryKey && returningShell?.key === entryKey) return returningShell.value
    if (page) return resumeShell(terminalSession?.current, pageDirectory(page))
    return terminalSession?.current?.shell || blankShell
  })
  useLayoutEffect(() => {
    if (terminalSession) terminalSession.current = { shell, draft, caret }
  }, [terminalSession, shell, draft])
  useEffect(() => { returningShell = null }, [])
  const [seek, setSeek] = useState(null)
  const [speaking, setSpeaking] = useState(false)
  const [reviewer, setReviewer] = useState(null)
  const terminalButton = useRef(null)
  const isPool = view === 'pool'
  const { index, error, selected, stage, scores, paused, relay = false } = pool
  const moving = stage === 'moving'
  const table = tables[index]
  const routes = useMemo(() => proposals(table), [table])
  const plans = relay ? [routes[0], routes[0]] : routes
  const { attempts: shots, measured } = useMemo(
    () =>
      relay
        ? relayShots(table, routes[0], error)
        : { attempts: routes.map((plan) => shoot(table, plan, error)) },
    [table, routes, error, relay],
  )
  const handoff = scores[0] == null ? msg('calibrationHint') : msg('handoff') + measured + '°'
  const claims = wolf.claims.slice(0, wolf.count)
  const deduction = review(claims)
  const trace = traceClaims(claims)
  const conflict = contradiction(claims, wolf.pick)
  const shot = shots[selected]
  const lastFrame = shot.frames.length - 1
  const cursor = seek ?? lastFrame
  const route = plans[selected]
  const eventLog = shots.flatMap(({ events }, i) =>
    scores[i] == null
      ? []
      : [
          agents[i] + ' · ' + points(scores[i]) + ' · ' + shots[i].outcome,
          ...events.map((e) => (e.frame / 100).toFixed(2) + 's  ' + e.text),
        ],
  )
  // Save only display state. The thumbnail never gets terminal input or output.
  useEffect(() => {
    if (overlay) { remember('monitor', { app:'terminal' }); return }
    if (view === 'pool') {
      remember('monitor', { app: view, balls: stage === 'done' ? shot.frames.at(-1) : table })
    } else if (view === 'wolf') {
      remember('monitor', { app: view, count: wolf.count, pick: wolf.pick })
    } else if (view === 'terminal') remember('monitor', { app: view })
  }, [view, overlay, stage, shot, table, wolf.count, wolf.pick])
  const complete = wolf.count === 5
  const solving = wolf.started && wolf.running && !complete
  const answer = deduction.shared[0]
  const transcript = claims.map((c) => names[c.by] + ' › ' + statement(c))
  const result = wolf.pick === answer ? msg('correct') : msg('incorrect')
  const poolStatus = moving
    ? agents[selected] + (paused ? msg('pausedSuffix') : relay && selected ? msg('correcting') : msg('shooting'))
    : stage === 'ready'
      ? relay
        ? msg('awaitingTestShot')
        : msg('bothReady')
      : relay
        ? msg('afterCorrection') + points(scores[1])
        : scores.includes(null)
          ? points(scores[selected])
          : scores[0] === scores[1]
            ? msg('tie')
            : agents[Number(scores[1] > scores[0])] + msg('wins')
  const wolfStatus = wolf.revealed
    ? result + ' · ' + names[answer] + msg('isTheWolf')
    : complete
      ? msg('pickASuspect')
      : wolf.count + ' / 5' + (solving ? msg('speaking') : msg('paused'))

  useEffect(() => {
    if (view === 'wolf') setWolf((w) => (w.started ? w : { ...w, started: true }))
  }, [view])
  useEffect(() => {
    remember('studio-pool', pool)
  }, [pool])
  useEffect(() => {
    if (wolf.started) remember('studio-wolf', wolf)
  }, [wolf])
  useEffect(() => {
    if (!solving) return
    const timer = setTimeout(() => setWolf(nextClaim), 3100)
    return () => clearTimeout(timer)
  }, [solving, wolf.count])
  useEffect(() => {
    if (!speaking) return
    const timer = setTimeout(() => setSpeaking(false), 6500)
    return () => clearTimeout(timer)
  }, [speaking])

  const finish = useCallback(() => {
    setPool((p) => {
      const scores = [...p.scores]
      scores[p.selected] = shots[p.selected].score
      if (p.racing && p.selected === 0) return { ...p, selected: 1, scores }
      return { ...p, stage: 'done', racing: false, scores }
    })
  }, [shots])

  function switchView(tab) {
    setSpeaking(false)
    if (tab === view) {
      if (overlay) leave()
      return
    }
    setLocalOverlay(null)
    if (tab === 'projects') return projects()
    if (navigateApp) navigateApp(tab)
    else setLocalApp(tab)
  }
  function leave() {
    if (back) back()
    else if (overlay) setLocalOverlay(null)
    else setLocalApp('desktop')
  }
  function reset(changes = {}) {
    setSeek(null)
    setPool({ ...fresh, index, error, selected: relay ? 0 : selected, relay, ...changes })
  }
  function start(i, racing = false, cooperate = relay) {
    if (moving) return
    setSeek(null)
    setPool({
      ...pool,
      selected: i,
      racing,
      relay: cooperate,
      stage: 'moving',
      paused: false,
      scores: racing || cooperate !== relay ? [null, null] : scores,
    })
  }
  function inspect(i) {
    if (moving) return
    setSeek(null)
    setPool({ ...pool, selected: i, stage: scores[i] == null ? 'ready' : 'done' })
  }
  function action(cmd, session) {
    if (terminalSession && session) terminalSession.current = {shell:session,draft:""}
    if (cmd?.project || cmd?.path) {
      if (entryKey) returningShell = { key: entryKey, value: session }
      return onRoute?.(cmd)
    }
    if (['study', 'about', 'blog', 'courses', 'journey'].includes(cmd)) return onRoute?.(cmd)
    if (quick && (cmd === 'coffee' || cmd === 'pet')) {
      if (page?.pathname !== "/") return onRoute?.({path:cmd==="pet"?"/projects/bitcat":"/blog"})
      window.dispatchEvent(new CustomEvent('plan-surprise', { detail: cmd }))
      return leave()
    }
    if (cmd === 'coffee') return onRoute?.('coffee')
    if (cmd === 'projects') return switchView('projects')
    if (cmd === 'exit') return leave()
    if (cmd === 'pet') {
      leave()
      setSpeaking(true)
      return
    }
    if (cmd === 'wolf' || cmd === 'next') {
      switchView('wolf')
      if (cmd === 'next') setWolf(nextClaim)
      return
    }
    switchView('pool')
    if (cmd !== 'pool') {
      if (moving) setPool({ ...pool, paused: false })
      else start(Number(cmd === 'claude'), cmd === 'race' || cmd === 'relay', cmd === 'relay')
    }
  }
  const files = {
    '/README.md': msg('readme'),
    '/tasks.log': 'PoolHall  ' + poolStatus + '\nWerewolf  ' + (wolf.started ? wolfStatus : msg('ready')),
    '/pool/mail.txt': relay ? handoff : msg('relayCommand'),
    '/pool/shots.log': eventLog.join('\n') || msg('noShotsYetTypeRace'),
    '/wolf/review.log': wolf.started
      ? trace
          .map(({ removed, remaining }, i) =>
            [
              transcript[i],
              removed.length ? msg('ruleOut') + seats(removed) : msg('noNewExclusions'),
              msg('remaining') + seats(remaining),
            ].join('\n'),
          )
          .join('\n\n')
      : msg('typeWolfToStart'),
    '/pool/plans.txt': plans
      .map(
        (p, i) =>
          agents[i] +
          '  ' +
          routeInfo(p) +
          msg('aboutDistance') +
          Math.round(p.travel / 28) +
          msg('ballDiametersSuffix') +
          points(scores[i]),
      )
      .join('\n'),
    '/wolf/chat.log': wolf.started ? transcript.join('\n') : msg('typeWolfToStart'),
  }
  const tip = desktop
    ? msg('terminalShortcut')
    : isPool
      ? stage === 'ready'
        ? msg('predictionHint')
        : msg('actualHint')
      : complete
        ? msg('listsAgree') + names[answer] + msg('appearsOnBothLists')
        : msg('wolfHint')

  return (
    <Frame
      {...{
        view,
        quick,
        terminal,
        terminalButton,
        projects,
        overlay,
        setOverlay,
        leave,
        switchView,
      }}
      poolActive={moving}
      wolfActive={wolf.started && !wolf.revealed}
      shell={
        terminal && (
          <Terminal
            context={{ hasShots: eventLog.length > 0, tasks: Number(moving && !paused) + Number(solving), poolStatus, wolfStatus: wolf.started ? wolfStatus : msg('ready'), claims: wolf.started ? claims : [], pool: { table, plan: plans[selected], error } }}
            files={files}
            caret={caret}
            session={shell}
            update={setShell}
            action={action}
            draft={draft}
            setDraft={setDraft}
          />
        )
      }
      cat={
        <BitCat
          speaking={speaking}
          busy={(moving && !paused) || solving}
          pet={() => setSpeaking(!speaking)}
          tip={tip}
        />
      }
    >
      <div className="st-body" hidden={!isPool && view !== 'wolf'}>
        <section className="st-game sheet-scroll">
          <div className="st-title">
            <h3>{isPool ? 'PoolHall' : 'Werewolf'}</h3>
            <span role="status">{isPool ? poolStatus : wolfStatus}</span>
            <IconButton
              icon={LuShuffle}
              label={isPool ? msg('newTable') : msg('newRound')}
              disabled={isPool && moving}
              onClick={() => {
                setSpeaking(false)
                if (isPool) reset({ index: (index + 1) % tables.length })
                else setWolf({ ...newCase(), started: true })
              }}
            />
          </div>
          <div hidden={!isPool} className="st-pool">
            <Table
              key={index + '-' + selected + '-' + stage}
              {...{ table, plans, shots, selected, stage, paused, relay }}
              onFinish={finish}
              choose={inspect}
              seek={seek}
            />
            <div className="st-controls">
              <label>
                {msg('error')}
                <input
                  type="range"
                  aria-label={msg('shotError')}
                  min="0"
                  max="2"
                  step=".1"
                  value={error}
                  disabled={moving}
                  onChange={(e) => reset({ error: Number(e.target.value) })}
                />
                <output>{error.toFixed(1)}°</output>
              </label>
              <IconButton icon={LuRotateCcw} label={msg('resetShot')} onClick={() => reset()} />
              {moving ? (
                <button className="st-main" onClick={() => setPool({ ...pool, paused: !paused })}>
                  {paused ? <LuPlay /> : <LuPause />}
                  {paused ? msg('resume') : msg('pause')}
                </button>
              ) : (
                <button className="st-main" onClick={() => start(0, true)}>
                  <LuPlay />
                  {relay ? msg('relay') : msg('compare')}
                </button>
              )}
            </div>
          </div>
          {view === 'wolf' && (
            <div className="st-wolf">
              <div className="st-rule">{msg('wolfRules')}</div>
              <div className="st-witnesses">
                <div className="st-council-center" aria-hidden="true">
                  <LuMoon />
                  <span>{wolf.revealed ? names[answer] : wolf.count + ' / 5'}</span>
                </div>
                {wolf.claims.map(({ by }, i) => (
                  <button
                    key={by}
                    aria-pressed={wolf.pick === by}
                    disabled={wolf.revealed}
                    data-conflict={(!wolf.revealed && conflict?.by === by) || undefined}
                    className={
                      wolf.revealed && by === answer ? 'st-guilty' : reviewer === i % 2 ? 'st-reviewed' : ''
                    }
                    onClick={() => setWolf({ ...wolf, pick: by })}
                  >
                    <span>0{by + 1}</span>
                    <strong>{names[by]}</strong>
                    <span className="st-testimony">
                      {i < claims.length ? statement(claims[i]) : msg('waitingToSpeak')}
                      {trace[i] && (
                        <small>
                          {agents[i % 2]} ·{' '}
                          {trace[i].removed.length ? msg('ruleOut') + seats(trace[i].removed) : msg('noChange')} ·{' '}
                          {msg('numberOfPlayers', { count: trace[i].remaining.length })}
                        </small>
                      )}
                    </span>
                    {wolf.revealed && by === answer ? <LuMoon /> : wolf.pick === by && <LuCheck />}
                  </button>
                ))}
              </div>
              {wolf.pick != null && (
                <div className="st-hypothesis" role="status">
                  {wolf.revealed
                    ? result + ' · ' + names[answer] + msg('isTheOnlyLiar')
                    : conflict?.text || names[wolf.pick] + msg('fitsTheStatementsSoFar')}
                </div>
              )}
              <div className="st-controls">
                {wolf.revealed ? (
                  <button className="st-main" onClick={() => setWolf({ ...newCase(), started: true })}>
                    {msg('playAgain')}
                  </button>
                ) : (
                  <>
                    {!complete && (
                      <>
                        <IconButton
                          icon={solving ? LuPause : LuPlay}
                          label={solving ? msg('pauseStatements') : msg('resumeStatements')}
                          onClick={() => setWolf({ ...wolf, running: !solving })}
                        />
                        <IconButton
                          icon={LuSkipForward}
                          label={msg('nextStatement')}
                          onClick={() => setWolf(nextClaim)}
                        />
                      </>
                    )}
                    <button
                      className="st-main"
                      disabled={wolf.pick == null || !complete}
                      onClick={() => setWolf({ ...wolf, revealed: true })}
                    >
                      {wolf.pick == null ? msg('selectASuspect') : msg('accuse') + names[wolf.pick]}
                    </button>
                  </>
                )}
              </div>
            </div>
          )}
        </section>
        <aside className="st-aside">
          <div className="st-kicker">
            <LuWorkflow />
            {isPool
              ? [msg('race'), msg('studioRelay')].map((mode, i) => (
                  <button
                    key={mode}
                    aria-pressed={relay === !!i}
                    disabled={moving}
                    onClick={() => {
                      if (relay !== !!i) reset({ relay: !!i, selected: 0 })
                    }}
                  >
                    {mode}
                  </button>
                ))
              : msg('groupReview')}
            <span>02 AGENTS</span>
          </div>
          <div className="st-bots">
            {agents.map((name, i) => (
              <div
                className="st-bot"
                key={name}
                style={{ '--tint': colors[i] }}
                data-selected={isPool && i === selected}
              >
                <button
                  aria-pressed={isPool ? i === selected : reviewer === i}
                  disabled={isPool && (moving || (relay && i === 1 && scores[1] == null))}
                  onClick={() => (isPool ? inspect(i) : setReviewer(reviewer === i ? null : i))}
                >
                  <i />
                  {name}
                  <small>
                    {isPool
                      ? relay
                        ? i
                          ? msg('studioCorrect')
                          : msg('testShot')
                        : i
                          ? msg('shortPath')
                          : msg('smallCut')
                      : i
                        ? msg('evenRows')
                        : msg('oddRows')}
                  </small>
                </button>
                {isPool ? (
                  <div className="st-plan">
                    <span>
                      {msg('routeLength', { id: plans[i].id, length: Math.round(plans[i].travel / 28) })}
                    </span>
                    {relay ? (
                      <span>{moving && selected === i ? msg('running') : points(scores[i])}</span>
                    ) : (
                      <button onClick={() => start(i)} disabled={moving} aria-label={name + msg('shotSuffix')}>
                        {moving && i === selected ? msg('running') : scores[i] == null ? msg('shoot') : points(scores[i])}
                        <LuPlay />
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="st-claims">
                    {deduction.groups[i].length === 5 ? msg('waitingForClues') : seats(deduction.groups[i])}
                  </div>
                )}
              </div>
            ))}
          </div>
          {isPool ? (
            <section className="st-analysis">
              <strong>
                {msg('table0')}{index + 1} / 04　·　{agents[selected]}
              </strong>
              <div>{routeInfo(route)}</div>
              {stage === 'done' ? (
                <>
                  <div className="st-verdict">{shot.outcome}</div>
                  <label>
                    {msg('shotReplay')} <span>{(cursor / 100).toFixed(2)} s</span>
                    <input
                      aria-label={msg('shotReplay')}
                      aria-valuetext={msg('seconds', { v0: (cursor / 100).toFixed(2) })}
                      type="range"
                      min="0"
                      max={lastFrame}
                      value={cursor}
                      onChange={(e) => setSeek(Number(e.target.value))}
                    />
                  </label>
                  <div className="st-events">
                    {shot.events.map((e) => (
                      <button
                        key={e.frame + e.text}
                        aria-pressed={cursor === e.frame}
                        onClick={() => setSeek(e.frame)}
                      >
                        {(e.frame / 100).toFixed(2)}s　{e.text}
                      </button>
                    ))}
                    <button onClick={() => setSeek(null)}>{msg('final')}　{points(scores[selected])}</button>
                  </div>
                </>
              ) : (
                <div>
                  {relay
                    ? msg('relayHint')
                    : selected
                      ? msg('shortRoute')
                      : msg('cutHint')}
                </div>
              )}
            </section>
          ) : (
            <section className="st-analysis">
              <strong>{wolf.revealed ? msg('reveal') : msg('howWeSplitTheClues')}</strong>
              <div>
                {wolf.revealed
                  ? names[answer] +
                    msg('said') +
                    statement(claims.find((c) => c.by === answer)) +
                    msg('onlyLie')
                  : msg('sharedSuspects')}
              </div>
            </section>
          )}
          <div className="st-note">
            {isPool
              ? relay
                ? handoff
                : msg('dashedPredictionSolidPath')
              : msg('sharedCount', { count: deduction.shared.length })}
          </div>
        </aside>
      </div>
    </Frame>
  )
}
