import blog from '../../data/blog/index.json'
import { useCallback, useRef, useEffect, useMemo } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { featured } from './featured'
import { remember } from './ambience'
import { getRuntimeSupportIssue } from '../../utils/godotRuntime'
import { projectFromSearch, projectSearch } from './links.js'
import { lastVisit, saveVisit } from './visits.js'

// A panel and its replay are history entries. Tabs and individual frames replace
// the current entry, so a single Back always leaves the entire sequence.
export function useDesk() {
  const { pathname, state, search } = useLocation()
  const navigate = useNavigate()
  const inside = pathname === '/study' || (pathname === '/about' && state?.inside === true)
  const base = pathname === '/about' ? (inside ? '/study' : '/') : pathname
  const desk = useMemo(() => {
    if (pathname === '/about') {
      return { panel: 'about', depth: 0, ...state?.desk, section: new URLSearchParams(search).get('section') }
    }
    return state?.desk || projectFromSearch(search)
  }, [pathname, state, search])
  const project = desk?.panel === 'projects' ? desk.project : null
  useEffect(() => { if (project) saveVisit('project', project) }, [project])
  const opener = useRef(null)
  const returnLabel = useRef(desk?.opener)
  const pendingProject = useRef(null)
  const put = useCallback((next, replace = false) => {
    const about = next.panel === 'about'
    const fromAbout = desk?.panel === 'about' && !about
    // Close a project opened from the notebook back to the same notebook page.
    const depth = fromAbout ? 1 : (desk?.depth || 0) + (replace ? 0 : 1)
    const search = next.panel === 'projects' ? projectSearch(next)
      : about && next.section ? '?section=' + next.section : ''
    navigate({ pathname: about ? '/about' : base, search }, {
      replace, state: { ...state, inside, desk: { ...next, depth } },
    })
  }, [navigate, base, state, desk, inside])

  function open(id, book) {
    const el = document.activeElement
    if (!desk) {
      opener.current = el
      returnLabel.current = el?.getAttribute('aria-label')
    }
    const rect = el?.getBoundingClientRect()
    const origin = rect && { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 }
    const previous = lastVisit('project')
    const project = featured.find(p => p.id === (id === 'projects' ? previous : id))
    put({
      book,
      opener: returnLabel.current,
      pick: id === 'coffee' ? Math.floor(Math.random() * blog.posts.length) : undefined,
      panel: project ? 'projects' : id,
      project: project?.id || 'issuelab',
      origin,
    })
  }

  function changeProject(project) {
    if (desk.step != null || desk.trial != null) {
      pendingProject.current = project
      back()
    } else put({ ...desk, project, step: null }, true)
  }

  function selectStep(step) {
    put({ ...desk, step }, desk.step != null)
  }

  function run(id) {
    const issue = getRuntimeSupportIssue()
    if (issue) {
      if (desk) put({ ...desk, issue }, true)
      else open('projects')
      return
    }
    put({ ...desk, run: id })
  }

  const back = useCallback(() => {
    if (desk?.lab && desk.depth === 0 && state?.fromCatalog && desk.inspect == null) {
      navigate(-1)
    } else if (desk?.lab && desk.depth === 0) {
      put({ ...desk, lab: desk.inspect != null, inspect: null }, true)
    } else if (!desk?.lab && (desk?.step != null || desk?.trial != null) && !desk.run && (desk.depth === 0 || desk.fromIntro)) {
      put({ ...desk, step: null, trial: null }, true)
    } else if (desk?.depth === 0 && !state?.fromCatalog) navigate(base, { replace: true })
    else navigate(-1)
  }, [navigate, base, desk, put, state])
  function laboratory(project,research=false,options={}) {
    const target=document.querySelector('.study-sheet[open] .project-intro > :last-child')
    const rect=target?.getBoundingClientRect()
    const frame=rect?.width && rect?.height ? {
      x:(rect.left+rect.width/2)/window.innerWidth, y:(rect.top+rect.height/2)/window.innerHeight,
      width:rect.width/window.innerWidth,height:rect.height/window.innerHeight,
    }:null
    const scene={project,frame,...options}
    put({ ...desk, panel:'projects', project, scene, trail:!!options.trail, issueNumber:options.issue, personal:false, research:research===true, lab:true, inspect:null, labSource:desk?.panel })
  }
  function replayInstead(project) {
    if (desk?.step != null) return back()
    const id = project === 'intro' ? 'issuelab' : project
    if (!desk?.panel) {
      put({ panel: 'projects', project: id, step: 0, fromIntro: true }, !!desk?.run)
      return
    }
    put({ ...desk, run: null, project: id, step: 0 }, true)
  }
  const close = () => {
    const depth = desk.depth + (state?.fromCatalog ? 1 : 0)
    if (depth) navigate(-depth)
    else navigate(base, { replace: true })
  }
  useEffect(() => {
    if (pendingProject.current && desk && desk.step == null && desk.trial == null) {
      const project = pendingProject.current
      pendingProject.current = null
      put({ ...desk, project }, true)
    }
  }, [desk, put])
  const restoreFocus = useCallback(() => {
    const label = returnLabel.current
    const trigger = opener.current
    if (!label && !trigger) return
    const node = trigger?.isConnected ? trigger :
      [...document.querySelectorAll('button[aria-label]')].find(button =>
        button.getAttribute('aria-label') === label && !button.closest('[inert]'))
    node?.focus({ preventScroll: true })
    opener.current = null
    returnLabel.current = null
  }, [])

  function enter() {
    remember('planScroll', window.scrollY)
    navigate('/study', { state: { fromPlan: true } })
  }

  const exit = useCallback(() => {
    if (state?.fromPlan) navigate(-1)
    else navigate('/', { replace: true })
  }, [state?.fromPlan, navigate])

  return { desk, inside, open, back, close, changeProject, selectStep, run, enter, exit, put, replayInstead, restoreFocus, laboratory }
}
