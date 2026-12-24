# Operations suite rollout and safety notes

## Release contents

This release adds CRM customer profiles, sales-pipeline stages, invoices and payment records, inventory with movement history, dashboard notifications, staff accounts, audit events, customer self-service lookups and scheduled dashboard follow-up alerts.

The release is additive. It does not remove or rewrite existing conversation, enquiry, quote, project or payment records. It keeps the existing `ADMIN_API_KEY` as the owner/bootstrap credential.

## Deployment order

1. Back up the Neon database before changing its schema.
2. Apply `sql/full-operations-suite.sql` to a non-production Neon branch/database first.
3. Deploy the Worker to a staging Worker using the same database branch and existing secrets.
4. Verify admin-key login, staff login, staff role write permissions, CRM sync, invoice creation, partial/full payments, inventory movement records, pipeline updates, audit history, customer self-service and scheduled reminders.
5. Confirm the Cron trigger creates dashboard notifications only. WhatsApp follow-up sending is deliberately disabled.
6. Only after those checks pass, apply the migration to production and deploy the Worker.

Do not deploy the Worker before applying the matching migration. The webhook CRM sync and self-service endpoints query the new tables.

## Staff access

Use the existing owner Admin API key to open the dashboard and create staff accounts. Passwords must be at least 12 characters. Passwords are PBKDF2-hashed; session tokens are stored as SHA-256 hashes and sent only in Secure, HttpOnly, SameSite cookies. Sessions expire after 12 hours. Disabling a staff account revokes its active sessions.

Roles are administrator, sales, finance, inventory and read-only. Current role enforcement limits write actions; staff read access to the existing dashboard remains broad. Keep accounts restricted to trusted staff until read-level permissions are further segmented.

## Follow-up reminders

Cloudflare Cron runs every 15 minutes. It creates idempotent dashboard notifications for due enquiries, excluding enquiries whose WhatsApp conversation is in an active handoff. It never sends a WhatsApp message. The schedule can be paused from the dashboard. Do not enable message sending until approved Meta templates, customer opt-in, WhatsApp policy-window eligibility, quiet hours, opt-out handling and delivery/retry safeguards are implemented and tested.

## Manual Neon backup and restore

The scripts in `scripts/` use the PostgreSQL client tools and the `DATABASE_URL` environment variable. Never commit a connection string or database dump to Git.

Create a backup before each production migration:

```powershell
$env:DATABASE_URL = "<your Neon connection string>"; .\scripts\backup-neon.ps1
```

Restore only into a deliberate target database after confirming the target connection string:

```powershell
$env:DATABASE_URL = "<your restore target connection string>"; .\scripts\restore-neon.ps1 -BackupFile ".\backups\<backup-file>.dump"
```

The scripts provide manual backups; they do not create an automatic off-site backup schedule. Verify backups by performing periodic restores into a separate test database. Keep backup files encrypted and access-controlled.

## Runtime validation checklist

- [ ] Migration applies cleanly to an empty test database and to a copy of the current schema.
- [ ] Existing dashboard APIs continue to work with the owner Admin API key.
- [ ] Staff login, expiry, lockout, logout and account disable work.
- [ ] Sales, finance, inventory and read-only write restrictions are enforced.
- [ ] Invoice payments cannot exceed the outstanding balance.
- [ ] Inventory quantity changes always have a corresponding movement record.
- [ ] Follow-up alerts are created once per enquiry, scheduled time and reminder stage.
- [ ] Active handoffs suppress scheduled follow-up alerts.
- [ ] Customer self-service returns only records linked to the sender's WhatsApp number.
- [ ] Audit records are visible and do not contain passwords or access tokens.
- [ ] Cron creates dashboard alerts only; no WhatsApp messages are sent.
- [ ] Backup restore has been tested before production migration.
