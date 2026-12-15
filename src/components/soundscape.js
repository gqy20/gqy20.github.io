import { roomAudio } from './roomAudio.js'

// One instrumental per scene. Related pages share a playhead and change gain only.
const scores = {
  home: ['piano', .19],
  day: ['piano', .16],
  noon: ['plains', .16],
  dusk: ['town', .14],
  night: ['stars', .15],
  projects: ['plains', .16],
  trumanworld: ['town', .15],
  issuelab: ['quiet', .12],
  'article-mcp': ['quiet', .12],
  blog: ['quiet', .14],
  reading: ['quiet', .10],
  courses: ['piano', .12],
  about: ['piano', .15],
  journey: ['plains', .15],
  archive: ['piano', .13],
  studio: ['stars', .12],
  terminal: ['stars', .09],
  pool: ['town', .13],
  wolf: ['stars', .12],
  coffee: ['piano', .13],
  drawer: ['piano', .12],
}

export function soundScene(pathname, desk, time) {
  if (desk?.overlay) return 'terminal'
  if (desk?.app) return desk.app
  if (desk?.panel === 'projects' && desk.project) return desk.project
  if (desk?.panel) {
    const aliases = { articles:'blog', history:'journey', course:'courses' }
    return aliases[desk.panel] || desk.panel
  }
  const path = pathname.replace(/\/$/, '')
  if (path === '/study') return time || 'silent'
  if (path.startsWith('/blog/')) return 'reading'
  const project = path.match(/^\/projects\/(trumanworld|issuelab|article-mcp)$/i)
  if (project) return project[1].toLowerCase()
  return path.split('/')[1] || 'home'
}

export function createMixer(context, report) {
  const analyser = context.createAnalyser()
  analyser.fftSize = 256
  analyser.connect(context.destination)
  const effects = roomAudio(context, analyser)
  const positions = new Map()
  const fading = new Set()
  let current, pending

  function fade(track, volume, seconds = .4) {
    const param = track.gain.gain
    param.cancelScheduledValues(context.currentTime)
    param.setTargetAtTime(volume, context.currentTime, seconds)
  }

  function retire(track, silent = false) {
    if (!track) return
    const now = context.currentTime
    positions.set(track.name, (now - track.started) % track.source.buffer.duration)
    fade(track, 0, silent ? .035 : .4)
    fading.add(track)
    track.source.onended = () => {
      fading.delete(track)
      track.gain.disconnect()
    }
    track.source.stop(now + (silent ? .18 : 2))
  }

  async function load(track) {
    try {
      const response = await fetch('/audio/' + track.name + '.mp3', { signal:track.abort.signal })
      if (!response.ok) throw new Error('Audio HTTP ' + response.status)
      const bytes = await response.arrayBuffer()
      if (pending !== track) return
      const buffer = await context.decodeAudioData(bytes)
      if (pending !== track) return
      const source = context.createBufferSource()
      const gain = context.createGain()
      source.buffer = buffer
      source.loop = true
      gain.gain.value = 0
      source.connect(gain)
      gain.connect(analyser)
      const offset = positions.get(track.name) || 0
      source.start(0, offset)
      // Keep the old piece playing until its replacement is decoded.
      retire(current)
      current = { name:track.name, source, gain, started:context.currentTime - offset }
      pending = null
      fade(current, track.volume)
      report('playing')
    } catch (error) {
      if (pending !== track) return
      pending = null
      console.warn('Music unavailable', track.name, error)
      report('error')
    }
  }

  function play(scene) {
    effects.enable(['day','noon','dusk','night'].includes(scene), scene === 'silent')
    const [name, volume] = scores[scene] || []
    if (pending && pending.name !== name) {
      pending.abort.abort()
      pending = null
    }
    if (!name) {
      // A video can start while a previous scene is still fading out.
      for (const track of fading) fade(track, 0, .035)
      retire(current, true)
      current = null
    } else if (current?.name === name) {
      fade(current, volume)
      report('playing')
    } else if (pending) {
      pending.volume = volume
    } else {
      pending = { name, volume, abort:new AbortController() }
      load(pending)
    }
  }

  return { analyser, play, effects, close() { play('silent'); context.close() } }
}
