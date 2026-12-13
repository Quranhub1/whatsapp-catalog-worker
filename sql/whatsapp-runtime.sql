-- Joes Catalog WhatsApp runtime tables.
-- Run once against the same Neon database used by the Worker.

CREATE TABLE IF NOT EXISTS whatsapp_processed_messages (
    message_id TEXT PRIMARY KEY,
    processed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS whatsapp_conversations (
    whatsapp_number VARCHAR(20) PRIMARY KEY,
    customer_name VARCHAR(120),
    state VARCHAR(30) NOT NULL DEFAULT 'idle'
        CHECK (state IN ('idle', 'awaiting_search', 'awaiting_enquiry')),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS whatsapp_processed_messages_date_idx
    ON whatsapp_processed_messages(processed_at);

CREATE INDEX IF NOT EXISTS customer_enquiries_created_at_idx
    ON customer_enquiries(created_at);
