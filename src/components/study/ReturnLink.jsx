import { LuSearch, LuBookOpen, LuCoffee, LuNotebookPen, LuLibrary } from 'react-icons/lu'
import RoomMark from '../ui/RoomMark.jsx'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import BackControl from '../ui/BackControl.jsx'
import { turnPage } from './turnPage.js'

const names = {
  terminal: '终端',
  profile: '项目介绍',
  archive: "工程档案",
  search: '搜索',
  catalog: '项目目录',
  blog: '博客列表',
  articles: '书架',
  history: '软木板',
  course: '笔记本',
  coffee: '阅读推荐',
  projects: '项目面板',
  about: '手记',
}

export default function ReturnLink({ to = '/', label = '返回首页', className }) {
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
