import { expect, it } from 'vitest'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { initialLab, operate, undoOptions, undoResult, versions } from '../src/components/git-lab/model.js'
import { timelineStages } from '../src/data/timeline.js'
import { profiles } from '../src/data/projectProfiles.js'

it('每个阶段入口只关联已建档的项目', () => {
  expect(new Set(timelineStages.map((s) => s.id)).size).toBe(6)
  for (const stage of timelineStages) {
    expect(stage.projects.length).toBeGreaterThan(0)
    for (const project of stage.projects) expect(profiles[project.name]?.title, project.name).toBeTruthy()
  }
})

function repository(check) {
  const cwd = mkdtempSync(join(tmpdir(), 'git-course-'))
  const git = (...args) =>
    execFileSync('git', args, {
      cwd,
      encoding: 'utf8',
      env: { PATH: process.env.PATH, HOME: cwd, GIT_CONFIG_NOSYSTEM: '1', LC_ALL: 'C' },
    }).trimEnd()
  const edit = (text) => writeFileSync(join(cwd, 'app.js'), text)
  const commit = (text) => {
    edit(text)
    git('add', 'app.js')
    git('commit', '-qm', text)
  }
  try {
    git('init', '-q', '-b', 'main')
    git('config', 'user.name', 'Test')
    git('config', 'user.email', 'test@example.invalid')
    check({ git, commit, edit, working: () => readFileSync(join(cwd, 'app.js'), 'utf8') })
  } finally {
    rmSync(cwd, { recursive: true, force: true })
  }
}

it('EP02 实际提交只带走暂存快照，编辑内容仍在工作区', () => {
  repository(({ git, commit, edit, working }) => {
    commit(versions.v0)
    edit(versions.v1)
    git('add', 'app.js')
    edit(versions.v2)
    expect(git('status', '--short')).toBe('MM app.js')
    const state = operate(initialLab('02'), { type: 'commit' })
    git('commit', '-qm', 'update')
    expect(state.head).toBe(git('show', 'HEAD:app.js'))
    expect(state.index).toBe(git('show', ':app.js'))
    expect(state.work).toBe(working())
    expect(operate(state, { type: 'stage' }).index).toBe(versions.v2)
    expect(operate(state, { type: 'reset', number: '02' })).toEqual(initialLab('02'))
  })
})
it('EP04 对照真实分支的创建、切换、暂存与提交', () => {
  repository(({ git, commit, edit }) => {
    commit('C0')
    commit('C1')
    commit('C2')
    let state = initialLab('04')
    for (const step of [
      () => git('branch', 'feature'),
      () => git('switch', '-q', 'feature'),
      () => {
        edit('C3')
        git('add', 'app.js')
      },
      () => git('commit', '-qm', 'C3'),
    ]) {
      step()
      state = operate(state, { type: 'advance' })
      expect(state.main).toBe(git('show', 'main:app.js'))
      expect(state.feature).toBe(git('show', 'feature:app.js'))
      expect(state.headBranch).toBe(git('branch', '--show-current'))
      expect(state.commits.length).toBe(+git('rev-list', '--count', 'HEAD'))
    }
  })
})
it.each(Object.keys(undoOptions))('EP08 用隔离临时仓库验证 %s', (mode) => {
  repository(({ git, commit, edit, working }) => {
    commit('v1')
    commit('v2')
    commit('v3')
    const initial = git('rev-parse', 'HEAD')
    if (mode !== 'reverted') edit('v3-dirty')
    const [, command] = undoOptions[mode]
    git(...command.split(' ').slice(1))
    const result = undoResult(mode)
    const head = git('rev-parse', 'HEAD')
    expect(result.head).toBe(head === initial ? 'C3' : git('rev-parse', 'HEAD~') === initial ? 'R1' : 'C2')
    expect(result.index).toBe(git('show', ':app.js'))
    expect(result.workingTree).toBe(working())
  })
})
