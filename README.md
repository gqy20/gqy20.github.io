# 葛庆宇的交互书房

[访问首页](https://home.gqy20.top/) · [项目目录](https://home.gqy20.top/projects/) · [技术笔记](https://home.gqy20.top/blog/) · [Git 课程](https://home.gqy20.top/courses/git/) · [路线图](docs/ROADMAP.md)

[葛庆宇 Qingyu Ge（gqy20）](https://home.gqy20.top/about/) · 我喜欢把好奇心写成代码。

[AI Agent 与多智能体协作](https://home.gqy20.top/topics/ai-agents/) · [AI 科研工具与 MCP](https://home.gqy20.top/topics/ai-research/) · [Claude Code](https://home.gqy20.top/topics/claude-code/) · [智能体记忆](https://home.gqy20.top/topics/agent-memory/)

从首页的线稿进入书房，点电脑打开工作站，点书架读文章，点抽屉继续上次实验。也可以按 **Ctrl / ⌘ + K** 直接搜索项目、文章或课程。

## 三个可以动手试的项目

| 项目 | 可以做什么 |
| --- | --- |
| [TrumanWorld](https://home.gqy20.top/projects/trumanworld/) | 让咖啡馆免费开放，观察消息传给了谁、谁改变了行程。 |
| [IssueLab](https://home.gqy20.top/projects/issuelab/) | 暂停一场论文讨论，对照不同评审的质疑，打开原始评论核对证据。 |
| [article-mcp](https://home.gqy20.top/projects/article-mcp/) | 搜索论文，沿引用关系阅读，用滚轮缩放图谱，选择文章加入复核。 |

搜索“记忆”可以从文献导读进入预算争议，再到小镇观察消息传播。想把一个实验留到下次，点击实验室工具栏的票根图标。书房抽屉只保留最近一次明确保存的实验，可随时清除。分享按钮仅编码公开场景参数，私人批注、终端历史和搜索词留在本地。

## 终端与声音

在首页按反引号打开全屏终端，输入以下命令浏览项目。终端使用站内虚拟目录，命令在浏览器中模拟执行。

```sh
cd projects/cc_plugins
env
cat README.md
open
```

输入 `cd projects/` 后按 Tab 展开候选，继续输入可过滤，用方向键选择、Tab 确认。Esc 先收起候选，再逐层退出。输入 `help` 查看更多命令。

网站默认尝试播放环境音。浏览器限制自动播放时，首次点击或按键后再启动。点击声音图标可静音，设置会保留。音源、作者与授权见[音频记录](public/audio/CREDITS.md)。

## 开发和验证

使用 Node.js 24、React 19、Vite 8 和 React Router 7。在仓库根目录运行以下命令。

```sh
npm ci
npm run dev
```

开发服务器默认监听 5173 端口。要验证正式构建中的静态项目页、文章和订阅源，运行以下命令。

```sh
npm test
npm run build
node scripts/check-publish.mjs
npm run preview -- --host 127.0.0.1 --port 4173 --strictPort
```

保持预览服务器运行，在另一个终端执行浏览器回归。脚本使用 Playwright Core 和本机 Google Chrome。

```sh
export WEBSITE_URL=http://127.0.0.1:4173
node scripts/check-experience.mjs
node scripts/measure-flows.mjs
```

第一项检查无脚本分享页、实验恢复、图谱缩放、终端补全和项目路由。第二项测量书房、搜索和图谱的首次与再次进入时间，输出到 `performance-reports/flows.json`。计时包含自动化等待开销，不能直接当作 INP。

## 内容维护

- **项目**：仓库快照在 [projects.json](src/data/projects.json)，中文介绍和演示步骤在 [projectProfiles.js](src/data/projectProfiles.js)。运行 `node scripts/check-projects.mjs` 检查缺失介绍和文章引用，加 `--links` 复查外部主页。
- **封面**：公开地址和图片说明在 [showcase.js](src/data/showcase.js)。更新场景后，保持生产预览运行并设置上述 `WEBSITE_URL`，执行 `node scripts/capture-covers.mjs`，检查 [public/covers](public/covers) 中的 1200 × 630 图片，再重新构建。
- **文章**：复制[模板](src/data/blog/_TEMPLATE.md)编写 Markdown，执行 `npm run sync-blog` 更新索引。构建会生成可直接阅读的静态正文、[RSS](https://home.gqy20.top/rss.xml)、[Atom](https://home.gqy20.top/atom.xml) 和 sitemap。

## 发布

站点地图、搜索平台验证和站外链接的维护方式见[检索与收录](docs/DISCOVERY.md)。

直接在 `main` 开发。推送后，[部署工作流](.github/workflows/deploy.yml)安装依赖、运行测试、构建并检查发布文件，再把 `dist/` 部署到 GitHub Pages。仓库 Pages 的发布源选择 GitHub Actions。域名配置见 [CNAME](CNAME)。

[项目更新](.github/workflows/update-data.yml)每六小时同步仓库快照，[研究图谱](.github/workflows/update-atlas.yml)按周更新。[性能工作流](.github/workflows/performance-analysis.yml)分别测量移动和桌面，每种配置三次，汇总中位数、范围和交互计时。最新结果见 [GitHub Actions](https://github.com/gqy20/gqy20.github.io/actions)。
