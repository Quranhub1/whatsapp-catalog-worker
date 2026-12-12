# JOES Technologies WhatsApp Catalog Worker

Cloudflare Worker for integrating the WhatsApp Business Platform with JOES Technologies catalogue and customer messaging workflows.

## Deployment

- Worker: `whatsapp-catalog-worker`
- Base URL: https://whatsapp-catalog-worker.kaigwaakram123.workers.dev
- Webhook: https://whatsapp-catalog-worker.kaigwaakram123.workers.dev/webhook
- Send text: https://whatsapp-catalog-worker.kaigwaakram123.workers.dev/messages

## Meta test environment

These non-secret identifiers were supplied during Meta test setup:

| Setting | Value |
|---|---|
| Test phone number | +1 (555) 648-4121 |
| Phone Number ID | 1538489926012523 |
| WhatsApp Business Account ID | 1183405167505690 |

No access token, App Secret, or private API key is stored in this repository.

## Required encrypted Worker secrets

Configure these under Cloudflare Workers & Pages → whatsapp-catalog-worker → Settings → Variables and Secrets:

- `WHATSAPP_ACCESS_TOKEN`: Meta access token for WhatsApp Cloud API requests.
- `WHATSAPP_API_KEY`: a long, random private key required by the `POST /messages` endpoint.
- `WHATSAPP_VERIFY_TOKEN`: private webhook verification string; must match the value entered in Meta webhook configuration.
- `WHATSAPP_APP_SECRET`: Meta App Secret used to validate webhook signatures.

Store all four as encrypted secrets. Never commit credentials or local `.dev.vars` files to GitHub. The access token previously pasted into chat should be revoked; use only its replacement.

## Ordinary Worker variables

These identifiers are not secrets:

- `WHATSAPP_PHONE_NUMBER_ID=1538489926012523`
- `WHATSAPP_BUSINESS_ACCOUNT_ID=1183405167505690`
- `WHATSAPP_TEST_PHONE_NUMBER=+15556484121`
- `GRAPH_API_VERSION=v27.0` (optional; defaults to `v27.0`)

## Send a text message

Make an authenticated JSON request:

```http
POST /messages
Content-Type: application/json
x-api-key: YOUR_PRIVATE_WHATSAPP_API_KEY
```

```json
{
  "to": "2567XXXXXXXX",
  "message": "Hello from JOES Technologies."
}
```

Use the recipient's international number with country code. The endpoint accepts 8–15 digits after removing common formatting characters. Keep the API key private; do not put it in browser code or a public website.

WhatsApp free-form text is generally allowed during the 24-hour customer-service window after the recipient messages the business. Outside that window, use an approved message template.

A successful response includes the Meta message ID. That confirms API acceptance, not final delivery; delivery status should be confirmed through webhook events.

## Webhook configuration

Set the callback URL to:

`https://whatsapp-catalog-worker.kaigwaakram123.workers.dev/webhook`

Use the same private verification token in Meta and the Cloudflare secret `WHATSAPP_VERIFY_TOKEN`. Subscribe the WhatsApp Business Account to message events.

## Implementation status

- Cloudflare Worker configuration is present.
- GET webhook verification is implemented.
- POST webhook signature validation is implemented.
- Authenticated outbound text-message endpoint is implemented.
- Inbound message parsing, delivery-status processing, and catalogue automation remain to be implemented.
