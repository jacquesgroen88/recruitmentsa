'use server'

import { revalidatePath } from 'next/cache'
import { createServerSupabaseClient } from '@/lib/supabase-server'
import { getAgencyUser } from '@/lib/auth-helpers'

export async function markInvoicePaid(id: string, paidDate: string) {
  const user = await getAgencyUser()
  if (!user) throw new Error('Unauthorized')

  const supabase = await createServerSupabaseClient()
  const { error } = await supabase
    .from('placements')
    .update({
      invoice_paid: true,
      invoice_paid_date: paidDate,
    })
    .eq('id', id)
    .eq('agency_id', user.agency_id)

  if (error) throw new Error(error.message)
  revalidatePath('/placements')
  revalidatePath('/dashboard')
}

export async function updateProbationResult(id: string, passed: boolean) {
  const user = await getAgencyUser()
  if (!user) throw new Error('Unauthorized')

  const supabase = await createServerSupabaseClient()
  const { error } = await supabase
    .from('placements')
    .update({ probation_passed: passed })
    .eq('id', id)
    .eq('agency_id', user.agency_id)

  if (error) throw new Error(error.message)
  revalidatePath('/placements')
}
