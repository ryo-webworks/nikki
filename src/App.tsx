import { createClient, type Session, type SupabaseClient } from '@supabase/supabase-js'
import { useEffect, useMemo, useState } from 'react'
import { BrowserRouter } from 'react-router'
import { AppRoutes } from './AppRoutes'
import { LocalRepository } from './data/localRepository'
import { RepositoryProvider } from './data/repositoryContext'
import { isSupabaseConfigured, SupabaseRepository } from './data/supabaseRepository'
import { LoginPage } from './features/auth/LoginPage'

function SupabaseGate({ client }: { client: SupabaseClient }) {
  const [session, setSession] = useState<Session | null | undefined>(undefined)
  const repo = useMemo(() => new SupabaseRepository(client), [client])

  useEffect(() => {
    client.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = client.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [client])

  if (session === undefined) return null
  if (!session) {
    return (
      <LoginPage
        onSend={async (email) => {
          const { error } = await client.auth.signInWithOtp({ email, options: { emailRedirectTo: location.origin } })
          if (error) throw error
        }}
      />
    )
  }
  return (
    <RepositoryProvider repo={repo}>
      <AppRoutes />
    </RepositoryProvider>
  )
}

export default function App() {
  const client = useMemo(
    () => (isSupabaseConfigured() ? createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_ANON_KEY) : null),
    [],
  )
  const local = useMemo(() => new LocalRepository(), [])
  return (
    <BrowserRouter>
      {client ? (
        <SupabaseGate client={client} />
      ) : (
        <RepositoryProvider repo={local}>
          <AppRoutes />
        </RepositoryProvider>
      )}
    </BrowserRouter>
  )
}
