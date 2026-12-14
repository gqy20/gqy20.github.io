import { expect, it } from 'vitest'
import { projectSearch, projectFromSearch, projectLink } from '../../src/components/study/links.js'

it('封面只保存项目名，不解析旧的回放和模拟参数', () => {
  const desk = { project: 'issuelab', step: 2, trial: 3, depth: 2 }
  expect(projectSearch(desk)).toBe('?project=issuelab')
  expect(projectFromSearch('?project=issuelab&step=3&trial=3')).toEqual({
    project: 'issuelab', panel: 'projects', depth: 0,
  })
  expect(projectFromSearch('?project=invalid')).toBeNull()
})

it('实验室分享链接保留两项模拟条件，忽略越界值', () => {
  const project = 'trumanworld'
  for (const mask of [0, 1, 2, 3]) {
    const scene = { project, mask }
    const url = new URL(projectLink({ project, lab: true, scene }))
    expect(url.hash).toBe('#/study?project=trumanworld&lab=1&trial=' + mask)
    expect(projectFromSearch(url.hash.split('?')[1])).toMatchObject({ project, lab: true, scene })
  }
  expect(projectFromSearch('?project=issuelab&lab=1&trial=4').scene).toBeUndefined()
})
