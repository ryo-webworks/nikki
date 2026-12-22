import { useState, type FormEvent } from 'react'

type Status = 'idle' | 'sending' | 'sent' | 'error'

export function LoginPage({ onSend }: { onSend: (email: string) => Promise<void> }) {
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState<Status>('idle')

  async function submit(e: FormEvent) {
    e.preventDefault()
    setStatus('sending')
    try {
      await onSend(email.trim())
      setStatus('sent')
    } catch {
      setStatus('error')
    }
  }

  return (
    <main className="page login">
      <h1>日記</h1>
      <form onSubmit={submit}>
        <label htmlFor="email">メールアドレス</label>
        <input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <button type="submit" disabled={status === 'sending' || !email.trim()}>ログイン用のリンクを送る</button>
      </form>
      {status === 'sent' && <p>メールを確認してください。届いたリンクを開くとログインできます。</p>}
      {status === 'error' && <p>送れませんでした。少し待ってから、もう一度試してください。</p>}
    </main>
  )
}
