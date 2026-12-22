import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderWithRepo } from '../../test/renderWithRepo'
import { JournalPage } from './JournalPage'

afterEach(() => vi.useRealTimers())
const at = (iso: string) => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(iso))
}

describe('JournalPage', () => {
  it('朝と夜の質問がそろっている', async () => {
    renderWithRepo(<JournalPage />)
    expect(await screen.findAllByLabelText(/今日感謝していること/)).toHaveLength(3)
    expect(screen.getAllByLabelText(/今日をよくするためにできること/)).toHaveLength(3)
    expect(screen.getByLabelText('今日の自分への一言')).toBeInTheDocument()
    expect(screen.getAllByLabelText(/今日よかったこと/)).toHaveLength(3)
    expect(screen.getByLabelText('もっとよくするには、何ができた？')).toBeInTheDocument()
  })

  it('15時より前は朝の欄が先に来る', async () => {
    at('2026-12-22T05:00:00Z') // 日本時間 14:00
    renderWithRepo(<JournalPage />)
    const headings = (await screen.findAllByRole('heading', { level: 2 })).map((h) => h.textContent)
    expect(headings).toEqual(['朝', '夜'])
  })

  it('15時以降は夜の欄が先に来る', async () => {
    at('2026-12-22T06:00:00Z') // 日本時間 15:00
    renderWithRepo(<JournalPage />)
    const headings = (await screen.findAllByRole('heading', { level: 2 })).map((h) => h.textContent)
    expect(headings).toEqual(['夜', '朝'])
  })

  it('一つの欄だけ書いても保存できる', async () => {
    const { repo } = renderWithRepo(<JournalPage />)
    const [first] = await screen.findAllByLabelText(/今日感謝していること/)
    await waitFor(() => expect(first).toBeEnabled())
    await userEvent.type(first, '晴れた')
    await userEvent.click(screen.getByRole('button', { name: '保存' }))
    await waitFor(async () => {
      const all = await repo.listJournals('2000-01-01', '2100-01-01')
      expect(all).toHaveLength(1)
      expect(all[0].morning.gratitude).toEqual(['晴れた', '', ''])
    })
    expect(await screen.findByText('保存しました')).toBeInTheDocument()
  })
})
