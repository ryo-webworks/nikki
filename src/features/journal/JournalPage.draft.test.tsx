import { act, fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { FailingRepository } from '../../test/failingRepository'
import { renderWithRepo } from '../../test/renderWithRepo'
import { JournalPage } from './JournalPage'

afterEach(() => vi.useRealTimers())
const firstGratitude = async () => (await screen.findAllByLabelText(/今日感謝していること/))[0]

describe('ジャーナルの書きかけを失わない', () => {
  it('保存ボタンを押さなくても、1秒たつと自動で保存される', async () => {
    const repo = new FailingRepository()
    repo.failSave = false
    renderWithRepo(<JournalPage />, { repo })
    const input = await firstGratitude()
    await waitFor(() => expect(input).toBeEnabled())
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    fireEvent.change(input, { target: { value: '家族' } })
    await act(async () => { vi.advanceTimersByTime(1000) })
    vi.useRealTimers()
    await waitFor(async () => expect((await repo.listAllJournals())[0]?.morning.gratitude[0]).toBe('家族'))
  })

  it('保存できなくても、開き直すと書いた内容が戻ってくる', async () => {
    const repo = new FailingRepository()
    const first = renderWithRepo(<JournalPage />, { repo })
    const input = await firstGratitude()
    await waitFor(() => expect(input).toBeEnabled())
    fireEvent.change(input, { target: { value: '友だち' } })
    first.unmount()
    renderWithRepo(<JournalPage />, { repo })
    expect(await screen.findByDisplayValue('友だち')).toBeInTheDocument()
  })

  it('読み込みに失敗しても、書ける状態になる', async () => {
    const repo = new FailingRepository()
    repo.failLoad = true
    renderWithRepo(<JournalPage />, { repo })
    const input = await firstGratitude()
    await waitFor(() => expect(input).toBeEnabled())
  })
})
