import { carryView } from '../../i18n/handoff.js'
import { convertDecisions } from './decisions.js'
import { msg } from '../../i18n/lab.js'
import { ticketState } from "./ticket.js"
import { latestExperiment } from "../study/visits.js"
import LabBar from "./LabBar.jsx"
import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { lastVisit, saveVisit } from '../study/visits.js'
import { packRemote, restoreRemote } from './remote.js'
import { readWorkspace } from './research.js'
import { readStudy, remember } from '../study/ambience.js'
import Discussion from './Discussion.jsx'
import { byId } from './papers.js'
import Town from './Town.jsx'
import Library from './Library.jsx'
import Review from './Review.jsx'
import './Laboratory.css'
import './Library.css'
import './Interaction.css'
import './Discussion.css'

const sections = { trumanworld: msg('town'), issuelab: msg('workspace'), 'article-mcp': msg('graph') }

export default function Laboratory({ navigation }) {
  const { desk, put, back } = navigation
  const project = desk.project
  const dialog = useRef(null)
  const closing = useRef(null)
  function transition(reverse) {
    const frame = desk.scene?.frame
    const node = dialog.current
    if (!frame || !node?.animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches)
      return null
    const x = Math.max(0, Math.min(1, frame.x))
    const y = Math.max(0, Math.min(1, frame.y))
    const w = Math.min(frame.width, 0.6) / 2,
      h = Math.min(frame.height, 0.55) / 2
    const inset = [y - h, 1 - x - w, 1 - y - h, x - w].map((v) => Math.max(v, 0) * 100 + '%').join(' ')
    const frames = [
      { clipPath: 'inset(' + inset + ' round 24px)', opacity: 0.35 },
      { clipPath: 'inset(0% 0% 0% 0% round 0px)', opacity: 1 },
    ]
    return node.animate(reverse ? frames.reverse() : frames, {
      duration: reverse ? 155 : 190,
      easing: reverse ? 'ease-in' : 'cubic-bezier(.18,.77,.24,1)',
      fill: 'both',
    })
  }
  const control = useRef(null)
  const previousFocus = useRef(null)
  const pendingTab = useRef(null)
  const mounted = useRef(new Set())
  useLayoutEffect(() => {
    mounted.current.add(project)
  }, [project])
  const visited = (id) => project === id || mounted.current.has(id)
  const [remote, setRemote] = useState(() => {
    try {
      return restoreRemote(JSON.parse(lastVisit('sources')))
    } catch {
      return []
    }
  })
  const index = useMemo(() => new Map([...byId, ...remote.map((p) => [p.id, p])]), [remote])
  const [workspace] = useState(readWorkspace)
  const [storageError, setStorageError] = useState(false)
  const [queue, setQueue] = useState(() => restoreIds('queue', index, workspace))
  const [batch, setBatch] = useState(() => restoreIds('batch', index, workspace))
  const scene = desk.scene
  const personal = desk.personal && batch.length > 0
  const [decisions, setDecisions] = useState(() => convertDecisions(workspace?.decisions ?? readStudy('review', {})))
  const [mode, setMode] = useState(() =>
    (workspace?.mode ?? readStudy('review-mode')) === 'solo' ? 'solo' : 'cross',
  )
  const [receipt, setReceipt] = useState('')
  const capture = useRef(null)
  function onLanguageSwitch(href) {
    if (personal || desk.trail) return
    const resume = ticketState(project, capture.current?.())
    if (!resume) return
    const resident = project === 'trumanworld' ? desk.inspect : undefined
    carryView(href, 'lab', { project, resident, resume })
  }
  function saveTicket() {
    const value = capture.current?.()
    const resume = ticketState(project, value)
    if (!resume) return msg('chooseSomethingToSaveFirst')
    const text = value.text
    if (!saveVisit("experiment", JSON.stringify({ project, text, resume }))) return msg('saveTicketError')
    setReceipt(text)
    return msg('ticketSavedToDrawer')
  }
  const detail = desk.inspect != null
  const landing = desk.labParent && (!detail || desk.paperLanding)
  const target = detail
    ? sections[project]
    : desk.labSource === 'about'
      ? msg('notebook')
      : desk.labSource === 'drawer'
        ? msg('drawer')
        : msg('project')

  useLayoutEffect(() => {
    remember('queue', queue)
    remember('batch', batch)
    remember('review', decisions)
    remember('review-mode', mode)
    setStorageError(!saveVisit('workspace', JSON.stringify({ queue, batch, decisions, mode })))
  }, [queue, batch, decisions, mode])

  useLayoutEffect(() => {
    const node = dialog.current
    node.showModal()
    node.focus({ preventScroll: true })
    const entering = transition(false)
    if (entering) entering.onfinish = () => entering.cancel()
    return () => {
      entering?.cancel()
      closing.current?.cancel()
      node.close()
    }
  }, [])
  useLayoutEffect(() => {
    if (detail) {
      control.current.focus({ preventScroll: true })
    } else if (previousFocus.current?.isConnected && !previousFocus.current.closest('[hidden]')) {
      previousFocus.current.focus({ preventScroll: true })
      previousFocus.current = null
    }
  }, [detail])
  function select(id) {
    if (id == null) {
      if (!detail) return
      previousFocus.current = null
      if (desk.paperLanding) put({ ...desk, inspect: null, paperLanding: false }, true)
      else back()
      return
    }
    if (!detail) previousFocus.current = document.activeElement
    put({ ...desk, inspect: id }, detail)
  }
  const launched = useRef(false)
  useLayoutEffect(() => {
    if (launched.current) return
    launched.current = true
    if (!detail && scene?.project === project) {
      const id = scene.resident
      if (scene.resume?.paper && index.has(scene.resume.paper)) select(scene.resume.paper)
      if (id != null) select(id)
    }
  }, [])
  useLayoutEffect(() => {
    if (detail || !pendingTab.current) return
    const id = pendingTab.current
    pendingTab.current = null
    if (id === desk.labParent) back()
    else put({ ...desk, project: id, inspect: null, paperId: null, paperLanding: false }, true)
  }, [detail, desk, put, back])
  function change(id, handoff = false, paperId = null) {
    if (id === project) return
    previousFocus.current = null
    // Tabs share a history entry. Sending work between projects is a real
    // handoff: Back should reopen the original selection and zoom level.
    if (id === desk.labParent && landing && !(handoff && id === 'issuelab')) return back()
    if (handoff) {
      const paperLanding = id === 'article-mcp' && !!paperId
      put({
        ...desk,
        project: id,
        inspect: paperLanding ? paperId : null,
        labParent: project,
        personal: id === 'issuelab',
        paperId,
        paperLanding,
      })
    } else if (detail && !desk.paperLanding) {
      pendingTab.current = id
      back()
    } else put({ ...desk, project: id, inspect: null, paperId: null, paperLanding: false }, true)
  }
  function record(text, summary) {
    if (latestExperiment()?.resume) return
    const entry = { project, text, summary }
    if (saveVisit('experiment', JSON.stringify(entry))) setReceipt(text)
  }
  function sendToReview() {
    const ids = queue.slice()

    record(msg('selectForReview', { count: ids.length }), { submitted: ids.length })
    setBatch(ids)
    change('issuelab', true)
  }
  const showDiscussion = () => put({ ...desk, personal: false, inspect: null }, true)
  function leave() {
    if (closing.current) return
    const animation = !detail && !desk.labParent && transition(true)
    if (!animation) return back()
    closing.current = animation
    animation.onfinish = back
  }
  const shared = { capture, select, inspect: desk.inspect, record, back: leave }
  return (
    <dialog
      className="laboratory"
      data-framed={!!desk.scene?.frame}
      aria-label={msg('agentLab')}
      ref={dialog}
      onCancel={(event) => {
        event.preventDefault()
        event.stopPropagation()
        leave()
      }}
    >
      <LabBar {...{ desk, put, control, leave, change, receipt, saveTicket, onLanguageSwitch }} label={landing ? sections[desk.labParent] : target} />
      {storageError && (
        <small className="lab-warning" role="alert">
          {msg('storageWarning')}
        </small>
      )}
      <div className="lab-room" key={"trumanworld:" + (scene?.project === "trumanworld" ? scene.mask ?? "" : "")} hidden={project !== "trumanworld"}>
        {visited('trumanworld') && (
          <Town
            {...shared}
            scene={scene?.project === 'trumanworld' ? scene : null}
            active={project === 'trumanworld'}
            paper={byId.get(desk.paperId)}
            readPaper={() => change('article-mcp', true, '2609.32297')}
            inspect={project === 'trumanworld' ? desk.inspect : null}
          />
        )}
      </div>
      <div className="lab-room" key={"issuelab:" + (scene?.project === "issuelab" ? scene.mask ?? "" : "")} hidden={project !== "issuelab"}>
        {visited('issuelab') &&
          (personal ? (
            <Review
              {...shared}
              items={batch.map((id) => index.get(id))}
              mode={mode}
              setMode={setMode}
              decisions={decisions}
              discussion={showDiscussion}
              browse={() => change('article-mcp', true)}
              update={(id, patch) =>
                setDecisions((prev) => ({
                  ...prev,
                  [id]: { ...prev[id], ...patch },
                }))
              }
            />
          ) : (
            <Discussion
              capture={capture}
              exploreTown={() => put({ ...desk, project:"trumanworld", inspect:null, labParent:project, scene:{project:"trumanworld",event:"coffee"} })}
              visible={project === 'issuelab'}
              number={desk.issueNumber || 61}
              choose={(issueNumber) => put({ ...desk, issueNumber }, true)}
              scene={scene}
              back={leave}
              browse={() => change('article-mcp', true)}
              review={batch.length ? () => put({ ...desk, personal: true }, true) : null}
            />
          ))}
      </div>
      <div className="lab-room" key={"article-mcp:" + (scene?.project === "article-mcp" ? scene.mask ?? "" : "")} hidden={project !== "article-mcp"}>
        {visited('article-mcp') && (
          <Library
            discuss={() => put({ ...desk, project:"issuelab", personal:false, inspect:null, issueNumber:61, labParent:project })}
            trail={desk.trail}
            onTrail={(trail) => put({ ...desk, trail }, true)}
            scene={scene?.project === 'article-mcp' ? scene : null}
            reviewMode={mode}
            restore={({ workspace, remote }) => {
              setRemote(remote)
              setQueue(workspace.queue)
              setBatch(workspace.batch)
              setDecisions(convertDecisions(workspace.decisions))
              setMode(workspace.mode)
            }}
            startSaved={desk.research}
            changeView={(research) => put({ ...desk, research }, true)}
            decisions={decisions}
            batch={batch}
            resume={() => {
              change('issuelab', true)
            }}
            index={index}
            rememberSource={(p) => {
              if (!p.remote || index.has(p.id)) return true
              const next = [...remote, p]
              setRemote(next)
              return saveVisit('sources', JSON.stringify(packRemote(next)))
            }}
            active={project === 'article-mcp'}
            town={(id) => change('trumanworld', true, id)}
            {...shared}
            inspect={project === 'article-mcp' ? desk.inspect : null}
            queue={queue}
            add={(id) =>
              setQueue((old) => (old.includes(id) ? old.filter((key) => key !== id) : [...old, id]))
            }
            review={sendToReview}
          />
        )}
      </div>
    </dialog>
  )
}

function restoreIds(key, index, workspace) {
  const saved = workspace?.[key] ?? readStudy(key)
  return Array.isArray(saved) ? [...new Set(saved.filter((id) => index.has(id)))] : []
}
