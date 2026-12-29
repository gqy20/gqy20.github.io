import { messages } from './index.js'
import zh from './zh-CN/projects.json' with { type: 'json' }
import en from './en/projects.json' with { type: 'json' }

export const msg = messages('projects', zh, en)
