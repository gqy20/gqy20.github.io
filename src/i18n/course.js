import { messages } from './index.js'
import zh from './zh-CN/course.json' with { type: 'json' }
import en from './en/course.json' with { type: 'json' }

export const msg = messages('course', zh, en)
