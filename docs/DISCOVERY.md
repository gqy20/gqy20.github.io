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

- `Build and Deploy` 在部署前对比线上和本地的 `search-revisions.json`。首次上线缺少清单时以站点地图全部地址为准。后续按标题、摘要、正文和链接识别变化。只更新样式、构建资源、验证文件或项目快照顺序时不会重复推送。移出站点地图的链接不再推送。
- 主分支部署完成后，`verify-search` 检查每个待推送页面的 HTTP 状态、规范地址和内容版本，遇到重定向或旧缓存会重试读取。检查通过后，Actions 摘要列出本次链接。两个平台独立通知，网站部署不依赖通知结果。
- [IndexNow](https://www.indexnow.org/documentation?hl=en) 通过 `public/indexnow.txt` 声明公开验证值。脚本核对线上文件后向 IndexNow 提交一批链接。HTTP 202 表示请求已接收、等待处理。
- 百度推送需要在[仓库 Actions Secrets](https://github.com/gqy20/gqy20.github.io/settings/secrets/actions) 新建 `BAIDU_PUSH_TOKEN`。值为百度后台重置后的准入密钥。不要写入代码、聊天、公开变量或前端环境。缺少密钥时会跳过。使用百度后台提供的 HTTP 推送接口，禁止重定向。密钥通过 Secret 注入，但网络传输为明文，需定期轮换。注意百度 API 与手动提交共享当日配额。
- 查看 [Actions](https://github.com/gqy20/gqy20.github.io/actions/workflows/deploy.yml) 中的接收数量、百度剩余配额与失败提示。若请求超时或部分成功，先核对平台反馈。确认没有接收且仍是当前版本时可单独重跑失败任务。比较基准是上次部署的内容，后续普通部署不会自动补交未接收的旧链接。补交时在 Build and Deploy 手动运行中填写 baidu_pending，值为从当前 search-revisions.json 中选出的未接收网址与摘要组成的 JSON 对象。该模式仅核对并推送百度，不触发网站部署或 IndexNow。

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
