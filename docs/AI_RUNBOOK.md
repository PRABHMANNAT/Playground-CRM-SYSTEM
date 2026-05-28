# AI Ops Runbook

Part 5 makes Socrates and communication intelligence observable, cost-aware, and degradable without storing raw prompts by default.

## Debug A Bad Socrates Answer
- Start with the `socrates_ai_telemetry` audit event for the assistant message.
- Check `intent`, `pageContext`, `selectedRef`, `retrievalDomains`, candidate counts, final evidence ids/types, `lowEvidence`, `noCitation`, and dropped citation/open-target reasons.
- Re-run `npm run eval:socrates -- --case=<case_id>` when the failure maps to an eval case, or add a fixture case before tuning retrieval.

## Debug Citations And Open Targets
- Citations and open targets are backend-validated before persistence.
- Check `droppedCitations` and `droppedOpenTargets` in AI telemetry; reasons are redacted and do not include raw prompts.
- If a valid source is dropped, verify project ownership, role visibility, current parse revision, client-safety mode, and whether the evidence id was in the final evidence pack.
- For Fireflies.ai transcript citations, also verify the message chunk has `meetingTitle`, speaker metadata, `startMs`/`endMs`, and a valid `threadId`/`messageId`/`highlightChunkId` open target. Client-safe mode must drop Fireflies transcript evidence rather than repairing it into a client-visible answer.

## Debug High Cost Or Token Use
- Check `tokenUsage.input`, `tokenUsage.evidence`, `tokenUsage.history`, `tokenUsage.output`, `estimatedCostUsd`, `modelTier`, and `model`.
- Tune `SOCRATES_MAX_CONTEXT_TOKENS`, `SOCRATES_MAX_EVIDENCE_ITEMS`, `SOCRATES_MAX_HISTORY_TURNS`, and `SOCRATES_RERANK_MAX_CANDIDATES` before changing model quality.
- Cost is estimated from configured per-token prices, not provider invoices.
- If a Fireflies.ai meeting dominates the evidence pack, check transcript segment chunking and source-diversity drops before raising token budgets.

## Debug No Or Low Evidence
- Low-evidence Socrates answers must include the insufficiency sentence and `confidence: "low"`.
- Check retrieval domains, final evidence count, score distribution, selected-object preservation, and role-safety drops.
- Client-safe contexts intentionally retrieve less evidence because communication, proposal, provider, and internal decision refs are blocked.

## Provider, Reranker, And Schema Failures
- Generation failures should produce degraded/evidence-only responses when safe evidence exists.
- Missing `OPENAI_API_KEY` no longer blocks retrieval. Socrates retrieves first, then returns a low-confidence degraded `done` payload with backend-validated evidence when generation is unavailable and evidence exists. Production beta still requires `OPENAI_API_KEY` for real generation and embeddings.
- Reranker failures fall back to deterministic ranking and are recorded via rerank telemetry.
- Schema repair is attempted once; repair failure becomes deterministic degraded output with validated backend evidence only.

## Model Strategy
- Configure tiers with `SOCRATES_MODEL_FAST`, `SOCRATES_MODEL_HIGH_QUALITY`, and `SOCRATES_MODEL_FALLBACK`.
- All beta runtime model variables must use OpenAI generation model IDs in staging/production: `OPENAI_GENERATION_MODEL`, `SOCRATES_MODEL_FAST`, `SOCRATES_MODEL_HIGH_QUALITY`, `SOCRATES_MODEL_FALLBACK`, `SOCRATES_CLASSIFIER_MODEL`, and `SOCRATES_SUMMARY_MODEL`.
- `socrates_answer` uses high quality for hard/current/provenance/selected-object work and fast for low-risk work.
- Message and thread classification use `SOCRATES_CLASSIFIER_MODEL`.
- Production requires fallback and evidence-only degraded mode to remain enabled.
- Configure Socrates reranking with `SOCRATES_ENABLE_RERANKER`, `SOCRATES_RERANK_PROVIDER`, `SOCRATES_RERANK_MODEL`, `SOCRATES_RERANK_MIN_CANDIDATES`, `SOCRATES_RERANK_MAX_CANDIDATES`, `SOCRATES_RERANK_TOP_K`, and `SOCRATES_RERANK_TIMEOUT_MS`. Beta defaults to deterministic reranking and does not require Cohere or any third-party rerank key. Optional LLM rerank uses OpenAI when `SOCRATES_RERANK_PROVIDER=openai` or `llm`.
- OpenAI is required for embeddings unless a future embedding-provider migration changes the `vector(1536)` retrieval contract.

## Limits And Budgets
- Request, project, concurrent-stream, classification-job, and daily cost budgets are enforced through the AI limiter.
- In production, explicit non-placeholder Socrates model names and non-zero model/embedding cost prices are required so cost telemetry cannot silently report free usage.
- Limit hits are returned with stable codes such as `socrates_rate_limited`, `socrates_project_rate_limited`, `socrates_stream_limit_exceeded`, and `socrates_cost_budget_exceeded`.
- Redis-backed limits are required for multi-instance production; the in-memory limiter is for tests and single-process development only.

## Safe Logging
- AI ops logs and audit payloads redact tokens, secrets, credentials refs, provider auth material, and raw private prompts.
- Safe accounting keys such as token counts, prompt-build latency, and estimated cost stay visible because operators need them for cost and performance diagnosis.
- Client-safe AI telemetry redacts internal user/message/thread/proposal/decision/provider identifiers and reports counts/classes instead of internal refs.
- Connector, dashboard, and calendar provider error DTOs redact bearer tokens and OAuth query parameters before reaching internal or client-facing read models.
- Do not enable raw prompt persistence unless a separate debug-retention policy is implemented.

## Fireflies.ai Meeting Transcript Debugging
- Bad transcript answer: determine whether the user asked for current truth or provenance. Current-truth answers should prefer accepted Product Brain and accepted changes; provenance answers may cite the original Fireflies transcript segment.
- Missing speaker/timestamp: inspect the `communication_message_chunks.metadata_json` for the segment; manual imports must preserve `speakerName`, `speakerEmail`, `startMs`, `endMs`, `segmentIndex`, `transcriptId`, and `meetingTitle`.
- False-positive proposal: verify the message/thread intelligence case did not treat brainstorming, summaries, or action items as accepted truth. Only explicit approval/final decision/requirement-change language should become proposal candidates, and manager acceptance is still required.
- Client transcript leak: check client-safe projection, Socrates role safety, and viewer provenance filtering for raw transcript text, speaker names/emails, provider transcript ids, provider URLs, recording URLs, connector metadata, message/thread ids, and raw proposal internals.

## Commands
- `npm run eval:socrates`
- `npm run eval:messages`
- `npm run eval:all`
- `npm run smoke:backend:dry-run`
- `npm run smoke:backend:mock -- --assert-telemetry`
- `npm run smoke:backend:mock -- --simulate-ai-provider-failure --assert-telemetry`

HTTP smoke remains environment-owned and only proves launch readiness when API, DB, Redis/worker, storage, pgvector, and AI provider infrastructure are available.

## Debug Socrates Actions

Part 8 Socrates actions are proposals until a user explicitly applies them. If an action appears in `suggested_actions[]`, verify the matching `socrates_actions` row, `status=proposed`, `sessionId`, and `proposedByMessageId`. Apply/reject failures should be debugged through the `socrates_action_failed` audit event and the target service audit event. Do not inspect or log raw hidden prompts; action audit payloads should contain IDs, action type, status, result IDs, and bounded failure reasons only.

For action safety incidents, check strict payload parsing first: unknown keys, secret-like keys (`token`, `secret`, `password`, `credential`, `apiKey`), wrong-project references, and unsafe Mermaid/HTML/script payloads must be rejected before domain services run. Client-safe Socrates contexts must not return suggested actions.

## Communication-Led Live Doc Review Flow

Communication-derived product changes are reviewable Live Doc markers, not automatic truth. When an MVP-enabled communication path (`manual_import`, `fireflies_ai`, `slack`, `clickup`, or `granola`) produces a strong requirement or decision change, the backend creates or updates a `spec_change_proposal` linked to the exact PRD/SRS-backed `document_section`, affected brain nodes, and source message/thread/transcript/task evidence. `GET /v1/projects/:projectId/live-doc/current` exposes pending internal markers on the mapped `doc:<documentSectionId>` Live Doc section without changing `originalText`, `currentText`, or `effectiveText`.

Managers, or active project members explicitly delegated truth-approval authority by a manager through `/v1/projects/:projectId/truth-approvers`, can accept or reject these review items. MVP equal project access still does not make every member an authority for Product Brain truth acceptance. Live Doc review routes delegate to the existing change proposal pipeline: `GET /v1/projects/:projectId/live-doc/review-items`, `GET /v1/projects/:projectId/live-doc/sections/:sectionKey/review-items`, `POST /v1/projects/:projectId/live-doc/review-items/:proposalId/accept`, and `POST /v1/projects/:projectId/live-doc/review-items/:proposalId/reject`.

Accepted proposals update Product Brain/current truth through the accepted-change pipeline and appear as accepted Live Doc overlay markers. Pending proposals remain internal review markers and rejected/superseded proposals do not affect current truth. The original uploaded/generated PRD/SRS bytes and parsed source text remain immutable provenance; Socrates must distinguish current-truth answers from provenance/origin answers and cite backend-provided proposals, document sections, messages, threads, and brain nodes. Slack, ClickUp, Granola, and Microsoft Teams are read-first MVP evidence providers; Gmail/Outlook/WhatsApp integrations remain hidden/disabled in MVP unless future flags explicitly enable them.
