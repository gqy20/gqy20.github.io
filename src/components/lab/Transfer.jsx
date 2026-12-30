import { decisionLabel } from './decisions.js'
import { msg } from '../../i18n/lab.js'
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
      if (new Blob([text]).size > MAX_BYTES) throw new Error(msg('backupTooLarge'))
      parseBackup(text)
      download('research-' + file.created.slice(0, 10) + '.json', text)
      setMessage(msg('backupCreated') + file.records.length + msg('paperUnits', { count: file.records.length }))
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
      if (file.size > MAX_BYTES) throw new Error(msg('importTooLarge'))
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
      setError(msg('cantSave'))
      return
    }
    restore(preview)
    setMessage(msg('merged') + recordIds(incoming).size + msg('newCount') + preview.added + msg('paperUnits', { count: preview.added }))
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
        aria-label={msg('chooseWorkspaceBackup')}
        onChange={choose}
      />
      {preview ? (
        <section ref={panel} tabIndex={-1} aria-label={msg('restorePreview')}>
          <strong>
            <LuFileCheck /> {msg('confirmMerge')}
          </strong>
          <p>
            {msg('total')} {recordIds(incoming).size} {msg('newPapers')} {preview.added} {msg('mergeHelp')}
          </p>
          {preview.conflicts.size > 0 && (
            <>
              <div className="transfer-conflicts">
                <strong>{preview.conflicts.size} {msg('papersWithConflicts')}</strong>
                {[...preview.conflicts].map((id) => (
                  <div key={id} className="transfer-conflict">
                    <b>{local.index.get(id)?.name || id}</b>
                    {[
                      [msg('thisDevice'), local],
                      [msg('backup'), incoming],
                    ].map(([label, state]) => {
                      const d = state.decisions[id]
                      return (
                        <p key={label}>
                          <small>{label}</small>{' '}
                          {[
                            state.saved[id]?.note,
                            d?.evidence,
                            d?.solo && msg('transferInitial') + decisionLabel(d.solo),
                            d?.cross && msg('review') + decisionLabel(d.cross),
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                      )
                    })}
                  </div>
                ))}
              </div>
              <div role="group" aria-label={msg('onConflictPrefer')} className="lab-tags">
                <button aria-pressed={!fileFirst} onClick={() => setFileFirst(false)}>
                  {msg('preferLocal')}
                </button>
                <button aria-pressed={fileFirst} onClick={() => setFileFirst(true)}>
                  {msg('preferBackup')}
                </button>
              </div>
            </>
          )}
          <button className="lab-primary" onClick={confirm}>
            {msg('mergeIntoThisDevice')}
          </button>
          <button
            onClick={() => {
              setIncoming(null)
              setError('')
            }}
          >
            {msg('cancel')}
          </button>
        </section>
      ) : (
        <>
          <div className="research-files">
            {recordIds(local).size > 0 && <button disabled={busy} onClick={backup}>
              <LuDownload />
              {msg('backUpAll')}
            </button>}
            <button disabled={busy} onClick={() => input.current.click()}>
              <LuUpload />
              {busy ? msg('reading') : msg('restoreBackup')}
            </button>
          </div>
          <small>{msg('backupPrivacy')}</small>
        </>
      )}
      {error && <p role="alert">{error}</p>}
      {message && <p role="status">{message}</p>}
    </div>
  )
}
