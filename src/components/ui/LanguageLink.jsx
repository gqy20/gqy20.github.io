import { alternatePath, otherLocale, isEnglish } from '../../i18n/routes.js'
import './LanguageLink.css'

// Changing documents also switches the static metadata and is safe with JS disabled.
export default function LanguageLink({ href = alternatePath(window.location), onSwitch }) {
  if (!href) return null
  const label = isEnglish ? '切换到中文' : 'Switch to English'
  return (
    <a className="language-link" href={href} lang={otherLocale} hrefLang={otherLocale}
      aria-label={label} onClick={event => {
        if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey || event.button !== 0) return
        onSwitch?.(event.currentTarget.href)
      }}>
      {isEnglish ? '中文' : 'EN'}
    </a>
  )
}
