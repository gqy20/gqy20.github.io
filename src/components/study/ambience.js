import { useEffect, useState } from 'react'

export const scenes = { auto: '自动', day: '晨光', noon: '午后', dusk: '黄昏', night: '雨夜' }

export function sceneAt(hour) {
  if (hour < 6 || hour >= 19) return 'night'
  if (hour < 11) return 'day'
  if (hour < 17) return 'noon'
  return 'dusk'
}

// Keep the user's choices through hash navigation, without enabling audio on reload.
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

// Generate a quiet, looping noise bed only after the visitor requests sound.
export function startRain(meter) {
  const context = new AudioContext()
  const rate = context.sampleRate
  const buffer = context.createBuffer(1, rate * 5, rate)
  const samples = buffer.getChannelData(0)
  let smooth = 0
  for (let i = 0; i < samples.length; i++) {
    const n = Math.random() * 2 - 1
    smooth = .92 * smooth + .08 * n
    samples[i] = (.12 * smooth + .018 * n) * (.8 + .16 * Math.sin(i / samples.length * 2 * Math.PI))
  }
  const noise = context.createBufferSource()
  noise.buffer = buffer
  noise.loop = true
  const analyser = context.createAnalyser()
  analyser.fftSize = 256
  noise.connect(analyser)
  analyser.connect(context.destination)
  meter.current = analyser
  noise.start()
  return context
}
