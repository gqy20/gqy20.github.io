import fs from 'node:fs'
const dir = process.env.REPORT_DIR || 'performance-reports'
const rows = ['# 首页性能（三次测量）', '', '各项为中位数，括号内为范围。使用 CI 本地生产预览，按设备独立比较。', '',
  '|设备|性能分|LCP (ms)|CLS|TBT (ms)|传输量 (KiB)|','|---|---|---|---|---|---|']
for (const device of ['mobile','desktop']) {
  const runs = [1,2,3].map(i => JSON.parse(fs.readFileSync(dir+'/lighthouse-'+device+'-'+i+'.json')))
  const metrics = [
    r => r.categories.performance.score * 100,
    r => r.audits['largest-contentful-paint'].numericValue,
    r => r.audits['cumulative-layout-shift'].numericValue,
    r => r.audits['total-blocking-time'].numericValue,
    r => r.audits['total-byte-weight'].numericValue / 1024,
  ]
  const values = metrics.map(read => runs.map(read).sort((a,b) => a-b))
  if (values.flat().some(v => !Number.isFinite(v))) throw Error('Incomplete Lighthouse metrics')
  const stats = values.map((series,i) => {
    const [a,b,c] = series.map(v => v.toFixed(i === 2 ? 4 : 0))
    return b+' ('+a+'–'+c+')'
  })
  rows.push('|'+device+'|'+stats.join('|')+'|')
  const representative = runs.find(r => metrics[0](r) === values[0][1])
  fs.writeFileSync(dir+'/lighthouse-'+device+'.json', JSON.stringify(representative))
  if (values[0][1] < 60 || values[1][1] > 2500 || values[2][1] > .1)
    console.log('::warning::'+device+' 超出性能预算，检查三次原始报告')
}
if (fs.existsSync(dir+'/flows.json')) {
  rows.push('', '## 浏览器路径（毫秒）', '', '稳定命中取页面内连续两帧位置相同且中心可点的时刻。可见检查与试点击耗时包含自动化等待。每轮首次与重复使用同一标签页，多轮显示中位数和范围。', '',
    '|路径|动效|访问|可见检查|稳定命中|试点击检查|','|---|---|---|---|---|---|')
  const samples = JSON.parse(fs.readFileSync(dir+'/flows.json'))
  const groups = Object.groupBy(samples, item => [item.name,item.reducedMotion,item.visit].join('|'))
  const targets = { study:450, search:350, atlas:400 }
  for (const [label,batch] of Object.entries(groups)) {
    const stats = ['visibleMs','hitMs','actionableMs'].map(field => {
      const values = batch.map(item=>item[field]).sort((a,b)=>a-b)
      if (values.length === 1) return values[0] ?? '—'
      if (values.length !== 3 || values.some(n=>!Number.isFinite(n))) throw Error('Incomplete flow: '+label)
      return values[1]+' ('+values[0]+'–'+values[2]+')'
    })
    const { name, reducedMotion, visit } = batch[0]
    if (batch.length === 3 && reducedMotion === 'no-preference' && visit === 'repeat') {
      const median = batch.map(sample => sample.hitMs).sort((a,b) => a-b)[1]
      if (median > targets[name]) console.log('::warning::' + name + ' 回访稳定命中 ' + median + 'ms，目标 ' + targets[name] + 'ms')
    }
    rows.push('|'+[label,...stats].join('|')+'|')
  }
}
fs.writeFileSync(dir+'/summary.md', rows.join('\n')+'\n')
