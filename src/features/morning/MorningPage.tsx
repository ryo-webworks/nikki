import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router'
import { PageHeader } from '../../components/PageHeader'
import { formatDay, today } from '../../data/date'
import { useRepository } from '../../data/repositoryContext'

export const PAGE_GOAL = 750
const SAVE_DELAY_MS = 1000

export function MorningPage() {
  const repo = useRepository()
  const params = useParams()
  const date = params.date ?? today()
  const [body, setBody] = useState('')
  const [loaded, setLoaded] = useState(false)
  const [saved, setSaved] = useState(true)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const latest = useRef<string | null>(null)
  const box = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    if (loaded) box.current?.focus()
  }, [loaded])

  useEffect(() => {
    let alive = true
    setLoaded(false)
    repo.getMorningPage(date).then((p) => {
      if (!alive) return
      setBody(p?.body ?? '')
      setLoaded(true)
    })
    return () => {
      alive = false
    }
  }, [repo, date])

  async function save(text: string) {
    await repo.saveMorningPage({ date, body: text, updatedAt: new Date().toISOString() })
    if (latest.current === text) setSaved(true)
  }

  // 画面を離れるときに、まだ保存していない分を保存する
  useEffect(() => () => {
    if (timer.current && latest.current !== null) {
      clearTimeout(timer.current)
      void repo.saveMorningPage({ date, body: latest.current, updatedAt: new Date().toISOString() })
    }
  }, [repo, date])

  function onChange(text: string) {
    setBody(text)
    setSaved(false)
    latest.current = text
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => {
      timer.current = null
      void save(text)
    }, SAVE_DELAY_MS)
  }

  const count = [...body].length

  return (
    <main className="page morning">
      <PageHeader title="モーニングページ">
        <Link to="/morning/list" className="sub-link">これまでのページ</Link>
      </PageHeader>
      <p className="date">{formatDay(date)}</p>
      <textarea
        ref={box}
        className="morning-body"
        aria-label="モーニングページ"
        placeholder="頭に浮かんだことを、何でも。誰にも見せないページです。"
        value={body}
        disabled={!loaded}
        onChange={(e) => onChange(e.target.value)}
      />
      <p className="status">
        <span className="counter">{count} / {PAGE_GOAL} 字</span>
        <span className="saved">{saved ? '保存済み' : '保存中…'}</span>
      </p>
    </main>
  )
}
