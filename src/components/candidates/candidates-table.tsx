'use client'

import { useState, useTransition } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from '@/components/ui/dialog'
import { Sparkles, UserPlus, Search, MapPin, Clock, CheckCircle2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { createCandidate } from '@/app/actions/candidates'
import type { Candidate } from '@/types'

const EE_LABELS: Record<string, string> = {
  african_male: 'African Male', african_female: 'African Female',
  coloured_male: 'Coloured Male', coloured_female: 'Coloured Female',
  indian_male: 'Indian Male', indian_female: 'Indian Female',
  white_male: 'White Male', white_female: 'White Female',
  person_with_disability: 'Person w/ Disability', not_specified: 'Not Specified',
}

const PROVINCE_LABELS: Record<string, string> = {
  gauteng: 'Gauteng', western_cape: 'Western Cape', kwazulu_natal: 'KwaZulu-Natal',
  eastern_cape: 'Eastern Cape', free_state: 'Free State', limpopo: 'Limpopo',
  mpumalanga: 'Mpumalanga', north_west: 'North West', northern_cape: 'Northern Cape',
}

function scoreColor(score?: number) {
  if (!score) return 'text-gray-400 bg-gray-50'
  if (score >= 85) return 'text-green-600 bg-green-50'
  if (score >= 70) return 'text-yellow-700 bg-yellow-50'
  return 'text-red-600 bg-red-50'
}

function isEE(group?: string) {
  return group && !group.startsWith('white') && group !== 'not_specified'
}

interface Props {
  initialCandidates: Candidate[]
}

export function CandidatesTable({ initialCandidates }: Props) {
  const [search, setSearch] = useState('')
  const [provinceFilter, setProvinceFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [eeFilter, setEeFilter] = useState('all')
  const [addOpen, setAddOpen] = useState(false)
  const [isPending, startTransition] = useTransition()

  const filtered = initialCandidates.filter(c => {
    const name = `${c.first_name} ${c.last_name}`.toLowerCase()
    const matchSearch = !search || name.includes(search.toLowerCase())
      || c.current_job_title?.toLowerCase().includes(search.toLowerCase())
      || c.skills.some(s => s.toLowerCase().includes(search.toLowerCase()))
    const matchProvince = provinceFilter === 'all' || c.province === provinceFilter
    const matchStatus = statusFilter === 'all' || c.status === statusFilter
    const matchEE = eeFilter === 'all'
      || (eeFilter === 'ee' ? isEE(c.ee_designated_group) : !isEE(c.ee_designated_group))
    return matchSearch && matchProvince && matchStatus && matchEE
  })

  function handleAdd(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    startTransition(async () => {
      await createCandidate(fd)
      setAddOpen(false)
    })
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Candidates</h1>
          <p className="text-sm text-gray-500 mt-0.5">{filtered.length} of {initialCandidates.length} shown</p>
        </div>
        <Button className="bg-green-700 hover:bg-green-800" onClick={() => setAddOpen(true)}>
          <UserPlus className="w-4 h-4 mr-2" />
          Add Candidate
        </Button>
      </div>

      {/* Filters */}
      <div className="flex gap-3 flex-wrap">
        <div className="relative flex-1 min-w-48 max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <Input placeholder="Name, title, skill..." className="pl-9" value={search}
            onChange={e => setSearch(e.target.value)} />
        </div>
        <Select value={provinceFilter} onValueChange={v => setProvinceFilter(v ?? 'all')}>
          <SelectTrigger className="w-44"><SelectValue placeholder="Province" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All provinces</SelectItem>
            {Object.entries(PROVINCE_LABELS).map(([k, v]) => (
              <SelectItem key={k} value={k}>{v}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={statusFilter} onValueChange={v => setStatusFilter(v ?? 'all')}>
          <SelectTrigger className="w-36"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="placed">Placed</SelectItem>
            <SelectItem value="not_available">Not Available</SelectItem>
          </SelectContent>
        </Select>
        <Select value={eeFilter} onValueChange={v => setEeFilter(v ?? 'all')}>
          <SelectTrigger className="w-36"><SelectValue placeholder="EE" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All candidates</SelectItem>
            <SelectItem value="ee">EE designated</SelectItem>
            <SelectItem value="non-ee">Non-EE</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      <div className="rounded-lg border border-gray-200 bg-white overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-gray-50">
              <TableHead className="font-semibold">Candidate</TableHead>
              <TableHead className="font-semibold">Current Role</TableHead>
              <TableHead className="font-semibold">Location</TableHead>
              <TableHead className="font-semibold">Desired CTC</TableHead>
              <TableHead className="font-semibold">Notice</TableHead>
              <TableHead className="font-semibold">AI Score</TableHead>
              <TableHead className="font-semibold">EE</TableHead>
              <TableHead className="font-semibold">POPIA</TableHead>
              <TableHead className="font-semibold">Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 && (
              <TableRow>
                <TableCell colSpan={9} className="text-center text-gray-400 py-12">
                  {initialCandidates.length === 0
                    ? 'No candidates yet — click "Add Candidate" to get started'
                    : 'No candidates match your filters'}
                </TableCell>
              </TableRow>
            )}
            {filtered.map(c => (
              <TableRow key={c.id} className="hover:bg-gray-50 cursor-pointer">
                <TableCell>
                  <div>
                    <p className="font-medium text-gray-900">{c.first_name} {c.last_name}</p>
                    <p className="text-xs text-gray-400 flex items-center gap-1 mt-0.5">
                      <Clock className="w-3 h-3" />
                      {new Date(c.created_at).toLocaleDateString('en-ZA')} · {c.source ?? '—'}
                    </p>
                  </div>
                </TableCell>
                <TableCell>
                  <div>
                    <p className="text-sm text-gray-800">{c.current_job_title ?? '—'}</p>
                    <p className="text-xs text-gray-400">{c.current_employer ?? ''}</p>
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-1 text-sm text-gray-600">
                    <MapPin className="w-3 h-3 text-gray-400" />
                    {c.province ? PROVINCE_LABELS[c.province] : '—'}
                  </div>
                </TableCell>
                <TableCell>
                  <p className="text-sm font-medium text-gray-800">
                    {c.desired_salary_ctc
                      ? `R ${Number(c.desired_salary_ctc).toLocaleString('en-ZA')}`
                      : '—'}
                  </p>
                  {c.current_salary_ctc && (
                    <p className="text-xs text-gray-400">
                      Current: R {Number(c.current_salary_ctc).toLocaleString('en-ZA')}
                    </p>
                  )}
                </TableCell>
                <TableCell>
                  <span className="text-sm text-gray-600">
                    {c.notice_period_weeks != null ? `${c.notice_period_weeks}w` : '—'}
                  </span>
                </TableCell>
                <TableCell>
                  {c.ai_score ? (
                    <span className={cn('inline-flex items-center gap-1 text-xs font-bold px-2 py-0.5 rounded-full', scoreColor(c.ai_score))}>
                      <Sparkles className="w-3 h-3" />{c.ai_score}
                    </span>
                  ) : <span className="text-xs text-gray-400">—</span>}
                </TableCell>
                <TableCell>
                  {isEE(c.ee_designated_group) ? (
                    <Badge className="bg-green-100 text-green-700 hover:bg-green-100 border-0 text-xs">EE</Badge>
                  ) : <span className="text-xs text-gray-400">—</span>}
                </TableCell>
                <TableCell>
                  {c.popia_consent_given ? (
                    <Badge className="bg-blue-50 text-blue-700 hover:bg-blue-50 border-0 text-xs flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" /> Consent
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="text-red-500 border-red-200 text-xs">Pending</Badge>
                  )}
                </TableCell>
                <TableCell>
                  <Badge
                    variant={c.status === 'placed' ? 'default' : 'secondary'}
                    className={cn('text-xs capitalize', c.status === 'placed' && 'bg-green-700')}
                  >
                    {c.status.replace('_', ' ')}
                  </Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Add Candidate Dialog */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="sm:max-w-lg overflow-y-auto max-h-[90vh]">
          <DialogHeader>
            <DialogTitle>Add Candidate</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleAdd} className="space-y-4 pt-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="first_name">First Name *</Label>
                <Input id="first_name" name="first_name" required />
              </div>
              <div className="space-y-1">
                <Label htmlFor="last_name">Last Name *</Label>
                <Input id="last_name" name="last_name" required />
              </div>
            </div>
            <div className="space-y-1">
              <Label htmlFor="email">Email *</Label>
              <Input id="email" name="email" type="email" required />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="phone">Phone</Label>
                <Input id="phone" name="phone" placeholder="+27 82 ..." />
              </div>
              <div className="space-y-1">
                <Label htmlFor="province">Province</Label>
                <select name="province" className="w-full border border-gray-200 rounded-md px-3 py-2 text-sm">
                  <option value="">Select...</option>
                  {Object.entries(PROVINCE_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>{v}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="current_job_title">Current Job Title</Label>
                <Input id="current_job_title" name="current_job_title" />
              </div>
              <div className="space-y-1">
                <Label htmlFor="current_employer">Current Employer</Label>
                <Input id="current_employer" name="current_employer" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="desired_salary_ctc">Desired CTC (R/month)</Label>
                <Input id="desired_salary_ctc" name="desired_salary_ctc" type="number" placeholder="65000" />
              </div>
              <div className="space-y-1">
                <Label htmlFor="notice_period_weeks">Notice Period (weeks)</Label>
                <Input id="notice_period_weeks" name="notice_period_weeks" type="number" placeholder="4" />
              </div>
            </div>
            <div className="space-y-1">
              <Label htmlFor="ee_designated_group">EE Designated Group</Label>
              <select name="ee_designated_group" className="w-full border border-gray-200 rounded-md px-3 py-2 text-sm">
                {Object.entries(EE_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="source">Source</Label>
              <select name="source" className="w-full border border-gray-200 rounded-md px-3 py-2 text-sm">
                <option value="">Select...</option>
                <option value="pnet">Pnet</option>
                <option value="careerjunction">CareerJunction</option>
                <option value="linkedin">LinkedIn</option>
                <option value="indeed">Indeed SA</option>
                <option value="referral">Referral</option>
                <option value="direct">Direct Approach</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="skills">Skills (comma-separated)</Label>
              <Input id="skills" name="skills" placeholder="Java, Spring Boot, AWS" />
            </div>
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="popia_consent"
                name="popia_consent_given"
                value="true"
                className="w-4 h-4 accent-green-700"
                required
              />
              <Label htmlFor="popia_consent" className="text-sm font-normal">
                Candidate has given POPIA consent for their data to be processed *
              </Label>
            </div>
            <Button type="submit" disabled={isPending} className="w-full bg-green-700 hover:bg-green-800">
              {isPending ? 'Adding…' : 'Add Candidate'}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
