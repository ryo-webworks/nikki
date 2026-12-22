import type { SupabaseClient } from '@supabase/supabase-js'
import { fetchAllPages } from './fetchAllPages'
import type { ISODate, JournalEntry, Memo, MorningPage, Repository } from './types'

export function isSupabaseConfigured(env: Record<string, string | undefined> = import.meta.env): boolean {
  return Boolean(env.VITE_SUPABASE_URL && env.VITE_SUPABASE_ANON_KEY)
}

type MemoRow = { id: string; body: string; useful: boolean; todo: boolean; done: boolean; created_at: string; updated_at: string }
type MorningRow = { date: string; body: string; updated_at: string }
type JournalRow = {
  date: string; morning: JournalEntry['morning']; evening: JournalEntry['evening']
  facts: JournalEntry['facts']; quick: JournalEntry['quick']; updated_at: string
}

const iso = (t: string) => new Date(t).toISOString()
const toMemo = (r: MemoRow): Memo => ({
  id: r.id, body: r.body, useful: r.useful, todo: r.todo, done: r.done,
  createdAt: iso(r.created_at), updatedAt: iso(r.updated_at),
})
const toMorning = (r: MorningRow): MorningPage => ({ date: r.date, body: r.body, updatedAt: iso(r.updated_at) })
const toJournal = (r: JournalRow): JournalEntry => ({
  date: r.date, morning: r.morning, evening: r.evening, facts: r.facts ?? null, quick: r.quick ?? null, updatedAt: iso(r.updated_at),
})

function check<T>(res: { data: T; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message)
  return res.data
}

/** Supabase に保存する。ログイン中の本人の行だけが見える（RLS） */
export class SupabaseRepository implements Repository {
  private db: SupabaseClient
  constructor(client: SupabaseClient) {
    this.db = client
  }

  async listMemos() {
    const rows = await fetchAllPages(async (f, t) =>
      check(await this.db.from('memos').select('*').order('created_at', { ascending: false }).order('id').range(f, t)) as MemoRow[])
    return rows.map(toMemo)
  }
  async saveMemo(m: Memo) {
    check(await this.db.from('memos').upsert({
      id: m.id, body: m.body, useful: m.useful, todo: m.todo, done: m.done,
      created_at: m.createdAt, updated_at: m.updatedAt,
    }))
  }
  async deleteMemo(id: string) {
    check(await this.db.from('memos').delete().eq('id', id))
  }

  async getMorningPage(date: ISODate) {
    const row = check(await this.db.from('morning_pages').select('*').eq('date', date).maybeSingle())
    return row ? toMorning(row as MorningRow) : null
  }
  async listMorningPages() {
    const rows = await fetchAllPages(async (f, t) =>
      check(await this.db.from('morning_pages').select('*').order('date', { ascending: false }).range(f, t)) as MorningRow[])
    return rows.map(toMorning)
  }
  async saveMorningPage(p: MorningPage) {
    const cur = await this.getMorningPage(p.date)
    if (cur && cur.updatedAt > p.updatedAt) return
    check(await this.db.from('morning_pages').upsert({ date: p.date, body: p.body, updated_at: p.updatedAt }, { onConflict: 'user_id,date' }))
  }

  async getJournal(date: ISODate) {
    const row = check(await this.db.from('journal_entries').select('*').eq('date', date).maybeSingle())
    return row ? toJournal(row as JournalRow) : null
  }
  async listJournals(from: ISODate, to: ISODate) {
    const rows = await fetchAllPages(async (f, t) =>
      check(await this.db.from('journal_entries').select('*').gte('date', from).lte('date', to).order('date').range(f, t)) as JournalRow[])
    return rows.map(toJournal)
  }
  async listAllJournals() {
    const rows = await fetchAllPages(async (f, t) =>
      check(await this.db.from('journal_entries').select('*').order('date').range(f, t)) as JournalRow[])
    return rows.map(toJournal)
  }
  async saveJournal(e: JournalEntry) {
    const cur = await this.getJournal(e.date)
    if (cur && cur.updatedAt > e.updatedAt) return
    check(await this.db.from('journal_entries').upsert(
      { date: e.date, morning: e.morning, evening: e.evening, facts: e.facts ?? null, quick: e.quick ?? null, updated_at: e.updatedAt },
      { onConflict: 'user_id,date' },
    ))
  }
}
