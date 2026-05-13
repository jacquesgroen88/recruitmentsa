import { createServerSupabaseClient } from '@/lib/supabase-server'
import { getAgencyUser } from '@/lib/auth-helpers'
import { EEReport } from '@/components/compliance/ee-report'

const EE_NON_WHITE = ['african_male', 'african_female', 'coloured_male', 'coloured_female',
  'indian_male', 'indian_female', 'person_with_disability']

export default async function CompliancePage() {
  const user = await getAgencyUser()
  if (!user) return null

  const supabase = await createServerSupabaseClient()

  const yearStart = new Date(new Date().getFullYear(), 0, 1).toISOString().split('T')[0]
  const today = new Date().toISOString().split('T')[0]

  const [
    { data: placementsRaw },
    { data: popiaRaw },
  ] = await Promise.all([
    supabase
      .from('placements')
      .select(`
        id, placement_date, ee_contribution,
        candidate:candidates(first_name, last_name),
        job:jobs(title, client:clients(company_name))
      `)
      .eq('agency_id', user.agency_id)
      .gte('placement_date', yearStart)
      .order('placement_date', { ascending: false }),

    supabase
      .from('candidates')
      .select('id, first_name, last_name, popia_consent_given, popia_expiry_date')
      .eq('agency_id', user.agency_id)
      .eq('status', 'active'),
  ])

  type PlacRow = {
    id: string
    placement_date: string
    ee_contribution?: string
    candidate?: { first_name: string; last_name: string }
    job?: { title: string; client?: { company_name: string } }
  }
  const placements = ((placementsRaw ?? []) as unknown as PlacRow[]).map((p) => ({
    id: p.id,
    placement_date: p.placement_date,
    candidateName: p.candidate ? `${p.candidate.first_name} ${p.candidate.last_name}` : '—',
    jobTitle: p.job?.title ?? '—',
    clientName: p.job?.client?.company_name ?? '—',
    eeGroup: p.ee_contribution ?? undefined,
    isEE: !!p.ee_contribution && EE_NON_WHITE.includes(p.ee_contribution),
  }))

  type PopiaRow = {
    id: string
    first_name: string
    last_name: string
    popia_consent_given: boolean
    popia_expiry_date?: string
  }
  const popiaIssues = ((popiaRaw ?? []) as PopiaRow[])
    .filter((c) => {
      if (!c.popia_consent_given) return true
      if (c.popia_expiry_date && new Date(c.popia_expiry_date) < new Date()) return true
      return false
    })
    .map((c) => ({
      id: c.id,
      name: `${c.first_name} ${c.last_name}`,
      status: (!c.popia_consent_given ? 'no_consent' : 'expired') as 'no_consent' | 'expired',
      expiryDate: c.popia_expiry_date,
    }))

  return (
    <EEReport
      placements={placements}
      popiaIssues={popiaIssues}
      defaultFrom={yearStart}
      defaultTo={today}
    />
  )
}
