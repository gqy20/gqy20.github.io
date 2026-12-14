import { ticketState } from "../lab/ticket.js"
// Local state for the study. No page-by-page history is recorded.
export function lastVisit(kind) {
  try { return window.localStorage.getItem('gqy20:last-' + kind) }
  catch { return null }
}

export function saveVisit(kind, value) {
  try { window.localStorage.setItem('gqy20:last-' + kind, value); return true }
  catch { return false }
}

export function savedProgress(slug) {
  try {
    const mark = JSON.parse(lastVisit('reading'))
    if (mark?.slug === slug && Number.isInteger(mark.index) && mark.index >= 0 &&
      Number.isFinite(mark.fraction) && mark.fraction >= 0 && mark.fraction <= 1 &&
      Number.isInteger(mark.percent) && mark.percent > 0 && mark.percent < 100) return mark
  } catch { /* Ignore old or incomplete data. */ }
  return null
}

// Keep a single receipt, without a browsing log or any search terms.
export function latestExperiment() {
  try {
    const entry = JSON.parse(lastVisit('experiment'))
    if (['trumanworld', 'issuelab', 'article-mcp'].includes(entry?.project) &&
      typeof entry.text === "string") {
      if (!entry.resume) return entry
      const resume = ticketState(entry.project, entry.resume)
      if (resume) return { project:entry.project, text:entry.text, resume }
    }
  } catch { /* Optional storage. */ }
  return null
}
