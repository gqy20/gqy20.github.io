# 设计与交互

## 视觉层级

沿用纸张底色、墨蓝正文和暖橙重点色。[全局变量](../src/App.css)统一亮暗主题。不要单靠颜色表达状态，图标操作提供可访问名称、键盘焦点和触摸入口。

| 用途 | 字体 |
| --- | --- |
| 中文展示标题、正文 | 系统宋体、系统无衬线体 |
| 英文大标题 | Fraunces |
| 项目名、数字、源码与终端 | Maple Mono |
| 代码语言标记 | JetBrains Mono |

共用[语言颜色](../src/styles/language-colors.css)。项目名允许自然断行，数字列保持对齐。避免长分隔线、重复标题和无操作含义的箭头。不要为每个段落增加卡片。

## 导航和动效

- 主导航用圆角滑块表示当前区域。工具和主题切换分开。精选展示一个作品，完整目录一次展现所有匹配项，手机横排分类。
- 所有返回操作都不用箭头，悬浮与键盘聚焦时也不显示。Logo 始终通往首页，详情页点当前栏目恢复列表，右上角搜索可以继续上一次检索。沉浸场景保留可触摸的场景图标或 Esc 按钮。
- 首页热点进入书房。镜头到达最终尺寸后释放物件，允许点击中断余下动画。回访路径短于首次进入。减少动效时保留直接入口。
- 搜索进入详情后返回原输入和选中项。加载时沿用目标布局，失败时说明受影响内容并提供可行操作。避免过期入口的多层回退。
- 工作站与终端使用全屏。帮助面板和视觉命令独立管理焦点，Esc 每次只退出一层。静音偏好和输入草稿不随动效改变。
- 新实验提供一项可操作的条件和核对来源。模拟数据需标明用途，禁止把终端输入当作真实系统命令执行。

## 设计参考

- 项目交互参考 [机械表剖面](https://ciechanow.ski/mechanical-watch/) 和 [Red Blob Games 寻路实验](https://www.redblobgames.com/pathfinding/a-star/introduction.html)。
- 内容组织参考 [Maggie Appleton](https://maggieappleton.com/garden)、[Steph Ango](https://stephango.com/) 和 [Gwern](https://gwern.net/design)。
- 终端参考 [fish 补全](https://fishshell.com/docs/current/interactive.html) 和 [Starship](https://starship.rs/config/)。
