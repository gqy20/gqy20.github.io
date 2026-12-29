import { messages } from './index.js'
import zh from './zh-CN/portfolio.json' with { type: 'json' }
import en from './en/portfolio.json' with { type: 'json' }

export const msg = messages('portfolio', zh, en)
