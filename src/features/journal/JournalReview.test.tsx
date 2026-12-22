import { screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { LocalRepository } from '../../data/localRepository'
import { journal } from '../../data/repositoryContract'
import { fakeStorage } from '../../test/fakeStorage'
import { renderWithRepo } from '../../test/renderWithRepo'
import { JournalReview } from './JournalReview'

afterEach(() => vi.useRealTimers())

describe('JournalReview', () => {
  it('初めは直近3か月を表示し、期間内の記録だけが日付順に並ぶ', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-22T03:00:00Z'))
    const repo = new LocalRepository(fakeStorage())
    for (const d of ['2026-09-01', '2026-10-05', '2026-12-20']) await repo.saveJournal(journal(d))
    renderWithRepo(<JournalReview />, { repo })
    expect(await screen.findByLabelText('から')).toHaveValue('2026-09-22')
    expect(screen.getByLabelText('まで')).toHaveValue('2026-12-22')
    const days = (await screen.findAllByRole('heading', { level: 2 })).map((h) => h.textContent)
    expect(days).toEqual(['10月5日（月）', '12月20日（日）'])
  })
})
