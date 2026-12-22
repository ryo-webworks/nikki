import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { formatDay, today } from '../../data/date'
import { useRepository } from '../../data/repositoryContext'
import type { ISODate } from '../../data/types'
import { ExportButton } from '../export/ExportButton'

const WEEKDAY = ['日', '月', '火', '水', '木', '金', '土']

type Last = ISODate | null | undefined // undefined = 読み込み中

const ENTRIES = [
  { key: 'memo', to: '/memo', title: 'メモ', hint: '思いついたら、すぐ' },
  { key: 'morning', to: '/morning', title: 'モーニングページ', hint: '朝、頭の中を全部出す' },
  { key: 'journal', to: '/journal', title: '5分間ジャーナル', hint: '朝と夜、決まった質問に答える' },
] as const

export function HomePage() {
  const repo = useRepository()
  const [now] = useState(() => new Date())
  const [last, setLast] = useState<Record<string, Last>>({})

  useEffect(() => {
    // 3機能は独立して読み込む。1つが失敗しても他は表示する
    const set = (k: string) => (v: Last) => setLast((s) => ({ ...s, [k]: v }))
    const fail = (k: string) => () => set(k)(null)
    repo.listMemos().then((ms) => set('memo')(ms[0] ? today(new Date(ms[0].createdAt)) : null), fail('memo'))
    repo.listMorningPages().then((ps) => set('morning')(ps[0]?.date ?? null), fail('morning'))
    repo.listAllJournals().then((js) => set('journal')(js.at(-1)?.date ?? null), fail('journal'))
  }, [repo])

  return (
    <main className="page home">
      <h1>日記</h1>
      <p className="today">
        <span className="big">{`${now.getMonth() + 1}.${now.getDate()}`}</span>
        <span className="weekday">{WEEKDAY[now.getDay()]}曜日</span>
      </p>
      <nav className="entries">
        {ENTRIES.map((e) => (
          <Link key={e.key} to={e.to} className="entry">
            <span className="text">
              <strong>{e.title}</strong>
              <small>{e.hint}</small>
              <small className="last">
                {last[e.key] === undefined ? '' : last[e.key] ? `最後に書いた日：${formatDay(last[e.key]!)}` : 'まだ書いていません'}
              </small>
            </span>
            <span className="arr" aria-hidden>→</span>
          </Link>
        ))}
      </nav>
      <ExportButton />
    </main>
  )
}
