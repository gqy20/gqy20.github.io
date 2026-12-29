import { threads } from './discussions.js'
import { interventions, timeLabel } from './town.js'
import { msg as townText } from '../../i18n/town.js'
import { msg } from '../../i18n/lab.js'

// Reconstruct site-generated captions from IDs and counts. Old records still
// carry their original text. Personal annotations never pass through this code.
export function ticketLabel({ project, resume, summary, text }) {
  if (project === 'trumanworld' && (resume || summary?.event)) {
    const tick = resume?.tick ?? summary.tick
    const event = resume?.events.findLast(entry => entry.tick <= tick)?.kind ?? summary?.event
    const label = interventions[event]?.text
    if (label) return timeLabel(tick) + ' · ' + label
    return timeLabel(tick) + ' · ' + townText('townSchedule')
  }
  if (project === 'issuelab' && resume) {
    const thread = threads.find(t => t.number === resume.issue)
    return '#' + resume.issue + ' · ' + (thread?.voices[resume.voice]?.title || msg('discussionSummary'))
  }
  if (Number.isInteger(summary?.total) && Number.isInteger(summary.kept))
    return msg('reviewReport', { total: summary.total, kept: summary.kept })
  if (Number.isInteger(summary?.submitted)) return msg('selectForReview', { count: summary.submitted })
  return text
}
