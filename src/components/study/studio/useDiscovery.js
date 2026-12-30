import { useEffect, useState } from 'react'
import { readStudy, remember } from '../ambience.js'
import { opening } from './discovery.js'

export function useDiscovery(scene, eligible, fresh) {
  const [reduced, setReduced] = useState(
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  const [intro, setIntro] = useState(() => fresh && eligible && !reduced && !readStudy('qsh-demo'))
  const [idle, setIdle] = useState(null)
  const [tick, setTick] = useState(0)
  const [typing, setTyping] = useState('')
  const [selection, setSelection] = useState('')
  const [guide, setGuide] = useState(false)
  const [saver, setSaver] = useState(() => readStudy('qsh-saver', false))
  const command = opening(scene, new Date().getHours())
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    function change() {
      setReduced(media.matches)
      if (media.matches) setIntro(false)
    }
    media.addEventListener?.('change', change)
    return () => media.removeEventListener?.('change', change)
  }, [])
  useEffect(() => {
    if (!intro) return
    remember('qsh-demo', true)
    if (document.hidden) {
      setIntro(false)
      return
    }
    const timer = setTimeout(() => setIntro(false), 2400)
    return () => clearTimeout(timer)
  }, [intro])
  useEffect(() => {
    if (!selection) return
    const timers = []
    for (let i = 1; i <= selection.length; i++) {
      timers.push(setTimeout(() => setTyping(selection.slice(0, i)), i * 16))
    }
    return () => timers.forEach(clearTimeout)
  }, [selection])
  useEffect(() => {
    setIdle(null)
    if (!eligible || intro || guide || selection || reduced) return
    const delays = [
      [3000, 'first'],
      [8000, 'second'],
      [15000, 'cue'],
      [30000, 'cat'],
      [34500, 'second'],
    ]
    if (saver) delays.push([60000, 'saver'])
    let timers = []
    function schedule() {
      timers.forEach(clearTimeout)
      setIdle(null)
      if (!document.hidden) timers = delays.map(([delay, phase]) => setTimeout(() => setIdle(phase), delay))
    }
    schedule()
    document.addEventListener('visibilitychange', schedule)
    return () => {
      timers.forEach(clearTimeout)
      document.removeEventListener('visibilitychange', schedule)
    }
  }, [eligible, intro, guide, selection, saver, tick, reduced])
  function interrupt() {
    if (intro || selection) {
      setTyping('')
      setIntro(false)
      setSelection('')
    }
    if (idle) setIdle(null)
    if (eligible) setTick((t) => t + 1)
  }
  function toggleSaver() {
    remember('qsh-saver', !saver)
    setSaver(!saver)
  }
  return {
    intro,
    setIntro,
    idle,
    typing,
    guide,
    setGuide,
    command,
    selection,
    setSelection,
    interrupt,
    reduced,
    saver,
    toggleSaver,
  }
}
