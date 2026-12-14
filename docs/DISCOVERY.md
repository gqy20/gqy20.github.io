# 检索与收录

首页用「葛庆宇 Qingyu Ge（gqy20）」串起个人主页、代码仓库与文章署名。分享内容时，尽量给读者与内容直接相关的链接。

## 发布后接入搜索平台

1. 使用站点所有者账号添加 `https://home.gqy20.top/`，选择 HTML 标签验证。平台入口有 [Google Search Console](https://search.google.com/search-console/)、[Bing Webmaster Tools](https://www.bing.com/webmasters/about) 和 [百度搜索资源平台](https://ziyuan.baidu.com/)。
2. 在仓库 Settings → Secrets and variables → Actions → Variables 填入下表对应的值。只复制公开验证标签的 content 值。不要填写账号密码、API 密钥或整段 HTML。使用 DNS 验证时可以跳过这一步。
3. 运行 Build and Deploy，确认线上首页源代码出现验证标签，再回到平台完成验证。验证后保留变量。
4. 在支持站点地图的平台提交 [sitemap.xml](https://home.gqy20.top/sitemap.xml)。可用网址检查功能抽查首页、关于页、一个项目和一篇文章。记录首次提交日期、平台提示及未收录原因。
5. 四周后按页面和查询词查看曝光、点击和点击率。将姓名、账号、项目名和主题词分开看。若有曝光但点击少，优先检查页面标题与摘要。若搜项目名只能找到仓库，先检查项目页链接和收录状态。

| 仓库变量 | 验证标签的 name |
| --- | --- |
| GOOGLE_SITE_VERIFICATION | google-site-verification |
| BING_SITE_VERIFICATION | msvalidate.01 |
| BAIDU_SITE_VERIFICATION | baidu-site-verification |

## 站外链接

- GitHub 个人资料的 Website 使用 `https://home.gqy20.top/`，Bio 可用「Turning curiosity into code. AI Agents · Developer Tools · Open Source」。
- 仓库 README 可放「[进入小镇](https://home.gqy20.top/projects/trumanworld/)」「[体验同行评议](https://home.gqy20.top/projects/issuelab/)」「[浏览文献图谱](https://home.gqy20.top/projects/article-mcp/)」。每个仓库只选对应的一条。
- article-mcp 的 PyPI 项目可在已有的 `[project.urls]` 中增加 `Demo = "https://home.gqy20.top/projects/article-mcp/"`。ModelScope 工具说明也可以指向同一页。
- B 站 Git 视频简介可放「[完整课程和提交图](https://home.gqy20.top/courses/git/)」。知乎或其他平台转载文章时链接原文的 `/blog/<slug>/`。
- 书房场景、终端和实验状态可以使用带 # 的地址分享进度。引用项目介绍时使用小写的 `/projects/<仓库名>/`。

## 维护与验证

- 个人信息见 `src/data/identity.js`，首页标题和摘要见 `index.html`。分享卡片使用 `scripts/share-cover.html`，在 1200 × 630 视口截图保存为 `public/study/share.jpg`。
- 专题在 `src/data/topics.js` 中维护。项目名保持仓库大小写，文章使用 slug。项目数据来自 `projects.json` 和 `projectProfiles.js`。站点地图优先选择有专题、案例、文章或课程关联的项目。其他项目可从目录访问。
- 构建同时输出 [项目索引](https://home.gqy20.top/projects.json)、[文章索引](https://home.gqy20.top/blog/index.json)、[文本导航](https://home.gqy20.top/llms.txt)、RSS 和 Atom。只有公开且明确设置 `fullContent: true` 的文章才额外生成 Markdown 全文。
- 运行 `npm run build` 和 `node scripts/check-publish.mjs`。在生产预览中关闭 JavaScript，抽查首页、专题、文章正文和项目链接。开启 JavaScript 后检查交互和返回路径。构建检查无法判断搜索平台实际收录情况。
