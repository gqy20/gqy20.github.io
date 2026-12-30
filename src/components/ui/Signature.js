import { createElement as h, Fragment } from 'react'

// The client and the static publisher share the same outlines.
const g = 'M78 44C75 35 72 32 64 33C50 34 32 55 31 68C30 82 51 66 64 51L78 34C82 28 91 30 89 36C84 52 70 87 57 103C48 115 34 122 23 122C-2 122 6 105 26 94C47 82 75 74 92 63L94 66C74 80 47 88 29 99C15 108 12 117 23 117C43 116 57 78 68 56C60 67 43 84 30 82C3 79 29 28 62 27C75 26 80 30 82 40Z'
const q = 'M142 41C140 32 136 30 130 30C117 30 97 53 97 68C97 81 129 50 143 30C146 25 155 26 154 32C148 53 130 90 129 102C129 105 130 105 133 102C145 89 156 63 169 42L173 44C163 61 149 97 135 109C128 116 117 111 116 104C116 95 125 71 133 54C120 68 109 80 96 81C85 81 80 72 86 57C93 39 114 23 131 24C140 24 146 30 147 38Z'
const y = 'M165 49C171 32 172 27 177 26C181 25 186 28 183 34C178 46 172 57 172 66C172 79 194 53 207 31C210 25 221 25 219 32C211 55 198 92 181 110C171 121 159 126 149 125C134 124 136 112 153 101C176 85 234 65 284 65C293 65 299 68 297 70C294 73 284 70 273 71C231 74 181 91 158 105C145 113 142 121 151 120C167 118 183 87 196 56C189 66 179 78 169 78C156 78 157 65 165 49Z'
const two = 'M231 31C234 20 246 13 255 15C264 17 264 26 256 34C251 39 242 44 235 48C245 47 250 44 255 46C259 47 257 51 255 52C244 51 233 56 226 56C222 56 221 52 224 49C234 40 253 32 253 23C253 17 242 21 237 31C235 35 230 35 231 31Z'
const zero = 'M281 13C302 9 295 48 273 53C251 58 258 18 281 13ZM282 18C271 20 261 51 273 48C284 45 295 15 282 18Z'

function Emblem({ compact }) {
  return h('svg', {
    'aria-hidden': true,
    className: compact ? 'brand-symbol compact' : 'brand-symbol',
    viewBox: '0 0 100 100',
    width: compact ? 32 : 44,
    height: compact ? 32 : undefined,
  },
  h('path', {
    fill: 'var(--nav-color, var(--dt-ink))',
    d: 'M50 4L92 26L78 34L50 19L22 34V65L50 80L78 65V53L51 67L37 60L92 31V73L50 96L8 73V26Z',
  }),
  h('path', {
    className: 'brand-light', fill: 'var(--nav-mark, var(--dt-accent))',
    d: 'M30 39L50 28L70 39L50 50Z',
  }),
  h('path', {
    className: 'brand-trace', fill: 'none', stroke: '#ffbd54', strokeWidth: 7,
    opacity: 0, strokeLinecap: 'round', pathLength: 1,
    d: 'M49 60L85 42V69L50 88L15 69V30L50 12L81 28',
  }))
}

function Wordmark() {
  return h('svg', {
    'aria-hidden': true,
    className: 'signature',
    viewBox: '0 -1 304 129',
    width: 104,
    fill: 'currentColor',
  }, h('g', { transform: 'translate(-2 -5) rotate(-3 147 67)' },
    h('path', { d: g }),
    h('path', { d: q }),
    h('path', { d: y }),
    h('g', { fill: 'var(--nav-mark, var(--dt-accent))' },
      h('path', { d: two }),
      h('path', { d: zero, fillRule: 'evenodd' }),
    ),
  ))
}

export default function Signature({ compact = false }) {
  return h(Fragment, null, h(Emblem, { compact }), !compact && h(Wordmark))
}
