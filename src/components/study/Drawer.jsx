import { useEffect, useState } from 'react'
import { LuSunrise, LuSun, LuSunset, LuCloudRain, LuRotateCw, LuCheck } from 'react-icons/lu'
import { scenes } from './ambience.js'
import { lastVisit, latestExperiment, saveVisit } from './visits.js'
import { featured } from './featured.js'
import './Drawer.css'

const cards = {
  day: { Icon: LuSunrise, line: '窗台上第一束光，刚好够小猫伸个懒腰。' },
  noon: { Icon: LuSun, line: '咖啡还热着，书页里夹着一小片晴天。' },
  dusk: { Icon: LuSunset, line: '整座城的窗户，正在一扇一扇地亮起来。' },
  night: { Icon: LuCloudRain, line: '雨点落在窗上，今夜就读到这里吧。' },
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
      <h2 id="sheet-title" tabIndex={-1}>光阴明信片</h2>
      <div className="drawer-choices" role="group" aria-label="明信片时段">
        {Object.keys(cards).map(key =>
          <button type="button" key={key} aria-pressed={key === selected} onClick={() => {
            setSelected(key)
            flip(false)
          }}>
            <img src={'/study/preview/' + key + '.webp'} alt="" onError={e => { e.currentTarget.hidden = true }} />
            {scenes[key]}{stamps[key] && <LuCheck aria-label="已盖章" />}
          </button>)}
      </div>
      <small role="status">{localOnly ? '暂存至关闭抽屉' : Object.keys(stamps).length === 4
        ? '四时集齐 · 给你的一天' : '已收藏 ' + Object.keys(stamps).length + ' / 4'}</small>
      {openLab && <button className="drawer-ticket" onClick={()=>openLab('article-mcp',true)}><strong>研究工作台</strong><span>收藏 · 批注 · 复核</span></button>}
      {receipt && openLab && <button className="drawer-ticket" data-lab onClick={()=>openLab(receipt.project, false, receipt.resume ? { resume:receipt.resume, issue:receipt.resume.issue, mask:receipt.resume.mask } : {})}>
        <strong>{featured.find(p=>p.id===receipt.project).name}</strong>
        <span>{receipt.text}</span>
      </button>}
      {receipt && <button className="drawer-clear" onClick={clearTicket}>清除票根</button>}
    </div>
    <div className="drawer-print">
      <button key={selected} type="button" className="postcard" aria-pressed={flipped}
        aria-label={'翻转' + scenes[selected] + '明信片'} onClick={() => flip(!flipped)}>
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
        {!current && <button type="button" onClick={() => { ambience.setMode(selected); close() }}>去看{scenes[selected]}</button>}
        {current && !date && <button type="button" onClick={collect}>盖章收藏 <Icon /></button>}
        {current && date && <span role="status"><LuCheck /> 已盖章</span>}
      </div>
    </div>
  </div>
}
