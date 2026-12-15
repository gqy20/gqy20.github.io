import { useNavigate } from 'react-router-dom'
import { projectSearch } from '../components/study/links.js'

export function useLaunchLab(project) {
  const navigate = useNavigate()
  return (options = {}) => {
    const desk = {
      panel: 'projects',
      project,
      lab: true,
      depth: 0,
      scene: { project, ...options },
      issueNumber: options.issue,
      inspect: options.paper,
    }
    const path = '/study' + projectSearch(desk)
    if (window.location.pathname !== '/') window.location.assign('/#' + path)
    else navigate(path, { state: { desk, fromCatalog: true } })
  }
}
