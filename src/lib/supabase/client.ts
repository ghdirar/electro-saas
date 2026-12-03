import { createClient } from '@supabase/supabase-js'
import type { Database } from '../database.types'

const url = import.meta.env.PUBLIC_SUPABASE_URL
const anonKey = import.meta.env.PUBLIC_SUPABASE_ANON_KEY

if (!url || !anonKey) {
  throw new Error('PUBLIC_SUPABASE_URL / PUBLIC_SUPABASE_ANON_KEY are not set')
}

export const supabase = createClient<Database>(url, anonKey)
