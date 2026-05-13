// ─── Enums ────────────────────────────────────────────────────────────────────

export type PipelineStage =
  | 'sourced'
  | 'applied'
  | 'cv_review'
  | 'video_screen'
  | 'first_interview'
  | 'second_interview'
  | 'client_shortlist'
  | 'client_interview'
  | 'offer'
  | 'placed'
  | 'rejected'
  | 'withdrawn'

export type CandidateStatus = 'active' | 'placed' | 'not_available' | 'blacklisted'

export type JobStatus = 'draft' | 'active' | 'on_hold' | 'filled' | 'cancelled'

export type JobType = 'permanent' | 'contract' | 'temp' | 'internship' | 'fixed_term'

export type SeniorityLevel = 'junior' | 'mid' | 'senior' | 'management' | 'executive'

// Employment Equity designated groups (South Africa)
export type EEDesignatedGroup = 'african_male' | 'african_female' | 'coloured_male' | 'coloured_female' | 'indian_male' | 'indian_female' | 'white_male' | 'white_female' | 'person_with_disability' | 'not_specified'

export type SAProvince =
  | 'gauteng'
  | 'western_cape'
  | 'kwazulu_natal'
  | 'eastern_cape'
  | 'free_state'
  | 'limpopo'
  | 'mpumalanga'
  | 'north_west'
  | 'northern_cape'

// ─── Core Entities ────────────────────────────────────────────────────────────

export interface Candidate {
  id: string
  first_name: string
  last_name: string
  email: string
  phone?: string
  whatsapp?: string
  location?: string
  province?: SAProvince
  current_job_title?: string
  current_employer?: string
  current_salary_ctc?: number
  desired_salary_ctc?: number
  notice_period_weeks?: number
  ee_designated_group?: EEDesignatedGroup
  nationality?: string
  id_number?: string // POPIA — store securely, only when necessary
  cv_url?: string
  linkedin_url?: string
  skills: string[]
  industries: string[]
  ai_score?: number
  ai_summary?: string
  status: CandidateStatus
  popia_consent_given: boolean
  popia_consent_date?: string
  popia_expiry_date?: string
  source?: string // pnet | careerjunction | linkedin | referral | direct | etc.
  notes?: string
  created_at: string
  updated_at: string
  agency_id: string
}

export interface Client {
  id: string
  company_name: string
  industry?: string
  size?: 'startup' | 'sme' | 'mid_market' | 'enterprise'
  province?: SAProvince
  address?: string
  website?: string
  ee_target_percentage?: number
  bbee_level?: number
  primary_contact_name?: string
  primary_contact_email?: string
  primary_contact_phone?: string
  billing_email?: string
  placement_fee_percentage?: number // default placement fee % for this client
  payment_terms_days?: number
  notes?: string
  status: 'active' | 'inactive' | 'prospect'
  created_at: string
  updated_at: string
  agency_id: string
}

export interface Job {
  id: string
  title: string
  client_id: string
  client?: Client
  job_type: JobType
  seniority_level: SeniorityLevel
  province?: SAProvince
  city?: string
  remote_option: 'onsite' | 'hybrid' | 'remote'
  salary_min_ctc?: number
  salary_max_ctc?: number
  salary_visible: boolean
  description: string
  requirements: string[]
  nice_to_haves: string[]
  ee_target_group?: EEDesignatedGroup
  ee_priority: boolean
  status: JobStatus
  posted_pnet: boolean
  posted_careerjunction: boolean
  posted_linkedin: boolean
  posted_indeed: boolean
  placement_fee_percentage?: number
  deadline?: string
  filled_date?: string
  ai_analysis?: {
    mustHaves: string[]
    niceToHaves: string[]
    salaryBenchmark: string
    eeConsiderations: string
  }
  created_by: string
  created_at: string
  updated_at: string
  agency_id: string
}

export interface Application {
  id: string
  candidate_id: string
  candidate?: Candidate
  job_id: string
  job?: Job
  stage: PipelineStage
  ai_score?: number
  ai_summary?: string
  recruiter_score?: number
  recruiter_notes?: string
  client_feedback?: string
  client_status?: 'pending' | 'approved' | 'rejected'
  video_interview_url?: string
  video_interview_completed: boolean
  video_ai_transcript?: string
  interview_date?: string
  offer_amount_ctc?: number
  offer_accepted?: boolean
  rejection_reason?: string
  source: string
  created_at: string
  updated_at: string
  agency_id: string
}

export interface Placement {
  id: string
  application_id: string
  application?: Application
  candidate_id: string
  candidate?: Candidate
  job_id: string
  job?: Job
  client_id: string
  client?: Client
  placed_by: string
  placement_date: string
  start_date: string
  salary_ctc: number
  placement_fee_percentage: number
  placement_fee_amount: number
  invoice_number?: string
  invoice_date?: string
  invoice_paid: boolean
  invoice_paid_date?: string
  guarantee_end_date: string
  probation_passed?: boolean
  probation_end_date: string
  ee_contribution?: EEDesignatedGroup
  notes?: string
  created_at: string
  agency_id: string
}

export interface Agency {
  id: string
  name: string
  slug: string
  logo_url?: string
  plan: 'solo' | 'agency' | 'scale' | 'enterprise'
  plan_expires_at?: string
  primary_color?: string
  email: string
  phone?: string
  province?: SAProvince
  bbee_level?: number
  information_officer_name?: string
  information_officer_email?: string
  created_at: string
}

export interface User {
  id: string
  agency_id: string
  email: string
  full_name: string
  role: 'owner' | 'admin' | 'recruiter' | 'viewer'
  avatar_url?: string
  created_at: string
}

// ─── Dashboard / Analytics ────────────────────────────────────────────────────

export interface RecruitmentMetrics {
  open_jobs: number
  active_candidates: number
  placements_this_month: number
  placements_this_year: number
  revenue_this_month: number
  revenue_this_year: number
  avg_time_to_fill_days: number
  offer_acceptance_rate: number
  probation_retention_rate: number
  ee_placement_rate: number
  pipeline_by_stage: Record<PipelineStage, number>
  top_channels: Array<{ channel: string; placements: number; cost_per_hire: number }>
}

// ─── SA-Specific ──────────────────────────────────────────────────────────────

export interface EEReport {
  reporting_period_start: string
  reporting_period_end: string
  total_placements: number
  ee_placements: number
  ee_percentage: number
  by_designated_group: Record<EEDesignatedGroup, number>
  by_occupational_level: Record<SeniorityLevel, { total: number; ee: number; percentage: number }>
  clients_supported: number
}
