import { featured } from './featured.js'

export function projectFromSearch(search) {
  const params = new URLSearchParams(search)
  const id = params.get('project')
  if (!featured.some((project) => project.id === id)) return null
  const step = params.get('step')
  if (params.get('lab') === '1') {
    const desk = { panel: 'projects', project: id, lab: true, depth: 0 }
    if (/^[0-3]$/.test(params.get('trial')))
      desk.scene = { project: id, mask: Number(params.get('trial')) }
    if (id === 'trumanworld' && ['coffee', 'closed', 'music', 'rain'].includes(params.get('event')))
      desk.scene = { project: id, event: params.get('event') }
    if (id === 'issuelab') {
      if (params.get('issue') === '188') desk.issueNumber = 188
      if (params.get('view') === 'review') desk.personal = true
    }
    if(id==='article-mcp' && params.get('tour')==='memory')desk.trail=true
    if (id === 'article-mcp' && params.get('view') === 'saved') desk.research = true
    const paper = params.get('paper')
    if (id === 'article-mcp' && validPaper(paper)) desk.inspect = paper
    return desk
  }
  const trial = params.get('trial')
  if (/^[0-3]$/.test(trial)) return { panel: 'projects', project: id, trial: Number(trial), depth: 0 }
  return {
    panel: 'projects',
    project: id,
    depth: 0,
    step: /^[1-4]$/.test(step) ? Number(step) - 1 : null,
  }
}

const validPaper = (value) =>
  typeof value === 'string' && /^(?:[0-9]{4}[.][0-9]{4,5}|W[0-9]{1,16})$/.test(value)

export function projectSearch({
  project,
  step,
  trial,
  lab,
  inspect,
  research,
  scene,
  issueNumber,
  personal,
  trail,
}) {
  const params = new URLSearchParams({ project })
  if (lab) {
    params.set('lab', '1')
    if(project==='article-mcp' && trail)params.set('tour','memory')
    if (project === 'issuelab') {
      if (personal) params.set('view', 'review')
      else if (issueNumber === 188) params.set('issue', '188')
    }
    if (scene?.project === project && scene.mask != null) params.set('trial', String(scene.mask))
    if (scene?.project === project && scene.event) params.set('event', scene.event)
    if (project === 'article-mcp' && research) params.set('view', 'saved')
    if (project === 'article-mcp' && validPaper(inspect)) params.set('paper', inspect)
  } else if (trial != null) params.set('trial', String(trial))
  else if (step != null) params.set('step', String(step + 1))
  return '?' + params.toString()
}

export function projectLink(desk) {
  const url = new URL(window.location.href)
  url.searchParams.delete('run')
  url.hash = '/study' + projectSearch(desk)
  return url.href
}
