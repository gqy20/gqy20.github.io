// Shared by the router, search, terminal and the static publisher.
export const indexPage = {
  path: '/portfolio/',
  title: 'AI 游戏研发作品集',
  description:
    '在 Truman World 里，我让 NPC 根据各自的见闻调整计划。在 fakeOS 里，我让智能体像玩家一样读画面、找线索、解谜。',
  tags: '技术作品集 AI 游戏研发 工程档案 Portfolio',
}
export const townPage = {
  path: '/portfolio/truman-world/',
  title: 'Truman World',
  asset: 'town',
  role: '多智能体社会模拟框架',
  tech: 'Python · C++ · UE5',
  description: '我独立开发模拟后端和 UE5 客户端。居民依据见闻、记忆和社会关系调整计划。',
  action: '比较三种赴约结果',
  section: 'compare',
  tags: '游戏研发 作品集 AI NPC UE5 角色决策 停电',
}
export const fakePage = {
  path: '/portfolio/fakeos/',
  title: 'fakeOS',
  asset: 'playtest',
  role: '桌面推理游戏框架',
  tech: 'TypeScript · Electron · Playwright',
  description:
    '我开发了游戏框架和自动试玩工具。两名智能体只看画面，用 Playwright 操作游戏，各自通关七章，分别用时约 17 和 20 分钟。',
  action: '查看第 36 秒的反馈',
  section: 'feedback',
  tags: 'Playwright 盲玩 试玩 解谜 复盘 游戏研发 自动化',
}
// Keep the repository slug intact for routing, git links and terminal paths.
export const projectLabel = name => name === 'TrumanWorld' ? townPage.title : name

export const casePages = [townPage, fakePage]
export const portfolioPages = [indexPage, ...casePages]
export const harnessPath = townPage.path + '#harness'
export const toolsPath = fakePage.path + '#permissions'

// Keep URLs from the original preview working without adding duplicate navigation.
export const oldPortfolioPaths = {
  '/portfolio/ai-games/': townPage.path,
  '/portfolio/agent-engineering/': harnessPath,
  '/portfolio/developer-tools/': toolsPath,
}
export function oldDestination(path, search) {
  if (path === '/portfolio/ai-games/' && new URLSearchParams(search).get('demo') === 'fakeos') return fakePage.path
  return oldPortfolioPaths[path]
}
