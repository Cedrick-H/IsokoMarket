import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { supabase, isConfigured } from '../lib/supabase'

const AuthCtx = createContext(null)
export const useAuth = () => useContext(AuthCtx)

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [role, setRole] = useState(null)
  const [initializing, setInitializing] = useState(true)

  const loadProfile = useCallback(async (user) => {
    if (!user) { setProfile(null); setRole(null); return }
    const [{ data: p }, { data: r }] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', user.id).maybeSingle(),
      supabase.rpc('current_role_name'),
    ])
    setProfile(p || null)
    setRole(r || 'customer')
  }, [])

  useEffect(() => {
    if (!isConfigured) { setInitializing(false); return undefined }
    let active = true
    supabase.auth.getSession().then(async ({ data }) => {
      if (!active) return
      setSession(data.session)
      await loadProfile(data.session?.user)
      if (active) setInitializing(false)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s)
      // defer: never call supabase inside the auth callback directly
      setTimeout(() => loadProfile(s?.user), 0)
    })
    return () => { active = false; sub.subscription.unsubscribe() }
  }, [loadProfile])

  const value = useMemo(() => ({
    session, user: session?.user || null, profile, role, initializing,
    isAdmin: role === 'admin', isStaff: role === 'admin' || role === 'staff',
    refreshProfile: () => loadProfile(session?.user),
    async signUp({ email, password, fullName, phone }) {
      const { data, error } = await supabase.auth.signUp({
        email, password, options: { data: { full_name: fullName, phone }, emailRedirectTo: window.location.origin + '/login' },
      })
      if (error) throw new Error(error.message)
      return { needsConfirmation: !data.session }
    },
    async signIn({ email, password }) {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) throw new Error(error.message === 'Invalid login credentials' ? 'Incorrect email or password' : error.message)
    },
    async signOut() { await supabase.auth.signOut() },
    async sendReset(email) {
      const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin + '/reset-password' })
      if (error) throw new Error(error.message)
    },
  }), [session, profile, role, initializing, loadProfile])

  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>
}
