import { featured } from './featured.js'

export function projectFromSearch(search) {
  const params = new URLSearchParams(search)
  const id = params.get('project')
  if (!featured.some(project => project.id === id)) return null
  const step = params.get('step')
  return {
    panel: 'projects', project: id, depth: 0,
    step: /^[1-4]$/.test(step) ? Number(step) - 1 : null,
  }
}

export function projectSearch({ project, step }) {
  const params = new URLSearchParams({ project })
  if (step != null) params.set('step', String(step + 1))
  return '?' + params.toString()
}

export function projectLink(desk) {
  const url = new URL(window.location.href)
  url.searchParams.delete('run')
  url.hash = '/study' + projectSearch(desk)
  return url.href
}
