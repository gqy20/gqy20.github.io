import { afterEach, it, expect, vi } from 'vitest'
import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import Projects from '../../src/components/Projects'
import BlogPost from '../../src/components/BlogPost'
import CourseCover from '../../src/components/CourseCover'
import blog from '../../src/data/blog/index.json'

vi.mock('../../src/components/DeferredVisuals', () => ({
  BlogVisual: () => null,
}))

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

it('课程封面下载期间保留集数，图片就绪后在原位显示', () => {
  const { container } = render(<CourseCover episode={{ number: '01', topic: 'init', cover: '/cover.webp' }} />)
  const image = container.querySelector('img')
  expect(screen.getByText('init')).toBeDefined()
  fireEvent.load(image)
  expect(screen.queryByText('init')).toBeNull()
  expect(container.querySelector('img')).toBe(image)
})

it('目录等待时可以搜索，失败后仍保留工具栏和输入值', async () => {
  vi.stubGlobal('scrollTo', vi.fn())
  let fail
  vi.stubGlobal('fetch', () => new Promise((_, reject) => { fail = reject }))
  render(<MemoryRouter initialEntries={['/projects?view=all']}><Projects /></MemoryRouter>)
  fireEvent.click(screen.getByRole("button", {name:"搜索项目"}))
  const search = screen.getByRole('searchbox')
  const heading = screen.getByText('开源项目')
  fireEvent.change(search, { target: { value: 'agent' } })
  expect(screen.queryByText('没有匹配的项目')).toBeNull()
  fail(new Error('network'))
  await screen.findByText('重试目录')
  expect(screen.getByText('开源项目')).toBe(heading)
  expect(screen.getByRole('searchbox')).toBe(search)
  expect(search.value).toBe('agent')
})

it('首次进入文章时栏目和标题即刻可见，正文失败保留原位重试', async () => {
  vi.stubGlobal('scrollTo', vi.fn())
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('network')))
  const post = blog.posts[0]
  render(<MemoryRouter initialEntries={['/blog/' + post.slug]}>
    <Routes><Route path="/blog/:slug" element={<BlogPost />} /></Routes>
  </MemoryRouter>)
  const title = screen.getByRole('heading', { name: post.title })
  const back = screen.getByRole('link', { name: '博客' })
  expect(back.getAttribute('href')).toBe('/blog/')
  expect(back.getAttribute('aria-current')).toBe('page')
  expect(screen.getByText('专注阅读').disabled).toBe(true)
  await screen.findByText('重试正文')
  expect(screen.getByRole('heading', { name: post.title })).toBe(title)
  expect(back.isConnected).toBe(true)
})

it('博客导航与筛选保留公开链接，列表不挂载封面和标签', async () => {
  vi.stubGlobal('scrollTo', vi.fn())
  const { default: Blog } = await import('../../src/components/Blog')
  const { container } = render(<MemoryRouter initialEntries={['/blog']}>
    <Routes><Route path="/blog" element={<Blog />} /></Routes>
  </MemoryRouter>)
  expect(screen.getByRole('link', { name:'博客' }).getAttribute('href')).toBe('/blog/')
  expect(screen.getByRole('heading', { name:'博客' })).toBeDefined()
  expect(container.querySelector('.blog-cover, .blog-tags')).toBeNull()
  const list = () => [...container.querySelectorAll('.blog-item-link')].map(a => a.getAttribute('href'))
  const published = blog.posts.filter(p => p.published !== false)
  const path = p => '/blog/' + p.slug + '/'
  expect(list()).toEqual(published.map(path))
  fireEvent.click(screen.getByRole('button',{name:'调研'}))
  expect(list()).toEqual(published.filter(p => p.type === 'survey').map(path))
})
