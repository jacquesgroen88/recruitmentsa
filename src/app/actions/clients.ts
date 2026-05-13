'use server'

import { revalidatePath } from 'next/cache'
import { createServerSupabaseClient } from '@/lib/supabase-server'
import { getAgencyUser } from '@/lib/auth-helpers'

export async function createClient(formData: FormData) {
  const user = await getAgencyUser()
  if (!user) throw new Error('Unauthorized')

  const supabase = await createServerSupabaseClient()
  const { error } = await supabase.from('clients').insert({
    agency_id: user.agency_id,
    company_name: formData.get('company_name') as string,
    industry: (formData.get('industry') as string) || null,
    province: (formData.get('province') as string) || null,
    website: (formData.get('website') as string) || null,
    primary_contact_name: (formData.get('primary_contact_name') as string) || null,
    primary_contact_email: (formData.get('primary_contact_email') as string) || null,
    primary_contact_phone: (formData.get('primary_contact_phone') as string) || null,
    placement_fee_percentage: formData.get('placement_fee_percentage')
      ? Number(formData.get('placement_fee_percentage'))
      : 15,
    ee_target_percentage: formData.get('ee_target_percentage')
      ? Number(formData.get('ee_target_percentage'))
      : null,
    bbee_level: formData.get('bbee_level')
      ? Number(formData.get('bbee_level'))
      : null,
    payment_terms_days: formData.get('payment_terms_days')
      ? Number(formData.get('payment_terms_days'))
      : 30,
    notes: (formData.get('notes') as string) || null,
    status: 'active',
  })

  if (error) throw new Error(error.message)
  revalidatePath('/clients')
  revalidatePath('/jobs')
}

export async function updateClient(id: string, formData: FormData) {
  const user = await getAgencyUser()
  if (!user) throw new Error('Unauthorized')

  const supabase = await createServerSupabaseClient()
  const { error } = await supabase
    .from('clients')
    .update({
      company_name: formData.get('company_name') as string,
      industry: (formData.get('industry') as string) || null,
      province: (formData.get('province') as string) || null,
      website: (formData.get('website') as string) || null,
      primary_contact_name: (formData.get('primary_contact_name') as string) || null,
      primary_contact_email: (formData.get('primary_contact_email') as string) || null,
      primary_contact_phone: (formData.get('primary_contact_phone') as string) || null,
      placement_fee_percentage: formData.get('placement_fee_percentage')
        ? Number(formData.get('placement_fee_percentage'))
        : 15,
      ee_target_percentage: formData.get('ee_target_percentage')
        ? Number(formData.get('ee_target_percentage'))
        : null,
      bbee_level: formData.get('bbee_level')
        ? Number(formData.get('bbee_level'))
        : null,
      payment_terms_days: formData.get('payment_terms_days')
        ? Number(formData.get('payment_terms_days'))
        : 30,
      notes: (formData.get('notes') as string) || null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
    .eq('agency_id', user.agency_id)

  if (error) throw new Error(error.message)
  revalidatePath('/clients')
}

export async function updateClientStatus(id: string, status: 'active' | 'inactive' | 'prospect') {
  const user = await getAgencyUser()
  if (!user) throw new Error('Unauthorized')

  const supabase = await createServerSupabaseClient()
  const { error } = await supabase
    .from('clients')
    .update({ status, updated_at: new Date().toISOString() })
    .eq('id', id)
    .eq('agency_id', user.agency_id)

  if (error) throw new Error(error.message)
  revalidatePath('/clients')
}
