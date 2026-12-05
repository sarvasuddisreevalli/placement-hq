import type { Session } from '@supabase/supabase-js'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { AuthContext, type AuthContextValue } from '@/context/auth-context'
import { isSupabaseConfigured, supabase } from '@/lib/supabase'

function isOwnerEmail(email: string | undefined | null) {
  const owner = import.meta.env.VITE_OWNER_EMAIL?.trim().toLowerCase()
  if (!owner) return true
  return (email ?? '').trim().toLowerCase() === owner
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const configured = isSupabaseConfigured()
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(configured)

  useEffect(() => {
    if (!configured) return
    let active = true
    supabase.auth.getSession().then(async ({ data }) => {
      if (!active) return
      if (data.session && !isOwnerEmail(data.session.user.email)) {
        await supabase.auth.signOut()
        setSession(null)
      } else {
        setSession(data.session)
      }
      setLoading(false)
    })
    const { data } = supabase.auth.onAuthStateChange(async (_event, next) => {
      if (next && !isOwnerEmail(next.user.email)) {
        await supabase.auth.signOut()
        setSession(null)
        return
      }
      setSession(next)
    })
    return () => {
      active = false
      data.subscription.unsubscribe()
    }
  }, [configured])

  const value = useMemo<AuthContextValue>(
    () => ({
      user: session?.user ?? null,
      session,
      loading,
      configured,
      signIn: async (email, password) => {
        if (!isOwnerEmail(email)) {
          return 'This workspace is private to the owner account.'
        }
        const { error } = await supabase.auth.signInWithPassword({ email, password })
        return error?.message ?? null
      },
      signOut: async () => {
        await supabase.auth.signOut()
      },
      updatePassword: async (password) => {
        const { error } = await supabase.auth.updateUser({ password })
        return error?.message ?? null
      },
    }),
    [session, loading, configured],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
