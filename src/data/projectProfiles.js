import { locale } from '../i18n/routes.js'
import translatedProfiles from './en/projectProfiles.js'
// Editorial summaries of the public repositories. Steps describe a single
// illustrative run, never a live request. Keep names identical to projects.json.
function profile(kind, title, summary, steps, command) {
  return { kind, title, summary, steps:steps.split('|'), command }
}

const sourceProfiles = {
  cc_plugins: profile('hook', '让 Claude Code 读懂一次失败', '一组研究顾问插件和开发工具。命令执行后，Hook 从输出中识别失败类型，记录它发生在哪个开发阶段。', '执行命令|捕获输出|识别阶段|归类错误'),
  bitcat: profile('cat', '在桌面边缘替你看守任务', '一只常驻 Windows 桌面的像素猫。它能记提醒、陪你聊天，在编码助手跑完长任务时叫你回来。', '接到任务|等待结果|提醒主人'),
  TrumanWorld: profile('town', '一个有记忆的 AI 小镇', '在微型实验里，让咖啡馆免费开放，观察消息如何改变居民的行动。也可以观看 UE5 客户端中的公寓调查。', '环境变化|形成记忆|居民行动'),
  IssueLab: profile('thread', '在一条 Issue 里展开同行评议', '让不同研究角色围绕同一篇论文提出质疑、补充证据，把仍有争议的部分留在讨论串里。', '提出问题|补充证据|交叉复核'),
  'article-mcp': profile('atlas', '从一句提问到一张引用图', '用 MCP 连接文献检索、摘要和全文，让智能体沿着引文继续寻找相关研究。', '检索题目|阅读摘要|追踪引用'),
  poolhall: profile('pool', '同一条球路，为什么会打偏？', '在确定性的台球物理引擎上加入瞄准和力度误差，观察智能体如何从上一杆校准下一杆。', '规划球路|加入手感误差|复盘轨迹'),
  werewolf: profile('agents', '一桌有各自秘密的智能体', '每位玩家由独立的 Claude Code 实例扮演，主持人控制轮次和信息可见范围。', '分配身份|各自发言|投票复盘'),
  'crawl-mcp': profile('mcp', '把网页整理成可读正文', '通过 MCP 为助手提供网页检索与正文提取能力，减少导航和页面杂讯。', '网页地址|提取正文|返回文本'),
  mcp_agent: profile('mcp', '批量检查 MCP 工具', '从服务仓库识别软件包，组织测试用例，再汇总每项调用的结果。', '识别工具|运行用例|生成报告'),
  'genome-mcp': profile('mcp', '用统一接口查询基因资料', '把公开数据库里的基因信息和同源关系整理为智能体可读取的条目。', '查询条目|关联资料|返回记录'),
  'protein-mcp': profile('mcp', '让助手读到蛋白质结构资料', '通过 FastMCP 提供公开结构记录的查询与获取接口。', '记录编号|查询资料|结构记录'),
  astro_light_pollution: profile('mcp', '在出发观星前了解夜空', '用 MCP 工具评估光污染，为观测地点的选择提供参考。', '选择地点|评估光污染|阅读结果'),
  'vid-agent': profile('video', '从技术脚本到课程画面', '让 Manim 解释抽象概念，Remotion 组织章节与最终合成。本站 Git 课程也来自这套工作流。', '编排讲稿|渲染片段|合成课程'),
  'manim-agent': profile('video', '把数学问题画成动画', '输入想要解释的数学概念，由智能体拆解讲解、生成 Manim 场景并配上旁白。', '拆解问题|绘制场景|同步旁白'),
  'minimax-studio': profile('cli', '在命令行编排音画素材', '把画面规划、配音、音乐和片段拼接放进可以复用的命令行工作流。', '输入旁白|合成语音|保存音轨', 'ms voice -t "早上好" -o hello.mp3'),
  slingshot: profile('video', '让物理实验可以反复观看', '用 Godot 记录多组实验的确定性结果，再统一回放并渲染对比视频。', '设置实验|记录轨迹|对比回放'),
  Aura: profile('chat', '让下一次对话接得上昨天', 'Android 上的 AI 陪伴应用，通过情绪感知和关系记忆延续日常对话。', '倾听近况|回忆上下文|继续对话'),
  Trail: profile('web', '把散落的标签页存成研究轨迹', '记录 Chrome 标签页分组，留住一次调研的页面和线索，方便日后继续整理。', '标签页组|保存轨迹|回看资料'),
  feed: profile('web', '把 Trail 采集的内容发布出来', '把公开资料整理成静态时间线，同时提供可订阅的 RSS 源。', '公开条目|生成时间线|发布 RSS'),
  zotero_cli: profile('cli', '让智能体操作文献库', '在终端里检索 Zotero、读附件、管理标注并整理引用，让笔记和原始文献保持关联。', '输入检索词|匹配全文|查看片段', 'zot find memory --in fulltext --snippet'),
  'cc-insights': profile('chart', '定位编码会话里的时间开销', '把 Claude Code 和 Codex 的会话记录整理成工具调用、失败样例和用量线索，帮助复盘慢在哪里。', '读取会话|统计调用|定位耗时'),
  TrendPluse: profile('chart', '读懂开源项目的变化', '跟踪 GitHub 项目的活动，筛选值得关注的技术变化，整理为趋势报告。', '采集动态|比较变化|生成简报'),
  rss2cubox: profile('flow', '从订阅流里找出值得读的变化', '聚合 RSS 与 RSSHub 信源，按主题筛选内容，并把重点文章交给 Cubox。', '收集订阅|筛选信号|同步收藏'),
  Skills_demo: profile('web', '在浏览器里使用研究技能', '基于 Claude Agent SDK 的工作台，把会话、技能调用、文件编辑和权限确认放在一起。', '选择技能|确认工具|查看文件'),
  'nature-sound-detective': profile('wave', '和孩子一起辨认窗外的声音', '从一段户外录音出发，比较可能的声音来源，结合现场观察留下自然记录。', '采集声音|对照线索|生成明信片'),
  SLAIS: profile('document', '把一篇 PDF 拆成研究线索', '从文献中提取关键内容，辅助阅读、分析和整理研究发现。', '阅读原文|提取重点|整理笔记'),
  mmag: profile('chat', '让智能体进入团队频道', '连接 Mattermost 消息与智能体任务，让讨论和执行结果留在同一个团队会话里。', '收到消息|分派任务|回复频道'),
  gearbox: profile('flow', '从仓库问题到合并记录', '把仓库维护中的问题整理、实现、审查和结果报告连成可追踪的流程。', '登记问题|提交改动|审查结果'),
  'gearbox-action': profile('flow', '把 Gearbox 发布为 GitHub Action', '从开发主仓导出轻量的发布版本，供其他工作流引用。', '导出版本|打包 Action|发布'),
  mind: profile('agents', '让一个观点经得起反问', '支持者和挑战者围绕一个想法轮流陈述，从不同角度暴露假设。', '提出设想|挑战假设|修订观点'),
  justdo: profile('cli', '从待办清单选出下一件事', '在命令行管理优先级、记录完成情况，并结合使用习惯获取任务建议。', '添加待办|安排优先级|标记完成', 'jd add "购买牛奶"'),
  flywheel: profile('flow', '把待办稳妥地保存在本地', '轻量的任务管理工具，提供多种输出格式与文件锁保护。', '新增任务|更新状态|本地存储'),
  'evo-flywheel': profile('document', '每天读一份研究动态', '跟踪进化生物学文献，汇集近期发现，支持从历史报告中继续检索。', '采集论文|提取发现|整理日报'),
  ai_coding: profile('document', '从第一次和 AI 一起写代码开始', '面向初学者的编程指南，介绍代码补全、排错和优化的使用场景。', '了解工具|阅读示例|动手练习'),
  pdfget: profile('flow', '一次整理多篇论文', '从文献搜索结果中筛选所需条目，批量获取可用的论文文件。', '检索文献|筛选题录|整理文件'),
  pub2tts: profile('wave', '把研究摘要变成可听的内容', '读取 PubMed 题目、关键词与摘要，翻译后合成为中文语音。', '读取摘要|中文翻译|合成语音'),
  'dsh-figure-workbench': profile('chart', '从图上的一个点回到证据', '点选图中的样本、比较改图前后的版本，保留复核记录并导出。', '选中样本|比较版本|导出图表'),
  'dsh-presentation-coach': profile('document', '逐页打磨一场演讲', '把讲稿、试讲回听、现场追问和引文核对放在同一个演示项目里。', '整理大纲|试讲回听|逐页改稿'),
  'dsh-showrunner': profile('agents', '让智能体参与一场有规则的节目', '由节目包描述玩法，运行引擎维护比赛状态，智能体负责作出各自的选择。', '读取规则|玩家决策|更新赛况'),
  'dance-os': profile('web', '让教务人员专注确认和调整', '面向舞蹈培训机构，把日常教务工作组织为可由智能体协助处理的任务。', '整理事项|准备方案|教务确认'),
  gk: profile('web', '把高校和专业放回地图', '面向考生与家长的志愿探索工具，可以查看学校分布、查询专业并探索大学生活。', '选择地区|浏览学校|查看专业'),
  note_wall: profile('web', '留一张可以署名的便笺', '用卡片墙展示匿名或署名留言，让短篇文字拥有各自的位置。', '写下留言|选择署名|贴上墙面'),
  codex_test: profile('chat', '用最小示例理解 Codex 会话', '对照 TypeScript 命令行调用与本地 Web 会话服务，观察单轮任务和连续对话的区别。', '创建会话|提交消息|接收响应'),
  'issuelab-secondme': profile('agents', '从个人经历推演研究路径', '依据研究目标构建个人研究分身，再由不同专家比较可选方向。', '构建分身|专家推演|比较路径'),
  biotools_agent: profile('document', '从项目仓库读懂研究工具', '汇总仓库说明、作者和相关文章，生成可复核的工具介绍。', '读取仓库|关联论文|生成文档'),
  'homebrew-tap': profile('cli', '通过 Homebrew 分发命令行工具', '集中维护可安装的软件配方，让本地工具能通过统一渠道安装和更新。', '添加仓库|读取配方|安装工具', 'brew tap gqy20/tap'),
  gqy20: profile('document', 'GitHub 上的个人名片', '在个人资料页介绍正在关注的技术和开源作品。', '阅读简介|浏览作品|访问仓库'),
  'quick-template': profile('cli', '从空目录到可运行的工程', '为 Python、Go 和 TypeScript 项目生成目录结构、基础配置和测试入口。', '选择语言|生成目录|准备测试', 'quick-template --language python --output-dir ./demo'),
  actl: profile('cli', '让助手读懂 Windows 窗口', '从系统无障碍树获取控件的名称和角色，通过命令行返回可验证的结构化结果。', '选择窗口|定位表格|读取数据', 'actl extract role:DataGrid --app Excel'),
  'anna-truman-director': profile('town', '以导演视角观察一座小镇', '在 Anna 中记录小镇的自然演化，在合适的时间引入新的事件。', '观察居民|引入事件|记录变化'),
  hiro2: profile('document', '从岗位职责追溯能力证据', '用职责和已有证据核对岗位能力映射，保留需要复核的判断。', '拆分职责|映射能力|复核证据'),
  narra: profile('agents', '让不同故事共用一套规则引擎', '由 Go 维护模拟规则，Godot 呈现故事世界，内容包决定具体的场景和角色。', '载入故事包|运行规则|呈现场景'),
  llms_txt: profile('flow', '把分散的 llms.txt 整理成技能', '汇集站点提供的资料，分类并评估质量，将适合复用的内容整理给智能体。', '聚合来源|评估质量|生成技能'),
  'process-tracker': profile('cli', '在终端查看进程资源使用', '为 Linux 进程记录资源使用情况，通过统计命令和 Web 界面查看。', '选择进程|采集资源|查看统计', './process-tracker stats'),
  ZoteroFlow: profile('document', '围绕 Zotero 整理研究文献', '在文献管理流程中加入辅助阅读和分析，帮助整理已有资料。', '浏览文献|阅读分析|整理发现'),
  'note-gen-image-sync': { kind:'archive', title:'NoteGen 图片同步仓库', summary:'为 NoteGen 笔记保存同步的图片资源。' },
}

const english = Object.fromEntries(Object.entries(sourceProfiles).map(([name, item]) => [name, { ...item, ...translatedProfiles[name] }]))
export const profilesFor = language => language === 'en' ? english : sourceProfiles
export const profiles = profilesFor(locale)
