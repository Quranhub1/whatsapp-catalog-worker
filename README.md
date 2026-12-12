# JOES Technologies WhatsApp Catalog Worker

Cloudflare Worker for integrating the WhatsApp Business Platform with the JOES Technologies catalogue and customer messaging workflows.

## Deployment

- Worker: `whatsapp-catalog-worker`
- Endpoint: https://whatsapp-catalog-worker.kaigwaakram123.workers.dev
- Webhook endpoint: https://whatsapp-catalog-worker.kaigwaakram123.workers.dev/webhook

## Meta test environment

The following non-secret identifiers were supplied during Meta's test setup:

| Setting | Value |
|---|---|
| Test phone number | +1 (555) 648-4121 |
| Phone Number ID | 1538489926012523 |
| WhatsApp Business Account ID | 1183405167505690 |

The access-token field has not yet been supplied. **No access token is stored in this repository.**

## Required Worker secrets

Configure these under Cloudflare Workers & Pages → whatsapp-catalog-worker → Settings → Variables and Secrets:

- `WHATSAPP_VERIFY_TOKEN`: a private webhook verification string chosen by the project owner.
- `WHATSAPP_APP_SECRET`: the Meta App Secret, used to validate webhook signatures.
- `WHATSAPP_ACCESS_TOKEN`: a Meta access token used for authorized WhatsApp Cloud API requests.

Keep all three values as encrypted secrets. Never commit tokens, app secrets, or local `.dev.vars` files to Git.

## Worker variables

The following identifiers may be configured as ordinary Worker variables (not secrets):

- `WHATSAPP_PHONE_NUMBER_ID=1538489926012523`
- `WHATSAPP_BUSINESS_ACCOUNT_ID=1183405167505690`
- `WHATSAPP_TEST_PHONE_NUMBER=+15556484121`

## Webhook

Configure the callback URL as:

`https://whatsapp-catalog-worker.kaigwaakram123.workers.dev/webhook`

Subscribe the WhatsApp Business Account webhook to the required message events. The verification token in Meta must exactly match the Cloudflare secret `WHATSAPP_VERIFY_TOKEN`.

## Current implementation status

- Cloudflare Worker deployment configuration is present.
- GET webhook verification is implemented.
- POST webhook signature validation is implemented.
- Message processing, catalogue retrieval, and outbound messaging are the next implementation stages.
