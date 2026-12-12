import { describe, expect, it } from 'vitest'
import { projectSearch, projectFromSearch, projectLink } from '../../src/components/study/links.js'

describe('轻量项目深链', () => {
  it('只分享项目和用户看见的步骤编号', () => {
    const desk = { project: 'issuelab', step: 2, run: 'issuelab', depth: 2 }
    expect(projectSearch(desk)).toBe('?project=issuelab&step=3')
    expect(new URL(projectLink(desk)).hash).toBe('#/study?project=issuelab&step=3')
    expect(projectFromSearch(projectSearch(desk))).toMatchObject({ project: 'issuelab', step: 2, depth: 0 })
  })
  it('无效项目不打开弹窗，越界步骤回到概览', () => {
    expect(projectFromSearch('?project=invalid')).toBeNull()
    expect(projectFromSearch('?project=trumanworld&step=5').step).toBeNull()
    expect(projectFromSearch('?project=article-mcp&step=1').step).toBe(0)
  })
})

it('模拟链接只携带项目和两条路径的开关，越界值不会进入模拟', () => {
  for (const trial of [0, 1, 2, 3]) {
    const url = new URL(projectLink({ project:'trumanworld', step:2, trial }))
    expect(url.hash).toBe('#/study?project=trumanworld&trial=' + trial)
    expect(projectFromSearch(url.hash.split('?')[1])).toMatchObject({ project:'trumanworld', trial, depth:0 })
  }
  expect(projectFromSearch('?project=issuelab&trial=4').trial).toBeUndefined()
})
