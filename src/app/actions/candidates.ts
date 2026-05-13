'use server'

import { revalidatePath } from 'next/cache'
import { createServerSupabaseClient } from '@/lib/supabase-server'
import { getAgencyUser } from '@/lib/auth-helpers'
import type { CandidateStatus } from '@/types'

export async function createCandidate(formData: FormData) {
  const user = await getAgencyUser()
  if (!user) throw new Error('Unauthorized')

  const skillsRaw = (formData.get('skills') as string | null) ?? ''
  const skills = skillsRaw
    .split(',')
    .map(s => s.trim())
    .filter(Boolean)

  const popiaConsent = formData.get('popia_consent_given') === 'true'
  const now = new Date().toISOString()
  const twoYears = new Date(Date.now() + 2 * 365 * 24 * 60 * 60 * 1000).toISOString()

  const supabase = await createServerSupabaseClient()
  const { error } = await supabase.from('candidates').insert({
    agency_id: user.agency_id,
    first_name: formData.get('first_name') as string,
    last_name: formData.get('last_name') as string,
    email: formData.get('email') as string,
    phone: (formData.get('phone') as string) || null,
    province: (formData.get('province') as string) || null,
    current_job_title: (formData.get('current_job_title') as string) || null,
    current_employer: (formData.get('current_employer') as string) || null,
    desired_salary_ctc: formData.get('desired_salary_ctc')
      ? Number(formData.get('desired_salary_ctc'))
      : null,
    notice_period_weeks: formData.get('notice_period_weeks')
      ? Number(formData.get('notice_period_weeks'))
      : null,
    ee_designated_group: (formData.get('ee_designated_group') as string) || 'not_specified',
    source: (formData.get('source') as string) || null,
    skills,
    industries: [],
    status: 'active',
    popia_consent_given: popiaConsent,
    popia_consent_date: popiaConsent ? now : null,
    popia_expiry_date: popiaConsent ? twoYears : null,
  })

  if (error) throw new Error(error.message)

  revalidatePath('/candidates')
}

export async function updateCandidateStatus(id: string, status: CandidateStatus) {
  const user = await getAgencyUser()
  if (!user) throw new Error('Unauthorized')

  const supabase = await createServerSupabaseClient()
  const { error } = await supabase
    .from('candidates')
    .update({ status, updated_at: new Date().toISOString() })
    .eq('id', id)
    .eq('agency_id', user.agency_id) // RLS safety

  if (error) throw new Error(error.message)
  revalidatePath('/candidates')
}
