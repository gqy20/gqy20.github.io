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
  const [preview, setPreview] = useState('')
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
    const timers = []
    const at = (delay, fn) => timers.push(setTimeout(fn, delay))
    const type = (word, start) =>
      Array.from(word, (_, i) => at(start + i * 54, () => setTyping(word.slice(0, i + 1))))
    if (!reduced) type('neofetch', 240)
    at(reduced ? 0 : 850, () => setTyping(''))
    at(reduced ? 0 : 900, () => setPreview('profile'))
    if (!reduced) type(command, 1500)
    at(reduced ? 0 : 1550 + command.length * 54, () => {
      setTyping(command)
      setPreview('scene')
    })
    at(6800, () => {
      setIntro(false)
      setTyping('')
      setPreview('')
    })
    function hide() {
      if (document.hidden) setIntro(false)
    }
    document.addEventListener('visibilitychange', hide)
    return () => {
      timers.forEach(clearTimeout)
      document.removeEventListener('visibilitychange', hide)
    }
  }, [intro, command, reduced])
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
      setPreview('')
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
    preview,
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
