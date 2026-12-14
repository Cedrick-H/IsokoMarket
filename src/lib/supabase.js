import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY

export const isConfigured = Boolean(url && key)

// Only the public URL + publishable/anon key are used in the browser. RLS protects the data.
export const supabase = createClient(url || 'http://localhost:54321', key || 'missing-key', {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
})

/** Throw a friendly Error from a Supabase response. */
export function unwrap({ data, error }) {
  if (error) throw new Error(cleanError(error))
  return data
}

export function cleanError(error) {
  const msg = error?.message || String(error || 'Something went wrong')
  if (/Failed to fetch|NetworkError/i.test(msg)) return 'Network problem. Please check your connection and try again.'
  if (/violates check constraint .*stock/i.test(msg)) return 'Not enough stock available.'
  if (/violates foreign key constraint/i.test(msg)) return 'This item is in use by other records and cannot be deleted. Disable it instead.'
  if (/duplicate key value/i.test(msg)) return 'That value already exists. Please use a different one.'
  return msg
}
