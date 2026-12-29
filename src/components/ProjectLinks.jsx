import { msg } from '../i18n/projects.js'
import { isHomeDocument, localPath } from '../i18n/routes.js'
import { useLocation, useNavigate } from 'react-router-dom'
import { projectPath } from '../utils/findContent.js'
import { turnPage } from './study/turnPage.js'
import { LuGithub, LuGlobe } from 'react-icons/lu'
export function LanguageMark({ language }) {
  if (!language || language === 'Unknown') return null
  return (
    <span className="language-mark" data-language={language.toLowerCase()}>
      {language}
    </span>
  )
}

export function SourceLinks({ project }) {
  return (
    <div className="catalog-source">
      <a
        href={project.url}
        target="_blank"
        rel="noreferrer"
        aria-label={project.name + ' GitHub'}
        data-tip={msg('sourceOnGithub')}
      >
        <LuGithub aria-hidden />
      </a>
      {project.homepage && project.homepage !== project.url && (
        <a
          href={project.homepage}
          target="_blank"
          rel="noreferrer"
          aria-label={project.name + msg('externalLink')}
          data-tip={project.homepage.includes('pypi.org') ? 'PyPI' : msg('projectHomepage')}
        >
          <LuGlobe aria-hidden />
        </a>
      )}
    </div>
  )
}

export function ProjectLink({ name, className, children, description }) {
  const { pathname, search } = useLocation()
  const navigate = useNavigate()
  const path = projectPath(name)
  return (
    <a
      href={localPath(path.toLowerCase() + '/')}
      className={className}
      aria-description={description}
      data-project-link={name + ':' + (className || 'title')}
      onClick={(event) => {
        if (
          !isHomeDocument() ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey ||
          event.button !== 0
        )
          return
        event.preventDefault()
        event.currentTarget.setAttribute('data-project-origin', '')
        turnPage('out', () =>
          navigate(path, { state: { sourcePanel: pathname.startsWith('/journey') ? 'journey' : 'catalog', sourcePath: pathname + search } }),
        )
      }}
    >
      {children || name}
    </a>
  )
}
