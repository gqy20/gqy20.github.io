import { msg } from '../i18n/common.js'
import { SoundButton } from "./Soundscape.jsx"
import { createContext, useContext, useState } from 'react'
import { createPortal } from 'react-dom'
import { LuMoon, LuSun } from 'react-icons/lu'
import { useTheme } from '../hooks/useTheme'
import './ThemeToggle.css'

const ThemeTarget = createContext(null)

// Keep one theme control across route changes, including pages without a masthead.
export function ThemePlacement({ children }) {
  const [target, setTarget] = useState(null)
  const theme = useTheme()
  const settings = <><SoundButton /><ThemeToggle {...theme} /></>
  return (
    <ThemeTarget.Provider value={setTarget}>
      {children}
      {target ? createPortal(settings, target) : settings}
    </ThemeTarget.Provider>
  )
}

export function ThemeSlot() {
  const setTarget = useContext(ThemeTarget)
  return <div className="masthead-appearance" ref={setTarget} />
}

function ThemeToggle({ theme, toggleTheme, isDark }) {
  const label = isDark ? msg('switchToLightMode') : msg('switchToDarkMode')
  return (
    <button type="button" className="theme-toggle" data-tip={label} onClick={toggleTheme} aria-label={label}>
      <span key={theme} className="theme-toggle__icon" aria-hidden="true">
        {isDark ? <LuSun /> : <LuMoon />}
      </span>
    </button>
  )
}
