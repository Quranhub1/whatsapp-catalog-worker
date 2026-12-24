-- JOES TECHNOLOGIES operations enhancements.
-- Run once in the same Neon database used by the WhatsApp Catalog Worker.

ALTER TABLE whatsapp_sales_enquiries
  ADD COLUMN IF NOT EXISTS internal_notes TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS assigned_to VARCHAR(100) NOT NULL DEFAULT 'Unassigned';

ALTER TABLE whatsapp_conversations
  ADD COLUMN IF NOT EXISTS assigned_to VARCHAR(100) NOT NULL DEFAULT 'Unassigned';

CREATE TABLE IF NOT EXISTS whatsapp_follow_up_history (
  id BIGSERIAL PRIMARY KEY,
  enquiry_id BIGINT NOT NULL REFERENCES whatsapp_sales_enquiries(id) ON DELETE CASCADE,
  whatsapp_number VARCHAR(20) NOT NULL,
  action VARCHAR(20) NOT NULL CHECK (action IN ('completed','rescheduled')),
  note TEXT,
  scheduled_for TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS whatsapp_follow_up_history_enquiry_idx
  ON whatsapp_follow_up_history (enquiry_id, created_at DESC);

CREATE INDEX IF NOT EXISTS whatsapp_enquiries_assigned_idx
  ON whatsapp_sales_enquiries (assigned_to, status, created_at DESC);

CREATE INDEX IF NOT EXISTS whatsapp_conversations_assigned_idx
  ON whatsapp_conversations (assigned_to, updated_at DESC);
