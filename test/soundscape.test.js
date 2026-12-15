import { expect, it, vi } from 'vitest'
import { createMixer, soundScene } from '../src/components/soundscape.js'

it('区分书房时段、阅读、桌面与项目', () => {
  expect(soundScene('/study', null, 'night')).toBe('night')
  expect(soundScene('/blog/slug')).toBe('reading')
  expect(soundScene('/blog/')).toBe('blog')
  expect(soundScene('/projects/TrumanWorld/')).toBe('trumanworld')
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
    decodeAudioData: async url => ({url, duration:77}),
    currentTime:1, close:vi.fn()
  }
  const fetchTrack = vi.fn(async url => ({ ok:true, arrayBuffer:async () => url }))
  vi.stubGlobal('fetch', fetchTrack)
  try {
    const mixer = createMixer(context, vi.fn())
    mixer.play('home')
    mixer.play('about')
    await vi.waitFor(() => expect(sources.length).toBe(1))
    expect(fetchTrack).toHaveBeenCalledTimes(1)
    context.currentTime = 10
    mixer.play('issuelab')
    mixer.play('trumanworld')
    expect(sources[0].stop).not.toHaveBeenCalled()
    await vi.waitFor(() => expect(sources.length).toBe(2))
    expect(sources.map(s => s.buffer.url)).toEqual(['/audio/piano.mp3','/audio/town.mp3'])
    expect(fetchTrack).toHaveBeenCalledTimes(3)
    mixer.play('home')
    await vi.waitFor(() => expect(sources.length).toBe(3))
    expect(sources[2].start).toHaveBeenCalledWith(0,9)
    expect(sources.every(s => s.loop)).toBe(true)
    mixer.play('silent')
    expect(sources.every(s => s.stop.mock.calls.length === 1)).toBe(true)
    mixer.close()
    expect(context.close).toHaveBeenCalledOnce()
  } finally {
    vi.unstubAllGlobals()
  }
})

it('从博客进入正文时降低音量，视频播放时停止配乐，退出后续播', async () => {
  const gain = { cancelScheduledValues:vi.fn(), setTargetAtTime:vi.fn() }
  const sources = []
  const context = {
    createAnalyser: () => ({connect:vi.fn()}),
    createGain: () => ({gain, connect:vi.fn(), disconnect:vi.fn()}),
    createBufferSource() {
      const source = {start:vi.fn(),stop:vi.fn(),connect:vi.fn()}
      sources.push(source)
      return source
    },
    decodeAudioData:async url => ({url,duration:77}), currentTime:0, close:vi.fn()
  }
  vi.stubGlobal('fetch', vi.fn(async url => ({ok:true,arrayBuffer:async () => url})))
  try {
    const mixer = createMixer(context, vi.fn())
    mixer.play('blog')
    await vi.waitFor(() => expect(sources.length).toBe(1))
    const level = gain.setTargetAtTime.mock.lastCall[0]
    mixer.play('reading')
    expect(gain.setTargetAtTime.mock.lastCall[0]).toBeLessThan(level)
    expect(fetch).toHaveBeenCalledOnce()
    context.currentTime = 80
    mixer.play('silent')
    expect(sources[0].stop).toHaveBeenCalledOnce()
    mixer.play('reading')
    await vi.waitFor(() => expect(sources.length).toBe(2))
    expect(sources[1].start).toHaveBeenCalledWith(0,3)
    mixer.close()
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
