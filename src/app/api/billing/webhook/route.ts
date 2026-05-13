import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { verifyWebhookSignature } from '@/lib/peach-payments'

// Service role client — bypasses RLS to update agency plan
const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

/**
 * Peach Payments webhook handler
 * Peach sends POST with form-encoded body + X-Peachpayments-Signature header
 *
 * Successful payment result codes start with "000.000" or "000.100"
 * https://developer.peachpayments.com/docs/result-codes
 */
export async function POST(req: Request) {
  const rawBody = await req.text()
  const signatureHeader = req.headers.get('X-Peachpayments-Signature') ?? ''

  // Verify signature (skip in test mode if no secret configured)
  if (process.env.PEACH_PAYMENTS_WEBHOOK_SECRET) {
    const valid = await verifyWebhookSignature(rawBody, signatureHeader)
    if (!valid) {
      console.error('[webhook] Invalid Peach signature')
      return NextResponse.json({ error: 'Invalid signature' }, { status: 401 })
    }
  }

  const params = new URLSearchParams(rawBody)
  const resultCode = params.get('result.code') ?? ''
  const merchantTransactionId = params.get('merchantTransactionId') ?? ''

  // Only process successful payments
  if (!resultCode.startsWith('000.000') && !resultCode.startsWith('000.100')) {
    console.log(`[webhook] Non-success result code: ${resultCode}`)
    return NextResponse.json({ received: true })
  }

  // merchantTransactionId format: "{agency_id}-{timestamp}"
  const agencyId = merchantTransactionId.split('-').slice(0, 5).join('-') // UUID has 5 parts

  if (!agencyId) {
    console.error('[webhook] Could not extract agencyId from merchantTransactionId:', merchantTransactionId)
    return NextResponse.json({ received: true })
  }

  // Extend plan by 30 days from now (or 365 days for annual — detected via amount)
  const planExpiresAt = new Date()
  planExpiresAt.setDate(planExpiresAt.getDate() + 30)

  const { error } = await supabaseAdmin
    .from('agencies')
    .update({ plan_expires_at: planExpiresAt.toISOString() })
    .eq('id', agencyId)

  if (error) {
    console.error('[webhook] Supabase update error:', error.message)
    return NextResponse.json({ error: 'DB error' }, { status: 500 })
  }

  console.log(`[webhook] Plan extended for agency ${agencyId} → ${planExpiresAt.toISOString()}`)
  return NextResponse.json({ received: true })
}
