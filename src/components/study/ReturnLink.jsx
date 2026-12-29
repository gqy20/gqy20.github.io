import { msg } from '../../i18n/study.js'
import { LuSearch, LuBookOpen, LuCoffee, LuNotebookPen, LuLibrary } from 'react-icons/lu'
import RoomMark from '../ui/RoomMark.jsx'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import BackControl from '../ui/BackControl.jsx'
import { turnPage } from './turnPage.js'

const names = {
  terminal: msg('terminal'),
  profile: msg('projectOverview'),
  archive: msg('engineeringArchive'),
  search: msg('searchOrigin'),
  catalog: msg('projectDirectory'),
  blog: msg('blogIndex'),
  articles: msg('bookshelf'),
  history: msg('corkboard'),
  course: msg('courseNotebook'),
  coffee: msg('recommendedReading'),
  projects: msg('projectPanel'),
  about: msg('notebook'),
}

export default function ReturnLink({ to = '/', label = msg('backHome'), className }) {
  const { state } = useLocation()
  const navigate = useNavigate()
  const panel = names[state?.sourcePanel]
  const icon = panel
    ? { search: LuSearch, blog: LuBookOpen, articles: LuLibrary, coffee: LuCoffee, course: LuNotebookPen }[state.sourcePanel] ||
      RoomMark
    : to === '/blog'
      ? LuBookOpen
      : undefined
  function goBack(e) {
    if (!panel || e.ctrlKey || e.altKey || e.shiftKey || e.metaKey) return
    e.preventDefault()
    turnPage('back', () => navigate(-1))
  }
  return (
    <BackControl
      icon={icon}
      as={Link}
      className={className}
      to={state?.sourcePath || to}
      onClick={goBack}
      label={panel || label}
    />
  )
}
