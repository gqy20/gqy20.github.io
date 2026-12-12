import { useEffect, useRef, useState } from 'react'
import { LuArrowUpRight, LuGlobe } from 'react-icons/lu'

// Only send an explicit search to OpenAlex. Local filtering and notes never
// require a network connection. Keep remote matches outside the curated graph.
export default function OnlineSearch({ query }) {
  const [result, setResult] = useState(null)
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
        select: 'id,title,publication_year',
      })
      const response = await fetch('https://api.openalex.org/works?' + params, {
        signal: controller.signal,
      })
      if (!response.ok) throw new Error('OpenAlex ' + response.status)
      const { results } = await response.json()
      setResult(results.filter((p) => p?.title && /^https:\/\/openalex\.org\/W\d+$/.test(p.id)))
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
          <strong>OpenAlex · 在线结果</strong>
          {!result.length && <small>未找到匹配论文</small>}
          {result.map((p) => (
            <a href={p.id} key={p.id} target="_blank" rel="noreferrer">
              {p.title} · {p.publication_year} <LuArrowUpRight />
            </a>
          ))}
        </>
      ) : (
        <>
          {result === 'error' && <small>在线检索暂不可用，本地文献仍可查看。</small>}
          <button disabled={result === 'pending'} onClick={search}>
            <LuGlobe />
            {result === 'pending'
              ? '正在检索…'
              : result === 'error'
                ? '重试 OpenAlex'
                : '用 OpenAlex 在线检索'}
          </button>
        </>
      )}
    </div>
  )
}
