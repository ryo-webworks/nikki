import { createClient, type Session, type SupabaseClient } from '@supabase/supabase-js'
import { useEffect, useMemo, useState } from 'react'
import { BrowserRouter, MemoryRouter } from 'react-router'
import { AppRoutes } from './AppRoutes'
import { appUrl, routerBasename } from './basePath'
import { LocalRepository } from './data/localRepository'
import { RepositoryProvider } from './data/repositoryContext'
import { isSupabaseConfigured, SupabaseRepository } from './data/supabaseRepository'
import { LoginPage } from './features/auth/LoginPage'
import { TimeTheme } from './theme/timeTheme'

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
          const { error } = await client.auth.signInWithOtp({ email, options: { emailRedirectTo: appUrl(location.origin, import.meta.env.BASE_URL) } })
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

// claude.ai のアーティファクトでは URL のパスを使えないので、画面の移動はメモリ上で行う
const Router = import.meta.env.MODE === 'artifact' ? MemoryRouter : BrowserRouter

export default function App() {
  const client = useMemo(
    () => (isSupabaseConfigured() ? createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_ANON_KEY) : null),
    [],
  )
  const local = useMemo(() => new LocalRepository(), [])
  return (
    <Router basename={routerBasename(import.meta.env.BASE_URL)}>
      <TimeTheme />
      {client ? (
        <SupabaseGate client={client} />
      ) : (
        <RepositoryProvider repo={local}>
          <AppRoutes />
        </RepositoryProvider>
      )}
    </Router>
  )
}
