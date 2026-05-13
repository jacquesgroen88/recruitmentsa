'use server'

import { revalidatePath } from 'next/cache'
import { createServerSupabaseClient } from '@/lib/supabase-server'
import { getAgencyUser } from '@/lib/auth-helpers'
import type { PipelineStage } from '@/types'

export async function advanceStage(applicationId: string, newStage: PipelineStage) {
  const user = await getAgencyUser()
  if (!user) throw new Error('Unauthorized')

  const supabase = await createServerSupabaseClient()

  const { data: app } = await supabase
    .from('applications')
    .select('stage')
    .eq('id', applicationId)
    .eq('agency_id', user.agency_id)
    .single()

  if (!app) throw new Error('Application not found')

  const [{ error: updateError }, { error: historyError }] = await Promise.all([
    supabase
      .from('applications')
      .update({ stage: newStage, updated_at: new Date().toISOString() })
      .eq('id', applicationId)
      .eq('agency_id', user.agency_id),
    supabase
      .from('pipeline_history')
      .insert({
        application_id: applicationId,
        from_stage: app.stage,
        to_stage: newStage,
        changed_by: user.id,
        notes: null,
      }),
  ])

  if (updateError) throw new Error(updateError.message)
  if (historyError) throw new Error(historyError.message)

  revalidatePath('/pipeline')
}

export async function rejectApplication(applicationId: string, reason?: string) {
  const user = await getAgencyUser()
  if (!user) throw new Error('Unauthorized')

  const supabase = await createServerSupabaseClient()

  const { data: app } = await supabase
    .from('applications')
    .select('stage')
    .eq('id', applicationId)
    .eq('agency_id', user.agency_id)
    .single()

  if (!app) throw new Error('Application not found')

  const [{ error: updateError }, { error: historyError }] = await Promise.all([
    supabase
      .from('applications')
      .update({
        stage: 'rejected',
        rejection_reason: reason ?? null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', applicationId)
      .eq('agency_id', user.agency_id),
    supabase
      .from('pipeline_history')
      .insert({
        application_id: applicationId,
        from_stage: app.stage,
        to_stage: 'rejected',
        changed_by: user.id,
        notes: reason ?? null,
      }),
  ])

  if (updateError) throw new Error(updateError.message)
  if (historyError) throw new Error(historyError.message)

  revalidatePath('/pipeline')
}

export async function placeCandidate(
  applicationId: string,
  opts: { startDate: string; salaryCtc: number }
) {
  const user = await getAgencyUser()
  if (!user) throw new Error('Unauthorized')

  const supabase = await createServerSupabaseClient()

  const { data: app, error: fetchError } = await supabase
    .from('applications')
    .select(`
      id, stage, candidate_id, job_id, agency_id,
      candidate:candidates(id, ee_designated_group),
      job:jobs(id, client_id, placement_fee_percentage,
        client:clients(placement_fee_percentage))
    `)
    .eq('id', applicationId)
    .eq('agency_id', user.agency_id)
    .single()

  if (fetchError || !app) throw new Error('Application not found')

  const job = (app.job as unknown) as {
    id: string
    client_id: string
    placement_fee_percentage?: number
    client?: { placement_fee_percentage?: number }
  } | null
  const candidate = (app.candidate as unknown) as {
    id: string
    ee_designated_group?: string
  } | null

  if (!job || !candidate) throw new Error('Job or candidate data missing')

  const feePercent = job.placement_fee_percentage ?? job.client?.placement_fee_percentage ?? 15
  const feeAmount = Math.round(opts.salaryCtc * 12 * (feePercent / 100))

  const placementDate = new Date().toISOString().split('T')[0]

  const startDateObj = new Date(opts.startDate)
  const guaranteeEndObj = new Date(startDateObj)
  guaranteeEndObj.setMonth(guaranteeEndObj.getMonth() + 3)
  const guaranteeEndDate = guaranteeEndObj.toISOString().split('T')[0]

  const now = new Date().toISOString()

  // Run all mutations in parallel
  const results = await Promise.all([
    // 1. Update application to placed
    supabase
      .from('applications')
      .update({ stage: 'placed', updated_at: now })
      .eq('id', applicationId)
      .eq('agency_id', user.agency_id),

    // 2. Log pipeline history
    supabase.from('pipeline_history').insert({
      application_id: applicationId,
      from_stage: app.stage,
      to_stage: 'placed',
      changed_by: user.id,
      notes: `Placed at R${opts.salaryCtc.toLocaleString('en-ZA')}/month`,
    }),

    // 3. Create placement
    supabase.from('placements').insert({
      application_id: applicationId,
      candidate_id: app.candidate_id,
      job_id: app.job_id,
      client_id: job.client_id,
      placed_by: user.id,
      placement_date: placementDate,
      start_date: opts.startDate,
      salary_ctc: opts.salaryCtc,
      placement_fee_percentage: feePercent,
      placement_fee_amount: feeAmount,
      invoice_paid: false,
      guarantee_end_date: guaranteeEndDate,
      probation_end_date: guaranteeEndDate,
      ee_contribution: candidate.ee_designated_group ?? null,
      agency_id: user.agency_id,
    }),

    // 4. Mark candidate as placed
    supabase
      .from('candidates')
      .update({ status: 'placed', updated_at: now })
      .eq('id', app.candidate_id)
      .eq('agency_id', user.agency_id),

    // 5. Mark job as filled
    supabase
      .from('jobs')
      .update({ status: 'filled', filled_date: placementDate, updated_at: now })
      .eq('id', app.job_id)
      .eq('agency_id', user.agency_id),

    // 6. Log activity
    supabase.from('activities').insert({
      agency_id: user.agency_id,
      user_id: user.id,
      entity_type: 'placement',
      entity_id: applicationId,
      action: 'placed',
      metadata: {
        salary_ctc: opts.salaryCtc,
        placement_fee_amount: feeAmount,
        fee_percentage: feePercent,
      },
    }),
  ])

  const firstError = results.find(r => r.error)?.error
  if (firstError) throw new Error(firstError.message)

  revalidatePath('/pipeline')
  revalidatePath('/placements')
  revalidatePath('/dashboard')
}
