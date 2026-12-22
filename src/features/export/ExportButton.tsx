import { useState } from 'react'
import { today } from '../../data/date'
import { useRepository } from '../../data/repositoryContext'
import { createMemoQueue } from '../memo/memoQueue'
import { exportData } from './exportData'

export function ExportButton() {
  const repo = useRepository()
  const [error, setError] = useState(false)

  async function download() {
    try {
      const data = await exportData(repo, createMemoQueue(repo).pending())
      const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }))
      const a = document.createElement('a')
      a.href = url
      a.download = `nikki-export-${today()}.json`
      a.click()
      URL.revokeObjectURL(url)
      setError(false)
    } catch {
      setError(true)
    }
  }

  return (
    <div className="export">
      <button type="button" className="quiet" onClick={download}>全データを書き出す</button>
      {error && <p className="note">書き出せませんでした。</p>}
    </div>
  )
}
