import type { ISODate, JournalEntry, Memo, MorningPage, Repository } from './types'

const KEYS = { memos: 'nikki:memos', morning: 'nikki:morning', journal: 'nikki:journal' } as const

/** 端末の中だけに保存する。テストと、Supabase 未設定時に使う */
export class LocalRepository implements Repository {
  private storage: Storage
  constructor(storage: Storage = localStorage) {
    this.storage = storage
  }

  private read<T>(key: string): Record<string, T> {
    const raw = this.storage.getItem(key)
    return raw ? (JSON.parse(raw) as Record<string, T>) : {}
  }
  private write<T>(key: string, v: Record<string, T>) {
    this.storage.setItem(key, JSON.stringify(v))
  }
  /** 保存済みより古い updatedAt なら書き込まない */
  private upsertNewer<T extends { updatedAt: string }>(key: string, id: string, item: T) {
    const all = this.read<T>(key)
    const cur = all[id]
    if (cur && cur.updatedAt > item.updatedAt) return
    all[id] = item
    this.write(key, all)
  }

  async listMemos() {
    return Object.values(this.read<Memo>(KEYS.memos)).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  }
  async saveMemo(m: Memo) {
    const all = this.read<Memo>(KEYS.memos)
    all[m.id] = m
    this.write(KEYS.memos, all)
  }
  async deleteMemo(id: string) {
    const all = this.read<Memo>(KEYS.memos)
    delete all[id]
    this.write(KEYS.memos, all)
  }

  async getMorningPage(date: ISODate) {
    return this.read<MorningPage>(KEYS.morning)[date] ?? null
  }
  async listMorningPages() {
    return Object.values(this.read<MorningPage>(KEYS.morning)).sort((a, b) => b.date.localeCompare(a.date))
  }
  async saveMorningPage(p: MorningPage) {
    this.upsertNewer(KEYS.morning, p.date, p)
  }

  async getJournal(date: ISODate) {
    return this.read<JournalEntry>(KEYS.journal)[date] ?? null
  }
  async listJournals(from: ISODate, to: ISODate) {
    return Object.values(this.read<JournalEntry>(KEYS.journal))
      .filter((e) => e.date >= from && e.date <= to)
      .sort((a, b) => a.date.localeCompare(b.date))
  }
  async listAllJournals() {
    return Object.values(this.read<JournalEntry>(KEYS.journal)).sort((a, b) => a.date.localeCompare(b.date))
  }
  async saveJournal(e: JournalEntry) {
    this.upsertNewer(KEYS.journal, e.date, e)
  }
}
