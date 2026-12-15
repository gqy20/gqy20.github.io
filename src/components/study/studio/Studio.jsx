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
  score == null ? '待命' : score < 0 ? '白球落袋 −1' : score ? '进球 +' + score : '未进球'
const seats = (ids) => ids.map((i) => names[i]).join(' · ') || '无'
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
  const handoff = scores[0] == null ? '先试杆，再用实测角度纠偏' : 'Codex → Claude · 偏差 +' + measured + '°'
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
  const result = wolf.pick === answer ? '猜对了' : '猜错了'
  const poolStatus = moving
    ? agents[selected] + (paused ? ' 暂停' : relay && selected ? ' 纠偏中' : ' 出杆中')
    : stage === 'ready'
      ? relay
        ? '等待试杆'
        : '双路就绪'
      : relay
        ? '校准后 · ' + points(scores[1])
        : scores.includes(null)
          ? points(scores[selected])
          : scores[0] === scores[1]
            ? '平局'
            : agents[Number(scores[1] > scores[0])] + ' 胜'
  const wolfStatus = wolf.revealed
    ? result + ' · ' + names[answer] + ' 是狼'
    : complete
      ? '等待指认'
      : wolf.count + ' / 5' + (solving ? ' 发言中' : ' 已暂停')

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
    '/README.md': 'pool/  两条路线，从同一球位出发。\nwolf/  仅一匹狼，只有狼说谎。\n输入 help 查看命令。',
    '/tasks.log': 'PoolHall  ' + poolStatus + '\nWerewolf  ' + (wolf.started ? wolfStatus : '待命'),
    '/pool/mail.txt': relay ? handoff : '输入 relay，交接试杆数据。',
    '/pool/shots.log': eventLog.join('\n') || '暂无记录 · race 开始竞赛',
    '/wolf/review.log': wolf.started
      ? trace
          .map(({ removed, remaining }, i) =>
            [
              transcript[i],
              removed.length ? '排除 ' + seats(removed) : '本轮无新增排除',
              '剩余 ' + seats(remaining),
            ].join('\n'),
          )
          .join('\n\n')
      : '输入 wolf 开始',
    '/pool/plans.txt': plans
      .map(
        (p, i) =>
          agents[i] +
          '  ' +
          routeInfo(p) +
          ' · 约 ' +
          Math.round(p.travel / 28) +
          ' 球径 · ' +
          points(scores[i]),
      )
      .join('\n'),
    '/wolf/chat.log': wolf.started ? transcript.join('\n') : '输入 wolf 开始',
  }
  const tip = desktop
    ? '按反引号键呼出终端，试试 donut。'
    : isPool
      ? stage === 'ready'
        ? '虚线是预测。到接力模式看两位助手怎样合作纠偏。'
        : '实线是实际轨迹，点助手名字对比两次出杆。'
      : complete
        ? '交叉核对两组名单，只有 ' + names[answer] + ' 同时出现。'
        : '如果某人是狼，只有那个人的证词应该为假。'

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
            context={{ tasks: Number(moving && !paused) + Number(solving), poolStatus, wolfStatus: wolf.started ? wolfStatus : "待命", claims: wolf.started ? claims : [], pool: { table, plan: plans[selected], error } }}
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
              label={isPool ? '换球局' : '换一局'}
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
                偏差
                <input
                  type="range"
                  aria-label="出杆偏差"
                  min="0"
                  max="2"
                  step=".1"
                  value={error}
                  disabled={moving}
                  onChange={(e) => reset({ error: Number(e.target.value) })}
                />
                <output>{error.toFixed(1)}°</output>
              </label>
              <IconButton icon={LuRotateCcw} label="回到击球前" onClick={() => reset()} />
              {moving ? (
                <button className="st-main" onClick={() => setPool({ ...pool, paused: !paused })}>
                  {paused ? <LuPlay /> : <LuPause />}
                  {paused ? '继续' : '暂停'}
                </button>
              ) : (
                <button className="st-main" onClick={() => start(0, true)}>
                  <LuPlay />
                  {relay ? '接力校准' : '双路对比'}
                </button>
              )}
            </div>
          </div>
          {view === 'wolf' && (
            <div className="st-wolf">
              <div className="st-rule">五人中只有一匹狼，只有狼说谎。</div>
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
                      {i < claims.length ? statement(claims[i]) : '等待发言'}
                      {trace[i] && (
                        <small>
                          {agents[i % 2]} ·{' '}
                          {trace[i].removed.length ? '排除 ' + seats(trace[i].removed) : '保留原判断'} · 剩{' '}
                          {trace[i].remaining.length} 人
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
                    ? result + ' · ' + names[answer] + ' 是唯一说谎者。'
                    : conflict?.text || names[wolf.pick] + ' 符合当前证词。'}
                </div>
              )}
              <div className="st-controls">
                {wolf.revealed ? (
                  <button className="st-main" onClick={() => setWolf({ ...newCase(), started: true })}>
                    再来一局
                  </button>
                ) : (
                  <>
                    {!complete && (
                      <>
                        <IconButton
                          icon={solving ? LuPause : LuPlay}
                          label={solving ? '暂停发言' : '继续发言'}
                          onClick={() => setWolf({ ...wolf, running: !solving })}
                        />
                        <IconButton
                          icon={LuSkipForward}
                          label="下一条证词"
                          onClick={() => setWolf(nextClaim)}
                        />
                      </>
                    )}
                    <button
                      className="st-main"
                      disabled={wolf.pick == null || !complete}
                      onClick={() => setWolf({ ...wolf, revealed: true })}
                    >
                      {wolf.pick == null ? '点选嫌疑人' : '指认 ' + names[wolf.pick]}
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
              ? ['竞赛', '接力'].map((mode, i) => (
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
              : '分组复核'}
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
                          ? '纠偏'
                          : '试杆'
                        : i
                          ? '短路径'
                          : '小切角'
                      : i
                        ? '偶数行'
                        : '奇数行'}
                  </small>
                </button>
                {isPool ? (
                  <div className="st-plan">
                    <span>
                      {plans[i].id} 号球 · {Math.round(plans[i].travel / 28)} 球径
                    </span>
                    {relay ? (
                      <span>{moving && selected === i ? '执行中' : points(scores[i])}</span>
                    ) : (
                      <button onClick={() => start(i)} disabled={moving} aria-label={name + ' 出杆'}>
                        {moving && i === selected ? '执行中' : scores[i] == null ? '出杆' : points(scores[i])}
                        <LuPlay />
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="st-claims">
                    {deduction.groups[i].length === 5 ? '等待证词' : seats(deduction.groups[i])}
                  </div>
                )}
              </div>
            ))}
          </div>
          {isPool ? (
            <section className="st-analysis">
              <strong>
                球局 0{index + 1} / 04　·　{agents[selected]}
              </strong>
              <div>{routeInfo(route)}</div>
              {stage === 'done' ? (
                <>
                  <div className="st-verdict">{shot.outcome}</div>
                  <label>
                    轨迹回看 <span>{(cursor / 100).toFixed(2)} s</span>
                    <input
                      aria-label="轨迹回看"
                      aria-valuetext={`${(cursor / 100).toFixed(2)} 秒`}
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
                    <button onClick={() => setSeek(null)}>终局　{points(scores[selected])}</button>
                  </div>
                </>
              ) : (
                <div>
                  {relay
                    ? '同一球位，先测白球方向，再反向补偿偏差。'
                    : selected
                      ? '缩短总路程，减少偏差在长距离上的放大。'
                      : '优先减小切角，让目标球获得更多速度。'}
                </div>
              )}
            </section>
          ) : (
            <section className="st-analysis">
              <strong>{wolf.revealed ? '揭晓' : '分组依据'}</strong>
              <div>
                {wolf.revealed
                  ? names[answer] +
                    ' 说「' +
                    statement(claims.find((c) => c.by === answer)) +
                    '」这是唯一的假话。'
                  : '两位助手各自推理，只有同时出现在两组名单里的人仍有嫌疑。点名字查看分工。'}
              </div>
            </section>
          )}
          <div className="st-note">
            {isPool
              ? relay
                ? handoff
                : '虚线预测 · 实线轨迹'
              : '候选交集 · ' + deduction.shared.length + ' 人'}
          </div>
        </aside>
      </div>
    </Frame>
  )
}
