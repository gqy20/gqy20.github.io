// Coordinates follow the original square room drawing. These small previews
// sit on the same paper as the hotspots and never intercept the room link.
const windows = [
  [82, 335],
  [94, 348],
  [137, 342],
  [147, 354],
  [183, 314],
  [191, 325],
  [216, 303],
  [228, 314],
  [256, 297],
  [276, 261],
  [285, 272],
  [327, 270],
  [338, 279],
]

function Town() {
  return (
    <>
      <g className="ink-lights" fill="#ffc55c">
        {windows.map(([x, y], i) => (
          <rect key={x} x={x} y={y} width="5" height="7" rx="1" style={{ '--order': i }} />
        ))}
      </g>
      <g transform="translate(462 354) skewY(8)">
        <path fill="#173753" d="M0 0h119v90H0z" />
        <path fill="#51786d" d="M0 41 62 12l57 24v54H0z" />
        <path stroke="#ddbb86" strokeWidth="7" fill="none" d="m0 37 98 49m21-49L20 86" />
        {[
          [9, 42],
          [46, 24],
          [83, 45],
        ].map(([x, y]) => (
          <g key={x} transform={`translate(${x} ${y})`}>
            <path fill="#ffe0a6" d="M2 0h19v17H2z" />
            <path fill="#ee8351" d="M-2 1 11-11 25 1z" />
            <path fill="#673632" d="M10 9h5v8h-5z" />
          </g>
        ))}
        <path className="ink-message" fill="none" stroke="#ffedac" strokeWidth="2" strokeDasharray="3 4" d="M19 52 56 33 96 53" />
        <circle className="ink-agent" cx="60" cy="66" r="4" fill="#fff" />
        <circle className="ink-agent second" cx="77" cy="57" r="4" fill="#fbb449" />
      </g>
    </>
  )
}

function Discussion() {
  return (
    <>
      <g fillOpacity=".58">
        <path fill="#ffbb58" d="m636 313 36 6v56l-36-5z" />
        <path fill="#ed8152" d="m681 320 47 7v53l-47-7z" />
        <path fill="#61bca7" d="m659 380 31 5v31l-31-5z" />
      </g>
      <g transform="translate(462 354) skewY(8)">
        <path fill="#162d4b" d="M0 0h119v90H0z" />
        {['#ffbe6c', '#8cdccb', '#ff956f'].map((color, i) => (
          <g className="ink-comment" style={{ "--order": i }} key={color} transform={`translate(${i === 1 ? 32 : 9} ${10 + i * 24})`}>
            <circle fill={color} cx="7" cy="7" r="6" />
            <path fill={color} d="M20 0h53v14H26l-6 5z" />
            <path className="ink-typing" stroke="#203052" strokeWidth="2.5" d="M28 7h32" />
          </g>
        ))}
      </g>
    </>
  )
}

function Citations() {
  return (
    <>
      <path
        fill="#ffb54c"
        fillOpacity=".6"
        d="m474 179 9 1v52l-9-2z m28 1 9 3v54l-9-2z m71 12 10 1v56l-10-2z m58 13 17 4v55l-17-3z m43 6 24 5v53l-24-4z M490 258l18 3v44l-18-3z"
      />
      <g transform="translate(462 354) skewY(8)">
        <path fill="#162d4b" d="M0 0h119v90H0z" />
        <path
          className="ink-network" pathLength="1"
          stroke="#9ddaca"
          fill="none"
          strokeWidth="2"
          d="M14 40 42 17 65 46 34 68 14 40 65 46 96 21 104 60 65 46"
        />
        {[
          [14, 40],
          [42, 17],
          [65, 46],
          [34, 68],
          [96, 21],
          [104, 60],
        ].map(([x, y]) => (
          <circle className="ink-paper" key={x} cx={x} cy={y} r={x === 65 ? 8 : 5} fill={x === 65 ? '#ffa257' : '#adf2db'} />
        ))}
      </g>
      <g stroke="#bd501f" strokeWidth="2.5" fill="#ffbb67">
        <path className="ink-network ink-trace" pathLength="1" fill="none" d="M360 482 380 468 393 473 415 479 424 486 435 476" />
        {[
          [360, 482],
          [380, 468],
          [393, 473],
          [415, 479],
          [424, 486],
          [435, 476],
        ].map(([x, y]) => (
          <circle key={x} cx={x} cy={y} r="3.8" />
        ))}
      </g>
    </>
  )
}

export default function ProjectInk({ project }) {
  return (
    <svg className="plan-ink" viewBox="0 0 800 800" aria-hidden="true">
      <g data-scene="trumanworld" className={project === 'trumanworld' ? 'lit' : ''}>
        <Town />
      </g>
      <g data-scene="issuelab" className={project === 'issuelab' ? 'lit' : ''}>
        <Discussion />
      </g>
      <g data-scene="article-mcp" className={project === 'article-mcp' ? 'lit' : ''}>
        <Citations />
      </g>
    </svg>
  )
}
