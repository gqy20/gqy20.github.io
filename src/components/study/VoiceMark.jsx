export const colors = ['#92bfff', '#89dfc4', '#ffc27b', '#cfb1ff']
export function VoiceMark({ index }) {
  return (
    <svg className="voice-mark" width="36" height="36" viewBox="0 0 36 36" aria-hidden>
      <rect x="1" y="1" width="34" height="34" rx="11" fill={colors[index]} />
      <g fill="#17293a">
        <path
          d={
            [
              'M9 11h18v13H9zM13 7h10v4H13z',
              'M8 13h4V8h12v5h4v12H8Z',
              'M8 10h5v3h10v-3h5v15H8z',
              'M13 8h10v4h4v12h-4v4H13v-4H9V12h4Z',
            ][index]
          }
        />
        <path d="M13 16h3v4h-3zm7 0h3v4h-3z" fill={colors[index]} />
      </g>
    </svg>
  )
}
