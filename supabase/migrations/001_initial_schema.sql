-- SATalentPro Initial Schema
-- Multi-tenant recruitment platform for South African agencies
-- All tables have agency_id for Row Level Security (RLS) isolation

-- ─── Extensions ──────────────────────────────────────────────────────────────
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm"; -- for fuzzy search on candidate names/skills

-- ─── Enums ───────────────────────────────────────────────────────────────────
CREATE TYPE pipeline_stage AS ENUM (
  'sourced', 'applied', 'cv_review', 'video_screen',
  'first_interview', 'second_interview', 'client_shortlist',
  'client_interview', 'offer', 'placed', 'rejected', 'withdrawn'
);

CREATE TYPE candidate_status AS ENUM ('active', 'placed', 'not_available', 'blacklisted');
CREATE TYPE job_status AS ENUM ('draft', 'active', 'on_hold', 'filled', 'cancelled');
CREATE TYPE job_type AS ENUM ('permanent', 'contract', 'temp', 'internship', 'fixed_term');
CREATE TYPE seniority_level AS ENUM ('junior', 'mid', 'senior', 'management', 'executive');
CREATE TYPE agency_plan AS ENUM ('solo', 'agency', 'scale', 'enterprise');
CREATE TYPE user_role AS ENUM ('owner', 'admin', 'recruiter', 'viewer');
CREATE TYPE remote_option AS ENUM ('onsite', 'hybrid', 'remote');
CREATE TYPE client_status AS ENUM ('active', 'inactive', 'prospect');

-- SA-specific
CREATE TYPE sa_province AS ENUM (
  'gauteng', 'western_cape', 'kwazulu_natal', 'eastern_cape',
  'free_state', 'limpopo', 'mpumalanga', 'north_west', 'northern_cape'
);
CREATE TYPE ee_designated_group AS ENUM (
  'african_male', 'african_female',
  'coloured_male', 'coloured_female',
  'indian_male', 'indian_female',
  'white_male', 'white_female',
  'person_with_disability', 'not_specified'
);

-- ─── Agencies (tenants) ───────────────────────────────────────────────────────
CREATE TABLE agencies (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  logo_url TEXT,
  plan agency_plan NOT NULL DEFAULT 'solo',
  plan_expires_at TIMESTAMPTZ,
  primary_color TEXT DEFAULT '#16a34a',
  email TEXT NOT NULL,
  phone TEXT,
  province sa_province,
  bbee_level SMALLINT CHECK (bbee_level BETWEEN 1 AND 8),
  information_officer_name TEXT,
  information_officer_email TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── Users ────────────────────────────────────────────────────────────────────
CREATE TABLE users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  agency_id UUID NOT NULL REFERENCES agencies(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT NOT NULL,
  role user_role NOT NULL DEFAULT 'recruiter',
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── Clients ──────────────────────────────────────────────────────────────────
CREATE TABLE clients (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  agency_id UUID NOT NULL REFERENCES agencies(id) ON DELETE CASCADE,
  company_name TEXT NOT NULL,
  industry TEXT,
  size TEXT CHECK (size IN ('startup', 'sme', 'mid_market', 'enterprise')),
  province sa_province,
  address TEXT,
  website TEXT,
  ee_target_percentage NUMERIC(5,2),
  bbee_level SMALLINT CHECK (bbee_level BETWEEN 1 AND 8),
  primary_contact_name TEXT,
  primary_contact_email TEXT,
  primary_contact_phone TEXT,
  billing_email TEXT,
  placement_fee_percentage NUMERIC(5,2) DEFAULT 15.00,
  payment_terms_days INTEGER DEFAULT 30,
  notes TEXT,
  status client_status NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── Candidates ───────────────────────────────────────────────────────────────
CREATE TABLE candidates (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  agency_id UUID NOT NULL REFERENCES agencies(id) ON DELETE CASCADE,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  whatsapp TEXT,
  location TEXT,
  province sa_province,
  current_job_title TEXT,
  current_employer TEXT,
  current_salary_ctc NUMERIC(12,2),
  desired_salary_ctc NUMERIC(12,2),
  notice_period_weeks INTEGER,
  ee_designated_group ee_designated_group DEFAULT 'not_specified',
  nationality TEXT,
  cv_url TEXT,
  linkedin_url TEXT,
  skills TEXT[] DEFAULT '{}',
  industries TEXT[] DEFAULT '{}',
  ai_score SMALLINT CHECK (ai_score BETWEEN 0 AND 100),
  ai_summary TEXT,
  status candidate_status NOT NULL DEFAULT 'active',
  -- POPIA compliance fields
  popia_consent_given BOOLEAN NOT NULL DEFAULT FALSE,
  popia_consent_date TIMESTAMPTZ,
  popia_expiry_date TIMESTAMPTZ,
  popia_consent_ip TEXT,
  source TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_candidates_agency ON candidates(agency_id);
CREATE INDEX idx_candidates_status ON candidates(agency_id, status);
CREATE INDEX idx_candidates_skills ON candidates USING GIN(skills);
CREATE INDEX idx_candidates_name_search ON candidates USING GIN(
  (first_name || ' ' || last_name) gin_trgm_ops
);

-- ─── Jobs ─────────────────────────────────────────────────────────────────────
CREATE TABLE jobs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  agency_id UUID NOT NULL REFERENCES agencies(id) ON DELETE CASCADE,
  client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  job_type job_type NOT NULL DEFAULT 'permanent',
  seniority_level seniority_level NOT NULL DEFAULT 'mid',
  province sa_province,
  city TEXT,
  remote_option remote_option NOT NULL DEFAULT 'onsite',
  salary_min_ctc NUMERIC(12,2),
  salary_max_ctc NUMERIC(12,2),
  salary_visible BOOLEAN NOT NULL DEFAULT FALSE,
  description TEXT NOT NULL,
  requirements TEXT[] DEFAULT '{}',
  nice_to_haves TEXT[] DEFAULT '{}',
  ee_target_group ee_designated_group,
  ee_priority BOOLEAN NOT NULL DEFAULT FALSE,
  status job_status NOT NULL DEFAULT 'draft',
  -- Job board posting status
  posted_pnet BOOLEAN NOT NULL DEFAULT FALSE,
  posted_careerjunction BOOLEAN NOT NULL DEFAULT FALSE,
  posted_linkedin BOOLEAN NOT NULL DEFAULT FALSE,
  posted_indeed BOOLEAN NOT NULL DEFAULT FALSE,
  placement_fee_percentage NUMERIC(5,2),
  deadline DATE,
  filled_date DATE,
  ai_analysis JSONB,
  created_by UUID REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_jobs_agency ON jobs(agency_id);
CREATE INDEX idx_jobs_status ON jobs(agency_id, status);
CREATE INDEX idx_jobs_client ON jobs(client_id);

-- ─── Applications (candidate × job pipeline) ──────────────────────────────────
CREATE TABLE applications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  agency_id UUID NOT NULL REFERENCES agencies(id) ON DELETE CASCADE,
  candidate_id UUID NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,
  job_id UUID NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  stage pipeline_stage NOT NULL DEFAULT 'applied',
  ai_score SMALLINT CHECK (ai_score BETWEEN 0 AND 100),
  ai_summary TEXT,
  recruiter_score SMALLINT CHECK (recruiter_score BETWEEN 0 AND 10),
  recruiter_notes TEXT,
  client_feedback TEXT,
  client_status TEXT CHECK (client_status IN ('pending', 'approved', 'rejected')),
  video_interview_url TEXT,
  video_interview_completed BOOLEAN NOT NULL DEFAULT FALSE,
  video_ai_transcript TEXT,
  interview_date TIMESTAMPTZ,
  offer_amount_ctc NUMERIC(12,2),
  offer_accepted BOOLEAN,
  rejection_reason TEXT,
  source TEXT NOT NULL DEFAULT 'direct',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(candidate_id, job_id)
);

CREATE INDEX idx_applications_agency ON applications(agency_id);
CREATE INDEX idx_applications_job ON applications(job_id);
CREATE INDEX idx_applications_candidate ON applications(candidate_id);
CREATE INDEX idx_applications_stage ON applications(agency_id, stage);

-- ─── Pipeline stage history (audit trail) ────────────────────────────────────
CREATE TABLE pipeline_history (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  application_id UUID NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
  from_stage pipeline_stage,
  to_stage pipeline_stage NOT NULL,
  changed_by UUID REFERENCES users(id),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── Placements ───────────────────────────────────────────────────────────────
CREATE TABLE placements (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  agency_id UUID NOT NULL REFERENCES agencies(id) ON DELETE CASCADE,
  application_id UUID NOT NULL REFERENCES applications(id),
  candidate_id UUID NOT NULL REFERENCES candidates(id),
  job_id UUID NOT NULL REFERENCES jobs(id),
  client_id UUID NOT NULL REFERENCES clients(id),
  placed_by UUID REFERENCES users(id),
  placement_date DATE NOT NULL,
  start_date DATE NOT NULL,
  salary_ctc NUMERIC(12,2) NOT NULL,
  placement_fee_percentage NUMERIC(5,2) NOT NULL,
  placement_fee_amount NUMERIC(12,2) NOT NULL,
  invoice_number TEXT,
  invoice_date DATE,
  invoice_paid BOOLEAN NOT NULL DEFAULT FALSE,
  invoice_paid_date DATE,
  guarantee_end_date DATE NOT NULL,
  probation_end_date DATE NOT NULL,
  probation_passed BOOLEAN,
  ee_contribution ee_designated_group,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_placements_agency ON placements(agency_id);
CREATE INDEX idx_placements_client ON placements(client_id);

-- ─── Activity feed ────────────────────────────────────────────────────────────
CREATE TABLE activities (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  agency_id UUID NOT NULL REFERENCES agencies(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id),
  entity_type TEXT NOT NULL, -- candidate | job | application | placement | client
  entity_id UUID NOT NULL,
  action TEXT NOT NULL,
  metadata JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_activities_agency ON activities(agency_id, created_at DESC);
CREATE INDEX idx_activities_entity ON activities(entity_type, entity_id);

-- ─── Auto-update updated_at ───────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_candidates_updated_at BEFORE UPDATE ON candidates
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER update_clients_updated_at BEFORE UPDATE ON clients
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER update_jobs_updated_at BEFORE UPDATE ON jobs
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER update_applications_updated_at BEFORE UPDATE ON applications
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ─── Row Level Security ───────────────────────────────────────────────────────
ALTER TABLE agencies ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE candidates ENABLE ROW LEVEL SECURITY;
ALTER TABLE jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE pipeline_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE placements ENABLE ROW LEVEL SECURITY;
ALTER TABLE activities ENABLE ROW LEVEL SECURITY;

-- Users see only their agency's data
CREATE POLICY "agency_isolation" ON clients
  FOR ALL USING (agency_id = (SELECT agency_id FROM users WHERE id = auth.uid()));

CREATE POLICY "agency_isolation" ON candidates
  FOR ALL USING (agency_id = (SELECT agency_id FROM users WHERE id = auth.uid()));

CREATE POLICY "agency_isolation" ON jobs
  FOR ALL USING (agency_id = (SELECT agency_id FROM users WHERE id = auth.uid()));

CREATE POLICY "agency_isolation" ON applications
  FOR ALL USING (agency_id = (SELECT agency_id FROM users WHERE id = auth.uid()));

CREATE POLICY "agency_isolation" ON placements
  FOR ALL USING (agency_id = (SELECT agency_id FROM users WHERE id = auth.uid()));

CREATE POLICY "agency_isolation" ON activities
  FOR ALL USING (agency_id = (SELECT agency_id FROM users WHERE id = auth.uid()));

CREATE POLICY "own_agency" ON agencies
  FOR SELECT USING (id = (SELECT agency_id FROM users WHERE id = auth.uid()));

CREATE POLICY "own_profile" ON users
  FOR ALL USING (id = auth.uid() OR agency_id = (SELECT agency_id FROM users WHERE id = auth.uid()));
