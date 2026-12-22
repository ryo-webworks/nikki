import { LocalRepository } from '../data/localRepository'
import type { JournalEntry, MorningPage } from '../data/types'
import { fakeStorage } from './fakeStorage'

/** 電波がない・ログインが切れたなどで、保存や読み込みが失敗する保存先 */
export class FailingRepository extends LocalRepository {
  failSave = true
  failLoad = false
  constructor() {
    super(fakeStorage())
  }
  async saveMorningPage(p: MorningPage) {
    if (this.failSave) throw new Error('offline')
    return super.saveMorningPage(p)
  }
  async getMorningPage(d: string) {
    if (this.failLoad) throw new Error('offline')
    return super.getMorningPage(d)
  }
  async saveJournal(e: JournalEntry) {
    if (this.failSave) throw new Error('offline')
    return super.saveJournal(e)
  }
  async getJournal(d: string) {
    if (this.failLoad) throw new Error('offline')
    return super.getJournal(d)
  }
}
