import { messages } from './index.js'
import zh from './zh-CN/terminal.json' with { type: 'json' }
import en from './en/terminal.json' with { type: 'json' }

export const msg = messages('terminal', zh, en)
