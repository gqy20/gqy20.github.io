import { locale } from '../../i18n/routes.js'
import { features } from '../../data/en/editorial.js'
import { PiPlanetLight, PiFilesLight, PiCpuLight } from 'react-icons/pi'

const source = [
  {
    id: 'trumanworld',
    caption: '多智能体社会模拟',
    action: '微型小镇实验',
    name: 'TrumanWorld',
    Icon: PiPlanetLight,
    topic: '多智能体社会',
    question: '一座小城怎样记住一件事？',
    text: '在微型实验中让咖啡免费，观察消息如何在 10 位居民间传开。',
  },
  {
    id: 'issuelab',
    caption: '论文协作评审',
    action: '进入讨论',
    name: 'IssueLab',
    Icon: PiFilesLight,
    topic: '科研协作',
    question: '一篇论文，四种视角',
    text: '在同一条 GitHub Issue 里，看不同角色如何提出质疑、补充证据。',
  },
  {
    id: 'article-mcp',
    caption: '文献检索与引用',
    action: '探索图谱',
    name: 'article-mcp',
    Icon: PiCpuLight,
    topic: '学术检索',
    question: '一句提问怎样变成一份文献清单？',
    text: '从一个问题出发，沿引用找到相关研究。',
  },
]

export const featuredFor = language => language === 'en'
  ? source.map(item => ({ ...item, ...features[item.id] })) : source
export const featured = featuredFor(locale)
