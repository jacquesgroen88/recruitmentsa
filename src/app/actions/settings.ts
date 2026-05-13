'use server'

import { revalidatePath } from 'next/cache'
import { createServerSupabaseClient } from '@/lib/supabase-server'
import { getAgencyUser } from '@/lib/auth-helpers'

export async function updateAgency(formData: FormData) {
  const user = await getAgencyUser()
  if (!user) throw new Error('Unauthorized')

  const supabase = await createServerSupabaseClient()
  const { error } = await supabase
    .from('agencies')
    .update({
      name: formData.get('name') as string,
      email: formData.get('email') as string,
      phone: (formData.get('phone') as string) || null,
      province: (formData.get('province') as string) || null,
      bbee_level: formData.get('bbee_level') ? Number(formData.get('bbee_level')) : null,
      information_officer_name: (formData.get('information_officer_name') as string) || null,
      information_officer_email: (formData.get('information_officer_email') as string) || null,
    })
    .eq('id', user.agency_id)

  if (error) throw new Error(error.message)
  revalidatePath('/settings')
}

export async function updateUser(formData: FormData) {
  const user = await getAgencyUser()
  if (!user) throw new Error('Unauthorized')

  const supabase = await createServerSupabaseClient()
  const { error } = await supabase
    .from('users')
    .update({
      full_name: formData.get('full_name') as string,
    })
    .eq('id', user.id)
    .eq('agency_id', user.agency_id)

  if (error) throw new Error(error.message)
  revalidatePath('/settings')
}
