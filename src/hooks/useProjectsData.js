import { useState, useEffect } from 'react'
import url from '../data/projects.json?url'
import { readResource, resourceCache } from '../utils/resources.js'

// Confirmed 404s. Keep the upstream URLs in the snapshot for scheduled rechecks.
const unpublished = new Set([
  "https://truman.gqy25.top",
  "https://manim.gqy20.top",
  "https://issuelab-secondme.vercel.app",
])

let cachedData = null
const getProjects = resourceCache(async () => {
  const data = await readResource(url, 'json')
  if (!Array.isArray(data?.allProjects)) throw new Error('Invalid project directory')
  data.allProjects = data.allProjects.map(p => unpublished.has(p.homepage?.replace(/\/$/, ""))
    ? { ...p, homepage:null } : p)
  cachedData = data
  return data
})

export function useProjectsData() {
  const [data, setData] = useState(() => cachedData)
  const [error, setError] = useState(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (data) return
    let active = true
    getProjects(url).then(
      value => { if (active) setData(value) },
      reason => { if (active) setError(reason) }
    )
    return () => { active = false }
  }, [attempt, data])

  function retry() {
    setError(null)
    setAttempt(previous => previous + 1)
  }

  return { data, loading: !data && !error, error, retry }
}
