'use client'

import { useState, useTransition } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import { Card, CardContent } from '@/components/ui/card'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { TrendingUp, DollarSign, Clock, CheckCircle2, Search, AlertCircle } from 'lucide-react'
import { cn } from '@/lib/utils'
import { markInvoicePaid, updateProbationResult } from '@/app/actions/placements'
import type { Placement } from '@/types'

interface PlacementRow extends Placement {
  candidateName: string
  jobTitle: string
  clientName: string
}

interface SummaryStats {
  revenueMtd: number
  unpaidFees: number
  placementsMtd: number
  probationPassRate: number
}

interface Props {
  placements: PlacementRow[]
  stats: SummaryStats
}

export function PlacementsTable({ placements, stats }: Props) {
  const [search, setSearch] = useState('')
  const [payDialogId, setPayDialogId] = useState<string | null>(null)
  const [payDate, setPayDate] = useState(new Date().toISOString().split('T')[0])
  const [isPending, startTransition] = useTransition()

  const filtered = placements.filter(p =>
    !search
    || p.candidateName.toLowerCase().includes(search.toLowerCase())
    || p.jobTitle.toLowerCase().includes(search.toLowerCase())
    || p.clientName.toLowerCase().includes(search.toLowerCase())
  )

  function handleMarkPaid(id: string) {
    startTransition(async () => {
      await markInvoicePaid(id, payDate)
      setPayDialogId(null)
    })
  }

  function handleProbation(id: string, passed: boolean) {
    startTransition(() => updateProbationResult(id, passed))
  }

  const guaranteeStatus = (p: PlacementRow) => {
    const end = new Date(p.guarantee_end_date)
    const now = new Date()
    const daysLeft = Math.ceil((end.getTime() - now.getTime()) / 86400000)
    if (daysLeft < 0) return { label: 'Expired', color: 'text-gray-400' }
    if (daysLeft < 14) return { label: `${daysLeft}d left`, color: 'text-red-500 font-semibold' }
    return { label: `${daysLeft}d left`, color: 'text-gray-500' }
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Placements</h1>
        <p className="text-sm text-gray-500 mt-0.5">Revenue tracking and placement management</p>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-4 flex items-center gap-3">
            <div className="p-2 bg-green-50 rounded-lg"><TrendingUp className="w-4 h-4 text-green-600" /></div>
            <div>
              <p className="text-xs text-gray-500">Revenue MTD</p>
              <p className="text-lg font-bold text-gray-900">R {stats.revenueMtd.toLocaleString('en-ZA')}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 flex items-center gap-3">
            <div className="p-2 bg-yellow-50 rounded-lg"><AlertCircle className="w-4 h-4 text-yellow-600" /></div>
            <div>
              <p className="text-xs text-gray-500">Unpaid Invoices</p>
              <p className="text-lg font-bold text-gray-900">R {stats.unpaidFees.toLocaleString('en-ZA')}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 flex items-center gap-3">
            <div className="p-2 bg-blue-50 rounded-lg"><DollarSign className="w-4 h-4 text-blue-600" /></div>
            <div>
              <p className="text-xs text-gray-500">Placements MTD</p>
              <p className="text-lg font-bold text-gray-900">{stats.placementsMtd}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 flex items-center gap-3">
            <div className="p-2 bg-purple-50 rounded-lg"><CheckCircle2 className="w-4 h-4 text-purple-600" /></div>
            <div>
              <p className="text-xs text-gray-500">Probation Pass Rate</p>
              <p className="text-lg font-bold text-gray-900">{stats.probationPassRate}%</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search */}
      <div className="relative max-w-xs">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <Input
          placeholder="Search placements..."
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
              <TableHead className="font-semibold">Candidate</TableHead>
              <TableHead className="font-semibold">Role / Client</TableHead>
              <TableHead className="font-semibold">Start Date</TableHead>
              <TableHead className="font-semibold">Salary CTC</TableHead>
              <TableHead className="font-semibold">Fee</TableHead>
              <TableHead className="font-semibold">Invoice</TableHead>
              <TableHead className="font-semibold">Guarantee</TableHead>
              <TableHead className="font-semibold">Probation</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 && (
              <TableRow>
                <TableCell colSpan={8} className="text-center text-gray-400 py-12">
                  {placements.length === 0
                    ? 'No placements yet — place a candidate from the Pipeline to get started'
                    : 'No placements match your search'}
                </TableCell>
              </TableRow>
            )}
            {filtered.map(p => {
              const gStatus = guaranteeStatus(p)
              return (
                <TableRow key={p.id} className="hover:bg-gray-50">
                  <TableCell>
                    <p className="font-medium text-gray-900">{p.candidateName}</p>
                    <p className="text-xs text-gray-400">{new Date(p.placement_date).toLocaleDateString('en-ZA')}</p>
                  </TableCell>
                  <TableCell>
                    <p className="text-sm text-gray-800">{p.jobTitle}</p>
                    <p className="text-xs text-gray-400">{p.clientName}</p>
                  </TableCell>
                  <TableCell className="text-sm text-gray-600">
                    {new Date(p.start_date).toLocaleDateString('en-ZA')}
                  </TableCell>
                  <TableCell className="text-sm font-medium text-gray-800">
                    R {p.salary_ctc.toLocaleString('en-ZA')}
                  </TableCell>
                  <TableCell>
                    <p className="text-sm font-bold text-green-700">R {p.placement_fee_amount.toLocaleString('en-ZA')}</p>
                    <p className="text-xs text-gray-400">{p.placement_fee_percentage}%</p>
                  </TableCell>
                  <TableCell>
                    {p.invoice_paid ? (
                      <Badge className="bg-green-100 text-green-700 border-0 text-xs">
                        <CheckCircle2 className="w-3 h-3 mr-1" />Paid
                      </Badge>
                    ) : (
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-xs h-7 text-amber-700 border-amber-200 hover:bg-amber-50"
                        onClick={() => setPayDialogId(p.id)}
                      >
                        <Clock className="w-3 h-3 mr-1" />Mark Paid
                      </Button>
                    )}
                  </TableCell>
                  <TableCell>
                    <span className={cn('text-xs', gStatus.color)}>{gStatus.label}</span>
                  </TableCell>
                  <TableCell>
                    {p.probation_passed === true ? (
                      <Badge className="bg-green-100 text-green-700 border-0 text-xs">Passed</Badge>
                    ) : p.probation_passed === false ? (
                      <Badge className="bg-red-100 text-red-600 border-0 text-xs">Failed</Badge>
                    ) : (
                      <div className="flex gap-1">
                        <Button size="sm" variant="outline" className="text-xs h-6 px-2"
                          onClick={() => handleProbation(p.id, true)} disabled={isPending}>
                          ✓
                        </Button>
                        <Button size="sm" variant="outline" className="text-xs h-6 px-2 text-red-500"
                          onClick={() => handleProbation(p.id, false)} disabled={isPending}>
                          ✗
                        </Button>
                      </div>
                    )}
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </div>

      {/* Mark Paid Dialog */}
      <Dialog open={!!payDialogId} onOpenChange={open => !open && setPayDialogId(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Mark Invoice as Paid</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <div className="space-y-1">
              <Label htmlFor="pay_date">Payment Date</Label>
              <Input
                id="pay_date"
                type="date"
                value={payDate}
                onChange={e => setPayDate(e.target.value)}
              />
            </div>
            <div className="flex gap-2 justify-end">
              <Button variant="outline" onClick={() => setPayDialogId(null)}>Cancel</Button>
              <Button
                className="bg-green-700 hover:bg-green-800"
                disabled={isPending}
                onClick={() => payDialogId && handleMarkPaid(payDialogId)}
              >
                {isPending ? 'Saving…' : 'Confirm Payment'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
