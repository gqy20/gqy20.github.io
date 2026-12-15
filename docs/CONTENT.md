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
