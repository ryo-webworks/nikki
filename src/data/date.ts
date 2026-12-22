import type { ISODate } from './types'

const pad = (n: number) => String(n).padStart(2, '0')
const fmt = (d: Date): ISODate => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

/** 端末のローカル日付（UTCに変換しない） */
export function today(now: Date = new Date()): ISODate {
  return fmt(now)
}

export function addMonths(date: ISODate, n: number): ISODate {
  const [y, m, d] = date.split('-').map(Number)
  const target = new Date(y, m - 1 + n, 1)
  const last = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate()
  target.setDate(Math.min(d, last))
  return fmt(target)
}

const WEEK = ['日', '月', '火', '水', '木', '金', '土']

/** '2026-12-22' → '12月22日（火）' */
export function formatDay(date: ISODate): string {
  const [y, m, d] = date.split('-').map(Number)
  return `${m}月${d}日（${WEEK[new Date(y, m - 1, d).getDay()]}）`
}
