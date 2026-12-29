import { msg } from '../../i18n/lab.js'
import { remotePaper } from './remote.js'
import { useEffect, useRef, useState } from 'react'
import { LuGlobe } from 'react-icons/lu'

// Only send an explicit search to OpenAlex. Local filtering and notes never
// require a network connection. Keep remote matches outside the curated graph.
export default function OnlineSearch({ query, onPick, cache, save }) {
  const [result, setResult] = useState(cache?.query === query ? cache.items : null)
  const request = useRef(null)
  useEffect(() => () => request.current?.abort(), [])
  async function search() {
    const controller = new AbortController()
    request.current = controller
    const timer = setTimeout(() => controller.abort(), 12000)
    setResult('pending')
    try {
      const params = new URLSearchParams({
        search: query,
        per_page: '6',
        select: 'id,title,publication_year,authorships',
      })
      const response = await fetch('https://api.openalex.org/works?' + params, {
        signal: controller.signal,
      })
      if (!response.ok) throw new Error('OpenAlex ' + response.status)
      const { results } = await response.json()
      const items = results.map(remotePaper).filter(Boolean)
      save?.({ query, items })
      setResult(items)
    } catch {
      setResult('error')
    } finally {
      clearTimeout(timer)
    }
  }
  return (
    <div className="atlas-remote" aria-live="polite">
      {Array.isArray(result) ? (
        <>
          <strong>{msg('openalexLiveResults')}</strong>
          {!result.length && <small>{msg('noMatchingPapers')}</small>}
          {result.map((p) => (
            <button key={p.id} onClick={() => onPick(p)}>
              {p.title} · {p.date}
            </button>
          ))}
        </>
      ) : (
        <>
          {result === 'error' && <small>{msg('offlineSearch')}</small>}
          <button disabled={result === 'pending'} onClick={search}>
            <LuGlobe />
            {result === 'pending'
              ? msg('searching')
              : result === 'error'
                ? msg('retryOpenalex')
                : msg('searchOpenalex')}
          </button>
        </>
      )}
    </div>
  )
}
