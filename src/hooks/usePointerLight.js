import { useLayoutEffect, useRef } from 'react'

// Update the light and nearby hints once per frame, outside React's render loop.
export function usePointerLight(enabled, targets, audio) {
  const scene = useRef(null)
  useLayoutEffect(() => {
    if (!enabled) return
    const root = scene.current
    const glow = root.querySelector('[data-light]')
    const reflection = root.querySelector('.room-reflection')
    const objects = targets ? [...root.querySelectorAll(targets)] : []
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0
    let x, y, targetX, targetY
    let highlighted
    let cueTimer
    function highlight(target) {
      const next = targets && target?.closest?.(targets)
      if (next === highlighted) return
      clearTimeout(cueTimer)
      const mixer = audio?.current?.mixer
      if (highlighted?.matches(".room-cat")) mixer?.effects.stop("purr")
      if (mixer && next?.matches(".room-cat, .obj-coffee")) {
        const cat = next.matches(".room-cat")
        cueTimer = setTimeout(() => mixer.effects.cue(cat ? "purr" : "mug", cat ? -.18 : .25), 480)
      }
      highlighted?.removeAttribute('data-highlight')
      highlighted = next
      highlighted?.setAttribute('data-highlight', '')
    }

    function focus(event) {
      if (event.type === "focusin" && x != null && !event.target.matches(":focus-visible")) {
        highlight(event.target)
        return
      }
      reset()
      highlight(event.target)
    }

    function paint() {
      frame = 0
      const area = root.getBoundingClientRect()
      const glass = reflection?.getBoundingClientRect()
      const rects = objects.map(el => el.getBoundingClientRect())
      x += (targetX - x) * .34
      y += (targetY - y) * .34
      glow.style.transform = 'translate3d(' + (x - area.left) + 'px,' + (y - area.top) + 'px,0)'
      if (glass) {
        const offset = (x - glass.left) / glass.width
        audio?.current?.mixer.listen(Math.max(0,1 - Math.hypot(offset - .5, (y - glass.top) / glass.height - .45) * 1.55))
        reflection.style.setProperty('--shift', (offset - .5) * 60 + '%')
        reflection.style.setProperty('--drift-x', (x - area.left - area.width / 2) * .014 + 'px')
        reflection.style.setProperty('--drift-y', (y - area.top - area.height / 2) * .016 + 'px')
        reflection.style.opacity = String(Math.max(0, 1 - Math.max(0, offset - .8) * 3))
      }
      if (reflection) {
        const horizontal = Math.max(-1, Math.min(1, (x - area.left) * 2 / area.width - 1))
        const vertical = Math.max(-1, Math.min(1, (y - area.top) * 2 / area.height - 1))
        root.style.setProperty("--pan-x", horizontal.toFixed(3))
        root.style.setProperty("--pan-y", vertical.toFixed(3))
      }
      const radius = Math.min(180, area.width * .15)
      rects.forEach((rect, i) => {
        const dx = Math.max(rect.left - x, 0, x - rect.right)
        const dy = Math.max(rect.top - y, 0, y - rect.bottom)
        const proximity = Math.max(0, 1 - Math.hypot(dx, dy) / radius)
        if (proximity > 0 && rect.width && objects[i].matches('.room-cat,.obj-coffee')) {
          const offset = (x - rect.left) / rect.width - .5
          objects[i].style.setProperty('--look', Math.max(-1, Math.min(1, offset * 2)).toFixed(2))
        }
        const level = proximity.toFixed(2)
        if (objects[i].style.getPropertyValue('--near') !== level) {
          objects[i].style.setProperty('--near', level)
        }
      })
      if (Math.abs(x - targetX) + Math.abs(y - targetY) > .5) frame = requestAnimationFrame(paint)
    }

    function move(event) {
      if (event.pointerType === 'touch') return
      highlight(event.target)
      if (motion.matches) return
      targetX = event.clientX
      targetY = event.clientY
      if (x == null) {
        x = targetX
        y = targetY
        glow.classList.add('active')
      }
      if (!frame) frame = requestAnimationFrame(paint)
    }
    function reset() {
      highlight(null)
      audio?.current?.mixer.listen(0)
      cancelAnimationFrame(frame)
      frame = 0
      x = null
      glow.classList.remove('active')
      if (reflection) reflection.style.opacity = '0'
      root.style.removeProperty("--pan-x")
      root.style.removeProperty("--pan-y")
      objects.forEach(el => el.style.removeProperty('--near'))
    }
    root.addEventListener('pointermove', move)
    root.addEventListener('pointerleave', reset)
    root.addEventListener('focusin', focus)
    root.addEventListener('focusout', reset)
    if (root.contains(document.activeElement)) highlight(document.activeElement)
    window.addEventListener('blur', reset)
    motion.addEventListener('change', reset)
    return () => {
      root.removeEventListener('pointermove', move)
      root.removeEventListener('pointerleave', reset)
      root.removeEventListener('focusin', focus)
      root.removeEventListener('focusout', reset)
      window.removeEventListener('blur', reset)
      motion.removeEventListener('change', reset)
      reset()
    }
  }, [enabled, targets, audio])
  return scene
}
