-- Phases 3-5: quotations, sales analytics and project/payment operations.
-- Run once in the same Neon database used by the Worker, before deploying this release.

CREATE TABLE IF NOT EXISTS whatsapp_quotes (
  id BIGSERIAL PRIMARY KEY,
  quote_number VARCHAR(40) UNIQUE,
  enquiry_id BIGINT NOT NULL REFERENCES whatsapp_sales_enquiries(id) ON DELETE RESTRICT,
  whatsapp_number VARCHAR(20) NOT NULL,
  customer_name VARCHAR(120),
  title VARCHAR(180) NOT NULL,
  currency VARCHAR(8) NOT NULL DEFAULT 'UGX',
  items JSONB NOT NULL DEFAULT '[]'::jsonb,
  subtotal NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (subtotal >= 0),
  discount_amount NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (discount_amount >= 0),
  tax_amount NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (tax_amount >= 0),
  total_amount NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (total_amount >= 0),
  terms TEXT,
  valid_until DATE,
  status VARCHAR(20) NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft','approved','sent','accepted','rejected','expired')),
  approved_at TIMESTAMPTZ,
  sent_at TIMESTAMPTZ,
  responded_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS whatsapp_quotes_enquiry_idx
  ON whatsapp_quotes (enquiry_id, created_at DESC);
CREATE INDEX IF NOT EXISTS whatsapp_quotes_status_idx
  ON whatsapp_quotes (status, created_at DESC);

CREATE TABLE IF NOT EXISTS whatsapp_projects (
  id BIGSERIAL PRIMARY KEY,
  project_code VARCHAR(40) UNIQUE,
  enquiry_id BIGINT NOT NULL UNIQUE REFERENCES whatsapp_sales_enquiries(id) ON DELETE RESTRICT,
  quote_id BIGINT REFERENCES whatsapp_quotes(id) ON DELETE SET NULL,
  whatsapp_number VARCHAR(20) NOT NULL,
  customer_name VARCHAR(120),
  name VARCHAR(180) NOT NULL,
  description TEXT,
  agreed_amount NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (agreed_amount >= 0),
  currency VARCHAR(8) NOT NULL DEFAULT 'UGX',
  start_date DATE,
  target_date DATE,
  status VARCHAR(20) NOT NULL DEFAULT 'planned'
    CHECK (status IN ('planned','active','on_hold','completed','cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS whatsapp_projects_status_idx
  ON whatsapp_projects (status, created_at DESC);

CREATE TABLE IF NOT EXISTS whatsapp_project_milestones (
  id BIGSERIAL PRIMARY KEY,
  project_id BIGINT NOT NULL REFERENCES whatsapp_projects(id) ON DELETE CASCADE,
  title VARCHAR(180) NOT NULL,
  description TEXT,
  due_date DATE,
  status VARCHAR(20) NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending','in_progress','completed','blocked')),
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS whatsapp_project_milestones_project_idx
  ON whatsapp_project_milestones (project_id, due_date, id);

CREATE TABLE IF NOT EXISTS whatsapp_project_payments (
  id BIGSERIAL PRIMARY KEY,
  project_id BIGINT NOT NULL REFERENCES whatsapp_projects(id) ON DELETE RESTRICT,
  amount NUMERIC(14,2) NOT NULL CHECK (amount > 0),
  currency VARCHAR(8) NOT NULL DEFAULT 'UGX',
  payment_method VARCHAR(60),
  reference VARCHAR(120),
  payment_date DATE NOT NULL DEFAULT CURRENT_DATE,
  status VARCHAR(20) NOT NULL DEFAULT 'confirmed'
    CHECK (status IN ('pending','confirmed','void')),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS whatsapp_project_payments_project_idx
  ON whatsapp_project_payments (project_id, payment_date DESC, id DESC);

