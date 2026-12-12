import { Link, useLocation, useNavigate } from 'react-router-dom'
import { FaArrowLeft } from 'react-icons/fa'
import { turnPage } from './turnPage.js'

const names = {
  blog: '笔记列表', articles: '书架', history: '软木板', course: '笔记本', coffee: '阅读推荐', projects: '项目面板', about: '手记',
}

export default function ReturnLink({ to = '/', label = '返回首页', className }) {
  const { state } = useLocation()
  const navigate = useNavigate()
  const panel = names[state?.sourcePanel]
  function goBack(e) {
    if (!panel || e.ctrlKey || e.altKey || e.shiftKey || e.metaKey) return
    e.preventDefault()
    turnPage('back', () => navigate(-1))
  }
  return <Link className={className} to={to} onClick={goBack}>
    <FaArrowLeft aria-hidden /> {panel ? '返回' + panel : label}
  </Link>
}
