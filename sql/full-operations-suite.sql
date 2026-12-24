-- JOES TECHNOLOGIES full operations suite (additive, non-destructive).
-- Run in the existing Neon database before deploying the matching Worker release.

ALTER TABLE whatsapp_sales_enquiries
  ADD COLUMN IF NOT EXISTS stage VARCHAR(30) NOT NULL DEFAULT 'new',
  ADD COLUMN IF NOT EXISTS lost_reason TEXT,
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

UPDATE whatsapp_sales_enquiries SET stage = CASE
  WHEN status='won' THEN 'won' WHEN status='lost' THEN 'lost'
  WHEN status='negotiating' THEN 'negotiation'
  WHEN status='contacted' THEN 'qualified' ELSE 'new' END
WHERE stage='new' AND status <> 'new';

CREATE INDEX IF NOT EXISTS whatsapp_sales_enquiries_stage_idx
  ON whatsapp_sales_enquiries(stage, created_at DESC);

CREATE TABLE IF NOT EXISTS whatsapp_customers (
  whatsapp_number VARCHAR(25) PRIMARY KEY,
  customer_name VARCHAR(120) NOT NULL,
  email VARCHAR(180),
  organisation VARCHAR(160),
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
INSERT INTO whatsapp_customers(whatsapp_number,customer_name)
SELECT whatsapp_number,COALESCE(NULLIF(customer_name,''),'Customer')
FROM whatsapp_conversations
WHERE whatsapp_number IS NOT NULL
ON CONFLICT(whatsapp_number) DO NOTHING;

CREATE TABLE IF NOT EXISTS whatsapp_invoices (
  id BIGSERIAL PRIMARY KEY,
  whatsapp_number VARCHAR(25) NOT NULL,
  title VARCHAR(180) NOT NULL,
  currency VARCHAR(5) NOT NULL DEFAULT 'UGX',
  items JSONB NOT NULL DEFAULT '[]'::jsonb,
  total_amount NUMERIC(16,2) NOT NULL CHECK(total_amount >= 0),
  paid_amount NUMERIC(16,2) NOT NULL DEFAULT 0 CHECK(paid_amount >= 0 AND paid_amount <= total_amount),
  status VARCHAR(20) NOT NULL DEFAULT 'issued' CHECK(status IN ('draft','issued','part_paid','paid','void')),
  due_date DATE,
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS whatsapp_invoices_customer_idx ON whatsapp_invoices(whatsapp_number,created_at DESC);
CREATE TABLE IF NOT EXISTS whatsapp_invoice_payments (
  id BIGSERIAL PRIMARY KEY,
  invoice_id BIGINT NOT NULL REFERENCES whatsapp_invoices(id) ON DELETE RESTRICT,
  amount NUMERIC(16,2) NOT NULL CHECK(amount > 0),
  method VARCHAR(40) NOT NULL DEFAULT '',
  reference VARCHAR(120) NOT NULL DEFAULT '',
  status VARCHAR(20) NOT NULL DEFAULT 'confirmed' CHECK(status IN ('pending','confirmed','reversed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS whatsapp_invoice_payments_invoice_idx ON whatsapp_invoice_payments(invoice_id,created_at DESC);

CREATE TABLE IF NOT EXISTS whatsapp_inventory_items (
  id BIGSERIAL PRIMARY KEY,
  item_name VARCHAR(160) NOT NULL,
  sku VARCHAR(80) UNIQUE,
  unit VARCHAR(30) NOT NULL DEFAULT 'units',
  quantity NUMERIC(14,3) NOT NULL DEFAULT 0 CHECK(quantity >= 0),
  reorder_level NUMERIC(14,3) NOT NULL DEFAULT 0 CHECK(reorder_level >= 0),
  unit_cost NUMERIC(16,2) NOT NULL DEFAULT 0 CHECK(unit_cost >= 0),
  unit_price NUMERIC(16,2) NOT NULL DEFAULT 0 CHECK(unit_price >= 0),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS whatsapp_inventory_movements (
  id BIGSERIAL PRIMARY KEY,
  item_id BIGINT NOT NULL REFERENCES whatsapp_inventory_items(id) ON DELETE RESTRICT,
  movement_type VARCHAR(30) NOT NULL,
  quantity_delta NUMERIC(14,3) NOT NULL,
  note VARCHAR(300) NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS whatsapp_inventory_movements_item_idx ON whatsapp_inventory_movements(item_id,created_at DESC);

CREATE TABLE IF NOT EXISTS whatsapp_admin_notifications (
  id BIGSERIAL PRIMARY KEY,
  notification_type VARCHAR(40) NOT NULL,
  title VARCHAR(180) NOT NULL,
  message TEXT NOT NULL DEFAULT '',
  entity_type VARCHAR(40),
  entity_id VARCHAR(80),
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  read_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS whatsapp_admin_notifications_unread_idx ON whatsapp_admin_notifications(is_read,created_at DESC);

CREATE TABLE IF NOT EXISTS whatsapp_automation_settings (
  setting_key VARCHAR(80) PRIMARY KEY,
  setting_value VARCHAR(200) NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
INSERT INTO whatsapp_automation_settings(setting_key,setting_value) VALUES
  ('schedule_enabled','true'),('sending_enabled','false'),('timezone','Africa/Kampala')
ON CONFLICT(setting_key) DO NOTHING;

CREATE TABLE IF NOT EXISTS whatsapp_operations_audit (
  id BIGSERIAL PRIMARY KEY,
  action VARCHAR(100) NOT NULL,
  entity VARCHAR(60) NOT NULL,
  entity_id VARCHAR(100),
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS whatsapp_operations_audit_created_idx ON whatsapp_operations_audit(created_at DESC);


-- Idempotency ledger for scheduled dashboard reminders. This scheduler never sends WhatsApp messages.
CREATE TABLE IF NOT EXISTS whatsapp_followup_alerts (
  id BIGSERIAL PRIMARY KEY,
  enquiry_id BIGINT NOT NULL REFERENCES whatsapp_sales_enquiries(id) ON DELETE CASCADE,
  scheduled_for TIMESTAMPTZ NOT NULL,
  follow_up_count INTEGER NOT NULL DEFAULT 0,
  reminder_stage VARCHAR(30) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(enquiry_id, scheduled_for, follow_up_count)
);
CREATE INDEX IF NOT EXISTS whatsapp_followup_alerts_created_idx
  ON whatsapp_followup_alerts(created_at DESC);


-- Staff accounts use PBKDF2 password hashes and hashed, expiring session tokens.
-- No default user or password is created by this migration.
CREATE TABLE IF NOT EXISTS whatsapp_admin_users (
  id BIGSERIAL PRIMARY KEY,
  email VARCHAR(180) NOT NULL UNIQUE,
  full_name VARCHAR(120) NOT NULL,
  password_hash CHAR(64) NOT NULL,
  password_salt CHAR(32) NOT NULL,
  role VARCHAR(20) NOT NULL CHECK(role IN ('admin','sales','finance','inventory','viewer')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  failed_attempts INTEGER NOT NULL DEFAULT 0,
  locked_until TIMESTAMPTZ,
  last_login_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS whatsapp_admin_sessions (
  token_hash CHAR(64) PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES whatsapp_admin_users(id) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS whatsapp_admin_sessions_expiry_idx ON whatsapp_admin_sessions(expires_at);
