import { act, fireEvent, screen, waitFor } from '@testing-library/react'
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

  const ready = async () => {
    const [first] = await screen.findAllByLabelText(/今日感謝していること/)
    await waitFor(() => expect(first).toBeEnabled())
  }
  const saved = async (repo: { getJournal: (d: string) => Promise<unknown> }) => {
    await userEvent.click(screen.getByRole('button', { name: '保存' }))
    await screen.findByText('保存しました')
    const all = await (repo as unknown as { listJournals: (a: string, b: string) => Promise<import('../../data/types').JournalEntry[]> }).listJournals('2000-01-01', '2100-01-01')
    return all[0]
  }

  it('睡眠・気分・体調をタップだけで記録できる', async () => {
    const { repo } = renderWithRepo(<JournalPage />)
    await ready()
    await userEvent.selectOptions(screen.getByLabelText('睡眠'), '7.5')
    await userEvent.click(screen.getByRole('button', { name: '気分 4' }))
    await userEvent.click(screen.getByRole('button', { name: 'ふつう' }))
    expect(screen.getByRole('button', { name: '気分 4' })).toHaveAttribute('aria-pressed', 'true')
    const e = await saved(repo)
    expect(e.facts).toEqual({ sleep: 7.5, mood: 4, body: 'ふつう' })
  })

  it('同じ気分をもう一度押すと取り消せる', async () => {
    renderWithRepo(<JournalPage />)
    await ready()
    const star = screen.getByRole('button', { name: '気分 3' })
    await userEvent.click(star)
    await userEvent.click(star)
    expect(star).toHaveAttribute('aria-pressed', 'false')
  })

  it('感謝が浮かばないときはヒントを押すと、空いている欄に入る', async () => {
    renderWithRepo(<JournalPage />)
    await ready()
    const fields = screen.getAllByLabelText(/今日感謝していること/)
    await userEvent.type(fields[0], '晴れた')
    await userEvent.click(screen.getByRole('button', { name: '浮かばないときのヒント' }))
    await userEvent.click(screen.getByRole('button', { name: '今朝、目が覚めたこと' }))
    expect(fields[0]).toHaveValue('晴れた')
    expect(fields[1]).toHaveValue('今朝、目が覚めたこと')
    expect(screen.getByText(/事実だけ書いても大丈夫/)).toBeInTheDocument()
  })

  it('「今日は1行だけ」にすると、天気と1行だけで保存できる', async () => {
    const { repo } = renderWithRepo(<JournalPage />)
    await ready()
    await userEvent.click(screen.getByRole('button', { name: '今日は1行だけ' }))
    expect(screen.queryAllByLabelText(/今日感謝していること/)).toHaveLength(0)
    await userEvent.click(screen.getByRole('button', { name: '雨' }))
    await userEvent.type(screen.getByLabelText('今日の1行'), '家で本を読んだ')
    const e = await saved(repo)
    expect(e.quick).toEqual({ weather: '雨', line: '家で本を読んだ' })
    await userEvent.click(screen.getByRole('button', { name: '全部の欄に戻す' }))
    expect(screen.getAllByLabelText(/今日感謝していること/)).toHaveLength(3)
  })

  it('1行だけの日を開き直すと、1行の画面で開く', async () => {
    const { LocalRepository } = await import('../../data/localRepository')
    const { fakeStorage } = await import('../../test/fakeStorage')
    const { journal } = await import('../../data/repositoryContract')
    const { today } = await import('../../data/date')
    const repo = new LocalRepository(fakeStorage())
    const e = journal(today())
    e.morning.gratitude = ['', '', '']
    e.quick = { weather: null, line: 'ねむい' }
    await repo.saveJournal(e)
    renderWithRepo(<JournalPage />, { repo })
    expect(await screen.findByDisplayValue('ねむい')).toBeInTheDocument()
    expect(screen.queryAllByLabelText(/今日感謝していること/)).toHaveLength(0)
  })

  it('書き始めて5分たつと、途中でも保存してよいと出る（急かさない）', async () => {
    vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] })
    renderWithRepo(<JournalPage />)
    await act(async () => {})
    const [first] = await screen.findAllByLabelText(/今日感謝していること/)
    await waitFor(() => expect(first).toBeEnabled())
    expect(screen.queryByRole('progressbar')).toBeNull() // 書き始めるまでは出さない
    fireEvent.change(first, { target: { value: 'a' } })
    expect(screen.getByRole('progressbar', { name: '5分の目安' })).toBeInTheDocument()
    act(() => { vi.advanceTimersByTime(4 * 60_000 + 59_000) })
    expect(screen.queryByText(/5分たちました/)).toBeNull()
    act(() => { vi.advanceTimersByTime(2_000) })
    expect(screen.getByText('5分たちました。埋まっていない欄があっても、保存して大丈夫です')).toBeInTheDocument()
  })
})
