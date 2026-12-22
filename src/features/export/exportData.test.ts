import { expect, it } from 'vitest'
import { LocalRepository } from '../../data/localRepository'
import { journal, memo } from '../../data/repositoryContract'
import { fakeStorage } from '../../test/fakeStorage'
import { exportData } from './exportData'

it('3機能すべての記録が入り、JSONにしても同じ内容のまま', async () => {
  const repo = new LocalRepository(fakeStorage())
  await repo.saveMemo(memo('1', '2026-12-20T00:00:00.000Z'))
  await repo.saveMemo(memo('2', '2026-12-21T00:00:00.000Z'))
  await repo.saveMorningPage({ date: '2026-12-20', body: 'a', updatedAt: '2026-12-20T00:00:00.000Z' })
  await repo.saveMorningPage({ date: '2026-12-21', body: 'b', updatedAt: '2026-12-21T00:00:00.000Z' })
  await repo.saveJournal(journal('2001-01-01'))
  await repo.saveJournal(journal('2026-12-21'))

  const x = await exportData(repo)
  expect(x.version).toBe(1)
  expect([x.memos.length, x.morningPages.length, x.journals.length]).toEqual([2, 2, 2])
  expect(JSON.parse(JSON.stringify(x))).toEqual(x)
})

it('電波がなくて送信待ちのメモも書き出しに入る（同じidは送信待ちの方を使う）', async () => {
  const repo = new LocalRepository(fakeStorage())
  await repo.saveMemo(memo('1', '2026-12-20T00:00:00.000Z'))
  const queued = [memo('2', '2026-12-21T00:00:00.000Z'), memo('1', '2026-12-20T00:00:00.000Z', { useful: true })]
  const x = await exportData(repo, queued)
  expect(x.memos.map((m) => m.id).sort()).toEqual(['1', '2'])
  expect(x.memos.find((m) => m.id === '1')?.useful).toBe(true)
})
