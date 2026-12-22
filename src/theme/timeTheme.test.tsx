import { act, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { applyTimeTheme, themeAt, TimeTheme } from './timeTheme'

const at = (h: number, m = 0) => new Date(2026, 11, 22, h, m)

describe('themeAt', () => {
  it('5:00〜16:59 は朝、17:00〜翌4:59 は夜', () => {
    expect(themeAt(at(4, 59))).toBe('night')
    expect(themeAt(at(5, 0))).toBe('morning')
    expect(themeAt(at(12))).toBe('morning')
    expect(themeAt(at(16, 59))).toBe('morning')
    expect(themeAt(at(17, 0))).toBe('night')
    expect(themeAt(at(23, 30))).toBe('night')
    expect(themeAt(at(0, 0))).toBe('night')
  })
})

describe('TimeTheme', () => {
  afterEach(() => {
    vi.useRealTimers()
    delete document.documentElement.dataset.theme
    document.documentElement.classList.remove('theme-anim')
  })

  it('開いた瞬間は色をふわっと変えない（最初はすぐ反映し、その後の切り替えだけ動かす）', () => {
    vi.useFakeTimers()
    vi.setSystemTime(at(22))
    applyTimeTheme()
    expect(document.documentElement.dataset.theme).toBe('night')
    render(<TimeTheme />)
    expect(document.documentElement.classList.contains('theme-anim')).toBe(false)
    act(() => { vi.advanceTimersByTime(1000) })
    expect(document.documentElement.classList.contains('theme-anim')).toBe(true)
  })

  it('今の時間帯を html に付け、時間がたつと切り替える', () => {
    vi.useFakeTimers()
    vi.setSystemTime(at(16, 59, ))
    render(<TimeTheme />)
    expect(document.documentElement.dataset.theme).toBe('morning')
    act(() => { vi.advanceTimersByTime(61_000) })
    expect(document.documentElement.dataset.theme).toBe('night')
  })

  it('画面に戻ってきたときにも時間帯を見直す', () => {
    vi.useFakeTimers()
    vi.setSystemTime(at(4, 50))
    render(<TimeTheme />)
    expect(document.documentElement.dataset.theme).toBe('night')
    vi.setSystemTime(at(7, 0)) // タイマーが止まっていた間に朝になった
    act(() => { document.dispatchEvent(new Event('visibilitychange')) })
    expect(document.documentElement.dataset.theme).toBe('morning')
  })
})
