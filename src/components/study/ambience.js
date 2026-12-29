import { msg } from '../../i18n/study.js'
import { useEffect, useState } from 'react'

export const scenes = { auto: msg('automaticTime'), day: msg('morning'), noon: msg('noon'), dusk: msg('dusk'), night: msg('rain') }

export function sceneAt(hour) {
  if (hour < 6 || hour >= 19) return 'night'
  if (hour < 11) return 'day'
  if (hour < 17) return 'noon'
  return 'dusk'
}

// Keep the user's choices through hash navigation.
export function readStudy(key, fallback = null) {
  try { return JSON.parse(window.sessionStorage.getItem('study:' + key)) ?? fallback }
  catch { return fallback }
}

export function remember(key, value) {
  try { window.sessionStorage.setItem('study:' + key, JSON.stringify(value)) }
  catch { /* Storage can be disabled. The controls still work in the current view. */ }
}

export function useScene() {
  const [mode, setMode] = useState(() => {
    const saved = readStudy('time')
    return Object.hasOwn(scenes, saved) ? saved : 'auto'
  })
  const [manual, setLamp] = useState(() => readStudy('lamp'))
  const [hour, setHour] = useState(() => new Date().getHours())
  useEffect(() => {
    remember('time', mode)
    if (mode !== 'auto') return
    const tick = () => setHour(new Date().getHours())
    tick()
    const interval = window.setInterval(tick, 60000)
    return () => window.clearInterval(interval)
  }, [mode])
  useEffect(() => { remember('lamp', manual) }, [manual])
  const scene = mode === 'auto' ? sceneAt(hour) : mode
  const night = scene === 'night'
  const lamp = manual ?? night
  return { mode, setMode, manual, scene, night, lamp, setLamp, plate: night && !lamp ? 'off' : scene }
}
