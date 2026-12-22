import { Route, Routes } from 'react-router'

export function AppRoutes() {
  return (
    <Routes>
      <Route path="*" element={<main className="page"><h1>日記</h1></main>} />
    </Routes>
  )
}
