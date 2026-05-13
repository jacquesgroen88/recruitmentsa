'use client'

import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Clock, Sparkles } from 'lucide-react'
import type { PipelineCandidate } from './pipeline-board'

interface Props {
  candidate: PipelineCandidate
  isDragging?: boolean
  onClick?: () => void
}

function scoreColor(score?: number) {
  if (!score) return 'text-gray-400'
  if (score >= 85) return 'text-green-600'
  if (score >= 70) return 'text-yellow-600'
  return 'text-red-500'
}

function scoreRing(score?: number) {
  if (!score) return 'border-gray-200'
  if (score >= 85) return 'border-green-400'
  if (score >= 70) return 'border-yellow-400'
  return 'border-red-400'
}

export function CandidateCard({ candidate, isDragging, onClick }: Props) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging: isSortDragging } = useSortable({
    id: candidate.id,
  })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  const initials = candidate.name
    .split(' ')
    .map(n => n[0])
    .join('')
    .substring(0, 2)
    .toUpperCase()

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      onClick={onClick}
      className={cn(
        'bg-white rounded-lg p-3 shadow-sm border border-gray-200 cursor-grab active:cursor-grabbing select-none',
        'hover:shadow-md hover:border-green-300 transition-all',
        (isSortDragging || isDragging) && 'opacity-50 shadow-lg'
      )}
    >
      <div className="flex items-start gap-2">
        {/* Avatar with AI score ring */}
        <div className={cn('w-8 h-8 rounded-full border-2 flex items-center justify-center shrink-0 text-xs font-bold bg-gray-100 text-gray-700', scoreRing(candidate.aiScore))}>
          {initials}
        </div>

        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-gray-900 truncate">{candidate.name}</p>
          <p className="text-xs text-gray-500 truncate">{candidate.role}</p>
          <p className="text-xs text-gray-400 truncate">{candidate.client}</p>
        </div>

        {/* AI Score */}
        {candidate.aiScore && (
          <div className="shrink-0 text-right">
            <div className={cn('flex items-center gap-0.5 text-xs font-bold', scoreColor(candidate.aiScore))}>
              <Sparkles className="w-3 h-3" />
              {candidate.aiScore}
            </div>
          </div>
        )}
      </div>

      <div className="mt-2 flex items-center justify-between gap-1">
        <div className="flex items-center gap-1 flex-wrap">
          {/* Source badge */}
          {candidate.source && (
            <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-4">
              {candidate.source}
            </Badge>
          )}
          {/* EE indicator */}
          {candidate.eeGroup && !candidate.eeGroup.toLowerCase().includes('white') && (
            <Badge className="text-[10px] px-1.5 py-0 h-4 bg-green-100 text-green-700 hover:bg-green-100 border-0">
              EE
            </Badge>
          )}
        </div>

        {/* Days in stage */}
        {candidate.daysInStage > 0 && (
          <div className={cn(
            'flex items-center gap-0.5 text-[10px] text-gray-400 shrink-0',
            candidate.daysInStage > 5 && 'text-red-500 font-semibold'
          )}>
            <Clock className="w-3 h-3" />
            {candidate.daysInStage}d
          </div>
        )}
      </div>

      {/* Salary */}
      {candidate.salaryCtc && (
        <p className="text-[10px] text-gray-400 mt-1">
          R {candidate.salaryCtc.toLocaleString('en-ZA')} CTC
        </p>
      )}
    </div>
  )
}
