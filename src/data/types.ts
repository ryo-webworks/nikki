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

export interface JournalEntry {
  date: ISODate
  morning: { gratitude: Three; improve: Three; affirmation: string }
  evening: { good: Three; better: string }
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
