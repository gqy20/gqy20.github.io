import { useEffect, useLayoutEffect } from 'react'
import { pageReady } from './components/study/turnPage.js'
import { projectFromSearch } from './components/study/links.js'
import { featured } from './components/study/featured.js'
import index from './data/blog/index.json'
import { lazy, Suspense } from 'react'
import { BrowserRouter, HashRouter, Routes, Route, useLocation } from 'react-router-dom'
import './styles/fonts.css'
import Home from './components/study/Home'
import { RecoveryBoundary, RoutePending, MissingPage } from './components/Recovery'
import ScrollToTopButton from './components/ScrollToTopButton.jsx'
import ThemeToggle from './components/ThemeToggle.jsx'
import SiteSearch from './components/ui/SiteSearch.jsx'
import './App.css'

// 路由级懒加载，首屏只加载图纸首页
// (BlogPost 的 markdown + katex + prism 栈只在进博客时才加载)
const Projects = lazy(() => import('./components/Projects'))
const Blog = lazy(() => import('./components/Blog'))
const BlogPost = lazy(() => import('./components/BlogPost.jsx'))
const Journey = lazy(() => import('./components/Journey.jsx'))
const GitCourse = lazy(() => import('./components/GitCourse.jsx'))
const ComponentTest = lazy(() => import('./components/ComponentTest.jsx'))

export default function App({ Article }) {
  const Router = Article ? BrowserRouter : HashRouter
  return (
    <Router><Site Article={Article || BlogPost} /></Router>
  )
}

const pageTitles = {
  study: '书房', projects: '开源项目', about: '关于我', archive: '工程档案', journey: '成长历程',
  blog: '技术笔记', courses: '看得见的 Git', components: '组件预览',
}
const homepageTitle = document.title

function PageTitle() {
  const { pathname, search } = useLocation()
  useEffect(() => {
    const [, page, slug] = pathname.split('/')
    const preview = projectFromSearch(search)
    let title = pageTitles[page] || '页面未找到'
    if (page === 'blog' && slug) title = index.posts.find(p => p.slug === slug)?.title || '笔记未找到'
    if (preview) {
      title = featured.find(p => p.id === preview.project).name
      if (preview.step != null) title += ' · 第 ' + (preview.step + 1) + ' 步'
      if (preview.lab) title += ' · 实验室'
      else if (preview.trial != null) title += ' · 样例模拟'
    }
    document.title = !page && !preview ? homepageTitle : title + ' · 葛庆宇'
  }, [pathname, search])
  return null
}

function Site({ Article }) {
  const { pathname, key } = useLocation()
  useLayoutEffect(pageReady, [key])
  return (
    <div className="app">
      <PageTitle />
      <div className="app-content">
        <main className="main-content">
          <div className="page-content" data-section={pathname.split('/')[1] || 'plan'}>
            <RecoveryBoundary path={pathname}>
              <Suspense fallback={<RoutePending />}>
                <Routes>
                  <Route path="/" element={<Home />} />
                  <Route path="/study" element={<Home page="study" />} />
                  <Route path="/about" element={<Home page="about" />} />
                  <Route path="/archive" element={<Home key="archive" page="archive" />} />
                  <Route path="/projects" element={<Projects />} />
                  <Route path="/blog" element={<Blog />} />
                  <Route path="/blog/:slug" element={<Article />} />
                  <Route path="/journey" element={<Journey />} />
                  <Route path="/courses" element={<GitCourse />} />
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
      <ThemeToggle />
      <SiteSearch />
    </div>
  )
}
