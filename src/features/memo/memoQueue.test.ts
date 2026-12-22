import { describe, expect, it } from 'vitest'
import { LocalRepository } from '../../data/localRepository'
import { memo } from '../../data/repositoryContract'
import type { Memo } from '../../data/types'
import { fakeStorage } from '../../test/fakeStorage'
import { createMemoQueue } from './memoQueue'

/** 保存に失敗する（電波がない）状態を切り替えられる保存先 */
class FlakyRepository extends LocalRepository {
  offline = true
  async saveMemo(m: Memo) {
    if (this.offline) throw new Error('offline')
    await super.saveMemo(m)
  }
}
function flaky() {
  const repo = new FlakyRepository(fakeStorage())
  return { repo, state: repo, inner: repo }
}

describe('createMemoQueue', () => {
  it('つながっていれば、そのまま保存する', async () => {
    const { repo, state, inner } = flaky()
    state.offline = false
    const q = createMemoQueue(repo, fakeStorage())
    expect(await q.save(memo('1', '2026-12-22T00:00:00.000Z'))).toBe('saved')
    expect(await inner.listMemos()).toHaveLength(1)
    expect(q.pending()).toEqual([])
  })

  it('保存に失敗したメモは消えずに送信待ちに残る', async () => {
    const { repo } = flaky()
    const storage = fakeStorage()
    const q = createMemoQueue(repo, storage)
    expect(await q.save(memo('1', '2026-12-22T00:00:00.000Z'))).toBe('queued')
    expect(createMemoQueue(repo, storage).pending().map((m) => m.id)).toEqual(['1'])
  })

  it('つながったら送信待ちを送り、空にする', async () => {
    const { repo, state, inner } = flaky()
    const q = createMemoQueue(repo, fakeStorage())
    await q.save(memo('1', '2026-12-22T00:00:00.000Z'))
    state.offline = false
    expect(await q.flush()).toBe(1)
    expect(q.pending()).toEqual([])
    expect(await inner.listMemos()).toHaveLength(1)
  })

  it('まだつながらなければ、送信待ちはそのまま', async () => {
    const { repo } = flaky()
    const q = createMemoQueue(repo, fakeStorage())
    await q.save(memo('1', '2026-12-22T00:00:00.000Z'))
    expect(await q.flush()).toBe(0)
    expect(q.pending()).toHaveLength(1)
  })
  it('保存に成功したら、同じメモの古い送信待ちは消え、他の送信待ちも送られる', async () => {
    const { repo, state, inner } = flaky()
    const q = createMemoQueue(repo, fakeStorage())
    await q.save(memo('x', '2026-12-22T00:00:00.000Z'))
    await q.save(memo('y', '2026-12-22T00:01:00.000Z'))
    state.offline = false
    expect(await q.save(memo('x', '2026-12-22T00:00:00.000Z', { useful: true, updatedAt: '2026-12-22T01:00:00.000Z' }))).toBe('saved')
    expect(q.pending()).toEqual([])
    expect(await q.flush()).toBe(0)
    const saved = await inner.listMemos()
    expect(saved.find((m) => m.id === 'x')?.useful).toBe(true)
    expect(saved.map((m) => m.id).sort()).toEqual(['x', 'y'])
  })

  it('消したメモは送信待ちからも消え、あとで送られない', async () => {
    const { repo, state, inner } = flaky()
    const q = createMemoQueue(repo, fakeStorage())
    await q.save(memo('1', '2026-12-22T00:00:00.000Z'))
    expect(q.pending()).toHaveLength(1)
    await q.remove('1')
    expect(q.pending()).toEqual([])
    state.offline = false
    await q.flush()
    expect(await inner.listMemos()).toEqual([])
  })

  it('保存済みのメモを消すと、保存先からも消える', async () => {
    const { repo, state, inner } = flaky()
    state.offline = false
    const q = createMemoQueue(repo, fakeStorage())
    await q.save(memo('1', '2026-12-22T00:00:00.000Z'))
    await q.remove('1')
    expect(await inner.listMemos()).toEqual([])
  })
})

