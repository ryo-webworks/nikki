/** 書きかけを端末に残す。保存に成功したら消す。電波がなくても、アプリを閉じても失わないため */
export function draftStore<T extends { updatedAt: string }>(kind: string, storage: Storage = localStorage) {
  const key = (id: string) => `nikki:draft:${kind}:${id}`
  return {
    get(id: string): T | null {
      const raw = storage.getItem(key(id))
      return raw ? (JSON.parse(raw) as T) : null
    },
    set(id: string, v: T) {
      storage.setItem(key(id), JSON.stringify(v))
    },
    /** 保存できた内容と同じなら消す（その後に書き足した分は残す） */
    clearIf(id: string, updatedAt: string) {
      const cur = this.get(id)
      if (cur && cur.updatedAt <= updatedAt) storage.removeItem(key(id))
    },
  }
}
