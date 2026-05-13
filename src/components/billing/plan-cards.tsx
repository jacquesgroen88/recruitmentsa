'use client'

import { useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { CheckCircle2, Zap, Building2, TrendingUp } from 'lucide-react'
import { cn } from '@/lib/utils'

const PLANS = [
  {
    id: 'solo',
    label: 'Solo',
    icon: Zap,
    monthlyPrice: 899,
    annualPrice: 719, // 20% off
    description: 'Perfect for independent recruiters',
    color: 'border-gray-200',
    badgeColor: 'bg-gray-100 text-gray-700',
    features: [
      '1 user',
      'Up to 5 active jobs',
      'Unlimited candidates',
      'AI JD analysis',
      'Pipeline board',
      'EE & POPIA compliance tracking',
      'Email support',
    ],
  },
  {
    id: 'agency',
    label: 'Agency',
    icon: Building2,
    monthlyPrice: 2499,
    annualPrice: 1999,
    description: 'For growing recruitment agencies',
    color: 'border-green-500',
    badgeColor: 'bg-green-700 text-white',
    popular: true,
    features: [
      'Up to 10 users',
      'Unlimited jobs',
      'Unlimited candidates',
      'AI candidate scoring',
      'Full pipeline management',
      'Placements & revenue tracking',
      'Analytics dashboard',
      'EE & POPIA compliance',
      'Priority email support',
    ],
  },
  {
    id: 'scale',
    label: 'Scale',
    icon: TrendingUp,
    monthlyPrice: 5999,
    annualPrice: 4799,
    description: 'For large agencies and RPO firms',
    color: 'border-purple-400',
    badgeColor: 'bg-purple-700 text-white',
    features: [
      'Unlimited users',
      'Unlimited everything',
      'All Agency features',
      'White-label client portal',
      'API access',
      'Custom integrations',
      'Dedicated account manager',
      'Phone + email support',
    ],
  },
]

interface Props {
  currentPlan: string
  planExpiresAt: string | null
}

export function PlanCards({ currentPlan, planExpiresAt }: Props) {
  const [billing, setBilling] = useState<'monthly' | 'annual'>('monthly')
  const [loading, setLoading] = useState<string | null>(null)

  const isExpired = planExpiresAt && new Date(planExpiresAt) < new Date()

  async function selectPlan(planId: string) {
    setLoading(planId)
    try {
      const res = await fetch('/api/billing/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan: planId, billing }),
      })
      if (!res.ok) {
        const err = await res.json() as { error?: string }
        throw new Error(err.error ?? 'Checkout failed')
      }
      const data = await res.json() as { redirectUrl: string }
      window.location.href = data.redirectUrl
    } catch (err) {
      console.error(err)
      alert('Could not start checkout. Please try again.')
      setLoading(null)
    }
  }

  return (
    <div className="space-y-6">
      {/* Billing toggle */}
      <div className="flex items-center gap-3 justify-center">
        <button
          onClick={() => setBilling('monthly')}
          className={cn('px-4 py-1.5 rounded-full text-sm font-medium transition-colors',
            billing === 'monthly' ? 'bg-green-700 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
          )}
        >
          Monthly
        </button>
        <button
          onClick={() => setBilling('annual')}
          className={cn('px-4 py-1.5 rounded-full text-sm font-medium transition-colors flex items-center gap-2',
            billing === 'annual' ? 'bg-green-700 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
          )}
        >
          Annual
          <Badge className="bg-green-100 text-green-700 border-0 text-xs">Save 20%</Badge>
        </button>
      </div>

      {/* Plan cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {PLANS.map(plan => {
          const isCurrent = plan.id === currentPlan && !isExpired
          const price = billing === 'annual' ? plan.annualPrice : plan.monthlyPrice
          const Icon = plan.icon

          return (
            <div
              key={plan.id}
              className={cn(
                'rounded-xl border-2 p-6 flex flex-col gap-4 relative',
                plan.color,
                isCurrent && 'ring-2 ring-green-500 ring-offset-2'
              )}
            >
              {plan.popular && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                  <Badge className="bg-green-700 text-white border-0 px-3">Most Popular</Badge>
                </div>
              )}

              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-gray-50 rounded-lg flex items-center justify-center">
                  <Icon className="w-5 h-5 text-gray-700" />
                </div>
                <div>
                  <Badge className={`${plan.badgeColor} border-0 text-xs`}>{plan.label}</Badge>
                  <p className="text-xs text-gray-500 mt-0.5">{plan.description}</p>
                </div>
              </div>

              <div>
                <div className="flex items-end gap-1">
                  <span className="text-3xl font-bold text-gray-900">R{price.toLocaleString('en-ZA')}</span>
                  <span className="text-sm text-gray-500 mb-1">/month</span>
                </div>
                {billing === 'annual' && (
                  <p className="text-xs text-green-700 font-medium">
                    R{(price * 12).toLocaleString('en-ZA')} billed annually
                  </p>
                )}
              </div>

              <ul className="space-y-2 flex-1">
                {plan.features.map((f, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-gray-600">
                    <CheckCircle2 className="w-4 h-4 text-green-600 shrink-0 mt-0.5" />
                    {f}
                  </li>
                ))}
              </ul>

              <Button
                className={cn(
                  'w-full mt-2',
                  isCurrent
                    ? 'bg-gray-100 text-gray-600 hover:bg-gray-200 border border-gray-200'
                    : plan.popular
                      ? 'bg-green-700 hover:bg-green-800'
                      : 'bg-gray-900 hover:bg-gray-800'
                )}
                disabled={isCurrent || loading !== null}
                onClick={() => selectPlan(plan.id)}
              >
                {loading === plan.id
                  ? 'Loading…'
                  : isCurrent
                    ? 'Current Plan'
                    : `Select ${plan.label}`}
              </Button>
            </div>
          )
        })}
      </div>

      <p className="text-center text-xs text-gray-400">
        Secure payments via Peach Payments · ZAR · Cancel anytime
      </p>
    </div>
  )
}
