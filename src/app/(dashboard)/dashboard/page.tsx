import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Users, Briefcase, TrendingUp, DollarSign, Clock, Target } from 'lucide-react'
import { createServerSupabaseClient } from '@/lib/supabase-server'
import { getAgencyUser } from '@/lib/auth-helpers'

async function getDashboardData(agencyId: string) {
  const supabase = await createServerSupabaseClient()
  const now = new Date()
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString()

  const [
    { count: openJobs },
    { count: activeCandidates },
    { data: placements },
    { data: activities },
    { data: pipelineCounts },
    { data: jobsForFill },
  ] = await Promise.all([
    supabase.from('jobs').select('*', { count: 'exact', head: true })
      .eq('agency_id', agencyId).eq('status', 'active'),
    supabase.from('candidates').select('*', { count: 'exact', head: true })
      .eq('agency_id', agencyId).eq('status', 'active'),
    supabase.from('placements').select('placement_fee, candidate_id, job_id, created_at')
      .eq('agency_id', agencyId).gte('created_at', monthStart),
    supabase.from('activities').select('action, metadata, created_at, entity_type')
      .eq('agency_id', agencyId).order('created_at', { ascending: false }).limit(5),
    supabase.from('applications').select('stage')
      .eq('agency_id', agencyId).not('stage', 'in', '("placed","rejected","withdrawn")'),
    supabase.from('jobs').select('created_at, filled_date')
      .eq('agency_id', agencyId).eq('status', 'filled').not('filled_date', 'is', null),
  ])

  const monthRevenue = placements?.reduce((sum, p) => sum + (Number(p.placement_fee) || 0), 0) ?? 0
  const monthPlacements = placements?.length ?? 0

  const avgDaysToFill = jobsForFill && jobsForFill.length > 0
    ? Math.round(
        jobsForFill.reduce((sum, j) => {
          const days = j.filled_date
            ? (new Date(j.filled_date).getTime() - new Date(j.created_at).getTime()) / 86400000
            : 0
          return sum + days
        }, 0) / jobsForFill.length
      )
    : null

  const stageCount: Record<string, number> = {}
  pipelineCounts?.forEach(a => {
    stageCount[a.stage] = (stageCount[a.stage] || 0) + 1
  })

  return {
    openJobs: openJobs ?? 0,
    activeCandidates: activeCandidates ?? 0,
    monthPlacements,
    monthRevenue,
    avgDaysToFill,
    activities: activities ?? [],
    stageCount,
  }
}

export default async function DashboardPage() {
  const user = await getAgencyUser()
  if (!user) return null

  const data = await getDashboardData(user.agency_id)

  const stats = [
    {
      label: 'Open Jobs',
      value: data.openJobs.toString(),
      icon: Briefcase,
      change: 'Active mandates',
      positive: true,
    },
    {
      label: 'Active Candidates',
      value: data.activeCandidates.toString(),
      icon: Users,
      change: 'In your database',
      positive: true,
    },
    {
      label: 'Placements (Month)',
      value: data.monthPlacements.toString(),
      icon: TrendingUp,
      change: 'This calendar month',
      positive: true,
    },
    {
      label: 'Revenue (Month)',
      value: data.monthRevenue > 0 ? `R ${data.monthRevenue.toLocaleString('en-ZA')}` : 'R 0',
      icon: DollarSign,
      change: 'Placement fees MTD',
      positive: true,
    },
    {
      label: 'Avg. Time-to-Fill',
      value: data.avgDaysToFill != null ? `${data.avgDaysToFill} days` : '—',
      icon: Clock,
      change: 'Across filled roles',
      positive: true,
    },
    {
      label: 'In Pipeline',
      value: Object.values(data.stageCount).reduce((a, b) => a + b, 0).toString(),
      icon: Target,
      change: 'Active applications',
      positive: true,
    },
  ]

  const pipelineStages = [
    { stage: 'CV Review', key: 'cv_review', color: 'bg-blue-100 text-blue-700' },
    { stage: 'Video Screen', key: 'video_screen', color: 'bg-purple-100 text-purple-700' },
    { stage: 'First Interview', key: 'first_interview', color: 'bg-yellow-100 text-yellow-700' },
    { stage: 'Client Shortlist', key: 'client_shortlist', color: 'bg-orange-100 text-orange-700' },
    { stage: 'Offer Stage', key: 'offer', color: 'bg-green-100 text-green-700' },
  ]

  const maxPipelineCount = Math.max(1, ...pipelineStages.map(s => data.stageCount[s.key] || 0))

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-sm text-gray-500 mt-1">
          Welcome back, {user.full_name ?? 'Recruiter'} — here&apos;s your recruitment overview
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        {stats.map((stat) => (
          <Card key={stat.label}>
            <CardContent className="pt-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-gray-500">{stat.label}</p>
                  <p className="text-2xl font-bold text-gray-900 mt-1">{stat.value}</p>
                  <p className={`text-xs mt-1 ${stat.positive ? 'text-green-600' : 'text-red-500'}`}>
                    {stat.change}
                  </p>
                </div>
                <div className="p-2 bg-green-50 rounded-lg">
                  <stat.icon className="w-5 h-5 text-green-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Activity */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Recent Activity</CardTitle>
          </CardHeader>
          <CardContent>
            {data.activities.length === 0 ? (
              <p className="text-sm text-gray-400 text-center py-4">
                No activity yet — start adding candidates and jobs!
              </p>
            ) : (
              <div className="space-y-3">
                {data.activities.map((item, i) => {
                  const meta = item.metadata as Record<string, string> | null
                  return (
                    <div key={i} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <Badge variant="secondary" className="text-xs shrink-0 capitalize">
                            {item.action?.replace(/_/g, ' ')}
                          </Badge>
                          <span className="text-sm font-medium truncate">
                            {meta?.candidate_name ?? meta?.name ?? item.entity_type}
                          </span>
                        </div>
                        {meta?.job_title && (
                          <p className="text-xs text-gray-500 mt-0.5">{meta.job_title}</p>
                        )}
                      </div>
                      <p className="text-xs text-gray-400 shrink-0 ml-3">
                        {new Date(item.created_at).toLocaleDateString('en-ZA')}
                      </p>
                    </div>
                  )
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Pipeline Overview */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Pipeline Overview</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {pipelineStages.map((item) => {
                const count = data.stageCount[item.key] || 0
                return (
                  <div key={item.stage} className="flex items-center justify-between">
                    <span className="text-sm text-gray-700">{item.stage}</span>
                    <div className="flex items-center gap-3">
                      <div className="w-32 h-2 bg-gray-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-green-500 rounded-full"
                          style={{ width: `${(count / maxPipelineCount) * 100}%` }}
                        />
                      </div>
                      <Badge variant="outline" className={`text-xs w-8 justify-center ${item.color}`}>
                        {count}
                      </Badge>
                    </div>
                  </div>
                )
              })}
              {Object.values(data.stageCount).every(c => c === 0) && (
                <p className="text-sm text-gray-400 text-center py-2">
                  No active applications yet
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
