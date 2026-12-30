import { locale } from '../i18n/routes.js'
import { identity } from './en/editorial.js'
const taglineZh = '我喜欢把好奇心写成代码。'
const interestsZh = '探索智能体的记忆、工具与协作，也做一些有趣的小东西。'
const introductionZh = [
  '我做的第一个工具叫 pub2tts。论文读不完，我就写了个脚本，把摘要念给自己听。',
  '后来，我让几个智能体读同一篇论文。比起它们给出的答案，我更想知道，它们从哪一句开始有了分歧。',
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
