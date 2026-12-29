// Shared artwork only. Both views supply their own locations, people and events.
export const project = (x, y) => [500 + (x - y) * 71, 131 + (x + y) * 35.5]
const road = [0, 2, 4, 6]
const roofs = ['#c76546', '#477c96', '#8f5548', '#668a8c', '#509465', '#d05336', '#4c899a', '#475a89', '#cf8349']

function Tree({ x, y, small = false }) {
  return (
    <g transform={'translate(' + x + ' ' + y + ') scale(' + (small ? 0.64 : 0.88) + ')'}>
      <ellipse cy="2" rx="19" ry="8" fill="#173e3566" />
      <path fill="#734938" d="M-4 0v-23h8V0Z" />
      <path fill="#205945" d="M-23-17v-16h5v-12h6v-9h8v-6H8v6h7v10h5v12h4v14H13v5h-24v-4Z" />
      <path fill="#469463" d="M-23-22v-11h5v-12h6v-9h8v-6H8v6h6v13H6v10h-8v9Z" />
      <path fill="#9ccf70" d="M-18-35v-10h6v-9h9v-4H5v6h-9v9h-7v8Z" />
    </g>
  )
}

export function Block({ showLabel = true, id, kind, name, active, night, interactive, highlight, inside }) {
  const h = kind === 'office' ? 88 : kind === 'library' ? 68 : 47
  const civic = kind !== 'house'
  const color = roofs[id]
  const lit = night || active
  return (
    <>
      <path fill="#547455" d="M-107 3L0-51 107 3 0 57Z" />
      <path fill={kind === 'park' ? '#81b766' : '#b8b983'} d="M-107 0L0-54 107 0 0 54Z" />
      <path d="M-78 10L-25 36 3 22 50 46" stroke="#f7dfaf" strokeWidth="11" fill="none" />
      <Tree x={-76} y={1} small />
      <Tree x={72} y={3} />
      {kind === 'park' ? (
        <>
          <Tree x={-36} y={-20} />
          <Tree x={18} y={-25} small />
          <ellipse rx="42" ry="20" fill="#407466" />
          <ellipse cy="-4" rx="42" ry="20" fill="#ffefbf" />
          <ellipse cy="-5" rx="35" ry="15" fill="#49a6bf" />
          <path stroke="#fffbcf" strokeWidth="5" fill="none" d="M-12-6Q-11-38 0-13Q11-38 12-6M0-8v-25" />
          <Tree x={-44} y={25} small />
          {active && (
            <g className="town-song" fontSize="30" fill="#4d2f45">
              <text x="29" y="-20">
                ♫
              </text>
            </g>
          )}
        </>
      ) : (
        <g transform="translate(0 22)">
          <path d="M-50-21L0 4 54-23 70-16 12 17Z" fill="#3c423951" />
          <g transform="matrix(1 .5 0 1 -54 -27)">
            <rect y={-h} width="54" height={h} fill="#ffe0a1" />
            <rect y="-6" width="54" height="6" fill="#ae7957" />
            <rect x="28" y="-26" width="16" height="26" fill="#594436" />
            <rect x="31" y="-23" width="10" height="12" fill={lit ? '#ffcf6b' : '#468096'} />
            {[0, 1, 2].map((i) =>
              i === 0 || h > 60 ? (
                <g key={i} transform={'translate(' + (7 + i * 15) + ' ' + (i === 0 ? -29 : -55) + ')'}>
                  <rect width="12" height="17" fill={lit ? '#ffb545' : '#36536d'} />
                  <path d="M2 13V2H9M1 7H11" stroke={lit ? '#fff6a3' : '#99d3da'} fill="none" strokeWidth="2" />
                  <path d="M-2 18H14" stroke="#8b6954" strokeWidth="3" />
                </g>
              ) : null,
            )}
            {kind === 'cafe' &&
              Array.from({ length: 7 }, (_, i) => (
                <path
                  key={i}
                  transform={'translate(' + i * 8 + ' 0)'}
                  fill={i % 2 ? '#fff1cc' : '#e86847'}
                  d="M-1-40H7L2-25H-6Z"
                />
              ))}
          </g>
          <g transform="matrix(1 -.5 0 1 0 0)">
            <rect y={-h} width="54" height={h} fill="#bf8860" />
            <rect y="-6" width="54" height="6" fill="#78503e" />
            {[0, 1, 2].map((i) => (
              <g key={i}>
                {Array.from({ length: Math.floor(h / 21) }, (_, j) => (
                  <rect
                    key={j}
                    x={6 + i * 15}
                    y={-21 - j * 20}
                    width="10"
                    height="13"
                    fill={lit ? '#ffe19a' : '#24425c'}
                    stroke="#855840"
                    strokeWidth="2"
                  />
                ))}
              </g>
            ))}
          </g>
          {interactive && (
            <g transform={'translate(0 ' + -h + ')'}>
              <path fill="#f9d69a" d="M-56-26 0-54 56-26 0 1Z" />
              <path fill="#9c6345" d="M-47-27 -7-47 1-43 -39-23Z" />
              {inside.map((p, i) => (
                <g
                  key={p.id}
                  transform={'translate(' + ((i % 4) - 1.5) * 13 + ' ' + (-38 + Math.floor(i / 4) * 12) + ')'}
                >
                  <rect width="9" height="10" x="-4" fill={p.color} stroke="#293846" strokeWidth="2" />
                  <rect width="9" height="6" x="-4" y="-5" fill="#f6c790" />
                  <rect width="11" height="4" x="-5" y="-8" fill="#533541" />
                </g>
              ))}
            </g>
          )}
          <g
            className={interactive && (highlight || active) ? 'raised-roof' : ''}
            transform={'translate(0 ' + -h + ')'}
          >
            <path d="M-60-28V-21L0 9 60-21V-28Z" fill="#603a3a" />
            <path d="M-60-28L0 2 60-28 0-58Z" fill={color} />
            {civic ? (
              <>
                <path d="M-54-29L0-55 54-29 0-2Z" stroke="#fce8b799" strokeWidth="2" fill="none" />
                <path d="M-26-26L0-39 25-26 0-13Z" fill="#1a354f77" />
                <path d="M-26-32L0-45 25-32 0-19Z" fill="#f3cc92" />
                <path d="M-18-32L0-41 18-32 0-23Z" fill="#658b99" />
                {kind === 'station' && (
                  <>
                    <path d="M0-29V-74" stroke="#794b37" strokeWidth="4" />
                    <path d="M2-74H25L18-65 26-58H2Z" fill="#ea6542" />
                  </>
                )}
              </>
            ) : (
              <>
                <path d="M-60-28L-30-68 30-38 0 2Z" fill={color} />
                <path d="M0 2L30-38 60-28Z" fill="#ffe4ab" />
                <path d="M-30-68L30-38 60-28 0-58Z" fill="#733537" />
                {[0, 1, 2, 3].map((i) => (
                  <path
                    key={i}
                    d="M-55-35L5-5"
                    transform={'translate(' + i * 6 + ' ' + -i * 8 + ')'}
                    stroke="#ffcd8655"
                    strokeWidth="3"
                  />
                ))}
                <path d="M-33-67L30-36 60-26" fill="none" stroke="#ffd292" strokeWidth="4" />
              </>
            )}
          </g>
        </g>
      )}
      {highlight && <path d="M-108 0L0-54 108 0 0 54Z" fill="#ffe89733" stroke="#ffdf92" strokeWidth="4" />}
      {showLabel && civic && !interactive && (
        <g className="building-sign" transform={'translate(0 ' + (kind === 'park' ? -86 : -h - 64) + ')'}>
          <rect
            x="-45"
            y="-18"
            width="90"
            height="32"
            rx="6"
            fill={active ? '#ffce84' : '#142338'}
            stroke="#ecc584"
          />
          <text y="5" fontSize="18" fontWeight="600" textAnchor="middle" fill={active ? '#142338' : '#fff3d2'}>
            {name}
          </text>
        </g>
      )}
    </>
  )
}

export function TownGround() {
  return (
    <>
      {' '}
      <path d="M28 131H972M500 10V606" stroke="#bae5ff20" strokeDasharray="3 9" />
      <path d="M39 344 500 114 961 344V372L500 602 39 372Z" fill="#23434f" stroke="#4f828a" strokeWidth="2" />
      <path d="M39 344 500 574 961 344V353L500 583 39 353Z" fill="#54ad99" />
      <path d="M39 344 500 114 961 344 500 574Z" fill="#547767" stroke="#a0b677" strokeWidth="4" />
      {road.map((n) =>
        [true, false].map((vertical) => {
          const [x, y] = vertical ? project(n, 0) : project(0, n)
          const [a, b] = vertical ? project(n, 6) : project(6, n)
          return (
            <g key={n + '-' + vertical}>
              <path
                d={'M' + x + ' ' + y + 'L' + a + ' ' + b}
                stroke="#6c7a7d"
                strokeWidth="23"
                strokeLinecap="round"
              />
              <path
                d={'M' + x + ' ' + y + 'L' + a + ' ' + b}
                stroke="#e3d7a8"
                strokeDasharray="9 13"
                strokeWidth="2"
              />
            </g>
          )
        }),
      )}
    </>
  )
}

export function ResidentGlyph({ id }) {
  return (
    <svg viewBox="0 0 32 48" shapeRendering="crispEdges" aria-hidden>
      <ellipse cx="16" cy="42" rx="15" ry="5" fill="#11293d70" />
      <path d="M9 31h14v11h-6v-6h-2v6H9Z" fill="#162039" />
      <path d="M8 21h16v3h4v9H4v-9h4Z" fill="var(--jacket)" stroke="#25304a" strokeWidth="2" />
      <path d="M8 7h17v14h-5v4h-9v-4H8Z" fill="#ffd6a0" />
      <path d="M4 19V7h4V3h16v4h4v7H17v-3h-5v8Z" fill={id % 3 ? '#4d3341' : '#6f4230'} />
      <path d="M15 15h2v3h-2zm7 0h2v3h-2z" fill="#231d33" />
      {id % 2 === 0 && <path d="M4 6h22v3h4v3H4Z" fill="var(--jacket)" />}
    </svg>
  )
}
