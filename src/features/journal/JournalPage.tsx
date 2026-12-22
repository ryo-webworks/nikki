import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { PageHeader } from '../../components/PageHeader'
import { formatDay, today } from '../../data/date'
import { useRepository } from '../../data/repositoryContext'
import type { JournalEntry, Three } from '../../data/types'

export const EVENING_FROM_HOUR = 15

const empty = (date: string): JournalEntry => ({
  date,
  morning: { gratitude: ['', '', ''], improve: ['', '', ''], affirmation: '' },
  evening: { good: ['', '', ''], better: '' },
  updatedAt: '',
})

function ThreeFields({ label, values, onChange, disabled }: { label: string; values: Three; onChange: (v: Three) => void; disabled: boolean }) {
  return (
    <fieldset>
      <legend>{label}</legend>
      {values.map((v, i) => (
        <input
          key={i}
          aria-label={`${label} ${i + 1}`}
          value={v}
          disabled={disabled}
          onChange={(e) => {
            const next = [...values] as Three
            next[i] = e.target.value
            onChange(next)
          }}
        />
      ))}
    </fieldset>
  )
}

export function JournalPage() {
  const repo = useRepository()
  const date = today()
  const [entry, setEntry] = useState<JournalEntry>(empty(date))
  const [loaded, setLoaded] = useState(false)
  const [status, setStatus] = useState<'idle' | 'saved' | 'error'>('idle')
  const eveningFirst = new Date().getHours() >= EVENING_FROM_HOUR

  useEffect(() => {
    repo.getJournal(date).then((e) => {
      if (e) setEntry(e)
      setLoaded(true)
    })
  }, [repo, date])

  const edit = (patch: (e: JournalEntry) => JournalEntry) => {
    setEntry((e) => patch(e))
    setStatus('idle')
  }

  async function save() {
    const next = { ...entry, updatedAt: new Date().toISOString() }
    try {
      await repo.saveJournal(next)
      setEntry(next)
      setStatus('saved')
    } catch {
      setStatus('error')
    }
  }

  const off = !loaded
  const morning = (
    <section key="morning">
      <h2>朝</h2>
      <ThreeFields label="今日感謝していること" values={entry.morning.gratitude} disabled={off}
        onChange={(v) => edit((e) => ({ ...e, morning: { ...e.morning, gratitude: v } }))} />
      <ThreeFields label="今日をよくするためにできること" values={entry.morning.improve} disabled={off}
        onChange={(v) => edit((e) => ({ ...e, morning: { ...e.morning, improve: v } }))} />
      <label>
        今日の自分への一言
        <input value={entry.morning.affirmation} disabled={off}
          onChange={(ev) => edit((e) => ({ ...e, morning: { ...e.morning, affirmation: ev.target.value } }))} />
      </label>
    </section>
  )
  const evening = (
    <section key="evening">
      <h2>夜</h2>
      <ThreeFields label="今日よかったこと" values={entry.evening.good} disabled={off}
        onChange={(v) => edit((e) => ({ ...e, evening: { ...e.evening, good: v } }))} />
      <label>
        もっとよくするには、何ができた？
        <input value={entry.evening.better} disabled={off}
          onChange={(ev) => edit((e) => ({ ...e, evening: { ...e.evening, better: ev.target.value } }))} />
      </label>
    </section>
  )

  return (
    <main className="page journal">
      <PageHeader title="5分間ジャーナル">
        <Link to="/journal/review" className="sub-link">振り返る</Link>
      </PageHeader>
      <p className="date">{formatDay(date)}</p>
      {eveningFirst ? [evening, morning] : [morning, evening]}
      <div className="actions">
        <button type="button" onClick={save} disabled={off}>保存</button>
        {status === 'saved' && <span className="saved">保存しました</span>}
        {status === 'error' && <span className="note">保存できませんでした。もう一度押してください。</span>}
      </div>
    </main>
  )
}
