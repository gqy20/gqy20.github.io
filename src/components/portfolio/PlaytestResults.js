import { createElement as h } from 'react'
import { msg } from '../../i18n/portfolio.js'
import { locale } from '../../i18n/routes.js'

// Full runs, independent of the duration and playback rate of the public clip.
const runs = [
  { minutes: 17, steps: 705 },
  { minutes: 20, steps: 604 },
]

export default function PlaytestResults({ language: lng = locale }) {
  return h('section', { id: 'feedback', tabIndex: -1, className: 'trial-stats' },
    h('header', null,
      h('h2', null, msg('twoIndependentBlindPlaytests', { lng })),
      h('p', null, msg('blindPlaytestOverview', { lng })),
    ),
    runs.map(({ minutes, steps }, index) =>
      h('div', { key: index },
        h('h3', null, msg(index === 0 ? 'run1' : 'run2', { lng })),
        h('strong', null, msg('runMinutes', { lng, minutes })),
        h('small', null, msg('verifiedSteps', { lng, steps })),
      ),
    ),
  )
}
