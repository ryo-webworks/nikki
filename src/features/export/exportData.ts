import type { JournalEntry, Memo, MorningPage, Repository } from '../../data/types'

export interface ExportFile {
  version: 1
  exportedAt: string
  memos: Memo[]
  morningPages: MorningPage[]
  journals: JournalEntry[]
}

/** 全データを1つにまとめる（第2段階のアプリへの引っ越し用） */
export async function exportData(repo: Repository, pendingMemos: Memo[] = []): Promise<ExportFile> {
  const [memos, morningPages, journals] = await Promise.all([
    repo.listMemos(),
    repo.listMorningPages(),
    repo.listAllJournals(),
  ])
  const ids = new Set(pendingMemos.map((m) => m.id))
  const allMemos = [...pendingMemos, ...memos.filter((m) => !ids.has(m.id))]
  return { version: 1, exportedAt: new Date().toISOString(), memos: allMemos, morningPages, journals }
}
