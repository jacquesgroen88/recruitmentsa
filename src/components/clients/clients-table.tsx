'use client'

import { useState, useTransition } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from '@/components/ui/dialog'
import {
  Sheet, SheetContent, SheetHeader, SheetTitle,
} from '@/components/ui/sheet'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import { Building2, Plus, Search, Globe, Phone, Mail, MapPin } from 'lucide-react'
import { cn } from '@/lib/utils'
import { createClient, updateClientStatus } from '@/app/actions/clients'
import type { Client } from '@/types'

const PROVINCE_LABELS: Record<string, string> = {
  gauteng: 'Gauteng', western_cape: 'Western Cape', kwazulu_natal: 'KwaZulu-Natal',
  eastern_cape: 'Eastern Cape', free_state: 'Free State', limpopo: 'Limpopo',
  mpumalanga: 'Mpumalanga', north_west: 'North West', northern_cape: 'Northern Cape',
}

const INDUSTRIES = [
  'Technology', 'Finance & Banking', 'Mining & Resources', 'Retail & FMCG',
  'Healthcare & Pharma', 'Manufacturing', 'Professional Services', 'Construction',
  'Logistics & Transport', 'Telecommunications', 'Media & Marketing', 'Education',
  'Agriculture', 'Energy & Utilities', 'Government & Public Sector', 'Other',
]

interface Props {
  initialClients: Client[]
  openJobCounts: Record<string, number>
  placementCounts: Record<string, number>
}

export function ClientsTable({ initialClients, openJobCounts, placementCounts }: Props) {
  const [search, setSearch] = useState('')
  const [addOpen, setAddOpen] = useState(false)
  const [selectedClient, setSelectedClient] = useState<Client | null>(null)
  const [isPending, startTransition] = useTransition()

  const filtered = initialClients.filter(c =>
    !search
    || c.company_name.toLowerCase().includes(search.toLowerCase())
    || c.industry?.toLowerCase().includes(search.toLowerCase())
    || c.primary_contact_name?.toLowerCase().includes(search.toLowerCase())
  )

  function handleAdd(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    startTransition(async () => {
      await createClient(fd)
      setAddOpen(false)
    })
  }

  function handleDeactivate(id: string, current: 'active' | 'inactive' | 'prospect') {
    const next = current === 'active' ? 'inactive' : 'active'
    startTransition(() => updateClientStatus(id, next))
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Clients</h1>
          <p className="text-sm text-gray-500 mt-0.5">{filtered.length} of {initialClients.length} shown</p>
        </div>
        <Button className="bg-green-700 hover:bg-green-800" onClick={() => setAddOpen(true)}>
          <Plus className="w-4 h-4 mr-2" />
          Add Client
        </Button>
      </div>

      {/* Search */}
      <div className="relative max-w-xs">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <Input
          placeholder="Search clients..."
          className="pl-9"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>

      {/* Table */}
      <div className="rounded-lg border border-gray-200 bg-white overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-gray-50">
              <TableHead className="font-semibold">Company</TableHead>
              <TableHead className="font-semibold">Industry</TableHead>
              <TableHead className="font-semibold">Contact</TableHead>
              <TableHead className="font-semibold">Province</TableHead>
              <TableHead className="font-semibold">Fee %</TableHead>
              <TableHead className="font-semibold">Open Jobs</TableHead>
              <TableHead className="font-semibold">Placements</TableHead>
              <TableHead className="font-semibold">Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 && (
              <TableRow>
                <TableCell colSpan={8} className="text-center text-gray-400 py-12">
                  {initialClients.length === 0
                    ? 'No clients yet — click "Add Client" to get started'
                    : 'No clients match your search'}
                </TableCell>
              </TableRow>
            )}
            {filtered.map(c => (
              <TableRow
                key={c.id}
                className="hover:bg-gray-50 cursor-pointer"
                onClick={() => setSelectedClient(c)}
              >
                <TableCell>
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 bg-green-50 rounded-lg flex items-center justify-center shrink-0">
                      <Building2 className="w-4 h-4 text-green-600" />
                    </div>
                    <span className="font-medium text-gray-900">{c.company_name}</span>
                  </div>
                </TableCell>
                <TableCell className="text-sm text-gray-600">{c.industry ?? '—'}</TableCell>
                <TableCell>
                  <div>
                    <p className="text-sm text-gray-800">{c.primary_contact_name ?? '—'}</p>
                    {c.primary_contact_email && (
                      <p className="text-xs text-gray-400">{c.primary_contact_email}</p>
                    )}
                  </div>
                </TableCell>
                <TableCell className="text-sm text-gray-600">
                  {c.province ? (PROVINCE_LABELS[c.province] ?? c.province) : '—'}
                </TableCell>
                <TableCell className="text-sm font-medium text-gray-800">
                  {c.placement_fee_percentage ?? 15}%
                </TableCell>
                <TableCell>
                  <span className="text-sm font-medium text-blue-700">
                    {openJobCounts[c.id] ?? 0}
                  </span>
                </TableCell>
                <TableCell>
                  <span className="text-sm font-medium text-green-700">
                    {placementCounts[c.id] ?? 0}
                  </span>
                </TableCell>
                <TableCell>
                  <Badge
                    className={cn(
                      'text-xs border-0',
                      c.status === 'active' ? 'bg-green-100 text-green-700' :
                      c.status === 'prospect' ? 'bg-yellow-100 text-yellow-700' :
                      'bg-gray-100 text-gray-500'
                    )}
                  >
                    {c.status}
                  </Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Add Client Dialog */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="sm:max-w-lg overflow-y-auto max-h-[90vh]">
          <DialogHeader>
            <DialogTitle>Add Client</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleAdd} className="space-y-4 pt-2">
            <div className="space-y-1">
              <Label htmlFor="company_name">Company Name *</Label>
              <Input id="company_name" name="company_name" required />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="industry">Industry</Label>
                <select name="industry" className="w-full border border-gray-200 rounded-md px-3 py-2 text-sm">
                  <option value="">Select…</option>
                  {INDUSTRIES.map(i => <option key={i} value={i}>{i}</option>)}
                </select>
              </div>
              <div className="space-y-1">
                <Label htmlFor="province">Province</Label>
                <select name="province" className="w-full border border-gray-200 rounded-md px-3 py-2 text-sm">
                  <option value="">Select…</option>
                  {Object.entries(PROVINCE_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>{v}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="space-y-1">
              <Label htmlFor="website">Website</Label>
              <Input id="website" name="website" placeholder="https://example.co.za" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="primary_contact_name">Contact Name</Label>
                <Input id="primary_contact_name" name="primary_contact_name" />
              </div>
              <div className="space-y-1">
                <Label htmlFor="primary_contact_phone">Contact Phone</Label>
                <Input id="primary_contact_phone" name="primary_contact_phone" placeholder="+27 82 …" />
              </div>
            </div>
            <div className="space-y-1">
              <Label htmlFor="primary_contact_email">Contact Email</Label>
              <Input id="primary_contact_email" name="primary_contact_email" type="email" />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1">
                <Label htmlFor="placement_fee_percentage">Fee % (default 15)</Label>
                <Input id="placement_fee_percentage" name="placement_fee_percentage" type="number" placeholder="15" min="1" max="40" />
              </div>
              <div className="space-y-1">
                <Label htmlFor="ee_target_percentage">EE Target %</Label>
                <Input id="ee_target_percentage" name="ee_target_percentage" type="number" placeholder="50" min="0" max="100" />
              </div>
              <div className="space-y-1">
                <Label htmlFor="bbee_level">B-BBEE Level</Label>
                <Input id="bbee_level" name="bbee_level" type="number" placeholder="2" min="1" max="8" />
              </div>
            </div>
            <div className="space-y-1">
              <Label htmlFor="notes">Notes</Label>
              <textarea name="notes" rows={2} className="w-full border border-gray-200 rounded-md px-3 py-2 text-sm resize-none" placeholder="Any relevant notes…" />
            </div>
            <Button type="submit" disabled={isPending} className="w-full bg-green-700 hover:bg-green-800">
              {isPending ? 'Adding…' : 'Add Client'}
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      {/* Client Detail Sheet */}
      {selectedClient && (
        <Sheet open={!!selectedClient} onOpenChange={open => !open && setSelectedClient(null)}>
          <SheetContent className="w-[420px] sm:w-[480px] overflow-y-auto">
            <SheetHeader>
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-green-50 rounded-xl flex items-center justify-center">
                  <Building2 className="w-6 h-6 text-green-600" />
                </div>
                <div>
                  <SheetTitle>{selectedClient.company_name}</SheetTitle>
                  <p className="text-sm text-gray-500">{selectedClient.industry ?? 'Industry not set'}</p>
                </div>
              </div>
            </SheetHeader>

            <div className="space-y-5 mt-5">
              {/* Stats */}
              <div className="grid grid-cols-3 gap-3">
                <div className="bg-gray-50 rounded-lg p-3 text-center">
                  <p className="text-2xl font-bold text-blue-700">{openJobCounts[selectedClient.id] ?? 0}</p>
                  <p className="text-xs text-gray-500 mt-0.5">Open Jobs</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-3 text-center">
                  <p className="text-2xl font-bold text-green-700">{placementCounts[selectedClient.id] ?? 0}</p>
                  <p className="text-xs text-gray-500 mt-0.5">Placements</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-3 text-center">
                  <p className="text-2xl font-bold text-gray-800">{selectedClient.placement_fee_percentage ?? 15}%</p>
                  <p className="text-xs text-gray-500 mt-0.5">Fee</p>
                </div>
              </div>

              {/* Contact */}
              <div className="space-y-2">
                <p className="text-xs font-semibold text-gray-400 uppercase">Contact</p>
                {selectedClient.primary_contact_name && (
                  <p className="text-sm font-medium text-gray-800">{selectedClient.primary_contact_name}</p>
                )}
                {selectedClient.primary_contact_email && (
                  <a href={`mailto:${selectedClient.primary_contact_email}`} className="flex items-center gap-2 text-sm text-blue-600 hover:underline">
                    <Mail className="w-3.5 h-3.5" />{selectedClient.primary_contact_email}
                  </a>
                )}
                {selectedClient.primary_contact_phone && (
                  <a href={`tel:${selectedClient.primary_contact_phone}`} className="flex items-center gap-2 text-sm text-gray-600">
                    <Phone className="w-3.5 h-3.5" />{selectedClient.primary_contact_phone}
                  </a>
                )}
                {selectedClient.province && (
                  <p className="flex items-center gap-2 text-sm text-gray-600">
                    <MapPin className="w-3.5 h-3.5" />{PROVINCE_LABELS[selectedClient.province] ?? selectedClient.province}
                  </p>
                )}
                {selectedClient.website && (
                  <a href={selectedClient.website} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-sm text-blue-600 hover:underline">
                    <Globe className="w-3.5 h-3.5" />{selectedClient.website}
                  </a>
                )}
              </div>

              {/* Compliance */}
              <div className="space-y-2">
                <p className="text-xs font-semibold text-gray-400 uppercase">EE & B-BBEE</p>
                <div className="flex gap-4">
                  {selectedClient.ee_target_percentage != null && (
                    <div className="bg-green-50 rounded-lg p-3 flex-1">
                      <p className="text-lg font-bold text-green-700">{selectedClient.ee_target_percentage}%</p>
                      <p className="text-xs text-gray-500">EE Target</p>
                    </div>
                  )}
                  {selectedClient.bbee_level != null && (
                    <div className="bg-blue-50 rounded-lg p-3 flex-1">
                      <p className="text-lg font-bold text-blue-700">Level {selectedClient.bbee_level}</p>
                      <p className="text-xs text-gray-500">B-BBEE</p>
                    </div>
                  )}
                </div>
              </div>

              {selectedClient.notes && (
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-gray-400 uppercase">Notes</p>
                  <p className="text-sm text-gray-600 bg-gray-50 rounded-lg p-3">{selectedClient.notes}</p>
                </div>
              )}

              {/* Status toggle */}
              <Button
                variant="outline"
                className={cn(
                  'w-full',
                  selectedClient.status === 'active'
                    ? 'text-red-500 border-red-200 hover:bg-red-50'
                    : 'text-green-700 border-green-200 hover:bg-green-50'
                )}
                disabled={isPending}
                onClick={() => handleDeactivate(selectedClient.id, selectedClient.status as 'active' | 'inactive' | 'prospect')}
              >
                {selectedClient.status === 'active' ? 'Mark as Inactive' : 'Mark as Active'}
              </Button>
            </div>
          </SheetContent>
        </Sheet>
      )}
    </div>
  )
}
