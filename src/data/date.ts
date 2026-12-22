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
