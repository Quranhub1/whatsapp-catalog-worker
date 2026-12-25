-- WhatsApp Reliability Engine v2
-- Apply once to the same Neon database used by the Worker.
-- Safe to re-run.

CREATE TABLE IF NOT EXISTS whatsapp_inbound_batches (
  whatsapp_number VARCHAR(20) PRIMARY KEY,
  phone_number_id TEXT NOT NULL,
  customer_name VARCHAR(120),
  pending_messages JSONB NOT NULL DEFAULT '[]'::jsonb,
  generation BIGINT NOT NULL DEFAULT 0,
  processed_generation BIGINT NOT NULL DEFAULT 0,
  processing_started_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS whatsapp_inbound_batches_ready_idx
  ON whatsapp_inbound_batches (updated_at)
  WHERE generation > processed_generation;

CREATE TABLE IF NOT EXISTS whatsapp_outbox (
  id BIGSERIAL PRIMARY KEY,
  dedupe_key TEXT NOT NULL UNIQUE,
  whatsapp_number VARCHAR(20) NOT NULL,
  phone_number_id TEXT NOT NULL,
  message_text TEXT NOT NULL,
  status VARCHAR(16) NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'sending', 'sent', 'failed', 'uncertain')),
  attempts INTEGER NOT NULL DEFAULT 0,
  provider_message_id TEXT,
  last_error TEXT,
  started_at TIMESTAMPTZ,
  sent_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS whatsapp_outbox_status_idx
  ON whatsapp_outbox (status, created_at DESC);

CREATE INDEX IF NOT EXISTS whatsapp_outbox_recipient_idx
  ON whatsapp_outbox (whatsapp_number, created_at DESC);

-- Keep inbound idempotency durable and searchable.
CREATE INDEX IF NOT EXISTS whatsapp_processed_messages_date_idx
  ON whatsapp_processed_messages (processed_at DESC);

-- Per-customer lease prevents overlapping AI turns for the same WhatsApp chat.
CREATE TABLE IF NOT EXISTS whatsapp_conversation_locks (
  whatsapp_number VARCHAR(20) PRIMARY KEY,
  lock_token TEXT NOT NULL,
  locked_until TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
