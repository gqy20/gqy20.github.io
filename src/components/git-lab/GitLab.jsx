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
  const status = !staged && !dirty ? '干净' : (staged ? 'M' : '·') + (dirty ? 'M' : '·')
  return (
    <>
      <div className="gl-strip">
        <Command>{s.command}</Command>
        <output aria-live="polite">{status} app.js</output>
      </div>
      <div className="gl-layers">
        <div>
          <strong>工作区</strong>
          <label
            draggable
            onDragStart={(e) => e.dataTransfer.setData('text/plain', 'app.js')}
            htmlFor="lab-file"
          >
            <LuFileCode /> app.js
          </label>
          <textarea
            id="lab-file"
            aria-label="编辑 app.js"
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
          <strong>暂存区</strong>
          <code>{s.index || '空文件'}</code>
          <button disabled={!dirty} onClick={stage}>
            {dirty ? '暂存 app.js' : '与工作区一致'}
          </button>
        </div>
        <div>
          <strong>仓库 · C{s.commits}</strong>
          <code>{s.head || '空文件'}</code>
          <button disabled={!staged} onClick={() => send({ type: 'commit' })}>
            {staged ? '提交暂存版本' : '无待提交修改'}
          </button>
        </div>
      </div>
      <div className="gl-options">
        {[
          ['index', '暂存差异'],
          ['work', '工作区差异'],
          ['head', '全部差异'],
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
          '没有差异'
        ) : (
          <>
            {deleted.length > 0 && <del>− {deleted.join('\n− ')}</del>}
            {added.length > 0 && <ins>+ {added.join('\n+ ')}</ins>}
          </>
        )}
      </div>
      <p>
        {staged && dirty
          ? '两个 M 分别代表已暂存和未暂存的修改。试试直接提交。'
          : dirty
            ? '工作区还有改动，提交只记录暂存区的内容。'
            : staged
              ? '下一次提交会保存暂存区里的这一版。'
              : '三个位置已一致。修改 app.js 再试一次。'}
      </p>
    </>
  )
}

const hints = [
  '选择 C2 旁的加号，在这里创建一个分支。',
  '多了一条引用，提交仍然只有三个。点选 feature 切换分支。',
  'HEAD 现在跟随 feature。示例已修改 app.js，先暂存它。',
  '文件已暂存。创建新提交，观察哪条分支会移动。',
  'feature 前进到了 C3，main 仍在 C2。点选分支名查看引用。',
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
          <button className="gl-feature gl-plus" aria-label="从 C2 创建 feature" onClick={next}>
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
          {['创建分支', '切换分支', '暂存 app.js', '创建提交', '已提交'][s.step]}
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
          ['index', '暂存区'],
          ['workingTree', '工作区'],
        ].map(([field, label]) => {
          const before = mode === 'reverted' ? startUndo.index : startUndo[field]
          const old = mode === 'reverted' && field === 'head' ? startUndo.head : before
          return (
            <div key={field} data-changed={old !== after[field]}>
              <strong>{label}</strong>
              <small>{old}</small>
              <b key={after[field]}>
                {after[field]}
                {old === after[field] && <LuCheck aria-label="未改变" />}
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
    <section className="git-lab" aria-label="Git 动手实验">
      <header>
        <span>Git Lab　·　本地模拟</span>
        <button
          aria-label="重置实验"
          data-tip="重置实验"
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
