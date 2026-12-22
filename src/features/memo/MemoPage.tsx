import { useEffect, useMemo, useRef, useState } from 'react'
import { PageHeader } from '../../components/PageHeader'
import { useRepository } from '../../data/repositoryContext'
import type { Memo } from '../../data/types'
import { createMemoQueue } from './memoQueue'

type Filter = 'all' | 'useful' | 'todo'
const UNDO_MS = 6000
const FILTERS: [Filter, string][] = [['all', '全部'], ['useful', '使える'], ['todo', 'やること']]

export function MemoPage() {
  const repo = useRepository()
  const queue = useMemo(() => createMemoQueue(repo), [repo])
  const [memos, setMemos] = useState<Memo[]>([])
  const [text, setText] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [offline, setOffline] = useState(false)
  const input = useRef<HTMLTextAreaElement>(null)
  const [removed, setRemoved] = useState<Memo | null>(null)
  const [removeFailed, setRemoveFailed] = useState(false)
  const undoTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  async function reload() {
    const saved = await repo.listMemos().catch(() => [] as Memo[])
    const waiting = queue.pending()
    const ids = new Set(waiting.map((m) => m.id))
    setMemos([...waiting, ...saved.filter((m) => !ids.has(m.id))].sort((a, b) => b.createdAt.localeCompare(a.createdAt)))
    setOffline(waiting.length > 0)
  }

  useEffect(() => {
    input.current?.focus()
    queue.flush().finally(reload)
    const onOnline = () => queue.flush().finally(reload)
    window.addEventListener('online', onOnline)
    return () => window.removeEventListener('online', onOnline)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queue])

  async function put(m: Memo) {
    setMemos((ms) => [m, ...ms.filter((x) => x.id !== m.id)].sort((a, b) => b.createdAt.localeCompare(a.createdAt)))
    await queue.save(m)
    await reload()
  }

  async function add() {
    const body = text.trim()
    if (!body) return
    const now = new Date().toISOString()
    setText('')
    input.current?.focus()
    await put({ id: crypto.randomUUID(), body, useful: false, todo: false, done: false, createdAt: now, updatedAt: now })
  }

  async function remove(m: Memo) {
    setMemos((ms) => ms.filter((x) => x.id !== m.id))
    setRemoveFailed(false)
    try {
      await queue.remove(m.id)
    } catch {
      setRemoveFailed(true)
      await reload()
      return
    }
    setRemoved(m)
    if (undoTimer.current) clearTimeout(undoTimer.current)
    undoTimer.current = setTimeout(() => setRemoved(null), UNDO_MS)
  }

  async function undo() {
    if (!removed) return
    const m = removed
    setRemoved(null)
    await put({ ...m, updatedAt: new Date().toISOString() })
  }

  useEffect(() => () => {
    if (undoTimer.current) clearTimeout(undoTimer.current)
  }, [])

  const update = (m: Memo, patch: Partial<Memo>) => put({ ...m, ...patch, updatedAt: new Date().toISOString() })
  const shown = memos.filter((m) => filter === 'all' || m[filter])

  return (
    <main className="page memo">
      <PageHeader title="メモ" />
      <div className="memo-input">
        <textarea
          ref={input}
          aria-label="メモを書く"
          placeholder="思いついたことを、そのまま"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) add()
          }}
          rows={3}
        />
        <button type="button" onClick={add} disabled={!text.trim()}>保存</button>
      </div>
      {offline && <p className="note">電波がないため、この端末に一時保存しています。つながったら送ります。</p>}

      <div role="tablist" className="filters">
        {FILTERS.map(([f, label]) => (
          <button key={f} role="tab" aria-selected={filter === f} onClick={() => setFilter(f)}>{label}</button>
        ))}
      </div>

      <ul className="memo-list">
        {shown.map((m) => (
          <li key={m.id} className={m.done ? 'done' : ''}>
            {m.todo && (
              <input type="checkbox" aria-label="完了" checked={m.done} onChange={() => update(m, { done: !m.done })} />
            )}
            <p className="body">{m.body}</p>
            <div className="marks">
              <button aria-pressed={m.useful} onClick={() => update(m, { useful: !m.useful })}>使える</button>
              <button aria-pressed={m.todo} onClick={() => update(m, { todo: !m.todo })}>やること</button>
              {m.todo && m.done && <button className="remove" onClick={() => remove(m)}>消す</button>}
              <time>{new Date(m.createdAt).toLocaleString('ja-JP', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</time>
            </div>
          </li>
        ))}
      </ul>
      {shown.length === 0 && <p className="empty">まだメモはありません。</p>}
      {removed && (
        <div className="toast" role="status">
          <span className="toast-text"><span className="toast-body">「{removed.body}</span>」を消しました</span>
          <button type="button" onClick={undo}>元に戻す</button>
        </div>
      )}
      {removeFailed && <p className="note" role="status">電波がないため消せませんでした。つながってから、もう一度押してください。</p>}
    </main>
  )
}
