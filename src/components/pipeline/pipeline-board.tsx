'use client'

import { useState, useTransition } from 'react'
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  type DragStartEvent,
  type DragEndEvent,
} from '@dnd-kit/core'
import { PipelineColumn } from './pipeline-column'
import { CandidateCard } from './candidate-card'
import { CandidateDetailSheet } from './candidate-detail-sheet'
import { advanceStage, rejectApplication } from '@/app/actions/pipeline'
import type { PipelineStage } from '@/types'

export interface PipelineCandidate {
  id: string           // application id
  name: string
  role: string
  client: string
  stage: PipelineStage
  aiScore?: number
  eeGroup?: string
  source?: string
  daysInStage: number
  salaryCtc?: number
}

const STAGES: { id: PipelineStage; label: string; color: string }[] = [
  { id: 'cv_review',        label: 'CV Review',        color: 'border-t-blue-400' },
  { id: 'video_screen',     label: 'Video Screen',     color: 'border-t-purple-400' },
  { id: 'first_interview',  label: '1st Interview',    color: 'border-t-yellow-400' },
  { id: 'second_interview', label: '2nd Interview',    color: 'border-t-orange-400' },
  { id: 'client_shortlist', label: 'Client Shortlist', color: 'border-t-pink-400' },
  { id: 'client_interview', label: 'Client Interview', color: 'border-t-indigo-400' },
  { id: 'offer',            label: 'Offer',            color: 'border-t-teal-400' },
  { id: 'placed',           label: 'Placed ✓',         color: 'border-t-green-500' },
]

interface Props {
  initialCandidates: PipelineCandidate[]
}

export function PipelineBoard({ initialCandidates }: Props) {
  const [candidates, setCandidates] = useState<PipelineCandidate[]>(initialCandidates)
  const [activeId, setActiveId] = useState<string | null>(null)
  const [selectedCandidate, setSelectedCandidate] = useState<PipelineCandidate | null>(null)
  const [, startTransition] = useTransition()

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } })
  )

  const activeCandidate = candidates.find(c => c.id === activeId)

  function handleDragStart(event: DragStartEvent) {
    setActiveId(event.active.id as string)
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event
    setActiveId(null)
    if (!over) return

    const candidateId = active.id as string
    const newStage = over.id as PipelineStage
    const candidate = candidates.find(c => c.id === candidateId)

    if (!candidate || candidate.stage === newStage) return

    // Optimistic UI update
    setCandidates(prev =>
      prev.map(c => c.id === candidateId ? { ...c, stage: newStage, daysInStage: 0 } : c)
    )

    // Persist to Supabase in background
    startTransition(async () => {
      try {
        await advanceStage(candidateId, newStage)
      } catch {
        // Revert on failure
        setCandidates(prev =>
          prev.map(c => c.id === candidateId ? { ...c, stage: candidate.stage } : c)
        )
      }
    })
  }

  function handleCardClick(candidate: PipelineCandidate) {
    if (!activeId) setSelectedCandidate(candidate)
  }

  function handleAdvance(id: string, stage: string) {
    // Optimistic update
    setCandidates(prev =>
      prev.map(c => c.id === id ? { ...c, stage: stage as PipelineStage, daysInStage: 0 } : c)
    )
    // Persist
    startTransition(async () => {
      try {
        await advanceStage(id, stage as PipelineStage)
      } catch {
        // revalidatePath will handle refresh on next navigation
      }
    })
  }

  function handleReject(id: string) {
    // Optimistic: remove from board (rejected apps are excluded from query)
    setCandidates(prev => prev.filter(c => c.id !== id))
    startTransition(async () => {
      try {
        await rejectApplication(id)
      } catch {
        // Error — revalidatePath will reconcile on next navigation
      }
    })
  }

  const byStage = (stage: PipelineStage) => candidates.filter(c => c.stage === stage)

  return (
    <>
      <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
        <div className="flex gap-3 overflow-x-auto pb-4" style={{ minHeight: 'calc(100vh - 180px)' }}>
          {STAGES.map(stage => (
            <PipelineColumn
              key={stage.id}
              id={stage.id}
              label={stage.label}
              colorClass={stage.color}
              candidates={byStage(stage.id)}
              onCardClick={handleCardClick}
            />
          ))}
        </div>

        <DragOverlay>
          {activeCandidate && (
            <div className="rotate-2 opacity-90">
              <CandidateCard candidate={activeCandidate} isDragging />
            </div>
          )}
        </DragOverlay>
      </DndContext>

      <CandidateDetailSheet
        candidate={selectedCandidate}
        onClose={() => setSelectedCandidate(null)}
        onAdvance={handleAdvance}
        onReject={handleReject}
      />
    </>
  )
}
