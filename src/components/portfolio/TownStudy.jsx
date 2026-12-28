import { useState } from 'react'
import { LuCheck } from 'react-icons/lu'
import { paths, integration, architecture } from '../../data/gameEvidence.js'
import Notebook from './Notebook.jsx'

const stages = ['约定', '条件变化', '双方决定', '会面']
const descriptions = {
  normal: ['广场正常供电', '按原计划出发'],
  brief: ['一方提议改约', '确认前恢复供电'],
  long: ['一方提议改约', '另一方接受'],
}

export function DecisionLab() {
  const [selected, choose] = useState('long')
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
        : '广场停电时，一方提出换地点。对方确认前，原约仍然有效。',
    ],
    ['协商结果', action, run.result + '。'],
    ['实际会面', run.time + ' · ' + run.place, run.events.at(-1)[1] + '。'],
  ][phase]
  return (
    <section className="folio-chapter" id="compare" tabIndex={-1}>
      <div className="folio-kicker">行为实验　/　规则模拟</div>
      <h2>广场停电，约定还算数吗？</h2>
      <p>
        Alice 和 Lauren
        已经约好次日见面。我用同一存档跑了三次规则模拟，只改变广场的供电条件。短暂停电和持续停电都触发了改约提议，只有后者得到确认。
      </p>
      <div className="scenario-compare" role="group" aria-label="选择一组赴约记录">
        {paths.map((path) => (
          <button key={path.id} aria-label={path.name} aria-pressed={run === path} onClick={() => choose(path.id)}>
            <span>
              {path.name}
              {path === run && <LuCheck aria-hidden />}
            </span>
            <strong>
              {path.time} · {path.place}
            </strong>
            <small>{descriptions[path.id][1]}</small>
          </button>
        ))}
      </div>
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
        <a href={integration + '#三组跨日赴约'}>三组赴约记录 ↗</a>
      </div>
    </section>
  )
}

const pipeline = [
  ['感知', '广场停电', '广场在次日出发前停电。', '回放记录了场所状态，没有记录每位居民何时、通过什么渠道获知。'],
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
    '对照短暂停电组，提出改约但没有得到确认，最终仍按原约见面。',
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
      <div className="folio-kicker">智能体运行时　/　Agent Harness</div>
      <h2>一次改约，何时真正生效？</h2>
      <p>
        沿着持续停电这一局，查看既有约定如何改变后续行动。居民提出行动后，模拟后端负责校验并执行，再将结果同步给客户端。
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
          <small>持续停电 · {pipeline[stage][0]}</small>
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
        <a href={architecture}>运行时设计 ↗</a>
        <a href="https://github.com/gqy20/TrumanWorld/tree/main/scenarios">场景配置 ↗</a>
        <a href={integration + '#30-人真实请求分流抽查'}>分流记录 ↗</a>
      </div>
    </section>
  )
}

export default function TownStudy() {
  return (
    <>
      <DecisionLab />
      <Harness />
      <Notebook />
      <section className="folio-chapter" id="engineering">
        <div className="folio-kicker">UE5　/　工程实践</div>
        <h2>复用模拟后端，验证客户端</h2>
        <p>
          我把资产导入、构建和实机测试封装为 Python 脚本，调用 UE5
          原生工具，记录失败阶段和输出文件。编程助手可以根据日志修改代码，重跑同一场景。
        </p>
        <div className="bench-pair">
          <div>
            <h3>画面流畅度</h3>
            <strong>18.43 ms</strong>
            <p>
              帧间隔 P95。30 名居民的离线小镇在 RTX 4060 Laptop 上离屏渲染 30 分钟，未录制，720p 中画质，限 60
              FPS。
            </p>
          </div>
          <div>
            <h3>操作响应</h3>
            <strong>1.37 秒</strong>
            <p>
              后端交互至结算的中位耗时。独立测试 12 轮，含 7 轮本地规则、3 轮模型应答和 2 轮回退，最慢一轮为 13.62
              秒。
            </p>
          </div>
        </div>
        <div className="folio-links">
          <a href={integration + '#人物交互-int-020'}>验收数据 ↗</a>
          <a href="https://github.com/gqy20/TrumanWorld/tree/main/tools/unreal">UE5 项目脚本 ↗</a>
        </div>
      </section>
    </>
  )
}
