import { Route, Routes } from 'react-router'
import { HomePage } from './features/home/HomePage'
import { JournalPage } from './features/journal/JournalPage'
import { JournalReview } from './features/journal/JournalReview'
import { MemoPage } from './features/memo/MemoPage'
import { MorningList } from './features/morning/MorningList'
import { MorningPage } from './features/morning/MorningPage'

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/memo" element={<MemoPage />} />
      <Route path="/morning" element={<MorningPage />} />
      <Route path="/morning/list" element={<MorningList />} />
      <Route path="/morning/:date" element={<MorningPage />} />
      <Route path="/journal" element={<JournalPage />} />
      <Route path="/journal/review" element={<JournalReview />} />
      <Route path="*" element={<HomePage />} />
    </Routes>
  )
}
