import { messages } from './index.js'
import zh from './zh-CN/common.json' with { type: 'json' }
import en from './en/common.json' with { type: 'json' }

export const msg = messages('common', zh, en)
