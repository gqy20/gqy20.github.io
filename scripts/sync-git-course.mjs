// Read-only import: only lessons confirmed by the owner's public Bilibili series.
import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'

const [root, cache] = process.argv.slice(2)
if (!root) throw Error('Usage: node scripts/sync-git-course.mjs <vid-agent> [public API cache]')
const read = (file) => fs.readFileSync(path.join(root, 'git-course', file), 'utf8')
const { title, tagline } = JSON.parse(read('course.json'))
const catalog = new Map()
let season
for (const line of read('outline.md').split('\n')) {
  if (line.startsWith('## 第')) season = line.slice(3).split('：')[0]
  const match = line.match(/^\d+\. .*?\(episodes\/(ep(\d+)-[\w-]+)\.json\)/)
  if (match) catalog.set(match[2], { id: match[1], season })
}

const responses = new Map()
async function video(id) {
  assert.match(id, /^BV[\w]{10}$/)
  if (responses.has(id)) return responses.get(id)
  const result = cache
    ? JSON.parse(fs.readFileSync(path.join(cache, id + '.data'), 'utf8'))
    : await (
        await fetch('https://api.bilibili.com/x/web-interface/view?bvid=' + id, {
          signal: AbortSignal.timeout(18000),
        })
      ).json()
  const data = result.data
  assert.equal(result.code, 0)
  assert.equal(data.bvid, id)
  assert.equal(data.owner.mid, 500302320)
  assert.equal(data.ugc_season.id, 8756162)
  responses.set(id, data)
  return data
}

const series = (await video('BV1T9Mj6SEfR')).ugc_season
const episodes = []
for (const { bvid } of series.sections.flatMap((section) => section.episodes)) {
  const data = await video(bvid)
  const [, number, label] = data.title.match(/^(\d+)\.\s*(.+)$/) || []
  const n = number.padStart(2, '0')
  const { id, season } = catalog.get(n)
  const source = JSON.parse(read('episodes/' + id + '.json'))
  assert.equal(source.episodeId, id)
  assert.ok(
    season && data.duration > 0 && fs.existsSync('public/courses/git/ep' + n + '.webp'),
    '请先核对封面与大纲 ' + n,
  )
  episodes.push({ number: n, season, title: label, topic: source.title, seconds: data.duration, bvid })
}
assert.equal(episodes.length, series.ep_count)
assert.equal(new Set(episodes.map((e) => e.number)).size, episodes.length)
assert.equal(new Set(episodes.map((e) => e.bvid)).size, episodes.length)
episodes.sort((a, b) => Number(a.number) - Number(b.number))
fs.writeFileSync('src/data/gitLessons.json', JSON.stringify({ title, tagline, episodes }, null, 2) + '\n')
console.log(title, episodes.length, '集已核对')

// Only the demonstrated shapes are portable. Production notes and commands stay private.
const snapshots = {}
for (const [number, keys] of Object.entries({
  '02': ['clean', 'modified', 'staged', 'stagedAndModified', 'committed'],
  '04': ['base', 'withFeature', 'switched', 'committed'],
  '08': ['start', 'soft', 'mixed', 'hard', 'reverted', 'restored'],
})) {
  assert.ok(episodes.some((e) => e.number === number))
  const { states } = JSON.parse(read('episodes/' + catalog.get(number).id + '.json'))
  const allowed =
    number === '04'
      ? ['main', 'feature', 'headBranch', 'commits']
      : number === '08'
        ? ['head', 'index', 'workingTree', 'branch', 'commits']
        : ['workingTree', 'index', 'repository']
  snapshots[number] = Object.fromEntries(
    keys.map((key) => {
      const state = states[key]
      const fields = Object.entries(state).filter(([field]) => allowed.includes(field))
      assert.ok(
        fields.length &&
          fields.every(([, value]) =>
            [value].flat().every((s) => typeof s === 'string' && /^[\w.:-]{1,60}$/.test(s)),
          ),
      )
      return [key, Object.fromEntries(fields)]
    }),
  )
}
fs.writeFileSync('src/components/git-lab/fixtures.json', JSON.stringify(snapshots, null, 2) + '\n')
