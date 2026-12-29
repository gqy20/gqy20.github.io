import { msg } from '../../i18n/discussions.js'
import stats from './threads.json'
// Curated paraphrases of public comments. These are snapshots, not live replies.
const base = 'https://github.com/gqy20/IssueLab/issues/'
export const threads = [
  {
    number: 61,
    summary: msg('budgetSummary'),
    contrast: [1, 2, 3],
    title: msg('whatShouldOneMemoryCost'),
    topic: 'BudgetMem',
    lead: msg('budgetQuestion'),
    voices: [
      [
        'moderator',
        msg('moderator'),
        msg('invitePeerReview'),
        msg('budgetModerator'),
        3863729111,
      ],
      [
        'reviewer_a',
        msg('supportiveReviewer'),
        msg('allocateMemoryOnDemand'),
        msg('budgetSupport'),
        3863731335,
      ],
      [
        'reviewer_b',
        msg('criticalReviewer'),
        msg('whyExactlyThreeTiers'),
        msg('budgetCritique'),
        3863855231,
      ],
      [
        'gqy22',
        msg('researchPersona'),
        msg('engineeringQuestion'),
        msg('budgetPersona'),
        3863995225,
      ],
    ],
    prompt: msg('budgetFollowup'),
  },
  {
    number: 188,
    summary: msg('pubmedSummary'),
    contrast: [1, 3],
    title: msg('pubmedTitle'),
    topic: msg('pubmedDigest'),
    lead: msg('pubmedQuestion'),
    voices: [
      [
        'moderator',
        msg('moderator'),
        msg('deferFullReview'),
        msg('pubmedModerator'),
        4642240772,
      ],
      [
        'pubmed_observer',
        msg('crossCheck'),
        msg('pubmedRelevance'),
        msg('pubmedCheck'),
        4701168292,
      ],
      [
        'observer',
        msg('observer'),
        msg('stopRepeatReviews'),
        msg('pubmedObserver'),
        4701174382,
      ],
      [
        'pubmed_observer',
        msg('followUpAnalysis'),
        msg('pubmedSecondOpinion'),
        msg('pubmedFollowup'),
        4701177834,
      ],
    ],
    prompt: msg('pubmedPrompt'),
  },
].map((t) => ({
  ...t,
  url: base + t.number,
  stats: stats[t.number],
  voices: t.voices.map(([agent, role, title, body, comment]) => ({
    agent,
    role,
    title,
    body,
    ...stats[t.number].comments[comment],
    link: base + t.number + '#issuecomment-' + comment,
  })),
}))

export function issueDraft(thread, chosen, question) {
  const selected = thread.voices.filter((v) => chosen.includes(v.link))
  const roles = [...new Set(selected.map((v) => '@' + v.agent))]
  return [
    question.trim(),
    ...selected.map((v) => '- [' + v.role + '](' + v.link + ') ' + v.title),
    msg('participants', { names: roles.join(' ') }),
  ].join('\n\n')
}
