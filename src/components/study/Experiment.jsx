import { LuCheck, LuPlus } from 'react-icons/lu'
import './Experiment.css'

// A pair of independent choices. These small examples use no external APIs.
// Repeated identifiers model overlap between channels and between sources.
const trials = {
  trumanworld: {
    question: '咖啡免费的消息能传给几个人？',
    options: ['邻里转告', '广场广播'],
    groups: [[1, 2, 3], [3, 4, 5, 6]],
    unit: '人收到消息',
  },
  issuelab: {
    question: '邀请谁参与 BudgetMem 的讨论？',
    options: ['正向评审', '批判评审'],
    groups: [['reviewer_a'], ['reviewer_b']],
  },
  'article-mcp': {
    question: '两个来源有多少篇不同的论文？',
    options: ['PubMed', 'Crossref'],
    groups: [['2304.03442','2310.08560','2402.17753','2504.19413'], ['2402.17753','2504.19413','2612.16892']],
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
    ? (count ? count + ' 位评审参与' : '选择评审角色')
    : count + ' ' + trial.unit + (overlap ? ' · 重叠 ' + overlap : '')
  return { ...trial, enabled, count, result, ids:[...unique] }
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

export function townFrame(step) {
  return {tick:[5,7,11,15][step],events:[{kind:'coffee',tick:5}]}
}
