import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
import { profiles } from '../src/data/projectProfiles.js'
const file = 'src/data/projects.json'
const { allProjects } = JSON.parse(fs.readFileSync(file))
const { posts } = JSON.parse(fs.readFileSync('src/data/blog/index.json'))
const before = JSON.parse(execFileSync('git',['show','HEAD:' + file],{encoding:'utf8'})).allProjects
const names = new Set(allProjects.map(p => p.name.toLowerCase()))
const rows = ['## 项目维护清单', '']
function report(title, list) {
  const values = [...new Set(list)]
  rows.push('- ' + title + '（' + values.length + '） ' + values.map(s => '`'+s+'`').join('、'))
}
report('新增', allProjects.filter(p => !before.some(other => p.id === other.id)).map(p => p.name))
report('缺少项目介绍', allProjects.filter(p => !profiles[p.name]?.summary).map(p => p.name))
report('待核实的文章引用', posts.flatMap(p => (p.projects || []).filter(name => !names.has(name)).map(name => p.slug+' → '+name)))
report('已不在目录的介绍', Object.keys(profiles).filter(name => !names.has(name.toLowerCase())))
if (process.argv.includes('--links')) {
  const pending = allProjects.filter(p => p.homepage)
  const errors = []
  // Only visit public HTTPS sites explicitly listed in the checked-in portfolio.
  const approved = new Set(before.map(p => p.homepage))
  async function worker() {
    while (pending.length) {
      const {name, homepage} = pending.pop()
      if (!approved.has(homepage) || !homepage.startsWith('https://')) { errors.push(name+' · 地址变更'); continue }
      try {
        const result = await fetch(homepage,{method:'HEAD',redirect:'manual',signal:AbortSignal.timeout(8000)})
        if (result.status >= 400) errors.push(name+' · HTTP '+result.status)
      } catch { errors.push(name+' · 请求未完成') }
    }
  }
  await Promise.all([worker(),worker(),worker()])
  report('外部主页需人工复查',errors)
}
console.log(rows.join('\n'))
if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,rows.join('\n')+'\n')
