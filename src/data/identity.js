import { locale } from '../i18n/routes.js'
import { identity } from './en/editorial.js'
const taglineZh = '我喜欢把好奇心写成代码。'
const interestsZh = '探索智能体的记忆、工具与协作，也做一些有趣的小东西。'
const introductionZh = [
  '我喜欢研究一个想法怎样变成可以运行的东西。',
  '从几行脚本，到能够独立工作的工具，再到拥有记忆、彼此协作的智能体。',
  '有时是为了解决一个实际问题，有时只是想看看，如果这样做，会发生什么。',
  '这间书房收集了其中的一部分。',
]
export const identityFor = language => language === 'en' ? identity : {
  tagline: taglineZh, interests: interestsZh, introduction: introductionZh,
}
export const { tagline, interests, introduction } = identityFor(locale)

export const accounts = {
  GitHub: 'https://github.com/gqy20',
  Gitee: 'https://gitee.com/gqy20',
  Bilibili: 'https://space.bilibili.com/500302320',
  ModelScope: 'https://modelscope.cn/profile/gqy2025',
}
