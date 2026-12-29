import { msg } from '../i18n/projects.js'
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
      <Link className="cat-return" to="/projects/bitcat" aria-label={msg('taskCompleteNotice')} data-tip={msg('taskComplete')}>
        <svg viewBox="0 0 72 54" aria-hidden><PixelCat speaking /></svg>
      </Link>}
  </Cat.Provider>
}

export function CatTask() {
  const {phase, setPhase} = useContext(Cat)
  return <section className="project-demo cat-task" aria-label={msg('bitcatSimulation')}>
    <small>{msg('simulationScope')}</small>
    <div role="status">
      <svg viewBox="0 0 72 54" aria-hidden><PixelCat speaking={phase === 'done'} /></svg>
      <span>{phase === 'busy' ? msg('taskRunning') :
        phase === 'done' ? msg('taskResult') : msg('taskOffer')}</span>
    </div>
    <button onClick={() => setPhase(phase === 'idle' ? 'busy' : 'idle')}>
      {phase === 'idle' ? msg('startTask') : phase === 'busy' ? msg('cancelTask') : msg('collectResults')}
    </button>
  </section>
}
