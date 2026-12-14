import { supabase, unwrap } from '../lib/supabase'

export async function fetchSettings() {
  const rows = unwrap(await supabase.from('store_settings').select('key,value'))
  return Object.fromEntries(rows.map((r) => [r.key, r.value]))
}

export async function saveSettings(entries) {
  const rows = Object.entries(entries).map(([key, value]) => ({ key, value, updated_at: new Date().toISOString() }))
  unwrap(await supabase.from('store_settings').upsert(rows, { onConflict: 'key' }))
}
