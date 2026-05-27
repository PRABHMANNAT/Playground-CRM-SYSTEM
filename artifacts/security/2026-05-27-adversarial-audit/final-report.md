# Adversarial Security Re-Audit Report - MVP

Date: 2026-05-27
Branch target: mvp-v0
Audit worktree used: orchestrav2-direct-branch-fix

## Vulnerability Summary

- Critical: 0
- High: 0 newly validated in MVP
- Medium: 4 fixed
- Low: 1 documented as deployment hardening

## Fixed Findings

1. Medium: OAuth callbacks did not re-check actor project access before token exchange/storage. Fixed by re-running communication manager authorization before provider callback execution.
2. Medium: Slack webhook jobs retained raw provider event payloads. Fixed by storing bounded normalized fields plus hashes instead of arbitrary raw provider objects.
3. Medium: WhatsApp webhook jobs retained raw provider change payloads. Fixed by storing bounded normalized message/status/contact fields and hashes.
4. Medium: Microsoft webhook `clientState` accepted unsigned connector ids outside production. Fixed by requiring signed `clientState` for Teams and Outlook webhook notification processing.

## Attack Chains

- Valid OAuth state + user removed before callback could still vault provider credentials and queue sync. Closed.
- Signed provider webhook + raw job payload retention duplicated sensitive communication data into job infrastructure storage. Reduced to bounded safe payloads.
- Exposed non-production Microsoft webhook routes could accept unsigned connector ids and trigger sync workload. Closed by requiring signed `clientState`.

## Supabase / DB Posture

Read-only Supabase checks confirmed the live enum includes MVP-visible providers and full provider values: `manual_import`, `slack`, `gmail`, `outlook`, `microsoft_teams`, `whatsapp_business`, `fireflies_ai`, `clickup`, and `granola`. Sensitive communication/truth tables checked have RLS enabled with backend-only policies. No destructive SQL was run.

## Verification

- `npm ci`: passed
- `npm run prisma:generate`: passed
- `npx prisma validate`: passed with dummy local-safe DATABASE_URL
- `npm run typecheck`: passed
- `npm run build`: passed
- `npm test`: 84 files, 798 tests passed
- `npm run eval:all`: passed
- `npm run security:scan:local`: passed
- `npm run smoke:backend:dry-run`: diagnostic passed, not launch proof
- `npm run smoke:backend:mock`: mock passed
- `npm run smoke:mvp:dry-run`: diagnostic passed, not launch proof
- `npm run smoke:mvp:mock`: mock passed
- `npm run smoke:connectors:fireflies:dry-run`: diagnostic passed
- `npm run smoke:connectors:fireflies:mock`: mock passed
- `npm run communications:release-gate:dry-run`: diagnostic passed
- `npm run communications:release-gate:mvp:dry-run`: diagnostic passed
- `npm run ops:db:static-audit`: diagnostic passed
- `npm run smoke:http:preflight`: environment-blocked; live HTTP proof not available

## Residual Risk

No scan can prove absence of all vulnerabilities. Remaining launch proof requires deployed API, worker, real DB env, AI config, and real provider credentials for HTTP/live smoke. Proxy trust and provider-specific rate-limit tuning remain deployment hardening items.
