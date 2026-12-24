-- Persistent, recipient-isolated long-term customer memory.
-- Run once against the same Neon database used by the WhatsApp Worker.

CREATE TABLE IF NOT EXISTS whatsapp_customer_memories (
    id BIGSERIAL PRIMARY KEY,
    whatsapp_number VARCHAR(20) NOT NULL,
    memory_key VARCHAR(80) NOT NULL,
    memory_category VARCHAR(30) NOT NULL
        CHECK (memory_category IN ('identity', 'business', 'project', 'preference', 'budget', 'decision', 'follow_up')),
    memory_value TEXT NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (whatsapp_number, memory_key)
);

CREATE INDEX IF NOT EXISTS whatsapp_customer_memories_lookup_idx
    ON whatsapp_customer_memories (whatsapp_number, is_active, updated_at DESC);
