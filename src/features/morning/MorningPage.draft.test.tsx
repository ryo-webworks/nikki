import { act, fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { FailingRepository } from '../../test/failingRepository'
import { renderWithRepo } from '../../test/renderWithRepo'
import { MorningPage } from './MorningPage'

afterEach(() => vi.useRealTimers())
const box = () => screen.getByRole('textbox')

describe('モーニングページの書きかけを失わない', () => {
  it('保存に失敗しても、端末に残し、開き直すと戻ってくる', async () => {
    const repo = new FailingRepository()
    const first = renderWithRepo(<MorningPage />, { repo, path: '/morning' })
    await waitFor(() => expect(box()).toBeEnabled())
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    fireEvent.change(box(), { target: { value: '大事な考え' } })
    await act(async () => { vi.advanceTimersByTime(1000) })
    vi.useRealTimers()
    expect(await screen.findByText(/この端末に保存しました/)).toBeInTheDocument()
    first.unmount()

    renderWithRepo(<MorningPage />, { repo, path: '/morning' })
    expect(await screen.findByDisplayValue('大事な考え')).toBeInTheDocument()
  })

  it('つながったあと、書きかけは送られる', async () => {
    const repo = new FailingRepository()
    const first = renderWithRepo(<MorningPage />, { repo, path: '/morning' })
    await waitFor(() => expect(box()).toBeEnabled())
    fireEvent.change(box(), { target: { value: '送れなかった分' } })
    first.unmount()
    repo.failSave = false
    renderWithRepo(<MorningPage />, { repo, path: '/morning' })
    await waitFor(async () => expect((await repo.listMorningPages())[0]?.body).toBe('送れなかった分'))
  })

  it('読み込みに失敗しても、書ける状態になる', async () => {
    const repo = new FailingRepository()
    repo.failLoad = true
    renderWithRepo(<MorningPage />, { repo, path: '/morning' })
    await waitFor(() => expect(box()).toBeEnabled())
  })

  it('アプリを閉じる・裏に回すときは、待たずにすぐ保存する', async () => {
    const repo = new FailingRepository()
    repo.failSave = false
    renderWithRepo(<MorningPage />, { repo, path: '/morning' })
    await waitFor(() => expect(box()).toBeEnabled())
    fireEvent.change(box(), { target: { value: '閉じる直前' } })
    window.dispatchEvent(new Event('pagehide'))
    await waitFor(async () => expect((await repo.listMorningPages())[0]?.body).toBe('閉じる直前'))
  })
})
