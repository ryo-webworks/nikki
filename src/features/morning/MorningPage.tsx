import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router'
import { PageHeader } from '../../components/PageHeader'
import { formatDay, today } from '../../data/date'
import { draftStore } from '../../data/drafts'
import { useRepository } from '../../data/repositoryContext'
import type { MorningPage as Page } from '../../data/types'

export const PAGE_GOAL = 750

/** 空行を除いた最後の3行 */
const lastLines = (body: string) => body.split('\n').filter((l) => l.trim()).slice(-3)
const SAVE_DELAY_MS = 1000

type Status = 'saved' | 'saving' | 'local'

export function MorningPage() {
  const repo = useRepository()
  const params = useParams()
  const date = params.date ?? today()
  const drafts = useMemo(() => draftStore<Page>('morning'), [])
  const [body, setBody] = useState('')
  const [loaded, setLoaded] = useState(false)
  const [status, setStatus] = useState<Status>('saved')
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const box = useRef<HTMLTextAreaElement>(null)
  const [oneLine, setOneLine] = useState(false)
  const [prev, setPrev] = useState<Page | null>(null)

  // 前回のページ（この日より前で、何か書いてある一番新しいもの）
  useEffect(() => {
    let alive = true
    setPrev(null)
    repo
      .listMorningPages()
      .then((ps) => {
        const before = ps.filter((p) => p.date < date && p.body.trim()).sort((a, b) => b.date.localeCompare(a.date))
        if (alive) setPrev(before[0] ?? null)
      })
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [repo, date])

  /** 書きかけを送る。失敗したら端末に残ったまま */
  const push = useCallback(async () => {
    const draft = drafts.get(date)
    if (!draft) return
    try {
      await repo.saveMorningPage(draft)
      drafts.clearIf(date, draft.updatedAt)
      if (!drafts.get(date)) setStatus('saved')
    } catch {
      setStatus('local')
    }
  }, [repo, drafts, date])

  const pushNow = useCallback(() => {
    if (timer.current) {
      clearTimeout(timer.current)
      timer.current = null
    }
    void push()
  }, [push])

  useEffect(() => {
    let alive = true
    setLoaded(false)
    const draft = drafts.get(date)
    repo
      .getMorningPage(date)
      .then((saved) => {
        if (!alive) return
        const useDraft = draft && (!saved || draft.updatedAt > saved.updatedAt)
        setBody(useDraft ? draft.body : (saved?.body ?? ''))
        if (useDraft) void push()
      })
      .catch(() => {
        if (!alive) return
        setBody(draft?.body ?? '')
        if (draft) setStatus('local')
      })
      .finally(() => alive && setLoaded(true))
    return () => {
      alive = false
    }
  }, [repo, drafts, date, push])

  useEffect(() => {
    if (loaded) box.current?.focus()
  }, [loaded])

  // アプリを閉じる・裏に回す・画面を離れるときは、待たずに送る
  useEffect(() => {
    const onHide = () => pushNow()
    const onVisibility = () => document.visibilityState === 'hidden' && pushNow()
    window.addEventListener('pagehide', onHide)
    window.addEventListener('online', onHide)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      window.removeEventListener('pagehide', onHide)
      window.removeEventListener('online', onHide)
      document.removeEventListener('visibilitychange', onVisibility)
      if (timer.current) pushNow()
    }
  }, [pushNow])

  function onChange(text: string) {
    setBody(text)
    setStatus('saving')
    drafts.set(date, { date, body: text, updatedAt: new Date().toISOString() })
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => {
      timer.current = null
      void push()
    }, SAVE_DELAY_MS)
  }

  const count = [...body].length

  return (
    <main className="page morning">
      <PageHeader title="モーニングページ">
        <Link to="/morning/list" className="sub-link">これまでのページ</Link>
      </PageHeader>
      <div className="date-row">
        <p className="date">{formatDay(date)}</p>
        <button type="button" className="quiet one-line" onClick={() => setOneLine((o) => !o)}>
          {oneLine ? 'たっぷり書く' : '今日は1行だけ'}
        </button>
      </div>
      {prev && (
        <details className="prev" open>
          <summary>前回 {formatDay(prev.date)}の終わり</summary>
          {lastLines(prev.body).map((l, i) => <p key={i}>{l}</p>)}
        </details>
      )}
      <textarea
        ref={box}
        className={oneLine ? 'morning-body one-line' : 'morning-body'}
        aria-label="モーニングページ"
        placeholder={oneLine ? '今の気持ちを1行で。' : '頭に浮かんだことを、何でも。誰にも見せないページです。誤字も脱字もそのままで。'}
        value={body}
        disabled={!loaded}
        onChange={(e) => onChange(e.target.value)}
      />
      <p className="status">
        {oneLine
          ? <span className="counter">1行でも、書けた日です</span>
          : <span className="counter">{count} / {PAGE_GOAL} 字</span>}
        <span className="saved">
          {status === 'saved' ? '保存済み' : status === 'saving' ? '保存中…' : 'この端末に保存しました。つながったら送ります'}
        </span>
      </p>
    </main>
  )
}
