import { useEffect, useState } from 'react'
import { PageHeader } from '../../components/PageHeader'
import { addMonths, formatDay, today } from '../../data/date'
import { useRepository } from '../../data/repositoryContext'
import type { JournalEntry } from '../../data/types'

const filled = (xs: string[]) => xs.filter((x) => x.trim())

/** 例：'晴れ・睡眠 6.5時間・気分 ★5・元気' */
function factsLine(e: JournalEntry): string {
  const f = e.facts
  return [
    e.quick?.weather,
    f?.sleep != null ? `睡眠 ${f.sleep}時間` : null,
    f?.mood != null ? `気分 ★${f.mood}` : null,
    f?.body,
  ].filter(Boolean).join('・')
}

function Answers({ label, items }: { label: string; items: string[] }) {
  if (items.length === 0) return null
  return (
    <div className="answers">
      <h3>{label}</h3>
      <ul>{items.map((x, i) => <li key={i}>{x}</li>)}</ul>
    </div>
  )
}

export function JournalReview() {
  const repo = useRepository()
  const [to, setTo] = useState(today())
  const [from, setFrom] = useState(addMonths(today(), -3))
  const [entries, setEntries] = useState<JournalEntry[]>([])

  useEffect(() => {
    if (from && to) repo.listJournals(from, to).then(setEntries)
  }, [repo, from, to])

  return (
    <main className="page journal-review">
      <PageHeader title="ジャーナルの振り返り" />
      <div className="range">
        <label>から <input type="date" aria-label="から" value={from} onChange={(e) => setFrom(e.target.value)} /></label>
        <label>まで <input type="date" aria-label="まで" value={to} onChange={(e) => setTo(e.target.value)} /></label>
      </div>
      {entries.map((e) => (
        <article key={e.date}>
          <h2>{formatDay(e.date)}</h2>
          {factsLine(e) && <p className="facts-line">{factsLine(e)}</p>}
          <Answers label="今日の1行" items={filled([e.quick?.line ?? ''])} />
          <Answers label="感謝していること" items={filled(e.morning.gratitude)} />
          <Answers label="よくするためにできること" items={filled(e.morning.improve)} />
          <Answers label="自分への一言" items={filled([e.morning.affirmation])} />
          <Answers label="よかったこと" items={filled(e.evening.good)} />
          <Answers label="もっとよくするには" items={filled([e.evening.better])} />
        </article>
      ))}
      {entries.length === 0 && <p className="empty">この期間の記録はありません。</p>}
    </main>
  )
}
