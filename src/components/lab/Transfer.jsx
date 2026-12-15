import { useLayoutEffect, useRef, useState } from 'react'
import { LuDownload, LuUpload, LuFileCheck } from 'react-icons/lu'
import { download } from './research.js'
import {
  MAX_BYTES,
  commitBackup,
  createBackup,
  mergeBackup,
  parseBackup,
  recordIds,
} from './transfer.js'

export default function Transfer({ local, restore }) {
  const input = useRef(null)
  const [incoming, setIncoming] = useState(null)
  const [fileFirst, setFileFirst] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const preview = incoming && mergeBackup(local, incoming, fileFirst)
  const panel = useRef(null)
  useLayoutEffect(() => {
    if (!incoming) return
    panel.current.focus({ preventScroll: true })
    panel.current.scrollIntoView?.({ block: 'nearest' })
  }, [incoming])
  function backup() {
    setMessage('')
    setError('')
    try {
      const file = createBackup(local)
      const text = JSON.stringify(file, null, 2)
      if (new Blob([text]).size > MAX_BYTES) throw new Error('记录超过 8 MB，暂时无法备份。')
      parseBackup(text)
      download('research-' + file.created.slice(0, 10) + '.json', text)
      setMessage('已生成备份 · ' + file.records.length + ' 篇')
    } catch (e) {
      setError(e.message)
    }
  }
  async function choose(event) {
    const file = event.target.files[0]
    event.target.value = ''
    if (!file) return
    setMessage('')
    setError('')
    setBusy(true)
    setFileFirst(false)
    try {
      if (file.size > MAX_BYTES) throw new Error('文件超过 8 MB，请选择工作台备份。')
      setIncoming(parseBackup(await file.text()))
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }
  function confirm() {
    try {
      commitBackup(preview)
    } catch {
      setError('无法保存，请检查浏览器存储权限或剩余空间。')
      return
    }
    restore(preview)
    setMessage('已合并 ' + recordIds(incoming).size + ' 篇 · 新增 ' + preview.added + ' 篇')
    setError('')
    setIncoming(null)
  }
  return (
    <div className="research-transfer">
      <input
        ref={input}
        type="file"
        accept=".json,application/json"
        hidden
        aria-label="选择工作台备份"
        onChange={choose}
      />
      {preview ? (
        <section ref={panel} tabIndex={-1} aria-label="恢复预览">
          <strong>
            <LuFileCheck /> 确认合并
          </strong>
          <p>
            共 {recordIds(incoming).size} 篇，新增 {preview.added} 篇。保留本机清单并合并复核进度。
          </p>
          {preview.conflicts.size > 0 && (
            <>
              <div className="transfer-conflicts">
                <strong>{preview.conflicts.size} 篇有不同的批注或判断</strong>
                {[...preview.conflicts].map((id) => (
                  <div key={id} className="transfer-conflict">
                    <b>{local.index.get(id)?.name || id}</b>
                    {[
                      ['本机', local],
                      ['备份', incoming],
                    ].map(([label, state]) => {
                      const d = state.decisions[id]
                      return (
                        <p key={label}>
                          <small>{label}</small>{' '}
                          {[
                            state.saved[id]?.note,
                            d?.evidence,
                            d?.solo && '初审 ' + d.solo,
                            d?.cross && '复核 ' + d.cross,
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                      )
                    })}
                  </div>
                ))}
              </div>
              <div role="group" aria-label="冲突时优先使用" className="lab-tags">
                <button aria-pressed={!fileFirst} onClick={() => setFileFirst(false)}>
                  本机优先
                </button>
                <button aria-pressed={fileFirst} onClick={() => setFileFirst(true)}>
                  备份优先
                </button>
              </div>
            </>
          )}
          <button className="lab-primary" onClick={confirm}>
            合并到本机
          </button>
          <button
            onClick={() => {
              setIncoming(null)
              setError('')
            }}
          >
            取消
          </button>
        </section>
      ) : (
        <>
          <div className="research-files">
            <button disabled={!recordIds(local).size || busy} onClick={backup}>
              <LuDownload />
              备份全部
            </button>
            <button disabled={busy} onClick={() => input.current.click()}>
              <LuUpload />
              {busy ? '读取中…' : '恢复备份'}
            </button>
          </div>
          <small>备份包含私人批注与复核记录，仅在本机处理。</small>
        </>
      )}
      {error && <p role="alert">{error}</p>}
      {message && <p role="status">{message}</p>}
    </div>
  )
}
