'use client'

import { useState, useTransition } from 'react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Building2, User, CreditCard, CheckCircle2, AlertCircle } from 'lucide-react'
import { updateAgency, updateUser } from '@/app/actions/settings'
import { useRouter } from 'next/navigation'

const PROVINCE_LABELS: Record<string, string> = {
  gauteng: 'Gauteng', western_cape: 'Western Cape', kwazulu_natal: 'KwaZulu-Natal',
  eastern_cape: 'Eastern Cape', free_state: 'Free State', limpopo: 'Limpopo',
  mpumalanga: 'Mpumalanga', north_west: 'North West', northern_cape: 'Northern Cape',
}

const PLAN_LABELS: Record<string, { label: string; price: string; color: string }> = {
  solo:   { label: 'Solo',   price: 'R899/mo',    color: 'bg-gray-100 text-gray-700' },
  agency: { label: 'Agency', price: 'R2,499/mo',  color: 'bg-blue-100 text-blue-700' },
  scale:  { label: 'Scale',  price: 'R5,999/mo',  color: 'bg-purple-100 text-purple-700' },
}

interface AgencyData {
  id: string
  name: string
  email: string
  phone?: string
  province?: string
  bbee_level?: number
  information_officer_name?: string
  information_officer_email?: string
  plan: string
  plan_expires_at?: string
}

interface UserData {
  id: string
  full_name: string
  email: string
  role: string
}

interface Props {
  agency: AgencyData | null
  user: UserData | null
}

export function SettingsView({ agency, user }: Props) {
  const [agencyPending, startAgencyTransition] = useTransition()
  const [userPending, startUserTransition] = useTransition()
  const [saved, setSaved] = useState<'agency' | 'user' | null>(null)
  const router = useRouter()

  const planInfo = PLAN_LABELS[agency?.plan ?? 'solo'] ?? PLAN_LABELS.solo
  const planExpires = agency?.plan_expires_at ? new Date(agency.plan_expires_at) : null
  const isExpired = planExpires && planExpires < new Date()
  const daysLeft = planExpires
    ? Math.max(0, Math.ceil((planExpires.getTime() - Date.now()) / 86400000))
    : null

  function handleAgency(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    startAgencyTransition(async () => {
      await updateAgency(fd)
      setSaved('agency')
      setTimeout(() => setSaved(null), 3000)
    })
  }

  function handleUser(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    startUserTransition(async () => {
      await updateUser(fd)
      setSaved('user')
      setTimeout(() => setSaved(null), 3000)
    })
  }

  return (
    <div className="space-y-5 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
        <p className="text-sm text-gray-500 mt-0.5">Manage your agency profile and account</p>
      </div>

      {/* Trial / plan warning */}
      {daysLeft !== null && daysLeft < 14 && !isExpired && (
        <div className="flex items-center gap-3 bg-amber-50 border border-amber-200 rounded-lg p-3">
          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
          <p className="text-sm text-amber-800">
            Your {planInfo.label} plan expires in <strong>{daysLeft} days</strong>.{' '}
            <button onClick={() => router.push('/billing')} className="underline font-semibold">Renew now →</button>
          </p>
        </div>
      )}
      {isExpired && (
        <div className="flex items-center gap-3 bg-red-50 border border-red-200 rounded-lg p-3">
          <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
          <p className="text-sm text-red-800">
            Your plan has expired.{' '}
            <button onClick={() => router.push('/billing')} className="underline font-semibold">Upgrade now →</button>
          </p>
        </div>
      )}

      <Tabs defaultValue="agency">
        <TabsList>
          <TabsTrigger value="agency" className="flex items-center gap-2">
            <Building2 className="w-4 h-4" />Agency Profile
          </TabsTrigger>
          <TabsTrigger value="account" className="flex items-center gap-2">
            <User className="w-4 h-4" />My Account
          </TabsTrigger>
          <TabsTrigger value="billing" className="flex items-center gap-2">
            <CreditCard className="w-4 h-4" />Plan & Billing
          </TabsTrigger>
        </TabsList>

        {/* Agency Profile tab */}
        <TabsContent value="agency" className="mt-5">
          <form onSubmit={handleAgency} className="space-y-4">
            <div className="space-y-1">
              <Label htmlFor="name">Agency Name *</Label>
              <Input id="name" name="name" defaultValue={agency?.name ?? ''} required />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="email">Agency Email *</Label>
                <Input id="email" name="email" type="email" defaultValue={agency?.email ?? ''} required />
              </div>
              <div className="space-y-1">
                <Label htmlFor="phone">Phone</Label>
                <Input id="phone" name="phone" defaultValue={agency?.phone ?? ''} placeholder="+27 11 …" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="province">Province</Label>
                <select name="province" defaultValue={agency?.province ?? ''} className="w-full border border-gray-200 rounded-md px-3 py-2 text-sm">
                  <option value="">Select…</option>
                  {Object.entries(PROVINCE_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>{v}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <Label htmlFor="bbee_level">B-BBEE Level</Label>
                <Input id="bbee_level" name="bbee_level" type="number" min="1" max="8"
                  defaultValue={agency?.bbee_level ?? ''} placeholder="e.g. 2" />
              </div>
            </div>
            <div className="space-y-1">
              <p className="text-xs font-semibold text-gray-400 uppercase mt-2">POPIA Information Officer</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="information_officer_name">Officer Name</Label>
                <Input id="information_officer_name" name="information_officer_name"
                  defaultValue={agency?.information_officer_name ?? ''} />
              </div>
              <div className="space-y-1">
                <Label htmlFor="information_officer_email">Officer Email</Label>
                <Input id="information_officer_email" name="information_officer_email" type="email"
                  defaultValue={agency?.information_officer_email ?? ''} />
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Button type="submit" disabled={agencyPending} className="bg-green-700 hover:bg-green-800">
                {agencyPending ? 'Saving…' : 'Save Agency Profile'}
              </Button>
              {saved === 'agency' && (
                <span className="flex items-center gap-1 text-sm text-green-700">
                  <CheckCircle2 className="w-4 h-4" />Saved
                </span>
              )}
            </div>
          </form>
        </TabsContent>

        {/* My Account tab */}
        <TabsContent value="account" className="mt-5">
          <form onSubmit={handleUser} className="space-y-4">
            <div className="space-y-1">
              <Label htmlFor="full_name">Full Name *</Label>
              <Input id="full_name" name="full_name" defaultValue={user?.full_name ?? ''} required />
            </div>
            <div className="space-y-1">
              <Label>Email</Label>
              <Input value={user?.email ?? ''} disabled className="bg-gray-50 text-gray-500" readOnly />
              <p className="text-xs text-gray-400">Email cannot be changed here — contact support</p>
            </div>
            <div className="space-y-1">
              <Label>Role</Label>
              <div className="mt-1">
                <Badge variant="outline" className="capitalize">{user?.role ?? 'recruiter'}</Badge>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Button type="submit" disabled={userPending} className="bg-green-700 hover:bg-green-800">
                {userPending ? 'Saving…' : 'Save Account'}
              </Button>
              {saved === 'user' && (
                <span className="flex items-center gap-1 text-sm text-green-700">
                  <CheckCircle2 className="w-4 h-4" />Saved
                </span>
              )}
            </div>
          </form>
        </TabsContent>

        {/* Plan & Billing tab */}
        <TabsContent value="billing" className="mt-5">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Current Plan</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Badge className={`${planInfo.color} border-0 text-sm px-3 py-1`}>{planInfo.label}</Badge>
                  <span className="text-sm font-semibold text-gray-800">{planInfo.price}</span>
                </div>
                {planExpires && (
                  <span className={`text-sm ${isExpired ? 'text-red-600 font-semibold' : daysLeft! < 14 ? 'text-amber-600 font-semibold' : 'text-gray-500'}`}>
                    {isExpired ? 'Expired' : `Renews in ${daysLeft} days`}
                  </span>
                )}
              </div>
              {planExpires && (
                <p className="text-xs text-gray-400">
                  Plan {isExpired ? 'expired' : 'expires'}: {planExpires.toLocaleDateString('en-ZA')}
                </p>
              )}
              <Button
                className="w-full bg-green-700 hover:bg-green-800"
                onClick={() => router.push('/billing')}
              >
                {isExpired ? 'Reactivate Plan' : 'Upgrade / Change Plan'}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
