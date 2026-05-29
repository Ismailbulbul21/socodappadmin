import { createClient } from '@supabase/supabase-js'
import type { Database } from '../types/database'

export const PROJECT_REF = 'gvsmhbqzkpwtvuqpvkgt'

// Public Supabase client values (anon key is safe in the browser).
// Env vars override these when set at build time (Vercel, local .env).
const DEFAULT_SUPABASE_URL = 'https://gvsmhbqzkpwtvuqpvkgt.supabase.co'
const DEFAULT_SUPABASE_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imd2c21oYnF6a3B3dHZ1cXB2a2d0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzYyNjQxMTAsImV4cCI6MjA5MTg0MDExMH0.XQuWnt1hgNzISU5QNVp9qpAFfir61WZL0rmsh2BIm8k'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || DEFAULT_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || DEFAULT_SUPABASE_ANON_KEY

export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey)

export const APP_ENV = import.meta.env.VITE_APP_ENV || 'production'
