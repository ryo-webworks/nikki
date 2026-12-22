import { describe, expect, it } from 'vitest'
import { fakeStorage } from '../test/fakeStorage'
import { LocalRepository } from './localRepository'
import { memo, runRepositoryContract } from './repositoryContract'

runRepositoryContract(() => new LocalRepository(fakeStorage()))

describe('LocalRepository', () => {
  it('同じ保存場所を使えば、作り直しても内容が残る', async () => {
    const s = fakeStorage()
    await new LocalRepository(s).saveMemo(memo('1', '2026-12-20T00:00:00.000Z'))
    expect(await new LocalRepository(s).listMemos()).toHaveLength(1)
  })
})
