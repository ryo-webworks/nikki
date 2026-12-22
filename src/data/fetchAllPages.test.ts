import { expect, it } from 'vitest'
import { fetchAllPages } from './fetchAllPages'

it('1ページに入りきらない件数でも、全部取り出す', async () => {
  const rows = Array.from({ length: 2503 }, (_, i) => i)
  const calls: [number, number][] = []
  const all = await fetchAllPages(async (from, to) => {
    calls.push([from, to])
    return rows.slice(from, to + 1)
  }, 1000)
  expect(all).toHaveLength(2503)
  expect(calls).toEqual([[0, 999], [1000, 1999], [2000, 2999]])
})

it('ちょうど1ページ分のときは、空のページを見て終わる', async () => {
  const rows = Array.from({ length: 1000 }, (_, i) => i)
  expect(await fetchAllPages(async (f, t) => rows.slice(f, t + 1), 1000)).toHaveLength(1000)
})
