'use client'

import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { Sparkles, Clock, Phone, Mail, ExternalLink, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { PipelineCandidate } from './pipeline-board'

const STAGE_LABELS: Record<string, string> = {
  sourced: 'Sourced', applied: 'Applied', cv_review: 'CV Review',
  video_screen: 'Video Screen', first_interview: '1st Interview',
  second_interview: '2nd Interview', client_shortlist: 'Client Shortlist',
  client_interview: 'Client Interview', offer: 'Offer', placed: 'Placed',
  rejected: 'Rejected', withdrawn: 'Withdrawn',
}

const NEXT_STAGES: Record<string, string> = {
  cv_review: 'video_screen', video_screen: 'first_interview',
  first_interview: 'second_interview', second_interview: 'client_shortlist',
  client_shortlist: 'client_interview', client_interview: 'offer',
  offer: 'placed',
}

function scoreColor(score?: number) {
  if (!score) return 'text-gray-400'
  if (score >= 85) return 'text-green-600'
  if (score >= 70) return 'text-yellow-600'
  return 'text-red-500'
}

interface Props {
  candidate: PipelineCandidate | null
  onClose: () => void
  onAdvance: (id: string, stage: string) => void
  onReject: (id: string) => void
}

export function CandidateDetailSheet({ candidate, onClose, onAdvance, onReject }: Props) {
  if (!candidate) return null

  const nextStage = NEXT_STAGES[candidate.stage]

  const initials = candidate.name
    .split(' ')
    .map(n => n[0])
    .join('')
    .substring(0, 2)
    .toUpperCase()

  return (
    <Sheet open={!!candidate} onOpenChange={open => !open && onClose()}>
      <SheetContent className="w-[420px] sm:w-[480px] overflow-y-auto">
        <SheetHeader className="pb-4">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-full bg-gray-100 flex items-center justify-center text-xl font-bold text-gray-600 shrink-0">
              {initials}
            </div>
            <div>
              <SheetTitle className="text-xl">{candidate.name}</SheetTitle>
              <p className="text-sm text-gray-500 mt-0.5">{candidate.role}</p>
              <p className="text-sm text-gray-400">{candidate.client}</p>
            </div>
          </div>
        </SheetHeader>

        <div className="space-y-5">
          {/* AI Score */}
          {candidate.aiScore && (
            <div className="flex items-center gap-3 bg-gray-50 rounded-lg p-3">
              <Sparkles className={cn('w-5 h-5', scoreColor(candidate.aiScore))} />
              <div>
                <p className={cn('text-2xl font-bold', scoreColor(candidate.aiScore))}>{candidate.aiScore}<span className="text-sm font-normal text-gray-400">/100</span></p>
                <p className="text-xs text-gray-500">AI match score</p>
              </div>
              {candidate.eeGroup && (
                <Badge className="ml-auto bg-green-100 text-green-700 border-0">{candidate.eeGroup}</Badge>
              )}
            </div>
          )}

          {/* Current stage */}
          <div>
            <p className="text-xs font-semibold text-gray-400 uppercase mb-2">Pipeline Stage</p>
            <div className="flex items-center gap-2 flex-wrap">
              <Badge variant="outline" className="text-sm px-3 py-1">{STAGE_LABELS[candidate.stage]}</Badge>
              {candidate.daysInStage > 0 && (
                <span className={cn('flex items-center gap-1 text-xs', candidate.daysInStage > 5 ? 'text-red-500 font-semibold' : 'text-gray-400')}>
                  <Clock className="w-3 h-3" />
                  {candidate.daysInStage} days in this stage
                  {candidate.daysInStage > 5 && ' — follow up!'}
                </span>
              )}
            </div>
          </div>

          <Separator />

          {/* Details */}
          <div className="space-y-2">
            <p className="text-xs font-semibold text-gray-400 uppercase">Details</p>
            {candidate.salaryCtc && (
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Salary CTC</span>
                <span className="font-medium">R {candidate.salaryCtc.toLocaleString('en-ZA')}/month</span>
              </div>
            )}
            {candidate.source && (
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Source</span>
                <span className="font-medium">{candidate.source}</span>
              </div>
            )}
          </div>

          <Separator />

          {/* Quick contact */}
          <div className="space-y-2">
            <p className="text-xs font-semibold text-gray-400 uppercase">Quick Actions</p>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" className="flex-1">
                <Phone className="w-3.5 h-3.5 mr-1.5" />Call
              </Button>
              <Button variant="outline" size="sm" className="flex-1">
                <Mail className="w-3.5 h-3.5 mr-1.5" />Email
              </Button>
              <Button variant="outline" size="sm" className="flex-1">
                <ExternalLink className="w-3.5 h-3.5 mr-1.5" />LinkedIn
              </Button>
            </div>
          </div>

          <Separator />

          {/* Advance / Reject */}
          <div className="space-y-2">
            <p className="text-xs font-semibold text-gray-400 uppercase">Move Stage</p>
            {nextStage && (
              <Button
                className="w-full bg-green-700 hover:bg-green-800"
                onClick={() => { onAdvance(candidate.id, nextStage); onClose() }}
              >
                Advance to {STAGE_LABELS[nextStage]}
                <ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            )}
            {candidate.stage !== 'placed' && candidate.stage !== 'rejected' && (
              <Button
                variant="outline"
                className="w-full text-red-500 border-red-200 hover:bg-red-50"
                onClick={() => { onReject(candidate.id); onClose() }}
              >
                Mark as Rejected
              </Button>
            )}
          </div>

          {/* Notes placeholder */}
          <Separator />
          <div>
            <p className="text-xs font-semibold text-gray-400 uppercase mb-2">Recruiter Notes</p>
            <textarea
              rows={3}
              placeholder="Add notes about this candidate…"
              className="w-full text-sm border border-gray-200 rounded-lg p-2.5 resize-none focus:outline-none focus:ring-2 focus:ring-green-200"
            />
          </div>
        </div>
      </SheetContent>
    </Sheet>
  )
}
