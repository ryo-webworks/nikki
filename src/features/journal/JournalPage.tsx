import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router'
import { PageHeader } from '../../components/PageHeader'
import { formatDay, today } from '../../data/date'
import { draftStore } from '../../data/drafts'
import { useRepository } from '../../data/repositoryContext'
import type { JournalEntry, Three } from '../../data/types'
import { EMPTY_FACTS, EMPTY_QUICK, FactsLog, FiveMinuteBar, FIVE_MINUTES, GratitudeHints, QuickEntry, useElapsed } from './JournalExtras'

export const EVENING_FROM_HOUR = 15
const SAVE_DELAY_MS = 1000

const empty = (date: string): JournalEntry => ({
  date,
  morning: { gratitude: ['', '', ''], improve: ['', '', ''], affirmation: '' },
  evening: { good: ['', '', ''], better: '' },
  updatedAt: '',
})

/** 1行だけ書いて、ほかの欄が空の日 */
const isQuickDay = (e: JournalEntry) =>
  Boolean(e.quick?.line.trim()) &&
  ![...e.morning.gratitude, ...e.morning.improve, e.morning.affirmation, ...e.evening.good, e.evening.better].some((x) => x.trim())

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
  const drafts = useMemo(() => draftStore<JournalEntry>('journal'), [])
  const [entry, setEntry] = useState<JournalEntry>(empty(date))
  const [loaded, setLoaded] = useState(false)
  const [status, setStatus] = useState<'idle' | 'saved' | 'local'>('idle')
  const eveningFirst = new Date().getHours() >= EVENING_FROM_HOUR
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [quickMode, setQuickMode] = useState(false)
  const [startedAt, setStartedAt] = useState<number | null>(null)
  const elapsed = useElapsed(startedAt)

  /** 書きかけを送る。失敗したら端末に残ったまま */
  const push = useCallback(async (): Promise<boolean> => {
    const draft = drafts.get(date)
    if (!draft) return true
    try {
      await repo.saveJournal(draft)
      drafts.clearIf(date, draft.updatedAt)
      return true
    } catch {
      setStatus('local')
      return false
    }
  }, [repo, drafts, date])

  const pushNow = useCallback(async () => {
    if (timer.current) {
      clearTimeout(timer.current)
      timer.current = null
    }
    return push()
  }, [push])

  useEffect(() => {
    let alive = true
    const draft = drafts.get(date)
    repo
      .getJournal(date)
      .then((saved) => {
        if (!alive) return
        const useDraft = draft && (!saved || draft.updatedAt > saved.updatedAt)
        const e = useDraft ? draft : saved
        if (e) {
          setEntry(e)
          setQuickMode(isQuickDay(e))
        }
        if (useDraft) void push()
      })
      .catch(() => {
        if (!alive) return
        if (draft) {
          setEntry(draft)
          setQuickMode(isQuickDay(draft))
          setStatus('local')
        }
      })
      .finally(() => alive && setLoaded(true))
    return () => {
      alive = false
    }
  }, [repo, drafts, date, push])

  // アプリを閉じる・裏に回す・画面を離れるときは、待たずに送る
  useEffect(() => {
    const onHide = () => void pushNow()
    const onVisibility = () => document.visibilityState === 'hidden' && void pushNow()
    window.addEventListener('pagehide', onHide)
    window.addEventListener('online', onHide)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      window.removeEventListener('pagehide', onHide)
      window.removeEventListener('online', onHide)
      document.removeEventListener('visibilitychange', onVisibility)
      if (timer.current) void pushNow()
    }
  }, [pushNow])

  const edit = (patch: (e: JournalEntry) => JournalEntry) => {
    setEntry((e) => {
      const next = { ...patch(e), updatedAt: new Date().toISOString() }
      drafts.set(date, next)
      return next
    })
    setStatus('idle')
    setStartedAt((t) => t ?? Date.now())
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => {
      timer.current = null
      void push()
    }, SAVE_DELAY_MS)
  }

  async function save() {
    if (!drafts.get(date)) drafts.set(date, { ...entry, updatedAt: new Date().toISOString() })
    if (await pushNow()) setStatus('saved')
  }

  const off = !loaded
  const morning = (
    <section key="morning">
      <h2>朝</h2>
      <ThreeFields label="今日感謝していること" values={entry.morning.gratitude} disabled={off}
        onChange={(v) => edit((e) => ({ ...e, morning: { ...e.morning, gratitude: v } }))} />
      <GratitudeHints
        onQuick={() => setQuickMode(true)}
        onPick={(hint) => edit((e) => {
          const g = [...e.morning.gratitude] as Three
          const i = g.findIndex((x) => !x.trim())
          if (i >= 0) g[i] = hint
          return { ...e, morning: { ...e.morning, gratitude: g } }
        })} />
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
      <div className="date-row">
        <p className="date">{formatDay(date)}</p>
        {quickMode
          ? <button type="button" className="quiet one-line" onClick={() => setQuickMode(false)}>全部の欄に戻す</button>
          : <button type="button" className="quiet one-line" onClick={() => setQuickMode(true)} disabled={off}>今日は1行だけ</button>}
      </div>
      <FactsLog facts={entry.facts ?? EMPTY_FACTS} disabled={off}
        onChange={(f) => edit((e) => ({ ...e, facts: f }))} />
      {quickMode ? (
        <>
          <QuickEntry quick={entry.quick ?? EMPTY_QUICK} disabled={off}
            onChange={(q) => edit((e) => ({ ...e, quick: q }))} />
        </>
      ) : (
        <>
          <div className="five-slot">{startedAt !== null && <FiveMinuteBar elapsed={elapsed} />}</div>
          {eveningFirst ? [evening, morning] : [morning, evening]}
        </>
      )}
      <div className="actions">
        <button type="button" onClick={save} disabled={off} className={elapsed >= FIVE_MINUTES && !quickMode ? 'glow' : undefined}>保存</button>
        {status === 'saved' && <span className="saved">保存しました</span>}
        {status === 'local' && <span className="note">この端末に保存しました。つながったら送ります</span>}
      </div>
    </main>
  )
}
