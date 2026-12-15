// The outer study dialog owns the window. Wrap at the edges of its active layer.
export function cycleFocus(event, layer) {
  const stops = [...layer.querySelectorAll('*')].filter(
    (el) => el.tabIndex >= 0 && !el.disabled && !el.hidden,
  )
  const index = stops.indexOf(event.target)
  if (index >= 0 && (event.shiftKey ? index > 0 : index < stops.length - 1)) return
  event.preventDefault()
  stops[event.shiftKey ? stops.length - 1 : 0]?.focus({ preventScroll: true })
}
