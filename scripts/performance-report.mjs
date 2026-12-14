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
  rows.push('', '## 浏览器路径（单次诊断，毫秒）', '', '从触发点击到内容出现、目标通过可点击检查。含自动化等待开销，不是 INP。首次与重复使用同一标签页。', '',
    '|路径|动效|访问|内容出现|可操作|','|---|---|---|---|---|')
  for (const item of JSON.parse(fs.readFileSync(dir+'/flows.json')))
    rows.push('|'+[item.name,item.reducedMotion,item.visit,item.visibleMs,item.actionableMs].join('|')+'|')
}
fs.writeFileSync(dir+'/summary.md', rows.join('\n')+'\n')
