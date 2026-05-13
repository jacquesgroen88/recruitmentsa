'use client'

import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line, PieChart, Pie, Cell, Legend,
} from 'recharts'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { TrendingUp, DollarSign, Clock, Users } from 'lucide-react'

interface MonthlyData {
  month: string
  placements: number
  revenue: number
}

interface StageData {
  stage: string
  count: number
}

interface SourceData {
  source: string
  placements: number
  avgFee: number
}

interface EEData {
  month: string
  eeRate: number
}

interface KPIs {
  totalRevenueMtd: number
  totalPlacementsMtd: number
  avgTimeToFill: number
  eeRateYtd: number
}

interface Props {
  monthly: MonthlyData[]
  stages: StageData[]
  sources: SourceData[]
  eeByMonth: EEData[]
  kpis: KPIs
}

const COLORS = ['#16a34a', '#2563eb', '#d97706', '#7c3aed', '#db2777', '#0891b2', '#65a30d']

const formatZAR = (v: number) => `R ${(v / 1000).toFixed(0)}k`

export function AnalyticsView({ monthly, stages, sources, eeByMonth, kpis }: Props) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Analytics</h1>
        <p className="text-sm text-gray-500 mt-0.5">Revenue, placements, and performance insights</p>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-4 flex items-center gap-3">
            <div className="p-2 bg-green-50 rounded-lg"><DollarSign className="w-4 h-4 text-green-600" /></div>
            <div>
              <p className="text-xs text-gray-500">Revenue MTD</p>
              <p className="text-xl font-bold text-gray-900">R {kpis.totalRevenueMtd.toLocaleString('en-ZA')}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 flex items-center gap-3">
            <div className="p-2 bg-blue-50 rounded-lg"><TrendingUp className="w-4 h-4 text-blue-600" /></div>
            <div>
              <p className="text-xs text-gray-500">Placements MTD</p>
              <p className="text-xl font-bold text-gray-900">{kpis.totalPlacementsMtd}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 flex items-center gap-3">
            <div className="p-2 bg-orange-50 rounded-lg"><Clock className="w-4 h-4 text-orange-600" /></div>
            <div>
              <p className="text-xs text-gray-500">Avg Time to Fill</p>
              <p className="text-xl font-bold text-gray-900">{kpis.avgTimeToFill}d</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 flex items-center gap-3">
            <div className="p-2 bg-purple-50 rounded-lg"><Users className="w-4 h-4 text-purple-600" /></div>
            <div>
              <p className="text-xs text-gray-500">EE Rate YTD</p>
              <p className="text-xl font-bold text-gray-900">{kpis.eeRateYtd}%</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-2 gap-5">
        {/* Revenue by month */}
        <Card>
          <CardHeader><CardTitle className="text-sm font-semibold text-gray-700">Revenue (12 months)</CardTitle></CardHeader>
          <CardContent>
            {monthly.length === 0 ? (
              <p className="text-sm text-gray-400 py-8 text-center">No placements yet</p>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={monthly} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                  <YAxis tickFormatter={formatZAR} tick={{ fontSize: 11 }} width={55} />
                  <Tooltip formatter={(v) => [`R ${Number(v).toLocaleString('en-ZA')}`, 'Revenue']} />
                  <Bar dataKey="revenue" fill="#16a34a" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Placements by month */}
        <Card>
          <CardHeader><CardTitle className="text-sm font-semibold text-gray-700">Placements (12 months)</CardTitle></CardHeader>
          <CardContent>
            {monthly.length === 0 ? (
              <p className="text-sm text-gray-400 py-8 text-center">No placements yet</p>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <LineChart data={monthly} margin={{ top: 0, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(v) => [Number(v), 'Placements']} />
                  <Line type="monotone" dataKey="placements" stroke="#2563eb" strokeWidth={2} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Pipeline funnel */}
        <Card>
          <CardHeader><CardTitle className="text-sm font-semibold text-gray-700">Pipeline Funnel</CardTitle></CardHeader>
          <CardContent>
            {stages.length === 0 ? (
              <p className="text-sm text-gray-400 py-8 text-center">No pipeline data yet</p>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={stages} layout="vertical" margin={{ top: 0, right: 10, left: 80, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                  <YAxis type="category" dataKey="stage" tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(v) => [Number(v), 'Candidates']} />
                  <Bar dataKey="count" fill="#7c3aed" radius={[0, 3, 3, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Source ROI */}
        <Card>
          <CardHeader><CardTitle className="text-sm font-semibold text-gray-700">Source ROI</CardTitle></CardHeader>
          <CardContent>
            {sources.length === 0 ? (
              <p className="text-sm text-gray-400 py-8 text-center">No source data yet</p>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie
                    data={sources}
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    dataKey="placements"
                    nameKey="source"
                    label={({ name, percent }) => `${name} ${((percent ?? 0) * 100).toFixed(0)}%`}
                    labelLine={false}
                  >
                    {sources.map((_, i) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Pie>
                  <Legend />
                  <Tooltip formatter={(v) => [Number(v), 'Placements']} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      {/* EE rate trend */}
      {eeByMonth.length > 0 && (
        <Card>
          <CardHeader><CardTitle className="text-sm font-semibold text-gray-700">EE Placement Rate (%) — Monthly</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={180}>
              <LineChart data={eeByMonth} margin={{ top: 0, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 100]} tickFormatter={v => `${v}%`} tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v) => [`${Number(v)}%`, 'EE Rate']} />
                <Line type="monotone" dataKey="eeRate" stroke="#16a34a" strokeWidth={2} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
