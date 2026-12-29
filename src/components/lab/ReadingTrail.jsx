import { msg } from '../../i18n/lab.js'
import { useState, useEffect } from 'react'
import { LuPlay, LuPause, LuRotateCcw } from 'react-icons/lu'
import { byId, updated } from './papers.js'
import LabSide from './LabSide.jsx'

// Order by publication. The citation arrow points from the newer work to the older one.
export const readingTrail = [
  ['2005.11401', msg('findEvidenceInDocuments'), msg('retrievalIntro')],
  [
    '2310.08560',
    msg('treatContextAsAWorkspace'),
    msg('contextIntro'),
  ],
  ['2504.19413', msg('connectConversations'), msg('memoryIntro')],
  ['2612.16892', msg('chooseWhatToRetain'), msg('forgetIntro')],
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
          <small>{msg('readingTrailAgentMemory')}</small>
          <button onClick={exit}>{msg('backToGraph')}</button>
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
            aria-label={ended ? msg('restartTrail') : running ? msg('pauseGuide') : msg('resumeGuide')}
            onClick={() => {
              if (ended) setStep(0)
              run(!running)
            }}
          >
            {ended ? <LuRotateCcw /> : running ? <LuPause /> : <LuPlay />}
          </button>
          <input
            aria-label={msg('readingPosition')}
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
          {msg('viewPaper')}
        </button>
        {discuss && <button className="atlas-catalog" onClick={() => { run(false); discuss() }}>{msg('exploreTheMemoryBudgetDebate')}</button>}
        <h3>{msg('citationsOnThisTrail')}</h3>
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
