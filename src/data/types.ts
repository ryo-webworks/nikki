export type ISODate = string // 'YYYY-MM-DD'（端末のローカル日付）

export interface Memo {
  id: string
  body: string
  useful: boolean
  todo: boolean
  done: boolean
  createdAt: string
  updatedAt: string
}

export interface MorningPage {
  date: ISODate
  body: string
  updatedAt: string
}

export type Three = [string, string, string]

export const WEATHERS = ['晴れ', 'くもり', '雨', '雪'] as const
export type Weather = (typeof WEATHERS)[number]
export const BODIES = ['元気', 'ふつう', 'だるい'] as const
export type Body = (typeof BODIES)[number]

/** タップだけで残す事実（キプチョゲの練習日誌のように、考えずに書けるもの） */
export interface Facts {
  sleep: number | null // 時間
  mood: number | null // 1〜5
  body: Body | null
}

/** 「今日は1行だけ」の日の記録 */
export interface Quick {
  weather: Weather | null
  line: string
}

export interface JournalEntry {
  date: ISODate
  morning: { gratitude: Three; improve: Three; affirmation: string }
  evening: { good: Three; better: string }
  facts?: Facts | null
  quick?: Quick | null
  updatedAt: string
}

export interface Repository {
  listMemos(): Promise<Memo[]>
  saveMemo(m: Memo): Promise<void>
  deleteMemo(id: string): Promise<void>
  getMorningPage(date: ISODate): Promise<MorningPage | null>
  listMorningPages(): Promise<MorningPage[]>
  saveMorningPage(p: MorningPage): Promise<void>
  getJournal(date: ISODate): Promise<JournalEntry | null>
  listJournals(from: ISODate, to: ISODate): Promise<JournalEntry[]>
  listAllJournals(): Promise<JournalEntry[]> // 全件、date の古い順
  saveJournal(e: JournalEntry): Promise<void>
}
