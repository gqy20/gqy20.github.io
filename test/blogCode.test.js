import { describe, expect, it } from 'vitest'
import { matchingExample } from '../scripts/blog-code.mjs'

describe('英文博客代码示例', () => {
  it.each([
    ['python', 'print(f"等待 {job.id}")  # 继续', 'print(f"Waiting for {job.id}")  # Continue'],
    ['python', '"""生成报告。"""', '"""Generate a report."""'],
    ['bash', 'echo "${BLUE}完成${NC}"', 'echo "${BLUE}Done${NC}"'],
    ['bash', '$ run\n需要 --force', '$ run\nRequires --force'],
    ['go', 'return x // 完成', 'return x // Done'],
    ['json', '{"title":"标题"}', '{"title":"Title"}'],
    ['yaml', 'allow: false # 禁用', 'allow: false # Disabled'],
    ['mermaid', 'A[开始] --> B', 'A[Start] --> B'],
  ])('允许翻译 %s 中的说明和示例文案 %s', (lang, zh, en) => {
    expect(matchingExample(lang, zh, en)).toBe(true)
  })
  it.each([
    ['python', '# 开始', '# 开始'],
    ['python', 'x = 10 # 次数', 'x = 20 # Attempts'],
    ['python', 'x = "#abc" # 示例', 'x = "#123" # Example'],
    ['python', 'print(f"等待 {job.id}")', 'print(f"Waiting for {task.id}")'],
    ['python', '"""返回 3 条"""', '"""Return 5 items"""'],
    ['python', '"""错误 version_conflict"""', '"""Error: invalid_version"""'],
    ['python', '"""\n"title": "标题"\n"""', '"""\n"id": "Title"\n"""'],
    ['json', '{"title":"标题"}', '{"key":"Title"}'],
    ['bash', 'echo "${BLUE}完成${NC}"', 'echo "${RED}Done${NC}"'],
    ['bash', '$ run\n需要 --force', '$ run --force\nRequires --force'],
    ['bash', '$ run\n需要 --force', '$ run\nRequires --reset'],
    ['bash', '# 继续\nrun', '# Continue'],
    ['yaml', 'allow: false # 禁用', 'allow: true # Disabled'],
    ['unknown', 'original', 'translation'],
  ])('拒绝漏译或改变 %s 中的程序内容 %s', (lang, zh, en) => {
    expect(matchingExample(lang, zh, en)).toBe(false)
  })
})
