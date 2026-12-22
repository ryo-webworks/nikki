import { Link } from 'react-router'

export function PageHeader({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <header className="page-header">
      <Link to="/" className="back">← ホーム</Link>
      <h1>{title}</h1>
      {children}
    </header>
  )
}
