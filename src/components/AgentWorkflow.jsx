import { msg } from '../i18n/study.js'
import './AgentWorkflow.css'
import { useEffect, useRef, useState } from 'react'

export default function AgentWorkflow() {
  const rootRef = useRef(null)
  const timelineRef = useRef(null)
  const contextRef = useRef(null)
  const mountedRef = useRef(false)
  const preparingRef = useRef(false)
  const [isPreparing, setIsPreparing] = useState(false)
  const [reduceMotion, setReduceMotion] = useState(() => (
    typeof window !== 'undefined'
      && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ))

  useEffect(() => {
    mountedRef.current = true
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setReduceMotion(media.matches)
    media.addEventListener('change', update)
    return () => {
      mountedRef.current = false
      media.removeEventListener('change', update)
      timelineRef.current?.kill()
      contextRef.current?.revert()
    }
  }, [])

  useEffect(() => {
    if (!reduceMotion) return
    timelineRef.current?.kill()
    contextRef.current?.revert()
    timelineRef.current = null
    contextRef.current = null

    const root = rootRef.current
    root?.setAttribute('data-running', 'false')
    root?.querySelector('.agent-workflow__agent-status')?.replaceChildren('READY')
    root?.querySelectorAll('.agent-workflow__tool-status').forEach(node => node.replaceChildren('DONE'))
    root?.querySelector('.agent-workflow__result-status')?.replaceChildren('VERIFIED')
  }, [reduceMotion])

  const replay = async () => {
    if (reduceMotion || preparingRef.current) return
    preparingRef.current = true
    setIsPreparing(true)

    try {
      const { gsap } = await import('gsap')
      const root = rootRef.current
      if (
        !mountedRef.current
        || !root
        || window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ) return

      timelineRef.current?.kill()
      contextRef.current?.revert()

      contextRef.current = gsap.context(() => {
        const select = gsap.utils.selector(root)
        const edges = select('.agent-workflow__edge')
        const nodes = select('.agent-workflow__node')

        root.querySelector('.agent-workflow__agent-status')?.replaceChildren('WAIT')
        root.querySelectorAll('.agent-workflow__tool-status').forEach(node => node.replaceChildren('IDLE'))
        root.querySelector('.agent-workflow__result-status')?.replaceChildren('WAIT')

        gsap.set(edges, { strokeDashoffset: 1, opacity: 0.24 })
        gsap.set(nodes, { opacity: 0.42, scale: 0.975, transformOrigin: 'center' })
        gsap.set('.agent-workflow__packet, .agent-workflow__scan', { autoAlpha: 0 })
        gsap.set('.agent-workflow__result-mark, .agent-workflow__evidence', { opacity: 0 })
        gsap.set('.agent-workflow__tool-meter', { scaleX: 0, transformOrigin: 'left' })
        gsap.set('.agent-workflow__document-line', { opacity: 0.28 })

        const setText = (selector, value) => {
          root.querySelector(selector)?.replaceChildren(value)
        }
        const setAllText = (selector, value) => {
          root.querySelectorAll(selector).forEach(node => node.replaceChildren(value))
        }

        const timeline = gsap.timeline({
          paused: true,
          defaults: { duration: 0.36, ease: 'power3.out' },
          onStart: () => root.setAttribute('data-running', 'true'),
          onComplete: () => root.setAttribute('data-running', 'false'),
        })

        timeline
        .addLabel('ingest')
        .set(root, { attr: { 'data-phase': 'input' } }, 'ingest')
        .to('.agent-workflow__node--input', { opacity: 1, scale: 1 }, 'ingest')
        .set('.agent-workflow__scan', { autoAlpha: 1, attr: { y: 108 } }, 'ingest+=0.1')
        .to('.agent-workflow__scan', { attr: { y: 133 }, duration: 0.65, ease: 'power1.inOut' }, 'ingest+=0.1')
        .to('.agent-workflow__document-line', { opacity: 1, stagger: 0.08, duration: 0.22 }, 'ingest+=0.2')
        .set('.agent-workflow__scan', { autoAlpha: 0 }, 'ingest+=0.76')
        .to('.agent-workflow__edge--input', { strokeDashoffset: 0, opacity: 1, duration: 0.46 }, 'ingest+=0.72')
        .set('.agent-workflow__packet--input', { autoAlpha: 1, x: 0 }, 'ingest+=0.76')
        .to('.agent-workflow__packet--input', { x: 91, duration: 0.52, ease: 'power2.inOut' }, 'ingest+=0.76')
        .set('.agent-workflow__packet--input', { autoAlpha: 0 })

        .addLabel('reason')
        .to('.agent-workflow__node--agent', { opacity: 1, scale: 1 }, 'reason')
        .call(() => setText('.agent-workflow__agent-status', 'READ'), null, 'reason')
        .to('.agent-workflow__agent-ring', { rotation: 90, svgOrigin: '290 118', duration: 0.42 }, 'reason')
        .call(() => setText('.agent-workflow__agent-status', 'PLAN'), null, 'reason+=0.42')
        .to('.agent-workflow__agent-ring', { rotation: 190, svgOrigin: '290 118', duration: 0.42 }, 'reason+=0.42')
        .call(() => setText('.agent-workflow__agent-status', 'CALL'), null, 'reason+=0.84')

        .addLabel('dispatch', 'reason+=0.82')
        .set(root, { attr: { 'data-phase': 'tools' } }, 'dispatch')
        .to('.agent-workflow__edge--tool', {
          strokeDashoffset: 0,
          opacity: 1,
          stagger: 0.09,
          duration: 0.48,
          ease: 'power2.inOut',
        }, 'dispatch')
        .set('.agent-workflow__packet--out', { autoAlpha: 1, x: 0, y: 0 }, 'dispatch+=0.08')
        .to('.agent-workflow__packet--out', {
          x: 136,
          y: index => [-74, 0, 74][index],
          stagger: 0.09,
          duration: 0.58,
          ease: 'power2.inOut',
        }, 'dispatch+=0.08')
        .set('.agent-workflow__packet--out', { autoAlpha: 0 })
        .to('.agent-workflow__node--tool', { opacity: 1, scale: 1, stagger: 0.08, duration: 0.28 }, 'dispatch+=0.42')
        .call(() => setAllText('.agent-workflow__tool-status', 'RUN'), null, 'dispatch+=0.48')
        .to('.agent-workflow__tool-meter', { scaleX: 1, stagger: 0.08, duration: 0.4, transformOrigin: 'left' }, 'dispatch+=0.55')
        .call(() => setAllText('.agent-workflow__tool-status', 'DONE'), null, 'dispatch+=0.98')

        .addLabel('verify', 'dispatch+=0.94')
        .set(root, { attr: { 'data-phase': 'result' } }, 'verify')
        .to('.agent-workflow__edge--result', {
          strokeDashoffset: 0,
          opacity: 1,
          stagger: 0.08,
          duration: 0.4,
          ease: 'power2.inOut',
        }, 'verify')
        .set('.agent-workflow__packet--return', { autoAlpha: 1, x: 0, y: 0 }, 'verify+=0.04')
        .to('.agent-workflow__packet--return', {
          x: 85,
          y: index => [74, 0, -74][index],
          stagger: 0.08,
          duration: 0.52,
          ease: 'power2.inOut',
        }, 'verify+=0.04')
        .set('.agent-workflow__packet--return', { autoAlpha: 0 })
        .to('.agent-workflow__node--result', { opacity: 1, scale: 1, duration: 0.34 }, 'verify+=0.42')
        .call(() => setText('.agent-workflow__result-status', 'VERIFYING'), null, 'verify+=0.42')
        .to('.agent-workflow__evidence', { opacity: 1, stagger: 0.08, duration: 0.22 }, 'verify+=0.55')
        .call(() => setText('.agent-workflow__result-status', 'VERIFIED'), null, 'verify+=0.88')
        .to('.agent-workflow__result-mark', { opacity: 1, duration: 0.24 }, 'verify+=0.88')
        .call(() => setText('.agent-workflow__agent-status', 'READY'), null, 'verify+=0.9')

        timelineRef.current = timeline
        timeline.play(0)
      }, root)
    } finally {
      preparingRef.current = false
      if (mountedRef.current) setIsPreparing(false)
    }
  }

  return (
    <figure className="agent-workflow" ref={rootRef} data-running="false">
      <figcaption>
        <h3>{msg('workflowTitle')}</h3>
        {!reduceMotion && (
          <button
            type="button"
            className="agent-workflow__replay"
            onClick={replay}
            disabled={isPreparing}
            aria-busy={isPreparing}
            aria-label={isPreparing ? msg('loadingWorkflow') : msg('playWorkflow')}
            data-tip={isPreparing ? msg('loadingWorkflow') : msg('playWorkflow')}
          >
            <span aria-hidden="true">↻</span>
          </button>
        )}
      </figcaption>
      <div className="agent-workflow__stage">
        <svg viewBox="20 0 720 270" role="img" aria-labelledby="agent-workflow-title agent-workflow-desc">
          <title id="agent-workflow-title">{msg('verifiableAgentWorkflow')}</title>
          <desc id="agent-workflow-desc">{msg('flowDescription')}</desc>

          <g fill="none">
            <path className="agent-workflow__edge agent-workflow__edge--input" pathLength="1" d="M145 135 H236" />
            <path className="agent-workflow__edge agent-workflow__edge--tool" pathLength="1" d="M344 135 C386 135 386 61 430 61" />
            <path className="agent-workflow__edge agent-workflow__edge--tool" pathLength="1" d="M344 135 H430" />
            <path className="agent-workflow__edge agent-workflow__edge--tool" pathLength="1" d="M344 135 C386 135 386 209 430 209" />
            <path className="agent-workflow__edge agent-workflow__edge--result" pathLength="1" d="M530 61 C572 61 572 135 615 135" />
            <path className="agent-workflow__edge agent-workflow__edge--result" pathLength="1" d="M530 135 H615" />
            <path className="agent-workflow__edge agent-workflow__edge--result" pathLength="1" d="M530 209 C572 209 572 135 615 135" />
          </g>

          <g className="agent-workflow__packets" aria-hidden="true">
            <circle className="agent-workflow__packet agent-workflow__packet--input" cx="145" cy="135" r="3.5" />
            <circle className="agent-workflow__packet agent-workflow__packet--out" cx="344" cy="135" r="3.5" />
            <circle className="agent-workflow__packet agent-workflow__packet--out" cx="344" cy="135" r="3.5" />
            <circle className="agent-workflow__packet agent-workflow__packet--out" cx="344" cy="135" r="3.5" />
            <circle className="agent-workflow__packet agent-workflow__packet--return" cx="530" cy="61" r="3.5" />
            <circle className="agent-workflow__packet agent-workflow__packet--return" cx="530" cy="135" r="3.5" />
            <circle className="agent-workflow__packet agent-workflow__packet--return" cx="530" cy="209" r="3.5" />
          </g>

          <g className="agent-workflow__node agent-workflow__node--input">
            <rect x="35" y="101" width="110" height="68" rx="8" />
            <path className="agent-workflow__document" d="M76 108 H98 L105 115 V134 H76 Z M98 108 V115 H105" />
            <path className="agent-workflow__document-line" d="M82 118 H95 M82 123 H99 M82 128 H92" />
            <rect className="agent-workflow__scan" x="73" y="108" width="35" height="2" rx="1" />
            <text x="90" y="157" textAnchor="middle">INPUT</text>
          </g>

          <g className="agent-workflow__node agent-workflow__node--agent agent-workflow__node--primary">
            <rect x="236" y="92" width="108" height="86" rx="8" />
            <circle className="agent-workflow__agent-core" cx="290" cy="118" r="7" />
            <circle className="agent-workflow__agent-ring" cx="290" cy="118" r="12" />
            <text x="290" y="145" textAnchor="middle">AGENT</text>
            <text className="agent-workflow__node-note agent-workflow__agent-status" x="290" y="164" textAnchor="middle">READY</text>
          </g>

          {[
            { y: 33, name: 'MCP' },
            { y: 107, name: 'CODE' },
            { y: 181, name: 'DOCS' },
          ].map(tool => (
            <g key={tool.name} className="agent-workflow__node agent-workflow__node--tool">
              <rect x="430" y={tool.y} width="100" height="56" rx="8" />
              <text x="480" y={tool.y + 24} textAnchor="middle">{tool.name}</text>
              <text className="agent-workflow__node-note agent-workflow__tool-status" x="480" y={tool.y + 42} textAnchor="middle">DONE</text>
              <rect className="agent-workflow__tool-meter" x="443" y={tool.y + 49} width="74" height="2" rx="1" />
            </g>
          ))}

          <g className="agent-workflow__node agent-workflow__node--result">
            <rect x="615" y="92" width="110" height="86" rx="8" />
            <text x="670" y="119" textAnchor="middle">RESULT</text>
            <text className="agent-workflow__node-note agent-workflow__result-status" x="670" y="139" textAnchor="middle">VERIFIED</text>
            <g className="agent-workflow__evidence">
              <rect x="638" y="149" width="34" height="3" rx="1.5" />
              <rect x="638" y="156" width="22" height="3" rx="1.5" />
            </g>
            <path className="agent-workflow__result-mark" d="M680 154 l5 5 10 -12" />
          </g>
        </svg>
        <div className="agent-workflow__legend" aria-hidden="true"><span>{msg('understand')}</span><span>{msg('invoke')}</span><span>{msg('verify')}</span></div>
      </div>
    </figure>
  )
}
