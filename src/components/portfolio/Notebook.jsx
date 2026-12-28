import { useState } from 'react'
import { integration } from '../../data/gameEvidence.js'

const views = {
  楚门: [2, '现场调查和邻居的转述都指向同一次停电。'],
  Emma: [1, '收到楚门分享的现场见闻。'],
  观察者: [0, '可以查看小镇里的居民，个人笔记栏为空。'],
  导演: [0, '可以干预世界，看不到角色的调查笔记。'],
}

// Counts are snapshots taken at distinct checkpoints in the INT-019 run.
export default function Notebook() {
  const [role, select] = useState('楚门')
  const [count, intro] = views[role]
  return (
    <section className="folio-chapter notebook-layout" id="notebook" tabIndex={-1}>
      <div>
        <h2>切换身份，线索还在吗？</h2>
        <p>公寓调查中，楚门向邻居核实停电，再把见闻分享给 Emma。切换身份，查看各自的笔记。</p>
        <a className="work-link" href={integration + '#可玩小镇-int-019'}>
          核对公寓调查记录
        </a>
      </div>
      <div>
        <div className="folio-switch" role="group" aria-label="玩家身份">
          {Object.keys(views).map((name) => (
            <button key={name} aria-pressed={name === role} onClick={() => select(name)}>
              {name}
            </button>
          ))}
        </div>
        <div aria-live="polite" className="folio-notebook">
          <b>{count} 条笔记</b>　{intro}
        </div>
      </div>
    </section>
  )
}
