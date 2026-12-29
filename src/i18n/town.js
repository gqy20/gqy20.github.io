import { messages } from './index.js'
import zh from './zh-CN/town.json' with { type: 'json' }
import en from './en/town.json' with { type: 'json' }

export const msg = messages('town', zh, en)
