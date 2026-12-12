import { describe, it, expect } from 'vitest'
import { byId } from '../../src/components/lab/papers.js'
import { remotePaper } from '../../src/components/lab/remote.js'
import {
  commitBackup,
  createBackup,
  mergeBackup,
  parseBackup,
} from '../../src/components/lab/transfer.js'

const id = '2310.08560'
const other = '2612.16892'
const source = remotePaper({
  id: 'https://openalex.org/W1234',
  title: 'Example',
  publication_year: 2025,
  authorships: [{ author: { display_name: 'Someone' } }],
})
function state(patch = {}) {
  return { saved: {}, batch: [], queue: [], decisions: {}, mode: 'cross', index: byId, ...patch }
}
const transfer = (local) => parseBackup(JSON.stringify(createBackup(local)))
const note = (value) => ({ note: value, star: true, title: byId.get(id).title })

describe('研究工作台备份', () => {
  it('保留候选、批注、两轮判断和在线元数据，不带出样例或无关的浏览历史', () => {
    const data = state({
      saved: { [id]: note('本机') },
      queue: [source.id, id],
      batch: [id],
      mode: 'solo',
      index: new Map([...byId, [source.id, source]]),
      decisions: {
        [id]: { solo: '保留', cross: '排除', checked: true, evidence: '依据' },
        A: { solo: '排除' },
      },
    })
    const file = transfer(data)
    const result = mergeBackup(state(), file)
    expect(result.added).toBe(2)
    expect(result.remote).toEqual([source])
    expect(result.saved).toEqual(data.saved)
    expect(result.workspace).toEqual({
      batch: [id],
      queue: [source.id, id],
      mode: 'solo',
      decisions: { [id]: data.decisions[id] },
    })
    expect(createBackup(data).records).toHaveLength(2)
  })
  it('冲突优先级只影响非空字段，重复恢复不会产生重复论文', () => {
    const local = state({
      saved: { [id]: note('甲') },
      decisions: { [id]: { solo: '保留' } },
      queue: [other, id],
      batch: [other],
    })
    const incoming = transfer(
      state({
        saved: { [id]: note('乙') },
        decisions: { [id]: { solo: '排除', checked: true, evidence: '新依据' } },
        queue: [id],
        batch: [id],
      }),
    )
    const merged = mergeBackup(local, incoming)
    expect(merged.conflicts.size).toBe(1)
    expect(merged.saved[id].note).toBe('甲')
    expect(merged.workspace.decisions[id]).toEqual({ solo: '保留', checked: true, evidence: '新依据' })
    expect(merged.workspace.batch).toEqual([other, id])
    expect(merged.workspace.queue).toEqual([other, id])
    const again = mergeBackup({ ...local, ...merged.workspace, saved: merged.saved }, incoming, true)
    expect(again.added).toBe(0)
    expect(again.saved[id].note).toBe('乙')
    expect(again.workspace.decisions[id].solo).toBe('排除')
  })
  it('离开候选库的记录使用从编号构造的原文链接', () => {
    const key = '2001.00001'
    const data = transfer(state({ saved: { [key]: note('存档') } }))
    const restored = mergeBackup(state(), data)
    expect(restored.remote[0]).toMatchObject({
      id: key,
      archived: true,
      url: 'https://arxiv.org/abs/' + key,
    })
  })
  it('拒绝损坏文件、无效引用、重复编号和异常字段', () => {
    const file = createBackup(state({ saved: { [id]: note('测试') } }))
    const entry = file.records[0]
    for (const data of [
      {},
      { ...file, version: 2 },
      { ...file, batch: [other] },
      { ...file, records: [entry, entry] },
      { ...file, records: [{ ...entry, id: '__proto__' }] },
      { ...file, records: [{ ...entry, decision: { cross: '无效' } }] },
      { ...file, records: [{ ...entry, saved: { note: 'x'.repeat(1800), star: true } }] },
    ]) {
      expect(() => parseBackup(JSON.stringify(data))).toThrow()
    }
    expect(() => parseBackup('[')).toThrow()
  })
  it('写入失败时撤销之前的写入', () => {
    const data = new Map([['gqy20:last-atlas', '旧批注']])
    const store = {
      getItem: (k) => data.get(k) ?? null,
      removeItem: (k) => data.delete(k),
      setItem(k, v) {
        if (k.endsWith('workspace')) throw new Error('quota')
        data.set(k, v)
      },
    }
    const result = mergeBackup(state(), transfer(state({ saved: { [id]: note('新批注') } })))
    expect(() => commitBackup(result, store)).toThrow()
    expect([...data]).toEqual([['gqy20:last-atlas', '旧批注']])
  })
})
