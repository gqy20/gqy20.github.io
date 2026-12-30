// One beat per recorded event. The short run only records the proposal and the
// meeting. Show power returning between them without inventing an event time.
const beats = {
  normal: ['depart', 'arrive', 'meet'],
  brief: ['offer', 'meet'],
  long: ['offer', 'accept', 'depart', 'arrive', 'meet'],
}

export function meetingMinutes(run) {
  const [hours, minutes] = run.time.split(':').map(Number)
  return hours * 60 + minutes
}

export function framesFor(run) {
  const frames = [{ action: 'plan' }]
  const last = run.events.at(-1)[0]
  for (const [i, [tick, text]] of run.events.entries()) {
    const action = beats[run.id][i]
    if (run.id === 'brief' && action === 'meet') frames.push({ action: 'restore' })
    // Simulation steps are five minutes apart, measured back from the meeting.
    const minutes = meetingMinutes(run) - (last - tick) * 5
    const time = [Math.floor(minutes / 60), minutes % 60].map(n => String(n).padStart(2, '0')).join(':')
    frames.push({ action, tick, time, text })
  }
  return frames
}

export function sceneAt(frames, position) {
  const index = Math.min(Math.floor(position), frames.length - 1)
  const frame = frames[index]
  const confirmed = frames.slice(0, index + 1).some(f => f.action === 'accept')
  const moving = frame.action === 'depart' || frame.action === 'restore'
  return {
    ...frame,
    venue: confirmed ? 'cafe' : 'square',
    offline: confirmed || frame.action === 'offer',
    travel: moving ? position - index : ['arrive', 'meet'].includes(frame.action) ? 1 : 0,
  }
}
