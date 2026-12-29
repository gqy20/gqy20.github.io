import { msg } from '../../i18n/lab.js'
import LanguageLink from '../ui/LanguageLink.jsx'
import { useEffect, useState } from 'react'
import { LuBookOpen, LuCheck, LuGithub, LuLayoutGrid, LuLink2, LuSlidersHorizontal, LuTicket } from 'react-icons/lu'
import { SoundButton } from '../Soundscape.jsx'
import { Link } from 'react-router-dom'
import FoldMenu from '../ui/FoldMenu.jsx'
import { projectLabel } from '../../data/portfolio.js'
import { featured } from '../study/featured.js'
import { simulate, TrialControls } from '../study/Experiment.jsx'
import { projectLink } from '../study/links.js'
import { copyText } from '../../utils/clipboard.js'
import { GITHUB_URL } from '../../data/social.js'
import './LabBar.css'

function Conditions({ desk, put, close }) {
  const { project } = desk
  const initial = desk.scene?.project === project ? desk.scene.mask ?? 0 : 0
  const [mask, setMask] = useState(initial)
  const [status, setStatus] = useState('')
  const trial = simulate(project, mask)
  const next = {
    ...desk, scene:{ project, mask, frame:desk.scene?.frame },
    issueNumber:61, personal:false, trail:false, research:false,
    paperId:null, inspect:null,
  }
  const url = projectLink(next)
  return <div className="lab-conditions">
    <strong>{trial.question}</strong>
    <TrialControls trial={trial} toggle={index => { setMask(mask ^ (1 << index)); setStatus('') }} />
    <output aria-live="polite">{trial.result}</output>
    <div>
      <button disabled={mask === initial} onClick={() => { close(); put(next,true) }}>
        {mask === initial ? (mask ? msg('applied') : msg('selectSettings')) : mask ? msg('apply') : msg('resetDefaults')}
      </button>
      <button aria-label={msg('copySimulationLink')} data-tip={msg('copySimulationLink')}
        onClick={async () => setStatus(await copyText(url) ? 'copied' : 'manual')}>
        {status === 'copied' ? <LuCheck /> : <LuLink2 />}
      </button>
    </div>
    {status === 'manual' && <input autoFocus aria-label={msg('copySimulationLinkManually')} readOnly value={url} onFocus={e => e.target.select()} />}
  </div>
}

export default function LabBar({ desk, put, leave, control, label, change, receipt, saveTicket, onLanguageSwitch }) {
  const current = featured.find(item => item.id === desk.project)
  const [shared, setShared] = useState(null)
  const [notice, setNotice] = useState("")
  useEffect(() => {
    if (!notice) return
    const id = setTimeout(() => setNotice(""), 2000)
    return () => clearTimeout(id)
  }, [notice])
  useEffect(() => {
    if (!shared?.ok) return
    const timer = setTimeout(() => setShared(null), 1700)
    return () => clearTimeout(timer)
  }, [shared])
  const url = projectLink(desk)
  const showConditions = desk.inspect == null && !desk.personal && !desk.labParent
  return <header className="lab-header">
    <FoldMenu className="lab-switch" id="lab-projects" label={msg('switchProject') + projectLabel(current.name)}
      trigger={<><current.Icon aria-hidden /><span>{projectLabel(current.name)}</span></>}>
      {close => <>
        {featured.map(({ id, Icon, name, caption }) => (
          <button key={id} type="button" aria-pressed={id === desk.project} onClick={() => { close(); change(id) }}>
            <Icon aria-hidden />
            <span>{projectLabel(name)}<small>{caption}</small></span>
            {id === desk.project && <LuCheck className="lab-current" aria-hidden />}
          </button>
        ))}
        <Link onClick={close} to={'/projects/' + current.name} aria-label={projectLabel(current.name) + msg('projectOverview')}>
          <LuBookOpen aria-hidden /><span>{msg('projectIntro')}</span>
        </Link>
        <Link onClick={close} to="/projects?view=all">
          <LuLayoutGrid aria-hidden /><span>{msg('allProjects')}</span>
        </Link>
      </>}
    </FoldMenu>
    <div className="lab-utilities">
      {!desk.personal && !desk.trail && <button className="save-ticket" aria-label={msg('saveAnExperimentTicket')} data-tip={msg('saveToDrawer')}
        onClick={() => setNotice(saveTicket())}>
        <LuTicket aria-hidden />{receipt && <i aria-label={msg('savedToDrawer')} />}
      </button>}
      {notice && <span className="ticket-notice" role="status">{notice}</span>}
      <LanguageLink onSwitch={onLanguageSwitch} />
      <SoundButton />
      <a className="lab-source" href={GITHUB_URL+'/'+current.name} target="_blank" rel="noreferrer" aria-label={msg('projectSource')} data-tip={msg('projectSource')}><LuGithub /></a>
      <button aria-label={msg('shareThisScene')} data-tip={msg('shareThisScene')} onClick={async () => {
        setShared({ url, ok:await copyText(url) })
      }}>{shared?.url===url && shared.ok ? <LuCheck /> : <LuLink2 />}</button>
      {shared?.url===url && !shared.ok && <input autoFocus readOnly aria-label={msg('copySceneLinkManually')} value={url}
        onBlur={() => setShared(null)} onFocus={e => e.target.select()} />}
      {showConditions && <FoldMenu key={desk.project} className="lab-adjust" id="lab-conditions" label={msg('simulationSettings')} trigger={<LuSlidersHorizontal />}>
        {close => <Conditions desk={desk} put={put} close={close} />}
      </FoldMenu>}
      <button className="lab-exit" ref={control} onClick={leave} aria-label={msg('backTo') + label} aria-keyshortcuts="Escape" data-tip={msg('backTo') + label}>esc</button>
    </div>
  </header>
}
