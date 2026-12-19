CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(120) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  phone VARCHAR(30),
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(20) NOT NULL DEFAULT 'applicant'
    CHECK (role IN ('applicant', 'staff', 'admin')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS application_number_counters (
  application_year SMALLINT PRIMARY KEY,
  last_value BIGINT NOT NULL CHECK (last_value > 0)
);

CREATE TABLE IF NOT EXISTS applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  application_number VARCHAR(40) NOT NULL UNIQUE,
  applicant_type VARCHAR(20) NOT NULL
    CHECK (applicant_type IN ('individual', 'organization')),
  applicant_name VARCHAR(120) NOT NULL,
  organization_name VARCHAR(200),
  email VARCHAR(255) NOT NULL,
  phone VARCHAR(30),
  address VARCHAR(500) NOT NULL,
  issuing_university VARCHAR(100) NOT NULL DEFAULT 'Periyar University'
    CHECK (issuing_university = 'Periyar University'),
  candidate_name VARCHAR(120) NOT NULL,
  register_number VARCHAR(60) NOT NULL,
  certificate_type VARCHAR(100) NOT NULL,
  course_name VARCHAR(160) NOT NULL,
  department VARCHAR(160) NOT NULL,
  passing_year SMALLINT NOT NULL CHECK (passing_year BETWEEN 1900 AND 2100),
  semester VARCHAR(40),
  verification_purpose VARCHAR(30) NOT NULL
    CHECK (verification_purpose IN (
      'higher_education',
      'employment',
      'visa_embassy',
      'government_purpose',
      'other'
    )),
  status VARCHAR(20) NOT NULL DEFAULT 'submitted'
    CHECK (status IN ('submitted')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (
    (applicant_type = 'individual' AND organization_name IS NULL)
    OR (applicant_type = 'organization' AND organization_name IS NOT NULL)
  )
);

CREATE INDEX IF NOT EXISTS applications_user_created_idx
  ON applications (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
  document_type VARCHAR(30) NOT NULL
    CHECK (document_type IN (
      'original_certificate',
      'marksheet',
      'applicant_id',
      'authorization_letter'
    )),
  original_filename VARCHAR(255) NOT NULL,
  stored_filename VARCHAR(100) NOT NULL UNIQUE,
  mime_type VARCHAR(100) NOT NULL
    CHECK (mime_type IN ('application/pdf', 'image/jpeg', 'image/png')),
  file_size BIGINT NOT NULL CHECK (file_size BETWEEN 1 AND 20971520),
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (application_id, document_type)
);

CREATE INDEX IF NOT EXISTS documents_application_idx
  ON documents (application_id);
