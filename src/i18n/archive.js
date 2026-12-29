import { messages } from './index.js'
import zh from './zh-CN/archive.json' with { type: 'json' }
import en from './en/archive.json' with { type: 'json' }

export const msg = messages('archive', zh, en)
