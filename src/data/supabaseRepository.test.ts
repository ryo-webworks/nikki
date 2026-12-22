import { createClient } from '@supabase/supabase-js'
import { describe, expect, it } from 'vitest'
import { runRepositoryContract } from './repositoryContract'
import { isSupabaseConfigured, SupabaseRepository } from './supabaseRepository'

describe('isSupabaseConfigured', () => {
  it('URL とキーの両方があるときだけ true', () => {
    expect(isSupabaseConfigured({ VITE_SUPABASE_URL: 'https://x.supabase.co', VITE_SUPABASE_ANON_KEY: 'k' })).toBe(true)
    expect(isSupabaseConfigured({ VITE_SUPABASE_URL: 'https://x.supabase.co' })).toBe(false)
    expect(isSupabaseConfigured({})).toBe(false)
  })
})

// 本物の Supabase に対する共通テスト。テスト用の接続情報があるときだけ動く
const url = process.env.VITE_SUPABASE_TEST_URL
const key = process.env.VITE_SUPABASE_TEST_ANON_KEY
const email = process.env.SUPABASE_TEST_EMAIL
const password = process.env.SUPABASE_TEST_PASSWORD
describe.skipIf(!url || !key || !email || !password)('SupabaseRepository（接続テスト）', () => {
  runRepositoryContract(async () => {
    const client = createClient(url!, key!)
    await client.auth.signInWithPassword({ email: email!, password: password! })
    for (const t of ['memos', 'morning_pages', 'journal_entries']) await client.from(t).delete().not('user_id', 'is', null)
    return new SupabaseRepository(client)
  })
})
