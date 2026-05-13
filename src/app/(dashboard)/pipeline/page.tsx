import { createServerSupabaseClient } from '@/lib/supabase-server'
import { getAgencyUser } from '@/lib/auth-helpers'
import { PipelineBoard } from '@/components/pipeline/pipeline-board'
import type { PipelineCandidate } from '@/components/pipeline/pipeline-board'

export default async function PipelinePage() {
  const user = await getAgencyUser()
  if (!user) return null

  const supabase = await createServerSupabaseClient()

  const { data } = await supabase
    .from('applications')
    .select(`
      id,
      stage,
      ai_score,
      source,
      created_at,
      updated_at,
      candidate:candidates(first_name, last_name, ee_designated_group, desired_salary_ctc),
      job:jobs(title, client:clients(company_name))
    `)
    .eq('agency_id', user.agency_id)
    .not('stage', 'in', '(placed,rejected,withdrawn)')
    .order('created_at', { ascending: false })
    .limit(300)

  type AppRow = {
    id: string
    stage: string
    ai_score?: number
    source?: string
    created_at: string
    updated_at: string
    candidate?: { first_name: string; last_name: string; ee_designated_group?: string; desired_salary_ctc?: number }
    job?: { title: string; client?: { company_name: string } }
  }
  const initialCandidates: PipelineCandidate[] = ((data ?? []) as unknown as AppRow[]).map((app) => {
    const updatedAt = new Date(app.updated_at ?? app.created_at)
    const daysInStage = Math.floor((Date.now() - updatedAt.getTime()) / 86400000)

    return {
      id: app.id,
      name: app.candidate
        ? `${app.candidate.first_name} ${app.candidate.last_name}`
        : 'Unknown',
      role: app.job?.title ?? '—',
      client: app.job?.client?.company_name ?? '—',
      stage: app.stage as PipelineCandidate['stage'],
      aiScore: app.ai_score ?? undefined,
      eeGroup: app.candidate?.ee_designated_group ?? undefined,
      source: app.source ?? undefined,
      daysInStage,
      salaryCtc: app.candidate?.desired_salary_ctc ?? undefined,
    }
  })

  return (
    <div className="space-y-4 h-full">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Pipeline</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            {initialCandidates.length} active applications · drag to advance stages
          </p>
        </div>
      </div>
      <PipelineBoard initialCandidates={initialCandidates} />
    </div>
  )
}
