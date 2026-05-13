import { createServerSupabaseClient } from '@/lib/supabase-server'
import { getAgencyUser } from '@/lib/auth-helpers'
import { CandidatesTable } from '@/components/candidates/candidates-table'
import type { Candidate } from '@/types'

export default async function CandidatesPage() {
  const user = await getAgencyUser()
  if (!user) return null

  const supabase = await createServerSupabaseClient()
  const { data } = await supabase
    .from('candidates')
    .select('*')
    .eq('agency_id', user.agency_id)
    .not('status', 'eq', 'blacklisted')
    .order('created_at', { ascending: false })
    .limit(500)

  return <CandidatesTable initialCandidates={(data ?? []) as Candidate[]} />
}
