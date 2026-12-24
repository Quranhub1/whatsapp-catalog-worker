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


-- Persistent, recipient-isolated WhatsApp message history.
CREATE TABLE IF NOT EXISTS whatsapp_messages (
    id BIGSERIAL PRIMARY KEY,
    whatsapp_number VARCHAR(20) NOT NULL,
    direction VARCHAR(10) NOT NULL
        CHECK (direction IN ('incoming', 'outgoing')),
    message_id TEXT,
    message_type VARCHAR(30) NOT NULL DEFAULT 'text',
    message_text TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS whatsapp_messages_recipient_history_idx
    ON whatsapp_messages (whatsapp_number, created_at DESC, id DESC);

CREATE INDEX IF NOT EXISTS whatsapp_processed_messages_date_idx
    ON whatsapp_processed_messages(processed_at);

CREATE INDEX IF NOT EXISTS customer_enquiries_created_at_idx
    ON customer_enquiries(created_at);
