import { messages } from './index.js'
import zh from './zh-CN/study.json' with { type: 'json' }
import en from './en/study.json' with { type: 'json' }

export const msg = messages('study', zh, en)
