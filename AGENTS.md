# 仓库协作

- 用中文沟通，使用 Node.js 24 和 pnpm。在 main 上开发，保留已有的工作区改动。
- 新克隆先运行 `pnpm install --frozen-lockfile`，由 prepare 安装 Lefthook。不要绕过提交检查。
- 提交前核对暂存差异，按功能拆分。提交标题采用 `type(scope): description`，英文冒号后一个空格，完整标题最多 72 个字符。用小写英文动词开头，说明具体变化，结尾不加句号。
- 类型和作用域见 [提交规范](README.md#提交规范)，校验规则见 [commitlint.config.mjs](commitlint.config.mjs)。例如 `fix(terminal): restore focus after closing the console`。
- 本地钩子只做快速检查。构建、全量测试、下载和浏览器回归放在钩子外执行。
