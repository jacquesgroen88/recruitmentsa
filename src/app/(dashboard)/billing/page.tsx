import { createServerSupabaseClient } from '@/lib/supabase-server'
import { getAgencyUser } from '@/lib/auth-helpers'
import { PlanCards } from '@/components/billing/plan-cards'

export default async function BillingPage() {
  const user = await getAgencyUser()
  if (!user) return null

  const supabase = await createServerSupabaseClient()
  const { data: agency } = await supabase
    .from('agencies')
    .select('plan, plan_expires_at')
    .eq('id', user.agency_id)
    .single()

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Plans & Billing</h1>
        <p className="text-sm text-gray-500 mt-0.5">
          The most affordable AI-native recruitment platform in South Africa
        </p>
      </div>
      <PlanCards
        currentPlan={agency?.plan ?? 'solo'}
        planExpiresAt={agency?.plan_expires_at ?? null}
      />
    </div>
  )
}
