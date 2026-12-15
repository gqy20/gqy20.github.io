// The effects bus shares the site's context, mute switch and meter.
export function roomAudio(context, output) {
  const cache = new Map()
  const voices = new Map()
  const last = new Map()
  let active = false

  function stop(name) {
    const voice = voices.get(name)
    if (!voice) return
    voices.delete(name)
    if (voice.source) {
      voice.gain.gain.setTargetAtTime(0, context.currentTime, .08)
      voice.source.stop(context.currentTime + .4)
    }
  }

  async function cue(name, pan = 0) {
    const now = context.currentTime
    if (!active || voices.has(name) || now - (last.get(name) ?? -10) < (name === "purr" ? 5 : 2.5)) return
    last.set(name, now)
    const voice = {}
    voices.set(name, voice)
    try {
      if (!cache.has(name)) {
        cache.set(name, fetch('/audio/' + name + '.mp3').then(async response => {
          if (!response.ok) throw new Error('Audio HTTP ' + response.status)
          return context.decodeAudioData(await response.arrayBuffer())
        }))
      }
      const buffer = await cache.get(name)
      if (voices.get(name) !== voice) return
      const source = context.createBufferSource()
      const gain = context.createGain()
      Object.assign(voice, { source, gain })
      source.buffer = buffer
      gain.gain.value = name === "purr" ? .07 : name === "mug" ? .045 : .065
      source.connect(gain)
      const panner = context.createStereoPanner?.()
      if (panner) {
        panner.pan.value = pan
        gain.connect(panner)
        panner.connect(output)
      } else gain.connect(output)
      source.onended = () => {
        if (voices.get(name) === voice) voices.delete(name)
        gain.disconnect()
        panner?.disconnect()
      }
      source.start()
    } catch (error) {
      if (voices.get(name) === voice) voices.delete(name)
      cache.delete(name)
      console.warn('Object audio unavailable', name, error)
    }
  }

  function enable(on, silent = false) {
    active = on
    if (!on) for (const name of voices.keys()) {
      if (silent || name !== "page" && name !== "drawer") stop(name)
    }
  }
  return { enable, cue, stop }
}
