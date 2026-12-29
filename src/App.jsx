import { msg } from './i18n/common.js'
import { isEnglish, localPath, routePath } from './i18n/routes.js'
import { TerminalProvider, TerminalLayer } from "./components/QuickTerminal.jsx"
import './components/TopicPage.css'
import { portfolioPages, oldPortfolioPaths, oldDestination } from './data/portfolio.js'
import { topics } from './data/topics.js'
import { projectSearchTitle } from "./data/projectSearch.js"
import { CatTaskProvider } from "./components/BitCatTask.jsx"
import Soundscape from "./components/Soundscape.jsx"
import { lazy, Suspense, useEffect, useLayoutEffect } from 'react'
import { pageReady } from './components/study/turnPage.js'
import { projectFromSearch } from './components/study/links.js'
import { featured } from './components/study/featured.js'
import index from './data/blog/index.js'
import { BrowserRouter, HashRouter, Routes, Route, useLocation } from 'react-router-dom'
import './styles/fonts.css'
import Home from './components/study/Home'
import { RecoveryBoundary, Pending, MissingPage } from './components/Recovery'
import ScrollToTopButton from './components/ScrollToTopButton.jsx'
import { ThemePlacement } from './components/ThemeToggle.jsx'
import SiteSearch from './components/ui/SiteSearch.jsx'
import ToolHints from './components/ToolHint.jsx'
import "./App.css"

const Portfolio = lazy(() => import('./components/portfolio/Portfolio.jsx'))
const Projects = lazy(() => import('./components/Projects'))
const ProjectDetail = lazy(() => import('./components/ProjectDetail.jsx'))
const Blog = lazy(() => import('./components/Blog'))
const TopicPage = lazy(() => import('./components/TopicPage.jsx'))
const BlogPost = lazy(() => import('./components/BlogPost'))
const Journey = lazy(() => import('./components/Journey'))
const GitCourse = lazy(() => import('./components/GitCourse'))

const ComponentTest = lazy(() => import('./components/ComponentTest.jsx'))

export default function App({ standalone }) {
  const Router = standalone ? BrowserRouter : HashRouter
  return (
    <Router basename={standalone && isEnglish ? '/en' : undefined}><TerminalProvider><Soundscape><CatTaskProvider><Site /><TerminalLayer /></CatTaskProvider></Soundscape></TerminalProvider></Router>
  )
}

const pageTitles = {
  study: msg('study'), projects: msg('openSourceProjects'), about: msg('aboutMe'), archive: msg('engineeringArchive'), journey: msg('journey'),
  blog: msg('blog'), courses: msg('gitVisualized'), components: msg('componentPreview'),
}
const homepageTitle = document.title
const entryPath = routePath(window.location.pathname)

function PortfolioRedirect({path}) {
  const {search} = useLocation()
  useLayoutEffect(() => window.location.replace(localPath(oldDestination(path, search))), [path, search])
  return <Pending label={msg('openingPortfolio')} />
}

function PageTitle() {
  const { pathname, search } = useLocation()
  useEffect(() => {
    if (entryPath !== '/' && !import.meta.env.DEV) return
    const [, page, slug] = pathname.split('/')
    const preview = projectFromSearch(search)
    let title = page === "courses" && slug !== "git" ? msg('pageNotFound') : pageTitles[page] || msg('pageNotFound')
    if (page === 'blog' && slug) title = index.posts.find(p => p.slug === slug)?.title || msg('articleNotFound')
    if (page === 'portfolio') title = portfolioPages.find(p => p.path === pathname.replace(/\/$/, '') + '/')?.title || msg('pageNotFound')
    if (page === 'topics') title = topics.find(t => t.slug === slug)?.title || msg('topicNotFound')
    if (page === "projects" && slug) title = projectSearchTitle(featured.find(p => p.id === slug.toLowerCase())?.name || slug) + '｜gqy20'
    if (preview) {
      title = featured.find(p => p.id === preview.project).name
      if (preview.lab) title += msg('labSuffix')
    }
    document.title = !page && !preview ? homepageTitle : title + msg('authorSuffix')
  }, [pathname, search])
  return null
}

function Site() {
  const { pathname, key, search, hash } = useLocation()
  // Direct entries have their own document metadata. Keep in-page controls
  // local, and resolve any new document before rendering the next screen.
  const leaving = entryPath !== '/' && pathname.replace(/\/$/, '') !== entryPath.replace(/\/$/, '')
  useLayoutEffect(() => {
    if (!leaving) return
    const path = pathname.replace(/\/$/, '')
    const interactive = (!path && search) || ['/study', '/archive'].includes(path)
    const target = interactive ? '/#' + (path || '/')
      : (path.startsWith('/projects/') ? path.toLowerCase() : path) + '/'
    window.location.replace(localPath(target + search + hash))
  }, [leaving, pathname, search, hash])
  useLayoutEffect(pageReady, [key])
  if (leaving) return null
  return (
    <div className="app">
      <ThemePlacement>
        <PageTitle />
        <div className="app-content">
          <main className="main-content">
            <div className="page-content" data-section={pathname.split('/')[1] || 'plan'}>
              <RecoveryBoundary path={pathname}>
                <Suspense fallback={<Pending label={msg('openingPage')} />}>
                  <Routes>
                    <Route path="/" element={<Home />} />
                    <Route path="/study" element={<Home page="study" />} />
                    <Route path="/about" element={<Home page="about" />} />
                    <Route path="/archive" element={<Home key="archive" page="archive" />} />
                    <Route path="/projects" element={<Projects />} />
                    {Object.keys(oldPortfolioPaths).map(path => <Route key={path} path={path} element={<PortfolioRedirect path={path} />} />)}
                    {portfolioPages.map(entry => <Route key={entry.path} path={entry.path} element={<Portfolio entry={entry} />} />)}
                  <Route path="/projects/:name" element={<ProjectDetail />} />
                    <Route path="/blog" element={<Blog />} />
                    <Route path="/blog/:slug" element={<BlogPost />} />
                  <Route path="/topics/:slug" element={<TopicPage />} />
                    <Route path="/journey" element={<Journey />} />
                    <Route path="/courses/git" element={<GitCourse />} />
                    <Route path="/components" element={<ComponentTest />} />
                    <Route path="*" element={<MissingPage />} />
                  </Routes>
                </Suspense>
              </RecoveryBoundary>
            </div>
          </main>
        </div>
        <ScrollToTopButton />
      </ThemePlacement>
      <SiteSearch />
      <ToolHints />
    </div>
  )
}
