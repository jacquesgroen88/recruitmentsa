import { NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase-server'
import { getAgencyUser } from '@/lib/auth-helpers'

const EE_NON_WHITE = ['african_male', 'african_female', 'coloured_male', 'coloured_female',
  'indian_male', 'indian_female', 'person_with_disability']

export async function GET(req: Request) {
  const user = await getAgencyUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const from = searchParams.get('from') ?? new Date(new Date().getFullYear(), 0, 1).toISOString().split('T')[0]
  const to = searchParams.get('to') ?? new Date().toISOString().split('T')[0]

  const supabase = await createServerSupabaseClient()
  const { data } = await supabase
    .from('placements')
    .select(`
      placement_date, salary_ctc, placement_fee_amount, ee_contribution,
      candidate:candidates(first_name, last_name, ee_designated_group),
      job:jobs(title, seniority_level, client:clients(company_name))
    `)
    .eq('agency_id', user.agency_id)
    .gte('placement_date', from)
    .lte('placement_date', to)
    .order('placement_date', { ascending: false })

  type ExportRow = {
    placement_date: string
    salary_ctc: number
    placement_fee_amount: number
    ee_contribution?: string
    candidate?: { first_name: string; last_name: string; ee_designated_group?: string }
    job?: { title: string; seniority_level?: string; client?: { company_name: string } }
  }
  const rows = ((data ?? []) as unknown) as ExportRow[]

  const headers = [
    'Date', 'Candidate', 'Role', 'Client', 'Seniority Level',
    'EE Group', 'EE Designated', 'Salary CTC', 'Placement Fee',
  ]

  const csvRows = rows.map(r => [
    r.placement_date,
    r.candidate ? `${r.candidate.first_name} ${r.candidate.last_name}` : '',
    r.job?.title ?? '',
    r.job?.client?.company_name ?? '',
    r.job?.seniority_level ?? '',
    r.ee_contribution ?? r.candidate?.ee_designated_group ?? '',
    r.ee_contribution && EE_NON_WHITE.includes(r.ee_contribution) ? 'Yes' : 'No',
    r.salary_ctc,
    r.placement_fee_amount,
  ].map(v => `"${String(v).replace(/"/g, '""')}"`).join(','))

  const csv = [headers.join(','), ...csvRows].join('\n')

  return new Response(csv, {
    headers: {
      'Content-Type': 'text/csv',
      'Content-Disposition': `attachment; filename="ee-report-${from}-to-${to}.csv"`,
    },
  })
}
