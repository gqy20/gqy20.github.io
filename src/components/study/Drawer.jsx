import { msg } from '../../i18n/study.js'
import { useEffect, useState } from 'react'
import { LuSunrise, LuSun, LuSunset, LuCloudRain, LuRotateCw, LuCheck } from 'react-icons/lu'
import { scenes } from './ambience.js'
import { lastVisit, latestExperiment, saveVisit } from './visits.js'
import { featured } from './featured.js'
import './Drawer.css'

const cards = {
  day: { Icon: LuSunrise, line: msg('morningCard') },
  noon: { Icon: LuSun, line: msg('noonCard') },
  dusk: { Icon: LuSunset, line: msg('duskCard') },
  night: { Icon: LuCloudRain, line: msg('nightCard') },
}

export function getStamps() {
  try {
    const saved = JSON.parse(lastVisit('stamps'))
    return Object.fromEntries(Object.keys(cards)
      .filter(key => typeof saved?.[key] === 'string' && /^\d{4}\.\d{2}\.\d{2}$/.test(saved[key]))
      .map(key => [key, saved[key]]))
  } catch { return {} }
}

function today() {
  const now = new Date()
  return [now.getFullYear(), now.getMonth() + 1, now.getDate()].map(n => String(n).padStart(2, '0')).join('.')
}

export default function Drawer({ ambience, close, openLab }) {
  const [receipt, setReceipt] = useState(latestExperiment)
  const [caption, setCaption] = useState('')
  useEffect(() => {
    if (!receipt) return
    let active = true
    import('../lab/ticketLabel.js').then(({ ticketLabel }) => {
      if (active) setCaption(ticketLabel(receipt))
    }).catch(() => { /* Old tickets remain readable offline. */ })
    return () => { active = false }
  }, [receipt])
  useEffect(() => {
    if (!receipt?.resume?.paper) return
    import("../lab/papers.js").then(({byId}) => {
      if (!byId.has(receipt.resume.paper)) setReceipt(null)
    }).catch(() => setReceipt(null))
  }, [receipt])
  function clearTicket() {
    if (saveVisit("experiment", "")) setReceipt(null)
  }
  const [selected, setSelected] = useState(ambience.scene)
  const [stamps, setStamps] = useState(getStamps)
  const [flipped, flip] = useState(false)
  const [localOnly, setLocalOnly] = useState(false)
  const date = stamps[selected]
  const { Icon, line } = cards[selected]
  const current = ambience.scene === selected

  function collect() {
    const next = { ...stamps, [selected]: today() }
    setStamps(next)
    saveVisit('photo', selected)
    setLocalOnly(!saveVisit('stamps', JSON.stringify(next)))
    flip(true)
  }

  return <div className="sheet-scroll drawer-tray">
    <div className="drawer-sleeve">
      <h2 id="sheet-title" tabIndex={-1}>{msg('postcards')}</h2>
      <div className="drawer-choices" role="group" aria-label={msg('timeOfDay')}>
        {Object.keys(cards).map(key =>
          <button type="button" key={key} aria-pressed={key === selected} onClick={() => {
            setSelected(key)
            flip(false)
          }}>
            <img src={'/study/preview/' + key + '.webp'} alt="" onError={e => { e.currentTarget.hidden = true }} />
            {scenes[key]}{stamps[key] && <LuCheck aria-label={msg('stamped')} />}
          </button>)}
      </div>
      <small role="status">{localOnly ? msg('temporaryStamp') : Object.keys(stamps).length === 4
        ? msg('aFullDayAllFour') : msg('collected') + Object.keys(stamps).length + ' / 4'}</small>
      {openLab && <button className="drawer-ticket" onClick={()=>openLab('article-mcp',true)}><strong>{msg('researchDesk')}</strong><span>{msg('savedPapersNotesReview')}</span></button>}
      {receipt && openLab && <button className="drawer-ticket" data-lab onClick={()=>openLab(receipt.project, false, receipt.resume ? { resume:receipt.resume, issue:receipt.resume.issue, mask:receipt.resume.mask } : {})}>
        <strong>{featured.find(p=>p.id===receipt.project).name}</strong>
        <span>{caption || receipt.text}</span>
      </button>}
      {receipt && <button className="drawer-clear" onClick={clearTicket}>{msg('discardTicket')}</button>}
    </div>
    <div className="drawer-print">
      <button key={selected} type="button" className="postcard" aria-pressed={flipped}
        aria-label={msg('postcardFlip', { scene: scenes[selected] })} onClick={() => flip(!flipped)}>
        <span className="postcard-paper">
          <span className="postcard-front">
            <span className="postcard-photo" style={{
              backgroundImage: 'url(/study/' + selected + '.webp),url(/study/preview/' + selected + '.webp)',
            }}><span className="postcard-cat" /></span>
            <span className="postcard-signature">{scenes[selected]} <LuRotateCw aria-hidden /></span>
          </span>
          <span className="postcard-back" aria-hidden={!flipped}>
            <span className="postcard-message">{line}</span>
            <span className="postcard-address"><Icon aria-hidden /><span>gqy20</span></span>
            <span className="postcard-signature">Qingyu Ge <LuRotateCw aria-hidden /></span>
          </span>
        </span>
        {date && <span className="postmark" key={date}><Icon />{date}</span>}
      </button>
      <div className="drawer-actions">
        {!current && <button type="button" onClick={() => { ambience.setMode(selected); close() }}>{msg('visit')}{scenes[selected]}</button>}
        {current && !date && <button type="button" onClick={collect}>{msg('stampAndSave')} <Icon /></button>}
        {current && date && <span role="status"><LuCheck /> {msg('stamped')}</span>}
      </div>
    </div>
  </div>
}
