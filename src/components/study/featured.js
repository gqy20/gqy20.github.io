import { PiPlanetLight, PiFilesLight, PiCpuLight } from 'react-icons/pi'

export const featured = [
  {
    id: 'trumanworld', name: 'TrumanWorld', Icon: PiPlanetLight,
    topic: '多智能体社会', question: '一座小城怎样记住一件事？',
    text: '一次相遇改变居民的关系，也改变下一次选择。',
  },
  {
    id: 'issuelab', name: 'IssueLab', Icon: PiFilesLight,
    topic: '科研协作', question: '摘要为空，就该排除吗？',
    text: '摘要只是没显示。复核后，保留一篇，排除一篇。',
  },
  {
    id: 'article-mcp', name: 'article-mcp', Icon: PiCpuLight,
    topic: '学术检索', question: '一句提问怎样变成一份文献清单？',
    text: '并行检索多个来源，合并重复记录，保留每篇论文的出处。',
  },
]
