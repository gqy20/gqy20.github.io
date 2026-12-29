import { msg } from '../../i18n/course.js'
import { useReducer, useState } from 'react'
import { LuFileCode, LuRotateCcw, LuCheck } from 'react-icons/lu'
import { initialLab, operate, commands, startUndo, undoOptions, undoResult } from './model.js'
import './GitLab.css'

function Command({ children }) {
  return (
    <code className="gl-command">
      <span aria-hidden>$ </span>
      {children}
    </code>
  )
}

function FileLab({ state: s, send }) {
  const staged = s.head !== s.index
  const dirty = s.index !== s.work
  const before = s.compare === 'work' ? s.index : s.head
  const after = s.compare === 'index' ? s.index : s.work
  let start = 0,
    end = 0
  const oldLines = before.split('\n'),
    newLines = after.split('\n')
  const size = Math.min(oldLines.length, newLines.length)
  while (start < size && oldLines[start] === newLines[start]) start++
  while (end < size - start && oldLines.at(-1 - end) === newLines.at(-1 - end)) end++
  const deleted = oldLines.slice(start, oldLines.length - end)
  const added = newLines.slice(start, newLines.length - end)
  function stage() {
    send({ type: 'stage' })
  }
  const status = !staged && !dirty ? msg('clean') : (staged ? 'M' : '·') + (dirty ? 'M' : '·')
  return (
    <>
      <div className="gl-strip">
        <Command>{s.command}</Command>
        <output aria-live="polite">{status} app.js</output>
      </div>
      <div className="gl-layers">
        <div>
          <strong>{msg('workingTree')}</strong>
          <label
            draggable
            onDragStart={(e) => e.dataTransfer.setData('text/plain', 'app.js')}
            htmlFor="lab-file"
          >
            <LuFileCode /> app.js
          </label>
          <textarea
            id="lab-file"
            aria-label={msg('editAppJs')}
            spellCheck={false}
            value={s.work}
            maxLength={180}
            onChange={(e) => send({ type: 'edit', value: e.target.value })}
          />
        </div>
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault()
            if (e.dataTransfer.getData('text/plain') === 'app.js') stage()
          }}
        >
          <strong>{msg('index')}</strong>
          <code>{s.index || msg('emptyFile')}</code>
          <button disabled={!dirty} onClick={stage}>
            {dirty ? msg('stageAppJs') : msg('matchesWorkingTree')}
          </button>
        </div>
        <div>
          <strong>{msg('repositoryC')}{s.commits}</strong>
          <code>{s.head || msg('emptyFile')}</code>
          <button disabled={!staged} onClick={() => send({ type: 'commit' })}>
            {staged ? msg('commitStagedVersion') : msg('nothingToCommit')}
          </button>
        </div>
      </div>
      <div className="gl-options">
        {[
          ['index', msg('stagedDiff')],
          ['work', msg('workingTreeDiff')],
          ['head', msg('allChanges')],
        ].map(([id, label]) => (
          <button
            key={id}
            aria-pressed={id === s.compare}
            onClick={() => send({ type: 'diff', value: id })}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="gl-diff">
        {before === after ? (
          msg('noDifferences')
        ) : (
          <>
            {deleted.length > 0 && <del>− {deleted.join('\n− ')}</del>}
            {added.length > 0 && <ins>+ {added.join('\n+ ')}</ins>}
          </>
        )}
      </div>
      <p>
        {staged && dirty
          ? msg('bothChangesHint')
          : dirty
            ? msg('worktreeOnlyHint')
            : staged
              ? msg('stagedHint')
              : msg('cleanHint')}
      </p>
    </>
  )
}

const hints = [
  msg('branchCreateHint'),
  msg('branchSwitchHint'),
  msg('branchStageHint'),
  msg('branchCommitHint'),
  msg('branchResultHint'),
]
function BranchLab({ state: s, send }) {
  const [inspect, setInspect] = useState('main')
  const next = () => {
    if (s.step === 0) setInspect('feature')
    send({ type: 'advance' })
  }
  const done = s.step === 4
  return (
    <>
      <Command>{commands[s.step]}</Command>
      <div className="gl-graph">
        <div className="gl-track" data-extended={done}>
          {s.commits.map((id, i) => (
            <span key={id} style={{ left: (i * 100) / 3 + '%' }}>
              <b>{id}</b>
            </span>
          ))}
        </div>
        <button className="gl-main" onClick={() => setInspect('main')}>
          main
        </button>
        {s.feature ? (
          <button
            className="gl-feature"
            data-extended={done}
            onClick={() => {
              setInspect('feature')
              if (s.step === 1) next()
            }}
          >
            feature
          </button>
        ) : (
          <button className="gl-feature gl-plus" aria-label={msg('createFeatureAtC2')} onClick={next}>
            +
          </button>
        )}
        <span className="gl-head" data-branch={s.headBranch} data-extended={done}>
          HEAD
        </span>
      </div>
      <div className="gl-strip">
        <code>
          .git/refs/heads/{inspect} = {s[inspect]}
        </code>
        <button className="gl-action" disabled={done} onClick={next}>
          {[msg('createBranch'), msg('switchBranch'), msg('stageAppJs'), msg('commit'), msg('committed')][s.step]}
        </button>
      </div>
      <p aria-live="polite">{hints[s.step]}</p>
    </>
  )
}

function UndoLab({ state: { mode }, send }) {
  const after = undoResult(mode)
  const [, command, hint] = undoOptions[mode]
  return (
    <>
      <Command>{command}</Command>
      <div className="gl-options gl-methods">
        {Object.entries(undoOptions).map(([value, [label]]) => (
          <button
            key={value}
            aria-pressed={mode === value}
            onClick={() => send({ type: 'compare', value })}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="gl-layers gl-reset">
        {[
          ['head', 'HEAD · main'],
          ['index', msg('index')],
          ['workingTree', msg('workingTree')],
        ].map(([field, label]) => {
          const before = mode === 'reverted' ? startUndo.index : startUndo[field]
          const old = mode === 'reverted' && field === 'head' ? startUndo.head : before
          return (
            <div key={field} data-changed={old !== after[field]}>
              <strong>{label}</strong>
              <small>{old}</small>
              <b key={after[field]}>
                {after[field]}
                {old === after[field] && <LuCheck aria-label={msg('unchanged')} />}
              </b>
            </div>
          )
        })}
      </div>
      <p aria-live="polite">{hint}</p>
    </>
  )
}

export default function GitLab({ number }) {
  const [state, send] = useReducer(operate, number, initialLab)
  const [reset, bump] = useState(0)
  const Scene = { '02': FileLab, '04': BranchLab, '08': UndoLab }[number]
  return (
    <section className="git-lab" aria-label={msg('handsOnGitLab')}>
      <header>
        <span>{msg('gitLabLocalSimulation')}</span>
        <button
          aria-label={msg('restartLab')}
          data-tip={msg('restartLab')}
          onClick={() => {
            send({ type: 'reset', number })
            bump(reset + 1)
          }}
        >
          <LuRotateCcw />
        </button>
      </header>
      <Scene key={reset} state={state} send={send} />
    </section>
  )
}
