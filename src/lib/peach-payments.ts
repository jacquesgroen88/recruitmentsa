/**
 * Peach Payments — Checkout JS hosted checkout integration
 * Docs: https://developer.peachpayments.com/docs/checkout-js
 */

const PEACH_BASE_URL = process.env.PEACH_PAYMENTS_TEST_MODE === 'true'
  ? 'https://testsecure.peachpayments.com'
  : 'https://secure.peachpayments.com'

const ENTITY_ID = process.env.PEACH_PAYMENTS_ENTITY_ID!
const ACCESS_TOKEN = process.env.PEACH_PAYMENTS_ACCESS_TOKEN!

export interface CheckoutSessionRequest {
  amount: number        // ZAR cents (e.g. 89900 for R899)
  merchantTransactionId: string
  description: string
  customerEmail?: string
  returnUrl: string
  cancelUrl: string
}

export interface CheckoutSessionResponse {
  checkoutId: string
  redirectUrl: string
}

export async function createCheckoutSession(
  req: CheckoutSessionRequest
): Promise<CheckoutSessionResponse> {
  // Peach Payments Checkout JS — create a server-side checkout ID
  const body = new URLSearchParams({
    entityId: ENTITY_ID,
    amount: (req.amount / 100).toFixed(2), // Peach expects decimal ZAR (not cents)
    currency: 'ZAR',
    paymentType: 'DB',
    merchantTransactionId: req.merchantTransactionId,
    'customParameters[SHOPPER_resultUrl]': req.returnUrl,
    'customParameters[SHOPPER_cancelUrl]': req.cancelUrl,
    descriptor: req.description,
    ...(req.customerEmail ? { 'customer.email': req.customerEmail } : {}),
  })

  const res = await fetch(`${PEACH_BASE_URL}/v1/checkouts`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${ACCESS_TOKEN}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: body.toString(),
  })

  if (!res.ok) {
    const text = await res.text()
    throw new Error(`Peach Payments error: ${res.status} ${text}`)
  }

  const data = await res.json() as { id: string; result?: { code: string } }
  if (!data.id) throw new Error('No checkout ID returned from Peach Payments')

  return {
    checkoutId: data.id,
    redirectUrl: `${PEACH_BASE_URL}/v1/checkouts/${data.id}/payment`,
  }
}

export const PLAN_AMOUNTS: Record<string, { monthly: number; annual: number; label: string }> = {
  solo:   { monthly: 89900,  annual: 861600,  label: 'Solo' },
  agency: { monthly: 249900, annual: 2399040, label: 'Agency' },
  scale:  { monthly: 599900, annual: 5759040, label: 'Scale' },
}

/**
 * Verify Peach webhook HMAC-SHA256 signature
 * Peach sends: X-Peachpayments-Signature: sha256=<hex>
 */
export async function verifyWebhookSignature(
  payload: string,
  signatureHeader: string
): Promise<boolean> {
  const secret = process.env.PEACH_PAYMENTS_WEBHOOK_SECRET
  if (!secret) return false

  const expected = signatureHeader.replace(/^sha256=/, '')

  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  )

  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payload))
  const hex = Array.from(new Uint8Array(sig)).map(b => b.toString(16).padStart(2, '0')).join('')

  return hex === expected
}
