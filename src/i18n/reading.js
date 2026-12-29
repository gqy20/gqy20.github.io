import { messages } from './index.js'
import zh from './zh-CN/reading.json' with { type: 'json' }
import en from './en/reading.json' with { type: 'json' }

export const msg = messages('reading', zh, en)
