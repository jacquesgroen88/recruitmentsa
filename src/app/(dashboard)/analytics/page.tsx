import { createServerSupabaseClient } from '@/lib/supabase-server'
import { getAgencyUser } from '@/lib/auth-helpers'
import { AnalyticsView } from '@/components/analytics/analytics-view'

const STAGE_LABELS: Record<string, string> = {
  cv_review: 'CV Review', video_screen: 'Video Screen', first_interview: '1st Interview',
  second_interview: '2nd Interview', client_shortlist: 'Client Shortlist',
  client_interview: 'Client Interview', offer: 'Offer',
}

const EE_NON_WHITE = ['african_male', 'african_female', 'coloured_male', 'coloured_female',
  'indian_male', 'indian_female', 'person_with_disability']

export default async function AnalyticsPage() {
  const user = await getAgencyUser()
  if (!user) return null

  const supabase = await createServerSupabaseClient()

  const twelveMonthsAgo = new Date()
  twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 12)
  const monthStart = new Date()
  monthStart.setDate(1)
  monthStart.setHours(0, 0, 0, 0)
  const yearStart = new Date(new Date().getFullYear(), 0, 1)

  const [
    { data: placementsRaw },
    { data: applicationsRaw },
    { data: jobsFilledRaw },
  ] = await Promise.all([
    supabase
      .from('placements')
      .select('placement_date, placement_fee_amount, invoice_paid, ee_contribution, candidate:candidates(source)')
      .eq('agency_id', user.agency_id)
      .gte('placement_date', twelveMonthsAgo.toISOString().split('T')[0]),

    supabase
      .from('applications')
      .select('stage')
      .eq('agency_id', user.agency_id)
      .not('stage', 'in', '("placed","rejected","withdrawn")'),

    supabase
      .from('jobs')
      .select('created_at, filled_date')
      .eq('agency_id', user.agency_id)
      .eq('status', 'filled')
      .not('filled_date', 'is', null),
  ])

  // Monthly revenue + placements (last 12 months)
  const monthlyMap: Record<string, { placements: number; revenue: number }> = {}
  for (let i = 11; i >= 0; i--) {
    const d = new Date()
    d.setDate(1)
    d.setMonth(d.getMonth() - i)
    const key = d.toLocaleDateString('en-ZA', { month: 'short', year: '2-digit' })
    monthlyMap[key] = { placements: 0, revenue: 0 }
  }

  for (const p of placementsRaw ?? []) {
    const d = new Date(p.placement_date)
    const key = d.toLocaleDateString('en-ZA', { month: 'short', year: '2-digit' })
    if (monthlyMap[key]) {
      monthlyMap[key].placements += 1
      if (p.invoice_paid) monthlyMap[key].revenue += p.placement_fee_amount
    }
  }

  const monthly = Object.entries(monthlyMap).map(([month, v]) => ({ month, ...v }))

  // Pipeline stages
  const stageCounts: Record<string, number> = {}
  for (const a of applicationsRaw ?? []) {
    stageCounts[a.stage] = (stageCounts[a.stage] ?? 0) + 1
  }
  const stages = Object.entries(stageCounts)
    .map(([stage, count]) => ({ stage: STAGE_LABELS[stage] ?? stage, count }))
    .sort((a, b) => b.count - a.count)

  // Source ROI
  const sourceMap: Record<string, number> = {}
  for (const p of placementsRaw ?? []) {
    const src = (p.candidate as { source?: string } | null)?.source ?? 'Unknown'
    sourceMap[src] = (sourceMap[src] ?? 0) + 1
  }
  const sources = Object.entries(sourceMap)
    .map(([source, placements]) => ({ source, placements, avgFee: 0 }))
    .sort((a, b) => b.placements - a.placements)
    .slice(0, 6)

  // EE by month
  const eeMonthMap: Record<string, { total: number; ee: number }> = {}
  for (const p of placementsRaw ?? []) {
    const d = new Date(p.placement_date)
    const key = d.toLocaleDateString('en-ZA', { month: 'short', year: '2-digit' })
    if (!eeMonthMap[key]) eeMonthMap[key] = { total: 0, ee: 0 }
    eeMonthMap[key].total += 1
    if (p.ee_contribution && EE_NON_WHITE.includes(p.ee_contribution)) eeMonthMap[key].ee += 1
  }
  const eeByMonth = Object.entries(eeMonthMap).map(([month, v]) => ({
    month,
    eeRate: v.total > 0 ? Math.round(v.ee / v.total * 100) : 0,
  }))

  // KPIs
  const mtdPlacements = (placementsRaw ?? []).filter(
    p => new Date(p.placement_date) >= monthStart
  )
  const totalRevenueMtd = mtdPlacements.filter(p => p.invoice_paid).reduce((s, p) => s + p.placement_fee_amount, 0)

  const avgTimeToFill = (() => {
    const filled = (jobsFilledRaw ?? []).filter(j => j.filled_date)
    if (filled.length === 0) return 0
    const total = filled.reduce((sum, j) => {
      const created = new Date(j.created_at)
      const filled = new Date(j.filled_date!)
      return sum + Math.floor((filled.getTime() - created.getTime()) / 86400000)
    }, 0)
    return Math.round(total / filled.length)
  })()

  const ytdPlacements = (placementsRaw ?? []).filter(p => new Date(p.placement_date) >= yearStart)
  const ytdEE = ytdPlacements.filter(p => p.ee_contribution && EE_NON_WHITE.includes(p.ee_contribution))
  const eeRateYtd = ytdPlacements.length > 0 ? Math.round(ytdEE.length / ytdPlacements.length * 100) : 0

  return (
    <AnalyticsView
      monthly={monthly}
      stages={stages}
      sources={sources}
      eeByMonth={eeByMonth}
      kpis={{
        totalRevenueMtd,
        totalPlacementsMtd: mtdPlacements.length,
        avgTimeToFill,
        eeRateYtd,
      }}
    />
  )
}
