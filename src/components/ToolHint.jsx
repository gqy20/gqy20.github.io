import { useEffect, useRef } from 'react'
import './ToolHint.css'

// One visual hint for the whole site. Controls retain their own accessible names.
export default function ToolHints() {
  const ref = useRef(null)
  useEffect(() => {
    const bubble = ref.current
    const [label, key] = bubble.firstElementChild.children
    const find = node => node?.closest?.('[data-tip]:not([disabled],[inert] *)')
    let anchor, timer, visible = false
    let closeTimer
    const observer = new MutationObserver(() => {
      if (!anchor?.isConnected || !anchor.getClientRects().length || anchor.closest('[inert]')) hide()
      else if (visible && anchor.dataset.tip !== label.textContent) show()
    })

    function hide() {
      if (!anchor) return
      clearTimeout(timer)
      observer.disconnect()
      anchor = null
      visible = false
      bubble.removeAttribute('data-visible')
      clearTimeout(closeTimer)
      closeTimer = setTimeout(() => bubble.hidePopover?.(), 125)
    }

    function show() {
      if (!anchor?.isConnected || !anchor.dataset.tip || anchor.closest('[inert]')) return hide()
      if (anchor.hasAttribute('data-icon-tip') && anchor.querySelector('span')?.offsetWidth) return hide()
      const inline = anchor.querySelector('[data-tip-inline]')
      if (inline?.offsetWidth) return hide()
      bubble.toggleAttribute('data-preview', !!inline)
      const rect = anchor.getBoundingClientRect()
      if (!rect.width || !rect.height) return hide()
      label.textContent = anchor.dataset.tip
      key.textContent = anchor.dataset.key || ''
      bubble.toggleAttribute('data-night', !!anchor.closest('.room-bar,.room-world,.studio,.lab-header'))
      // A manual popover stays above modal sheets and escaping it never closes a dialog.
      clearTimeout(closeTimer)
      if (bubble.showPopover && !bubble.matches(':popover-open')) bubble.showPopover()
      const { offsetWidth: width, offsetHeight: height } = bubble.firstElementChild
      const beside = inline && rect.right + width + 20 <= innerWidth
      const left = beside ? rect.right + 12 : Math.max(8, Math.min(rect.left + (rect.width - width) / 2, innerWidth - width - 8))
      const bottom = anchor.closest('.site-masthead')?.getBoundingClientRect().bottom ?? rect.bottom
      const above = bottom + height + 14 > innerHeight && rect.top > height + 8
      const top = beside
        ? Math.max(8, Math.min(rect.top + (rect.height - height) / 2, innerHeight - height - 8))
        : above ? rect.top - height - 6 : bottom + 6
      bubble.style.width = width + 'px'
      bubble.style.transform = 'translate3d(' + left + 'px,' + top + 'px,0)'
      bubble.toggleAttribute('data-slide', visible)
      bubble.setAttribute('data-visible', '')
      visible = true
      observer.observe(anchor, { attributes:true, attributeFilter:['data-tip'] })
      for (let node = anchor.parentElement; node; node = node.parentElement) {
        observer.observe(node, { childList:true, attributes:true, attributeFilter:['open','inert'] })
      }
    }

    function enter(event) {
      const next = find(event.target)
      const keyboard = event.type === 'focusin'
      if (keyboard && !next) return hide()
      if (!next || event.pointerType === 'touch' || event.buttons) return
      // A disappearing modal can send both focusin and a synthetic pointerover
      // to the launcher, even when the pointer has not moved.
      if (next.dataset.restored && event.type !== 'pointermove') {
        if (!keyboard) next.addEventListener('pointermove', enter, { once:true })
        return
      }
      if (!keyboard && find(event.relatedTarget) === next) return
      if (next === anchor && visible) { clearTimeout(timer); return }
      if (keyboard && !next.matches(':focus-visible')) return
      clearTimeout(timer)
      observer.disconnect()
      // Animate between neighbours only. Never slide across the entire page.
      if (visible && anchor.parentElement !== next.parentElement &&
          !(anchor.closest('.project-tools') && anchor.closest('.project-tools') === next.closest('.project-tools')) &&
          !(anchor.closest('header') && anchor.closest('header') === next.closest('header'))) hide()
      anchor = next
      if (visible || keyboard) show()
      else timer = setTimeout(show, 300)
    }

    function leave(event) {
      if (!anchor || find(event.target) !== anchor || find(event.relatedTarget) === anchor) return
      clearTimeout(timer)
      if (!visible) hide()
      else timer = setTimeout(hide, 100)
    }

    function escape(event) {
      if (event.key !== 'Escape' || !anchor) return
      if (visible && !event.target.closest?.(".q-stage, .st-terminal textarea")) {
        event.preventDefault()
        event.stopPropagation()
      }
      hide()
    }

    const listeners = {
      pointerover:enter, pointerout:leave, focusin:enter, focusout:leave,
      pointerdown:hide, pointercancel:hide, click:hide, keydown:escape,
      scroll:hide, resize:hide, close:hide,
    }
    for (const [type, handler] of Object.entries(listeners)) window.addEventListener(type, handler, true)
    window.addEventListener('blur', hide)
    return () => {
      hide()
      clearTimeout(closeTimer)
      for (const [type, handler] of Object.entries(listeners)) window.removeEventListener(type, handler, true)
      window.removeEventListener('blur', hide)
    }
  }, [])

  return (
    <div ref={ref} className="tool-hint" popover="manual" aria-hidden="true">
      <div><span /><kbd /></div>
    </div>
  )
}
