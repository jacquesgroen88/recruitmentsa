'use client'

import { useState, useTransition, useRef } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Briefcase,
  Plus,
  Search,
  MapPin,
  Users,
  Clock,
  Sparkles,
  Building2,
  TrendingUp,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { createJob } from '@/app/actions/jobs'
import type { Job, Client } from '@/types'

const PROVINCE_LABELS: Record<string, string> = {
  gauteng: 'Gauteng',
  western_cape: 'Western Cape',
  kwazulu_natal: 'KwaZulu-Natal',
  eastern_cape: 'Eastern Cape',
  free_state: 'Free State',
  limpopo: 'Limpopo',
  mpumalanga: 'Mpumalanga',
  north_west: 'North West',
  northern_cape: 'Northern Cape',
}

const statusColors: Record<string, string> = {
  active:  'bg-green-100 text-green-700',
  draft:   'bg-gray-100 text-gray-600',
  on_hold: 'bg-yellow-100 text-yellow-700',
  filled:  'bg-blue-100 text-blue-700',
  cancelled: 'bg-red-100 text-red-700',
}

function JobBoardDots({ pnet, cj, li }: { pnet: boolean; cj: boolean; li: boolean }) {
  return (
    <div className="flex items-center gap-1">
      <span className={cn('w-2 h-2 rounded-full', pnet ? 'bg-green-500' : 'bg-gray-200')} title="Pnet" />
      <span className={cn('w-2 h-2 rounded-full', cj ? 'bg-blue-500' : 'bg-gray-200')} title="CareerJunction" />
      <span className={cn('w-2 h-2 rounded-full', li ? 'bg-sky-500' : 'bg-gray-200')} title="LinkedIn" />
    </div>
  )
}

interface NewJobDialogProps {
  clients: Client[]
  onCreated: () => void
}

function NewJobDialog({ clients, onCreated }: NewJobDialogProps) {
  const [open, setOpen] = useState(false)
  const [analyzing, setAnalyzing] = useState(false)
  const [isPending, startTransition] = useTransition()
  const [jdText, setJdText] = useState('')
  const [analysis, setAnalysis] = useState<{
    title: string
    level: string
    mustHaves: string[]
    salaryBenchmark: string
    eeConsiderations: string
  } | null>(null)

  // Controlled form fields — populated from AI analysis
  const [formTitle, setFormTitle] = useState('')
  const [formClientId, setFormClientId] = useState('')
  const [formSalaryMin, setFormSalaryMin] = useState('')
  const [formSalaryMax, setFormSalaryMax] = useState('')
  const [formProvince, setFormProvince] = useState('')
  const [formJobType, setFormJobType] = useState('')
  const [formSeniority, setFormSeniority] = useState('')
  const [formEePriority, setFormEePriority] = useState(false)
  const [formBoards, setFormBoards] = useState(['Pnet'])
  const formRef = useRef<HTMLFormElement>(null)

  async function analyzeJD() {
    if (!jdText.trim()) return
    setAnalyzing(true)
    try {
      const res = await fetch('/api/analyze-jd', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jd: jdText }),
      })
      if (res.ok) {
        const data = await res.json()
        setAnalysis(data)
        if (data.title) setFormTitle(data.title)
        if (data.level) {
          const lvlMap: Record<string, string> = {
            Junior: 'junior', Mid: 'mid', Senior: 'senior',
            Management: 'management', Executive: 'executive',
          }
          setFormSeniority(lvlMap[data.level] ?? 'mid')
        }
        if (data.salaryBenchmark) {
          const nums = data.salaryBenchmark.match(/[\d,]+/g)
          if (nums && nums.length >= 2) {
            setFormSalaryMin(nums[0].replace(/,/g, ''))
            setFormSalaryMax(nums[1].replace(/,/g, ''))
          }
        }
      }
    } finally {
      setAnalyzing(false)
    }
  }

  function toggleBoard(board: string) {
    setFormBoards(prev =>
      prev.includes(board) ? prev.filter(b => b !== board) : [...prev, board]
    )
  }

  function resetAndClose() {
    setOpen(false)
    setJdText('')
    setAnalysis(null)
    setFormTitle('')
    setFormClientId('')
    setFormSalaryMin('')
    setFormSalaryMax('')
    setFormProvince('')
    setFormJobType('')
    setFormSeniority('')
    setFormEePriority(false)
    setFormBoards(['Pnet'])
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    // Inject controlled fields that aren't plain inputs
    fd.set('title', formTitle)
    fd.set('client_id', formClientId)
    fd.set('salary_min_ctc', formSalaryMin)
    fd.set('salary_max_ctc', formSalaryMax)
    fd.set('province', formProvince)
    fd.set('job_type', formJobType)
    fd.set('seniority_level', formSeniority)
    fd.set('ee_priority', formEePriority ? 'true' : 'false')
    if (analysis) {
      fd.set('ai_analysis', JSON.stringify(analysis))
    }
    startTransition(async () => {
      await createJob(fd)
      resetAndClose()
      onCreated()
    })
  }

  return (
    <>
      <div
        role="button"
        tabIndex={0}
        onClick={() => setOpen(true)}
        onKeyDown={e => e.key === 'Enter' && setOpen(true)}
        className="inline-flex items-center gap-2 px-4 py-2 bg-green-700 hover:bg-green-800 text-white text-sm font-medium rounded-lg cursor-pointer transition-colors"
      >
        <Plus className="w-4 h-4" />
        New Job
      </div>

      <Dialog open={open} onOpenChange={val => { if (!val) resetAndClose() }}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Create New Job</DialogTitle>
          </DialogHeader>
          <form ref={formRef} onSubmit={handleSubmit} className="space-y-4 pt-2">

            {/* Step 1: Paste JD for AI analysis */}
            <div className="space-y-1.5">
              <Label>Paste job description — Claude will extract and populate the form</Label>
              <Textarea
                placeholder="Paste the full job description here…"
                rows={5}
                value={jdText}
                onChange={e => setJdText(e.target.value)}
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={analyzeJD}
                disabled={analyzing || !jdText.trim()}
                className="w-full border-green-200 text-green-700 hover:bg-green-50"
              >
                <Sparkles className="w-4 h-4 mr-2" />
                {analyzing ? 'Analysing with Claude…' : 'Analyse with AI → auto-fill form'}
              </Button>
            </div>

            {/* AI result card */}
            {analysis && (
              <Card className="border-green-200 bg-green-50">
                <CardContent className="pt-4 space-y-2">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-green-600 shrink-0" />
                    <span className="text-sm font-semibold text-gray-900">{analysis.title}</span>
                    <Badge variant="outline" className="text-xs">{analysis.level}</Badge>
                  </div>
                  <p className="text-sm font-medium text-green-700">{analysis.salaryBenchmark}</p>
                  <div className="flex flex-wrap gap-1">
                    {analysis.mustHaves.map((m, i) => (
                      <Badge key={i} variant="secondary" className="text-xs">{m}</Badge>
                    ))}
                  </div>
                  <p className="text-xs text-gray-600 bg-white rounded p-2 border border-green-200">
                    <span className="font-semibold text-green-700">EE: </span>
                    {analysis.eeConsiderations}
                  </p>
                </CardContent>
              </Card>
            )}

            {/* Form fields */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Job title *</Label>
                <Input
                  value={formTitle}
                  onChange={e => setFormTitle(e.target.value)}
                  placeholder="e.g. Senior Developer"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>Client *</Label>
                {clients.length === 0 ? (
                  <p className="text-xs text-amber-600 bg-amber-50 border border-amber-200 rounded px-3 py-2">
                    No clients yet — add a client first on the Clients page.
                  </p>
                ) : (
                  <Select value={formClientId} onValueChange={v => setFormClientId(v ?? '')}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select client" />
                    </SelectTrigger>
                    <SelectContent>
                      {clients.map(c => (
                        <SelectItem key={c.id} value={c.id}>{c.company_name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </div>
              <div className="space-y-1.5">
                <Label>Min CTC (R/month)</Label>
                <Input
                  type="number"
                  value={formSalaryMin}
                  onChange={e => setFormSalaryMin(e.target.value)}
                  placeholder="45000"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Max CTC (R/month)</Label>
                <Input
                  type="number"
                  value={formSalaryMax}
                  onChange={e => setFormSalaryMax(e.target.value)}
                  placeholder="65000"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Province</Label>
                <Select value={formProvince} onValueChange={v => setFormProvince(v ?? '')}>
                  <SelectTrigger><SelectValue placeholder="Select province" /></SelectTrigger>
                  <SelectContent>
                    {Object.entries(PROVINCE_LABELS).map(([k, v]) => (
                      <SelectItem key={k} value={k}>{v}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Job type</Label>
                <Select value={formJobType} onValueChange={v => setFormJobType(v ?? '')}>
                  <SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="permanent">Permanent</SelectItem>
                    <SelectItem value="contract">Contract</SelectItem>
                    <SelectItem value="temp">Temp</SelectItem>
                    <SelectItem value="fixed_term">Fixed Term</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Seniority level</Label>
                <Select value={formSeniority} onValueChange={v => setFormSeniority(v ?? '')}>
                  <SelectTrigger><SelectValue placeholder="Select level" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="junior">Junior</SelectItem>
                    <SelectItem value="mid">Mid</SelectItem>
                    <SelectItem value="senior">Senior</SelectItem>
                    <SelectItem value="management">Management</SelectItem>
                    <SelectItem value="executive">Executive</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5 flex items-end">
                <label className="flex items-center gap-2 text-sm cursor-pointer pb-0.5">
                  <input
                    type="checkbox"
                    checked={formEePriority}
                    onChange={e => setFormEePriority(e.target.checked)}
                    className="w-4 h-4 accent-green-700"
                  />
                  EE priority role
                </label>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Job description (optional — AI-analysed above)</Label>
              <Textarea name="description" rows={3} placeholder="Additional details…" />
            </div>

            <div className="space-y-1.5">
              <Label>Post to job boards</Label>
              <div className="flex gap-4">
                {['Pnet', 'CareerJunction', 'LinkedIn SA', 'Indeed SA'].map(board => (
                  <label key={board} className="flex items-center gap-1.5 text-sm cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={formBoards.includes(board)}
                      onChange={() => toggleBoard(board)}
                      className="rounded"
                    />
                    {board}
                  </label>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={resetAndClose}>Cancel</Button>
              <Button
                type="submit"
                disabled={isPending || !formTitle || !formClientId}
                className="bg-green-700 hover:bg-green-800"
              >
                {isPending ? 'Creating…' : 'Create Job'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  )
}

interface Props {
  initialJobs: Job[]
  clients: Client[]
}

export function JobsView({ initialJobs, clients }: Props) {
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [jobs, setJobs] = useState<Job[]>(initialJobs)

  // After creating a new job we rely on revalidatePath — but also re-fetch optimistically
  // by resetting to initialJobs; Next.js will send fresh props on next render
  function handleCreated() {
    // revalidatePath in the server action triggers a fresh RSC render that pushes new props
  }

  const filtered = jobs.filter(j => {
    const clientName = (j.client?.company_name ?? '').toLowerCase()
    const matchSearch = !search
      || j.title.toLowerCase().includes(search.toLowerCase())
      || clientName.includes(search.toLowerCase())
    const matchStatus = statusFilter === 'all' || j.status === statusFilter
    return matchSearch && matchStatus
  })

  const activeJobs = jobs.filter(j => j.status === 'active')
  const activeCount = activeJobs.length
  const avgDaysOpen = activeCount > 0
    ? Math.round(
        activeJobs.reduce((sum, j) => {
          const days = Math.floor((Date.now() - new Date(j.created_at).getTime()) / 86400000)
          return sum + days
        }, 0) / activeCount
      )
    : 0

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Jobs</h1>
          <p className="text-sm text-gray-500 mt-0.5">{filtered.length} of {jobs.length} shown</p>
        </div>
        <NewJobDialog clients={clients} onCreated={handleCreated} />
      </div>

      {/* Quick stats */}
      <div className="grid grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-4 flex items-center gap-3">
            <div className="p-2 bg-green-50 rounded-lg"><Briefcase className="w-4 h-4 text-green-600" /></div>
            <div>
              <p className="text-xs text-gray-500">Active Jobs</p>
              <p className="text-xl font-bold text-gray-900">{activeCount}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 flex items-center gap-3">
            <div className="p-2 bg-blue-50 rounded-lg"><Users className="w-4 h-4 text-blue-600" /></div>
            <div>
              <p className="text-xs text-gray-500">Total Jobs</p>
              <p className="text-xl font-bold text-gray-900">{jobs.length}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 flex items-center gap-3">
            <div className="p-2 bg-orange-50 rounded-lg"><Clock className="w-4 h-4 text-orange-600" /></div>
            <div>
              <p className="text-xs text-gray-500">Avg Days Open</p>
              <p className="text-xl font-bold text-gray-900">{avgDaysOpen}d</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex gap-3">
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <Input
            placeholder="Search jobs or clients..."
            className="pl-9"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <Select value={statusFilter} onValueChange={v => setStatusFilter(v ?? 'all')}>
          <SelectTrigger className="w-36">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="draft">Draft</SelectItem>
            <SelectItem value="on_hold">On Hold</SelectItem>
            <SelectItem value="filled">Filled</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Job cards */}
      <div className="space-y-3">
        {filtered.length === 0 && (
          <div className="text-center py-16 text-gray-400">
            {jobs.length === 0
              ? 'No jobs yet — click "New Job" to create your first role'
              : 'No jobs match your filters'}
          </div>
        )}
        {filtered.map(job => {
          const clientName = job.client?.company_name ?? '—'
          const province = job.province ? (PROVINCE_LABELS[job.province] ?? job.province) : '—'
          const daysOpen = Math.floor((Date.now() - new Date(job.created_at).getTime()) / 86400000)
          const feePercent = job.placement_fee_percentage ?? job.client?.placement_fee_percentage ?? 15
          const feePotential = job.salary_max_ctc
            ? Math.round(job.salary_max_ctc * 12 * (feePercent / 100))
            : null

          return (
            <div key={job.id} className="bg-white rounded-lg border border-gray-200 p-4 hover:shadow-sm transition-shadow cursor-pointer">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-semibold text-gray-900">{job.title}</h3>
                    <Badge className={cn('text-xs border-0', statusColors[job.status] ?? 'bg-gray-100 text-gray-600')}>
                      {job.status.replace('_', ' ')}
                    </Badge>
                    {job.ee_priority && (
                      <Badge className="bg-green-50 text-green-700 hover:bg-green-50 border-0 text-xs">
                        EE Priority
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-3 mt-1 text-sm text-gray-500 flex-wrap">
                    <span className="flex items-center gap-1"><Building2 className="w-3 h-3" />{clientName}</span>
                    <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{province}</span>
                    <span className="text-xs capitalize">{job.seniority_level} · {job.job_type.replace('_', ' ')}</span>
                    {job.status === 'active' && (
                      <span className={cn('flex items-center gap-1 text-xs', daysOpen > 21 ? 'text-red-500 font-semibold' : 'text-gray-400')}>
                        <Clock className="w-3 h-3" />{daysOpen}d open
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-6 shrink-0 text-right">
                  <div>
                    <p className="text-xs text-gray-400">Salary CTC</p>
                    <p className="text-sm font-semibold text-gray-800">
                      {job.salary_visible && job.salary_min_ctc && job.salary_max_ctc
                        ? `R${Math.round(job.salary_min_ctc / 1000)}k–${Math.round(job.salary_max_ctc / 1000)}k`
                        : 'Market related'}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-400 mb-1">Boards</p>
                    <JobBoardDots
                      pnet={job.posted_pnet}
                      cj={job.posted_careerjunction}
                      li={job.posted_linkedin}
                    />
                  </div>
                  <div>
                    <p className="text-xs text-gray-400">Fee</p>
                    <p className="text-sm font-semibold text-gray-800">{feePercent}%</p>
                  </div>
                </div>
              </div>

              {feePotential && (
                <div className="mt-3 flex items-center gap-2">
                  <TrendingUp className="w-3 h-3 text-gray-400" />
                  <p className="text-xs text-gray-400">
                    Fee potential: <span className="font-semibold text-gray-600">
                      R {feePotential.toLocaleString('en-ZA')}
                    </span> at max package
                  </p>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
