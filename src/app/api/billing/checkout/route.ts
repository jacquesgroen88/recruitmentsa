import { NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase-server'
import { getAgencyUser } from '@/lib/auth-helpers'
import { createCheckoutSession, PLAN_AMOUNTS } from '@/lib/peach-payments'

export async function POST(req: Request) {
  const user = await getAgencyUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { plan, billing } = await req.json() as { plan: string; billing: 'monthly' | 'annual' }

  const planConfig = PLAN_AMOUNTS[plan]
  if (!planConfig) return NextResponse.json({ error: 'Invalid plan' }, { status: 400 })

  const amount = billing === 'annual' ? planConfig.annual : planConfig.monthly

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'
  const merchantTransactionId = `${user.agency_id}-${Date.now()}`

  const supabase = await createServerSupabaseClient()
  const { data: agency } = await supabase
    .from('agencies')
    .select('email, name')
    .eq('id', user.agency_id)
    .single()

  const session = await createCheckoutSession({
    amount,
    merchantTransactionId,
    description: `SATalentPro ${planConfig.label} Plan (${billing})`,
    customerEmail: agency?.email,
    returnUrl: `${baseUrl}/billing/success?plan=${plan}&billing=${billing}`,
    cancelUrl: `${baseUrl}/billing/cancel`,
  })

  return NextResponse.json({ checkoutId: session.checkoutId, redirectUrl: session.redirectUrl })
}
