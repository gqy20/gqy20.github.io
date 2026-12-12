import { featured } from './featured.js'

export function projectFromSearch(search) {
  const params = new URLSearchParams(search)
  const id = params.get('project')
  if (!featured.some(project => project.id === id)) return null
  const step = params.get('step')
  if (params.get('lab') === '1') return { panel: 'projects', project: id, lab: true, depth: 0 }
  const trial = params.get('trial')
  if (/^[0-3]$/.test(trial)) return { panel: 'projects', project: id, trial: Number(trial), depth: 0 }
  return {
    panel: 'projects', project: id, depth: 0,
    step: /^[1-4]$/.test(step) ? Number(step) - 1 : null,
  }
}

export function projectSearch({ project, step, trial, lab }) {
  const params = new URLSearchParams({ project })
  if (lab) params.set('lab', '1')
  else if (trial != null) params.set('trial', String(trial))
  else if (step != null) params.set('step', String(step + 1))
  return '?' + params.toString()
}

export function projectLink(desk) {
  const url = new URL(window.location.href)
  url.searchParams.delete('run')
  url.hash = '/study' + projectSearch(desk)
  return url.href
}
