import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { act, renderHook, waitFor } from '@testing-library/react'
import fixture from '../../src/data/projects.json'
import '../setup.js'

describe('useProjectsData Hook', () => {
  afterEach(() => vi.unstubAllGlobals())
  beforeEach(() => {
    // Reset module cache between tests
    vi.resetModules()
    vi.stubGlobal('fetch', vi.fn(async () => Response.json(fixture)))
  })

  it('should return null initially before data loads', async () => {
    const { useProjectsData } = await import('../../src/hooks/useProjectsData.js')

    const { result } = renderHook(() => useProjectsData())

    expect(result.current.data).toBeNull()
    expect(result.current.loading).toBe(true)
  })

  it('should load data asynchronously without blocking', async () => {
    const { useProjectsData } = await import('../../src/hooks/useProjectsData.js')

    const { result } = renderHook(() => useProjectsData())

    await waitFor(() => {
      expect(result.current.loading).toBe(false)
    }, { timeout: 5000 })

    expect(result.current.data).not.toBeNull()
    expect(result.current.data.allProjects).toBeDefined()
    expect(result.current.data.totalProjects).toBeGreaterThan(0)
  })

  it('should share cached data across multiple callers', async () => {
    const { useProjectsData } = await import('../../src/hooks/useProjectsData.js')

    // Wait for first hook to load data
    const h1 = renderHook(() => useProjectsData())
    await waitFor(() => expect(h1.result.current.loading).toBe(false), { timeout: 5000 })

    // Second hook should get cached data immediately
    const h2 = renderHook(() => useProjectsData())
    expect(h2.result.current.data).not.toBeNull()
    expect(h2.result.current.loading).toBe(false)

    // Both reference same object (shared cache)
    expect(h1.result.current.data).toBe(h2.result.current.data)

    h1.unmount()
    h2.unmount()
  })
})

describe('项目目录恢复', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('多个调用者共同收到失败，重试只发送一次新请求', async () => {
    vi.resetModules()
    const fetchData = vi.fn().mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce(Response.json(fixture))
    vi.stubGlobal('fetch', fetchData)
    const { useProjectsData } = await import('../../src/hooks/useProjectsData.js')
    const first = renderHook(useProjectsData)
    const second = renderHook(useProjectsData)
    await waitFor(() => expect(second.result.current.error?.message).toBe('offline'))
    expect(first.result.current.loading).toBe(false)
    expect(fetchData).toHaveBeenCalledTimes(1)
    act(() => {
      first.result.current.retry()
      second.result.current.retry()
    })
    await waitFor(() => expect(first.result.current.data?.totalProjects).toBe(fixture.totalProjects))
    expect(second.result.current.data).toBe(first.result.current.data)
    expect(second.result.current.error).toBeNull()
    expect(fetchData).toHaveBeenCalledTimes(2)
  })

  it('错误响应不会污染下一次进入', async () => {
    vi.resetModules()
    vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(Response.json({}, { status: 503 }))
      .mockResolvedValueOnce(Response.json(fixture)))
    const { useProjectsData } = await import('../../src/hooks/useProjectsData.js')
    const first = renderHook(useProjectsData)
    await waitFor(() => expect(first.result.current.error).toBeTruthy())
    first.unmount()
    const second = renderHook(useProjectsData)
    await waitFor(() => expect(second.result.current.data?.allProjects).toBeDefined())
  })
})
