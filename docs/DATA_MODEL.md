# Orchestra Data Model

## Retrieval indexing notes

Part 2 uses existing contextual retrieval fields rather than a new migration. New document chunks populate `contextual_content` with document title, kind, heading path, page/source metadata, anchor, and raw chunk text. New communication message chunks populate `contextual_content` with provider, thread subject, participants/sender, timestamp, project/message/thread IDs, attachment summary, and raw message chunk text.

Viewer/source rendering continues to use immutable raw document section/chunk content and immutable raw communication message evidence. Contextual retrieval text is for embeddings, lexical scoring, and ranking only.

## 1. Purpose

This document defines the **authoritative backend data model** for the current Orchestra product.

AI Layer Part 1 uses the existing data model for brain-centric retrieval. It reads accepted `artifact_versions` for Product Brain and Brain Graph, `brain_nodes`, `brain_edges`, `brain_section_links`, accepted `spec_change_proposals` and `spec_change_links`, `decision_records`, original `document_sections`/`document_chunks`, original communication messages/chunks, and dashboard snapshots. No new tables or migrations are required.

Runtime retrieval candidates normalize traceability out of those existing rows: artifact version IDs, brain node/edge IDs, document section/chunk IDs, message/thread IDs, accepted change IDs, decision record IDs, dashboard snapshot IDs, source precedence, evidence role, and existing open-target payloads. Client-view Product Brain retrieval uses the client-safe projection rules and removes linked message/proposal/decision/provider refs before candidates can be cited.

It is written for backend engineers, database owners, frontend engineers, QA/release owners, and coding agents. It should be read together with:
- `PROJECT_README.md`
- `README.md`
- `FRONTEND_DB_LAUNCH_GUIDE.md`
- `schema.md`
- `DB_HANDOFF.md`
- `PRODUCT_OVERVIEW.md`
- `FEATURES.md`
- `API_SPEC.md`
- `ENV_AND_DEPLOYMENT.md`

This data model is for the **current Orchestra**, which is a **Product Brain + Socrates + Live Doc Viewer + Dashboard** system for client-facing software teams.

It is **not** the old full artifact chain product with prototype, planning, board sync, control tower, stakeholder updates, change sync, and handover as first-class shipped surfaces.

The model below is intentionally shaped around these core truths:

1. **Original source evidence is immutable.**
2. **Current truth is derived, versioned, and reviewable.**
3. **Communication can influence current truth only through structured, auditable records.**
4. **Socrates must be able to answer from evidence with exact citations.**
5. **The Live Doc Viewer must be able to open exact document anchors and exact source messages.**
6. **The Dashboard must read from fast snapshot/read models, not expensive live joins.**

---

## 2. Core modeling principles

### 2.1 Separate source evidence from derived understanding

Never store “the current product understanding” directly in uploaded documents or raw messages.

Keep these distinct:
- raw documents
- parsed documents
- raw communication messages
- derived message insights
- change proposals
- decisions
- Source Package
- Clarified Brief
- Workflow DAG / graph
- current accepted Product Brain

### 2.2 Treat accepted truth as versioned artifacts

The system should use a generic artifact version model for major derived states.

At minimum, the current product requires these artifact types:
- `source_package`
- `clarified_brief`
- `brain_graph`
- `product_brain`
- `dashboard_snapshot`

Optional future-compatible artifact types can be added later without changing the core structure.

### 2.3 Preserve message and doc provenance forever

Every accepted change and every decision must be traceable back to:
- the originating message(s)
- the originating thread
- the affected document section(s)
- the affected brain node(s)
- who accepted it
- when it was accepted

### 2.4 Favor normalized joins over giant JSON blobs for critical relationships

For major joins that the system depends on, use explicit tables instead of hiding them inside payload JSON.

Examples:
- change → message link
- change → document section link
- change → brain node link
- Socrates message → citation link

JSON is still appropriate for:
- flexible metadata
- provider payloads
- diagnostic details
- snapshot payloads

### 2.5 Make the data model provider-agnostic

Slack, Gmail, Outlook, Microsoft Teams, WhatsApp Business, Fireflies.ai, and manual imports should fit under one communication model.

Do not let provider-specific tables become the primary model.

### 2.6 Build the model for production constraints

The model must support:
- retries
- idempotent sync/integration behavior
- audits
- soft deletes / archival
- pagination
- search
- rate-limited and async workflows

---

## 3. Domain map

The backend should be thought of as 10 domain groups:

1. organization and identity
2. project and membership
3. source documents and parsing
4. Product Brain artifacts and graph
5. communication ingestion
6. message intelligence, decisions, and changes
7. Socrates sessions and citations
8. Live Doc Viewer linking and overlays
9. dashboard snapshots and team summaries
10. audit, jobs, and operational support

---

## 4. Organization and identity

## 4.1 organizations

Represents a customer workspace / company.

### Columns
- `id` UUID PK
- `name` text
- `slug` text unique
- `created_at` timestamptz
- `updated_at` timestamptz

### Notes
- Use `slug` for human-safe URLs and workspace identification.
- Slug must be immutable after creation unless an explicit rename flow is added.

---

## 4.2 users

Represents a human account inside one organization.

### Columns
- `id` UUID PK
- `org_id` UUID FK → organizations.id
- `email` citext unique per org
- `password_hash` text nullable
- `display_name` text
- `job_title` text nullable
- `global_role` enum: `owner | admin | member`
- `workspace_role_default` enum: `manager | dev | client`
- `is_active` boolean
- `created_at` timestamptz
- `updated_at` timestamptz

### Notes
- `workspace_role_default` is a default, not the final project-level permission.
- Project-level permissions come from `project_members`.

---

## 4.3 refresh_tokens

Used for refresh-token auth.

### Columns
- `id` UUID PK
- `user_id` UUID FK → users.id
- `org_id` UUID FK → organizations.id
- `token_hash` text unique
- `expires_at` timestamptz
- `revoked_at` timestamptz nullable
- `created_at` timestamptz

### Notes
- Store only hashed refresh tokens.
- Never store raw refresh tokens.

---

## 5. Project and membership

## 5.1 projects

Represents one client-facing product engagement or internal tracked product.

### Columns
- `id` UUID PK
- `org_id` UUID FK → organizations.id
- `name` text
- `slug` text unique per org
- `description` text nullable
- `status` enum: `active | paused | archived`
- `preview_url` text nullable
- `created_by` UUID FK → users.id
- `created_at` timestamptz
- `updated_at` timestamptz

### Notes
- `preview_url` is for client-facing live preview where available.
- If absent, the client view should fall back to Brain/flowchart/current truth.

---

## 5.2 project_members

Project-scoped membership and capacity information.

### Columns
- `id` UUID PK
- `project_id` UUID FK → projects.id
- `user_id` UUID FK → users.id
- `project_role` enum: `manager | dev | client`
- `role_in_project` text nullable
- `allocation_percent` integer nullable
- `weekly_capacity_hours` integer nullable
- `is_active` boolean
- `joined_at` timestamptz
- `updated_at` timestamptz

### Constraints
- unique `(project_id, user_id)`

### Notes
- `allocation_percent` and `weekly_capacity_hours` are enough for minimal dashboard pressure indicators.
- Do not build a full scheduling system into the core schema.

---

## 6. Source documents and parsing

## 6.1 documents

Logical document records. One document may have many immutable versions.

### Columns
- `id` UUID PK
- `project_id` UUID FK → projects.id
- `kind` enum:
  - `prd`
  - `srs`
  - `meeting_note`
  - `call_note`
  - `reference`
  - `internal_note`
  - `other`
- `title` text
- `current_version_id` UUID nullable FK → document_versions.id
- `uploaded_by` UUID FK → users.id
- `visibility` enum: `internal | shared_with_client`
- `created_at` timestamptz
- `updated_at` timestamptz

### Notes
- `documents` are logical containers.
- `document_versions` hold immutable source file payloads.
- `current_version_id` is the logical current source version pointer. Product Brain source-package generation only considers that current version when it is `ready` or `partial`; older ready versions remain inspectable but are not treated as current source truth.
- Socrates document retrieval follows the same invariant: dense and lexical document chunk retrieval join through the parent document and require `documents.current_version_id = document_versions.id`, `document_versions.status IN ('ready', 'partial')`, and matching chunk/version `parse_revision`.
- The evidence viewer follows the same current-source rule for default opens, citation highlights, client-token view/search/anchor/provenance, and chunk-to-section resolution. It does not substitute a historical ready version when `current_version_id` points at `pending`, `processing`, or `failed`.
- Viewer message refs omit communication messages where `is_deleted_by_provider = true`.

---

## 6.2 document_versions

Immutable file/source versions.

### Columns
- `id` UUID PK
- `document_id` UUID FK → documents.id
- `project_id` UUID FK → projects.id
- `file_key` text
- `checksum_sha256` text
- `mime_type` text
- `file_size` bigint
- `status` enum: `pending | processing | ready | partial | failed`
- `parse_confidence` numeric(4,3) nullable
- `source_label` text nullable
- `parse_warning_json` jsonb nullable
- `uploaded_by` UUID FK → users.id
- `created_at` timestamptz
- `processed_at` timestamptz nullable

### Constraints
- unique `(document_id, checksum_sha256)`

### Notes
- The original uploaded file is immutable.
- If a document is re-uploaded, create a new version row.

---

## 6.3 document_sections

Normalized viewer-friendly sections.

### Columns
- `id` UUID PK
- `document_version_id` UUID FK → document_versions.id
- `project_id` UUID FK → projects.id
- `parse_revision` integer
- `section_key` text
- `heading_path` text[]
- `page_number` integer nullable
- `page_start` integer nullable
- `page_end` integer nullable
- `anchor_id` text
- `anchor_text` text nullable
- `normalized_text` text
- `char_start` integer nullable
- `char_end` integer nullable
- `order_index` integer
- `metadata_json` jsonb nullable
- `created_at` timestamptz

### Constraints
- unique `(document_version_id, parse_revision, anchor_id)`
- unique `(document_version_id, parse_revision, section_key)`

### Notes
- The Live Doc Viewer should render sections, not chunks.
- Sections are the canonical surface for click-to-source and overlay markers.

---

## 6.3A project_live_doc_sources

Project-scoped pointer to the PRD/SRS that backs the main Live Doc.

### Columns
- `id` UUID PK
- `org_id` UUID FK -> organizations.id
- `project_id` UUID unique FK -> projects.id
- `document_id` UUID FK -> documents.id
- `document_version_id` UUID nullable FK -> document_versions.id
- `source_kind` enum: `uploaded_prd | uploaded_srs | generated_prd | generated_srs`
- `set_by_user_id` UUID FK -> users.id
- `created_at` timestamptz
- `updated_at` timestamptz

### Notes
- The first uploaded/generated PRD/SRS can become the primary Live Doc source automatically.
- `GET /live-doc/current` maps source document sections to Live Doc sections using `sectionKey = doc:<documentSectionId>`.
- Original document bytes and `document_sections.normalized_text` are immutable source evidence.
- Accepted changes create current-layer `live_doc_section_revisions` and markers; pending changes remain internal review markers.
- The immutable document viewer remains the provenance/source view.

---

## 6.4 document_chunks

Retrieval units used by Socrates and Brain generation.

### Columns
- `id` UUID PK
- `document_version_id` UUID FK → document_versions.id
- `section_id` UUID nullable FK → document_sections.id
- `project_id` UUID FK → projects.id
- `parse_revision` integer
- `chunk_index` integer
- `content` text
- `contextual_content` text nullable
- `lexical_content` text
- `embedding` vector nullable
- `token_count` integer
- `page_number` integer nullable
- `metadata_json` jsonb nullable
- `created_at` timestamptz

### Constraints
- unique `(document_version_id, parse_revision, chunk_index)`

### Notes
- Store raw chunk text plus optional contextualized chunk text.
- Viewer/source rendering uses raw section/chunk content; contextual and lexical content are retrieval/indexing inputs only.
- Embedding column should use `vector(1536)` if using `text-embedding-3-small`.
- If embeddings are abstracted later, store provider/model metadata in `metadata_json`.

---

## 6.5 document_processing_runs (recommended)

Tracks async parse/index activity.

### Columns
- `id` UUID PK
- `document_version_id` UUID FK → document_versions.id
- `project_id` UUID FK → projects.id
- `status` enum: `queued | parsing | chunking | embedding | completed | partial | failed`
- `summary_json` jsonb nullable
- `started_at` timestamptz nullable
- `finished_at` timestamptz nullable
- `created_at` timestamptz

### Notes
- This is strongly recommended even if not in the first migration.
- It makes job/UI reconciliation much easier.

---

## 7. Product Brain artifacts and graph

## 7.1 artifact_versions

Generic versioned artifact store for major derived states.

### Columns
- `id` UUID PK
- `project_id` UUID FK → projects.id
- `artifact_type` enum:
  - `source_package`
  - `clarified_brief`
  - `brain_graph`
  - `product_brain`
  - `dashboard_snapshot`
- `version_number` integer
- `parent_version_id` UUID nullable FK → artifact_versions.id
- `status` enum: `draft | accepted | superseded | failed`
- `source_refs_json` jsonb nullable
- `payload_json` jsonb
- `change_summary` text nullable
- `created_by` UUID FK → users.id
- `created_at` timestamptz
- `accepted_at` timestamptz nullable

### Constraints
- unique `(project_id, artifact_type, version_number)`
- at most one `accepted` version per `(project_id, artifact_type)` where appropriate

### Notes
- `source_package`, `clarified_brief`, and `product_brain` should all be modeled as immutable artifact versions.
- `brain_graph` should also be versioned as an artifact even if graph nodes/edges are normalized separately.
- Runtime payload validation for Source Package, Clarified Brief, Brain Graph, and Product Brain is strict; unknown AI-generated fields are rejected before `payload_json` persistence.

---

## 7.2 brain_nodes

Represents structured nodes in the current graph.

### Columns
- `id` UUID PK
- `artifact_version_id` UUID FK → artifact_versions.id
- `project_id` UUID FK → projects.id
- `node_key` text
- `node_type` enum:
  - `module`
  - `flow`
  - `constraint`
  - `integration`
  - `decision`
  - `unknown`
  - `source_cluster`
- `title` text
- `summary` text
- `status` enum: `active | unresolved | changed | deprecated`
- `priority` enum: `high | medium | low` nullable
- `metadata_json` jsonb nullable
- `created_at` timestamptz

### Constraints
- unique `(artifact_version_id, node_key)`

### Notes
- `source_cluster` supports the design direction where the brain can connect product structure to source domains such as docs, communications, or recordings.

---

## 7.3 brain_edges

Represents graph relationships.

### Columns
- `id` UUID PK
- `artifact_version_id` UUID FK → artifact_versions.id
- `project_id` UUID FK → projects.id
- `from_node_id` UUID FK → brain_nodes.id
- `to_node_id` UUID FK → brain_nodes.id
- `edge_type` enum:
  - `depends_on`
  - `relates_to`
  - `changed_by`
  - `supported_by`
  - `references`
- `weight` numeric(5,2) nullable
- `metadata_json` jsonb nullable
- `created_at` timestamptz

### Constraints
- unique `(artifact_version_id, from_node_id, to_node_id, edge_type)`

---

## 7.4 brain_section_links

Maps graph nodes to document sections.

### Columns
- `id` UUID PK
- `project_id` UUID FK → projects.id
- `artifact_version_id` UUID FK → artifact_versions.id
- `brain_node_id` UUID FK → brain_nodes.id
- `document_section_id` UUID FK → document_sections.id
- `relationship` enum: `supports | defines | changes | clarifies | contradicts`
- `created_at` timestamptz

### Notes
- This table is critical for click-to-source and change overlays.
- Do not hide this linkage in artifact payload JSON only.

---

## 8. Communication ingestion

## 8.1 communication_connectors

Project-scoped provider-agnostic communication connectors.

### Columns
- `id` UUID PK
- `project_id` UUID FK → projects.id
- `provider` enum:
  - `manual_import`
  - `slack`
  - `gmail`
  - `outlook`
  - `microsoft_teams`
  - `whatsapp_business`
  - `fireflies_ai`
  - `clickup`
  - `granola`
- `account_label` text
- `status` enum:
  - `pending_auth`
  - `connected`
  - `syncing`
  - `error`
  - `revoked`
- `credentials_ref` text nullable
- `config_json` jsonb nullable
- `provider_cursor_json` jsonb nullable
- `last_synced_at` timestamptz nullable
- `last_error` text nullable
- `created_by` UUID FK → users.id
- `created_at` timestamptz
- `updated_at` timestamptz

### Constraints
- unique `(project_id, provider)`

### Notes
- `credentials_ref` points to a credential-vault reference, not plaintext tokens.
- one connector exists per project per provider.
- provider readiness is a derived API read model, not a stored enum; readiness can be `enabled`, `disabled`, `readiness_gated`, `error`, or `revoked`.
- connector list/detail/readiness DTOs strip `credentials_ref`, raw tokens, webhook secrets, and vault internals.
- `manual_import` is the pilot fallback and requires no external credentials.
- `fireflies_ai` is stored as the same provider-agnostic connector type. Manual transcript import works without live credentials; API/webhook modes require `FIREFLIES_*` env readiness and still keep API keys/webhook secrets out of connector rows and API DTOs.
- `slack` is conversation evidence normalized into the shared communication connector/thread/message model.
- `clickup` is task/comment/work-status evidence normalized into the same communication model. A ClickUp task maps to a communication thread; a ClickUp task comment maps to a communication message; task status/assignee/due-date/priority updates map to provider-neutral communication evidence messages/events. Step 3 implements read-first ClickUp OAuth, selected task/comment/event sync, webhook registration/verification, and ingestion without provider-specific task/message tables or write actions.
- `granola` is meeting evidence stored as the same provider-agnostic connector type. It stores connector metadata plus a credential-vault reference for a Granola API key or managed secret, then syncs notes/summaries/transcript segments into provider-neutral communication threads and messages. There are no `granola_notes`, `granola_transcripts`, or provider-specific message tables.
- `microsoft_teams` is conversation evidence stored through the same provider-agnostic connector/thread/message/chunk tables. It uses Microsoft Graph OAuth credentials in the credential vault, selected team/channel config in connector metadata, and provider-neutral messages for channel roots and replies. There are no provider-specific Teams message tables.

---

## 8.2 communication_sync_runs

Tracks sync/backfill/webhook processing windows.

### Columns
- `id` UUID PK
- `connector_id` UUID FK → communication_connectors.id
- `project_id` UUID FK → projects.id
- `provider` enum matching connector provider
- `sync_type` enum:
  - `manual`
  - `webhook`
  - `backfill`
  - `incremental`
- `status` enum: `queued | running | completed | partial | failed`
- `cursor_before_json` jsonb nullable
- `cursor_after_json` jsonb nullable
- `started_at` timestamptz nullable
- `finished_at` timestamptz nullable
- `summary_json` jsonb nullable
- `error_message` text nullable
- `created_at` timestamptz

### Notes
- Sync runs are auditable and idempotency-keyed through `job_runs`.
- `manual_import` sync is a no-op/provider-summary path.
- provider sync cursor state is advanced only after persistence succeeds.
- Fireflies.ai GraphQL sync stores cursor metadata as last-seen transcript date plus same-date transcript ids and advances it only after transcript thread/message/chunk persistence succeeds.

---

## 8.3 oauth_states

One-time OAuth state records for future provider connect flows.

### Columns
- `id` UUID PK
- `org_id` UUID FK → organizations.id
- `project_id` UUID FK → projects.id
- `provider` enum matching `communication_connectors.provider`
- `actor_user_id` UUID FK → users.id
- `nonce_hash` text unique
- `redirect_after` text nullable
- `expires_at` timestamptz
- `used_at` timestamptz nullable
- `created_at` timestamptz

### Notes
- C1 persists the future-safe model now even though OAuth callback flows are not implemented yet.

---

## 8.4 provider_webhook_events

Deduplicated inbound webhook event log for real provider callbacks.

Fireflies.ai webhook events are logged here after `X-Hub-Signature` verification. Webhook events dedupe delivery and enqueue targeted sync only when API mode is enabled; raw transcript bodies are not ingested inline from webhook payloads.

### Columns
- `id` UUID PK
- `provider` enum matching `communication_connectors.provider`
- `provider_event_id` text
- `connector_id` UUID nullable FK → communication_connectors.id
- `project_id` UUID nullable FK → projects.id
- `event_type` text
- `raw_payload_hash` text
- `status` enum:
  - `received`
  - `ignored_duplicate`
  - `queued`
  - `processed`
  - `failed`
- `received_at` timestamptz
- `processed_at` timestamptz nullable
- `created_at` timestamptz

### Constraints
- unique `(provider, provider_event_id)`

---

## 8.5 communication_threads

Normalized provider-agnostic threads/conversations.

### Columns
- `id` UUID PK
- `project_id` UUID FK → projects.id
- `connector_id` UUID FK → communication_connectors.id
- `provider` enum matching connector provider
- `provider_thread_id` text
- `subject` text nullable
- `normalized_subject` text nullable
- `participants_json` jsonb
- `started_at` timestamptz nullable
- `last_message_at` timestamptz nullable
- `thread_url` text nullable
- `raw_metadata_json` jsonb nullable
- `created_at` timestamptz
- `updated_at` timestamptz

### Constraints
- unique `(connector_id, provider_thread_id)`

### Notes
- `provider` is stored explicitly on the thread for retrieval/read-model efficiency.
- `message_type` is never used to encode provider identity.

---

## 8.6 communication_messages

Immutable normalized source messages with revision-aware updates.

### Columns
- `id` UUID PK
- `project_id` UUID FK → projects.id
- `connector_id` UUID FK → communication_connectors.id
- `thread_id` UUID FK → communication_threads.id
- `provider` enum matching connector provider
- `provider_message_id` text
- `provider_permalink` text nullable
- `sender_label` text
- `sender_external_ref` text nullable
- `sender_email` text nullable
- `sent_at` timestamptz
- `body_text` text
- `body_html` text nullable
- `body_hash` text
- `message_type` enum: `user | system | bot | file_share | note | other`
- `is_edited` boolean
- `is_deleted_by_provider` boolean
- `reply_to_message_id` UUID nullable FK → communication_messages.id
- `raw_metadata_json` jsonb nullable
- `created_at` timestamptz

### Constraints
- unique `(connector_id, provider_message_id)`

### Notes
- A later import/sync may update the canonical current message row, but the prior body must be preserved in `communication_message_revisions`.
- `body_hash` drives idempotency and re-index behavior.

---

## 8.7 communication_message_revisions

Preserved pre-edit message bodies for immutable evidence history.

### Columns
- `id` UUID PK
- `message_id` UUID FK → communication_messages.id
- `project_id` UUID FK → projects.id
- `connector_id` UUID FK → communication_connectors.id
- `provider` enum matching connector provider
- `revision_index` integer
- `body_text` text
- `body_html` text nullable
- `body_hash` text
- `raw_metadata_json` jsonb nullable
- `edited_at` timestamptz nullable
- `created_at` timestamptz

### Constraints
- unique `(message_id, revision_index)`

### Notes
- C1 creates a revision only when imported body text/html changes.

---

## 8.8 communication_attachments

Attachment metadata associated with normalized messages.

### Columns
- `id` UUID PK
- `message_id` UUID FK → communication_messages.id
- `project_id` UUID FK → projects.id
- `connector_id` UUID FK → communication_connectors.id
- `provider` enum matching connector provider
- `provider_attachment_id` text
- `filename` text nullable
- `mime_type` text nullable
- `file_size` bigint nullable
- `provider_url` text nullable
- `storage_status` enum:
  - `metadata_only`
  - `stored`
  - `extraction_pending`
  - `extracted`
  - `failed`
- `file_key` text nullable
- `extraction_text` text nullable
- `raw_metadata_json` jsonb nullable
- `created_at` timestamptz

### Constraints
- unique `(message_id, provider_attachment_id)`

### Notes
- C1 stores metadata only. Attachment extraction/storage is deferred.

---

## 8.9 communication_message_chunks

Retrieval units for communication.

### Columns
- `id` UUID PK
- `message_id` UUID FK → communication_messages.id
- `thread_id` UUID FK → communication_threads.id
- `project_id` UUID FK → projects.id
- `connector_id` UUID FK → communication_connectors.id
- `provider` enum matching connector provider
- `chunk_index` integer
- `content` text
- `contextual_content` text nullable
- `lexical_content` text
- `embedding` vector nullable
- `token_count` integer
- `metadata_json` jsonb nullable
- `created_at` timestamptz

### Constraints
- unique `(message_id, chunk_index)`

### Notes
- Chunks are provider-aware and retrieval-ready.
- C1 builds contextual content from sender, thread subject, timestamp, and attachment names.
- Fireflies.ai messages create one chunk per transcript segment when segment data is available. Segment metadata carries `speakerName`, `speakerEmail`, `startMs`, `endMs`, `segmentIndex`, `transcriptId`, and `meetingTitle`; Socrates and viewer provenance use those fields for internal timestamped citations/open targets.
- Fireflies.ai summaries and action items remain `raw_metadata_json.fireflies.aiGenerated` metadata on messages, not current Product Brain truth.
- Slack and ClickUp messages use the same `communication_message_chunks` table and do not create provider-specific retrieval tables. Chunk metadata carries provider provenance: `provider`, `connectorId`, `threadId`, `messageId`, `providerMessageId`, `sourceSubType`, `providerPermalink`, `sentAt`, and `unavailable`.
- Slack source subtypes include channel messages, thread replies, changed messages, and deleted messages. ClickUp source subtypes include task descriptions, task comments, comment updates, status/assignee/due-date/priority/moved events, and deleted tasks. These source subtypes are evidence labels and filters, not accepted-truth states.

---

## 9. Message intelligence, changes, and decisions

## 9.1 message_insights

Stores machine-derived, reviewable insight rows per message body revision.

### Columns
- `id` UUID PK
- `project_id` UUID FK → projects.id
- `connector_id` UUID FK → communication_connectors.id
- `provider` enum matching connector provider
- `message_id` UUID FK → communication_messages.id
- `thread_id` UUID FK → communication_threads.id
- `body_hash` text
- `insight_type` enum:
  - `info`
  - `clarification`
  - `decision`
  - `requirement_change`
  - `contradiction`
  - `blocker`
  - `action_needed`
  - `risk`
  - `approval`
- `status` enum:
  - `detected`
  - `ignored`
  - `converted_to_proposal`
  - `converted_to_decision`
  - `superseded`
- `summary` text
- `confidence` numeric(4,3)
- `should_create_proposal` boolean
- `should_create_decision` boolean
- `proposal_type` enum nullable:
  - `requirement_change`
  - `decision_change`
  - `clarification`
  - `contradiction_resolution`
- `affected_refs_json` jsonb nullable
- `evidence_json` jsonb nullable
- `old_understanding_json` jsonb nullable
- `new_understanding_json` jsonb nullable
- `decision_statement` text nullable
- `impact_summary_json` jsonb nullable
- `uncertainty_json` jsonb nullable
- `model_json` jsonb nullable
- `generated_proposal_id` UUID nullable FK → spec_change_proposals.id
- `generated_decision_id` UUID nullable FK → decision_records.id
- `created_at` timestamptz
- `updated_at` timestamptz

### Constraints
- unique `(message_id, body_hash)`

### Notes
- Message insights are machine-derived, not authoritative truth.
- Each row is tied to a specific normalized message body hash. Re-running classification for the same `(message_id, body_hash)` returns the existing row without overwriting history; edited messages classify under the new body hash.
- `affected_refs_json` contains only document-section and brain-node refs validated from resolver candidates. Classifier output cannot invent arbitrary refs, and invalid refs reduce confidence.
- They feed review queues and reviewable proposals, but never mark truth as accepted by themselves.
- Proposal eligibility is recomputed by the backend communication truth policy. `info`, `blocker`, `risk`, and `action_needed` stay insight-only by default; truth-affecting proposal creation requires high confidence plus validated affected document-section and brain-node refs. No-ref global decision candidates are deferred until the schema can represent a safe global truth target.

---

## 9.2 thread_insights

Stores optional thread-level insight rows across a thread state snapshot.

### Columns
- `id` UUID PK
- `project_id` UUID FK → projects.id
- `connector_id` UUID FK → communication_connectors.id
- `provider` enum matching connector provider
- `thread_id` UUID FK → communication_threads.id
- `thread_state_hash` text
- `insight_type` enum matching `message_insights.insight_type`
- `status` enum matching `message_insights.status`
- `summary` text
- `confidence` numeric(4,3)
- `should_create_proposal` boolean
- `should_create_decision` boolean
- `proposal_type` enum nullable
- `source_message_ids_json` jsonb
- `affected_refs_json` jsonb nullable
- `evidence_json` jsonb nullable
- `old_understanding_json` jsonb nullable
- `new_understanding_json` jsonb nullable
- `decision_statement` text nullable
- `impact_summary_json` jsonb nullable
- `uncertainty_json` jsonb nullable
- `model_json` jsonb nullable
- `generated_proposal_id` UUID nullable FK → spec_change_proposals.id
- `generated_decision_id` UUID nullable FK → decision_records.id
- `created_at` timestamptz
- `updated_at` timestamptz

### Constraints
- unique `(thread_id, thread_state_hash)`

### Notes
- Thread insights are recommended rather than mandatory, but C2 implements them.
- Re-running classification for the same `(thread_id, thread_state_hash)` returns the existing row without overwriting history.
- They summarize a thread state and can generate proposals or decisions using the same conservative backend truth policy as message insights.
- Thread-derived proposals preserve all source message ids from `source_message_ids_json`, not only the first message.

---

## 9.3 spec_change_proposals

Structured candidate changes derived from communication and/or manual review.

### Columns
- `id` UUID PK
- `project_id` UUID FK → projects.id
- `title` text
- `summary` text
- `proposal_type` enum:
  - `requirement_change`
  - `decision_change`
  - `clarification`
  - `contradiction_resolution`
- `status` enum: `detected | needs_review | accepted | rejected | superseded`
- `source_message_count` integer
- `old_understanding_json` jsonb nullable
- `new_understanding_json` jsonb nullable
- `impact_summary_json` jsonb nullable
- `accepted_brain_version_id` UUID nullable FK → artifact_versions.id
- `accepted_by` UUID nullable FK → users.id
- `accepted_at` timestamptz nullable
- `created_at` timestamptz
- `updated_at` timestamptz

### Notes
- A proposal can exist without being accepted.
- Accepting a proposal creates or helps create a new current truth artifact.
- Communication-generated proposals are created with `status = needs_review` so dashboard pressure and manager review queues can see them immediately.
- Timeline/review read models can filter communication evidence by provider, connector, source subtype, insight status, and proposal status. Safe provider open targets expose only project-internal provider refs and public provider URLs/permalinks where available; they do not expose tokens, webhook secrets, OAuth secrets, or credential/vault refs.
- Dashboard communication summaries include provider pressure by visible provider. The read model is derived from connectors and message insights; it is operational pressure only and cannot accept proposals or mutate Product Brain/Live Doc truth.

---

## 9.4 spec_change_links

Normalizes linkage between a proposal and its evidence/affected objects.

### Columns
- `id` UUID PK
- `spec_change_proposal_id` UUID FK → spec_change_proposals.id
- `link_type` enum: `message | thread | document_section | brain_node`
- `link_ref_id` UUID
- `relationship` enum: `source | affected | evidence`
- `created_at` timestamptz

### Notes
- This table is required for traceability and overlays.
- Communication-generated proposals use:
  - `message` as `source`
  - `thread` as `evidence`
  - `document_section` as `affected`
  - `brain_node` as `affected`

---

## 9.5 decision_records

Authoritative accepted/rejected decisions.

### Columns
- `id` UUID PK
- `project_id` UUID FK → projects.id
- `title` text
- `statement` text
- `status` enum: `open | accepted | rejected | superseded`
- `source_summary` text nullable
- `accepted_by` UUID nullable FK → users.id
- `accepted_at` timestamptz nullable
- `created_at` timestamptz
- `updated_at` timestamptz

### Notes
- Communication-derived decision candidates are first created as `open`.
- If the linked communication proposal is accepted later, the existing decision row is upgraded to `accepted` instead of creating a duplicate decision record.

---

## 9.6 section_change_markers (recommended read model)

Optional but strongly recommended for the Doc Viewer.

### Columns
- `id` UUID PK
- `project_id` UUID FK → projects.id
- `document_section_id` UUID FK → document_sections.id
- `spec_change_proposal_id` UUID FK → spec_change_proposals.id
- `status` enum: `accepted | pending`
- `display_payload_json` jsonb
- `created_at` timestamptz

### Notes
- This can also be derived on read.
- If performance becomes an issue, materialize it.

---

## MVP Part 4 Manual Context Models

Part 4 adds internal manual context evidence tables:

- `project_context_entries`: project/org scoped manual notes, decisions, meeting notes, chat exports, manual transcripts, team/task notes, chart/screenshot captions, type/source/status/importance, participants/tags JSON, optional linked project member, body hash, creator/updater/deleter fields, and soft-delete timestamps.
- `project_context_chunks`: dedicated RAG chunks for active context entries, including raw/contextual/lexical text, token estimate, metadata JSON, and optional pgvector embedding.
- `project_context_attachments`: Part 5 stored attachment metadata for context entries. Fields include `attachment_kind` (`image`, `document`, `text`, `other`), `original_filename`, `safe_filename`, `mime_type`, `file_size`, `checksum_sha256`, `storage_key`, enum `storage_status` (`stored`, `metadata_only`, `failed`), caption, description, metadata JSON, creator, and created timestamp. JSON metadata-only references remain supported for Part 4-style entries.

Manual context entries are internal source evidence. They can support Socrates answers, generated PRD/SRS context refs, Product Brain source-package generation, Live Doc provenance/support, and dashboard awareness. They do not become accepted Product Brain truth automatically and are not exposed through tokenized client routes.

Image/chart/screenshot context stores the original binary file through the storage driver and indexes only the user caption/description/manual summary plus an explicit limitation note. The backend does not parse image bytes as text, does not run OCR-heavy behavior, does not transcribe audio, and does not create direct WhatsApp provider messages from screenshots in Part 5. WhatsApp screenshot inputs are `screenshot_caption` context with attachment metadata; WhatsApp text exports are `chat_export` context.

Deleted context is represented by `status=deleted`, `deleted_at`, and `deleted_by_user_id`. Deleted context chunks are removed and deleted entries are hidden from default list, RAG, Product Brain evidence, and dashboard summary queries.

## 10. Socrates

## 10.1 socrates_sessions

Persistent contextual sessions.

### Columns
- `id` UUID PK
- `project_id` UUID FK → projects.id
- `user_id` UUID FK → users.id
- `page_context` enum:
  - `dashboard_general`
  - `dashboard_project`
  - `brain_overview`
  - `brain_graph`
  - `doc_viewer`
  - `client_view`
- `selected_ref_type` enum nullable:
  - `document`
  - `document_section`
  - `brain_node`
  - `change_proposal`
  - `decision_record`
  - `dashboard_scope`
- `selected_ref_id` UUID nullable
- `created_at` timestamptz
- `updated_at` timestamptz

### Constraints
- active session uniqueness is optional; multiple sessions per user/project are fine.

---

## 10.2 socrates_messages

Conversation history.

### Columns
- `id` UUID PK
- `session_id` UUID FK → socrates_sessions.id
- `role` enum: `user | assistant`
- `content` text
- `response_status` enum nullable: `streaming | completed | failed`
- `created_at` timestamptz

---

## 10.3 socrates_citations

Normalized citations attached to assistant messages.

### Columns
- `id` UUID PK
- `assistant_message_id` UUID FK → socrates_messages.id
- `project_id` UUID FK → projects.id
- `citation_type` enum: `live_doc_section | document_section | document_chunk | message | brain_node | product_brain | change_proposal | decision_record | dashboard_snapshot`
- `ref_id` UUID
- `label` text
- `page_number` integer nullable
- `confidence` numeric(4,3) nullable
- `order_index` integer
- `created_at` timestamptz

### Notes
- Do not keep citations only inside message JSON if the UI needs validation and cross-linking.

---

## 10.4 socrates_open_targets

Represents actionable targets the frontend can open from a Socrates answer.

## 10.5 Part 3 Socrates answer payload

`socrates_messages.answer_payload_json` stores the validated structured assistant answer for completed assistant messages. It is nullable for historical rows and failed/streaming placeholders.

The persisted JSON contains `answer_md`, backend-validated `citations`, backend-validated `open_targets`, `suggested_prompts`, optional backend-validated `suggested_actions`, enum `confidence`, and `limitations`. Invalid model citations/open targets/action suggestions are never persisted; the separate `socrates_citations`, `socrates_open_targets`, and `socrates_actions` tables remain the navigable/action indexes.

### Columns
- `id` UUID PK
- `assistant_message_id` UUID FK → socrates_messages.id
- `target_type` enum: `live_doc_section | document_section | message | thread | brain_node | dashboard_filter | change_proposal | decision_record`
- `target_payload_json` jsonb
- `order_index` integer
- `created_at` timestamptz

### Validation notes
- Document section/chunk citations and document-section open targets must resolve to the document's current `ready|partial` version and matching parse revision.
- Brain-node citations/targets are valid only when they belong to the current accepted graph for the project.
- Client-safe contexts strip internal citation/target classes before persistence.

---

## 10.5 socrates_suggestions

Cached page-aware prompt suggestions.

### Columns
- `id` UUID PK
- `session_id` UUID FK → socrates_sessions.id
- `page_context` text
- `suggestions_json` jsonb
- `created_at` timestamptz

---

## 10.6 socrates_actions

Persisted Socrates action proposals. These rows are internal MVP apply/reject records, not autonomous agent executions. Socrates may propose them, but target services mutate state only after a user explicitly applies the action.

### Columns

- `id` UUID PK
- `org_id` UUID FK -> organizations.id
- `project_id` UUID FK -> projects.id
- `session_id` UUID nullable FK -> socrates_sessions.id
- `proposed_by_message_id` UUID nullable FK -> socrates_messages.id
- `action_type` enum: `generate_prd | generate_srs | create_context_note | create_diagram | embed_diagram_in_live_doc | generate_coding_requirements | create_responsibility | assign_task | update_team_member_responsibility | create_calendar_event`
- `label` text
- `payload_json` jsonb
- `status` enum: `proposed | applying | applied | rejected | failed`; `applying` is a transient execution claim and prevents duplicate domain side effects while the backend applies the action.
- `result_json` jsonb nullable
- `failure_reason` text nullable
- `created_by_user_id` UUID FK -> users.id
- `applied_by_user_id` UUID nullable FK -> users.id
- `rejected_by_user_id` UUID nullable FK -> users.id
- `created_at`, `applied_at`, `rejected_at`, `updated_at` timestamptz

### Indexes

- `org_id`
- `project_id, status`
- `project_id, action_type`
- `project_id, session_id`
- `project_id, created_at desc`

### Validation and audit notes

- Payloads are strict, action-specific, project-scoped, and reject secret-like keys and unsafe Mermaid/HTML/script content.
- Apply calls existing domain services: generated documents, context, diagrams, Live Doc embedding, coding requirements, responsibilities, and Project Ops meetings.
- Already applied actions are idempotent when a stored result exists, and concurrent Apply calls are serialized per action before domain services execute. Rejected or failed actions cannot be applied.
- `result_json` stores only safe entity IDs, open targets, and summaries; raw generated documents, context bodies, Mermaid source, hidden prompts, provider metadata, and credentials are excluded.
- Audit events are `socrates_action_created`, `socrates_action_applied`, `socrates_action_rejected`, and `socrates_action_failed`; domain services also emit their own audit events.
- `expires_at` timestamptz nullable

---

## 11. Dashboard snapshots and team summaries

## 11.1 dashboard_snapshots

Precomputed dashboard payloads.

### Columns
- `id` UUID PK
- `project_id` UUID nullable FK → projects.id
- `org_id` UUID FK → organizations.id
- `scope` enum: `general | project`
- `payload_json` jsonb
- `computed_at` timestamptz

### Constraints
- the current implementation keeps snapshot history and reads latest by `(org_id, scope, project_id, computed_at desc)`
- if a rebuild produces an identical payload to the latest row, that latest row is updated instead of creating a duplicate

### Notes
- Snapshots should be cheap to read and safe to invalidate/recompute.
- General dashboard snapshots are stored with `project_id = null`; project dashboard snapshots require the owning `project_id` and matching `org_id`.

---

## 11.2 team_summary_snapshots (optional)

Useful if you want dedicated lightweight team-summary reads.

### Columns
- `id` UUID PK
- `project_id` UUID nullable FK → projects.id
- `org_id` UUID FK → organizations.id
- `scope` enum: `general | project`
- `payload_json` jsonb
- `computed_at` timestamptz

---

## 12. Audit and jobs

## 12.1 audit_events

Global auditable event stream.

### Columns
- `id` UUID PK
- `project_id` UUID nullable FK → projects.id
- `org_id` UUID FK → organizations.id
- `actor_user_id` UUID nullable FK → users.id
- `event_type` text
- `entity_type` text
- `entity_id` UUID nullable
- `payload_json` jsonb
- `created_at` timestamptz

### Indexes
- `project_id, created_at desc` for manager project audit visibility
- `org_id, created_at desc` for org-level incident review
- `actor_user_id, created_at desc` for actor investigations
- `org_id, event_type, created_at desc` for event-type filtering

### Examples
- `document_uploaded`
- `document_processed`
- `brain_generated`
- `change_detected`
- `change_accepted`
- `decision_accepted`
- `socrates_answered`
- `client_view_token_created`

---

## 12.2 job_runs

Async job control plane.

### Columns
- `id` UUID PK
- `job_type` text
- `status` enum: `pending | running | completed | failed | dead`
- `idempotency_key` text unique nullable
- `payload_json` jsonb nullable
- `attempt_count` integer
- `scheduled_at` timestamptz
- `started_at` timestamptz nullable
- `finished_at` timestamptz nullable
- `last_error` text nullable
- `created_at` timestamptz

### Job types for current product
- `parse_document`
- `chunk_document`
- `embed_document_chunks`
- `generate_source_package`
- `generate_clarified_brief`
- `generate_brain_graph`
- `generate_product_brain`
- `generate_live_doc`
- `apply_accepted_change`
- `sync_communication_connector`
- `ingest_communication_batch`
- `index_communication_message`
- `classify_message_insight`
- `classify_thread_insight`
- `generate_change_proposal_from_insight`
- `sync_calendar_connection`
- `precompute_socrates_suggestions`
- `refresh_dashboard_snapshot`

### Notes
- job payloads are stored for worker dispatch and failure visibility.
- manager-facing `GET /v1/projects/:projectId/job-runs` returns sanitized status only and excludes `payload_json`.
- BullMQ enqueue uses stable idempotency keys where provided, default attempts/backoff, and worker concurrency from env.
- `refresh_dashboard_snapshot` job payloads require `scope`, `orgId`, and a `projectId` only for `scope = project`; general-scope payloads with `projectId` are rejected.
- `materialize_recurring_events` is not a current job; recurrence materialization remains synchronous Feature 8 service behavior.

---

## 13. Recommended indexes

## 13.1 Retrieval-critical indexes
- ivfflat/hnsw on `document_chunks.embedding`
- ivfflat/hnsw on `message_chunks.embedding`
- btree `(project_id, document_version_id)` on chunks
- btree `(project_id, message_id)` on message_chunks
- btree `(project_id, page_context)` on socrates_sessions

## 13.2 Viewer-critical indexes
- btree `(document_version_id, order_index)` on document_sections
- btree `(document_version_id, anchor_id)` on document_sections
- btree `(document_section_id)` on section marker/link tables

## 13.3 Communication-critical indexes
- unique `(connector_id, provider_thread_id)`
- unique `(connector_id, provider_message_id)`
- btree `(project_id, sent_at desc)` on communication_messages
- btree `(thread_id, sent_at)` on communication_messages

## 13.4 Artifact/version indexes
- unique `(project_id, artifact_type, version_number)`
- partial unique on latest accepted artifact per project/type when needed
- btree `(project_id, artifact_type, status, created_at desc)`

## 13.5 Dashboard indexes
- btree `(org_id, scope, computed_at desc)` on dashboard_snapshots
- btree `(project_id, scope, computed_at desc)` where relevant

---

## 14. Recommended migration order

Create tables in this order:

1. organizations
2. users
3. refresh_tokens
4. projects
5. project_members
6. documents
7. document_versions
8. document_sections
9. document_chunks
10. artifact_versions
11. brain_nodes
12. brain_edges
13. brain_section_links
14. communication_connectors
15. communication_sync_runs
16. communication_threads
17. communication_messages
18. message_chunks
19. message_insights
20. spec_change_proposals
21. spec_change_links
22. decision_records
23. socrates_sessions
24. socrates_messages
25. socrates_citations
26. socrates_open_targets
27. socrates_suggestions
28. dashboard_snapshots
29. audit_events
30. job_runs
31. optional performance/materialized read-model tables

---

## 15. Final modeling rule

If a future engineer has to choose between:
- making the schema slightly more complex,
- or losing provenance and truth tracking,

choose the more explicit schema.

Orchestra only works if it can always answer:
- what is the current truth,
- where did it come from,
- what changed,
- and why.

---

## 16. Feature 7 project-ops models

Feature 7 adds four project-scoped internal models:

- `ProjectEvent`
- `ProjectDeadline`
- `ProjectFinancialSummary`
- `ProjectSubscription`

Supporting enums:

- `ProjectEventType`
- `ProjectEventSource`
- `DeadlineStatus`
- `BillingType`
- `SubscriptionStatus`

These models are intentionally operational and secondary. They do not participate in Product Brain truth derivation directly, but they do feed dashboard snapshots and shell read models.

---

## 17. Feature 8 project-ops automation models

Feature 8 adds seven new models and seven new enums on top of Feature 7.

### New enums

| Enum | Values |
|------|--------|
| `EventRecurrenceFrequency` | `daily`, `weekly`, `monthly`, `yearly` |
| `EventRecurrenceStatus` | `active`, `paused`, `ended` |
| `ProjectCalendarProvider` | `google_calendar`, `outlook_calendar` |
| `CalendarConnectionStatus` | `pending_auth`, `connected`, `syncing`, `error`, `revoked` |
| `CalendarSyncType` | `manual`, `backfill`, `incremental` |
| `CalendarSyncStatus` | `queued`, `running`, `completed`, `partial`, `failed` |
| `CostEntryCategory` | `infrastructure`, `software`, `contractor`, `tools`, `cloud`, `communication`, `design`, `misc` |

### New models

#### ProjectEventSeries
Recurrence rule. Occurrence `ProjectEvent` rows are materialized from this.

Key fields: `id`, `orgId`, `projectId`, `title`, `eventType`, `timezone`, `frequency`, `interval`, `byWeekdayJson` (Json), `dayOfMonth`, `startDate`, `endDate`, `maxOccurrences`, `status`, `source`, `createdBy`.

Indexes: `(projectId, status)`, `(orgId, startDate)`.

#### ProjectEvent extensions (added in F8 migration)
- `seriesId UUID?` — link to `ProjectEventSeries`
- `isGeneratedOccurrence boolean` — true for auto-materialized occurrences
- `externalCalendarRef text?` — provider event ID for deduplication
- `providerCalendarId text?` — provider calendar ID

#### ProjectCalendarConnection
OAuth connection to an external calendar provider per project.

Key fields: `id`, `orgId`, `projectId`, `provider`, `accountLabel`, `status`, `credentialsRef` (credential-vault reference only), `configJson` (OAuth nonce/metadata only, never raw tokens), `providerCursorJson` (incremental sync cursor), `lastSyncedAt`, `lastError`, `createdBy`.

Indexes: `(projectId, provider)`, `(projectId, status)`.

#### ProjectCalendarSyncRun
Immutable log of each sync attempt.

Key fields: `id`, `connectionId`, `orgId`, `projectId`, `provider`, `syncType`, `status`, `cursorBeforeJson`, `cursorAfterJson`, `summaryJson`, `errorMessage`, `startedAt`, `finishedAt`.

Index: `(connectionId, createdAt DESC)`.

#### ProjectCostEntry
Manual cost ledger entry.

Key fields: `id`, `orgId`, `projectId`, `category`, `title`, `description`, `amount decimal(12,2)`, `currency char(3)`, `occurredAt`, `source`, `createdBy`.

Indexes: `(projectId, occurredAt)`, `(projectId, category, occurredAt)`.

### Design rules
- `ProjectEventSeries` is the recurrence rule; `ProjectEvent` rows are concrete read-model occurrences
- occurrence generation is bounded (90-day window, max 200/pass) and re-run on rule change
- calendar imports normalize into `ProjectEvent` with `source=imported` and `externalCalendarRef` for idempotency
- cost entries are a simple ledger; `spentAmount` in `ProjectFinancialSummary` tracks the manager-maintained figure; ops summary takes `max(spentAmount, ledgerTotal)` as the authoritative number
- all F8 models are org/project scoped and feed dashboard snapshots via the same refresh hook used in F7

---

## 18. MVP project responsibility context

Part 2 adds `ProjectResponsibility` as lightweight internal project context for team setup, dashboard summaries, and Socrates responsibility questions.

Enums:

- `ProjectResponsibilityArea`: `frontend`, `backend`, `api`, `ai`, `design`, `qa`, `docs`, `devops`, `product`, `other`
- `ProjectResponsibilityStatus`: `open`, `in_progress`, `done`, `blocked`
- `ProjectResponsibilitySource`: `manual`, `socrates`

Key fields:

- `orgId`, `projectId` for tenant/project scoping
- optional `memberId` for an internal `ProjectMember`
- optional `assigneeName` for a manual label when the assignee is not yet an internal member
- `title`, `description`, `area`, `status`, `source`
- `createdByUserId`, `updatedByUserId`, `createdAt`, `updatedAt`

Indexes cover org, project/status, project/area, project/member, and project/createdAt.

Design rules:

- At least one of `memberId` or `assigneeName` is required at creation and must remain after updates.
- `memberId` must belong to the same project and be active.
- Deletion is hard delete in Part 2; `responsibility_deleted` audit events preserve the deleted snapshot.
- Responsibility rows feed dashboard snapshots and Socrates retrieval as `project_responsibility` evidence.
- Responsibility rows do not become Product Brain truth, proposals, accepted changes, or requirements automatically.
- This is not a full task-management system; no workflow automation, rollback, or history restore is included in Part 2.

---

## 20. MVP persisted Mermaid diagrams

Part 6 adds persisted Mermaid diagram artifacts and Live Doc section embedding.

Enums:

- `ProjectDiagramType`: `flowchart`, `coding_flow`, `requirement_flow`, `system_process`, `sequence`, `module_dependency`, `architecture`
- `ProjectDiagramSource`: `user_created`, `socrates_generated`
- `ProjectDiagramStatus`: `active`, `deleted`

`ProjectDiagram` key fields:

- `orgId`, `projectId`
- `title`, `description`, `diagramType`, `mermaidSource`
- `source`, `status`
- `linkedDocumentSectionIdsJson`, `linkedBrainNodeIdsJson`, `linkedContextEntryIdsJson`, `linkedArtifactVersionId`
- `createdByUserId`, `updatedByUserId`, `deletedAt`, `deletedByUserId`, `createdAt`, `updatedAt`

Indexes cover org, project/status, project/type, project/source, and project/createdAt.

`LiveDocSectionDiagram` key fields:

- `orgId`, `projectId`, `sectionKey`, `diagramId`, `sortOrder`, `embeddedByUserId`, `embeddedAt`
- unique `(projectId, sectionKey, diagramId)`
- indexes on `(projectId, sectionKey)` and `diagramId`

Design rules:

- Diagrams are internal visual artifacts/evidence. They do not become accepted Product Brain truth automatically.
- Mermaid source is stored, validated, and returned for frontend rendering. The backend does not render Mermaid.
- Deleted diagrams are hidden from list/retrieval and omitted from Live Doc section payloads.
- Source links are service-validated to the same project; wrong-project document sections, brain nodes, manual context entries, and artifact versions are rejected. Generation may reference at most one `artifact_version` because the MVP model stores one `linkedArtifactVersionId`.
- Socrates citations/open targets use `project_diagram`.

---

## 21. MVP coding requirements extraction

Part 7 adds persisted engineering requirements as derived internal evidence.

Artifact:

- `ArtifactType.engineering_requirements`
- full structured payload stored in `ArtifactVersion.payloadJson`
- latest accepted version is current; prior accepted versions are superseded and remain history

`ProjectCodingRequirements` key fields:

- `orgId`, `projectId`
- `artifactVersionId`
- optional `mermaidDiagramId`
- `generatedByUserId`, `createdAt`, `updatedAt`

Indexes cover org, project/createdAt, project/artifactVersion, and project/diagram.

Design rules:

- Coding requirements are derived engineering artifacts, not accepted Product Brain truth.
- Output is evidence-backed and separates assumptions/unknowns from facts.
- Citations/openTargets are validated against the evidence pack and project-scoped backend objects.
- Main coding flowchart Mermaid must be safe `flowchart TD` or `flowchart LR`.
- If `saveFlowchart=true`, the flowchart is persisted as `ProjectDiagram.diagramType=coding_flow` linked to the engineering requirements artifact.
- Live Doc uses read-only derived sections and does not rewrite accepted Live Doc text.
- Socrates citations/open targets use `coding_requirements`; client-safe contexts block them.

## Agent Context Pack Step 1

Feature 11 Step 1 adds project-scoped Agent Context Packs. Packs are derived, citation-backed, token-estimated artifacts available through `/v1/projects/:projectId/agent-context-packs`; they can be created, listed, viewed, refreshed, archived, and soft-deleted. Feature 11 Step 2 exports existing packs as copy-friendly Markdown, Claude, Codex, Cursor, AGENTS.md, JSON, GitHub issue brief content. Exports do not execute agents, create MCP tools, store agent runs, call GitHub APIs, mutate Product Brain or Live Doc truth, accept/reject proposals, or rewrite original PRD/SRS bytes. In `mvp-v0`, communication evidence defaults to manual import, Fireflies, Slack, ClickUp, Granola, and Microsoft Teams; disabled providers are filtered again at export time. See `docs/AGENT_CONTEXT_LAYER.md`.

Feature 11 Step 3 adds `agent_runs` plus lifecycle enums. Rows are org/project scoped, optionally link to `AgentContextPack`, optionally store stateless export metadata, and keep prompt hashes, agent/provider metadata, task type/status, output summaries, engineering links, tests/docs/risks/follow-ups, human review result, warnings, limitations, retrieval summary, and `agent_run` citation/open-target JSON. The table is append/audit friendly and uses soft lifecycle states (`archived`, `deleted`). It does not write Product Brain, Live Doc, source documents, proposals, or external repositories.
## Feature 11 Step 4: MVP MCP Tokens

`mcp_tokens` stores only MCP token metadata and a one-way `token_hash`; raw `mcp_...` token secrets are returned only once at creation and are never persisted. Rows are organization scoped and creator scoped, with explicit project scope stored in `allowed_project_ids_json` and tool allowlist stored in `allowed_tools_json`.

The Step 4 migration is additive: it adds `McpTokenMode`, `McpTokenStatus`, `mcp_tokens`, and supporting indexes. It does not modify or drop existing Product Brain, Live Doc, Agent Context, Agent Run, communication, audit, auth, or project tables. MCP invocation history uses existing `audit_events`.

MVP MCP token modes are `local_dev` and `team_internal`; `client_safe_future` is rejected in MVP. Statuses are `active`, `revoked`, and `expired`. Controlled writes are disabled by default and can only record Agent Run Memory evidence when explicitly enabled by env and token policy.
## Agent Quality Reviews

`agent_quality_reviews` stores Step 5 MVP review reports. The table is additive, project/org scoped, and linked optionally to a context pack and agent run. Queryable fields include review type, status, score label, recommendation, needs-follow-up, severity counts, created timestamps, and archive/delete timestamps. JSON fields hold matched/missing requirements, hallucinated assumptions, drift findings, MVP-mode violations, risk/test/docs gaps, open questions, carry-forward notes, citations/openTargets, limitations, warnings, and fallback metadata.

Socrates citation/open-target enums include `agent_quality_review` so review reports are navigable. These rows are review evidence, not accepted Product Brain truth.

## Communication-Led Live Doc Review Flow

Communication-derived product changes are reviewable Live Doc markers, not automatic truth. When an MVP-enabled communication path (`manual_import`, `fireflies_ai`, `slack`, `clickup`, or `granola`) produces a strong requirement or decision change, the backend creates or updates a `spec_change_proposal` linked to the exact PRD/SRS-backed `document_section`, affected brain nodes, and source message/thread/transcript/task evidence. `GET /v1/projects/:projectId/live-doc/current` exposes pending internal markers on the mapped `doc:<documentSectionId>` Live Doc section without changing `originalText`, `currentText`, or `effectiveText`.

Managers, or active project members explicitly delegated truth-approval authority by a manager through `/v1/projects/:projectId/truth-approvers`, can accept or reject these review items. MVP equal project access still does not make every member an authority for Product Brain truth acceptance. Live Doc review routes delegate to the existing change proposal pipeline: `GET /v1/projects/:projectId/live-doc/review-items`, `GET /v1/projects/:projectId/live-doc/sections/:sectionKey/review-items`, `POST /v1/projects/:projectId/live-doc/review-items/:proposalId/accept`, and `POST /v1/projects/:projectId/live-doc/review-items/:proposalId/reject`.

Accepted proposals update Product Brain/current truth through the accepted-change pipeline and appear as accepted Live Doc overlay markers. Pending proposals remain internal review markers and rejected/superseded proposals do not affect current truth. The original uploaded/generated PRD/SRS bytes and parsed source text remain immutable provenance; Socrates must distinguish current-truth answers from provenance/origin answers and cite backend-provided proposals, document sections, messages, threads, and brain nodes. Slack, ClickUp, Granola, and Microsoft Teams are read-first MVP evidence providers; Gmail/Outlook/WhatsApp integrations remain hidden/disabled in MVP unless future flags explicitly enable them.

## Feature 12 Step 1: MVP Product Brain Agent Files

`agent_markdown_file_sets` stores the configured MVP file set for a project/repo/branch profile. `agent_markdown_files` stores the seven default file definitions and any future custom file metadata. `agent_markdown_file_versions` stores generated Markdown content, content hash, Product Brain/Live Doc/document/artifact/context-pack/run/review cutoff metadata, citations/openTargets, limitations, warnings, and stale reasons. `agent_markdown_sync_runs` is a foundation/status table for preview/generate activity only; Step 1 does not perform repo sync.

The migration is additive and does not alter Product Brain, Live Doc, documents, communications, Agent Context, MCP, auth, membership, or proposal tables. Agent files are derived projections and cannot mutate accepted truth. The tables store no GitHub tokens, provider credentials, OAuth tokens, raw MCP tokens, raw secrets, or long-lived signed URLs. In MVP mode, default source selection includes manual import, Fireflies, Slack, ClickUp, Granola, and Microsoft Teams evidence and excludes Gmail/Outlook/WhatsApp provider evidence unless MVP flags explicitly enable it.

## Feature 13 Part 1: GitHub Integration Foundation

Feature 13 Part 1 adds additive tables for read-first GitHub App installation and engineering evidence: `github_installations`, `github_repositories`, `github_repository_project_links`, `github_user_links`, `github_webhook_events`, `github_sync_runs`, and `github_engineering_evidence`. The tables are org/project scoped where applicable, link repositories to projects explicitly, store sync/webhook/evidence metadata, and keep optional GitHub user identity mapping separate from app installation access.

## Feature 13 Part 2: MVP Engineering Evidence Models

Feature 13 Part 2 adds additive provider-neutral tables: `engineering_evidence_items`, `engineering_evidence_refresh_runs`, and `engineering_evidence_manual_entries`.

`engineering_evidence_items` stores read-first project-scoped evidence from Part 1 GitHub records, Agent Run Memory, backend route registry metadata, and manual registry entries. Queryable fields include provider, source type/subtype, repository link, repository owner/name, branch, SHA, PR number, file path, line range, route method/path, environment, GitHub actor identity, mapped Orchestra user, status, confidence, severity, source URL, provider raw ID, normalized title/summary, citations, openTargets, metadata, timestamps, and archive marker.

`engineering_evidence_refresh_runs` records refresh status, source types, counts, warnings, and errors. `engineering_evidence_manual_entries` stores internal manual engineering notes for Mock vs Real, Integration Seams, Branch & Deploy Truth, TODO/FIXME, and general evidence.

The migration is additive and does not change Product Brain, Live Doc, documents, communications, Agent Context, Agent Files, MCP, auth, membership, proposal, or GitHub Part 1 tables. It stores no raw GitHub tokens, GitHub private keys, webhook secrets, OAuth secrets, provider credentials, raw MCP tokens, raw `.env` values, or full unbounded repository contents.

The tables do not store raw GitHub tokens, private keys, webhook secrets, OAuth secrets, provider credentials, MCP tokens, raw repository contents, or unbounded webhook payloads. GitHub rows are engineering evidence and cannot mutate Product Brain, Live Doc, accepted decisions, accepted changes, proposals, or source documents.

## Feature 13 Part 3: MVP FDE Readiness Intelligence Models

Feature 13 Part 3 adds additive read-model tables: `fde_readiness_runs`, `fde_readiness_findings`, `fde_rationale_traces`, `fde_rationale_trace_hops`, and `fde_decision_engineering_links`.

`fde_readiness_findings` stores Conflict Radar, Safe-to-Touch, Duplicate Work, and Live Working Map signals with project/org scope, target kind/ref, status, severity, confidence, reasons, affected entities, evidence IDs, citations, openTargets, warnings, limitations, and archive/dismiss markers. Findings are operational warnings, not Product Brain truth.

`fde_rationale_traces` and `fde_rationale_trace_hops` store trace anchors and ordered provenance hops. Hop confidence labels distinguish exact links, manual links, strong/weak semantic evidence, and unverified evidence. Weak traces remain partial or possible related rationale.

`fde_decision_engineering_links` links existing accepted `decision_records` to engineering targets such as files, routes, PRs, branches, Product Brain nodes, Live Doc sections, agent runs, or manual links. It does not create accepted decisions.

The migration is additive and does not alter Product Brain, Live Doc, communications, source documents, accepted changes, accepted decisions, proposals, GitHub Part 1, or Engineering Evidence Part 2 tables. It stores no raw tokens, private keys, webhook secrets, OAuth secrets, provider credentials, raw MCP tokens, raw `.env` values, or full repository contents.
