import { createContext, useContext, useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { PixelCat } from './study/studio/BitCat.jsx'
import './BitCatTask.css'

const Cat = createContext({phase:"idle",setPhase:() => {}})

export function CatTaskProvider({children}) {
  const [phase, setPhase] = useState('idle')
  const {pathname} = useLocation()
  useEffect(() => {
    if (phase !== 'busy') return
    const timer = setTimeout(() => setPhase('done'), 8000)
    return () => clearTimeout(timer)
  }, [phase])
  return <Cat.Provider value={{phase, setPhase}}>
    {children}
    {phase === 'done' && pathname.toLowerCase() !== '/projects/bitcat' &&
      <Link className="cat-return" to="/projects/bitcat" aria-label="BitCat 的模拟任务已完成，查看结果" data-tip="任务完成">
        <svg viewBox="0 0 72 54" aria-hidden><PixelCat speaking /></svg>
      </Link>}
  </Cat.Provider>
}

export function CatTask() {
  const {phase, setPhase} = useContext(Cat)
  return <section className="project-demo cat-task" aria-label="BitCat 本地模拟">
    <small>本地模拟 · 只在当前标签页运行</small>
    <div role="status">
      <svg viewBox="0 0 72 54" aria-hidden><PixelCat speaking={phase === 'done'} /></svg>
      <span>{phase === 'busy' ? '我来守着，你可以先去看别的项目。' :
        phase === 'done' ? '构建完成，3 个示例检查已通过。' : '有个 8 秒的模拟构建，交给我吗？'}</span>
    </div>
    <button onClick={() => setPhase(phase === 'idle' ? 'busy' : 'idle')}>
      {phase === 'idle' ? '开始任务' : phase === 'busy' ? '取消任务' : '收下结果'}
    </button>
  </section>
}
