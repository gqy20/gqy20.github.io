import { useLayoutEffect, useRef, useState } from 'react'
import { LuTicket } from 'react-icons/lu'
import BackControl from '../ui/BackControl.jsx'
import { featured } from '../study/featured.js'
import { saveVisit } from '../study/visits.js'
import { readStudy, remember } from '../study/ambience.js'
import { catalog, byId, sample } from './papers.js'
import Town from './Town.jsx'
import Library from './Library.jsx'
import Review from './Review.jsx'
import './Laboratory.css'
import './Library.css'

const sections = { trumanworld: '小镇', issuelab: '工作台', 'article-mcp': '图谱' }

export default function Laboratory({ navigation, fromRun }) {
  const { desk, put, back } = navigation
  const project = desk.project
  const dialog = useRef(null)
  const control = useRef(null)
  const previousFocus = useRef(null)
  const pendingTab = useRef(null)
  const mounted = useRef(new Set())
  useLayoutEffect(() => {
    mounted.current.add(project)
  }, [project])
  const visited = (id) => project === id || mounted.current.has(id)
  const [queue, setQueue] = useState(() => restoreIds('queue'))
  const [batch, setBatch] = useState(() => restoreIds('batch'))
  const [decisions, setDecisions] = useState(() => readStudy('review', {}))
  const [mode, setMode] = useState(() => (readStudy('review-mode') === 'solo' ? 'solo' : 'cross'))
  const [receipt, setReceipt] = useState('')
  const detail = desk.inspect != null
  const landing = desk.labParent && (!detail || desk.paperLanding)
  const target = detail
    ? sections[project]
    : fromRun
      ? '演示'
      : desk.labSource === 'drawer'
        ? '抽屉'
        : desk.trial != null
          ? '模拟'
          : '项目'

  useLayoutEffect(() => {
    remember('queue', queue)
    remember('batch', batch)
    remember('review', decisions)
    remember('review-mode', mode)
  }, [queue, batch, decisions, mode])

  useLayoutEffect(() => {
    const node = dialog.current
    node.showModal()
    node.focus({ preventScroll: true })
    return () => node.close()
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
    if (!detail) previousFocus.current = document.activeElement
    put({ ...desk, inspect: id }, detail)
  }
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
    if (id === desk.labParent && landing) return back()
    if (handoff) {
      const paperLanding = id === 'article-mcp' && !!paperId
      put({
        ...desk,
        project: id,
        inspect: paperLanding ? paperId : null,
        labParent: project,
        paperId,
        paperLanding,
      })
    } else if (detail && !desk.paperLanding) {
      pendingTab.current = id
      back()
    } else put({ ...desk, project: id, inspect: null, paperId: null, paperLanding: false }, true)
  }
  function record(text) {
    const entry = { project, text }
    if (saveVisit('experiment', JSON.stringify(entry))) setReceipt(text)
  }
  function sendToReview() {
    const ids = queue.slice()
    record('送审 ' + ids.length + ' 篇文献')
    setBatch(ids)
    setDecisions((prev) => Object.fromEntries(ids.filter((id) => prev[id]).map((id) => [id, prev[id]])))
    change('issuelab', true)
  }
  function reset() {
    setBatch([])
    setDecisions({})
    setReceipt('')
  }
  const shared = { select, inspect: desk.inspect, record }
  return (
    <dialog
      className="laboratory"
      aria-label="智能体实验室"
      ref={dialog}
      onCancel={(event) => {
        event.preventDefault()
        event.stopPropagation()
        back()
      }}
    >
      <header className="lab-header">
        <BackControl label={landing ? sections[desk.labParent] : target} ref={control} onClick={back} />
        <nav aria-label="实验室">
          {featured.map(({ id, Icon, name }) => (
            <button
              key={id}
              aria-label={name}
              title={name}
              aria-pressed={project === id}
              onClick={() => change(id)}
            >
              <Icon />
              <span>{name}</span>
            </button>
          ))}
        </nav>
        <span className="lab-badge" title={receipt || '本地模拟'}>
          {receipt ? <LuTicket aria-label="已存入抽屉" /> : 'LAB'}
        </span>
      </header>
      <div className="lab-room" hidden={project !== 'trumanworld'}>
        {visited('trumanworld') && (
          <Town
            {...shared}
            active={project === 'trumanworld'}
            paper={byId.get(desk.paperId)}
            readPaper={() => change('article-mcp', true, '2609.32297')}
            inspect={project === 'trumanworld' ? desk.inspect : null}
          />
        )}
      </div>
      <div className="lab-room" hidden={project !== 'issuelab'}>
        {visited('issuelab') && (
          <Review
            {...shared}
            items={batch.length ? catalog.filter((p) => batch.includes(p.id)) : sample}
            mode={mode}
            setMode={setMode}
            decisions={decisions}
            reset={reset}
            browse={() => change('article-mcp', true)}
            update={(id, patch) =>
              setDecisions((prev) => ({ ...prev, [id]: { ...prev[id], ...patch } }))
            }
          />
        )}
      </div>
      <div className="lab-room" hidden={project !== 'article-mcp'}>
        {visited('article-mcp') && (
          <Library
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

function restoreIds(key) {
  const saved = readStudy(key)
  return Array.isArray(saved) ? catalog.filter((p) => saved.includes(p.id)).map((p) => p.id) : []
}
