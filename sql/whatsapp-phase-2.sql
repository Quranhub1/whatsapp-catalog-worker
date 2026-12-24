-- Phase 2: persistent sales follow-up reminders and agent ownership.
-- Run once in the Neon SQL Editor before deploying the updated Worker.

ALTER TABLE whatsapp_sales_enquiries
  ADD COLUMN IF NOT EXISTS follow_up_count INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS last_follow_up_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS next_follow_up_at TIMESTAMPTZ;

UPDATE whatsapp_sales_enquiries
SET next_follow_up_at = created_at + INTERVAL '24 hours'
WHERE next_follow_up_at IS NULL
  AND follow_up_count = 0
  AND status IN ('new','contacted','negotiating');

CREATE INDEX IF NOT EXISTS whatsapp_sales_follow_up_due_idx
  ON whatsapp_sales_enquiries (next_follow_up_at)
  WHERE next_follow_up_at IS NOT NULL;

ALTER TABLE whatsapp_handoffs
  ADD COLUMN IF NOT EXISTS claimed_by VARCHAR(80);

CREATE INDEX IF NOT EXISTS whatsapp_handoffs_agent_queue_idx
  ON whatsapp_handoffs (status, created_at ASC);
