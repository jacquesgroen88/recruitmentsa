import { createServerSupabaseClient } from '@/lib/supabase-server'
import { getAgencyUser } from '@/lib/auth-helpers'
import { ClientsTable } from '@/components/clients/clients-table'
import type { Client } from '@/types'

export default async function ClientsPage() {
  const user = await getAgencyUser()
  if (!user) return null

  const supabase = await createServerSupabaseClient()

  const [
    { data: clients },
    { data: openJobsData },
    { data: placementsData },
  ] = await Promise.all([
    supabase
      .from('clients')
      .select('*')
      .eq('agency_id', user.agency_id)
      .order('company_name', { ascending: true }),

    supabase
      .from('jobs')
      .select('client_id')
      .eq('agency_id', user.agency_id)
      .eq('status', 'active'),

    supabase
      .from('placements')
      .select('client_id')
      .eq('agency_id', user.agency_id),
  ])

  // Build count maps
  const openJobCounts: Record<string, number> = {}
  for (const j of openJobsData ?? []) {
    openJobCounts[j.client_id] = (openJobCounts[j.client_id] ?? 0) + 1
  }

  const placementCounts: Record<string, number> = {}
  for (const p of placementsData ?? []) {
    placementCounts[p.client_id] = (placementCounts[p.client_id] ?? 0) + 1
  }

  return (
    <ClientsTable
      initialClients={(clients ?? []) as Client[]}
      openJobCounts={openJobCounts}
      placementCounts={placementCounts}
    />
  )
}
