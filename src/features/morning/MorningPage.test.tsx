import { act, fireEvent, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { LocalRepository } from '../../data/localRepository'
import { fakeStorage } from '../../test/fakeStorage'
import { renderWithRepo } from '../../test/renderWithRepo'
import { MorningList } from './MorningList'
import { MorningPage } from './MorningPage'

afterEach(() => vi.useRealTimers())

describe('MorningPage', () => {
  it('今日の日付と、大きな入力欄だけがある', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-21T22:00:00Z')) // 日本時間 12/22 7:00
    renderWithRepo(<MorningPage />, { path: '/morning' })
    expect(await screen.findByText('12月22日（火）')).toBeInTheDocument()
    expect(screen.getAllByRole('textbox')).toHaveLength(1)
  })

  it('書いて1秒たつと自動で保存される', async () => {
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] })
    vi.setSystemTime(new Date('2026-12-21T22:00:00Z'))
    const { repo } = renderWithRepo(<MorningPage />, { path: '/morning' })
    await act(async () => {})
    fireEvent.change(screen.getByRole('textbox'), { target: { value: '眠い' } })
    expect(await repo.getMorningPage('2026-12-22')).toBeNull()
    await act(async () => { vi.advanceTimersByTime(1000) })
    expect((await repo.getMorningPage('2026-12-22'))?.body).toBe('眠い')
  })

  it('案内文は書き方だけを伝える（「誰にも見せない」とは書かない）', async () => {
    renderWithRepo(<MorningPage />, { path: '/morning' })
    const box = await screen.findByRole('textbox')
    expect(box).toHaveAttribute('placeholder', '頭に浮かんだことを、何でも。誤字も脱字もそのままで。')
  })

  it('字数の目安を出すが、足りなくても注意しない', async () => {
    renderWithRepo(<MorningPage />, { path: '/morning' })
    await waitFor(() => expect(screen.getByRole('textbox')).toBeEnabled())
    await userEvent.type(screen.getByRole('textbox'), 'あいう')
    const counter = screen.getByText('3 / 750 字')
    expect(counter).not.toHaveClass('warn')
    expect(screen.queryByText(/足りません|もっと/)).toBeNull()
  })

  it('日付を指定すると、その日のページが開く', async () => {
    const repo = new LocalRepository(fakeStorage())
    await repo.saveMorningPage({ date: '2026-12-20', body: '前の日', updatedAt: '2026-12-20T00:00:00.000Z' })
    renderWithRepo(<MorningPage />, { repo, path: '/morning/2026-12-20', route: '/morning/:date' })
    expect(await screen.findByDisplayValue('前の日')).toBeInTheDocument()
    expect(screen.getByText('12月20日（日）')).toBeInTheDocument()
  })
})

describe('MorningPage の入力欄', () => {
  it('読み込みが終わると、すぐ書けるようにカーソルが入る', async () => {
    renderWithRepo(<MorningPage />, { path: '/morning' })
    await waitFor(() => expect(screen.getByRole('textbox')).toHaveFocus())
  })
})

describe('MorningList', () => {
  it('日付の新しい順に並び、それぞれのページへのリンクがある', async () => {
    const repo = new LocalRepository(fakeStorage())
    await repo.saveMorningPage({ date: '2026-12-20', body: '一昨日のこと', updatedAt: '2026-12-20T00:00:00.000Z' })
    await repo.saveMorningPage({ date: '2026-12-22', body: '今日のこと', updatedAt: '2026-12-22T00:00:00.000Z' })
    renderWithRepo(<MorningList />, { repo })
    const links = await screen.findAllByRole('link', { name: /月/ })
    expect(links.map((a) => a.getAttribute('href'))).toEqual(['/morning/2026-12-22', '/morning/2026-12-20'])
    expect(links[0]).toHaveTextContent('今日のこと')
  })
})

describe('MorningPage の前回の数行と1行モード', () => {
  const page = (date: string, body: string) => ({ date, body, updatedAt: `${date}T00:00:00.000Z` })

  it('前回のページの終わりの3行を、たためる形で出す', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-21T22:00:00Z')) // 12/22
    const repo = new LocalRepository(fakeStorage())
    await repo.saveMorningPage(page('2026-12-20', 'おととい'))
    await repo.saveMorningPage(page('2026-12-21', 'いち\nに\n\nさん\nよん'))
    renderWithRepo(<MorningPage />, { repo, path: '/morning' })
    const box = await screen.findByText('前回 12月21日（月）の終わり')
    const details = box.closest('details')!
    expect(details).toHaveTextContent('に')
    expect(details).toHaveTextContent('よん')
    expect(details).not.toHaveTextContent('いち')
    expect(details).not.toHaveTextContent('おととい')
  })

  it('前回がなければ何も出さない', async () => {
    renderWithRepo(<MorningPage />, { path: '/morning' })
    await waitFor(() => expect(screen.getByRole('textbox')).toBeEnabled())
    expect(screen.queryByText(/前回/)).toBeNull()
  })

  it('「今日は1行だけ」にすると、字数の目安を消して1行でもよいと伝える', async () => {
    renderWithRepo(<MorningPage />, { path: '/morning' })
    await waitFor(() => expect(screen.getByRole('textbox')).toBeEnabled())
    await userEvent.click(screen.getByRole('button', { name: '今日は1行だけ' }))
    expect(screen.queryByText(/\/ 750 字/)).toBeNull()
    expect(screen.getByText('1行でも、書けた日です')).toBeInTheDocument()
    expect(screen.getAllByRole('textbox')).toHaveLength(1)
  })
})

