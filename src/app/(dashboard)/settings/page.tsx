import { createServerSupabaseClient } from '@/lib/supabase-server'
import { getAgencyUser } from '@/lib/auth-helpers'
import { SettingsView } from '@/components/settings/settings-view'

export default async function SettingsPage() {
  const user = await getAgencyUser()
  if (!user) return null

  const supabase = await createServerSupabaseClient()

  const { data: agency } = await supabase
    .from('agencies')
    .select('*')
    .eq('id', user.agency_id)
    .single()

  const { data: userData } = await supabase
    .from('users')
    .select('id, full_name, email, role')
    .eq('id', user.id)
    .single()

  return <SettingsView agency={agency} user={userData} />
}
