import { msg } from '../../i18n/study.js'
import { LuCheck, LuPlus } from 'react-icons/lu'

// A pair of independent choices. These small examples use no external APIs.
// Repeated identifiers model overlap between channels and between sources.
const trials = {
  trumanworld: {
    question: msg('coffeeTrial'),
    options: [msg('wordOfMouth'), msg('townBroadcast')],
    groups: [[1, 2, 3], [3, 4, 5, 6]],
    unit: msg('residentsReached'),
  },
  issuelab: {
    question: msg('reviewTrial'),
    options: [msg('supportive'), msg('critical')],
    groups: [['reviewer_a'], ['reviewer_b']],
  },
  'article-mcp': {
    question: msg('papersTrial'),
    options: ['PubMed', 'Crossref'],
    groups: [['2304.03442','2310.08560','2402.17753','2504.19413'], ['2402.17753','2504.19413','2612.16892']],
    unit: msg('uniquePapers'),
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
    ? (count ? count + msg('reviewerCount', { count }) : msg('chooseReviewers'))
    : count + ' ' + trial.unit + (overlap ? msg('overlap') + overlap : '')
  return { ...trial, enabled, count, result, ids:[...unique] }
}

export function TrialControls({ trial, toggle }) {
  return <div className="trial-switches" role="group" aria-label={msg('simulationSettings')}>
    {trial.options.map((label, i) => <button key={label} type="button"
      aria-pressed={trial.enabled[i]} onClick={() => toggle(i)}>
      {trial.enabled[i] ? <LuCheck aria-hidden /> : <LuPlus aria-hidden />}
      {label}
    </button>)}
  </div>
}
