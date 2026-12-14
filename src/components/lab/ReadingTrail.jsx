import { useState, useEffect } from 'react'
import { LuPlay, LuPause, LuRotateCcw } from 'react-icons/lu'
import { byId, updated } from './papers.js'
import LabSide from './LabSide.jsx'

// Order by publication. The citation arrow points from the newer work to the older one.
export const readingTrail = [
  ['2005.11401', '从文档中寻找证据', '模型不必记住所有事实。先检索相关段落，再把证据交给生成模型。'],
  [
    '2310.08560',
    '把上下文当作工作空间',
    '对话超过上下文容量后，哪些信息应该留在眼前，哪些可以暂时移出？',
  ],
  ['2504.19413', '把多次对话连起来', '让系统从对话中抽取和合并事实，再根据问题决定哪些记忆值得取回。'],
  ['2612.16892', '决定哪些信息可以留下', '当用户要求遗忘某条信息时，怎样验证这条记忆不再影响回答？'],
].map(([id, title, body]) => ({ paper: byId.get(id), title, body }))

export default function ReadingTrail({ discuss, active, step, setStep, open, exit }) {
  const [play, run] = useState(
    () => step === 0 && !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  const ended = step === readingTrail.length - 1
  const running = play && active && !ended
  useEffect(() => {
    if (!running) return
    const id = setInterval(() => {
      if (!document.hidden) setStep((s) => Math.min(s + 1, readingTrail.length - 1))
    }, 6500)
    return () => clearInterval(id)
  }, [running, step, setStep])
  const { paper, title, body } = readingTrail[step]
  function jump(i) {
    run(false)
    setStep(i)
  }
  return (
    <div className="lab-workspace research reading-trail">
      <div className="lab-stage">
        <div className="trail-head">
          <small>阅读路径 · 智能体记忆</small>
          <button onClick={exit}>返回图谱</button>
        </div>
        <div className="trail-body">
          <div className="trail-caption" key={step}>
            <small>
              {paper.year}　/　{paper.name}
            </small>
            <h2>{title}</h2>
          </div>
          <div className="trail-path">
            {readingTrail.map(({ paper: p }, i) => (
              <button key={p.id} data-past={i < step} aria-pressed={i === step} onClick={() => jump(i)}>
                <i>{p.year}</i>
                <b>{p.name}</b>
              </button>
            ))}
          </div>
          <p key={paper.id}>{body}</p>
        </div>
        <div className="sim-time">
          <button
            aria-label={ended ? '重读路径' : running ? '暂停导读' : '继续导读'}
            onClick={() => {
              if (ended) setStep(0)
              run(!running)
            }}
          >
            {ended ? <LuRotateCcw /> : running ? <LuPause /> : <LuPlay />}
          </button>
          <input
            aria-label="阅读位置"
            type="range"
            min="0"
            max={readingTrail.length - 1}
            value={step}
            onChange={(e) => jump(Number(e.target.value))}
          />
          <span>
            {step + 1} / {readingTrail.length}
          </span>
        </div>
      </div>
      <LabSide back={exit} detail={false}>
        <small>arXiv · {paper.id}</small>
        <h2>{paper.name}</h2>
        <p lang="en">{paper.title}</p>
        <button className="lab-primary" onClick={() => open(paper.id)}>
          查看论文
        </button>
        {discuss && <button className="atlas-catalog" onClick={() => { run(false); discuss() }}>核对记忆预算的争议</button>}
        <h3>路径中的引用</h3>
        {readingTrail.slice(1).map(({ paper: p }, i) => {
          const older = readingTrail[i].paper
          return (
            p.refs.includes(older.id) && (
              <button
                className="atlas-catalog"
                aria-pressed={step === i + 1}
                key={p.id}
                onClick={() => jump(i + 1)}
              >
                {p.name} → {older.name}
              </button>
            )
          )
        })}
        <small>OpenAlex · {updated}</small>
      </LabSide>
    </div>
  )
}
