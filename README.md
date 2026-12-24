# JOES TECHNOLOGIES WhatsApp Catalog Worker

Cloudflare Worker for the JOES TECHNOLOGIES WhatsApp Business Platform, backed by Neon PostgreSQL.

## Production endpoints

- Worker: https://whatsapp-catalog-worker.kaigwaakram123.workers.dev
- WhatsApp webhook: https://whatsapp-catalog-worker.kaigwaakram123.workers.dev/webhook
- Authenticated outbound message API: https://whatsapp-catalog-worker.kaigwaakram123.workers.dev/messages
- Authenticated operations API: https://whatsapp-catalog-worker.kaigwaakram123.workers.dev/admin/

## Deployment secrets

Configure these as encrypted Cloudflare Worker secrets:

- `WHATSAPP_ACCESS_TOKEN`: Meta WhatsApp Cloud API token.
- `WHATSAPP_VERIFY_TOKEN`: webhook verification token matching Meta.
- `WHATSAPP_APP_SECRET`: Meta App Secret for webhook signature validation.
- `WHATSAPP_API_KEY`: private key for `POST /messages`.
- `ADMIN_API_KEY`: separate private key for all `/admin/*` endpoints.
- `DATABASE_URL`: Neon PostgreSQL connection string.
- `GEMINI_API_KEY`: Gemini API key for AI responses and selective memory extraction.
- Store credentials only as encrypted Cloudflare Worker secrets. Never include secret values in this README or source control.

Never commit secrets, paste them into chat, or reuse the WhatsApp API key as the admin key. Use Cloudflare encrypted secrets in production. The token previously exposed in an earlier setup should remain revoked.

## Ordinary Worker variables

- `WHATSAPP_PHONE_NUMBER_ID=1500488069816736`
- `WHATSAPP_BUSINESS_ACCOUNT_ID=1460085676258634`
- `GRAPH_API_VERSION=v27.0`
- `GEMINI_MODEL=gemini-3.5-flash-lite` (optional; Worker default applies when omitted)

## Database setup

Run the SQL files against the same Neon database referenced by `DATABASE_URL`, in this order if not already applied:

1. `sql/whatsapp-runtime.sql`
2. `sql/whatsapp-customer-memory.sql`
3. `sql/whatsapp-improvements.sql`
4. `sql/whatsapp-phase-2.sql` (already applied for follow-up reminders and agent ownership)
5. `sql/whatsapp-phases-3-5.sql` (quotations, analytics, projects, milestones and payments migration)
6. `sql/whatsapp-operations-enhancements.sql` (internal sales notes, enquiry/conversation staff assignment and follow-up history)

The improvements migration creates the approved knowledge base, structured sales-enquiry records, handover records, analytics events and conversation workflow columns. It seeds three initial approved knowledge entries. Review and extend these through the authenticated knowledge API.

## Bot capabilities

- Customer-isolated WhatsApp conversation history and long-term memory.
- Memory extraction is triggered by durable-fact language or every fifth inbound message, rather than on every message.
- AI answers receive matching published knowledge-base passages, catalogue records, portfolio records, approved prices and that customer's own history/memories.
- The bot must say when approved information does not establish an answer; it must not invent capabilities or quotes.
- Guided project enquiry captures service, organisation/project size, required features, budget and timeline.
- Customers can request a human; automation pauses for that number until an administrator resolves the handover.
- Admin dashboard includes searchable sales enquiries and conversations, staff assignment, internal sales notes, duplicate-number warnings, human handoffs and reschedulable follow-up reminders with history.
- Quotations and payment receipts can be formatted for printing or saved as PDF through the browser print dialog; expired quotations are automatically marked expired.
- Analytics include enquiry win rate, quotation acceptance rate, monthly confirmed collections and CSV exports. Projects show milestone-based progress and overdue milestones.
- Quotations are generated from saved enquiries with server-calculated totals, discount/tax validation, approval before sending, and WhatsApp delivery. Customers can reply `ACCEPT` or `REJECT` to the latest sent quotation.
- Sales analytics report enquiry status, quotation pipeline, service demand, confirmed collections and follow-up activity.
- Won enquiries or accepted quotations can become projects. Projects support milestone tracking, project status, payment records and outstanding-balance calculations.

## Admin API

Send the separate admin key in the `Authorization: Bearer` header or `x-admin-api-key` header.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/admin/overview` | Enquiry, handover and conversation counts |
| GET | `/admin/conversations` | Recent conversations |
| GET | `/admin/conversations?phone=256...` | Message history for one customer |
| GET | `/admin/conversations?search=term` | Search conversations by customer, number or message |
| GET | `/admin/follow-ups` | Scheduled follow-up reminders |
| GET | `/admin/follow-ups/history?enquiry_id=1` | Follow-up completion and reschedule history |
| GET | `/admin/handoffs` | Open/claimed handovers |
| GET | `/admin/enquiries` | Sales enquiries |
| GET | `/admin/knowledge` | Approved knowledge entries |
| GET | `/admin/analytics?days=30` | Sales and operational analytics (7–365 days) |
| GET | `/admin/quotes` | Quotations and approval states |
| GET | `/admin/projects` | Projects, milestones and payment summaries |
| POST | `/admin/quotes` | Create a draft quotation from an enquiry |
| POST | `/admin/quotes/update` | Edit a draft quotation |
| POST | `/admin/quotes/status` | Approve a draft or record a sent quote response |
| POST | `/admin/quotes/send` | Send an approved quotation through WhatsApp |
| POST | `/admin/projects` | Create a project from a won enquiry or accepted quotation |
| POST | `/admin/projects/update` | Update project status |
| POST | `/admin/projects/milestones` | Add a project milestone |
| POST | `/admin/projects/milestones/update` | Update milestone status |
| POST | `/admin/projects/payments` | Record a project payment
| POST | `/admin/reply` | Send a manual WhatsApp reply; JSON: `{"phone":"256...","message":"..."}` |
| POST | `/admin/handoff/resolve` | Resume automation; JSON: `{"phone":"256..."}` |
| POST | `/admin/enquiries/status` | Set status; JSON: `{"id":1,"status":"contacted"}` |
| POST | `/admin/enquiries/update` | Save internal notes and staff assignment |
| POST | `/admin/conversations/assign` | Assign a customer conversation to a staff member |
| POST | `/admin/follow-ups/reschedule` | Reschedule a reminder with `id` and ISO `scheduled_for` |
| POST | `/admin/follow-ups/complete` | Record a completed follow-up and schedule the next reminder |
| POST | `/admin/knowledge` | Create/update a knowledge entry |
| POST | `/admin/memory/delete` | Deactivate a customer's memory; JSON: `{"phone":"256...","key":"business_name"}` |

Valid enquiry statuses: `new`, `contacted`, `negotiating`, `won`, `lost`.

## Deploy

Run `npm run check` locally before deployment; GitHub Actions runs syntax checks for both `src/index.js` and `src/admin-dashboard.js` on pushes and pull requests to `main`.

After applying the new database migration, deploy from the project directory. Keep the existing `ADMIN_API_KEY` secret unchanged.

```powershell
npm run check
npm run deploy
```

The command prompts for the admin key; do not put the actual value in a command line or commit it.

The WhatsApp Cloud API free-form messaging window and Meta template rules still apply to manually sent messages.
