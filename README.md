# 葛庆宇的交互书房

[访问首页](https://home.gqy20.top/) · [项目目录](https://home.gqy20.top/projects/) · [博客](https://home.gqy20.top/blog/) · [Git 课程](https://home.gqy20.top/courses/git/) · [路线图](docs/ROADMAP.md)

[葛庆宇 Qingyu Ge（gqy20）](https://home.gqy20.top/about/) · 我喜欢把好奇心写成代码。

[AI Agent 与多智能体协作](https://home.gqy20.top/topics/ai-agents/) · [AI 科研工具与 MCP](https://home.gqy20.top/topics/ai-research/) · [Claude Code](https://home.gqy20.top/topics/claude-code/) · [智能体记忆](https://home.gqy20.top/topics/agent-memory/)

从首页的线稿进入书房，点电脑打开工作站，点书架读文章，点抽屉继续上次实验。也可以按 **Ctrl / ⌘ + K** 直接搜索项目、文章或课程。

首页和独立页面支持中英文切换。中文保留原网址，英文位于 `/en/`。站内搜索可以交叉检索中英文关键词。翻译更新、缺译检查和本地预览见[双语维护指南](docs/I18N.md)。

## 技术作品集

从首页「AI 游戏研发作品集」、项目页「AI 游戏」或全站搜索进入[作品集](https://home.gqy20.top/portfolio/)。

- [Truman World](https://home.gqy20.top/portfolio/truman-world/) 提供公寓调查实录、三组赴约对照实验、四种身份的笔记与实机测试结果。
- [fakeOS](https://home.gqy20.top/portfolio/fakeos/) 展示智能体如何在桌面游戏里自主试玩。可查看[盲玩结果](https://home.gqy20.top/portfolio/fakeos/#feedback)和[多窗口性能实测](https://home.gqy20.top/portfolio/fakeos/#performance)。

预览时使用 `pnpm preview --host 127.0.0.1 --port 4173 --strictPort`。另开终端运行 `node scripts/check-portfolio.mjs`，检查两个播放器、同步字幕、分支回放、身份视图、触屏布局与无脚本入口。维护方式见[作品集说明](docs/CONTENT.md#技术作品集)。

## 三个可以动手试的项目

| 项目 | 可以做什么 |
| --- | --- |
| [TrumanWorld](https://home.gqy20.top/projects/trumanworld/) | 让咖啡馆免费开放，观察消息传给了谁、谁改变了行程。 |
| [IssueLab](https://home.gqy20.top/projects/issuelab/) | 暂停一场论文讨论，对照不同评审的质疑，打开原始评论核对证据。 |
| [article-mcp](https://home.gqy20.top/projects/article-mcp/) | 搜索论文，沿引用关系阅读，用滚轮缩放图谱，选择文章加入复核。 |

搜索“记忆”可以从文献导读进入预算争议，再到小镇观察消息传播。想把一个实验留到下次，点击实验室工具栏的票根图标。书房抽屉只保留最近一次明确保存的实验，可随时清除。分享按钮仅编码公开场景参数，私人批注、终端历史和搜索词留在本地。

## 终端与声音

在顶部点终端图标或按反引号打开全屏终端，Esc 逐层关闭。书房和实验室也可按反引号，工作站沿用自己的终端。编辑文本时快捷键不触发。终端使用站内虚拟目录，命令在浏览器中模拟执行。

```sh
cd projects/cc_plugins
env
cat README.md
open
```

项目、博客、课程、成长阶段和专题会打开对应的虚拟目录。手动切换目录后用 `cd ~` 恢复下次跟随页面。

- `ls` 列出当前目录的文件与关联条目，`open 1` 打开第一项。也可以输入 `open /projects/cc_plugins` 或使用 Tab 补全路径。
- `cat README.md` 阅读简介，`ai explain` 根据本地项目步骤、文章摘要和实验说明讲解。
- `related` 进入可选列表，方向键选择，Enter 打开，Esc 退出。支持 `related 文章`、`related MCP` 和 `related | grep Git`。
- `learn` 在课程页直达当前实验，未配实验的章节打开视频页。在其他页面选择实验，或输入 `learn git branch`、`learn git reset` 直接进入。

输入 `cd projects/` 后按 Tab 展开候选，继续输入可过滤。Esc 先收起候选，再逐层退出。
首次进入时，终端会自动演示 `neofetch` 和当前时段的一个动画。输入任意文字即可接管，点击动画进入互动。演示不写入历史。输入 `demo` 重播，`shuffle` 随机体验。开启系统「减少动态效果」时不会自动演示。
运行 `sky --meteor`、`swarm 128`、`rain`、`projects --orbit` 等视觉命令后，动效会铺满终端所在的浏览器窗口。按 Esc、q 或 Ctrl+C，或点击右上角 esc 可中断并回到输入位置。只想预览时，在问号面板里悬停即可。

- 点击右上角问号、在空行输入 `?` 或运行 `help`，可以搜索并预览命令。上下选命令，空搜索时左右换分类，Home、End 和翻页键快速定位，Tab 填入后可编辑，回车立即运行。Esc 收回面板并恢复草稿。`help --all` 查看文本手册。
- 输入 `swarm 128`、`bonsai --seed 42`、`ai spawn 20 | swarm` 试改参数。右方向键接受灰色建议，Tab 保留命令和路径补全。
- 在画布里用方向键移动，Enter 操作，数字键触发同序工具，空格暂停。星图左右旋转、上下缩放，沙盘和生命游戏可按住 Shift 移动绘制。论文用左右切换、上下选择引用，回车跟进。辩论和社会模拟支持方向键逐步查看，Enter 切换条件。
- `projects --orbit` 和 `git graph` 使用仓库快照，后者按创建时间排列。左右选择项目，图中上下可切换类别，Enter 打开项目。用 `papers` 追踪文献引用，`skills` 按类别浏览工具，`whoami` 打开作者名片。
- `ai debate`、`ai society` 提供可改变条件的本地模拟。`ai remember 一句话` 写入会话记忆，`ai memory` 调节可见窗口，`ai forget` 清空记忆。无外部模型请求。
- `coffee` 倒一杯咖啡，`fortune` 抽一张博客阅读签。空闲时会出现提示与小猫，在问号面板可选开启一分钟后的字符雨屏保。历史、草稿和光标选区保存在当前页面内存中，站内路由切换时保留，刷新或加载另一份独立文档后清空。

网站默认尝试播放轻音乐。同曲切换时保留进度，阅读和终端自动降低音量。书房物件保留轻微音效，课程视频播放时暂停配乐。浏览器限制自动播放时，首次点击或按键后再启动。点击声音图标可静音，设置会保留。音源、作者与授权见[音频记录](public/audio/CREDITS.md)。

## 开发和验证

使用 Node.js 24、React 19、Vite 8 和 React Router 7。首次使用可运行 `corepack enable pnpm`，版本由 `package.json` 的 `packageManager` 固定。依赖变更时一并提交 `pnpm-lock.yaml`。

```sh
pnpm install --frozen-lockfile
pnpm dev
```

开发服务器默认监听 5173 端口。要验证正式构建中的静态项目页、文章和订阅源，运行以下命令。

```sh
pnpm i18n:check
pnpm test
pnpm build
node scripts/check-publish.mjs
pnpm preview --host 127.0.0.1 --port 4173 --strictPort
```

保持预览服务器运行，在另一个终端执行浏览器回归。脚本使用 Playwright Core 和本机 Google Chrome。

```sh
export WEBSITE_URL=http://127.0.0.1:4173
pnpm i18n:browser
node scripts/check-experience.mjs
node scripts/measure-flows.mjs
```

第一项检查双语路由、交互文案、阅读位置与字幕。第二项检查无脚本分享页、实验恢复、图谱缩放、终端补全和项目路由。第三项测量书房、搜索和图谱的首次与再次进入时间，输出到 `performance-reports/flows.json`。计时包含自动化等待开销，不能直接当作 INP。

运行 `pnpm perf:check` 可按需下载并运行固定版本的 Lighthouse。推送到 `main` 后，GitHub Actions 使用同一份锁文件安装依赖，将验证后的 `dist` 发布到 Pages。

## 提交规范

`git clone` 会带上 [Lefthook 配置](lefthook.yml) 和 [Commitlint 规则](commitlint.config.mjs)。在新克隆中运行 `pnpm install --frozen-lockfile`，项目的 `prepare` 脚本会安装本地钩子。若安装时跳过了脚本，运行 `pnpm exec lefthook install` 补装。使用自定义 Git 钩子目录时，可用 `git rev-parse --git-path hooks` 确认实际位置。

提交标题采用 `type(scope): description`，最多 72 个字符。用英文冒号和一个空格分隔。描述以小写英文动词开头，说明具体变化，末尾不加句号。不同功能尽量分开提交。

```text
fix(terminal): restore focus on exit
feat(blog): preview related articles on hover
ci(actions): cache pnpm dependencies
```

- 类型可选 `feat`、`fix`、`perf`、`refactor`、`style`、`docs`、`test`、`build`、`ci`、`chore`。
- 页面和功能可选 `home`、`blog`、`about`、`journey`、`courses`、`study`、`terminal`、`search`、`navigation`、`projects`、`atlas`、`issuelab`、`town`、`ui`、`theme`、`audio`、`seo`。
- 工程维护可选 `deps`、`build`、`actions`、`hooks`、`config`、`roadmap`。

提交前检查暂存差异中的空白错误与冲突标记，博客变更会同步文章索引。提交时检查标题，推送前检查钩子配置。CI 复查主分支推送和 PR 中新增的非合并提交。直接推送时，CI 失败会阻止部署，提交仍然保留在远端。

## 文档导航

[路线图](docs/ROADMAP.md) · [设计规范](docs/DESIGN.md) · [架构](docs/ARCHITECTURE.md) · [内容维护](docs/CONTENT.md) · [质量与回归](docs/QUALITY.md) · [检索与收录](docs/DISCOVERY.md)

## 发布

站点地图、搜索平台验证和站外链接的维护方式见[检索与收录](docs/DISCOVERY.md)。

直接在 `main` 开发。推送后，[部署工作流](.github/workflows/deploy.yml)复用 [CI](.github/workflows/ci.yml) 的测试、构建和发布检查，再把 `dist/` 部署到 GitHub Pages。搜索通知由[独立工作流](.github/workflows/search.yml)负责。仓库 Pages 的发布源选择 GitHub Actions。域名配置见 [CNAME](CNAME)。

[项目更新](.github/workflows/update-data.yml)每六小时同步仓库快照，[研究图谱](.github/workflows/update-atlas.yml)按周更新。[性能工作流](.github/workflows/performance-analysis.yml)分别测量移动和桌面，每种配置三次，汇总中位数、范围和交互计时。最新结果见 [GitHub Actions](https://github.com/gqy20/gqy20.github.io/actions)。
