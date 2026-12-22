import type { Memo, Repository } from '../../data/types'

const KEY = 'nikki:memo-queue'

/** 電波がなくてもメモを失わないための送信待ち。端末に残し、つながったら送る */
export function createMemoQueue(repo: Repository, storage: Storage = localStorage) {
  const pending = (): Memo[] => JSON.parse(storage.getItem(KEY) ?? '[]') as Memo[]
  const setPending = (ms: Memo[]) => storage.setItem(KEY, JSON.stringify(ms))

  async function save(m: Memo): Promise<'saved' | 'queued'> {
    try {
      await repo.saveMemo(m)
      setPending(pending().filter((p) => p.id !== m.id))
      await flush()
      return 'saved'
    } catch {
      setPending([...pending().filter((p) => p.id !== m.id), m])
      return 'queued'
    }
  }

  async function flush(): Promise<number> {
    let sent = 0
    for (const m of pending()) {
      try {
        await repo.saveMemo(m)
      } catch {
        break
      }
      setPending(pending().filter((p) => p.id !== m.id))
      sent++
    }
    return sent
  }

  /** 消す。送信待ちからも外すので、あとで送られて復活しない */
  async function remove(id: string): Promise<void> {
    setPending(pending().filter((p) => p.id !== id))
    await repo.deleteMemo(id)
  }

  return { save, flush, pending, remove }
}
