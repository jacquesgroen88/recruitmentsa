import { createServerSupabaseClient } from '@/lib/supabase-server'
import { getAgencyUser } from '@/lib/auth-helpers'
import { PlacementsTable } from '@/components/placements/placements-table'

export default async function PlacementsPage() {
  const user = await getAgencyUser()
  if (!user) return null

  const supabase = await createServerSupabaseClient()

  const { data } = await supabase
    .from('placements')
    .select(`
      *,
      candidate:candidates(first_name, last_name),
      job:jobs(title),
      client:clients(company_name)
    `)
    .eq('agency_id', user.agency_id)
    .order('placement_date', { ascending: false })
    .limit(200)

  const placements = (data ?? []).map((p: {
    id: string
    candidate?: { first_name: string; last_name: string }
    job?: { title: string }
    client?: { company_name: string }
    placement_date: string
    start_date: string
    salary_ctc: number
    placement_fee_percentage: number
    placement_fee_amount: number
    invoice_paid: boolean
    invoice_paid_date?: string
    guarantee_end_date: string
    probation_passed?: boolean
    probation_end_date: string
    [key: string]: unknown
  }) => ({
    ...p,
    candidateName: p.candidate
      ? `${p.candidate.first_name} ${p.candidate.last_name}`
      : 'Unknown',
    jobTitle: p.job?.title ?? '—',
    clientName: p.client?.company_name ?? '—',
  }))

  // Compute MTD stats
  const now = new Date()
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)

  const mtd = placements.filter(p => new Date(p.placement_date) >= monthStart)
  const revenueMtd = mtd.filter(p => p.invoice_paid).reduce((s, p) => s + p.placement_fee_amount, 0)
  const unpaidFees = placements.filter(p => !p.invoice_paid).reduce((s, p) => s + p.placement_fee_amount, 0)
  const probationDecided = placements.filter(p => p.probation_passed !== null && p.probation_passed !== undefined)
  const probationPassRate = probationDecided.length > 0
    ? Math.round(probationDecided.filter(p => p.probation_passed).length / probationDecided.length * 100)
    : 0

  return (
    <PlacementsTable
      placements={placements as Parameters<typeof PlacementsTable>[0]['placements']}
      stats={{
        revenueMtd,
        unpaidFees,
        placementsMtd: mtd.length,
        probationPassRate,
      }}
    />
  )
}
