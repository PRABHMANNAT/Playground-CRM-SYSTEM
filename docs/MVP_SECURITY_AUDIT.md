# MVP Security Audit

## Purpose

This document records the security hardening pass for the `mvp-v0` backend branch. It is a backend/API security handoff, not frontend launch proof and not database provisioning proof.

Security status must be stated precisely:

- Goal: no known high or critical security findings after the implemented scans and tests.
- Non-goal: a guarantee of zero vulnerabilities.
- Dry-run and mock smoke are diagnostics only.
- Real launch proof still requires `npm run smoke:backend:http` and `npm run smoke:mvp:http` against deployed API, worker, migrated Postgres with pgvector, Redis/BullMQ, object storage, AI provider credentials, and smoke users.

## Scope

Reviewed and hardened areas:

- Authentication, JWT token boundaries, and route authentication boundaries.
- Upload validation, parser fail-closed behavior, and multipart buffering limits.
- Socrates/RAG actions, client-safe output, audit payload redaction, and Mermaid validation.
- Communication imports, provider URL handling, webhooks, and provider HTTP allowlisting.
- MVP smoke/eval launch semantics, with HTTP proof still environment-dependent.

Out of scope:

- Frontend implementation.
- Real DB provisioning.
- Real HTTP smoke against staging unless staging secrets and infrastructure are present.
- Guaranteeing all future dependency vulnerabilities remain absent.

## Threat Model Summary

| Area | Main Threats | Controls Added Or Verified |
|---|---|---|
| Auth tokens | Refresh token accepted as access token; access token accepted at refresh endpoint; equal production secrets collapse token boundary | JWT `typ` is now explicit; `requireAuth` accepts only `typ: "access"`; refresh accepts only `typ: "refresh"`; production env rejects equal access/refresh secrets |
| Route boundaries | Internal routes accidentally mounted without internal auth | Static route-boundary regression test scans route modules for `internalAuthGuard`; public auth, client-token, OAuth callback, health, metrics, and webhook routes remain documented exceptions |
| Uploads and parsers | Unsupported or mismatched files written to storage; audio uploaded into MVP document path; parser treats unknown binary as text | Document uploads now enforce MIME plus extension allowlist, bounded text sniffing for octet-stream text files, audio rejection, and fail-closed parser behavior |
| Storage access | Cross-project, deleted, or metadata-only context attachments reaching storage | Existing storage/context tests verify wrong-project/deleted/metadata-only paths do not read storage |
| Socrates actions | LLM-suggested actions carrying secrets or executable unsafe payloads | Action payload parser rejects secret-like keys and high-confidence secret-like values before persistence or execution |
| Audit logs | Raw secrets stored in audit payload JSON and only redacted on read | Audit write path now stores redacted payloads |
| Model output | Oversized suggested prompts or limitations persisted/streamed | Answer schema bounds `suggested_prompts` count/string length and `limitations` count/string length |
| Mermaid | Mermaid `click` directives enabling callbacks or external navigation | Mermaid validator rejects `click` directives in addition to script, HTML, unsafe protocols, init/config directives, and type mismatch checks |
| Client-safe output | Client share payloads expose provider URLs, thread/message IDs, recording URLs, credential refs, or secret-looking strings | Client brain/change projections redact unsafe accepted-change summaries |
| Provider HTTP | Microsoft Graph helper used with attacker-controlled absolute host | Microsoft Graph calls reject absolute URLs outside `https://graph.microsoft.com` |
| Webhooks | Unsigned Microsoft webhook `clientState`; WhatsApp inbound webhook without app secret | Outlook/Teams production webhooks require HMAC-signed `clientState`; WhatsApp inbound POST rejects when app secret is missing |
| Manual import | Active HTML or unsafe provider URLs stored and returned | Manual import schemas strip active HTML and reject `javascript:`, `data:`, localhost, private-network, and non-http(s) provider URLs |
| Fireflies | Production could be pointed at arbitrary Fireflies API URL | Production env rejects non-official `FIREFLIES_API_BASE_URL` |

## Fixed Findings

### 1. JWT Token Type Confusion

Finding: access and refresh JWTs previously had the same payload shape. If secrets were accidentally equal, a refresh JWT could be accepted on internal API routes and an access JWT could be attempted at refresh.

Fix:

- Access JWTs include `typ: "access"`.
- Refresh JWTs include `typ: "refresh"`.
- `requireAuth` rejects JWTs where `typ !== "access"`.
- `AuthService.refresh` rejects JWTs where `typ !== "refresh"`.
- Production env validation rejects identical `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET`.

Regression coverage:

- `tests/auth-service.test.ts`
- `tests/routes.test.ts`
- `tests/env-config.test.ts`

### 2. Upload And Parser Fail-Closed Behavior

Finding: document upload accepted broader file types than MVP context upload, and parser entrypoints could treat unknown MIME as text.

Fix:

- Document upload allows only PDF, DOCX, TXT, Markdown by MIME plus extension.
- Octet-stream is allowed only for text-like `.txt`, `.md`, `.markdown` after bounded UTF-8 sniffing.
- Audio files are rejected in the MVP document upload path.
- MIME/extension mismatches are rejected before project lookup or storage writes.
- Parser entrypoint rejects unknown MIME with `unsupported_document_file_type`.
- Document and context multipart routes pass explicit file-size limits before buffering.

Regression coverage:

- `tests/document-service.test.ts`
- `tests/p2-negative-inputs.test.ts`
- `tests/project-context-service.test.ts`
- `tests/local-storage-security.test.ts`

### 3. Socrates Action, Output, And Mermaid Hardening

Finding: Socrates actions rejected secret-like keys but not high-confidence secret-like string values; model-controlled prompt/limitation arrays were not fully bounded; Mermaid `click` directives were not explicitly blocked.

Fix:

- Socrates action payload parser rejects secret-looking values such as API keys, Slack token patterns, long bearer tokens, and committed env assignment strings.
- Socrates answer schema bounds suggested prompts and limitations.
- Mermaid validation rejects `click` directives.

Regression coverage:

- `tests/socrates-actions-service.test.ts`
- `tests/socrates-schemas.test.ts`
- `tests/diagram-validation.test.ts`
- `tests/socrates-validation-services.test.ts`
- `tests/socrates-service.test.ts`

### 4. Client-Safe Projection And Audit Redaction

Finding: accepted-change summaries and audit payloads could retain internal references or secret-looking values.

Fix:

- Audit events redact secret-like strings before storing `payloadJson`.
- Client-facing accepted-change summaries are redacted when they contain provider URLs, recording URLs, thread/message/transcript identifiers, connector/credential/token language, or secret-looking strings.
- Client Socrates capability remains disabled in client bootstrap until public client Socrates routes exist.

Regression coverage:

- `tests/audit-service.test.ts`
- `tests/client-view.test.ts`

### 5. Communication Provider And Webhook Boundaries

Finding: advanced connector code remains in the repo behind feature gates and needed stronger latent security controls.

Fix:

- Microsoft Graph helper only allows `graph.microsoft.com` for absolute URLs.
- Outlook and Teams production webhook `clientState` values must be HMAC-signed.
- WhatsApp inbound POST rejects when webhook inbound mode is enabled without `WHATSAPP_APP_SECRET`.
- WhatsApp provider readiness now reports `WHATSAPP_APP_SECRET` as required for inbound mode.
- Manual import schemas sanitize active HTML and reject unsafe provider URLs.
- Production Fireflies API URL is pinned to `https://api.fireflies.ai/graphql`.

Regression coverage:

- `tests/communication-providers.test.ts`
- `tests/communications-schemas.test.ts`
- `tests/communications-service.test.ts`
- `tests/launch_gate_communication_truth.e2e.test.ts`

## Attack Path Analysis

Validated high-risk paths after fixes:

1. Refresh token to internal API route:
   - Requires a refresh JWT to pass `requireAuth`.
   - Blocked by `typ: "access"` check.

2. Access token to refresh endpoint:
   - Requires access JWT to pass refresh service verification.
   - Blocked by `typ: "refresh"` check and refresh-token DB hash lookup.

3. Malicious upload to storage:
   - Requires unsupported or mismatched file to pass upload validation.
   - Blocked before project lookup and storage write.

4. Binary parser fallback:
   - Requires unknown MIME to be parsed as text.
   - Blocked by parser MIME allowlist.

5. LLM-generated action with embedded API key:
   - Requires unsafe value to pass action payload parsing.
   - Blocked by recursive secret-like value detection.

6. Client portal leakage through accepted-change summary:
   - Requires unsafe text to survive client projection.
   - Blocked by client-safe summary redaction.

7. Microsoft Graph SSRF-style helper call:
   - Requires absolute non-Graph URL accepted by Graph helper.
   - Blocked by Graph host allowlist.

8. Unsigned Microsoft webhook spoof in production:
   - Requires raw connector ID in `clientState`.
   - Blocked by production HMAC requirement.

9. WhatsApp inbound webhook without app-secret validation:
   - Requires POST ingestion while `WHATSAPP_APP_SECRET` is unset.
   - Blocked before signature validation and ingest.

10. Manual import active HTML or unsafe provider URL:
    - Requires unsafe HTML/URL to pass schema validation.
    - Blocked by sanitization and public HTTP(S) URL validation.

## Deferred Or Environment-Dependent Risks

- Real production launch proof is still blocked until real HTTP smoke passes against deployed infrastructure.
- DB provisioning, pgvector extension validation, backups/restores, and production connection pooling are DB-owner responsibilities.
- Frontend implementation and browser-side hardening are frontend-owner responsibilities.
- Existing advanced connector modules remain feature-gated in MVP; they should receive another provider-specific review before enabling in production.
- Dependency risk must be rechecked continuously with `npm audit --audit-level=moderate` and local security scan.

## Validation Commands

Commands that must pass before claiming no known high/critical findings for this branch:

```powershell
npm run prisma:generate
$env:DATABASE_URL="postgresql://user:pass@localhost:5432/orchestra"; npx prisma validate
npm run typecheck
npm run build
npm audit --audit-level=moderate
npm test
npm run eval:all
npm run smoke:backend:dry-run
npm run smoke:backend:mock
npm run smoke:mvp:dry-run
npm run smoke:mvp:mock
npm run smoke:connectors:fireflies:dry-run
npm run smoke:connectors:fireflies:mock
npm run smoke:http:preflight
npm run security:scan:local
git diff --check
```

HTTP smoke commands are required for launch proof only when staging infrastructure and secrets are present:

```powershell
npm run smoke:backend:http
npm run smoke:mvp:http
```

Do not run HTTP smoke blindly against localhost or without staging credentials.

## Security Scan Notes

The security pass used the following phases:

1. Threat model: identify trust boundaries and high-risk routes.
2. Finding discovery: inspect auth, upload, Socrates, client-safe, communications, webhooks, provider HTTP, env validation, and smoke proof paths.
3. Validation: write focused regression tests, verify red, implement minimal fixes, verify green.
4. Attack-path analysis: confirm exploit chains are blocked by explicit guards and tests.
5. Final verification: run focused suites, full tests, evals, smoke diagnostics, audit, local security scan, diff check, and secret scan.

## Release Statement

This branch can be described as security-hardened only if the validation commands above pass in the final release run. It must not be described as production-launch-proven until real HTTP smoke passes against production-like infrastructure.
