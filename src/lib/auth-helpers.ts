import { cache } from 'react'
import { createServerSupabaseClient } from './supabase-server'

export interface AgencyUser {
  id: string
  agency_id: string
  role: 'admin' | 'recruiter' | 'viewer'
  full_name: string | null
  email: string
}

/**
 * Get the current authenticated user and their agency_id.
 * Wrapped in React.cache so multiple server components in a single render tree
 * share one DB round-trip.
 */
export const getAgencyUser = cache(async (): Promise<AgencyUser | null> => {
  const supabase = await createServerSupabaseClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) return null

  const { data, error } = await supabase
    .from('users')
    .select('id, agency_id, role, full_name, email')
    .eq('id', user.id)
    .single()

  if (error || !data) return null
  return data as AgencyUser
})
