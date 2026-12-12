import ReturnLink from './study/ReturnLink.jsx'
import { SearchButton } from './ui/SiteSearch.jsx'
import './PageHeader.css'

// Keep the return destination first on every catalog page.
const PageHeader = ({ num, title, homeLabel = '返回首页', children }) => (
  <header className="page-header">
    <div className="page-header__inner">
      <div className="page-header__head">
        <ReturnLink label={homeLabel} className="page-header__home" />
        {num && <span className="page-header__num">{num}</span>}
        {title && <span className="page-header__title">{title}</span>}
        <span className="page-header__rule" />
        <SearchButton />
      </div>
      {children && <div className="page-header__body">{children}</div>}
    </div>
  </header>
)

export default PageHeader
