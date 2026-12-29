import { describe, expect, it, vi } from 'vitest'
import { localPath, routePath, alternatePath, localeOf } from '../src/i18n/routes.js'
import { findContent } from '../src/utils/findContent.js'
import { profilesFor } from '../src/data/projectProfiles.js'
import { articleLink, blogFor } from '../src/data/blog/index.js'
import { courseFor } from '../src/data/gitCourse.js'
import { demosFor, pathsFor, captions } from '../src/data/gameEvidence.js'
import { convertDecisions, decisionLabel } from '../src/components/lab/decisions.js'
import { runCommand } from '../src/components/study/studio/shell.js'
import { pageFiles } from '../src/components/study/studio/pageContext.js'
import { worldAt } from '../src/components/lab/town.js'
import { queryTerms, filterPapers } from '../src/components/lab/papers.js'

const site = 'https://home.gqy20.top'
const switchUrl = path => alternatePath(new URL(path, site))
describe('双语网址', () => {
  it.each([
    '/', '/about/?section=work', '/courses/git/?episode=04&mode=lab',
    '/#/study?project=trumanworld&lab=1&event=coffee', '/#/projects/IssueLab',
    '/projects/?sort=stars&q=%E7%94%B2', '/portfolio/truman-world/?power=brief#stages',
    '/portfolio/fakeos/?t=36#feedback',
  ])('切换两次保留完整网址 %s', path => {
    const english = '/en' + path
    expect(switchUrl(path)).toBe(english)
    expect(switchUrl(english)).toBe(path)
    expect(localPath(english, 'en')).toBe(english)
    expect(routePath(english)).toBe(path)
  })
  it('只识别独立的语言路径段，外链与锚点保留', () => {
    expect(localeOf('/engine/')).toBe('zh-CN')
    expect(routePath('/en')).toBe('/')
    expect(localPath('/en?view=all', 'zh-CN')).toBe('/?view=all')
    for (const url of ['#compare', 'https://example.org/', '//example.org/', 'mailto:a@example.org'])
      expect(localPath(url, 'en')).toBe(url)
  })
  it('文章内链支持历史地址，翻译缺失时回到原文，图片路径不变', () => {
    const slug = blogFor('en').posts[0].slug
    expect(articleLink('/blog/' + slug + '#part', 'en')).toBe('/en/blog/' + slug + '/#part')
    expect(articleLink('/en/blog/new-post/', 'en')).toBe('/blog/new-post/')
    expect(articleLink('/blog/cover.jpg', 'en')).toBe('/blog/cover.jpg')
  })
})

describe('共用内容与行为', () => {
  it('两种界面都能用中英文检索，并按当前语言显示同一个项目', () => {
    for (const query of ['记忆', 'memory']) {
      const results = ['zh-CN', 'en'].map(lang => findContent(query, [], lang))
      const topic = results.map(list => list.find(item => item.publicPath === '/topics/agent-memory/'))
      expect(topic.map(item => item.name)).toEqual(['智能体记忆与检索', 'Agent memory and retrieval'])
      expect(results[1].map(item => item.path).sort()).toEqual(results[0].map(item => item.path).sort())
    }
    expect(findContent('IssueLab', [], 'en')[0]).toMatchObject({ kind:'project', type:'Project', path:'/projects/IssueLab' })
    expect(findContent('沙箱', [], 'en').some(item => item.kind === 'post')).toBe(true)
  })
  it('英文项目只覆盖文案，命令、模型和演示步数不变', () => {
    const en = profilesFor('en')
    for (const [name, source] of Object.entries(profilesFor('zh-CN'))) {
      expect(en[name].title).not.toMatch(/\p{Script=Han}/u)
      expect(en[name].steps?.length).toBe(source.steps?.length)
      expect(en[name].command).toBe(source.command)
      expect(en[name].kind).toBe(source.kind)
    }
  })
  it('两种语言共用课程编号、视频时间和赴约记录', () => {
    const lessons = lang => courseFor(lang).episodes.map(e => [e.number, e.bvid, e.seconds])
    const meetings = lang => pathsFor(lang).map(p => [p.id, p.time, p.venue, p.events.map(e => e[0])])
    expect(lessons('en')).toEqual(lessons('zh-CN'))
    expect(meetings('en')).toEqual(meetings('zh-CN'))
    for (const id of ['town','fakeos']) {
      const cues = lang => decodeURIComponent(captions(demosFor(lang)[id])).split('\n').filter(line => line.includes('-->'))
      expect(cues('en')).toEqual(cues('zh-CN'))
    }
  })
  it('旧备份与复核状态往返保留原始批注和证据', () => {
    const old = { doc: { checked:true, solo:'保留', cross:'待定', evidence:'保留原句 Keep the original' } }
    const current = convertDecisions(old)
    expect(current.doc).toMatchObject({ solo:'keep', cross:'pending', evidence:old.doc.evidence })
    expect(convertDecisions(current, 'v1')).toEqual(old)
    expect(decisionLabel('exclude')).toBe('排除')
    expect(decisionLabel('constructor')).toBe('')
  })
  it('终端接受带语言前缀的项目和文章路径', () => {
    const open = path => runCommand('open ' + path, '/', pageFiles, []).action
    expect(open('/en/projects/issuelab/')).toEqual({ path:'/projects/IssueLab' })
    expect(open('/en/blog/261214_agent_sandbox/')).toEqual(open('/blog/261214_agent_sandbox/'))
    expect(runCommand('ai ask recent tasks', '/', { '/tasks.log':'test' }, []).text).toBe('test')
  })
  it('英文示例问题可找到遗忘主题论文', () => {
    expect(filterPapers(queryTerms('How do agents forget?')).map(p => p.name)).toContain('MemCtrl')
  })
  it('英文小镇翻译地名、居民、动态记忆，不改变模拟轨迹', async () => {
    const events = [{ tick:7, kind:'coffee' }, { tick:19, kind:'rain' }]
    const source = worldAt(40, events)
    vi.resetModules()
    vi.stubGlobal('location', new URL('/en/', site))
    try {
      const { worldAt: simulate, places } = await import('../src/components/lab/town.js')
      const english = simulate(40, events)
      expect(places.map(p => p.name)).toEqual(expect.arrayContaining(['Library', 'Studio', 'Café', 'Station', 'Park']))
      const snapshot = world => world.people.map(p => [p.id, p.x, p.y, p.goal, p.decisions.map(d => d.reasonId)])
      expect(snapshot(english)).toEqual(snapshot(source))
      expect(english.log.map(e => e.text).join(' ')).not.toMatch(/\p{Script=Han}/u)
      expect(english.people.flatMap(p => [p.name,p.role,...p.memory.map(m => m.text)]).join(' ')).not.toMatch(/\p{Script=Han}/u)
    } finally {
      vi.unstubAllGlobals()
      vi.resetModules()
    }
  })
})
