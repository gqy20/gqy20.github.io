# 个人网站体验路线图

更新于 2026-12-15。这里记录公开主页的交付进度与下一轮验收范围。使用方法见 [README](../README.md)，搜索平台配置见 [检索与收录](DISCOVERY.md)。

**下一轮先做两件事**。在手机真机上走完「打开终端 → 运行星空 → 中断 → 接着输入」，再用同一套设备配置复测首次进入书房和实验室的等待时间。浏览器模拟结果与真机验收分开记录。

## 已交付

### 终端与工作站

| 体验 | 当前行为 | 验证入口 |
| --- | --- | --- |
| 首次进入 | 按书房时段演示 `neofetch` 和一个场景。首键接管，演示不写入历史。减少动态效果时跳过自动播放 | [打开终端](https://home.gqy20.top/#/study?studio=terminal)，输入 `demo` 重播 |
| 命令发现 | 问号、`?`、`help` 打开可搜索面板。悬停预览，Tab 填入，回车执行。保留 `help --all` 文本手册 | [命令表](../src/components/study/studio/discovery.js) |
| 编辑与预览 | Maple Mono、实时着色、候选过滤、历史建议、参数预览。闲置提示和小猫仅在空闲时出现，字符雨屏保可选 | 改动 `swarm 128` 的数量或 `bonsai --seed 42` 的种子 |
| 全屏动效 | 预览留在命令行，运行星空、粒子、盆景、迷宫和字符动画等视觉命令后铺满浏览器窗口。文本输出继续留在日志 | `sky --meteor` 旋转、缩放、点亮星座，横竖屏切换后继续操作 |
| 焦点与返回 | Tab 在当前面板内循环。Esc、q、Ctrl+C 或右上角 esc 中断动效，回到编辑器并恢复从面板带入的草稿和选区。再次 Esc 逐层退出 | [交互测试](../test/components/TerminalDiscovery.test.jsx) |
| 项目与研究 | `projects --orbit`、`git graph` 使用仓库快照和创建日期。另有论文引用、项目能力、作者名片、咖啡和阅读签 | `papers`、`skills`、`whoami`、`coffee`、`fortune` |
| 本地智能体 | 可质疑观点、切换消息路径、调整记忆窗口。不会向外部模型发送输入 | `ai debate`、`ai society`、`ai memory` |

终端只解释站内虚拟命令。草稿和历史仅随当前页面会话保留，不写入持久存储、分享链接或访问统计。完整操作见 [终端与声音](../README.md#终端与声音)。

### 主页、博客和实验室

- **首页与书房**　图纸和室内共用可逆镜头，支持点击、滚轮、双指和窄屏横移。翻页、倒咖啡与抽屉已有近场声，播放课程会暂停环境声。[素材授权记录](../public/audio/CREDITS.md)
- **博客**　导航统一为「博客」。桌面目录与专题并排，正文采用左侧工具、中间阅读、右侧目录的布局。窄屏和专注阅读保留单栏。图解按需展开，延伸阅读按相关度排列。代码使用 Maple Mono，语言标记使用 JetBrains Mono，长行可切换换行。
- **项目**　搜索 `plugins` 可进入 cc_plugins 对照失败归类与源码。BitCat 支持跨页任务提醒，IssueLab 核对证据时暂停讨论。小镇、讨论和文献图谱各有独立分享封面。
- **回访与研究**　抽屉保存最近一张可清除的[实验票根](../src/components/lab/ticket.js)。小镇记录参数和模拟时刻，讨论记录发言，图谱记录论文与缩放中心。阅读进度、研究收藏和批注留在本地，支持[导入导出](../src/components/lab/Transfer.jsx)。
- **内容关联**　“记忆”导读已串起文献图谱、IssueLab 与 TrumanWorld。近况区分仓库更新和正式发布。项目详情与博客可以互相跳转。
- **公开与检索**　本轮构建覆盖 56 个项目、6 篇博客、4 个专题和 40 条站点地图地址（含 24 个项目详情页）。静态页面提供规范链接、摘要和结构化数据。部署后对照线上内容，再分别通知 IndexNow 和百度。百度按平台提供的 HTTP 接口提交，回执与实际收录需分开检查。

## P0 · 先验证，再扩展

### 输入、触摸与返回

- [ ] **终端真机**　在 iOS Safari 和 Android Chrome 测试输入法候选、软键盘开合、横竖屏、安全区和长命令。输入中文时 Enter 只确认候选，动效退出后可以立即继续输入。
- [ ] **跨层焦点**　从快捷终端、工作站和搜索分别进入同一项目，检查返回目标、滚动位置及选区。验证 320px 和 200% 缩放下的键盘焦点、读屏名称及语音控制。
- [ ] **动画与声音**　逐页检查自动播放受限、静音、蓝牙断开、来电和切后台。减少动态效果时保留静态状态和直接操作路径。隐藏页面暂停绘制，恢复时不得抢焦点或解除静音。
- [ ] **触控图谱**　已验证桌面指针缩放。继续检查双指与触控板惯性、边缘返回、节点集变化后的视野和标签遮挡，保留键盘与单击入口。

### 首屏、首次操作与转场

- [ ] 用同一设备与节流配置各测三次，记录中位数及范围。依次对比线稿压缩与预加载、非首屏脚本、首次打开图谱的长任务及全屏画布的内存占用。每次只改一个变量。
- [ ] 移动端实验目标为 LCP 中位数 ≤ 2.5 秒、CLS ≤ 0.1，首次操作路径无持续退化。真实用户 INP 按设备看第 75 百分位，目标 ≤ 200 ms。[本地诊断](../src/utils/sessionHealth.js)的最长单次事件耗时不等同于 INP。[指标定义](https://web.dev/articles/vitals)
- [ ] 录制下文的回归路径，逐帧定位闪白、点击后位移、焦点丢失和声音突变。搜索结果增减时保留输入焦点，加载骨架沿用目标布局。
- [ ] 让手稿、书架和电脑预览近期项目、博客与公开成果。聚焦或触摸时显示短标题，整幅图仍可进入书房。

### 项目独立体验

每个项目都应让访客改变一个条件、看到结果、找到来源。优先复核前三个样板，随后逐项对照 [仓库快照](../src/data/projects.json)、[项目介绍](../src/data/projectProfiles.js)、源码与发布说明。

| 项目 | 下一步验收 |
| --- | --- |
| [cc_plugins](https://home.gqy20.top/projects/cc_plugins/) | 在本地示例里编辑输出，判断同一条 pytest 命令为何可能被归为 TEST-FAIL 或 TIMEOUT，定位对应规则。 |
| [BitCat](https://home.gqy20.top/projects/bitcat/) | 验证跨页任务完成后只提醒一次，关闭通知权限或减少动态效果时仍可找到结果。 |
| [IssueLab](https://home.gqy20.top/projects/issuelab/) | 对照两种角色的质疑和原始评论，返回时保留选中的发言。 |
| TrumanWorld | 比较同一事件在不同居民关系中传播的路线与时间。 |
| article-mcp | 从一篇论文展开引用网络，保留已读路径，返回时恢复视野。 |
| zotero_cli | 在示例文献库中检索、查看标注、生成可复制的引用与笔记。 |
| poolhall | 调整球路和力度，对比预测轨迹与实际模拟轨迹。 |
| werewolf | 自动旁观多轮讨论，切换角色视角，只呈现当事人可见的信息。 |
| manim-agent | 选取同一条需求，对照脚本、分镜与最终动画片段。 |

- [ ] 检查长项目名、窄屏示例、明暗主题、复制链接和搜索返回。项目缺少公开成果时保留可核查的源码或示例。
- [ ] 核实旧文引用的 `werewolf-agents`、`bx-claim-demo`、`gene-family-agent` 是否改名。继续复查已隐藏的 TrumanWorld、manim-agent 和 issuelab-secondme 站外主页。

## P1 · 深化阅读、回访和场景

- [ ] **交互式博客**　先做 Agent 权限开关和同一操作的结果对比。随后依次做 LangGraph 状态、SDK 模式与项目、Git Hooks 触发链、RAG 召回和 Manim 分镜。按需加载，保留正文、代码与无脚本阅读路径。
- [ ] **局部知识地图**　从“记忆”导读开始，每次展开 3–5 条关联。搜索可直达导读，从项目返回时恢复原文段落和证据选择。
- [ ] **回访体验**　用灯光或物件位置提示最近一次探索。验证票根的保存、刷新、恢复、清除和新浏览器分享，分享时只传[公开条件](../src/components/study/links.js)。
- [ ] **分享与收录**　在真实分享平台核对小镇、讨论和图谱的标题、摘要和封面，逐步补齐其他重点项目。复查搜索推送失败清单和平台实际收录情况。
- [ ] **研究手记**　在「近况」和书房手稿中加入本人维护的研究问题，将开发动态、正式发布和个人思考分开呈现。
- [ ] **分层书房**　按 1586 × 992 坐标拆分窗外、窗框、桌面、椅子和绿植，补齐遮挡区。先做白天小样，对照单图版测量首帧、长帧和解码内存，再扩展其他时段。
- [ ] **声音**　使用手机外放、耳机和桌面音箱复核近场声的峰值、冷却时间和循环接缝。

## P2 · 可选探索

- [ ] 在命令面板提供一条可逐步体验的项目任务，串起 `cd ~/projects/cc_plugins`、`env`、`cat README.md` 和 `open`。全程可用键盘完成并返回终端。
- [ ] 小范围试验四季窗景、深夜灯光、跨页猫咪、时间胶囊、可翻动的手稿和随机探索骰子。每项可关闭，不阻碍阅读。

暂缓自建播放器、全站 3D 引擎、强制导览、账号同步和常驻推荐面板。

## 回归清单

本轮本地通过 33 个测试文件中的 226 项测试。浏览器已验证 1440 × 900、390 × 844、844 × 390 和 320 × 680 下的星空尺寸，以及中断、返回和草稿选区恢复。上述结果来自浏览器模拟，真机项目仍保留在 P0。

| 路径 | 检查重点 |
| --- | --- |
| 首页 → 书房 → 首页 | 图纸、缩放、滚动位置和入口焦点 |
| 电脑 → 终端 → 帮助 → 全屏动效 → 终端 → 工作站 | Tab 焦点范围，Esc 每次只退一层，输入框恢复选区，缩略图不显示命令 |
| 台灯 → 浇水 → 咖啡 → 抽屉 | 点击无页面晃动，声音随动作触发，票根可恢复 |
| 搜索 → 项目 → 博客 → 专注阅读 → 返回 | 目录、筛选、原段落和选中项目 |
| 项目目录 → 实验室 → 分享链接 | 无脚本页面、封面和公开条件 |
| 静音 → 课程 → 播放 → 返回 | 媒体互斥和静音偏好 |
| 关于 → 研究 → 作品 | 导航位置和内容对齐 |

运行 `npm test`、`npm run build` 和 `node scripts/check-publish.mjs`。启动生产预览后按 [README](../README.md#开发和验证) 运行浏览器回归与交互计时。终端测试见 [TerminalDiscovery](../test/components/TerminalDiscovery.test.jsx) 和 [Studio](../test/components/Studio.test.jsx)。

## 性能历史记录

首轮优化样本在本机生产预览测得，Lighthouse 13.8.0，设备各三次。与旧版 CI 的运行环境和节流设置不同，不能直接比较得分。移动端实际选择了 660px 线稿，约 89 KiB；“进入书房”的名称检查通过。

| 配置 | 性能分中位数 | LCP 中位数（范围） | CLS 中位数 | TBT 中位数 | 传输量 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 412 × 823，DPR 1.75，CPU 4× | 66 | 2.42 s（2.33–2.67） | 0.0000 | 2100 ms | 329 KiB |
| 1440 × 900，DPR 1，CPU 1× | 74 | 0.55 s（0.55–0.57） | 0.0001 | 580 ms | 329 KiB |

本机并行任务较多，TBT 偏高。脚本计时包含自动化等待开销。

以下读数取自两次 Performance Analysis 的 Lighthouse JSON，使用 CI 内的生产预览地址。每个配置每次只有一个样本，不能据此判断公网用户体验的趋势或归因给某次改动。

| 构建 | 配置 | 性能分 | LCP | 总阻塞时间 TBT | 首页传输量 |
| --- | --- | ---: | ---: | ---: | ---: |
| [e065f77](https://github.com/gqy20/gqy20.github.io/actions/runs/49302841666) | 移动 | 77 | 2.33 s | 974 ms | 392 KiB |
| [fbf73e5](https://github.com/gqy20/gqy20.github.io/actions/runs/49314463975) | 移动 | 92 | 2.95 s | 82 ms | 389 KiB |
| [e065f77](https://github.com/gqy20/gqy20.github.io/actions/runs/49302841666) | 桌面 | 84 | 2.41 s | 88 ms | 392 KiB |
| [fbf73e5](https://github.com/gqy20/gqy20.github.io/actions/runs/49314463975) | 桌面 | 84 | 2.41 s | 64 ms | 389 KiB |

该轮移动报告的最大内容元素是首页书房线稿。报告估算该图可节省约 46 KiB，当前页面未用到的 JavaScript 约 109 KiB。这些是排查线索，交互后仍会用到的代码不能据此直接删除。桌面报告关闭了设备模拟，但与移动报告使用相同的网络和 CPU 节流参数。

## 设计参考

- 项目交互参考 [机械表剖面](https://ciechanow.ski/mechanical-watch/) 和 [Red Blob Games 寻路实验](https://www.redblobgames.com/pathfinding/a-star/introduction.html)。
- 内容组织参考 [Maggie Appleton](https://maggieappleton.com/garden)、[Steph Ango](https://stephango.com/) 和 [Gwern](https://gwern.net/design)。
- 终端参考 [fish 补全](https://fishshell.com/docs/current/interactive.html) 和 [Starship](https://starship.rs/config/)。
- 无障碍验收参考 [可见标签](https://www.w3.org/WAI/WCAG22/Understanding/label-in-name.html)、[拖动替代](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html)、[音频控制](https://www.w3.org/WAI/WCAG22/Understanding/audio-control.html)和[减少交互动效](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html)。
- 公开入口参考 [Google URL 指南](https://developers.google.com/search/docs/crawling-indexing/url-structure)和 [Open Graph](https://ogp.me/)。
