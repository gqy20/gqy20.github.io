import { describe, expect, it } from 'vitest'
import { GIT_COURSE, getBilibiliPlayerUrl } from '../../src/data/gitCourse.js'

describe('Git course data', () => {
  it("公开课去重、封面、分季和总时长与目录同步", () => {
    const episodes = GIT_COURSE.episodes
    expect(episodes.length).toBeGreaterThanOrEqual(17)
    expect(new Set(episodes.map(e => e.bvid)).size).toBe(episodes.length)
    expect(GIT_COURSE.seasons.length).toBeGreaterThanOrEqual(3)
    for (const [i,e] of episodes.entries()) {
      expect(e.number).toBe(String(i+1).padStart(2,"0"))
      expect(e.cover).toBe("/courses/git/ep"+e.number+".webp")
      expect(e.url).toBe("https://www.bilibili.com/video/"+e.bvid+"/")
    }
    const seconds = episodes.reduce((n,e)=>n+e.seconds,0)
    expect(GIT_COURSE.totalDuration).toBe(Math.floor(seconds/60)+":"+String(seconds%60).padStart(2,"0"))
  })

  it('builds a privacy-clean Bilibili player URL', () => {
    const url = new URL(getBilibiliPlayerUrl('BV1T9Mj6SEfR'))

    expect(url.origin).toBe('https://player.bilibili.com')
    expect(url.searchParams.get('bvid')).toBe('BV1T9Mj6SEfR')
    expect(url.searchParams.get('danmaku')).toBe('0')
    expect(url.searchParams.has('vd_source')).toBe(false)
  })
})
