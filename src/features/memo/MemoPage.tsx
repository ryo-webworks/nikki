import { useEffect, useMemo, useRef, useState } from 'react'
import { PageHeader } from '../../components/PageHeader'
import { useRepository } from '../../data/repositoryContext'
import type { Memo } from '../../data/types'
import { createMemoQueue } from './memoQueue'

type Filter = 'all' | 'useful' | 'todo'
const FILTERS: [Filter, string][] = [['all', '全部'], ['useful', '使える'], ['todo', 'やること']]

export function MemoPage() {
  const repo = useRepository()
  const queue = useMemo(() => createMemoQueue(repo), [repo])
  const [memos, setMemos] = useState<Memo[]>([])
  const [text, setText] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [offline, setOffline] = useState(false)
  const input = useRef<HTMLTextAreaElement>(null)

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
              <time>{new Date(m.createdAt).toLocaleString('ja-JP', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</time>
            </div>
          </li>
        ))}
      </ul>
      {shown.length === 0 && <p className="empty">まだメモはありません。</p>}
    </main>
  )
}
