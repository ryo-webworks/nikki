import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { PageHeader } from '../../components/PageHeader'
import { formatDay } from '../../data/date'
import { useRepository } from '../../data/repositoryContext'
import type { MorningPage } from '../../data/types'

export function MorningList() {
  const repo = useRepository()
  const [pages, setPages] = useState<MorningPage[] | null>(null)

  useEffect(() => {
    repo.listMorningPages().then(setPages)
  }, [repo])

  return (
    <main className="page morning-list">
      <PageHeader title="これまでのモーニングページ" />
      <ul className="entry-list">
        {pages?.map((p) => (
          <li key={p.date}>
            <Link to={`/morning/${p.date}`}>
              <strong>{formatDay(p.date)}</strong>
              <span className="preview">{p.body.slice(0, 60)}</span>
            </Link>
          </li>
        ))}
      </ul>
      {pages?.length === 0 && <p className="empty">まだページはありません。</p>}
    </main>
  )
}
