import './CitationPreview.css'
import { useState } from 'react'
import { papers } from './papers.js'

// Only draw direct references in the local catalogue, never inferred topics.
const points = [
  [50, 49],
  [16, 22],
  [82, 18],
  [83, 75],
  [22, 84],
  [49, 10],
  [48, 91],
]
const centre = papers.find((p) => p.id === '2310.08560') || papers[0]
const nodes = [
  centre,
  ...papers.filter((p) => p !== centre && (centre.refs?.includes(p.id) || p.refs?.includes(centre.id))),
].slice(0, points.length)

export default function CitationPreview({ launch }) {
  const [focus, setFocus] = useState(null)
  return (
    <div className="citation-preview" onMouseLeave={() => setFocus(null)}>
      <svg width="100%" height="100%" aria-hidden>
        {nodes.map((p, i) =>
          nodes.map(
            (q, j) =>
              p.refs?.includes(q.id) && (
                <line
                  key={p.id + q.id}
                  x1={points[i][0] + '%'}
                  y1={points[i][1] + '%'}
                  x2={points[j][0] + '%'}
                  y2={points[j][1] + '%'}
                  data-highlight={focus === i || focus === j}
                />
              ),
          ),
        )}
      </svg>
      {nodes.map((paper, i) => (
        <button
          key={paper.id}
          onPointerEnter={() => setFocus(i)}
          onFocus={() => setFocus(i)}
          onBlur={() => setFocus(null)}
          style={{ left: points[i][0] + '%', top: points[i][1] + '%', animationDelay: i * 55 + 'ms' }}
          onClick={() => launch({ paper: paper.id })}
        >
          <span>{paper.name.replace(/([a-z])([A-Z])/g, '$1\u200b$2')}</span>
        </button>
      ))}
    </div>
  )
}
