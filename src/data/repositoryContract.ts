import { describe, expect, it } from 'vitest'
import type { JournalEntry, Memo, Repository } from './types'

export const memo = (id: string, createdAt: string, extra: Partial<Memo> = {}): Memo => ({
  id, body: `メモ${id}`, useful: false, todo: false, done: false, createdAt, updatedAt: createdAt, ...extra,
})
export const journal = (date: string, updatedAt = `${date}T09:00:00.000Z`): JournalEntry => ({
  date,
  morning: { gratitude: ['a', '', ''], improve: ['', '', ''], affirmation: '' },
  evening: { good: ['', '', ''], better: '' },
  updatedAt,
})

/** Repository の実装が共通で満たすべき振る舞い */
export function runRepositoryContract(make: () => Repository | Promise<Repository>) {
  describe('Repository の共通ルール', () => {
    it('メモを保存すると、作成日時の新しい順に返る', async () => {
      const r = await make()
      await r.saveMemo(memo('1', '2026-12-20T00:00:00.000Z'))
      await r.saveMemo(memo('2', '2026-12-21T00:00:00.000Z'))
      expect((await r.listMemos()).map((m) => m.id)).toEqual(['2', '1'])
    })

    it('同じidのメモは上書きされ、削除もできる', async () => {
      const r = await make()
      await r.saveMemo(memo('1', '2026-12-20T00:00:00.000Z'))
      await r.saveMemo(memo('1', '2026-12-20T00:00:00.000Z', { useful: true }))
      expect(await r.listMemos()).toHaveLength(1)
      expect((await r.listMemos())[0].useful).toBe(true)
      await r.deleteMemo('1')
      expect(await r.listMemos()).toEqual([])
    })

    it('同じ日のモーニングページは、更新日時が新しい方が残る', async () => {
      const r = await make()
      await r.saveMorningPage({ date: '2026-12-22', body: '新しい', updatedAt: '2026-12-22T02:00:00.000Z' })
      await r.saveMorningPage({ date: '2026-12-22', body: '古い', updatedAt: '2026-12-22T01:00:00.000Z' })
      expect((await r.getMorningPage('2026-12-22'))?.body).toBe('新しい')
      expect(await r.getMorningPage('2026-12-23')).toBeNull()
    })

    it('モーニングページの一覧は日付の新しい順', async () => {
      const r = await make()
      await r.saveMorningPage({ date: '2026-12-20', body: 'x', updatedAt: '2026-12-20T00:00:00.000Z' })
      await r.saveMorningPage({ date: '2026-12-22', body: 'y', updatedAt: '2026-12-22T00:00:00.000Z' })
      expect((await r.listMorningPages()).map((p) => p.date)).toEqual(['2026-12-22', '2026-12-20'])
    })

    it('ジャーナルを期間で取り出すと、期間内だけが古い順に並ぶ', async () => {
      const r = await make()
      for (const d of ['2026-12-01', '2026-09-01', '2026-10-01']) await r.saveJournal(journal(d))
      expect((await r.listJournals('2026-09-15', '2026-12-01')).map((e) => e.date)).toEqual(['2026-10-01', '2026-12-01'])
    })

    it('同じ日のジャーナルは、更新日時が新しい方が残る', async () => {
      const r = await make()
      const newer = journal('2026-12-22', '2026-12-22T02:00:00.000Z')
      newer.morning.affirmation = '新しい'
      await r.saveJournal(newer)
      await r.saveJournal(journal('2026-12-22', '2026-12-22T01:00:00.000Z'))
      expect((await r.getJournal('2026-12-22'))?.morning.affirmation).toBe('新しい')
    })

    it('ジャーナルの事実ログと1行日記も保存できる（無い日はそのまま）', async () => {
      const r = await make()
      const withFacts = journal('2026-12-22')
      withFacts.facts = { sleep: 7.5, mood: 4, body: 'ふつう' }
      withFacts.quick = { weather: '晴れ', line: '散歩した' }
      await r.saveJournal(withFacts)
      await r.saveJournal(journal('2026-12-21'))
      const got = await r.getJournal('2026-12-22')
      expect(got?.facts).toEqual({ sleep: 7.5, mood: 4, body: 'ふつう' })
      expect(got?.quick).toEqual({ weather: '晴れ', line: '散歩した' })
      const plain = await r.getJournal('2026-12-21')
      expect(plain?.facts ?? null).toBeNull()
      expect(plain?.quick ?? null).toBeNull()
    })

    it('ジャーナルを全部取り出せる（とても古い日付も含む）', async () => {
      const r = await make()
      for (const d of ['2026-12-01', '0001-01-01', '2026-10-01']) await r.saveJournal(journal(d))
      expect((await r.listAllJournals()).map((e) => e.date)).toEqual(['0001-01-01', '2026-10-01', '2026-12-01'])
    })

    it('機能ごとに独立していて、メモだけ保存しても他は空のまま', async () => {
      const r = await make()
      await r.saveMemo(memo('1', '2026-12-20T00:00:00.000Z'))
      expect(await r.listMorningPages()).toEqual([])
      expect(await r.listJournals('2000-01-01', '2100-01-01')).toEqual([])
    })
  })
}
