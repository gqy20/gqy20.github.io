import { useEffect, useRef, useState } from 'react'

// Each excerpt has a reading window. Hidden tabs and explicit pauses consume
// none of it. Only the progress indicator updates between changes of speaker.
export function useDiscussion(thread, visible, mask, resume) {
  const [reduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [foreground, setForeground] = useState(() => !document.hidden)
  const [speed, setSpeed] = useState(1)
  const [paused, setPaused] = useState(reduced || resume != null)
  const [index, setIndex] = useState(() => resume ?? (mask === 2 ? 2 : mask || reduced ? 1 : 0))
  const [heard, setHeard] = useState(() => new Set(
    resume == null ? [index] : thread.voices.slice(0, index + 1).map((_, i) => i)
  ))
  function select(next) {
    setIndex(next)
    setHeard(previous => new Set(previous).add(next))
  }
  const clock = useRef(0)
  const meter = useRef(null)
  const ended = index === thread.voices.length
  const running = visible && foreground && !paused && !ended
  const duration = ended ? 0 : Math.max(5000, Math.min(10000, thread.voices[index].body.length * 155))
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    function motion() {
      if (media.matches) setPaused(true)
    }
    function visibility() {
      setForeground(!document.hidden)
    }
    media.addEventListener('change', motion)
    document.addEventListener('visibilitychange', visibility)
    return () => {
      media.removeEventListener('change', motion)
      document.removeEventListener('visibilitychange', visibility)
    }
  }, [])
  useEffect(() => {
    if (!running) return
    let last = performance.now()
    const timer = setInterval(() => {
      const now = performance.now()
      clock.current += Math.min(now - last, 500) * speed
      last = now
      const fraction = clock.current / duration
      meter.current?.style.setProperty('--fraction', String(Math.min(1, fraction)))
      if (fraction >= 1) {
        clearInterval(timer)
        clock.current = 0
        select(index + 1)
      }
    }, 100)
    return () => clearInterval(timer)
  }, [running, index, speed, duration])

  function jump(next) {
    clock.current = 0
    meter.current?.style.setProperty('--fraction', '0')
    select(next)
    setPaused(true)
  }
  function toggle() {
    if (ended) {
      clock.current = 0
      setIndex(0)
      setHeard(new Set([0]))
      setPaused(false)
    } else setPaused((v) => !v)
  }
  return {
    index,
    heard,
    meter,
    running,
    ended,
    speed,
    jump,
    toggle,
    pause: () => setPaused(true),
    faster: () => setSpeed((s) => (s === 2 ? 1 : s + 0.5)),
  }
}
