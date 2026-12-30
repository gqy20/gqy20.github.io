# 内容维护

维护中文内容时，按[双语维护指南](I18N.md)更新英语、生成文章索引并核对原文变更。

## 项目

[仓库快照](../src/data/projects.json)每六小时同步。不要直接编辑定时生成的数据。先在 GitHub 核实公开地址，再按下表更新策划内容。

| 目的 | 修改位置 |
| --- | --- |
| 原名、用途、步骤和命令示例 | [项目介绍](../src/data/projectProfiles.js)，保持仓库原始大小写 |
| 精选顺序和能力分类 | [项目组合](../src/data/project-portfolio.js)，同时核对[精选预览](../src/components/ProjectShowcase.jsx) |
| 功能标题和具体使用场景 | [搜索资料](../src/data/projectSearch.js)，键用小写 |
| 小镇、讨论、图谱的分享封面 | [公开封面配置](../src/data/showcase.js)，与四项精选切换分开维护 |
| 文章、项目与主题关联 | [专题](../src/data/topics.js) |

运行 `node scripts/check-projects.mjs` 查缺失介绍和失效引用，加 `--links` 核对外部主页。仓库转为非公开或无法确认新地址时，保留正文中的项目名，移除失效超链接。无需将同名项目强行合并。

- **封面**：公开地址和图片说明在 [showcase.js](../src/data/showcase.js)。更新场景后，保持生产预览运行并设置 [README](../README.md#开发和验证) 中的 `WEBSITE_URL`，执行 `node scripts/capture-covers.mjs`，检查 [public/covers](../public/covers) 中的 1200 × 630 图片，再重新构建。

## 技术作品集

[入口数据](../src/data/portfolio.js)供路由、搜索、站内终端与静态发布共用。每种语言只生成作品集首页和两款作品的详情页。[实录与实验](../src/data/gameEvidence.js)中的章节时间按公开节选的播放位置填写，单位为秒。步骤字幕与时间线共用同一份文字。播放链接的 `?t=36` 表示节选第 36 秒，打开后暂停在该位置。更新时核对片长、首帧、跳转点、字幕、无脚本播放与手机竖屏布局。

- Truman World 的赴约短片使用 `truman-meeting.mp4`（V4，42 秒，1080p，英文配音）及同名 JPG，独立于公寓调查录像。字幕按 V4 英文 SRT 的 14 段配音时间同步。29.1 秒起为未实跑的假设题。两人已同意在咖啡馆见面，只有 Alice 知道广场复电。请观众分别预测 Alice 和 Lauren 的去向，不能把预测算作第四组实验结果。
- 广场实验来自[联调记录](https://github.com/gqy20/TrumanWorld/blob/main/docs/engineering/INTEGRATION_TESTING.md)中的三组跨日赴约，回放不调用在线模型。路线和气泡为示意，确认和会面顺序按记录呈现。通过 `?power=normal|brief|long#stages` 选择供电条件。身份笔记取自 INT-019，`#reel` 和 `?t=16` 仍打开原来的 44 秒公寓录像。
- fakeOS 使用获准公开的 52 秒节选，取自 1440p 试玩复看版的第 9–61 秒。保留两倍速、开场谜面和原始解说字幕，播放器中的步骤摘要可手动开启。两局通关用时来自完整实录，不能从节选时长推断。两局结果由 `PlaytestResults.js` 统一渲染到详情页和无脚本页面，入口为 `#feedback`。
- `public/portfolio/` 仅放可随站点分发的实机录像、已授权的配音短片和封面。不上传未授权素材、私有源码、题库、私人操作日志、个人简历或招聘通信。

### 替换实机视频

1. 替换 `public/portfolio/town.mp4`（Truman World）或 `public/portfolio/playtest.mp4`（fakeOS），公寓实录封面为 `town.jpg`。赴约示意图由 `MeetingMap.jsx` 读取三组记录，和微型小镇实验只共用 `TownScenery.jsx` 的图形，不共用居民或事件。试玩封面 `desk.jpg` 取自第 17 秒，若改时刻，更新 `demos.fakeos.preview`。采用浏览器支持的 H.264 MP4。网页允许访客直接播放和下载。
2. 在 `src/data/gameEvidence.js` 更新时长、播放位置与各步骤说明，并在 `GameReel.jsx` 核对对应的案例说明。时间按节选计算。调整章节时间时一并核对字幕和分享链接。画幅改变时一并检查 `Portfolio.css`。
3. 运行 `pnpm test`、`pnpm build` 和 `node scripts/check-publish.mjs`。启动本地预览后运行 `node scripts/check-portfolio.mjs`，检查播放与跳转。
4. 确认素材适合公开后，将前端改动和媒体文件一并提交。推送到 `main` 会触发 Deploy，CI 通过后 GitHub Pages 发布 `dist`。在不登录 GitHub 的浏览器里打开作品集，检查两段视频能否播放。

## 博客

从[模板](../src/data/blog/_TEMPLATE.md)创建 Markdown，填写标题、日期、摘要和发布状态。用真实的 GitHub 仓库链接建立关联，避免仅以相似名称猜测。执行 `pnpm sync-blog`，检查生成的 [index.json](../src/data/blog/index.json)，连同原文提交。提交钩子也会同步索引。

先保证无脚本时正文、代码和来源可以阅读，再添加按需加载的交互。按[质量清单](QUALITY.md)核对窄屏、正文目录、推荐内容和返回的位置。

## 个人资料与历史

姓名、简介和账号见 [identity.js](../src/data/identity.js)。个人时间线中的行业事件、个人实践和仓库发布日期分别核对。历史资料仅用于追溯，以下内容不作为当前开发要求。

- [双线时间线](archive/ai-journey-timeline.md)
- [SDK 旧稿](archive/claude-agent-sdk-guide.md)
- [项目组合研究](archive/project-portfolio-analysis.md)
- [动画早期方案](archive/roadmap-animation.md)

## 成长历程与 Git 课程

六个主题由 [timeline.js](../src/data/timeline.js) 维护，日期表示这一兴趣开始的时间。项目关联可以跨阶段，阶段 id 用于已有分享链接。书房软木板、搜索和无脚本页面读同一份数据。

课程名称与季别从 vid-agent 的 course.json 和 outline.md 读取，分集题目来自 episode JSON。只有 B 站公开合集与作者 ID 匹配的视频进入目录。时长采用平台值，含片头和片尾。新分集先核实公开视频并将公开封面保存为 `public/courses/git/epNN.webp`，再运行 `node scripts/sync-git-course.mjs <vid-agent 根目录>`。第二参数可指定已下载的公开 API 响应目录，每个文件以 BV 号加 .data 命名。核对 gitLessons.json 的变更，在 gitCourse.js 编辑短标题与导读。构建无需访问制作仓库或外部 API。

第 02、04、08 集支持 `?episode=04&mode=lab` 形式的练习链接。视频和实验共用章节地址，默认只记住上次选择的章节。打开章节默认展示视频，点击集名或「视频」播放，试管按钮或明确的实验链接才进入练习。在同一集切换观看和动手时保留操作，刷新后重新开始，示例文件不上传。导入脚本同时按许可字段提取三个实验的状态快照。修改实验逻辑后运行 `pnpm test test/gitLab.test.js test/components/CourseLab.test.jsx`，用隔离的临时 Git 仓库核对模拟结果。
