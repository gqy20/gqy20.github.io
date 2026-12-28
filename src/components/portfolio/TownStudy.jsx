import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { LuPlay, LuX, LuMapPin, LuClock3, LuMapPinOff } from 'react-icons/lu'
import { paths, integration, architecture, demos, clock, startTime } from '../../data/gameEvidence.js'
import { townPage } from '../../data/portfolio.js'
import GameReel from './GameReel.jsx'
import MeetingMap from './MeetingMap.jsx'
import Notebook from './Notebook.jsx'

const stages = ['约定', '条件变化', '双方决定', '会面']
const descriptions = {
  normal: ['广场可用', '按原计划出发'],
  brief: ['一方提议改约', '确认前恢复开放'],
  long: ['一方提议改约', '另一方接受'],
}

function TownMovie({ overview }) {
  const movie = useRef(null)
  const dialog = useRef(null)
  const { search, hash } = useLocation()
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
        aria-label="播放 Truman World 实机录像"
        aria-haspopup="dialog"
        onClick={() => {
          dialog.current.showModal()
          movie.current.play()
        }}
      >
        <LuPlay aria-hidden fill="currentColor" />
        UE5 实机演示<time>{clock(demos.town.duration)}</time>
      </button>
      <dialog
        className="town-movie"
        aria-label="公寓停电调查"
        ref={dialog}
        onClose={() => movie.current.pause()}
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close()
        }}
      >
        <div className="movie-head">
          <strong>Truman World</strong>
          <button onClick={() => dialog.current.close()} aria-label="关闭录像">
            <LuX aria-hidden />
          </button>
        </div>
        <GameReel ref={movie} entry={townPage} overview={overview} />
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
          <span>开源</span>
          {townPage.role}
        </div>
        <Title>{townPage.title}</Title>
        <p>{townPage.description}</p>
        <div className="town-tools">
          <TownMovie overview={overview} />
          <a className="work-link" href="/#/study?project=trumanworld&lab=1">
            微型小镇实验
          </a>
          <a className="work-link" href="https://github.com/gqy20/TrumanWorld">
            源码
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
    ['前一天', '两人约定次日在广场见面。', '三组实验从同一份存档出发。'],
    [
      '次日出发前',
      change,
      selected === 'normal'
        ? '地点可用，原约继续生效。'
        : '广场暂时不可用，一方提议改去咖啡馆。对方确认前，原约仍然有效。',
    ],
    ['协商结果', action, run.result + '。'],
    ['实际会面', run.time + ' · ' + run.place, run.events.at(-1)[1] + '。'],
  ][phase]
  return (
    <section id="compare" tabIndex={-1}>
      <TownHero run={run} overview={overview} />
      <div className="town-experiment" id="stages" tabIndex={-1}>
        <div>
          <h2>原定地点不可用，约定还算数吗？</h2>
          <p>两名居民约好次日在广场见面。模拟中，停电的广场不可用。三组实验只改变停电时长。</p>
        </div>
        <div className="scenario-compare" role="group" aria-label="选择一组赴约记录">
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
                    {path.time}　{path.place}
                  </strong>
                </span>
              </button>
            )
          })}
        </div>
      </div>
      <p className="town-outcome" aria-live="polite">
        <b>{run.name}</b>
        {run.result}。
        <span className="folio-hidden">
          {run.time}，{run.place}
        </span>
      </p>
      {overview ? (
        <div className="folio-links">
          <a href={detailPath + '#stages'}>逐步回放赴约过程</a>
          <a href={detailPath + '#harness'}>决策与架构</a>
          <a href={detailPath + '#notebook'}>四种身份的笔记</a>
          <a href={detailPath + '#engineering'}>性能实测</a>
        </div>
      ) : (
        <>
          <div className="phase-bar" role="group" aria-label="按阶段对比">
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
                上一步
              </button>
              <button onClick={() => setPhase((phase + 1) % stages.length)}>
                {phase === 3 ? '从头回放' : '下一步'}
              </button>
            </div>
          </div>
          <div className="folio-links">
            <a href={integration + '#三组跨日赴约'}>三组赴约记录</a>
            <a href="#notebook">调查笔记</a>
            <a href="#harness">决策与架构</a>
            <a href="#engineering">性能实测</a>
          </div>
        </>
      )}
    </section>
  )
}

const pipeline = [
  [
    '感知',
    '广场停电',
    '出发前广场停电，规则将它标为不可用。',
    '回放记录了场所状态，没有记录每位居民何时、通过什么渠道获知。',
  ],
  [
    '记忆',
    '昨天的约定仍在',
    '双方前一天已确认在广场见面。',
    '系统保存约定，供次日行动使用。这里能核实约定，无法据此还原模型检索过程。',
  ],
  [
    '提议',
    '一方提出换地点',
    '第 145 步出现改约提议，旧约定尚未作废。',
    '将提议和执行分开，避免一个人替两个人作决定。',
  ],
  [
    '确认',
    '另一方同意改约',
    '第 146 步，另一方接受了新地点。',
    '对照短暂不可用组，提出改约但没有得到确认，最终仍按原约见面。',
  ],
  [
    '执行',
    '两人到达咖啡馆',
    '第 147 步出发，第 148 步到达，第 149 步会面。',
    '从提议到见面都可以按同一邀约编号追踪。抵达地点和双方见面是两个不同的事件。',
  ],
]
export function Harness() {
  const [stage, setStage] = useState(0)
  const [, title, fact, mechanism] = pipeline[stage]
  return (
    <section className="folio-chapter" id="harness" tabIndex={-1}>
      <h2>一次改约，何时真正生效？</h2>
      <p>
        沿着持续不可用这一局，查看既有约定如何改变后续行动。居民提出行动后，模拟后端负责校验并执行，再将结果同步给客户端。
      </p>
      <div className="folio-inspector">
        <div className="layer-stack" role="group" aria-label="决策链">
          {pipeline.map(([label, topic], i) => (
            <button key={label} aria-pressed={stage === i} onClick={() => setStage(i)}>
              <small>0{i + 1}</small>
              {label}
              <span>{topic}</span>
            </button>
          ))}
        </div>
        <div className="layer-note" aria-live="polite">
          <small>持续不可用 · {pipeline[stage][0]}</small>
          <h3>{title}</h3>
          <p>{fact}</p>
          <p>{mechanism}</p>
          <a href={integration + '#三组跨日赴约'}>查看事件来源</a>
        </div>
      </div>
      <div className="bench-pair">
        <div>
          <h3>场景与引擎解耦</h3>
          <p>
            每个故事独立配置人物、关系、地图和导演策略。Python 后端负责决策、记忆和经济模拟，Godot 与 UE5
            客户端共用这套逻辑。
          </p>
        </div>
        <div>
          <h3>模型调度</h3>
          <p>在一次单步测试中，6 名核心居民由在线模型决定按计划行动还是休息，另外 24 名居民由本地规则驱动。</p>
        </div>
      </div>
      <div className="folio-links">
        <a href={architecture}>运行时设计</a>
        <a href="https://github.com/gqy20/TrumanWorld/tree/main/scenarios">场景配置</a>
        <a href={integration + '#30-人真实请求分流抽查'}>分流记录</a>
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
              <h2>UE5 长帧排查与复测</h2>
              <p>
                切回全岛视角时，客户端会等待角色骨骼资源加载，部分室内居民还会重新从街道走进建筑。我把角色资源保留到世界卸载，重新显示室内居民时直接恢复已分配的站位。
              </p>
              <p>
                用 Unreal Insights 检查 30 名居民的离线小镇时，我还发现首次垃圾回收耗时 175 ms，其中内嵌 Python 占
                118 ms。我在游戏进程中停用该插件，继续使用外部 Python 脚本导入资产、构建和验收客户端。
              </p>
              <div className="bench-pair">
                <div>
                  <h3>两次复测的首次垃圾回收</h3>
                  <strong>24 ms 和 82 ms</strong>
                  <p>
                    RTX 4060 Laptop，UE5 编辑器离屏运行，1080p 高画质，限 60
                    FPS。首轮诊断因位置文件冲突未通过整体验收。复测还调整了家具加载与追踪设置，不能据此计算整体帧率提升。
                  </p>
                </div>
                <div>
                  <h3>操作响应</h3>
                  <strong>1.37 秒</strong>
                  <p>
                    后端交互至结算的中位耗时。独立测试 12 轮，含 7 轮本地规则、3 轮模型应答和 2 轮回退，最慢一轮为
                    13.62 秒。
                  </p>
                </div>
              </div>
              <div className="folio-links">
                <a href={integration + '#人物交互-int-020'}>交互验收记录</a>
                <a href="https://github.com/gqy20/TrumanWorld/tree/main/tools/unreal">UE5 项目脚本</a>
              </div>
            </section>
          </>
        )}
      </div>
    </section>
  )
}
