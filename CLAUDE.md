# 仓库开发说明

## 工作方式

- 按 [提交规范](README.md#提交规范) 拆分改动。每个提交使用 `type(scope): description`，必须填写作用域。标题最多 72 个字符，描述用小写英文动词开头，不加句号。示例 `fix(blog): restore reading position`。

- 使用 Node.js 24 和 pnpm。安装、预览与验证命令见 [README](README.md)。按仓库维护者的约定直接在 `main` 开发，保留工作区中已有的改动。
- 当前体验、已完成的检查和待验证项见 [docs/ROADMAP.md](docs/ROADMAP.md)。区分本地浏览器模拟、真机验收和线上测量。
- 页面保持图纸、书房和工作站的层级关系。避免叠加重复入口。切换场景后可沿原路径返回，保留来源、焦点和滚动位置。

## 代码入口

| 范围 | 主要文件 | 维护要点 |
| --- | --- | --- |
| 路由与静态页 | `src/main.jsx`、`src/App.jsx`、`vite-plugin-rss.js` | 站内使用哈希路由，静态文章与精选项目使用真实路径。更改地址时同步检查分享、sitemap 和直接刷新。 |
| 首页与书房 | `src/components/study/Home.jsx`、`useRoomCamera.js`、`Room.jsx`、`useDesk.js` | 检查点击、滚轮折返、触摸、减少动效和浏览器后退。 |
| 项目与搜索 | `ProjectDetail.jsx`、`ProjectDemo.jsx`、`study/FeaturedCover.jsx`、`ui/SiteSearch.jsx` | 搜索命中直接进入项目。封面和实验室各保留一个主要动作。 |
| 实验室 | `src/components/lab/Laboratory.jsx`、`LabBar.jsx`、`ticket.js` | 本地票根和公开链接分别由 `ticketState` 与 `study/links.js` 筛选字段。禁止把私人内容写入分享链接。 |
| 工作站 | `src/components/study/studio/` | 终端只读虚拟目录，命令不访问宿主机。验证输入法、补全、长行、Esc 和返回后的会话。 |
| 声音与主题 | `Soundscape.jsx`、`soundscape.js`、`roomAudio.js`、`src/hooks/useTheme.js` | 保留静音、后台暂停及视频播放时的声音处理。新增录音须更新授权记录。 |

组件名的相对路径从 `src/components/` 开始。全局颜色与字体见 `src/App.css` 和 `src/styles/`。

## 项目资料与分享

仓库数据由 `scripts/update-projects.js` 同步。编辑 `src/data/projectProfiles.js` 和 `src/data/project-portfolio.js` 维护介绍、示例与分类。不要把人工文案只写进自动生成的快照。使用 `node scripts/check-projects.mjs --links` 复查外链，超时或拒绝 HEAD 请求的地址要再用浏览器核实。

新增精选项目时，核对 `src/components/study/featured.js` 的交互配置、`src/data/showcase.js` 的公开地址和图片说明，以及 `scripts/capture-covers.mjs` 的截图目标。构建后的 `/projects/<id>/` 在禁用 JavaScript 时仍要能阅读简介和访问源码。

### 添加新博客文章
1. 复制 `src/data/blog/_TEMPLATE.md` 改名为 `YYMMDD_词1_词2_词3.md`(创建日期_标题关键词,≤3 个英文词、全小写、_ 分隔),填写 frontmatter + 正文(md frontmatter 是**唯一数据源**)
2. 运行 `pnpm sync-blog` 自动生成 `src/data/blog/index.json`(从各 md frontmatter 派生,**无需手动编辑 index.json**)。**实际无需手动跑** —— `lefthook` pre-commit 监听 `*.md` 改动,`git add` + `commit` 时会自动跑并把重新生成的 `index.json` stage 进本次 commit
3. 规范:**文件名 = id = slug = 封面图名**(四者一致,如 `260628_git_claude_hooks`);`type`(survey=调研 / tutorial=实操)必填;`tags` **不超过 5 个**;`updated`≠`date` 时显示"更新于";`wordCount` 由脚本自动统计正文;`fullContent`(可选,默认 `false`)决定该文是否全文进 RSS `<content:encoded>`(短文/想让 reader 内直读全文的,显式写 `true`)
4. 支持标准 Markdown、GitHub Flavored Markdown;` ```mermaid ` 代码块会自动渲染成图表(MermaidBlock 组件)
5. 标题规范:纯阿拉伯多级编号(`##`=`1.` / `###`=`1.1` / `####`=`1.1.1`),H1 与"参考链接"附录不编号;**标题禁 emoji**(编号用阿拉伯数字而非 `1️⃣`,不用 `⭐🆕🔵` 等装饰图标),emoji 仅留给 callout 引用块(💡⚠️📊)、行内强调、表格状态符(✅❌);正文交叉引用写"第 N 节"并随编号同步

文章索引还会提取正文中的 GitHub 仓库地址，用于关联阅读。构建生成 `/blog/<slug>/index.html`、`rss.xml`、`atom.xml` 和 `sitemap.xml`。文章页在脚本加载前即可阅读。提交文章时，`lefthook.yml` 会同步索引并暂存。

## 发布前检查

1. 运行 `pnpm test`、`pnpm build` 和 `node scripts/check-publish.mjs`。
2. 启动生产预览，设置 `WEBSITE_URL` 指向预览地址，运行 `node scripts/check-experience.mjs`。修改加载或转场时再运行 `node scripts/measure-flows.mjs`。
3. 推送到 `main` 后检查 Build and Deploy 与 Performance Analysis。性能报告采用每种设备三次冷启动的中位数。调整节流或视口后，单独记录新基线。
