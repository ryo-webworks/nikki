import { render } from '@testing-library/react'
import type { ReactElement } from 'react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { LocalRepository } from '../data/localRepository'
import { RepositoryProvider } from '../data/repositoryContext'
import type { Repository } from '../data/types'
import { fakeStorage } from './fakeStorage'

/** 画面をテスト用の保存先とルーターで包んで描画する */
export function renderWithRepo(
  ui: ReactElement,
  { repo = new LocalRepository(fakeStorage()), path = '/', route = '*' }: { repo?: Repository; path?: string; route?: string } = {},
) {
  const utils = render(
    <RepositoryProvider repo={repo}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path={route} element={ui} />
        </Routes>
      </MemoryRouter>
    </RepositoryProvider>,
  )
  return { ...utils, repo }
}
