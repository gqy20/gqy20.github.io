import { useState } from 'react'
import { LuNotebookPen } from 'react-icons/lu'
import { integration } from '../../data/gameEvidence.js'

const views = {
  楚门: ['调查现场和询问居民后，两条记录都指向同一场停电。', '亲历 · 在公寓现场调查', '转述 · 听到居民的说法'],
  Emma: ['切换到收件人后，可以读到楚门分享的线索。', '转述 · 楚门分享的现场见闻'],
  观察者: ['可以查看小镇里的居民，个人笔记栏为空。'],
  导演: ['可以干预世界，角色的调查笔记没有跟过来。'],
}

// Counts are snapshots taken at distinct checkpoints in the INT-019 run.
export default function Notebook() {
  const [role, select] = useState('楚门')
  const [intro, ...notes] = views[role]
  return (
    <section className="folio-chapter" id="notebook" tabIndex={-1}>
      <div className="folio-kicker">Truman World　/　身份切换</div>
      <h2>公寓调查后，谁能看到哪条笔记？</h2>
      <p>另一次独立验收中，楚门调查公寓后向邻居核实，再把现场见闻分享给 Emma。切换身份，查看各自的笔记。</p>
      <div className="notebook-layout">
        <div>
          <div className="folio-switch" role="group" aria-label="玩家身份">
            {Object.keys(views).map((name) => (
              <button key={name} aria-pressed={name === role} onClick={() => select(name)}>
                {name}
              </button>
            ))}
          </div>
          <p>{intro}</p>
          <div className="folio-links">
            <a href={integration + '#可玩小镇-int-019'}>核对验收记录</a>
          </div>
        </div>
        <div aria-live="polite" className="folio-notebook">
          <h3>
            <LuNotebookPen aria-hidden />
            {role}的笔记 <span>{notes.length} 条</span>
          </h3>
          {notes.length ? notes.map((note) => <p key={note}>{note}</p>) : <p>没有个人记录</p>}
        </div>
      </div>
      <p className="folio-source">记录来自玩家界面，未测量模型实际收到的上下文。</p>
    </section>
  )
}
