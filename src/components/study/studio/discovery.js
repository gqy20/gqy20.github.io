// Every example can be executed by the same local interpreter as typed input.
export const groups = [
  [
    '试一试',
    [
      ['sky --meteor', '划过夜空的流星'],
      ['bonsai --seed 42', '种一棵树，点击换季'],
      ['swarm 128', '移动指针引导群体'],
      ['projects --orbit', '在星系里找项目'],
      ['ai debate', '三种观点，一轮辩论'],
      ['coffee', '倒杯咖啡，读一篇笔记'],
      ['demo', '重播入场动画'],
      ['shuffle', '随机体验'],
    ],
  ],
  [
    '探索',
    [
      ['whoami', '认识站点作者'],
      ['git graph', '项目创建时间线'],
      ['papers', '论文与引用'],
      ['skills', '项目与工具能力'],
      ['fortune', '抽一张阅读签'],
      ['neofetch', '终端名片'],
      ['projects', '项目目录'],
      ['blog', '博客'],
      ['courses', '课程'],
      ['about', '关于我'],
      ['study', '书房'],
      ['pet', '叫醒 BitCat'],
    ],
  ],
  [
    '动画',
    [
      ['donut', '旋转圆环'],
      ['rain', '字符雨'],
      ['cat', '逗猫'],
      ['sl', '蒸汽列车'],
      ['sand --water', '水与沙的重力实验'],
      ['life --glider', '生命游戏'],
      ['maze --solve', '自动走迷宫'],
      ['stars', '旋转星图'],
      ['swarm 80 --predator', '躲避捕食者'],
      ['bonsai --sakura', '樱花季'],
    ],
  ],
  [
    '智能体',
    [
      ['ai', '进入本地助手'],
      ['ai society', '小镇消息如何传播'],
      ['ai memory', '查看和回放记忆'],
      ['ai remember 小镇下雨了', '写入会话记忆'],
      ['ai dream | stars', '把记忆点亮成星空'],
      ['ai spawn 20 | swarm', '组建一群伙伴'],
      ['ai ps', '查看伙伴'],
      ['ai arena maze', '迷宫竞赛'],
      ['ai ask 最近的任务', '询问任务进度'],
      ['ai fork 0.3', '模拟另一杆'],
      ['ai diff', '比较两杆'],
      ['ai analyze', '核对证词'],
      ['ai explain', '解读当前页面或复盘击球'],
      ['ai forget', '清除会话记忆'],
      ['ai exit', '离开助手'],
    ],
  ],
  [
    '工作站',
    [
      ['pool', '台球厅'],
      ['race', '两路比杆'],
      ['relay', '接力校准'],
      ['codex', 'Codex 模拟击球'],
      ['claude', 'Claude 模拟击球'],
      ['wolf', '狼人杀'],
      ['next', '下一条证词'],
      ['status', '任务状态'],
      ['watch shots', '实时监看击球'],
      ['plans', '路线计划'],
      ['shots', '击球记录'],
      ['clues', '证词复核'],
      ['shots | ai explain', '分析击球记录'],
      ['cat ~/wolf/chat.log | ai analyze', '分析对局发言'],
    ],
  ],
  [
    '命令',
    [
      ['ls', '列出目录'],
      ['cd ~/projects/cc_plugins', '进入项目'],
      ['cat README.md', '查看说明'],
      ['open','打开当前页或 ls 中的编号'],
      ['related','选择关联内容，支持关键词过滤'],
      ["learn","本集练习或实验目录"],
      ['learn git branch','练习 Git 分支'],
      ['journey','成长历程'],
      ['pwd', '当前目录'],
      ['env', '环境信息'],
      ['echo Qingyu | life', '让文字生长'],
      ['grep Pool ~/tasks.log', '过滤任务'],
      ['history', '会话历史'],
      ['clear', '清屏'],
      ['help --all', '文本命令手册'],
      ['exit', '收起终端'],
    ],
  ],
]

export const manual = groups
  .map(
    ([title, rows]) =>
      title + '\n' + rows.map(([cmd, label]) => '  ' + cmd.padEnd(29) + ' ' + label).join('\n'),
  )
  .join('\n\n')

export const surprises = [
  'sky --meteor',
  'bonsai --seed 42',
  'swarm 128',
  'life --glider',
  'donut',
  'rain',
  'cat',
  'sl',
  'sand --water',
  'maze --solve',
  'ai society',
  'ai debate',
]

export function opening(scene, hour) {
  if (scene === 'day') return hour < 8 ? 'bonsai --seed 42' : 'ai spawn 20 | swarm'
  if (scene === 'noon') return 'donut'
  if (scene === 'dusk') return 'sand --water'
  if (hour === 23 || hour < 5) return 'cat'
  return hour === 21 ? 'rain' : 'sky --meteor'
}

export function suggestion(prefix, history, mode) {
  if (!prefix || prefix.includes('\n')) return ''
  const previous = history.findLast((s) => !s.includes('\n') && s.startsWith(prefix) && s !== prefix)
  if (previous) return previous
  const examples = mode ? groups[3][1].slice(1).map(([s]) => '/' + s.slice(3)) : surprises
  return examples.find((s) => s.startsWith(prefix)) || ''
}
