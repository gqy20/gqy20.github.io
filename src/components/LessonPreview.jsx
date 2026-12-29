import { GIT_COURSE } from '../data/gitCourse.js'
import { msg } from '../i18n/course.js'
import CourseCover from './CourseCover.jsx'

const labels = {
  '01': ['blob', 'tree', 'commit'],
  '02': [msg('workingTree'), msg('index'), msg('repository')],
  '03': ['tree', 'parent', 'message'],
  '08': ['--soft', '--mixed', '--hard'],
}

// These previews describe a chapter; only the lab mutates the example repository.
export default function LessonPreview({ episode }) {
  const id = episode.number
  const merge = id === '06'
  const replay = id === '07'
  return (
    <div className="lesson-peek" aria-hidden="true">
      {episode.season !== GIT_COURSE.seasons[0] ? (
        <CourseCover episode={episode} />
      ) : (
        <>
          <small>
            EP.{id}　/　{episode.short}
          </small>
          <svg viewBox="0 0 600 220">
            {labels[id] ? (
              labels[id].map((text, i) => (
                <g key={text} className="peek-in" style={{ animationDelay: i * 0.12 + 's' }}>
                  <rect
                    x={30 + 185 * i}
                    y="64"
                    width="166"
                    height="90"
                    rx="12"
                    fill="currentColor"
                    opacity=".06"
                  />
                  <text x={113 + 185 * i} y="116">
                    {text}
                  </text>
                </g>
              ))
            ) : (
              <>
                <path d="M64 142H530" stroke="var(--peek-main)" strokeWidth="4" fill="none" />
                {merge && (
                  <path
                    className="peek-path"
                    pathLength="1"
                    d="M213 142C262 142 268 58 324 58H402C470 58 461 142 530 142"
                    fill="none"
                    strokeWidth="4"
                    stroke="var(--peek-branch)"
                  />
                )}
                {replay && (
                  <path
                    d="M213 142L288 65H385"
                    stroke="currentColor"
                    opacity=".28"
                    strokeDasharray="5 4"
                    strokeWidth="3"
                    fill="none"
                  />
                )}
                {[64, 213, 365, 530].map((x, i) => (
                  <g key={x} className="peek-in" style={{ animationDelay: i * 0.08 + 's' }}>
                    <circle cx={x} cy="142" r="17" fill="var(--peek-main)" />
                    <text x={x} y="196">
                      C{i}
                    </text>
                  </g>
                ))}
                {merge &&
                  [324, 402].map((x) => <circle key={x} cx={x} cy="58" r="15" fill="var(--peek-branch)" />)}
                {replay &&
                  [288, 385].map((x, i) => (
                    <circle
                      key={x}
                      className="peek-replay"
                      style={{ animationDelay: i * 0.22 + 's' }}
                      cx={x}
                      cy="65"
                      r="14"
                      fill="var(--peek-branch)"
                    />
                  ))}
                {!merge && !replay && (
                  <g className="peek-in">
                    <text x="530" y="97">
                      main
                    </text>
                    <text
                      x="530"
                      y="50"
                      className={id === '05' ? 'peek-head' : ''}
                      style={{ fill: 'var(--peek-branch)' }}
                    >
                      {id === '05' ? 'HEAD' : 'feature'}
                    </text>
                  </g>
                )}
              </>
            )}
          </svg>
          <strong>{episode.topic}</strong>
        </>
      )}
    </div>
  )
}
