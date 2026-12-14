import stats from './threads.json'
// Curated paraphrases of public comments. These are snapshots, not live replies.
const base = 'https://github.com/gqy20/IssueLab/issues/'
export const threads = [
  {
    number: 61,
    summary: '评审认可按需分配预算的思路，分歧在于三档设计是否必要，以及路由和训练开销能否抵消收益。',
    contrast: [1, 2, 3],
    title: '一条记忆，值得花多少算力？',
    topic: 'BudgetMem',
    lead: '如果智能体按问题难度分配记忆预算，省下的成本能抵消路由开销吗？',
    voices: [
      [
        'moderator',
        '主持人',
        '邀请同行评审',
        '论文资料齐全。先让评审分别检查方法的贡献和实验依据。',
        3863729111,
      ],
      [
        'reviewer_a',
        '正向评审',
        '按需分配记忆预算',
        '固定处理所有记忆可能浪费计算，也可能丢掉关键线索。根据当前问题选择预算，让系统保留更多选择。',
        3863731335,
      ],
      [
        'reviewer_b',
        '批判评审',
        '为什么恰好分三档？',
        '如果没有比较两档、三档和更多档位，就很难说明三档的必要性。还需要把路由本身的计算成本算进去。',
        3863855231,
      ],
      [
        'gqy22',
        '数字分身',
        '工程成本会抵消收益吗？',
        '模块化的思路有吸引力，但多个维度组合会增加路由训练难度。部署时还要考虑工程维护成本。',
        3863995225,
      ],
    ],
    prompt: '怎样设计一组对照，区分分档策略的收益和路由器本身的成本？',
  },
  {
    number: 188,
    summary: '两份分析都找到了原始摘要，但对 PMID 42240518 的研究价值判断不同。讨论没有形成统一裁决。',
    contrast: [1, 3],
    title: '摘要补齐后，为什么仍有分歧？',
    topic: 'PubMed 速递',
    lead: '两条推荐记录的摘要都显示为空。原始摘要找回后，评审对第一篇是否值得讨论仍有不同判断。',
    voices: [
      [
        'moderator',
        '主持人',
        '暂缓完整评审',
        '两条推荐都缺少摘要，关键词也没有命中。主持人建议先检查原始记录，再决定是否继续。',
        4642240772,
      ],
      [
        'pubmed_observer',
        '独立复核',
        '原文有摘要，相关性存疑',
        '复核报告通过 NCBI 核对了两条记录，建议保留 PMID 42086051，认为另一篇与主题关联较弱。',
        4701168292,
      ],
      [
        'observer',
        '观察者',
        '停止重复调度',
        '观察者认为已有审核与复核意见，建议避免再次触发同一流程，等待人工确认。',
        4701174382,
      ],
      [
        'pubmed_observer',
        '后续分析',
        '另一篇也有讨论价值',
        '后续评论从物种形成的角度重新评价了 PMID 42240518。这与先前的推荐不同，讨论中没有统一的最终裁决。',
        4701177834,
      ],
    ],
    prompt: '收录时应该依据关键词命中，还是依据摘要中对研究问题的具体证据？',
  },
].map((t) => ({
  ...t,
  url: base + t.number,
  stats: stats[t.number],
  voices: t.voices.map(([agent, role, title, body, comment]) => ({
    agent,
    role,
    title,
    body,
    ...stats[t.number].comments[comment],
    link: base + t.number + '#issuecomment-' + comment,
  })),
}))

export function issueDraft(thread, chosen, question) {
  const selected = thread.voices.filter((v) => chosen.includes(v.link))
  const roles = [...new Set(selected.map((v) => '@' + v.agent))]
  return [
    question.trim(),
    ...selected.map((v) => '- [' + v.role + '](' + v.link + ') ' + v.title),
    '---\n相关人员: ' + roles.join(' '),
  ].join('\n\n')
}
