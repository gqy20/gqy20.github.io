# 检索与收录

首页用「葛庆宇 Qingyu Ge（gqy20）」串起个人主页、代码仓库与文章署名。分享内容时，尽量给读者与内容直接相关的链接。

## 搜索平台与验证

1. [Google Search Console](https://search.google.com/search-console/)、[Bing Webmaster Tools](https://www.bing.com/webmasters/about) 和 [百度搜索资源平台](https://ziyuan.baidu.com/linksubmit/index) 使用站点地址 `https://home.gqy20.top/`。三个平台的文件验证材料已在 `public/`，请保留文件名与原始内容。验证结果以平台账号显示为准。若选择 HTML 标签验证，也可在 Actions Variables 填入对应的 GOOGLE_SITE_VERIFICATION、BING_SITE_VERIFICATION 或 BAIDU_SITE_VERIFICATION 公开验证值。
2. 在支持站点地图的平台提交 [sitemap.xml](https://home.gqy20.top/sitemap.xml)。百度手动提交可复制 [urls.txt](https://home.gqy20.top/urls.txt) 的链接，每行一条。按后台剩余配额分批操作，已接收的链接无需重复提交。
3. 四周后按页面和查询词查看曝光、点击和点击率。将姓名、账号、项目名和主题词分开看。若有曝光但点击少，优先检查页面标题与摘要。若搜项目名只能找到仓库，先检查项目页链接和收录状态。

## 增量推送

在本地运行以下两条命令可以预览变化。预览只读取线上版本，不调用推送接口。

```sh
npm run build
node scripts/notify-search.mjs preview
```

[搜索通知](../.github/workflows/search.yml) 在 Deploy 成功后、每天北京时间 09:15 和手动运行时处理。调度可能延迟。工作流只从公网读取 `search-revisions.json`，逐页验证规范网址和内容摘要。纯样式变动、目录顺序变化和已下架链接不触发提交。本地 preview 显示构建与线上的差异，云端则按各平台最后处理的版本计算积压。

- IndexNow 使用 [公开验证文件](../public/indexnow.txt)。收到平台确认后更新记录。
- 百度通过仓库 Secret `BAIDU_PUSH_TOKEN` 读取密钥，按北京时间每日最多 10 条，另遵守回执中的剩余额度。HTTP 推送的密钥会以明文传输，不要记录请求地址。手动提交共享配额，超额批次留到次日。
- 查看 Actions 摘要和 `search-state` 产物中的 `state.json`。每个平台的 seen 保存已处理版本，百度 queue 保存未完成的顺序。新版本替换旧内容，过期链接出队。状态只包含公开地址、摘要和配额，保留 30 天并由日常运行续存。
- 超时或缺少可信回执时，hold 保留该批并暂停对应平台。先在平台核对，再手动运行工作流，选择对应 engine。整批已接收选 accepted，确定未接收选 retry。部分情况不明确时不要一键重试。
- 缺少历史产物时停止推送。恢复时将最后核实的 state.json 压缩成一行 JSON，临时放进 Actions 变量 SEARCH_INITIAL_STATE。确认新产物存在后删除变量。不要用空对象覆盖已接收记录。

## 站外链接

- GitHub 个人资料的 Website 使用 `https://home.gqy20.top/`，Bio 可用「Turning curiosity into code. AI Agents · Developer Tools · Open Source」。
- TrumanWorld、IssueLab、article-mcp、bitcat、cc_plugins 的 README 链接到各自的介绍页和个人主页。GitHub 个人资料 README 的链接放在自动生成区域之前。
- article-mcp 在 `pyproject.toml` 的 `[project.urls]` 中使用项目介绍页作为 Homepage，Repository 仍指向源码。下次正常发布软件包后核对 PyPI 元数据。
- B 站 Git 视频简介可放「[完整课程和提交图](https://home.gqy20.top/courses/git/)」。知乎或其他平台转载文章时链接原文的 `/blog/<slug>/`。
- 书房场景、终端和实验状态可以使用带 # 的地址分享进度。引用项目介绍时使用小写的 `/projects/<仓库名>/`。

## 维护与验证

- 个人信息见 `src/data/identity.js`，首页标题和摘要见 `index.html`。分享卡片使用 `scripts/share-cover.html`，在 1200 × 630 视口截图保存为 `public/study/share.jpg`。
- 专题在 `src/data/topics.js` 中维护。项目名保持仓库大小写，文章使用 slug。项目数据来自 `projects.json` 和 `projectProfiles.js`。站点地图优先选择有专题、案例、文章或课程关联的项目。其他项目可从目录访问。
- `src/data/projectSearch.js` 使用小写仓库名维护功能标题和具体示例。功能标题用于搜索和分享，保留页面原有的叙事标题。核实示例后才加入站点地图。GitHub 上指向本站同一项目的 Homepage 不再当作外部演示。
- 构建同时输出 [项目索引](https://home.gqy20.top/projects.json)、[文章索引](https://home.gqy20.top/blog/index.json)、[文本导航](https://home.gqy20.top/llms.txt)、RSS 和 Atom。只有公开且明确设置 `fullContent: true` 的文章才额外生成 Markdown 全文。
- 运行 `npm run build` 和 `node scripts/check-publish.mjs`。在生产预览中关闭 JavaScript，抽查首页、专题、文章正文和项目链接。开启 JavaScript 后检查交互和返回路径。构建检查无法判断搜索平台实际收录情况。
