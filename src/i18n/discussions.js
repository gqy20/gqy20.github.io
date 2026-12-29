import { messages } from './index.js'
import zh from './zh-CN/discussions.json' with { type: 'json' }
import en from './en/discussions.json' with { type: 'json' }

export const msg = messages('discussions', zh, en)
