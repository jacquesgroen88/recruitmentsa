'use client'

import { useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Download, AlertTriangle, CheckCircle2 } from 'lucide-react'
import { cn } from '@/lib/utils'

const EE_LABELS: Record<string, string> = {
  african_male: 'African Male', african_female: 'African Female',
  coloured_male: 'Coloured Male', coloured_female: 'Coloured Female',
  indian_male: 'Indian Male', indian_female: 'Indian Female',
  white_male: 'White Male', white_female: 'White Female',
  person_with_disability: 'Person w/ Disability', not_specified: 'Not Specified',
}

const EE_NON_WHITE = ['african_male', 'african_female', 'coloured_male', 'coloured_female',
  'indian_male', 'indian_female', 'person_with_disability']

interface PlacementRow {
  id: string
  placement_date: string
  candidateName: string
  jobTitle: string
  clientName: string
  eeGroup?: string
  isEE: boolean
}

interface POPIACandidate {
  id: string
  name: string
  status: 'no_consent' | 'expired'
  expiryDate?: string
}

interface Props {
  placements: PlacementRow[]
  popiaIssues: POPIACandidate[]
  defaultFrom: string
  defaultTo: string
}

export function EEReport({ placements, popiaIssues, defaultFrom, defaultTo }: Props) {
  const [from, setFrom] = useState(defaultFrom)
  const [to, setTo] = useState(defaultTo)

  // EE summary by group
  const groupCounts: Record<string, number> = {}
  for (const p of placements) {
    const g = p.eeGroup ?? 'not_specified'
    groupCounts[g] = (groupCounts[g] ?? 0) + 1
  }

  const total = placements.length
  const eeTotal = placements.filter(p => p.isEE).length
  const eeRate = total > 0 ? Math.round(eeTotal / total * 100) : 0

  function handleExport() {
    const url = `/api/compliance/export?from=${from}&to=${to}`
    window.open(url, '_blank')
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">EE & Compliance</h1>
          <p className="text-sm text-gray-500 mt-0.5">Employment Equity reporting and POPIA compliance</p>
        </div>
        <Button onClick={handleExport} variant="outline" className="flex items-center gap-2">
          <Download className="w-4 h-4" />
          Export CSV
        </Button>
      </div>

      {/* Date range */}
      <div className="flex items-center gap-3">
        <div className="space-y-1">
          <Label>From</Label>
          <Input type="date" value={from} onChange={e => setFrom(e.target.value)} className="w-40" />
        </div>
        <div className="space-y-1">
          <Label>To</Label>
          <Input type="date" value={to} onChange={e => setTo(e.target.value)} className="w-40" />
        </div>
      </div>

      {/* EE summary */}
      <div className="grid grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-gray-500">Total Placements</p>
            <p className="text-2xl font-bold text-gray-900">{total}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-gray-500">EE Placements</p>
            <p className="text-2xl font-bold text-green-700">{eeTotal}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-gray-500">EE Rate</p>
            <p className={cn('text-2xl font-bold', eeRate >= 50 ? 'text-green-700' : eeRate >= 30 ? 'text-yellow-600' : 'text-red-600')}>
              {eeRate}%
            </p>
          </CardContent>
        </Card>
      </div>

      {/* EE breakdown by designated group */}
      <Card>
        <CardHeader><CardTitle className="text-sm font-semibold text-gray-700">Placements by Designated Group</CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow className="bg-gray-50">
                <TableHead>Designated Group</TableHead>
                <TableHead>Placements</TableHead>
                <TableHead>% of Total</TableHead>
                <TableHead>EE Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {total === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-center text-gray-400 py-8">
                    No placements in this period
                  </TableCell>
                </TableRow>
              ) : (
                Object.entries(groupCounts)
                  .sort((a, b) => b[1] - a[1])
                  .map(([group, count]) => (
                    <TableRow key={group}>
                      <TableCell className="font-medium">{EE_LABELS[group] ?? group}</TableCell>
                      <TableCell>{count}</TableCell>
                      <TableCell>{Math.round(count / total * 100)}%</TableCell>
                      <TableCell>
                        {EE_NON_WHITE.includes(group) ? (
                          <Badge className="bg-green-100 text-green-700 border-0 text-xs">EE Designated</Badge>
                        ) : (
                          <Badge variant="outline" className="text-gray-500 text-xs">Non-EE</Badge>
                        )}
                      </TableCell>
                    </TableRow>
                  ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* POPIA Issues */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-semibold text-gray-700 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-500" />
            POPIA Compliance Issues
            {popiaIssues.length > 0 && (
              <Badge className="bg-red-100 text-red-600 border-0 text-xs ml-auto">{popiaIssues.length} issues</Badge>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {popiaIssues.length === 0 ? (
            <div className="flex items-center gap-2 text-green-700 py-4">
              <CheckCircle2 className="w-5 h-5" />
              <span className="text-sm font-medium">All active candidates have valid POPIA consent</span>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="bg-gray-50">
                  <TableHead>Candidate</TableHead>
                  <TableHead>Issue</TableHead>
                  <TableHead>Expiry Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {popiaIssues.map(c => (
                  <TableRow key={c.id}>
                    <TableCell className="font-medium">{c.name}</TableCell>
                    <TableCell>
                      <Badge className={cn(
                        'text-xs border-0',
                        c.status === 'no_consent' ? 'bg-red-100 text-red-600' : 'bg-amber-100 text-amber-700'
                      )}>
                        {c.status === 'no_consent' ? 'No Consent' : 'Consent Expired'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm text-gray-500">
                      {c.expiryDate ? new Date(c.expiryDate).toLocaleDateString('en-ZA') : '—'}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
