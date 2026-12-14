import { expect, it, vi } from 'vitest'
import { createMixer, soundScene } from '../src/components/soundscape.js'

it('区分书房时段、阅读、桌面与项目', () => {
  expect(soundScene('/study', null, 'night')).toBe('night')
  expect(soundScene('/blog/slug')).toBe('reading')
  expect(soundScene('/study', { panel:'studio', overlay:true })).toBe('terminal')
  expect(soundScene('/', { panel:'projects', project:'issuelab' })).toBe('issuelab')
  expect(soundScene('/about')).toBe('about')
  expect(soundScene('/study', { panel:'drawer', project:'issuelab' })).toBe('drawer')
})

it('切换时保留共用音轨，过时的解码结果不能开始播放', async () => {
  const sources = []
  const context = {
    createAnalyser: () => ({ connect:vi.fn() }),
    createGain: () => ({
      connect:vi.fn(), gain:{ cancelScheduledValues:vi.fn(), setTargetAtTime:vi.fn() }
    }),
    createBufferSource() {
      const node = { start:vi.fn(), stop:vi.fn(), connect:vi.fn() }
      sources.push(node)
      return node
    },
    decodeAudioData: async buffer => buffer,
    currentTime:1, close:vi.fn()
  }
  const fetchTrack = vi.fn(async url => ({ ok:true, arrayBuffer:async () => url }))
  vi.stubGlobal('fetch', fetchTrack)
  try {
    const mixer = createMixer(context, vi.fn())
    mixer.play('home')
    mixer.play('about')
    await vi.waitFor(() => expect(sources.length).toBe(2))
    expect(sources.map(s => s.buffer).sort()).toEqual(['/audio/fireplace.mp3','/audio/piano.mp3'])
    expect(fetchTrack).toHaveBeenCalledTimes(3)
    mixer.play('silent')
    expect(sources.every(s => s.stop.mock.calls.length === 1)).toBe(true)
    mixer.close()
    expect(context.close).toHaveBeenCalledOnce()
  } finally {
    vi.unstubAllGlobals()
  }
})

it('离开书房后停止近场音，取消慢解码并避免重复发声', async () => {
  const voices = []
  const context = {
    createAnalyser: () => ({ connect:vi.fn() }),
    createGain: () => ({
      connect:vi.fn(), gain:{ cancelScheduledValues:vi.fn(), setTargetAtTime:vi.fn() }
    }),
    createBufferSource() {
      const node = { start:vi.fn(), stop:vi.fn(), connect:vi.fn() }
      voices.push(node)
      return node
    },
    decodeAudioData: async buffer => buffer,
    currentTime:1, close:vi.fn()
  }
  vi.stubGlobal('fetch', vi.fn(async url => ({ ok:true, arrayBuffer:async () => url })))
  try {
    const mixer = createMixer(context, vi.fn())
    mixer.play('night')
    await mixer.effects.cue('mug')
    await mixer.effects.cue('mug')
    const pending = mixer.effects.cue('purr')
    mixer.play('silent')
    await pending
    const cues = voices.filter(s => s.buffer.endsWith('mug.mp3'))
    expect(cues).toHaveLength(1)
    expect(cues[0].stop).toHaveBeenCalledOnce()
    expect(voices.some(s => s.buffer.endsWith('purr.mp3'))).toBe(false)
    mixer.close()
  } finally {
    vi.unstubAllGlobals()
  }
})
