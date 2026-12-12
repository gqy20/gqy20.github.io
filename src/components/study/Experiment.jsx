import { LuCheck, LuPlus } from 'react-icons/lu'
import './Experiment.css'

// A pair of independent choices. These small examples use no external APIs.
// Repeated identifiers model overlap between channels and between sources.
const trials = {
  trumanworld: {
    question: '一条消息能传给几个人？',
    options: ['邻里转告', '广场广播'],
    groups: [[1, 2, 3], [3, 4, 5, 6]],
    unit: '人收到消息',
  },
  issuelab: {
    question: '空白摘要，先复核哪一篇？',
    options: ['复核 A', '复核 B'],
    groups: [['keep'], ['drop']],
  },
  'article-mcp': {
    question: '两个来源有多少篇不同的论文？',
    options: ['PubMed', 'Crossref'],
    groups: [['a','b','c','d'], ['c','d','e']],
    unit: '篇不同文献',
  },
}

export function simulate(project, mask) {
  const trial = trials[project]
  const enabled = trial.groups.map((_, i) => !!(mask & (1 << i)))
  const entries = trial.groups.flatMap((group, i) => enabled[i] ? group : [])
  const unique = new Set(entries)
  const count = unique.size
  const overlap = entries.length - count
  const result = project === 'issuelab'
    ? [unique.has('keep') && 'A 保留', unique.has('drop') && 'B 排除', count < 2 && (2 - count) + ' 篇待核'].filter(Boolean).join(' · ')
    : count + ' ' + trial.unit + (overlap ? ' · 重叠 ' + overlap : '')
  return { ...trial, enabled, count, result }
}

export function TrialControls({ trial, toggle }) {
  return <div className="trial-switches" role="group" aria-label="模拟条件">
    {trial.options.map((label, i) => <button key={label} type="button"
      aria-pressed={trial.enabled[i]} onClick={() => toggle(i)}>
      {trial.enabled[i] ? <LuCheck aria-hidden /> : <LuPlus aria-hidden />}
      {label}
    </button>)}
  </div>
}

export function TrialPreview({ project, trial, toggle }) {
  return <>
    <div className="bench-copy">
      <small>样例模拟</small>
      <h2 id="sheet-title" tabIndex={-1}>{trial.question}</h2>
    </div>
    <div className={'trial-images steps-' + project}>
      {trial.options.map((name, i) => <button key={name} aria-label={'切换' + name}
        aria-pressed={trial.enabled[i]} onClick={() => toggle(i)}>
        <i style={{ '--column': -100 * (i + 1) + '%' }} aria-hidden />
      </button>)}
    </div>
    <TrialControls trial={trial} toggle={toggle} />
    <output className="trial-result" aria-live="polite">{trial.result}</output>
  </>
}
