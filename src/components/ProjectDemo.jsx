import { msg } from '../i18n/projects.js'
import { usePreviewMotion } from "../hooks/usePreviewMotion.js"
import { useEffect, useState } from 'react'
import { LuPause, LuPlay, LuRotateCcw } from 'react-icons/lu'
import { PixelCat } from './study/studio/BitCat.jsx'
import './ProjectDemo.css'

// These are short, local examples of the patterns in cc_plugins/.claude/hooks/err-catcher.py.
const samples = [
  [msg('test'), 'pytest', 'FAILED test_agent.py', 'test'],
  [msg('timeout'), 'pytest', 'ETIMEDOUT', 'test'],
  [msg('access'), 'ruff check .', 'Permission denied', 'lint'],
]
// Order matters: the source Hook returns the first matching rule.
const rules = [
  [/FAILED|AssertionError/i,'TEST-FAIL'], [/ImportError|ModuleNotFoundError/i,'IMPORT'],
  [/FixtureNotFound|fixture.*not found/i,'FIXTURE'], [/merge.*conflict|conflict.*content/i,'GIT-MERGE'],
  [/git.*failed|fatal:/i,'GIT-ERROR'], [/Connection.*refused|ECONNREFUSED/i,'NET-REFUSED'],
  [/timeout|ETIMEDOUT/i,'TIMEOUT'], [/Permission denied/i,'PERMISSION'],
  [/config.*not found|No such file/i,'CONFIG'], [/database.*error|db.*error/i,'DB-ERROR'],
  [/API.*error|500|502|503/i,'API-ERROR'],
]

function Sketch({ kind, step, steps }) {
  if (kind === 'cat') return <svg viewBox="0 0 360 144">
    <g transform="translate(48 41) scale(1.35)"><PixelCat speaking={step === 2}/></g>
    <path d="M160 54q0-12 12-12h122q12 0 12 12v36q0 12-12 12H172l-18 9 6-21Z" fill="#fff0cd"/>
    <text x="232" y="78" textAnchor="middle" fill="#132b40" fontSize="16">{[msg('onIt'),msg('working'),msg('done')][step]}</text>
  </svg>
  if (kind === 'pool') return <svg viewBox="0 0 360 144">
    <rect x="22" y="5" width="316" height="133" rx="11" fill="#166453" stroke="#dfbf90" strokeWidth="4" />
    {[26,180,334].map(x => <g key={x} fill="#122029"><circle cx={x} cy="11" r="7"/><circle cx={x} cy="133" r="7"/></g>)}
    <path d="M75 100 216 54 334 11" stroke="#fffded" strokeDasharray="4 5" fill="none"/>
    <circle cx={[75,193,252][step]} cy={[100,62,81][step]} r="9" fill="#fff9e9"/>
    <circle cx={[216,216,298][step]} cy={[54,54,26][step]} r="9" fill="#ffb251"/>
  </svg>
  if (kind === 'chart' || kind === 'wave') {
    const wave = kind === 'wave'
    return <svg viewBox="0 0 360 144">{Array.from({length:36}, (_,i) => {
      const h = 6 + Math.abs(Math.cos(i*.35) * Math.sin(i*23)) * 109
      return <rect key={i} x={i*10} y={wave ? 72-h/2 : 132-h} width={wave ? 4 : 7} height={h} rx="2"
        fill={i < (step+1)*12 ? '#90dcc2' : '#365366'}/>
    })}</svg>
  }
  if (kind === 'web') return <svg viewBox="0 0 360 144">
    <rect x="32" y="4" width="296" height="136" rx="10" fill="#f6eedd"/>
    {[0,1,2].map(i => <circle key={i} cx={49+i*10} cy="18" r="3" fill="#50867c"/>)}
    <path d="M96 18h211" stroke="#c9c8b9" strokeWidth="7" strokeLinecap="round"/>
    {steps.map((label,i) => <g key={label}>
      <rect x="43" y={32+34*i} width="274" height="31" rx="5" fill={step===i?'#addbc9':'transparent'}/>
      <circle cx="61" cy={47+34*i} r="5" fill={step>=i?'#266957':'#b7b3a5'}/>
      <text x="77" y={52+34*i} fontSize="14" fill="#19344a">{label}</text>
      {i<step && <path d={`M285 ${47+34*i}l5 5 10-11`} fill="none" stroke="#266957" strokeWidth="2"/>}
    </g>)}
  </svg>
  if (kind === 'document' || kind === 'video' || kind === 'chat') {
    return <svg viewBox="0 0 360 144">
      {[0,1,2].map(i => <g key={i} opacity={step >= i ? 1 : .25}
        transform={kind === 'chat' ? 'translate(' + (i===1 ? 134:26) + ' ' + (10+i*44) + ')' : 'translate('+(12+i*112)+' 17)'}>
        <rect width={kind==='chat'?200:104} height={kind==='chat'?36:110} rx="8" fill={i===step?'#ffdeaa':'#b1daca'}/>
        {kind === 'video' ? <path d="M44 42v30l23-15Z" fill="#24354a"/> :
          kind === 'chat' ? <text x="15" y="24" fontSize="15" fill="#132b40">{steps[i]}</text> :
          <><text x="10" y="22" fontSize="13" fill="#132b40">{steps[i]}</text>
            <path d="M14 37h72M14 50h52m-52 13h64m-64 13h42" stroke="#2a4656" strokeWidth="4" strokeLinecap="round"/></>}
      </g>)}
    </svg>
  }
  const network = ['agents','town','atlas','thread'].includes(kind)
  const points = network ? [[60,92],[180,32],[300,92]] : [[48,72],[180,72],[312,72]]
  return <svg viewBox="0 0 360 144">
    <path d={network?'M60 92 180 32 300 92Z':'M48 72H312'} fill="none" stroke="#7797ac" strokeDasharray="4 5"/>
    {points.map(([x,y],i) => <g key={i} transform={'translate('+x+' '+y+')'}>
      <circle r={i===step?29:21} fill="#132b40" stroke={i===step?'#ffc279':'#76b89e'}/>
      {network ? <g fill={i===step?'#ffc279':'#90dcc2'}><circle cy="-6" r="6"/><path d="M-11 11q0-12 11-12t11 12Z"/></g> :
        <text y="5" textAnchor="middle" fill="#fff8dc" fontSize="15">{kind==='mcp'?['IN','MCP','OUT'][i]:'0'+(i+1)}</text>}
    </g>)}
  </svg>
}

export default function ProjectDemo({ profile, compact = false }) {
  const { kind, steps, command } = profile
  const { visible, reduced } = usePreviewMotion()
  const [sample, setSample] = useState(0)
  const [draft, setDraft] = useState(null)
  const [step, setStep] = useState(() => reduced ? steps.length - 1 : kind === 'hook' && !compact ? 1 : 0)
  useEffect(() => { if (reduced) setStep(steps.length-1) }, [reduced, steps])
  const [paused, pause] = useState(false)
  const done = step === steps.length - 1
  useEffect(() => {
    if (!visible || paused || done) return
    const timer = setTimeout(() => setStep(s => s + 1), compact ? 750 : 1400)
    return () => clearTimeout(timer)
  }, [step, paused, done, compact, sample, visible])
  const hook = kind === 'hook'
  const [,cmd,initial,phase] = samples[sample]
  const output = draft ?? initial
  const [pattern,code] = rules.find(([rule]) => rule.test(output)) || [null,'UNKNOWN']
  const lines = hook
    ? ['$ ' + cmd, output, 'PostToolUse  ·  err-catcher.py', 'phase  ' + phase + '    ' + code]
    : ['$ ' + command, ...steps.slice(1)]
  return <div className={'project-demo' + (compact ? ' mini-demo' : '')} data-kind={kind}>
    {!compact && <div className="demo-controls">
      {hook && samples.map(([label], i) => <button type="button" key={label} aria-pressed={i===sample}
        onClick={() => { setSample(i); setDraft(null); setStep(steps.length-1); pause(true) }}>{label}</button>)}
      <button className="demo-replay" aria-label={done?msg('replayDemo'):paused?msg('resumeDemo'):msg('pauseDemo')}
        data-tip={done?msg('replay'):paused?msg('resume'):msg('pause')} onClick={() => { if (done) setStep(hook ? 1 : 0); pause(!done && !paused) }}>
        {done?<LuRotateCcw/>:paused?<LuPlay/>:<LuPause/>}
      </button>
    </div>}
    {hook || command ? <div className="demo-console">
      {lines.map((line,i) => <div key={i} style={{visibility:i<=step?"visible":"hidden"}}>
        {hook && i===1 && !compact ? <input className="hook-line" aria-label={msg('editSimulatedOutput')}
          autoComplete="off" spellCheck={false} maxLength={240} placeholder={msg('enterAnError')}
          value={output} onChange={event => { setDraft(event.target.value); setStep(steps.length-1); pause(true) }}
        /> : line}{i===step && !(hook && i===1) && <i/>}
      </div>)}
      {hook && !compact && <small className="hook-proof" role="status">
        {draft == null ? msg('demoHint') : pattern ? msg('matched')+pattern.source+' → '+code : msg('noMatchUnknown')}
        {' · '}<a href="https://github.com/gqy20/cc_plugins/blob/HEAD/.claude/hooks/err-catcher.py" target="_blank" rel="noreferrer">{msg('viewRules')}</a>
      </small>}
    </div> : <div className="demo-sketch" aria-hidden><Sketch kind={kind} step={step} steps={steps} /></div>}
    {!compact && <div className="demo-stages">{steps.map((label,i) =>
      <button key={label} aria-pressed={i===step} onClick={() => { setStep(i); pause(true) }}>{label}</button>)}</div>}
    {compact && <span>{steps[step]}</span>}
  </div>
}
