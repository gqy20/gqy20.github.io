# 内容维护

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

## 博客

从[模板](../src/data/blog/_TEMPLATE.md)创建 Markdown，填写标题、日期、摘要和发布状态。用真实的 GitHub 仓库链接建立关联，避免仅以相似名称猜测。执行 `npm run sync-blog`，检查生成的 [index.json](../src/data/blog/index.json)，连同原文提交。提交钩子也会同步索引。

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

第 02、04、08 集支持 `?episode=04&mode=lab` 形式的练习链接。视频和实验共用章节地址，默认只记住上次选择的章节。打开章节默认展示视频，点击集名或「视频」播放，试管按钮或明确的实验链接才进入练习。在同一集切换观看和动手时保留操作，刷新后重新开始，示例文件不上传。导入脚本同时按许可字段提取三个实验的状态快照。修改实验逻辑后运行 `npm test -- test/gitLab.test.js test/components/CourseLab.test.jsx`，用隔离的临时 Git 仓库核对模拟结果。
