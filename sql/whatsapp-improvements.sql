-- JOES TECHNOLOGIES bot improvements: approved knowledge, guided enquiries, handover and analytics.
-- Run once against the same Neon database used by the Worker.

CREATE TABLE IF NOT EXISTS whatsapp_knowledge_base (
  id BIGSERIAL PRIMARY KEY,
  title VARCHAR(180) NOT NULL,
  content TEXT NOT NULL,
  keywords TEXT[] NOT NULL DEFAULT '{}',
  source_label VARCHAR(180) NOT NULL DEFAULT 'JOES TECHNOLOGIES approved information',
  is_published BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS whatsapp_knowledge_published_idx
  ON whatsapp_knowledge_base (is_published, updated_at DESC);

INSERT INTO whatsapp_knowledge_base (title, content, keywords, source_label)
SELECT 'JOES TECHNOLOGIES company profile',
  'JOES TECHNOLOGIES provides website development, search engine optimisation, WhatsApp chat automation, business workflow automation, AI chatbot integration and custom software development. Website: https://joestechnologies.linkpc.net/. Slogan: Services with precision and care.',
  ARRAY['company','about','services','website','contact','joes technologies'],
  'Approved company profile'
WHERE NOT EXISTS (SELECT 1 FROM whatsapp_knowledge_base WHERE title = 'JOES TECHNOLOGIES company profile');

INSERT INTO whatsapp_knowledge_base (title, content, keywords, source_label)
SELECT 'Project scoping and quotations',
  'Custom software projects, including school and pharmacy management systems, require a requirements review before a final quotation, feature commitment or delivery date can be confirmed. Ask about the organisation type and size, users, required modules, current process, integrations, hosting preference and target timeline. Do not invent capabilities or promise delivery dates.',
  ARRAY['quotation','quote','custom software','school management','pharmacy management','requirements','scope','timeline','features'],
  'Approved sales guidance'
WHERE NOT EXISTS (SELECT 1 FROM whatsapp_knowledge_base WHERE title = 'Project scoping and quotations');

INSERT INTO whatsapp_knowledge_base (title, content, keywords, source_label)
SELECT 'Third-party and recurring costs',
  'Unless a written quotation explicitly includes them, domain registration, hosting, paid plugins, payment-provider charges, Meta or WhatsApp fees, Gemini or other AI usage, advertising spend and third-party subscriptions are excluded. Website maintenance is available from UGX 100,000 per month depending on update frequency and support scope.',
  ARRAY['hosting','domain','fees','subscriptions','maintenance','recurring','monthly','whatsapp fees','ai usage'],
  'Approved pricing terms'
WHERE NOT EXISTS (SELECT 1 FROM whatsapp_knowledge_base WHERE title = 'Third-party and recurring costs');

ALTER TABLE whatsapp_conversations
  ADD COLUMN IF NOT EXISTS enquiry_step VARCHAR(30),
  ADD COLUMN IF NOT EXISTS enquiry_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS handoff_active BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS handoff_reason TEXT,
  ADD COLUMN IF NOT EXISTS last_intent VARCHAR(80);

CREATE TABLE IF NOT EXISTS whatsapp_sales_enquiries (
  id BIGSERIAL PRIMARY KEY,
  whatsapp_number VARCHAR(20) NOT NULL,
  customer_name VARCHAR(120),
  service_interest VARCHAR(180),
  organisation_size VARCHAR(180),
  required_features TEXT,
  budget_range VARCHAR(180),
  target_timeline VARCHAR(180),
  source_message TEXT,
  status VARCHAR(20) NOT NULL DEFAULT 'new'
    CHECK (status IN ('new','contacted','negotiating','won','lost')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS whatsapp_sales_enquiries_status_idx
  ON whatsapp_sales_enquiries (status, created_at DESC);
CREATE INDEX IF NOT EXISTS whatsapp_sales_enquiries_phone_idx
  ON whatsapp_sales_enquiries (whatsapp_number, created_at DESC);

CREATE TABLE IF NOT EXISTS whatsapp_handoffs (
  id BIGSERIAL PRIMARY KEY,
  whatsapp_number VARCHAR(20) NOT NULL,
  customer_name VARCHAR(120),
  reason TEXT NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'open'
    CHECK (status IN ('open','claimed','resolved')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  resolved_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS whatsapp_handoffs_status_idx
  ON whatsapp_handoffs (status, created_at DESC);

CREATE TABLE IF NOT EXISTS whatsapp_bot_events (
  id BIGSERIAL PRIMARY KEY,
  whatsapp_number VARCHAR(20),
  event_type VARCHAR(60) NOT NULL,
  event_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS whatsapp_bot_events_type_date_idx
  ON whatsapp_bot_events (event_type, created_at DESC);
