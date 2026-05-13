'use server'

import { revalidatePath } from 'next/cache'
import { createServerSupabaseClient } from '@/lib/supabase-server'
import { getAgencyUser } from '@/lib/auth-helpers'
import type { JobStatus } from '@/types'

export async function createJob(formData: FormData) {
  const user = await getAgencyUser()
  if (!user) throw new Error('Unauthorized')

  const requirementsRaw = (formData.get('requirements') as string | null) ?? ''
  const requirements = requirementsRaw.split('\n').map(s => s.trim()).filter(Boolean)

  const aiAnalysisRaw = formData.get('ai_analysis') as string | null
  let ai_analysis = null
  if (aiAnalysisRaw) {
    try { ai_analysis = JSON.parse(aiAnalysisRaw) } catch { /* ignore */ }
  }

  const supabase = await createServerSupabaseClient()
  const { error } = await supabase.from('jobs').insert({
    agency_id: user.agency_id,
    client_id: formData.get('client_id') as string,
    title: formData.get('title') as string,
    job_type: (formData.get('job_type') as string) || 'permanent',
    seniority_level: (formData.get('seniority_level') as string) || 'mid',
    province: (formData.get('province') as string) || null,
    city: (formData.get('city') as string) || null,
    remote_option: (formData.get('remote_option') as string) || 'onsite',
    salary_min_ctc: formData.get('salary_min_ctc') ? Number(formData.get('salary_min_ctc')) : null,
    salary_max_ctc: formData.get('salary_max_ctc') ? Number(formData.get('salary_max_ctc')) : null,
    salary_visible: true,
    description: (formData.get('description') as string) || '',
    requirements,
    ee_priority: formData.get('ee_priority') === 'true',
    status: 'active',
    ai_analysis,
    created_by: user.id,
  })

  if (error) throw new Error(error.message)
  revalidatePath('/jobs')
}

export async function updateJobStatus(id: string, status: JobStatus) {
  const user = await getAgencyUser()
  if (!user) throw new Error('Unauthorized')

  const supabase = await createServerSupabaseClient()
  const updates: Record<string, unknown> = { status, updated_at: new Date().toISOString() }
  if (status === 'filled') updates.filled_date = new Date().toISOString().split('T')[0]

  const { error } = await supabase
    .from('jobs')
    .update(updates)
    .eq('id', id)
    .eq('agency_id', user.agency_id)

  if (error) throw new Error(error.message)
  revalidatePath('/jobs')
}
