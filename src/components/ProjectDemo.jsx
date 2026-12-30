import { msg } from '../i18n/projects.js'
import { usePreviewMotion } from "../hooks/usePreviewMotion.js"
import { useEffect, useState } from 'react'
import { LuCheck, LuCopy, LuPause, LuPlay, LuRotateCcw } from 'react-icons/lu'
import { exampleFor } from '../data/projectCommands.js'
import { copyText } from '../utils/clipboard.js'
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

export function HookDemo({ steps }) {
  const { visible, reduced } = usePreviewMotion()
  const [sample, setSample] = useState(0)
  const [draft, setDraft] = useState(null)
  const [step, setStep] = useState(() => reduced ? steps.length - 1 : 1)
  useEffect(() => { if (reduced) setStep(steps.length-1) }, [reduced, steps])
  const [paused, pause] = useState(false)
  const done = step === steps.length - 1
  useEffect(() => {
    if (!visible || paused || done) return
    const timer = setTimeout(() => setStep(s => s + 1), 1400)
    return () => clearTimeout(timer)
  }, [step, paused, done, sample, visible])
  const [,cmd,initial,phase] = samples[sample]
  const output = draft ?? initial
  const [pattern,code] = rules.find(([rule]) => rule.test(output)) || [null,'UNKNOWN']
  const lines = ['$ ' + cmd, output, 'PostToolUse  ·  err-catcher.py', 'phase  ' + phase + '    ' + code]
  return <div className="project-demo" data-kind="hook">
    <div className="demo-controls">
      {samples.map(([label], i) => <button type="button" key={label} aria-pressed={i===sample}
        onClick={() => { setSample(i); setDraft(null); setStep(steps.length-1); pause(true) }}>{label}</button>)}
      <button className="demo-replay" aria-label={done?msg('replayDemo'):paused?msg('resumeDemo'):msg('pauseDemo')}
        data-tip={done?msg('replay'):paused?msg('resume'):msg('pause')} onClick={() => { if (done) setStep(1); pause(!done && !paused) }}>
        {done?<LuRotateCcw/>:paused?<LuPlay/>:<LuPause/>}
      </button>
    </div>
    <div className="demo-console">
      {lines.map((line,i) => <div key={i} style={{visibility:i<=step?"visible":"hidden"}}>
        {i===1 ? <input className="hook-line" aria-label={msg('editSimulatedOutput')}
          autoComplete="off" spellCheck={false} maxLength={240} placeholder={msg('enterAnError')}
          value={output} onChange={event => { setDraft(event.target.value); setStep(steps.length-1); pause(true) }}
        /> : line}{i===step && i!==1 && <i/>}
      </div>)}
      <small className="hook-proof" role="status">
        {draft == null ? msg('demoHint') : pattern ? msg('matched')+pattern.source+' → '+code : msg('noMatchUnknown')}
        {' · '}<a href="https://github.com/gqy20/cc_plugins/blob/HEAD/.claude/hooks/err-catcher.py" target="_blank" rel="noreferrer">{msg('viewRules')}</a>
      </small>
    </div>
    <div className="demo-stages">{steps.map((label,i) =>
      <button key={label} aria-pressed={i===step} onClick={() => { setStep(i); pause(true) }}>{label}</button>)}</div>
  </div>
}

export function CommandExample({ name, command }) {
  const { input, initial, format } = exampleFor(name, command)
  const [value, setValue] = useState(initial)
  const [result, setResult] = useState(null)
  const formatted = format(value)
  const valid = !input || !!value.trim()
  useEffect(() => {
    if (!result) return
    const timer = setTimeout(() => setResult(null), 2500)
    return () => clearTimeout(timer)
  }, [result])

  return <section className="project-demo command-example" aria-label={msg('sampleCommand')}>
    <header>
      <span>{msg('sampleCommand')}</span>
      <button disabled={!valid} onClick={async () => setResult({ command: formatted, ok: await copyText(formatted) })}>
        {result?.command === formatted && result.ok
          ? <><LuCheck />{msg('commandCopied')}</>
          : <><LuCopy />{msg('copyCommand')}</>}
      </button>
    </header>
    <code dir="ltr">{formatted}</code>
    {input && <label>
      {input.label}
      {input.options
        ? <select value={value} onChange={e => setValue(e.target.value)}>
            {input.options.map(option => <option key={option} value={option.toLowerCase()}>{option}</option>)}
          </select>
        : <input value={value} maxLength={100} onChange={e => setValue(e.target.value)} />}
    </label>}
    <span role="status">{result?.command === formatted && !result.ok && msg('copyByHand')}</span>
  </section>
}
