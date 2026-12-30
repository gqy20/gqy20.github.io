import { TerminalProvider, TerminalLayer } from "../../src/components/QuickTerminal.jsx"
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, useNavigate, useLocation } from 'react-router-dom'
import Room from '../../src/components/study/Room.jsx'
import Home from '../../src/components/study/Home.jsx'
import { sceneAt, useScene } from '../../src/components/study/ambience.js'
import blog from '../../src/data/blog/index.json'

const click = name => fireEvent.click(screen.getByRole('button', { name }))
const dismissSheet = () => fireEvent.click(screen.getByRole('dialog'))

// Resolve the lazy module before timing interactions in jsdom. Browser flows cover cold loading.
beforeAll(async () => { await import('../../src/components/lab/Laboratory.jsx') }, 60000)

beforeEach(() => {
  window.sessionStorage.clear()
  window.localStorage.clear()
  vi.stubGlobal("Image", class { decode() { return Promise.resolve() } })
  vi.stubGlobal("fetch", vi.fn(async () => Response.json({ allProjects: [] })))
  vi.spyOn(window, 'matchMedia').mockImplementation(() => ({
    matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn(),
  }))
  vi.spyOn(window.HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    clearRect: vi.fn(), fillRect: vi.fn(),
    beginPath: vi.fn(), arc: vi.fn(), stroke: vi.fn(),
  })
  const proto = window.HTMLDialogElement.prototype
  if (!proto.showModal) proto.showModal = function () { this.open = true }
  if (!proto.close) proto.close = function () { this.open = false }
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  delete window.isSecureContext
})

function RoomHarness({ open }) {
  return <Room open={open} ambience={useScene()} paused />
}

async function openComputerProjects() {
  fireEvent.click(await screen.findByRole('button', { name: '电脑 · 项目' }))
  fireEvent.click(await screen.findByRole('button', { name: '精选项目' }))
}

async function openShelf() {
  if (!document.querySelector('.study-layer')) fireEvent.click(screen.getByRole('link', { name: '进入书房' }))
  fireEvent.click(await screen.findByRole('button', { name: '书架 · 博客' }))
}

function mountHome() {
  let navigate
  function Site() {
    navigate = useNavigate()
    const { pathname } = useLocation()
    return <Home page={pathname === '/study' ? 'study' : 'plan'} />
  }
  render(<MemoryRouter><TerminalProvider><Site /><TerminalLayer /></TerminalProvider></MemoryRouter>)
  return () => act(() => navigate(-1))
}

describe('书房', () => {
  it('按本地时间在 6、11、17、19 点切换场景', () => {
    expect([0, 5, 6, 10, 11, 16, 17, 18, 19, 23].map(sceneAt))
      .toEqual(['night','night','day','day','noon','noon','dusk','dusk','night','night'])
  })

  it('手动时段与灯光在重进后保留，呼唤猫咪后恢复，不会加载 Godot', async () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 0, 1, 8))
    const src = () => document.querySelector('.room-art').getAttribute('src')
    const { unmount } = render(<RoomHarness open={vi.fn()} />)
    await act(async () => {})
    expect(src()).toBe('/study/day.webp')
    click(/书房时段/)
    click('雨夜')
    await act(async () => {})
    expect(src()).toBe('/study/night.webp')
    click('台灯')
    await act(async () => {})
    unmount()
    render(<RoomHarness open={vi.fn()} />)
    await act(async () => {})
    expect(src()).toBe('/study/off.webp')
    click('轻唤窗边的小猫')
    expect(screen.getByText('还没睡呀？')).toBeDefined()
    act(() => vi.advanceTimersByTime(5000))
    expect(screen.queryByText('还没睡呀？')).toBeNull()
    expect(document.querySelector('iframe')).toBeNull()
  })

  it('物品和快捷入口打开同一个面板', async () => {
    const open = vi.fn()
    render(<RoomHarness open={open} />)
    await act(async () => {})
    for (const label of ['电脑 · 项目', '书房目录', /精选项目/, '书架 · 博客', '软木板 · 历程', '手记 · 关于我', '笔记本 · 课程']) click(label)
    expect(open.mock.calls.flat()).toEqual(['projects','projects','articles','history','about','course'])
  })
})

describe('书房档案', () => {
  it('项目首页直接展示讨论，不再要求先选回放步骤',async()=>{
    const back=mountHome()
    click(/IssueLab/)
    expect(await screen.findByText('一篇论文，四种视角')).toBeDefined()
    expect(screen.queryByText('分步回放')).toBeNull()
    expect(document.querySelector('.sheet-steps')).toBeNull()
    click('进入讨论')
    await screen.findByText('一条记忆，值得花多少算力？', {}, { timeout: 12000, interval: 250 })
    await back()
    expect(screen.getByText('进入讨论')).toBeDefined()
    await back()
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('切换项目不叠加面板',async()=>{
    mountHome()
    click(/IssueLab/)
    click(/^Truman World\s*多智能体社会$/)
    expect(screen.getByText('微型小镇实验')).toBeDefined()
    click(/article-mcp\s*学术检索/)
    await screen.findByText('一句提问怎样变成一份文献清单？')
    expect(screen.getByText('探索图谱')).toBeDefined()
    dismissSheet()
    await waitFor(()=>expect(screen.queryByRole('dialog')).toBeNull())
  })

  it('局域网 HTTP 保留免引擎的讨论入口',()=>{
    Object.defineProperty(window,'isSecureContext',{configurable:true,value:false})
    mountHome()
    click(/IssueLab/)
    expect(screen.getByText('进入讨论').hasAttribute('data-tip')).toBe(false)
    expect(screen.queryByText('观看演示')).toBeNull()
    expect(screen.queryByText('互动演示')).toBeNull()
    expect(screen.getByText('进入讨论')).toBeDefined()
  })

  it('书架指向真实文章路由', async () => {
    mountHome()
    await openShelf()
    const links = [...document.querySelectorAll('dialog a')].map(link => link.getAttribute('href'))
    expect(links).toEqual(['#/blog', ...blog.posts.map(post => '#/blog/' + post.slug)])
  })

  it('Esc 与点击遮罩都能返回入口并恢复焦点', async () => {
    mountHome()
    const trigger = screen.getByRole('button', { name: /IssueLab/ })
    trigger.focus()
    fireEvent.click(trigger)
    fireEvent(screen.getByRole('dialog'), new window.Event('cancel', { cancelable: true }))
    await waitFor(()=>expect(document.activeElement).toBe(trigger))
    fireEvent.click(trigger)
    dismissSheet()
    await waitFor(() => expect(document.activeElement).toBe(trigger))
  })
})

describe('图纸与场景切换', () => {
  it('点击回廊标志点亮书房，再次点击延长反馈且不改变台灯设置', () => {
    vi.useFakeTimers()
    mountHome()
    const mark = screen.getByRole('link', { name: 'gqy20' })
    const plan = mark.closest('.blueprint')
    const original = plan.dataset.lit
    expect(mark.querySelector('.brand-light')).not.toBeNull()
    expect(mark.querySelector('.signature')).not.toBeNull()
    expect(fireEvent.click(mark)).toBe(false)
    expect(plan.dataset.surprise).toBe('orbit')
    act(() => vi.advanceTimersByTime(1000))
    fireEvent.click(mark)
    act(() => vi.advanceTimersByTime(600))
    expect(plan.dataset.surprise).toBe('orbit')
    act(() => vi.advanceTimersByTime(900))
    expect(plan.dataset.surprise).toBeUndefined()
    expect(plan.dataset.lit).toBe(original)
  })

  it('首页时段、灯光和屏保跟随书房，输入彩蛋不干扰搜索', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 0, 12, 10, 59, 45))
    mountHome()
    const plan = document.querySelector('.blueprint')
    const monitor = () => plan.querySelector('.plan-monitor').dataset.app
    expect(plan.dataset.time).toBe('day')
    expect(monitor()).toBe('desktop')
    act(() => vi.advanceTimersByTime(60000))
    expect(plan.dataset.time).toBe('noon')
    expect(monitor()).toBe('stars')
    fireEvent.pointerMove(window)
    expect(monitor()).toBe('desktop')
    for (const key of 'coffee') fireEvent.keyDown(document, { key })
    expect(plan.dataset.surprise).toBe('coffee')
    act(() => vi.advanceTimersByTime(3500))
    expect(plan.dataset.surprise).toBeUndefined()
    const input = document.createElement('input')
    document.body.appendChild(input)
    for (const key of 'coffee`') fireEvent.keyDown(input, { key })
    input.remove()
    expect(plan.dataset.surprise).toBeUndefined()
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('首页反引号唤起同一个终端，回到首页时只展示提示符', async () => {
    mountHome()
    fireEvent.keyDown(document, { key: '`' })
    const field = await screen.findByLabelText('终端命令', {}, { timeout: 25000, interval: 250 })
    expect(field.closest('.home-console')).toBeTruthy()
    expect(document.querySelector(".sh-hints")).toBeNull()
    expect(document.querySelector(".sh-scene").textContent).toContain("qsh")
    fireEvent.change(field, { target: { value: 'echo private-notes' } })
    fireEvent.submit(field.closest('form'))
    fireEvent.keyDown(field, { key: 'Escape' })
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(document.querySelector('.plan-monitor').dataset.app).toBe('terminal')
    expect(window.sessionStorage.getItem('study:monitor')).not.toContain('private-notes')
  }, 35000)

  it('精选项目在图纸上逐一预览，离开、取消触摸和失焦后复原', () => {
    mountHome()
    const preview = () => document.querySelector('.plan-ink .lit')?.dataset.scene
    const entries = document.querySelectorAll('.plan-index button')
    expect([...entries].map(button => button.textContent)).toEqual([
      'Truman World多智能体社会模拟', 'IssueLab论文协作评审', 'article-mcp文献检索与引用',
    ])
    expect(preview()).toBeUndefined()
    fireEvent.pointerEnter(entries[0])
    expect(preview()).toBe('trumanworld')
    fireEvent.pointerLeave(entries[0])
    expect(preview()).toBeUndefined()
    fireEvent.focus(entries[1])
    expect(preview()).toBe('issuelab')
    fireEvent.blur(entries[1])
    expect(preview()).toBeUndefined()
    fireEvent.pointerDown(entries[2], { pointerType: 'touch' })
    expect(preview()).toBe('article-mcp')
    fireEvent.pointerCancel(entries[2])
    expect(preview()).toBeUndefined()
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('图纸上九个物件共用一个入口，点电脑先进入书房，不打开弹窗', async () => {
    mountHome()
    const link = screen.getByRole('link', { name: '进入书房' })
    const pins = document.querySelectorAll('.plan-map .pin')
    expect(pins).toHaveLength(9)
    for (const pin of pins) expect(pin.closest('a')).toBe(link)
    expect(screen.getByRole('link', { name: 'AI 游戏研发作品集' }).getAttribute('href')).toBe('/portfolio/')
    expect(document.querySelector('.plan-intro a[href="#/study"]')).toBeNull()
    expect(screen.queryByText('全部项目')).toBeNull()
    expect(screen.getByRole('link', { name: 'GitHub' })).toBeDefined()
    fireEvent.click(screen.getByText('电脑'))
    await screen.findByRole('button', { name: '电脑 · 项目' })
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('减少动效下进入、退出书房不会残留场景遮罩', async () => {
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 1, 1, 9))
    mountHome()
    fireEvent.click(screen.getByRole('link', { name: '进入书房' }))
    await act(async () => {})
    expect(document.querySelector('.room-art').getAttribute('src')).toBe('/study/day.webp')
    expect(document.querySelector('.plan-screen').style.backgroundImage).toContain('/study/preview/day.webp')
    fireEvent.click(screen.getByRole('link', { name: '图纸首页' }))
    expect(document.querySelector('.study-layer')).toBeNull()
  })

  it('咖啡推荐可以换一篇，关闭后仍留在书房', async () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 1, 1, 11))
    mountHome()
    fireEvent.click(screen.getByRole('link', { name: '进入书房' }))
    await act(async () => {})
    click('咖啡杯 · 倒咖啡')
    expect(screen.queryByRole('dialog')).toBeNull()
    click('随便读读')
    const first = screen.getByRole('link', { name: '开始阅读' }).getAttribute('href')
    click('换一篇')
    expect(screen.getByRole('link', { name: '开始阅读' }).getAttribute('href')).not.toBe(first)
    dismissSheet()
    expect(screen.getByRole('link', { name: '图纸首页' })).toBeDefined()
    expect(screen.queryByRole('dialog')).toBeNull()
  })
})

it('场景资源失败后原地重试，成功后显示热点', async () => {
  const decode = vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue(undefined)
  vi.stubGlobal('Image', class { decode = decode })
  const open = vi.fn()
  render(<RoomHarness paused open={open} />)
  await screen.findByText('插图暂时无法加载')
  expect(document.querySelector('.room-object')).toBeNull()
  expect(screen.queryByText("文字目录")).toBeNull()
  click("重试")
  await screen.findByRole('button', { name: '电脑 · 项目' })
  expect(document.querySelector('.room-art').src).toContain('retry=1')
})

it('切换时段下载失败保留上一个成功场景', async () => {
  const decode = vi.fn().mockResolvedValueOnce(undefined).mockRejectedValue(new Error('offline'))
  vi.stubGlobal('Image', class { decode = decode })
  render(<RoomHarness paused open={vi.fn()} />)
  await screen.findByRole('button', { name: '电脑 · 项目' })
  const original = document.querySelector('.room-art').src
  const value = original.includes('dusk') ? 'day' : 'dusk'
  click(/书房时段/)
  click(value === 'day' ? '晨光' : '黄昏')
  await screen.findByText(/未能切换场景/)
  expect(document.querySelector('.room-art').src).toBe(original)
})

describe('物品提示与动态反馈', () => {
  it('线索开关改变显示状态，移开鼠标后不留下说明框', async () => {
    render(<RoomHarness open={vi.fn()} />)
    const trigger = await screen.findByRole('button', { name: '显示全部线索' })
    const scene = document.querySelector('.room-scene')
    expect(document.querySelector('.room-caption')).toBeNull()
    expect(trigger.getAttribute('aria-pressed')).toBe('false')
    fireEvent.click(trigger)
    expect(scene.classList.contains('show-clues')).toBe(true)
    expect(trigger.getAttribute('aria-pressed')).toBe('true')
    fireEvent.click(trigger)
    expect(scene.classList.contains('show-clues')).toBe(false)
  })

  it('仅响应非触屏指针，并在离开时复位', async () => {
    vi.spyOn(window, 'matchMedia').mockImplementation(() => ({
      matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn(),
    }))
    vi.stubGlobal('requestAnimationFrame', vi.fn(() => 11))
    vi.stubGlobal('cancelAnimationFrame', vi.fn())
    const { container } = render(<LiveRoom />)
    await screen.findByRole('button', { name: '电脑 · 项目' })
    const scene = container.querySelector('.room-scene')
    const light = scene.querySelector('.room-light')
    const move = type => {
      const event = new window.MouseEvent('pointermove', { clientX: 40, clientY: 60 })
      Object.defineProperty(event, 'pointerType', { value: type })
      fireEvent(scene, event)
    }
    move('touch')
    expect(light.classList.contains('active')).toBe(false)
    move('mouse')
    expect(light.classList.contains('active')).toBe(true)
    fireEvent.pointerLeave(scene)
    expect(light.classList.contains('active')).toBe(false)
  })

  it('减少动态效果时不跟随鼠标，物品仍可用键盘聚焦和点击', async () => {
    const open = vi.fn()
    const { container } = render(<LiveRoom open={open} />)
    const pc = await screen.findByRole('button', { name: '电脑 · 项目' })
    fireEvent.pointerMove(pc)
    expect(container.querySelector('.room-light.active')).toBeNull()
    pc.focus()
    expect(document.activeElement).toBe(pc)
    fireEvent.click(pc)
    expect(open).toHaveBeenCalledWith('projects')
  })
})

function LiveRoom({ open }) {
  const ambience = useScene()
  return <Room open={open} ambience={{ ...ambience, night: false, plate: 'day' }} />
}

describe('书房链接和访问记忆', () => {
  it('项目地址直接打开封面，忽略多余参数', async () => {
    window.sessionStorage.setItem('study:time', JSON.stringify('night'))
    render(<MemoryRouter initialEntries={['/study?project=issuelab&step=3']}><Home page="study" /></MemoryRouter>)
    expect(document.querySelector(".sheet-steps")).toBeNull()
    expect(screen.getByText('进入讨论')).toBeDefined()
    dismissSheet()
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  })

  it('最近的项目与书签只在本地恢复', async () => {
    window.localStorage.setItem('gqy20:last-article', blog.posts[0].slug)
    mountHome()
    fireEvent.click(screen.getByRole('link', { name: '进入书房' }))
    await openComputerProjects()
    click(/Truman World\s*多智能体社会/)
    dismissSheet()
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    await openComputerProjects()
    expect(screen.getByText('一座小城怎样记住一件事？')).toBeDefined()
    dismissSheet()
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    await openShelf()
    expect(screen.getByLabelText('上次阅读').closest('a').hash).toBe('#/blog/' + blog.posts[0].slug)
  })

  it('键盘焦点接替电脑上的鼠标高亮', async () => {
    render(<LiveRoom open={vi.fn()} />)
    const pc = await screen.findByRole('button', { name: '电脑 · 项目' })
    const books = screen.getByRole('button', { name: '书架 · 博客' })
    fireEvent.pointerMove(pc)
    expect(pc.hasAttribute('data-highlight')).toBe(true)
    books.focus()
    expect(books.hasAttribute('data-highlight')).toBe(true)
    expect(pc.hasAttribute('data-highlight')).toBe(false)
  })

  it('空闲 45 秒后进入屏保，移动鼠标即可唤醒', async () => {
    vi.useFakeTimers()
    vi.spyOn(window, 'matchMedia').mockImplementation(() => ({
      matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn(),
    }))
    const { container } = render(<LiveRoom open={vi.fn()} />)
    await act(async () => {})
    act(() => vi.advanceTimersByTime(45000))
    expect(container.querySelector('.room-idle .pose-nap')).not.toBeNull()
    fireEvent.pointerMove(document)
    expect(container.querySelector('.room-idle')).toBeNull()
  })
})

describe('书房手记和咖啡', () => {
  it('手记和首页关于使用同一面板，翻照片不改变时间，项目关闭后返回作品页', async () => {
    window.sessionStorage.setItem('study:time', JSON.stringify('dusk'))
    mountHome()
    fireEvent.click(screen.getByRole('link', { name: '关于' }))
    expect(screen.getByRole('dialog', { name: '葛庆宇' })).toBeDefined()
    click('黄昏，切换书房照片')
    expect(screen.getByRole('button', { name: '雨夜，切换书房照片' })).toBeDefined()
    click('联系')
    expect(screen.getByText('qingyu_ge@foxmail.com').getAttribute('href')).toBe('mailto:qingyu_ge@foxmail.com')
    dismissSheet()
    fireEvent.click(screen.getByRole('link', { name: '进入书房' }))
    await screen.findByRole('button', { name: '手记 · 关于我' }, { timeout: 5000 })
    expect(screen.getByRole('button', { name: '书房时段 · 黄昏' })).toBeDefined()
    expect(screen.queryByRole('button', { name: /显微镜/ })).toBeNull()
    click('手记 · 关于我')
    click('黄昏，切换书房照片')
    click('作品')
    expect(document.querySelector('.agent-workflow')).toBeTruthy()
    expect(screen.getByRole('link', { name: '全部项目' }).getAttribute('href')).toContain('/projects?view=all')
    click(/IssueLab\s*科研协作/)
    expect(screen.getByText('进入讨论')).toBeDefined()
    dismissSheet()
    expect(screen.getByRole('button', { name: '作品' }).getAttribute('aria-pressed')).toBe('true')
    expect(screen.getByRole('button', { name: '雨夜，切换书房照片' })).toBeDefined()
    dismissSheet()
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(screen.getByRole('link', { name: '图纸首页' })).toBeDefined()
  })

  it('直接打开联系页，关闭后回到图纸', () => {
    render(<MemoryRouter initialEntries={['/about?section=contact']}><Home /></MemoryRouter>)
    expect(screen.getByText('qingyu_ge@foxmail.com')).toBeDefined()
    dismissSheet()
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(screen.getByRole('link', { name: '进入书房' })).toBeDefined()
  })

  it('倒咖啡连续点击不重置计时，完成后自选阅读，Esc 收起邀请', async () => {
    vi.useFakeTimers()
    vi.spyOn(window, 'matchMedia').mockImplementation(() => ({
      matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn(),
    }))
    const open = vi.fn()
    const { container } = render(<LiveRoom open={open} />)
    await act(async () => {})
    click('咖啡杯 · 倒咖啡')
    expect(container.querySelector('.coffee-pour')).toBeTruthy()
    act(() => vi.advanceTimersByTime(1000))
    click('咖啡杯 · 倒咖啡')
    expect(screen.queryByText('随便读读')).toBeNull()
    act(() => vi.advanceTimersByTime(1050))
    expect(container.querySelector('.coffee-pour')).toBeNull()
    expect(screen.getByText('随便读读')).toBeDefined()
    expect(open).not.toHaveBeenCalled()
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByText('随便读读')).toBeNull()
    expect(document.activeElement).toBe(screen.getByRole('button', { name: '咖啡杯 · 倒咖啡' }))
  })
})

describe('书房时段菜单', () => {
  it('收起后焦点回到时段按钮，Escape 每次只关一层', async () => {
    const exit = vi.fn()
    await act(async () => { render(<Room open={vi.fn()} exit={exit} ambience={{ scene:'day', mode:'auto', plate:'day' }} /> ) })
    const clues = screen.getByRole('button', { name: '显示全部线索' })
    fireEvent.click(clues)
    const toggle = screen.getByRole('button', { name: /书房时段/ })
    fireEvent.click(toggle)
    expect(toggle.getAttribute('aria-expanded')).toBe('true')
    screen.getByRole('button', { name: '雨夜' }).focus()
    fireEvent.keyDown(document.activeElement, { key: 'Escape' })
    expect(toggle.getAttribute('aria-expanded')).toBe('false')
    expect(document.activeElement).toBe(toggle)
    expect(clues.getAttribute('aria-pressed')).toBe('true')
    fireEvent.keyDown(toggle, { key: 'Escape' })
    expect(clues.getAttribute('aria-pressed')).toBe('false')
    expect(exit).not.toHaveBeenCalled()
    fireEvent.keyDown(toggle, { key: 'Escape' })
    expect(exit).toHaveBeenCalledTimes(1)
  })

  it('点击菜单外关闭，不更改当前时段', async () => {
    render(<LiveRoom open={vi.fn()} />)
    const toggle = screen.getByRole('button', { name: /书房时段/ })
    const before = toggle.textContent
    fireEvent.click(toggle)
    fireEvent.pointerDown(document.body)
    expect(toggle.getAttribute('aria-expanded')).toBe('false')
    expect(toggle.textContent).toBe(before)
    await screen.findByRole('button', { name: '电脑 · 项目' })
  })
})

describe('书房纸页', () => {
  it('不重复显示项目名或关闭按钮', () => {
    mountHome()
    click(/IssueLab/)
    const sheet = screen.getByRole('dialog')
    expect(sheet.textContent.match(/IssueLab/g)).toHaveLength(1)
    expect(screen.queryByRole('button', { name: '关闭' })).toBeNull()
  })

  it('只有拉过顶部边缘的阈值才收起，短拉或取消手势均保留面板', async () => {
    mountHome()
    await openShelf()
    const grip = document.querySelector('.sheet-grip')
    grip.setPointerCapture = vi.fn()
    function pointer(type, y) {
      const event = new window.MouseEvent(type, { bubbles: true, clientY: y })
      Object.defineProperties(event, { pointerId: { value: 1 }, isPrimary: { value: true } })
      fireEvent(grip, event)
    }
    pointer('pointerdown', 60)
    pointer('pointerup', 91)
    pointer('pointerdown', 60)
    pointer('pointercancel', 180)
    expect(screen.getByRole('dialog')).toBeDefined()
    pointer('pointerdown', 60)
    pointer('pointerup', 148)
    expect(screen.queryByRole('dialog')).toBeNull()
  })
})


describe('书房绿植', () => {
  it('目录浇水时保留已有构图，只在窗台不在画面内时横移', async () => {
    render(<RoomHarness open={vi.fn()} />)
    await act(async () => {})
    const pan = document.querySelector('.room-pan')
    const plant = pan.querySelector('.obj-plant')
    Object.defineProperties(pan, {
      clientWidth: { value: 390 },
      scrollWidth: { value: 1100 },
      scrollTo: { value: vi.fn() },
    })
    Object.defineProperties(plant, {
      offsetLeft: { value: 120 },
      offsetWidth: { value: 120 },
    })
    pan.scrollLeft = 40
    click('书房目录')
    click('给花浇水')
    expect(plant.querySelector('.plant-splash')).not.toBeNull()
    expect(pan.scrollTo).not.toHaveBeenCalled()
    pan.scrollLeft = 500
    click('书房目录')
    click('给花浇水')
    expect(pan.scrollTo).toHaveBeenCalledWith({ left: 0, behavior: 'instant' })
  })

  it('四处盆栽都能独立浇水，重复点击重播反馈，重新进房保留花朵', async () => {
    vi.useFakeTimers()
    const { unmount } = render(<RoomHarness open={vi.fn()} />)
    await act(async () => {})
    const pots = document.querySelectorAll('.garden-pot')
    expect(pots).toHaveLength(4)
    for (const pot of pots) {
      fireEvent.click(pot)
      expect(pot.querySelector('.room-marker').textContent).toBe('开花了')
      const effect = pot.querySelector('.plant-splash')
      expect(effect).not.toBeNull()
      fireEvent.click(pot)
      expect(pot.querySelector('.plant-splash')).not.toBe(effect)
      expect(pot.querySelector('.room-marker').textContent).toBe('浇好了')
      expect(pot.querySelectorAll('.new-growth g')).toHaveLength(1)
    }
    act(() => vi.advanceTimersByTime(2200))
    expect(document.querySelector('.plant-splash')).toBeNull()
    unmount()
    render(<RoomHarness open={vi.fn()} />)
    await act(async () => {})
    expect(document.querySelectorAll('.new-growth g')).toHaveLength(4)
  })

  it('目录入口仍浇灌原来的窗台盆栽，满级后仍能反馈', async () => {
    window.localStorage.setItem('gqy20:last-plant', JSON.stringify({ level: 5, day: '2020-1-1' }))
    render(<RoomHarness open={vi.fn()} />)
    await act(async () => {})
    click('书房目录')
    click('给花浇水')
    expect(document.querySelector('.obj-plant .plant-splash')).not.toBeNull()
    expect(document.querySelectorAll('.obj-plant .new-growth g')).toHaveLength(5)
    expect(document.querySelectorAll('.obj-fern .new-growth g')).toHaveLength(0)
  })
})

it('项目面板保留源码和体验入口，移除目录和时间线按钮', () => {
  mountHome()
  click(/IssueLab/)
  for (const name of ['Truman World', 'article-mcp', 'IssueLab']) {
    fireEvent.click(document.querySelector('.bench-nav [aria-label^="'+name+' "]'))
    const panel = document.querySelector('.bench')
    expect(panel.querySelector('[aria-label="源代码"]')).not.toBeNull()
    expect(panel.querySelector('[data-lab]')).not.toBeNull()
    expect(panel.textContent).not.toMatch(/全部项目|时间线/)
  }
})

it('慢速进入书房时保持同一构图，加载完成后直接显示场景', async () => {
  vi.useFakeTimers()
  let complete
  vi.stubGlobal('Image',class {decode(){return new Promise(resolve=>{complete=resolve})}})
  render(<RoomHarness open={vi.fn()} />)
  await act(async()=>{})
  const backdrop=document.querySelector('.room-world')
  expect(backdrop.style.backgroundImage).toContain('/study/preview/')
  expect(document.querySelector('.room-arrival')).not.toBeNull()
  expect(screen.queryByRole('button',{name:'先看目录'})).toBeNull()
  act(()=>vi.advanceTimersByTime(1900))
  expect(document.querySelector('.room-plain')).toBeNull()
  expect(screen.queryByRole("button",{name:"先看目录"})).toBeNull()
  await act(async()=>complete())
  expect(document.querySelector('.room-world')).toBe(backdrop)
  expect(document.querySelector('.room-art')).not.toBeNull()
})

it('桌面项目工具集中在标题栏，窄屏收进更多并保留键盘返回',async()=>{
  const media=window.matchMedia
  media.mockImplementation(q=>({matches:q.includes('reduced-motion'),addEventListener:vi.fn(),removeEventListener:vi.fn()}))
  mountHome()
  click(/IssueLab/)
  expect(document.querySelector('.bench-actions')).toBeNull()
  expect(document.querySelector('.bench-top .project-tools [aria-label="源代码"]')).not.toBeNull()
  expect(document.querySelector('.project-actions [data-lab]')).not.toBeNull()
  dismissSheet()
  media.mockImplementation(()=>({matches:true,addEventListener:vi.fn(),removeEventListener:vi.fn()}))
  click(/IssueLab/)
  const toggle=screen.getByRole('button',{name:'更多项目操作'})
  fireEvent.click(toggle)
  expect(screen.getByRole('link',{name:'源代码'}).href).toContain('/IssueLab')
  expect(screen.getByRole('button',{name:'复制项目链接'})).toBeDefined()
  fireEvent.keyDown(document,{key:'Escape'})
  expect(toggle.getAttribute('aria-expanded')).toBe('false')
  expect(document.activeElement).toBe(toggle)
  expect(screen.getByRole('dialog')).toBeDefined()
})
