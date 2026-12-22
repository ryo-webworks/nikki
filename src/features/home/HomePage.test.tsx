import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { LocalRepository } from '../../data/localRepository'
import { memo } from '../../data/repositoryContract'
import { fakeStorage } from '../../test/fakeStorage'
import { renderWithRepo } from '../../test/renderWithRepo'
import { HomePage } from './HomePage'

describe('HomePage', () => {
  it('3つの入口がある', async () => {
    renderWithRepo(<HomePage />)
    expect(await screen.findByRole('link', { name: /メモ/ })).toHaveAttribute('href', '/memo')
    expect(screen.getByRole('link', { name: /モーニングページ/ })).toHaveAttribute('href', '/morning')
    expect(screen.getByRole('link', { name: /5分間ジャーナル/ })).toHaveAttribute('href', '/journal')
  })

  it('最後に書いた日を出し、書いていない機能は「まだ書いていません」とだけ出す', async () => {
    const repo = new LocalRepository(fakeStorage())
    await repo.saveMemo(memo('1', '2026-12-20T03:00:00.000Z'))
    renderWithRepo(<HomePage />, { repo })
    expect(await screen.findByText('最後に書いた日：12月20日（日）')).toBeInTheDocument()
    expect(screen.getAllByText('まだ書いていません')).toHaveLength(2)
    expect(document.body.textContent).not.toMatch(/サボ|休み|途切れ|日も/)
  })
})
