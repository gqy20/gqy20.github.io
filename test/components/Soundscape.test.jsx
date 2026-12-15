import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import Soundscape, { SoundButton } from '../../src/components/Soundscape.jsx'

vi.mock('../../src/components/soundscape.js', () => ({
  soundScene: () => 'home',
  createMixer: (_, report) => ({ play: () => report('playing'), close: vi.fn() }),
}))

afterEach(() => {
  cleanup()
  delete window.AudioContext
  localStorage.removeItem('gqy20-audio')
})

it('页面冻结时暂停，恢复后按原偏好播放，静音后不再唤醒音频', () => {
  const audio = {
    state: 'running',
    suspend: vi.fn(async () => { audio.state = 'suspended' }),
    resume: vi.fn(async () => { audio.state = 'running' }),
  }
  window.AudioContext = class { constructor() { return audio } }
  render(<MemoryRouter><Soundscape><SoundButton /></Soundscape></MemoryRouter>)
  fireEvent(window, new window.Event('pagehide'))
  expect(audio.suspend).toHaveBeenCalledOnce()
  fireEvent.keyDown(document.body, { key: 'Enter' })
  expect(audio.resume).not.toHaveBeenCalled()
  fireEvent(window, new window.Event('pageshow'))
  expect(audio.resume).toHaveBeenCalledOnce()
  fireEvent.click(screen.getByRole('button', { name:'声音' }))
  expect(localStorage.getItem('gqy20-audio')).toBe('off')
  fireEvent(window, new window.Event('pagehide'))
  fireEvent(window, new window.Event('pageshow'))
  expect(audio.suspend).toHaveBeenCalledOnce()
  expect(audio.resume).toHaveBeenCalledOnce()
})
