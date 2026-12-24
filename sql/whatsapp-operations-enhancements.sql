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

ALTER TABLE whatsapp_sales_enquiries
  ADD COLUMN IF NOT EXISTS status_changed_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

UPDATE whatsapp_sales_enquiries
SET status_changed_at = created_at
WHERE status_changed_at > created_at;

ALTER TABLE whatsapp_messages
  ADD COLUMN IF NOT EXISTS message_status VARCHAR(20) NOT NULL DEFAULT 'received'
  CHECK (message_status IN ('received','sent','delivered','read','failed'));

CREATE TABLE IF NOT EXISTS whatsapp_quote_status_history (
  id BIGSERIAL PRIMARY KEY,
  quote_id BIGINT NOT NULL REFERENCES whatsapp_quotes(id) ON DELETE CASCADE,
  from_status VARCHAR(20),
  to_status VARCHAR(20) NOT NULL,
  changed_by VARCHAR(80) NOT NULL DEFAULT 'system',
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS whatsapp_quote_status_history_idx
  ON whatsapp_quote_status_history (quote_id, created_at DESC);

INSERT INTO whatsapp_quote_status_history(quote_id,from_status,to_status,changed_by,note)
SELECT q.id,NULL,q.status,'migration','Initial status imported during operations enhancement'
FROM whatsapp_quotes q
WHERE NOT EXISTS (
  SELECT 1 FROM whatsapp_quote_status_history h WHERE h.quote_id=q.id
);

UPDATE whatsapp_messages
SET message_status = CASE WHEN direction='outgoing' THEN 'sent' ELSE 'received' END;
