import { msg } from '../i18n/common.js'
import { useState, useEffect } from 'react'
import './ScrollToTopButton.css'

/** 浮动返回顶部按钮：滚动超过约一屏后右下角浮现，全局所有页面可见。 */
const ScrollToTopButton = () => {
  const [show, setShow] = useState(false)

  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > window.innerHeight * 0.8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  if (!show) return null

  return (
    <button
      type="button"
      className="scroll-top-btn"
      onClick={() => window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" })}
      aria-label={msg('backToTop')}
      data-tip={msg('scrollToTop')}
    >
      <span aria-hidden="true">TOP</span>
    </button>
  )
}

export default ScrollToTopButton
