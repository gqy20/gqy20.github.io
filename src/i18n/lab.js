import { messages } from './index.js'
import zh from './zh-CN/lab.json' with { type: 'json' }
import en from './en/lab.json' with { type: 'json' }

export const msg = messages('lab', zh, en)
