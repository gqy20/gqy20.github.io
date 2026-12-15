# 网站架构

## 页面与状态

[App.jsx](../src/App.jsx) 负责路由与共享的搜索、声音、主题和任务。根路径使用 HashRouter 保留书房与实验状态。独立文章和项目网址由静态 HTML 起步，使用 BrowserRouter 接管。分享内容时选择规范网址，分享实验条件时才使用哈希链接。

- [Home](../src/components/study/Home.jsx) 保留图纸与书房。[镜头](../src/components/study/useRoomCamera.js) 将手势进度、路由提交和动画收尾分开处理。
- [useDesk](../src/components/study/useDesk.js) 管理弹层与实验室的历史条目。切换同层标签替换当前条目。跨层打开内容时保存来源，返回时恢复焦点。
- [快捷终端](../src/components/QuickTerminal.jsx) 用原生模态层覆盖当前页面，按需加载工作站。会话由路由内的共享组件持有，输入和输出只留在内存。页面目录与可打开的站内路径由 [pageContext](../src/components/study/studio/pageContext.js) 生成。
- [目录](../src/components/Projects.jsx) 的筛选和排序写入网址。[useCatalog](../src/hooks/useCatalog.js) 按历史条目记录滚动位置与焦点。搜索词和选中项由[搜索面板](../src/components/ui/SiteSearch.jsx)在页面会话内恢复。
- [实验室](../src/components/lab/Laboratory.jsx) 共用小镇、讨论与图谱的导航。公开实验参数只通过 [links.js](../src/components/study/links.js) 编解码。最近实验票根、批注与私人资料不加入网址或公开仓库。

## 构建与发布

1. [CI](../.github/workflows/ci.yml) 在 PR 和发布时执行测试、构建与产物检查。PR 无需 Pages 发布权限。
2. [静态生成](../scripts/publish-pages.mjs) 输出带正文的 HTML、规范网址、结构化数据、内容索引、站点地图和内容摘要。脚本与站内页面共用项目、专题与文章数据。
3. [Deploy](../.github/workflows/deploy.yml) 在 main 复用 CI 的构建产物部署 GitHub Pages。域名见 [CNAME](../CNAME)。
4. [搜索通知](../.github/workflows/search.yml) 独立核对公网版本与上次处理记录。失败只影响推送。恢复方法见[检索与收录](DISCOVERY.md)。
5. [性能分析](../.github/workflows/performance-analysis.yml) 独立构建生产预览，输出 Lighthouse、浏览器回归和交互报告。

私有分析看板在另一个仓库维护。公开站点只维护公开内容和非敏感状态，搜索平台授权与私人统计不进入构建产物。
