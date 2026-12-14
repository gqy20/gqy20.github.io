import { expect, it } from 'vitest'
import { runCommand, completions } from '../../src/components/study/studio/shell.js'
import { flock, fly, sandGrid, lifeStep } from '../../src/components/study/studio/physics.js'
import { names, newCase, statement, candidates } from '../../src/components/study/studio/council.js'
import { tables, proposals } from '../../src/components/study/studio/pool.js'

const run = (line, context = {}, files = {}) => runCommand(line, '/', files, [], context)

it('管道以引号为界，支持多段和续行', () => {
  expect(run('echo "one | two"').text).toBe('one | two')
  expect(run('echo left\\|right | life').options.seed).toBe('left|right')
  expect(run('echo "青禾\n木星" | grep 青禾 | life').options.seed).toBe('青禾')
  expect(run('echo hello |').pending).toBe('pipe')
  expect(run('echo hello |\n life').options.seed).toBe('hello')
  expect(run('echo x | exit').action).toBeUndefined()
  expect(run('wolf | life').action).toBeUndefined()
  expect(completions('shots | ai ex', '/', {})).toContain('shots | ai explain')
  expect(completions('/spa', '/', {}, true)).toEqual(['/spawn'])
})

it('群体数量有上限，种子可重复，模拟后位置合法', () => {
  const job = run('ai spawn 20 | swarm --follow')
  expect(job.options.count).toBe(20)
  expect(job.members).toHaveLength(20)
  expect(run('swarm 501').experiment).toBeUndefined()
  expect(run('sky 2026-02-31').experiment).toBeUndefined()
  expect(run('sand --gravity Infinity').experiment).toBeUndefined()
  const birds = flock(20, 42)
  expect(flock(20, 42)).toEqual(birds)
  for (const b of fly(birds, { x: 0, y: 0 }, 'follow')) {
    expect(b.x >= 0 && b.x < 1 && b.y >= 0 && b.y < 1).toBe(true)
  }
})

it('沙粒穿过水，石头不动，生命游戏振荡两轮回到原状', () => {
  const grid = sandGrid(3, 4)
  grid.cells[1] = 1
  grid.cells[4] = 2
  grid.cells[7] = 3
  for (let n = 0; n < 8; n++) grid.step()
  expect(grid.cells[7]).toBe(3)
  expect([...grid.cells].sort()).toEqual([0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 2, 3])
  const start = new Uint8Array(25)
  start.set([1, 1, 1], 11)
  expect(lifeStep(lifeStep(start, 5, 5), 5, 5)).toEqual(start)
})

it('仅从公开证词推理，管道筛选后不引用其余证词', () => {
  const { claims } = newCase()
  const files = { '/wolf/chat.log': claims.map((c) => names[c.by] + ' › ' + statement(c)).join('\n') }
  expect(run('cat wolf/chat.log | ai analyze', { claims }, files).text).toContain(
    names[candidates(claims)[0]],
  )
  const first = names[claims[0].by]
  const subset = run('cat wolf/chat.log | grep "' + first + ' ›" | ai analyze', { claims }, files)
  expect(subset.text.split('\n')).toHaveLength(2)
  expect(run('ai analyze').text).toContain('wolf')
})

it('偏差试算与会话记忆不会修改球局', () => {
  const table = tables[0],
    original = JSON.stringify(table),
    pool = { table, plan: proposals(table)[0], error: 0.6 }
  const { branch } = run('ai fork 0', { pool })
  expect(run('ai diff', { branch }).text).toContain('进球 +1')
  expect(JSON.stringify(table)).toBe(original)
  const { memory } = run('ai remember 小镇下雨')
  expect(run('ai dream | stars', { memory }).options.seed).toContain('小镇下雨')
  expect(run('ai forget', { memory }).memory).toEqual([])
})

it('迷宫的两名选手使用同一地图，路径逐格连通', async () => {
  const { mazeMap, solveMaze } = await import('../../src/components/study/studio/maze.js')
  expect(run('ai arena maze 42').experiment).toBe('maze')
  for (let i = 0; i < 15; i++) {
    const paths = mazeMap(i)
    const shortest = solveMaze(paths, 418, false)
    const greedy = solveMaze(paths, 418, true)
    expect(shortest.path.length).toBeLessThanOrEqual(greedy.path.length)
    for (const solution of [shortest, greedy]) {
      expect(solution.path[0]).toBe(22)
      expect(solution.path.at(-1)).toBe(418)
      expect(
        solution.path.every(
          (cell, k) => paths.has(cell) && (!k || [1, 21].includes(Math.abs(cell - solution.path[k - 1]))),
        ),
      ).toBe(true)
    }
  }
})
