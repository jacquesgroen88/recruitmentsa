'use client'

import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { cn } from '@/lib/utils'
import { CandidateCard } from './candidate-card'
import type { PipelineStage } from '@/types'
import type { PipelineCandidate } from './pipeline-board'

interface Props {
  id: PipelineStage
  label: string
  colorClass: string
  candidates: PipelineCandidate[]
  onCardClick: (candidate: PipelineCandidate) => void
}

export function PipelineColumn({ id, label, colorClass, candidates, onCardClick }: Props) {
  const { setNodeRef, isOver } = useDroppable({ id })

  return (
    <div
      ref={setNodeRef}
      className={cn(
        'flex flex-col w-64 shrink-0 rounded-lg bg-gray-100 border-t-4 transition-colors',
        colorClass,
        isOver && 'bg-gray-200'
      )}
    >
      {/* Column header */}
      <div className="px-3 pt-3 pb-2 flex items-center justify-between">
        <span className="text-xs font-semibold text-gray-700 uppercase tracking-wide">{label}</span>
        <span className="text-xs font-bold text-gray-500 bg-white rounded-full px-2 py-0.5 min-w-[24px] text-center">
          {candidates.length}
        </span>
      </div>

      {/* Cards */}
      <SortableContext items={candidates.map(c => c.id)} strategy={verticalListSortingStrategy}>
        <div className="flex-1 overflow-y-auto px-2 pb-3 space-y-2" style={{ minHeight: 80 }}>
          {candidates.map(candidate => (
            <CandidateCard key={candidate.id} candidate={candidate} onClick={() => onCardClick(candidate)} />
          ))}
          {candidates.length === 0 && (
            <div className="flex items-center justify-center h-16 border-2 border-dashed border-gray-300 rounded-lg">
              <span className="text-xs text-gray-400">Drop here</span>
            </div>
          )}
        </div>
      </SortableContext>
    </div>
  )
}
