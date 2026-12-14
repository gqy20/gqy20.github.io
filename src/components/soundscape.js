import { roomAudio } from "./roomAudio.js"
// Relative levels after loudness normalization. Shared layers keep their playhead.
const mixes = {
  home: { piano: .21, birds: .055 },
  day: { birds: .19, wind: .05 },
  noon: { stream: .15, birds: .08 },
  dusk: { 'summer-night': .13, wind: .07 },
  night: { rain: .23, fireplace: .065 },
  projects: { boat: .13, wind: .06 },
  intro: { piano: .12, wind: .05 },
  trumanworld: { birds: .09, 'coffee-shop': .065 },
  issuelab: { 'coffee-shop': .09, rain: .12 },
  'article-mcp': { stream: .12, piano: .06 },
  blog: { fireplace: .13, wind: .04 },
  reading: { rain: .095 },
  courses: { stream: .095 },
  about: { piano: .16, fireplace: .075 },
  journey: { boat: .1, piano: .1 },
  archive: { 'summer-night': .1, fireplace: .05 },
  studio: { wind: .06, rain: .09 },
  terminal: { wind: .06 },
  pool: { 'coffee-shop': .11 },
  wolf: { 'summer-night': .1, rain: .08 },
  coffee: { 'coffee-shop': .07, piano: .09 },
  drawer: { boat: .08, birds: .07 },
  silent: {},
}

export function soundScene(pathname, desk, time) {
  if (desk?.overlay) return 'terminal'
  if (desk?.app) return desk.app
  if (desk?.panel === 'projects' && desk.project) return desk.project
  if (desk?.panel) {
    const aliases = { articles:'blog', history:'journey', course:'courses' }
    return aliases[desk.panel] || desk.panel
  }
  if (pathname === '/study') return time || 'silent'
  if (pathname.startsWith('/blog/')) return 'reading'
  return pathname.split('/')[1] || 'home'
}

export function createMixer(context, report) {
  const layers = new Map()
  const analyser = context.createAnalyser()
  analyser.fftSize = 256
  analyser.connect(context.destination)
  const effects = roomAudio(context, analyser)
  function listen(proximity) {
    for (const [name, layer] of layers) {
      if (!layer.source || !["birds","stream","rain","summer-night","wind"].includes(name)) continue
      const amount = Math.round(proximity * 12) / 12
      if (layer.near === amount) continue
      layer.near = amount
      fade(layer, layer.volume * (1 + amount * .55))
      layer.pan?.pan.setTargetAtTime(-amount * .25, context.currentTime, .22)
    }
  }

  function fade(layer, volume) {
    const now = context.currentTime
    const param = layer.gain.gain
    param.cancelScheduledValues(now)
    param.setTargetAtTime(volume, now, volume ? .34 : .18)
  }

  async function start(name, layer) {
    try {
      const response = await fetch('/audio/' + name + '.mp3', { signal:layer.abort.signal })
      if (!response.ok) throw new Error('Audio HTTP ' + response.status)
      const buffer = await context.decodeAudioData(await response.arrayBuffer())
      if (layers.get(name) !== layer) return
      const source = context.createBufferSource()
      source.buffer = buffer
      source.loop = true
      source.connect(layer.gain)
      layer.pan = context.createStereoPanner?.()
      layer.gain.connect(layer.pan || analyser)
      layer.pan?.connect(analyser)
      layer.source = source
      fade(layer, layer.volume)
      source.start()
      report('playing')
    } catch (error) {
      if (layers.get(name) !== layer) return
      layers.delete(name)
      console.warn('Sound unavailable', name, error)
      if (!layers.size) report('error')
    }
  }

  function play(scene) {
    effects.enable(["day","noon","dusk","night"].includes(scene))
    listen(0)
    const mix = mixes[scene] || mixes.silent
    for (const [name, layer] of layers) {
      if (mix[name]) continue
      layers.delete(name)
      layer.abort.abort()
      if (layer.source) {
        fade(layer, 0)
        layer.source.onended = () => { layer.gain.disconnect(); layer.pan?.disconnect() }
        layer.source.stop(context.currentTime + .95)
      }
    }
    for (const [name, volume] of Object.entries(mix)) {
      const existing = layers.get(name)
      if (existing) {
        existing.volume = volume
        if (existing.source) fade(existing, volume)
        continue
      }
      const layer = { gain:context.createGain(), volume, abort:new AbortController() }
      layer.gain.gain.value = 0
      layers.set(name, layer)
      start(name, layer)
    }
  }

  return { analyser, play, effects, listen, close() { play('silent'); context.close() } }
}
