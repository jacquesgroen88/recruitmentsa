import { createServerSupabaseClient } from '@/lib/supabase-server'
import { getAgencyUser } from '@/lib/auth-helpers'
import { JobsView } from '@/components/jobs/jobs-view'
import type { Job, Client } from '@/types'

export default async function JobsPage() {
  const user = await getAgencyUser()
  if (!user) return null

  const supabase = await createServerSupabaseClient()

  const [{ data: jobsData }, { data: clientsData }] = await Promise.all([
    supabase
      .from('jobs')
      .select('*, client:clients(id, company_name, placement_fee_percentage)')
      .eq('agency_id', user.agency_id)
      .order('created_at', { ascending: false })
      .limit(200),
    supabase
      .from('clients')
      .select('*')
      .eq('agency_id', user.agency_id)
      .eq('status', 'active')
      .order('company_name', { ascending: true }),
  ])

  return (
    <JobsView
      initialJobs={(jobsData ?? []) as Job[]}
      clients={(clientsData ?? []) as Client[]}
    />
  )
}
