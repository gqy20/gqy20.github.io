// First arXiv submission year. An edge means a shared editorial topic, never a citation.
export const papers = [
  [
    '2304.03442',
    'Generative Agents',
    'Park',
    ['记忆', '社会', '规划'],
    '把观察整理为记忆、反思和计划，观察虚拟社区中的日常互动。',
  ],
  ['2310.08560', 'MemGPT', 'Packer', ['记忆', '上下文'], '在有限的上下文中，按需调入较长期的信息。'],
  ['2210.03629', 'ReAct', 'Yao', ['推理', '行动'], '交替产生推理与行动，让环境反馈参与下一步决策。'],
  [
    '2303.11366',
    'Reflexion',
    'Shinn',
    ['记忆', '推理', '反思'],
    '把任务反馈写成可供下一次尝试参考的文字。',
  ],
  ['2005.11401', 'RAG', 'Lewis', ['检索', '记忆'], '从外部文档检索相关片段，用于知识密集型生成任务。'],
  ['2305.16291', 'Voyager', 'Wang', ['行动', '规划', '技能'], '通过探索和反馈积累可重复使用的技能。'],
  [
    '2402.17753',
    'LoCoMo',
    'Maharana',
    ['记忆', '对话', '评测'],
    '用长跨度对话评估智能体能否记住早期发生的事情。',
  ],
].map(([id, name, author, tags, summary]) => ({
  id,
  name,
  author,
  tags,
  summary,
  year: 2000 + Number(id.slice(0, 2)),
  url: 'https://arxiv.org/abs/' + id,
}))

export const related = (a, b) => a.tags.filter((tag) => b.tags.includes(tag))

export function filterPapers(term, year) {
  const words = term
    .trim()
    .toLowerCase()
    .replace(/\bagents?\b/g, '智能体')
    .replaceAll('memory', '记忆')
    .trim()
    .split(/\s+/)
  return papers.filter((p) => {
    const corpus = [p.name, p.id, p.author, p.summary, ...p.tags, p.name === 'RAG' ? '' : '智能体']
      .join(' ')
      .toLowerCase()
    return p.year <= year && words.every((word) => corpus.includes(word))
  })
}

export const sample = [
  {
    id: 'A',
    name: '候选 A',
    title: 'PMID 42086051',
    url: 'https://github.com/gqy20/IssueLab/issues/188',
    summary: '独立复核确认原始摘要存在，内容符合研究主题。',
    verdict: '保留',
  },
  {
    id: 'B',
    name: '候选 B',
    title: '字面匹配的候选',
    url: 'https://github.com/gqy20/IssueLab/issues/188',
    summary: '摘要存在，但只有字面匹配，研究主题不符。',
    verdict: '排除',
  },
]
