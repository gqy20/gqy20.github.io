import { gsap, SplitText, useGSAP } from '../lib/gsap.js'

export default function TimelineMotion({ sectionRef }) {
  // dial 进度条:随时间线滚动连续填充(桌面端;reduced-motion 直接填满)
  useGSAP(() => {
    const mm = gsap.matchMedia()
    mm.add({
      isDesktop: '(min-width: 761px)',
      isReduce: '(prefers-reduced-motion: reduce)'
    }, ({ conditions }) => {
      const { isDesktop, isReduce } = conditions
      if (!isDesktop) return
      if (isReduce) {
        gsap.set('.tl-dial__progress', { scaleY: 1 })
        return
      }
      gsap.fromTo('.tl-dial__progress',
        { scaleY: 0 },
        {
          scaleY: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: '.tl-section',
            start: 'top top',
            end: 'bottom bottom',
            scrub: 0.4
          }
        }
      )

      // 巨型编号景深:随 panel 滚过视口,小→大→小 + 视差位移
      gsap.utils.toArray('.tl-panel__anchor-num').forEach((num) => {
        const panel = num.closest('.tl-panel')
        gsap.fromTo(num,
          { scale: 0.7, opacity: 0.15, y: 60 },
          {
            keyframes: [
              { scale: 1.15, opacity: 0.85, y: 0 },
              { scale: 0.7, opacity: 0.15, y: -60 }
            ],
            ease: 'none',
            scrollTrigger: {
              trigger: panel,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.3
            }
          }
        )
      })

      // insight 金句:行遮罩揭示(进视口时行从下方滑入)
      gsap.utils.toArray('.tl-panel__insight').forEach((insight) => {
        if (insight.getBoundingClientRect().top < window.innerHeight) return
        const split = SplitText.create(insight, { type: 'lines', mask: 'lines' })
        gsap.from(split.lines, {
          yPercent: 100,
          opacity: 0,
          duration: 0.8,
          ease: 'power3.out',
          stagger: 0.1,
          scrollTrigger: {
            trigger: insight,
            start: 'top bottom',
            once: true
          }
        })
      })
    })
    return () => mm.revert()
  }, { scope: sectionRef })

  return null
}
