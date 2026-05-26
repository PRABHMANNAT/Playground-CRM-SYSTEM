# Orchestra Schema Source of Truth

Generated: 2026-05-24

Git commit: 8fb6f6c

This document is generated from runtime repository sources. The actual code, Prisma schema, migrations, and Zod schemas remain authoritative. If this file drifts, update `scripts/docs/generate-schema-md.ts` and regenerate it instead of hand-editing stale examples.

Source files used:

- `docs/EVALS.md`
- `docs/SOCRATES_RAG_SPEC.md`
- `docs/evals/README.md`
- `docs/fixtures/evals/golden_projects/ai_chatbot_product/accepted_proposals.json`
- `docs/fixtures/evals/golden_projects/ai_chatbot_product/brain_graph.json`
- `docs/fixtures/evals/golden_projects/ai_chatbot_product/communications.json`
- `docs/fixtures/evals/golden_projects/ai_chatbot_product/dashboard_snapshot.json`
- `docs/fixtures/evals/golden_projects/ai_chatbot_product/decisions.json`
- `docs/fixtures/evals/golden_projects/ai_chatbot_product/expected_message_intelligence.jsonl`
- `docs/fixtures/evals/golden_projects/ai_chatbot_product/expected_socrates.jsonl`
- `docs/fixtures/evals/golden_projects/ai_chatbot_product/fixture.json`
- `docs/fixtures/evals/golden_projects/ai_chatbot_product/prd.md`
- `docs/fixtures/evals/golden_projects/ai_chatbot_product/product_brain.json`
- `docs/fixtures/evals/golden_projects/ai_chatbot_product/rejected_proposals.json`
- `docs/fixtures/evals/golden_projects/ai_chatbot_product/srs.md`
- `docs/fixtures/evals/golden_projects/ai_chatbot_product/supporting_docs.json`
- `docs/fixtures/evals/golden_projects/ai_chatbot_product/viewer_sections.json`
- `docs/fixtures/evals/golden_projects/fintech_onboarding_app/accepted_proposals.json`
- `docs/fixtures/evals/golden_projects/fintech_onboarding_app/brain_graph.json`
- `docs/fixtures/evals/golden_projects/fintech_onboarding_app/communications.json`
- `docs/fixtures/evals/golden_projects/fintech_onboarding_app/dashboard_snapshot.json`
- `docs/fixtures/evals/golden_projects/fintech_onboarding_app/decisions.json`
- `docs/fixtures/evals/golden_projects/fintech_onboarding_app/expected_message_intelligence.jsonl`
- `docs/fixtures/evals/golden_projects/fintech_onboarding_app/expected_socrates.jsonl`
- `docs/fixtures/evals/golden_projects/fintech_onboarding_app/fixture.json`
- `docs/fixtures/evals/golden_projects/fintech_onboarding_app/prd.md`
- `docs/fixtures/evals/golden_projects/fintech_onboarding_app/product_brain.json`
- `docs/fixtures/evals/golden_projects/fintech_onboarding_app/rejected_proposals.json`
- `docs/fixtures/evals/golden_projects/fintech_onboarding_app/srs.md`
- `docs/fixtures/evals/golden_projects/fintech_onboarding_app/supporting_docs.json`
- `docs/fixtures/evals/golden_projects/fintech_onboarding_app/viewer_sections.json`
- `docs/fixtures/evals/golden_projects/logistics_dispatch_app/accepted_proposals.json`
- `docs/fixtures/evals/golden_projects/logistics_dispatch_app/brain_graph.json`
- `docs/fixtures/evals/golden_projects/logistics_dispatch_app/communications.json`
- `docs/fixtures/evals/golden_projects/logistics_dispatch_app/dashboard_snapshot.json`
- `docs/fixtures/evals/golden_projects/logistics_dispatch_app/decisions.json`
- `docs/fixtures/evals/golden_projects/logistics_dispatch_app/expected_message_intelligence.jsonl`
- `docs/fixtures/evals/golden_projects/logistics_dispatch_app/expected_socrates.jsonl`
- `docs/fixtures/evals/golden_projects/logistics_dispatch_app/fixture.json`
- `docs/fixtures/evals/golden_projects/logistics_dispatch_app/prd.md`
- `docs/fixtures/evals/golden_projects/logistics_dispatch_app/product_brain.json`
- `docs/fixtures/evals/golden_projects/logistics_dispatch_app/rejected_proposals.json`
- `docs/fixtures/evals/golden_projects/logistics_dispatch_app/srs.md`
- `docs/fixtures/evals/golden_projects/logistics_dispatch_app/supporting_docs.json`
- `docs/fixtures/evals/golden_projects/logistics_dispatch_app/viewer_sections.json`
- `docs/fixtures/evals/golden_projects/marketplace_mvp/accepted_proposals.json`
- `docs/fixtures/evals/golden_projects/marketplace_mvp/brain_graph.json`
- `docs/fixtures/evals/golden_projects/marketplace_mvp/communications.json`
- `docs/fixtures/evals/golden_projects/marketplace_mvp/dashboard_snapshot.json`
- `docs/fixtures/evals/golden_projects/marketplace_mvp/decisions.json`
- `docs/fixtures/evals/golden_projects/marketplace_mvp/expected_message_intelligence.jsonl`
- `docs/fixtures/evals/golden_projects/marketplace_mvp/expected_socrates.jsonl`
- `docs/fixtures/evals/golden_projects/marketplace_mvp/fixture.json`
- `docs/fixtures/evals/golden_projects/marketplace_mvp/prd.md`
- `docs/fixtures/evals/golden_projects/marketplace_mvp/product_brain.json`
- `docs/fixtures/evals/golden_projects/marketplace_mvp/rejected_proposals.json`
- `docs/fixtures/evals/golden_projects/marketplace_mvp/srs.md`
- `docs/fixtures/evals/golden_projects/marketplace_mvp/supporting_docs.json`
- `docs/fixtures/evals/golden_projects/marketplace_mvp/viewer_sections.json`
- `docs/fixtures/evals/golden_projects/saas_admin_dashboard/accepted_proposals.json`
- `docs/fixtures/evals/golden_projects/saas_admin_dashboard/brain_graph.json`
- `docs/fixtures/evals/golden_projects/saas_admin_dashboard/communications.json`
- `docs/fixtures/evals/golden_projects/saas_admin_dashboard/dashboard_snapshot.json`
- `docs/fixtures/evals/golden_projects/saas_admin_dashboard/decisions.json`
- `docs/fixtures/evals/golden_projects/saas_admin_dashboard/expected_message_intelligence.jsonl`
- `docs/fixtures/evals/golden_projects/saas_admin_dashboard/expected_socrates.jsonl`
- `docs/fixtures/evals/golden_projects/saas_admin_dashboard/fixture.json`
- `docs/fixtures/evals/golden_projects/saas_admin_dashboard/prd.md`
- `docs/fixtures/evals/golden_projects/saas_admin_dashboard/product_brain.json`
- `docs/fixtures/evals/golden_projects/saas_admin_dashboard/rejected_proposals.json`
- `docs/fixtures/evals/golden_projects/saas_admin_dashboard/srs.md`
- `docs/fixtures/evals/golden_projects/saas_admin_dashboard/supporting_docs.json`
- `docs/fixtures/evals/golden_projects/saas_admin_dashboard/viewer_sections.json`
- `evals/helpers/case-bank.ts`
- `evals/helpers/fixture-world.ts`
- `evals/helpers/gates.ts`
- `evals/helpers/io.ts`
- `evals/helpers/report.ts`
- `evals/helpers/schemas.ts`
- `evals/helpers/scoring/messages.ts`
- `evals/helpers/scoring/socrates.ts`
- `evals/helpers/types.ts`
- `prisma/migrations/0001_init/migration.sql`
- `prisma/migrations/0002_socrates_and_dashboard/migration.sql`
- `prisma/migrations/0003_socrates_perf_indexes/migration.sql`
- `prisma/migrations/0004_socrates_hardening/migration.sql`
- `prisma/migrations/0005_communication_embeddings/migration.sql`
- `prisma/migrations/0006_live_doc_viewer_read_model_indexes/migration.sql`
- `prisma/migrations/0007_dashboard_snapshot_project_index/migration.sql`
- `prisma/migrations/0008_communication_layer_c1/migration.sql`
- `prisma/migrations/0009_communication_layer_c2/migration.sql`
- `prisma/migrations/0010_client_portal/migration.sql`
- `prisma/migrations/0011_live_doc_surface/migration.sql`
- `prisma/migrations/0012_feature7_project_ops/migration.sql`
- `prisma/migrations/0013_feature8_project_ops_automation/migration.sql`
- `prisma/migrations/0014_part3_socrates_answer_payload/migration.sql`
- `prisma/migrations/0015_fireflies_ai_provider/migration.sql`
- `prisma/migrations/0016_enterprise_audit_indexes/migration.sql`
- `prisma/migrations/0017_mvp_project_responsibilities/migration.sql`
- `prisma/migrations/0018_mvp_manual_context/migration.sql`
- `prisma/migrations/0019_mvp_image_context_attachments/migration.sql`
- `prisma/migrations/0020_mvp_project_diagrams/migration.sql`
- `prisma/migrations/0021_mvp_coding_requirements/migration.sql`
- `prisma/migrations/0022_mvp_socrates_actions/migration.sql`
- `prisma/migrations/0023_mvp_socrates_project_event_open_targets/migration.sql`
- `prisma/migrations/0024_socrates_action_applying_status/migration.sql`
- `prisma/migrations/0025_agent_context_pack_step1/migration.sql`
- `prisma/migrations/0026_agent_run_memory_step3/migration.sql`
- `prisma/migrations/0027_orchestra_mcp_step4/migration.sql`
- `prisma/migrations/0028_agent_quality_drift_step5/migration.sql`
- `prisma/migrations/0029_product_brain_agent_files_step1/migration.sql`
- `prisma/migrations/0030_product_brain_agent_files_step2/migration.sql`
- `prisma/migrations/0031_product_brain_agent_files_step3/migration.sql`
- `prisma/migrations/0032_mvp_prd_backed_live_doc_source/migration.sql`
- `prisma/migrations/0033_mvp_truth_approver_members/migration.sql`
- `prisma/migrations/0034_mvp_github_integration_foundation/migration.sql`
- `prisma/migrations/0035_mvp_engineering_evidence_index/migration.sql`
- `prisma/migrations/0036_mvp_fde_readiness_intelligence/migration.sql`
- `prisma/schema.prisma`
- `src/app/build-app.ts`
- `src/config/env.ts`
- `src/lib/ai-ops/ai-ops-schemas.ts`
- `src/lib/communications/credential-vault.ts`
- `src/lib/communications/html-to-text.ts`
- `src/lib/communications/idempotency.ts`
- `src/lib/communications/message-contextualize.ts`
- `src/lib/communications/microsoft-graph.ts`
- `src/lib/communications/oauth-state.ts`
- `src/lib/communications/provider-http.ts`
- `src/lib/communications/provider-normalized-types.ts`
- `src/lib/communications/provider-types.ts`
- `src/lib/communications/sync-cursors.ts`
- `src/lib/communications/webhook-verification.ts`
- `src/lib/jobs/handlers.ts`
- `src/lib/jobs/keys.ts`
- `src/lib/jobs/policy.ts`
- `src/lib/jobs/queue.ts`
- `src/lib/jobs/types.ts`
- `src/lib/retrieval/brain-evidence.ts`
- `src/lib/retrieval/chunking.ts`
- `src/lib/retrieval/cohere-reranker.ts`
- `src/lib/retrieval/contextualize.ts`
- `src/lib/retrieval/domains.ts`
- `src/lib/retrieval/evidence-pack.ts`
- `src/lib/retrieval/graph-expansion.ts`
- `src/lib/retrieval/hard-query.ts`
- `src/lib/retrieval/hybrid.ts`
- `src/lib/retrieval/intent.ts`
- `src/lib/retrieval/lexical.ts`
- `src/lib/retrieval/llm-reranker.ts`
- `src/lib/retrieval/planner.ts`
- `src/lib/retrieval/rerank-provider.ts`
- `src/lib/retrieval/rerank.ts`
- `src/lib/retrieval/types.ts`
- `src/lib/retrieval/vector.ts`
- `src/modules/agent-context/routes.ts`
- `src/modules/agent-context/schemas.ts`
- `src/modules/agent-files/routes.ts`
- `src/modules/agent-files/schemas.ts`
- `src/modules/auth/routes.ts`
- `src/modules/brain/routes.ts`
- `src/modules/brain/schemas.ts`
- `src/modules/changes/routes.ts`
- `src/modules/changes/schemas.ts`
- `src/modules/client-view/client-view.routes.ts`
- `src/modules/client-view/client-view.schemas.ts`
- `src/modules/coding-requirements/routes.ts`
- `src/modules/coding-requirements/schemas.ts`
- `src/modules/communications/authz.ts`
- `src/modules/communications/communication-proposals.service.ts`
- `src/modules/communications/communication-truth-policy.ts`
- `src/modules/communications/communications.routes.ts`
- `src/modules/communications/communications.service.ts`
- `src/modules/communications/connectors.service.ts`
- `src/modules/communications/impact-resolver.service.ts`
- `src/modules/communications/insight-classifier.prompt.ts`
- `src/modules/communications/message-indexing.service.ts`
- `src/modules/communications/message-ingestion.service.ts`
- `src/modules/communications/message-insights.service.ts`
- `src/modules/communications/message-normalizer.service.ts`
- `src/modules/communications/provider-readiness.ts`
- `src/modules/communications/providers/fireflies.provider.ts`
- `src/modules/communications/providers/gmail.provider.ts`
- `src/modules/communications/providers/manual.provider.ts`
- `src/modules/communications/providers/outlook.provider.ts`
- `src/modules/communications/providers/provider.interface.ts`
- `src/modules/communications/providers/slack.provider.ts`
- `src/modules/communications/providers/teams.provider.ts`
- `src/modules/communications/providers/whatsapp-business.provider.ts`
- `src/modules/communications/redaction.ts`
- `src/modules/communications/schemas.ts`
- `src/modules/communications/sync.service.ts`
- `src/modules/communications/thread-insights.service.ts`
- `src/modules/communications/timeline.service.ts`
- `src/modules/dashboard/routes.ts`
- `src/modules/dashboard/schemas.ts`
- `src/modules/diagrams/routes.ts`
- `src/modules/diagrams/schemas.ts`
- `src/modules/documents/routes.ts`
- `src/modules/documents/schemas.ts`
- `src/modules/engineering-evidence/routes.ts`
- `src/modules/engineering-evidence/schemas.ts`
- `src/modules/fde-readiness/routes.ts`
- `src/modules/fde-readiness/schemas.ts`
- `src/modules/github/routes.ts`
- `src/modules/github/schemas.ts`
- `src/modules/live-doc/routes.ts`
- `src/modules/live-doc/schemas.ts`
- `src/modules/mcp/routes.ts`
- `src/modules/mcp/schemas.ts`
- `src/modules/project-ops/authz.ts`
- `src/modules/project-ops/calendar-connections.service.ts`
- `src/modules/project-ops/cost-entries.service.ts`
- `src/modules/project-ops/read-models.ts`
- `src/modules/project-ops/recurring.service.ts`
- `src/modules/project-ops/rollups.service.ts`
- `src/modules/project-ops/routes.ts`
- `src/modules/project-ops/schemas.ts`
- `src/modules/project-ops/service.ts`
- `src/modules/projects/context.routes.ts`
- `src/modules/projects/context.schemas.ts`
- `src/modules/projects/responsibilities.routes.ts`
- `src/modules/projects/responsibilities.schemas.ts`
- `src/modules/projects/routes.ts`
- `src/modules/socrates/actions.routes.ts`
- `src/modules/socrates/actions.schemas.ts`
- `src/modules/socrates/actions.service.ts`
- `src/modules/socrates/answer-finalizer.ts`
- `src/modules/socrates/evidence.ts`
- `src/modules/socrates/index.ts`
- `src/modules/socrates/prompts.ts`
- `src/modules/socrates/retrieval-confidence.ts`
- `src/modules/socrates/routes.ts`
- `src/modules/socrates/schemas.ts`
- `src/modules/socrates/service.ts`
- `src/modules/socrates/validation.ts`


## 1. Database Schema Source Of Truth

Primary source: `prisma/schema.prisma`.

Prisma model count: 82

Prisma enum count: 98

Migration count: 36

All primary identifiers in the current Prisma schema are UUID-based where model IDs use `@default(uuid()) @db.Uuid`. Older non-UUID examples formerly in `docs/schema.md` are not runtime source of truth.

### Prisma camelCase vs database snake_case

Prisma code uses camelCase model fields. The physical Postgres schema uses mapped snake_case columns through `@map` and mapped table names through `@@map`. Frontend consumers should use API response names, not raw database columns. DB owners should use the mapped table and column names shown below and in the migrations.


## 2. Prisma Models

Each model below includes the exact Prisma block plus generated field metadata. Relation rows are included because Prisma relation fields are part of the runtime data model even when they do not map to a physical column.


### Organization

DB table: `organizations`

Primary key: `id`

```prisma
model Organization {
  id        String    @id @default(uuid()) @db.Uuid
  name      String
  slug      String    @unique
  createdAt DateTime  @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt DateTime  @updatedAt @map("updated_at") @db.Timestamptz(6)
  users             User[]
  projects          Project[]
  tokens            RefreshToken[]
  audits            AuditEvent[]
  dashboardSnapshots DashboardSnapshot[]
  oauthStates       OAuthState[]
  clientShares      ProjectClientShare[]
  projectEvents          ProjectEvent[]
  projectDeadlines       ProjectDeadline[]
  projectFinancials      ProjectFinancialSummary[]
  projectSubscriptions   ProjectSubscription[]
  projectEventSeries     ProjectEventSeries[]
  calendarConnections    ProjectCalendarConnection[]
  calendarSyncRuns       ProjectCalendarSyncRun[]
  projectCostEntries     ProjectCostEntry[]
  liveDocSources         ProjectLiveDocSource[]
  projectResponsibilities ProjectResponsibility[]
  projectContextEntries   ProjectContextEntry[]
  projectContextChunks    ProjectContextChunk[]
  projectContextAttachments ProjectContextAttachment[]
  projectDiagrams         ProjectDiagram[]
  liveDocSectionDiagrams  LiveDocSectionDiagram[]
  projectCodingRequirements ProjectCodingRequirements[]
  socratesActions       SocratesAction[]
  githubInstallations    GitHubInstallation[]
  githubRepositories     GitHubRepository[]
  githubRepositoryLinks  GitHubRepositoryProjectLink[]
  githubUserLinks        GitHubUserLink[]
  githubWebhookEvents    GitHubWebhookEvent[]
  githubSyncRuns         GitHubSyncRun[]
  githubEvidenceItems    GitHubEngineeringEvidence[]
  engineeringEvidenceItems EngineeringEvidenceItem[]
  engineeringEvidenceRefreshRuns EngineeringEvidenceRefreshRun[]
  engineeringEvidenceManualEntries EngineeringEvidenceManualEntry[]
  fdeReadinessFindings FdeReadinessFinding[]
  fdeReadinessRuns FdeReadinessRun[]
  fdeRationaleTraces FdeRationaleTrace[]
  fdeDecisionEngineeringLinks FdeDecisionEngineeringLink[]

  @@map("organizations")
}
```

| Prisma field | DB column | Type | Optional | List | Default | DB type | Relation | Attributes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| id | id | String | no | no | @default(uuid()) | @db.Uuid | - | @id @default(uuid()) @db.Uuid |
| name | name | String | no | no | - | - | - | - |
| slug | slug | String | no | no | - | - | - | @unique |
| createdAt | created_at | DateTime | no | no | @default(now()) | @db.Timestamptz(6) | - | @default(now()) @map("created_at") @db.Timestamptz(6) |
| updatedAt | updated_at | DateTime | no | no | - | @db.Timestamptz(6) | - | @updatedAt @map("updated_at") @db.Timestamptz(6) |
| users | users | User[] | no | yes | - | - | User | - |
| projects | projects | Project[] | no | yes | - | - | Project | - |
| tokens | tokens | RefreshToken[] | no | yes | - | - | RefreshToken | - |
| audits | audits | AuditEvent[] | no | yes | - | - | AuditEvent | - |
| dashboardSnapshots | dashboardSnapshots | DashboardSnapshot[] | no | yes | - | - | DashboardSnapshot | - |
| oauthStates | oauthStates | OAuthState[] | no | yes | - | - | OAuthState | - |
| clientShares | clientShares | ProjectClientShare[] | no | yes | - | - | ProjectClientShare | - |
| projectEvents | projectEvents | ProjectEvent[] | no | yes | - | - | ProjectEvent | - |
| projectDeadlines | projectDeadlines | ProjectDeadline[] | no | yes | - | - | ProjectDeadline | - |
| projectFinancials | projectFinancials | ProjectFinancialSummary[] | no | yes | - | - | ProjectFinancialSummary | - |
| projectSubscriptions | projectSubscriptions | ProjectSubscription[] | no | yes | - | - | ProjectSubscription | - |
| projectEventSeries | projectEventSeries | ProjectEventSeries[] | no | yes | - | - | ProjectEventSeries | - |
| calendarConnections | calendarConnections | ProjectCalendarConnection[] | no | yes | - | - | ProjectCalendarConnection | - |
| calendarSyncRuns | calendarSyncRuns | ProjectCalendarSyncRun[] | no | yes | - | - | ProjectCalendarSyncRun | - |
| projectCostEntries | projectCostEntries | ProjectCostEntry[] | no | yes | - | - | ProjectCostEntry | - |
| liveDocSources | liveDocSources | ProjectLiveDocSource[] | no | yes | - | - | ProjectLiveDocSource | - |
| projectResponsibilities | projectResponsibilities | ProjectResponsibility[] | no | yes | - | - | ProjectResponsibility | - |
| projectContextEntries | projectContextEntries | ProjectContextEntry[] | no | yes | - | - | ProjectContextEntry | - |
| projectContextChunks | projectContextChunks | ProjectContextChunk[] | no | yes | - | - | ProjectContextChunk | - |
| projectContextAttachments | projectContextAttachments | ProjectContextAttachment[] | no | yes | - | - | ProjectContextAttachment | - |
| projectDiagrams | projectDiagrams | ProjectDiagram[] | no | yes | - | - | ProjectDiagram | - |
| liveDocSectionDiagrams | liveDocSectionDiagrams | LiveDocSectionDiagram[] | no | yes | - | - | LiveDocSectionDiagram | - |
| projectCodingRequirements | projectCodingRequirements | ProjectCodingRequirements[] | no | yes | - | - | ProjectCodingRequirements | - |
| socratesActions | socratesActions | SocratesAction[] | no | yes | - | - | SocratesAction | - |
| githubInstallations | githubInstallations | GitHubInstallation[] | no | yes | - | - | GitHubInstallation | - |
| githubRepositories | githubRepositories | GitHubRepository[] | no | yes | - | - | GitHubRepository | - |
| githubRepositoryLinks | githubRepositoryLinks | GitHubRepositoryProjectLink[] | no | yes | - | - | GitHubRepositoryProjectLink | - |
| githubUserLinks | githubUserLinks | GitHubUserLink[] | no | yes | - | - | GitHubUserLink | - |
| githubWebhookEvents | githubWebhookEvents | GitHubWebhookEvent[] | no | yes | - | - | GitHubWebhookEvent | - |
| githubSyncRuns | githubSyncRuns | GitHubSyncRun[] | no | yes | - | - | GitHubSyncRun | - |
| githubEvidenceItems | githubEvidenceItems | GitHubEngineeringEvidence[] | no | yes | - | - | GitHubEngineeringEvidence | - |
| engineeringEvidenceItems | engineeringEvidenceItems | EngineeringEvidenceItem[] | no | yes | - | - | EngineeringEvidenceItem | - |
| engineeringEvidenceRefreshRuns | engineeringEvidenceRefreshRuns | EngineeringEvidenceRefreshRun[] | no | yes | - | - | EngineeringEvidenceRefreshRun | - |
| engineeringEvidenceManualEntries | engineeringEvidenceManualEntries | EngineeringEvidenceManualEntry[] | no | yes | - | - | EngineeringEvidenceManualEntry | - |
| fdeReadinessFindings | fdeReadinessFindings | FdeReadinessFinding[] | no | yes | - | - | FdeReadinessFinding | - |
| fdeReadinessRuns | fdeReadinessRuns | FdeReadinessRun[] | no | yes | - | - | FdeReadinessRun | - |
| fdeRationaleTraces | fdeRationaleTraces | FdeRationaleTrace[] | no | yes | - | - | FdeRationaleTrace | - |
| fdeDecisionEngineeringLinks | fdeDecisionEngineeringLinks | FdeDecisionEngineeringLink[] | no | yes | - | - | FdeDecisionEngineeringLink | - |

Constraints and mappings:

- `@@map("organizations")`


### User

DB table: `users`

Primary key: `id`

```prisma
model User {
  id                   String                @id @default(uuid()) @db.Uuid
  orgId                String                @map("org_id") @db.Uuid
  email                String
  passwordHash         String?               @map("password_hash")
  displayName          String                @map("display_name")
  jobTitle             String?               @map("job_title")
  globalRole           GlobalRole            @map("global_role")
  workspaceRoleDefault WorkspaceRoleDefault  @map("workspace_role_default")
  isActive             Boolean               @default(true) @map("is_active")
  createdAt            DateTime              @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt            DateTime              @updatedAt @map("updated_at") @db.Timestamptz(6)
  organization         Organization          @relation(fields: [orgId], references: [id])
  refreshTokens        RefreshToken[]
  createdProjects      Project[]             @relation("created_projects")
  memberships          ProjectMember[]
  uploadedDocuments    Document[]            @relation("uploaded_documents")
  uploadedVersions     DocumentVersion[]     @relation("uploaded_versions")
  artifacts            ArtifactVersion[]     @relation("created_artifacts")
  acceptedProposals    SpecChangeProposal[]  @relation("accepted_proposals")
  acceptedDecisions    DecisionRecord[]      @relation("accepted_decisions")
  audits               AuditEvent[]
  socrateSessions      SocratesSession[]     @relation("socrates_sessions")
  createdConnectors    CommunicationConnector[] @relation("created_connectors")
  oauthStates          OAuthState[]          @relation("oauth_actor")
  createdClientShares  ProjectClientShare[]  @relation("client_share_creator")
  liveDocDrafts        LiveDocSectionDraft[] @relation("live_doc_draft_creator")
  liveDocComments      LiveDocComment[]      @relation("live_doc_comment_author")
  liveDocRevisions     LiveDocSectionRevision[] @relation("live_doc_revision_actor")
  liveDocSourcesSet    ProjectLiveDocSource[] @relation("live_doc_source_setter")
  createdProjectEvents       ProjectEvent[]            @relation("created_project_events")
  createdProjectDeadlines    ProjectDeadline[]         @relation("created_project_deadlines")
  updatedProjectFinancials   ProjectFinancialSummary[] @relation("updated_project_financials")
  createdProjectSubscriptions ProjectSubscription[]   @relation("created_project_subscriptions")
  createdEventSeries         ProjectEventSeries[]      @relation("created_event_series")
  createdCalendarConnections ProjectCalendarConnection[] @relation("created_calendar_connections")
  createdCostEntries         ProjectCostEntry[]        @relation("created_cost_entries")
  createdProjectResponsibilities ProjectResponsibility[] @relation("created_project_responsibilities")
  updatedProjectResponsibilities ProjectResponsibility[] @relation("updated_project_responsibilities")
  createdProjectContextEntries ProjectContextEntry[] @relation("created_project_context_entries")
  updatedProjectContextEntries ProjectContextEntry[] @relation("updated_project_context_entries")
  deletedProjectContextEntries ProjectContextEntry[] @relation("deleted_project_context_entries")
  createdProjectContextAttachments ProjectContextAttachment[] @relation("created_project_context_attachments")
  createdProjectDiagrams ProjectDiagram[] @relation("created_project_diagrams")
  updatedProjectDiagrams ProjectDiagram[] @relation("updated_project_diagrams")
  deletedProjectDiagrams ProjectDiagram[] @relation("deleted_project_diagrams")
  embeddedLiveDocSectionDiagrams LiveDocSectionDiagram[] @relation("embedded_live_doc_section_diagrams")
  generatedCodingRequirements ProjectCodingRequirements[] @relation("generated_coding_requirements")
  createdSocratesActions SocratesAction[] @relation("created_socrates_actions")
  appliedSocratesActions SocratesAction[] @relation("applied_socrates_actions")
  rejectedSocratesActions SocratesAction[] @relation("rejected_socrates_actions")
  linkedGitHubRepositories   GitHubRepositoryProjectLink[] @relation("github_repository_linker")
  githubUserLinks            GitHubUserLink[]
  startedGitHubSyncRuns      GitHubSyncRun[]           @relation("github_sync_starter")
  mappedGitHubEvidence       GitHubEngineeringEvidence[] @relation("github_evidence_mapped_user")
  mappedEngineeringEvidence  EngineeringEvidenceItem[] @relation("engineering_evidence_mapped_user")
  createdEngineeringEvidenceManualEntries EngineeringEvidenceManualEntry[] @relation("engineering_evidence_manual_creator")
  createdFdeReadinessFindings FdeReadinessFinding[] @relation("fde_readiness_finding_creator")
  createdFdeReadinessRuns FdeReadinessRun[] @relation("fde_readiness_run_creator")
  createdFdeRationaleTraces FdeRationaleTrace[] @relation("fde_rationale_trace_creator")
  createdFdeDecisionLinks FdeDecisionEngineeringLink[] @relation("fde_decision_link_creator")

  @@unique([orgId, email])
  @@map("users")
}
```

| Prisma field | DB column | Type | Optional | List | Default | DB type | Relation | Attributes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| id | id | String | no | no | @default(uuid()) | @db.Uuid | - | @id @default(uuid()) @db.Uuid |
| orgId | org_id | String | no | no | - | @db.Uuid | - | @map("org_id") @db.Uuid |
| email | email | String | no | no | - | - | - | - |
| passwordHash | password_hash | String? | yes | no | - | - | - | @map("password_hash") |
| displayName | display_name | String | no | no | - | - | - | @map("display_name") |
| jobTitle | job_title | String? | yes | no | - | - | - | @map("job_title") |
| globalRole | global_role | GlobalRole | no | no | - | - | - | @map("global_role") |
| workspaceRoleDefault | workspace_role_default | WorkspaceRoleDefault | no | no | - | - | - | @map("workspace_role_default") |
| isActive | is_active | Boolean | no | no | @default(true) @map("is_active") | - | - | @default(true) @map("is_active") |
| createdAt | created_at | DateTime | no | no | @default(now()) | @db.Timestamptz(6) | - | @default(now()) @map("created_at") @db.Timestamptz(6) |
| updatedAt | updated_at | DateTime | no | no | - | @db.Timestamptz(6) | - | @updatedAt @map("updated_at") @db.Timestamptz(6) |
| organization | organization | Organization | no | no | - | - | @relation(fields: [orgId], references: [id]) | @relation(fields: [orgId], references: [id]) |
| refreshTokens | refreshTokens | RefreshToken[] | no | yes | - | - | RefreshToken | - |
| createdProjects | createdProjects | Project[] | no | yes | - | - | @relation("created_projects") | @relation("created_projects") |
| memberships | memberships | ProjectMember[] | no | yes | - | - | ProjectMember | - |
| uploadedDocuments | uploadedDocuments | Document[] | no | yes | - | - | @relation("uploaded_documents") | @relation("uploaded_documents") |
| uploadedVersions | uploadedVersions | DocumentVersion[] | no | yes | - | - | @relation("uploaded_versions") | @relation("uploaded_versions") |
| artifacts | artifacts | ArtifactVersion[] | no | yes | - | - | @relation("created_artifacts") | @relation("created_artifacts") |
| acceptedProposals | acceptedProposals | SpecChangeProposal[] | no | yes | - | - | @relation("accepted_proposals") | @relation("accepted_proposals") |
| acceptedDecisions | acceptedDecisions | DecisionRecord[] | no | yes | - | - | @relation("accepted_decisions") | @relation("accepted_decisions") |
| audits | audits | AuditEvent[] | no | yes | - | - | AuditEvent | - |
| socrateSessions | socrateSessions | SocratesSession[] | no | yes | - | - | @relation("socrates_sessions") | @relation("socrates_sessions") |
| createdConnectors | createdConnectors | CommunicationConnector[] | no | yes | - | - | @relation("created_connectors") | @relation("created_connectors") |
| oauthStates | oauthStates | OAuthState[] | no | yes | - | - | @relation("oauth_actor") | @relation("oauth_actor") |
| createdClientShares | createdClientShares | ProjectClientShare[] | no | yes | - | - | @relation("client_share_creator") | @relation("client_share_creator") |
| liveDocDrafts | liveDocDrafts | LiveDocSectionDraft[] | no | yes | - | - | @relation("live_doc_draft_creator") | @relation("live_doc_draft_creator") |
| liveDocComments | liveDocComments | LiveDocComment[] | no | yes | - | - | @relation("live_doc_comment_author") | @relation("live_doc_comment_author") |
| liveDocRevisions | liveDocRevisions | LiveDocSectionRevision[] | no | yes | - | - | @relation("live_doc_revision_actor") | @relation("live_doc_revision_actor") |
| liveDocSourcesSet | liveDocSourcesSet | ProjectLiveDocSource[] | no | yes | - | - | @relation("live_doc_source_setter") | @relation("live_doc_source_setter") |
| createdProjectEvents | createdProjectEvents | ProjectEvent[] | no | yes | - | - | @relation("created_project_events") | @relation("created_project_events") |
| createdProjectDeadlines | createdProjectDeadlines | ProjectDeadline[] | no | yes | - | - | @relation("created_project_deadlines") | @relation("created_project_deadlines") |
| updatedProjectFinancials | updatedProjectFinancials | ProjectFinancialSummary[] | no | yes | - | - | @relation("updated_project_financials") | @relation("updated_project_financials") |
| createdProjectSubscriptions | createdProjectSubscriptions | ProjectSubscription[] | no | yes | - | - | @relation("created_project_subscriptions") | @relation("created_project_subscriptions") |
| createdEventSeries | createdEventSeries | ProjectEventSeries[] | no | yes | - | - | @relation("created_event_series") | @relation("created_event_series") |
| createdCalendarConnections | createdCalendarConnections | ProjectCalendarConnection[] | no | yes | - | - | @relation("created_calendar_connections") | @relation("created_calendar_connections") |
| createdCostEntries | createdCostEntries | ProjectCostEntry[] | no | yes | - | - | @relation("created_cost_entries") | @relation("created_cost_entries") |
| createdProjectResponsibilities | createdProjectResponsibilities | ProjectResponsibility[] | no | yes | - | - | @relation("created_project_responsibilities") | @relation("created_project_responsibilities") |
| updatedProjectResponsibilities | updatedProjectResponsibilities | ProjectResponsibility[] | no | yes | - | - | @relation("updated_project_responsibilities") | @relation("updated_project_responsibilities") |
| createdProjectContextEntries | createdProjectContextEntries | ProjectContextEntry[] | no | yes | - | - | @relation("created_project_context_entries") | @relation("created_project_context_entries") |
| updatedProjectContextEntries | updatedProjectContextEntries | ProjectContextEntry[] | no | yes | - | - | @relation("updated_project_context_entries") | @relation("updated_project_context_entries") |
| deletedProjectContextEntries | deletedProjectContextEntries | ProjectContextEntry[] | no | yes | - | - | @relation("deleted_project_context_entries") | @relation("deleted_project_context_entries") |
| createdProjectContextAttachments | createdProjectContextAttachments | ProjectContextAttachment[] | no | yes | - | - | @relation("created_project_context_attachments") | @relation("created_project_context_attachments") |
| createdProjectDiagrams | createdProjectDiagrams | ProjectDiagram[] | no | yes | - | - | @relation("created_project_diagrams") | @relation("created_project_diagrams") |
| updatedProjectDiagrams | updatedProjectDiagrams | ProjectDiagram[] | no | yes | - | - | @relation("updated_project_diagrams") | @relation("updated_project_diagrams") |
| deletedProjectDiagrams | deletedProjectDiagrams | ProjectDiagram[] | no | yes | - | - | @relation("deleted_project_diagrams") | @relation("deleted_project_diagrams") |
| embeddedLiveDocSectionDiagrams | embeddedLiveDocSectionDiagrams | LiveDocSectionDiagram[] | no | yes | - | - | @relation("embedded_live_doc_section_diagrams") | @relation("embedded_live_doc_section_diagrams") |
| generatedCodingRequirements | generatedCodingRequirements | ProjectCodingRequirements[] | no | yes | - | - | @relation("generated_coding_requirements") | @relation("generated_coding_requirements") |
| createdSocratesActions | createdSocratesActions | SocratesAction[] | no | yes | - | - | @relation("created_socrates_actions") | @relation("created_socrates_actions") |
| appliedSocratesActions | appliedSocratesActions | SocratesAction[] | no | yes | - | - | @relation("applied_socrates_actions") | @relation("applied_socrates_actions") |
| rejectedSocratesActions | rejectedSocratesActions | SocratesAction[] | no | yes | - | - | @relation("rejected_socrates_actions") | @relation("rejected_socrates_actions") |
| linkedGitHubRepositories | linkedGitHubRepositories | GitHubRepositoryProjectLink[] | no | yes | - | - | @relation("github_repository_linker") | @relation("github_repository_linker") |
| githubUserLinks | githubUserLinks | GitHubUserLink[] | no | yes | - | - | GitHubUserLink | - |
| startedGitHubSyncRuns | startedGitHubSyncRuns | GitHubSyncRun[] | no | yes | - | - | @relation("github_sync_starter") | @relation("github_sync_starter") |
| mappedGitHubEvidence | mappedGitHubEvidence | GitHubEngineeringEvidence[] | no | yes | - | - | @relation("github_evidence_mapped_user") | @relation("github_evidence_mapped_user") |
| mappedEngineeringEvidence | mappedEngineeringEvidence | EngineeringEvidenceItem[] | no | yes | - | - | @relation("engineering_evidence_mapped_user") | @relation("engineering_evidence_mapped_user") |
| createdEngineeringEvidenceManualEntries | createdEngineeringEvidenceManualEntries | EngineeringEvidenceManualEntry[] | no | yes | - | - | @relation("engineering_evidence_manual_creator") | @relation("engineering_evidence_manual_creator") |
| createdFdeReadinessFindings | createdFdeReadinessFindings | FdeReadinessFinding[] | no | yes | - | - | @relation("fde_readiness_finding_creator") | @relation("fde_readiness_finding_creator") |
| createdFdeReadinessRuns | createdFdeReadinessRuns | FdeReadinessRun[] | no | yes | - | - | @relation("fde_readiness_run_creator") | @relation("fde_readiness_run_creator") |
| createdFdeRationaleTraces | createdFdeRationaleTraces | FdeRationaleTrace[] | no | yes | - | - | @relation("fde_rationale_trace_creator") | @relation("fde_rationale_trace_creator") |
| createdFdeDecisionLinks | createdFdeDecisionLinks | FdeDecisionEngineeringLink[] | no | yes | - | - | @relation("fde_decision_link_creator") | @relation("fde_decision_link_creator") |

Constraints and mappings:

- `@@unique([orgId, email])`
- `@@map("users")`


### RefreshToken

DB table: `refresh_tokens`

Primary key: `id`

```prisma
model RefreshToken {
  id         String       @id @default(uuid()) @db.Uuid
  userId     String       @map("user_id") @db.Uuid
  orgId      String       @map("org_id") @db.Uuid
  tokenHash  String       @unique @map("token_hash")
  expiresAt  DateTime     @map("expires_at") @db.Timestamptz(6)
  revokedAt  DateTime?    @map("revoked_at") @db.Timestamptz(6)
  createdAt  DateTime     @default(now()) @map("created_at") @db.Timestamptz(6)
  user       User         @relation(fields: [userId], references: [id])
  organization Organization @relation(fields: [orgId], references: [id])

  @@map("refresh_tokens")
}
```

| Prisma field | DB column | Type | Optional | List | Default | DB type | Relation | Attributes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| id | id | String | no | no | @default(uuid()) | @db.Uuid | - | @id @default(uuid()) @db.Uuid |
| userId | user_id | String | no | no | - | @db.Uuid | - | @map("user_id") @db.Uuid |
| orgId | org_id | String | no | no | - | @db.Uuid | - | @map("org_id") @db.Uuid |
| tokenHash | token_hash | String | no | no | - | - | - | @unique @map("token_hash") |
| expiresAt | expires_at | DateTime | no | no | - | @db.Timestamptz(6) | - | @map("expires_at") @db.Timestamptz(6) |
| revokedAt | revoked_at | DateTime? | yes | no | - | @db.Timestamptz(6) | - | @map("revoked_at") @db.Timestamptz(6) |
| createdAt | created_at | DateTime | no | no | @default(now()) | @db.Timestamptz(6) | - | @default(now()) @map("created_at") @db.Timestamptz(6) |
| user | user | User | no | no | - | - | @relation(fields: [userId], references: [id]) | @relation(fields: [userId], references: [id]) |
| organization | organization | Organization | no | no | - | - | @relation(fields: [orgId], references: [id]) | @relation(fields: [orgId], references: [id]) |

Constraints and mappings:

- `@@map("refresh_tokens")`


### Project

DB table: `projects`

Primary key: `id`

```prisma
model Project {
  id            String            @id @default(uuid()) @db.Uuid
  orgId         String            @map("org_id") @db.Uuid
  name          String
  slug          String
  description   String?
  status        ProjectStatus
  previewUrl    String?           @map("preview_url")
  createdBy     String            @map("created_by") @db.Uuid
  createdAt     DateTime          @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt     DateTime          @updatedAt @map("updated_at") @db.Timestamptz(6)
  organization  Organization      @relation(fields: [orgId], references: [id])
  creator       User              @relation("created_projects", fields: [createdBy], references: [id])
  members       ProjectMember[]
  documents     Document[]
  documentVersions DocumentVersion[]
  documentSections DocumentSection[]
  documentChunks DocumentChunk[]
  artifacts     ArtifactVersion[]
  brainNodes    BrainNode[]
  brainEdges    BrainEdge[]
  brainSectionLinks BrainSectionLink[]
  changeProposals SpecChangeProposal[]
  changeLinks   SpecChangeLink[]
  decisions     DecisionRecord[]
  auditEvents   AuditEvent[]
  communicationConnectors CommunicationConnector[]
  communicationSyncRuns   CommunicationSyncRun[]
  oauthStates             OAuthState[]
  webhookEvents           ProviderWebhookEvent[]
  threads            CommunicationThread[]
  messages           CommunicationMessage[]
  messageRevisions   CommunicationMessageRevision[]
  attachments        CommunicationAttachment[]
  messageChunks      CommunicationMessageChunk[]
  messageInsights    MessageInsight[]
  threadInsights     ThreadInsight[]
  socrateSessions    SocratesSession[]
  dashboardSnapshots DashboardSnapshot[]
  clientShares       ProjectClientShare[]
  liveDocDrafts      LiveDocSectionDraft[]
  liveDocComments    LiveDocComment[]
  liveDocRevisions   LiveDocSectionRevision[]
  projectEvents        ProjectEvent[]
  projectDeadlines     ProjectDeadline[]
  projectFinancials    ProjectFinancialSummary[]
  projectSubscriptions ProjectSubscription[]
  projectEventSeries   ProjectEventSeries[]
  calendarConnections  ProjectCalendarConnection[]
  calendarSyncRuns     ProjectCalendarSyncRun[]
  projectCostEntries   ProjectCostEntry[]
  liveDocSource        ProjectLiveDocSource?
  responsibilities      ProjectResponsibility[]
  contextEntries        ProjectContextEntry[]
  contextChunks         ProjectContextChunk[]
  contextAttachments    ProjectContextAttachment[]
  diagrams              ProjectDiagram[]
  liveDocSectionDiagrams LiveDocSectionDiagram[]
  codingRequirements    ProjectCodingRequirements[]
  socratesActions       SocratesAction[]
  githubRepositoryLinks GitHubRepositoryProjectLink[]
  githubSyncRuns        GitHubSyncRun[]
  githubEvidenceItems   GitHubEngineeringEvidence[]
  engineeringEvidenceItems EngineeringEvidenceItem[]
  engineeringEvidenceRefreshRuns EngineeringEvidenceRefreshRun[]
  engineeringEvidenceManualEntries EngineeringEvidenceManualEntry[]
  fdeReadinessFindings FdeReadinessFinding[]
  fdeReadinessRuns FdeReadinessRun[]
  fdeRationaleTraces FdeRationaleTrace[]
  fdeDecisionEngineeringLinks FdeDecisionEngineeringLink[]

  @@unique([orgId, slug])
  @@map("projects")
}
```

| Prisma field | DB column | Type | Optional | List | Default | DB type | Relation | Attributes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| id | id | String | no | no | @default(uuid()) | @db.Uuid | - | @id @default(uuid()) @db.Uuid |
| orgId | org_id | String | no | no | - | @db.Uuid | - | @map("org_id") @db.Uuid |
| name | name | String | no | no | - | - | - | - |
| slug | slug | String | no | no | - | - | - | - |
| description | description | String? | yes | no | - | - | - | - |
| status | status | ProjectStatus | no | no | - | - | - | - |
| previewUrl | preview_url | String? | yes | no | - | - | - | @map("preview_url") |
| createdBy | created_by | String | no | no | - | @db.Uuid | - | @map("created_by") @db.Uuid |
| createdAt | created_at | DateTime | no | no | @default(now()) | @db.Timestamptz(6) | - | @default(now()) @map("created_at") @db.Timestamptz(6) |
| updatedAt | updated_at | DateTime | no | no | - | @db.Timestamptz(6) | - | @updatedAt @map("updated_at") @db.Timestamptz(6) |
| organization | organization | Organization | no | no | - | - | @relation(fields: [orgId], references: [id]) | @relation(fields: [orgId], references: [id]) |
| creator | creator | User | no | no | - | - | @relation("created_projects", fields: [createdBy], references: [id]) | @relation("created_projects", fields: [createdBy], references: [id]) |
| members | members | ProjectMember[] | no | yes | - | - | ProjectMember | - |
| documents | documents | Document[] | no | yes | - | - | Document | - |
| documentVersions | documentVersions | DocumentVersion[] | no | yes | - | - | DocumentVersion | - |
| documentSections | documentSections | DocumentSection[] | no | yes | - | - | DocumentSection | - |
| documentChunks | documentChunks | DocumentChunk[] | no | yes | - | - | DocumentChunk | - |
| artifacts | artifacts | ArtifactVersion[] | no | yes | - | - | ArtifactVersion | - |
| brainNodes | brainNodes | BrainNode[] | no | yes | - | - | BrainNode | - |
| brainEdges | brainEdges | BrainEdge[] | no | yes | - | - | BrainEdge | - |
| brainSectionLinks | brainSectionLinks | BrainSectionLink[] | no | yes | - | - | BrainSectionLink | - |
| changeProposals | changeProposals | SpecChangeProposal[] | no | yes | - | - | SpecChangeProposal | - |
| changeLinks | changeLinks | SpecChangeLink[] | no | yes | - | - | SpecChangeLink | - |
| decisions | decisions | DecisionRecord[] | no | yes | - | - | DecisionRecord | - |
| auditEvents | auditEvents | AuditEvent[] | no | yes | - | - | AuditEvent | - |
| communicationConnectors | communicationConnectors | CommunicationConnector[] | no | yes | - | - | CommunicationConnector | - |
| communicationSyncRuns | communicationSyncRuns | CommunicationSyncRun[] | no | yes | - | - | CommunicationSyncRun | - |
| oauthStates | oauthStates | OAuthState[] | no | yes | - | - | OAuthState | - |
| webhookEvents | webhookEvents | ProviderWebhookEvent[] | no | yes | - | - | ProviderWebhookEvent | - |
| threads | threads | CommunicationThread[] | no | yes | - | - | CommunicationThread | - |
| messages | messages | CommunicationMessage[] | no | yes | - | - | CommunicationMessage | - |
| messageRevisions | messageRevisions | CommunicationMessageRevision[] | no | yes | - | - | CommunicationMessageRevision | - |
| attachments | attachments | CommunicationAttachment[] | no | yes | - | - | CommunicationAttachment | - |
| messageChunks | messageChunks | CommunicationMessageChunk[] | no | yes | - | - | CommunicationMessageChunk | - |
| messageInsights | messageInsights | MessageInsight[] | no | yes | - | - | MessageInsight | - |
| threadInsights | threadInsights | ThreadInsight[] | no | yes | - | - | ThreadInsight | - |
| socrateSessions | socrateSessions | SocratesSession[] | no | yes | - | - | SocratesSession | - |
| dashboardSnapshots | dashboardSnapshots | DashboardSnapshot[] | no | yes | - | - | DashboardSnapshot | - |
| clientShares | clientShares | ProjectClientShare[] | no | yes | - | - | ProjectClientShare | - |
| liveDocDrafts | liveDocDrafts | LiveDocSectionDraft[] | no | yes | - | - | LiveDocSectionDraft | - |
| liveDocComments | liveDocComments | LiveDocComment[] | no | yes | - | - | LiveDocComment | - |
| liveDocRevisions | liveDocRevisions | LiveDocSectionRevision[] | no | yes | - | - | LiveDocSectionRevision | - |
| projectEvents | projectEvents | ProjectEvent[] | no | yes | - | - | ProjectEvent | - |
| projectDeadlines | projectDeadlines | ProjectDeadline[] | no | yes | - | - | ProjectDeadline | - |
| projectFinancials | projectFinancials | ProjectFinancialSummary[] | no | yes | - | - | ProjectFinancialSummary | - |
| projectSubscriptions | projectSubscriptions | ProjectSubscription[] | no | yes | - | - | ProjectSubscription | - |
| projectEventSeries | projectEventSeries | ProjectEventSeries[] | no | yes | - | - | ProjectEventSeries | - |
| calendarConnections | calendarConnections | ProjectCalendarConnection[] | no | yes | - | - | ProjectCalendarConnection | - |
| calendarSyncRuns | calendarSyncRuns | ProjectCalendarSyncRun[] | no | yes | - | - | ProjectCalendarSyncRun | - |
| projectCostEntries | projectCostEntries | ProjectCostEntry[] | no | yes | - | - | ProjectCostEntry | - |
| liveDocSource | liveDocSource | ProjectLiveDocSource? | yes | no | - | - | ProjectLiveDocSource | - |
| responsibilities | responsibilities | ProjectResponsibility[] | no | yes | - | - | ProjectResponsibility | - |
| contextEntries | contextEntries | ProjectContextEntry[] | no | yes | - | - | ProjectContextEntry | - |
| contextChunks | contextChunks | ProjectContextChunk[] | no | yes | - | - | ProjectContextChunk | - |
| contextAttachments | contextAttachments | ProjectContextAttachment[] | no | yes | - | - | ProjectContextAttachment | - |
| diagrams | diagrams | ProjectDiagram[] | no | yes | - | - | ProjectDiagram | - |
| liveDocSectionDiagrams | liveDocSectionDiagrams | LiveDocSectionDiagram[] | no | yes | - | - | LiveDocSectionDiagram | - |
| codingRequirements | codingRequirements | ProjectCodingRequirements[] | no | yes | - | - | ProjectCodingRequirements | - |
| socratesActions | socratesActions | SocratesAction[] | no | yes | - | - | SocratesAction | - |
| githubRepositoryLinks | githubRepositoryLinks | GitHubRepositoryProjectLink[] | no | yes | - | - | GitHubRepositoryProjectLink | - |
| githubSyncRuns | githubSyncRuns | GitHubSyncRun[] | no | yes | - | - | GitHubSyncRun | - |
| githubEvidenceItems | githubEvidenceItems | GitHubEngineeringEvidence[] | no | yes | - | - | GitHubEngineeringEvidence | - |
| engineeringEvidenceItems | engineeringEvidenceItems | EngineeringEvidenceItem[] | no | yes | - | - | EngineeringEvidenceItem | - |
| engineeringEvidenceRefreshRuns | engineeringEvidenceRefreshRuns | EngineeringEvidenceRefreshRun[] | no | yes | - | - | EngineeringEvidenceRefreshRun | - |
| engineeringEvidenceManualEntries | engineeringEvidenceManualEntries | EngineeringEvidenceManualEntry[] | no | yes | - | - | EngineeringEvidenceManualEntry | - |
| fdeReadinessFindings | fdeReadinessFindings | FdeReadinessFinding[] | no | yes | - | - | FdeReadinessFinding | - |
| fdeReadinessRuns | fdeReadinessRuns | FdeReadinessRun[] | no | yes | - | - | FdeReadinessRun | - |
| fdeRationaleTraces | fdeRationaleTraces | FdeRationaleTrace[] | no | yes | - | - | FdeRationaleTrace | - |
| fdeDecisionEngineeringLinks | fdeDecisionEngineeringLinks | FdeDecisionEngineeringLink[] | no | yes | - | - | FdeDecisionEngineeringLink | - |

Constraints and mappings:

- `@@unique([orgId, slug])`
- `@@map("projects")`


### ProjectMember

DB table: `project_members`

Primary key: `id`

```prisma
model ProjectMember {
  id                  String      @id @default(uuid()) @db.Uuid
  projectId           String      @map("project_id") @db.Uuid
  userId              String      @map("user_id") @db.Uuid
  projectRole         ProjectRole @map("project_role")
  roleInProject       String?     @map("role_in_project")
  allocationPercent   Int?        @map("allocation_percent")
  weeklyCapacityHours Int?        @map("weekly_capacity_hours")
  canApproveTruthChanges Boolean  @default(false) @map("can_approve_truth_changes")
  truthApprovalGrantedByUserId String? @map("truth_approval_granted_by_user_id") @db.Uuid
  truthApprovalGrantedAt DateTime? @map("truth_approval_granted_at") @db.Timestamptz(6)
  truthApprovalRevokedByUserId String? @map("truth_approval_revoked_by_user_id") @db.Uuid
  truthApprovalRevokedAt DateTime? @map("truth_approval_revoked_at") @db.Timestamptz(6)
  isActive            Boolean     @default(true) @map("is_active")
  joinedAt            DateTime    @default(now()) @map("joined_at") @db.Timestamptz(6)
  updatedAt           DateTime    @updatedAt @map("updated_at") @db.Timestamptz(6)
  project             Project     @relation(fields: [projectId], references: [id])
  user                User        @relation(fields: [userId], references: [id])
  responsibilities     ProjectResponsibility[] @relation("member_project_responsibilities")
  linkedContextEntries ProjectContextEntry[] @relation("linked_project_context_entries")

  @@unique([projectId, userId])
  @@index([projectId, canApproveTruthChanges, isActive])
  @@map("project_members")
}
```

| Prisma field | DB column | Type | Optional | List | Default | DB type | Relation | Attributes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| id | id | String | no | no | @default(uuid()) | @db.Uuid | - | @id @default(uuid()) @db.Uuid |
| projectId | project_id | String | no | no | - | @db.Uuid | - | @map("project_id") @db.Uuid |
| userId | user_id | String | no | no | - | @db.Uuid | - | @map("user_id") @db.Uuid |
| projectRole | project_role | ProjectRole | no | no | - | - | - | @map("project_role") |
| roleInProject | role_in_project | String? | yes | no | - | - | - | @map("role_in_project") |
| allocationPercent | allocation_percent | Int? | yes | no | - | - | - | @map("allocation_percent") |
| weeklyCapacityHours | weekly_capacity_hours | Int? | yes | no | - | - | - | @map("weekly_capacity_hours") |
| canApproveTruthChanges | can_approve_truth_changes | Boolean | no | no | @default(false) @map("can_approve_truth_changes") | - | - | @default(false) @map("can_approve_truth_changes") |
| truthApprovalGrantedByUserId | truth_approval_granted_by_user_id | String? | yes | no | - | @db.Uuid | - | @map("truth_approval_granted_by_user_id") @db.Uuid |
| truthApprovalGrantedAt | truth_approval_granted_at | DateTime? | yes | no | - | @db.Timestamptz(6) | - | @map("truth_approval_granted_at") @db.Timestamptz(6) |
| truthApprovalRevokedByUserId | truth_approval_revoked_by_user_id | String? | yes | no | - | @db.Uuid | - | @map("truth_approval_revoked_by_user_id") @db.Uuid |
| truthApprovalRevokedAt | truth_approval_revoked_at | DateTime? | yes | no | - | @db.Timestamptz(6) | - | @map("truth_approval_revoked_at") @db.Timestamptz(6) |
| isActive | is_active | Boolean | no | no | @default(true) @map("is_active") | - | - | @default(true) @map("is_active") |
| joinedAt | joined_at | DateTime | no | no | @default(now()) | @db.Timestamptz(6) | - | @default(now()) @map("joined_at") @db.Timestamptz(6) |
| updatedAt | updated_at | DateTime | no | no | - | @db.Timestamptz(6) | - | @updatedAt @map("updated_at") @db.Timestamptz(6) |
| project | project | Project | no | no | - | - | @relation(fields: [projectId], references: [id]) | @relation(fields: [projectId], references: [id]) |
| user | user | User | no | no | - | - | @relation(fields: [userId], references: [id]) | @relation(fields: [userId], references: [id]) |
| responsibilities | responsibilities | ProjectResponsibility[] | no | yes | - | - | @relation("member_project_responsibilities") | @relation("member_project_responsibilities") |
| linkedContextEntries | linkedContextEntries | ProjectContextEntry[] | no | yes | - | - | @relation("linked_project_context_entries") | @relation("linked_project_context_entries") |

Constraints and mappings:

- `@@unique([projectId, userId])`
- `@@index([projectId, canApproveTruthChanges, isActive])`
- `@@map("project_members")`


### ProjectResponsibility

DB table: `project_responsibilities`

Primary key: `id`

```prisma
model ProjectResponsibility {
  id              String                      @id @default(uuid()) @db.Uuid
  orgId           String                      @map("org_id") @db.Uuid
  projectId       String                      @map("project_id") @db.Uuid
  memberId        String?                     @map("member_id") @db.Uuid
  assigneeName    String?                     @map("assignee_name")
  title           String
  description     String?
  area            ProjectResponsibilityArea
  status          ProjectResponsibilityStatus @default(open)
  source          ProjectResponsibilitySource @default(manual)
  createdByUserId String                      @map("created_by_user_id") @db.Uuid
  updatedByUserId String                      @map("updated_by_user_id") @db.Uuid
  createdAt       DateTime                    @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt       DateTime                    @updatedAt @map("updated_at") @db.Timestamptz(6)

  organization    Organization                @relation(fields: [orgId], references: [id])
  project         Project                     @relation(fields: [projectId], references: [id])
  member          ProjectMember?              @relation("member_project_responsibilities", fields: [memberId], references: [id])
  createdBy       User                        @relation("created_project_responsibilities", fields: [createdByUserId], references: [id])
  updatedBy       User                        @relation("updated_project_responsibilities", fields: [updatedByUserId], references: [id])

  @@index([orgId])
  @@index([projectId, status])
  @@index([projectId, area])
  @@index([projectId, memberId])
  @@index([projectId, createdAt])
  @@map("project_responsibilities")
}
```

| Prisma field | DB column | Type | Optional | List | Default | DB type | Relation | Attributes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| id | id | String | no | no | @default(uuid()) | @db.Uuid | - | @id @default(uuid()) @db.Uuid |
| orgId | org_id | String | no | no | - | @db.Uuid | - | @map("org_id") @db.Uuid |
| projectId | project_id | String | no | no | - | @db.Uuid | - | @map("project_id") @db.Uuid |
| memberId | member_id | String? | yes | no | - | @db.Uuid | - | @map("member_id") @db.Uuid |
| assigneeName | assignee_name | String? | yes | no | - | - | - | @map("assignee_name") |
| title | title | String | no | no | - | - | - | - |
| description | description | String? | yes | no | - | - | - | - |
| area | area | ProjectResponsibilityArea | no | no | - | - | - | - |
| status | status | ProjectResponsibilityStatus | no | no | @default(open) | - | - | @default(open) |
| source | source | ProjectResponsibilitySource | no | no | @default(manual) | - | - | @default(manual) |
| createdByUserId | created_by_user_id | String | no | no | - | @db.Uuid | - | @map("created_by_user_id") @db.Uuid |
| updatedByUserId | updated_by_user_id | String | no | no | - | @db.Uuid | - | @map("updated_by_user_id") @db.Uuid |
| createdAt | created_at | DateTime | no | no | @default(now()) | @db.Timestamptz(6) | - | @default(now()) @map("created_at") @db.Timestamptz(6) |
| updatedAt | updated_at | DateTime | no | no | - | @db.Timestamptz(6) | - | @updatedAt @map("updated_at") @db.Timestamptz(6) |
| organization | organization | Organization | no | no | - | - | @relation(fields: [orgId], references: [id]) | @relation(fields: [orgId], references: [id]) |
| project | project | Project | no | no | - | - | @relation(fields: [projectId], references: [id]) | @relation(fields: [projectId], references: [id]) |
| member | member | ProjectMember? | yes | no | - | - | @relation("member_project_responsibilities", fields: [memberId], references: [id]) | @relation("member_project_responsibilities", fields: [memberId], references: [id]) |
| createdBy | createdBy | User | no | no | - | - | @relation("created_project_responsibilities", fields: [createdByUserId], references: [id]) | @relation("created_project_responsibilities", fields: [createdByUserId], references: [id]) |
| updatedBy | updatedBy | User | no | no | - | - | @relation("updated_project_responsibilities", fields: [updatedByUserId], references: [id]) | @relation("updated_project_responsibilities", fields: [updatedByUserId], references: [id]) |

Constraints and mappings:

- `@@index([orgId])`
- `@@index([projectId, status])`
- `@@index([projectId, area])`
- `@@index([projectId, memberId])`
- `@@index([projectId, createdAt])`
- `@@map("project_responsibilities")`


### ProjectContextEntry

DB table: `project_context_entries`

Primary key: `id`

```prisma
model ProjectContextEntry {
  id              String                   @id @default(uuid()) @db.Uuid
  orgId           String                   @map("org_id") @db.Uuid
  projectId       String                   @map("project_id") @db.Uuid
  type            ProjectContextType
  title           String
  body            String
  sourceDate      DateTime?                @map("source_date") @db.Timestamptz(6)
  participantsJson Json                    @default("[]") @map("participants_json")
  tagsJson        Json                     @default("[]") @map("tags_json")
  linkedMemberId  String?                  @map("linked_member_id") @db.Uuid
  importance      ProjectContextImportance @default(normal)
  source          ProjectContextSource     @default(manual)
  status          ProjectContextStatus     @default(active)
  bodyHash        String                   @map("body_hash")
  createdByUserId String                   @map("created_by_user_id") @db.Uuid
  updatedByUserId String                   @map("updated_by_user_id") @db.Uuid
  deletedAt       DateTime?                @map("deleted_at") @db.Timestamptz(6)
  deletedByUserId String?                  @map("deleted_by_user_id") @db.Uuid
  createdAt       DateTime                 @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt       DateTime                 @updatedAt @map("updated_at") @db.Timestamptz(6)

  organization    Organization             @relation(fields: [orgId], references: [id])
  project         Project                  @relation(fields: [projectId], references: [id])
  linkedMember    ProjectMember?           @relation("linked_project_context_entries", fields: [linkedMemberId], references: [id])
  createdBy       User                     @relation("created_project_context_entries", fields: [createdByUserId], references: [id])
  updatedBy       User                     @relation("updated_project_context_entries", fields: [updatedByUserId], references: [id])
  deletedBy       User?                    @relation("deleted_project_context_entries", fields: [deletedByUserId], references: [id])
  chunks          ProjectContextChunk[]
  attachments     ProjectContextAttachment[]

  @@index([orgId])
  @@index([projectId, type])
  @@index([projectId, status])
  @@index([projectId, importance])
  @@index([projectId, sourceDate])
  @@index([projectId, linkedMemberId])
  @@index([projectId, createdAt])
  @@map("project_context_entries")
}
```

| Prisma field | DB column | Type | Optional | List | Default | DB type | Relation | Attributes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| id | id | String | no | no | @default(uuid()) | @db.Uuid | - | @id @default(uuid()) @db.Uuid |
| orgId | org_id | String | no | no | - | @db.Uuid | - | @map("org_id") @db.Uuid |
| projectId | project_id | String | no | no | - | @db.Uuid | - | @map("project_id") @db.Uuid |
| type | type | ProjectContextType | no | no | - | - | - | - |
| title | title | String | no | no | - | - | - | - |
| body | body | String | no | no | - | - | - | - |
| sourceDate | source_date | DateTime? | yes | no | - | @db.Timestamptz(6) | - | @map("source_date") @db.Timestamptz(6) |
| participantsJson | participants_json | Json | no | no | @default("[]") @map("participants_json") | - | - | @default("[]") @map("participants_json") |
| tagsJson | tags_json | Json | no | no | @default("[]") @map("tags_json") | - | - | @default("[]") @map("tags_json") |
| linkedMemberId | linked_member_id | String? | yes | no | - | @db.Uuid | - | @map("linked_member_id") @db.Uuid |
| importance | importance | ProjectContextImportance | no | no | @default(normal) | - | - | @default(normal) |
| source | source | ProjectContextSource | no | no | @default(manual) | - | - | @default(manual) |
| status | status | ProjectContextStatus | no | no | @default(active) | - | - | @default(active) |
| bodyHash | body_hash | String | no | no | - | - | - | @map("body_hash") |
| createdByUserId | created_by_user_id | String | no | no | - | @db.Uuid | - | @map("created_by_user_id") @db.Uuid |
| updatedByUserId | updated_by_user_id | String | no | no | - | @db.Uuid | - | @map("updated_by_user_id") @db.Uuid |
| deletedAt | deleted_at | DateTime? | yes | no | - | @db.Timestamptz(6) | - | @map("deleted_at") @db.Timestamptz(6) |
| deletedByUserId | deleted_by_user_id | String? | yes | no | - | @db.Uuid | - | @map("deleted_by_user_id") @db.Uuid |
| createdAt | created_at | DateTime | no | no | @default(now()) | @db.Timestamptz(6) | - | @default(now()) @map("created_at") @db.Timestamptz(6) |
| updatedAt | updated_at | DateTime | no | no | - | @db.Timestamptz(6) | - | @updatedAt @map("updated_at") @db.Timestamptz(6) |
| organization | organization | Organization | no | no | - | - | @relation(fields: [orgId], references: [id]) | @relation(fields: [orgId], references: [id]) |
| project | project | Project | no | no | - | - | @relation(fields: [projectId], references: [id]) | @relation(fields: [projectId], references: [id]) |
| linkedMember | linkedMember | ProjectMember? | yes | no | - | - | @relation("linked_project_context_entries", fields: [linkedMemberId], references: [id]) | @relation("linked_project_context_entries", fields: [linkedMemberId], references: [id]) |
| createdBy | createdBy | User | no | no | - | - | @relation("created_project_context_entries", fields: [createdByUserId], references: [id]) | @relation("created_project_context_entries", fields: [createdByUserId], references: [id]) |
| updatedBy | updatedBy | User | no | no | - | - | @relation("updated_project_context_entries", fields: [updatedByUserId], references: [id]) | @relation("updated_project_context_entries", fields: [updatedByUserId], references: [id]) |
| deletedBy | deletedBy | User? | yes | no | - | - | @relation("deleted_project_context_entries", fields: [deletedByUserId], references: [id]) | @relation("deleted_project_context_entries", fields: [deletedByUserId], references: [id]) |
| chunks | chunks | ProjectContextChunk[] | no | yes | - | - | ProjectContextChunk | - |
| attachments | attachments | ProjectContextAttachment[] | no | yes | - | - | ProjectContextAttachment | - |

Constraints and mappings:

- `@@index([orgId])`
- `@@index([projectId, type])`
- `@@index([projectId, status])`
- `@@index([projectId, importance])`
- `@@index([projectId, sourceDate])`
- `@@index([projectId, linkedMemberId])`
- `@@index([projectId, createdAt])`
- `@@map("project_context_entries")`


### ProjectContextChunk

DB table: `project_context_chunks`

Primary key: `id`

```prisma
model ProjectContextChunk {
  id              String              @id @default(uuid()) @db.Uuid
  orgId           String              @map("org_id") @db.Uuid
  projectId       String              @map("project_id") @db.Uuid
  contextEntryId  String              @map("context_entry_id") @db.Uuid
  chunkIndex      Int                 @map("chunk_index")
  rawText         String              @map("raw_text")
  contextualText  String              @map("contextual_text")
  lexicalText     String?             @map("lexical_text")
  embedding       Unsupported("vector(1536)")?
  tokenEstimate   Int?                @map("token_estimate")
  metadataJson    Json                @default("{}") @map("metadata_json")
  createdAt       DateTime            @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt       DateTime            @updatedAt @map("updated_at") @db.Timestamptz(6)

  organization    Organization        @relation(fields: [orgId], references: [id])
  project         Project             @relation(fields: [projectId], references: [id])
  contextEntry    ProjectContextEntry @relation(fields: [contextEntryId], references: [id])

  @@unique([contextEntryId, chunkIndex])
  @@index([projectId])
  @@index([projectId, contextEntryId])
  @@map("project_context_chunks")
}
```

| Prisma field | DB column | Type | Optional | List | Default | DB type | Relation | Attributes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| id | id | String | no | no | @default(uuid()) | @db.Uuid | - | @id @default(uuid()) @db.Uuid |
| orgId | org_id | String | no | no | - | @db.Uuid | - | @map("org_id") @db.Uuid |
| projectId | project_id | String | no | no | - | @db.Uuid | - | @map("project_id") @db.Uuid |
| contextEntryId | context_entry_id | String | no | no | - | @db.Uuid | - | @map("context_entry_id") @db.Uuid |
| chunkIndex | chunk_index | Int | no | no | - | - | - | @map("chunk_index") |
| rawText | raw_text | String | no | no | - | - | - | @map("raw_text") |
| contextualText | contextual_text | String | no | no | - | - | - | @map("contextual_text") |
| lexicalText | lexical_text | String? | yes | no | - | - | - | @map("lexical_text") |
| embedding | embedding | Unsupported("vector(1536)")? | yes | no | - | - | - | - |
| tokenEstimate | token_estimate | Int? | yes | no | - | - | - | @map("token_estimate") |
| metadataJson | metadata_json | Json | no | no | @default("{}") @map("metadata_json") | - | - | @default("{}") @map("metadata_json") |
| createdAt | created_at | DateTime | no | no | @default(now()) | @db.Timestamptz(6) | - | @default(now()) @map("created_at") @db.Timestamptz(6) |
| updatedAt | updated_at | DateTime | no | no | - | @db.Timestamptz(6) | - | @updatedAt @map("updated_at") @db.Timestamptz(6) |
| organization | organization | Organization | no | no | - | - | @relation(fields: [orgId], references: [id]) | @relation(fields: [orgId], references: [id]) |
| project | project | Project | no | no | - | - | @relation(fields: [projectId], references: [id]) | @relation(fields: [projectId], references: [id]) |
| contextEntry | contextEntry | ProjectContextEntry | no | no | - | - | @relation(fields: [contextEntryId], references: [id]) | @relation(fields: [contextEntryId], references: [id]) |

Constraints and mappings:

- `@@unique([contextEntryId, chunkIndex])`
- `@@index([projectId])`
- `@@index([projectId, contextEntryId])`
- `@@map("project_context_chunks")`


### ProjectContextAttachment

DB table: `project_context_attachments`

Primary key: `id`

```prisma
model ProjectContextAttachment {
  id              String                                @id @default(uuid()) @db.Uuid
  orgId           String                                @map("org_id") @db.Uuid
  projectId       String                                @map("project_id") @db.Uuid
  contextEntryId  String                                @map("context_entry_id") @db.Uuid
  attachmentKind  ProjectContextAttachmentKind          @default(other) @map("attachment_kind")
  filename        String?
  originalFilename String?                              @map("original_filename")
  safeFilename    String?                               @map("safe_filename")
  mimeType        String?                               @map("mime_type")
  fileSize        BigInt?                               @map("file_size")
  checksumSha256  String?                               @map("checksum_sha256")
  storageKey      String?                               @map("storage_key")
  providerUrl     String?                               @map("provider_url")
  storageStatus   ProjectContextAttachmentStorageStatus @default(metadata_only) @map("storage_status")
  caption         String?
  description     String?
  metadataJson    Json                                  @default("{}") @map("metadata_json")
  createdByUserId String                                @map("created_by_user_id") @db.Uuid
  createdAt       DateTime                              @default(now()) @map("created_at") @db.Timestamptz(6)

  organization    Organization                          @relation(fields: [orgId], references: [id])
  project         Project                               @relation(fields: [projectId], references: [id])
  contextEntry    ProjectContextEntry                   @relation(fields: [contextEntryId], references: [id])
  createdBy       User                                  @relation("created_project_context_attachments", fields: [createdByUserId], references: [id])

  @@index([projectId])
  @@index([contextEntryId])
  @@index([projectId, attachmentKind])
  @@map("project_context_attachments")
}
```

| Prisma field | DB column | Type | Optional | List | Default | DB type | Relation | Attributes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| id | id | String | no | no | @default(uuid()) | @db.Uuid | - | @id @default(uuid()) @db.Uuid |
| orgId | org_id | String | no | no | - | @db.Uuid | - | @map("org_id") @db.Uuid |
| projectId | project_id | String | no | no | - | @db.Uuid | - | @map("project_id") @db.Uuid |
| contextEntryId | context_entry_id | String | no | no | - | @db.Uuid | - | @map("context_entry_id") @db.Uuid |
| attachmentKind | attachment_kind | ProjectContextAttachmentKind | no | no | @default(other) @map("attachment_kind") | - | - | @default(other) @map("attachment_kind") |
| filename | filename | String? | yes | no | - | - | - | - |
| originalFilename | original_filename | String? | yes | no | - | - | - | @map("original_filename") |
| safeFilename | safe_filename | String? | yes | no | - | - | - | @map("safe_filename") |
| mimeType | mime_type | String? | yes | no | - | - | - | @map("mime_type") |
| fileSize | file_size | BigInt? | yes | no | - | - | - | @map("file_size") |
| checksumSha256 | checksum_sha256 | String? | yes | no | - | - | - | @map("checksum_sha256") |
| storageKey | storage_key | String? | yes | no | - | - | - | @map("storage_key") |
| providerUrl | provider_url | String? | yes | no | - | - | - | @map("provider_url") |
| storageStatus | storage_status | ProjectContextAttachmentStorageStatus | no | no | @default(metadata_only) @map("storage_status") | - | - | @default(metadata_only) @map("storage_status") |
| caption | caption | String? | yes | no | - | - | - | - |
| description | description | String? | yes | no | - | - | - | - |
| metadataJson | metadata_json | Json | no | no | @default("{}") @map("metadata_json") | - | - | @default("{}") @map("metadata_json") |
| createdByUserId | created_by_user_id | String | no | no | - | @db.Uuid | - | @map("created_by_user_id") @db.Uuid |
| createdAt | created_at | DateTime | no | no | @default(now()) | @db.Timestamptz(6) | - | @default(now()) @map("created_at") @db.Timestamptz(6) |
| organization | organization | Organization | no | no | - | - | @relation(fields: [orgId], references: [id]) | @relation(fields: [orgId], references: [id]) |
| project | project | Project | no | no | - | - | @relation(fields: [projectId], references: [id]) | @relation(fields: [projectId], references: [id]) |
| contextEntry | contextEntry | ProjectContextEntry | no | no | - | - | @relation(fields: [contextEntryId], references: [id]) | @relation(fields: [contextEntryId], references: [id]) |
| createdBy | createdBy | User | no | no | - | - | @relation("created_project_context_attachments", fields: [createdByUserId], references: [id]) | @relation("created_project_context_attachments", fields: [createdByUserId], references: [id]) |

Constraints and mappings:

- `@@index([projectId])`
- `@@index([contextEntryId])`
- `@@index([projectId, attachmentKind])`
- `@@map("project_context_attachments")`


### ProjectDiagram

DB table: `project_diagrams`

Primary key: `id`

```prisma
model ProjectDiagram {
  id                           String               @id @default(uuid()) @db.Uuid
  orgId                        String               @map("org_id") @db.Uuid
  projectId                    String               @map("project_id") @db.Uuid
  title                        String
  description                  String?
  diagramType                  ProjectDiagramType   @map("diagram_type")
  mermaidSource                String               @map("mermaid_source")
  source                       ProjectDiagramSource @default(user_created)
  status                       ProjectDiagramStatus @default(active)
  linkedDocumentSectionIdsJson Json                 @default("[]") @map("linked_document_section_ids_json")
  linkedBrainNodeIdsJson       Json                 @default("[]") @map("linked_brain_node_ids_json")
  linkedContextEntryIdsJson    Json                 @default("[]") @map("linked_context_entry_ids_json")
  linkedArtifactVersionId      String?              @map("linked_artifact_version_id") @db.Uuid
  createdByUserId              String               @map("created_by_user_id") @db.Uuid
  updatedByUserId              String               @map("updated_by_user_id") @db.Uuid
  deletedAt                    DateTime?            @map("deleted_at") @db.Timestamptz(6)
  deletedByUserId              String?              @map("deleted_by_user_id") @db.Uuid
  createdAt                    DateTime             @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt                    DateTime             @updatedAt @map("updated_at") @db.Timestamptz(6)

  organization                 Organization         @relation(fields: [orgId], references: [id])
  project                      Project              @relation(fields: [projectId], references: [id])
  linkedArtifactVersion        ArtifactVersion?      @relation("linked_project_diagram_artifact_versions", fields: [linkedArtifactVersionId], references: [id])
  createdBy                    User                 @relation("created_project_diagrams", fields: [createdByUserId], references: [id])
  updatedBy                    User                 @relation("updated_project_diagrams", fields: [updatedByUserId], references: [id])
  deletedBy                    User?                @relation("deleted_project_diagrams", fields: [deletedByUserId], references: [id])
  liveDocEmbeds                LiveDocSectionDiagram[]
  codingRequirements           ProjectCodingRequirements[] @relation("coding_requirements_mermaid_diagrams")

  @@index([orgId])
  @@index([projectId, status])
  @@index([projectId, diagramType])
  @@index([projectId, source])
  @@index([projectId, createdAt])
  @@map("project_diagrams")
}
```

| Prisma field | DB column | Type | Optional | List | Default | DB type | Relation | Attributes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| id | id | String | no | no | @default(uuid()) | @db.Uuid | - | @id @default(uuid()) @db.Uuid |
| orgId | org_id | String | no | no | - | @db.Uuid | - | @map("org_id") @db.Uuid |
| projectId | project_id | String | no | no | - | @db.Uuid | - | @map("project_id") @db.Uuid |
| title | title | String | no | no | - | - | - | - |
| description | description | String? | yes | no | - | - | - | - |
| diagramType | diagram_type | ProjectDiagramType | no | no | - | - | - | @map("diagram_type") |
| mermaidSource | mermaid_source | String | no | no | - | - | - | @map("mermaid_source") |
| source | source | ProjectDiagramSource | no | no | @default(user_created) | - | - | @default(user_created) |
| status | status | ProjectDiagramStatus | no | no | @default(active) | - | - | @default(active) |
| linkedDocumentSectionIdsJson | linked_document_section_ids_json | Json | no | no | @default("[]") @map("linked_document_section_ids_json") | - | - | @default("[]") @map("linked_document_section_ids_json") |
| linkedBrainNodeIdsJson | linked_brain_node_ids_json | Json | no | no | @default("[]") @map("linked_brain_node_ids_json") | - | - | @default("[]") @map("linked_brain_node_ids_json") |
| linkedContextEntryIdsJson | linked_context_entry_ids_json | Json | no | no | @default("[]") @map("linked_context_entry_ids_json") | - | - | @default("[]") @map("linked_context_entry_ids_json") |
| linkedArtifactVersionId | linked_artifact_version_id | String? | yes | no | - | @db.Uuid | - | @map("linked_artifact_version_id") @db.Uuid |
| createdByUserId | created_by_user_id | String | no | no | - | @db.Uuid | - | @map("created_by_user_id") @db.Uuid |
| updatedByUserId | updated_by_user_id | String | no | no | - | @db.Uuid | - | @map("updated_by_user_id") @db.Uuid |
| deletedAt | deleted_at | DateTime? | yes | no | - | @db.Timestamptz(6) | - | @map("deleted_at") @db.Timestamptz(6) |
| deletedByUserId | deleted_by_user_id | String? | yes | no | - | @db.Uuid | - | @map("deleted_by_user_id") @db.Uuid |
| createdAt | created_at | DateTime | no | no | @default(now()) | @db.Timestamptz(6) | - | @default(now()) @map("created_at") @db.Timestamptz(6) |
| updatedAt | updated_at | DateTime | no | no | - | @db.Timestamptz(6) | - | @updatedAt @map("updated_at") @db.Timestamptz(6) |
| organization | organization | Organization | no | no | - | - | @relation(fields: [orgId], references: [id]) | @relation(fields: [orgId], references: [id]) |
| project | project | Project | no | no | - | - | @relation(fields: [projectId], references: [id]) | @relation(fields: [projectId], references: [id]) |
| linkedArtifactVersion | linkedArtifactVersion | ArtifactVersion? | yes | no | - | - | @relation("linked_project_diagram_artifact_versions", fields: [linkedArtifactVersionId], references: [id]) | @relation("linked_project_diagram_artifact_versions", fields: [linkedArtifactVersionId], references: [id]) |
| createdBy | createdBy | User | no | no | - | - | @relation("created_project_diagrams", fields: [createdByUserId], references: [id]) | @relation("created_project_diagrams", fields: [createdByUserId], references: [id]) |
| updatedBy | updatedBy | User | no | no | - | - | @relation("updated_project_diagrams", fields: [updatedByUserId], references: [id]) | @relation("updated_project_diagrams", fields: [updatedByUserId], references: [id]) |
| deletedBy | deletedBy | User? | yes | no | - | - | @relation("deleted_project_diagrams", fields: [deletedByUserId], references: [id]) | @relation("deleted_project_diagrams", fields: [deletedByUserId], references: [id]) |
| liveDocEmbeds | liveDocEmbeds | LiveDocSectionDiagram[] | no | yes | - | - | LiveDocSectionDiagram | - |
| codingRequirements | codingRequirements | ProjectCodingRequirements[] | no | yes | - | - | @relation("coding_requirements_mermaid_diagrams") | @relation("coding_requirements_mermaid_diagrams") |

Constraints and mappings:

- `@@index([orgId])`
- `@@index([projectId, status])`
- `@@index([projectId, diagramType])`
- `@@index([projectId, source])`
- `@@index([projectId, createdAt])`
- `@@map("project_diagrams")`


### LiveDocSectionDiagram

DB table: `live_doc_section_diagrams`

Primary key: `id`

```prisma
model LiveDocSectionDiagram {
  id               String         @id @default(uuid()) @db.Uuid
  orgId            String         @map("org_id") @db.Uuid
  projectId        String         @map("project_id") @db.Uuid
  sectionKey       String         @map("section_key")
  diagramId        String         @map("diagram_id") @db.Uuid
  sortOrder        Int            @default(0) @map("sort_order")
  embeddedByUserId String         @map("embedded_by_user_id") @db.Uuid
  embeddedAt       DateTime       @default(now()) @map("embedded_at") @db.Timestamptz(6)

  organization     Organization   @relation(fields: [orgId], references: [id])
  project          Project        @relation(fields: [projectId], references: [id])
  diagram          ProjectDiagram @relation(fields: [diagramId], references: [id])
  embeddedBy       User           @relation("embedded_live_doc_section_diagrams", fields: [embeddedByUserId], references: [id])

  @@unique([projectId, sectionKey, diagramId])
  @@index([projectId, sectionKey])
  @@index([diagramId])
  @@map("live_doc_section_diagrams")
}
```

| Prisma field | DB column | Type | Optional | List | Default | DB type | Relation | Attributes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| id | id | String | no | no | @default(uuid()) | @db.Uuid | - | @id @default(uuid()) @db.Uuid |
| orgId | org_id | String | no | no | - | @db.Uuid | - | @map("org_id") @db.Uuid |
| projectId | project_id | String | no | no | - | @db.Uuid | - | @map("project_id") @db.Uuid |
| sectionKey | section_key | String | no | no | - | - | - | @map("section_key") |
| diagramId | diagram_id | String | no | no | - | @db.Uuid | - | @map("diagram_id") @db.Uuid |
| sortOrder | sort_order | Int | no | no | @default(0) @map("sort_order") | - | - | @default(0) @map("sort_order") |
| embeddedByUserId | embedded_by_user_id | String | no | no | - | @db.Uuid | - | @map("embedded_by_user_id") @db.Uuid |
| embeddedAt | embedded_at | DateTime | no | no | @default(now()) | @db.Timestamptz(6) | - | @default(now()) @map("embedded_at") @db.Timestamptz(6) |
| organization | organization | Organization | no | no | - | - | @relation(fields: [orgId], references: [id]) | @relation(fields: [orgId], references: [id]) |
| project | project | Project | no | no | - | - | @relation(fields: [projectId], references: [id]) | @relation(fields: [projectId], references: [id]) |
| diagram | diagram | ProjectDiagram | no | no | - | - | @relation(fields: [diagramId], references: [id]) | @relation(fields: [diagramId], references: [id]) |
| embeddedBy | embeddedBy | User | no | no | - | - | @relation("embedded_live_doc_section_diagrams", fields: [embeddedByUserId], references: [id]) | @relation("embedded_live_doc_section_diagrams", fields: [embeddedByUserId], references: [id]) |

Constraints and mappings:

- `@@unique([projectId, sectionKey, diagramId])`
- `@@index([projectId, sectionKey])`
- `@@index([diagramId])`
- `@@map("live_doc_section_diagrams")`


### ProjectCodingRequirements

DB table: `project_coding_requirements`

Primary key: `id`

```prisma
model ProjectCodingRequirements {
  id                String          @id @default(uuid()) @db.Uuid
  orgId             String          @map("org_id") @db.Uuid
  projectId         String          @map("project_id") @db.Uuid
  artifactVersionId String          @map("artifact_version_id") @db.Uuid
  mermaidDiagramId  String?         @map("mermaid_diagram_id") @db.Uuid
  generatedByUserId String          @map("generated_by_user_id") @db.Uuid
  createdAt         DateTime        @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt         DateTime        @updatedAt @map("updated_at") @db.Timestamptz(6)

  organization      Organization    @relation(fields: [orgId], references: [id])
  project           Project         @relation(fields: [projectId], references: [id])
  artifactVersion   ArtifactVersion @relation("coding_requirements_artifact_versions", fields: [artifactVersionId], references: [id])
  mermaidDiagram    ProjectDiagram? @relation("coding_requirements_mermaid_diagrams", fields: [mermaidDiagramId], references: [id])
  generatedBy       User            @relation("generated_coding_requirements", fields: [generatedByUserId], references: [id])

  @@index([orgId])
  @@index([projectId, createdAt])
  @@index([projectId, artifactVersionId])
  @@index([projectId, mermaidDiagramId])
  @@map("project_coding_requirements")
}
```

| Prisma field | DB column | Type | Optional | List | Default | DB type | Relation | Attributes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| id | id | String | no | no | @default(uuid()) | @db.Uuid | - | @id @default(uuid()) @db.Uuid |
| orgId | org_id | String | no | no | - | @db.Uuid | - | @map("org_id") @db.Uuid |
| projectId | project_id | String | no | no | - | @db.Uuid | - | @map("project_id") @db.Uuid |
| artifactVersionId | artifact_version_id | String | no | no | - | @db.Uuid | - | @map("artifact_version_id") @db.Uuid |
| mermaidDiagramId | mermaid_diagram_id | String? | yes | no | - | @db.Uuid | - | @map("mermaid_diagram_id") @db.Uuid |
| generatedByUserId | generated_by_user_id | String | no | no | - | @db.Uuid | - | @map("generated_by_user_id") @db.Uuid |
| createdAt | created_at | DateTime | no | no | @default(now()) | @db.Timestamptz(6) | - | @default(now()) @map("created_at") @db.Timestamptz(6) |
| updatedAt | updated_at | DateTime | no | no | - | @db.Timestamptz(6) | - | @updatedAt @map("updated_at") @db.Timestamptz(6) |
| organization | organization | Organization | no | no | - | - | @relation(fields: [orgId], references: [id]) | @relation(fields: [orgId], references: [id]) |
| project | project | Project | no | no | - | - | @relation(fields: [projectId], references: [id]) | @relation(fields: [projectId], references: [id]) |
| artifactVersion | artifactVersion | ArtifactVersion | no | no | - | - | @relation("coding_requirements_artifact_versions", fields: [artifactVersionId], references: [id]) | @relation("coding_requirements_artifact_versions", fields: [artifactVersionId], references: [id]) |
| mermaidDiagram | mermaidDiagram | ProjectDiagram? | yes | no | - | - | @relation("coding_requirements_mermaid_diagrams", fields: [mermaidDiagramId], references: [id]) | @relation("coding_requirements_mermaid_diagrams", fields: [mermaidDiagramId], references: [id]) |
| generatedBy | generatedBy | User | no | no | - | - | @relation("generated_coding_requirements", fields: [generatedByUserId], references: [id]) | @relation("generated_coding_requirements", fields: [generatedByUserId], references: [id]) |

Constraints and mappings:

- `@@index([orgId])`
- `@@index([projectId, createdAt])`
- `@@index([projectId, artifactVersionId])`
- `@@index([projectId, mermaidDiagramId])`
- `@@map("project_coding_requirements")`


### Document

DB table: `documents`

Primary key: `id`

```prisma
model Document {
  id               String              @id @default(uuid()) @db.Uuid
  projectId        String              @map("project_id") @db.Uuid
  kind             DocumentKind
  title            String
  currentVersionId String?             @map("current_version_id") @db.Uuid
  uploadedBy       String              @map("uploaded_by") @db.Uuid
  visibility       DocumentVisibility
  createdAt        DateTime            @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt        DateTime            @updatedAt @map("updated_at") @db.Timestamptz(6)
  project          Project             @relation(fields: [projectId], references: [id])
  uploader         User                @relation("uploaded_documents", fields: [uploadedBy], references: [id])
  versions         DocumentVersion[]
  liveDocSources   ProjectLiveDocSource[]

  @@map("documents")
}
```

| Prisma field | DB column | Type | Optional | List | Default | DB type | Relation | Attributes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| id | id | String | no | no | @default(uuid()) | @db.Uuid | - | @id @default(uuid()) @db.Uuid |
| projectId | project_id | String | no | no | - | @db.Uuid | - | @map("project_id") @db.Uuid |
| kind | kind | DocumentKind | no | no | - | - | - | - |
| title | title | String | no | no | - | - | - | - |
| currentVersionId | current_version_id | String? | yes | no | - | @db.Uuid | - | @map("current_version_id") @db.Uuid |
| uploadedBy | uploaded_by | String | no | no | - | @db.Uuid | - | @map("uploaded_by") @db.Uuid |
| visibility | visibility | DocumentVisibility | no | no | - | - | - | - |
| createdAt | created_at | DateTime | no | no | @default(now()) | @db.Timestamptz(6) | - | @default(now()) @map("created_at") @db.Timestamptz(6) |
| updatedAt | updated_at | DateTime | no | no | - | @db.Timestamptz(6) | - | @updatedAt @map("updated_at") @db.Timestamptz(6) |
| project | project | Project | no | no | - | - | @relation(fields: [projectId], references: [id]) | @relation(fields: [projectId], references: [id]) |
| uploader | uploader | User | no | no | - | - | @relation("uploaded_documents", fields: [uploadedBy], references: [id]) | @relation("uploaded_documents", fields: [uploadedBy], references: [id]) |
| versions | versions | DocumentVersion[] | no | yes | - | - | DocumentVersion | - |
| liveDocSources | liveDocSources | ProjectLiveDocSource[] | no | yes | - | - | ProjectLiveDocSource | - |

Constraints and mappings:

- `@@map("documents")`


### DocumentVersion

DB table: `document_versions`

Primary key: `id`

```prisma
model DocumentVersion {
  id               String                @id @default(uuid()) @db.Uuid
  documentId       String                @map("document_id") @db.Uuid
  projectId        String                @map("project_id") @db.Uuid
  fileKey          String                @map("file_key")
  checksumSha256   String                @map("checksum_sha256")
  mimeType         String                @map("mime_type")
  fileSize         BigInt                @map("file_size")
  status           DocumentVersionStatus
  parseRevision    Int                   @default(1) @map("parse_revision")
  parseConfidence  Decimal?              @map("parse_confidence") @db.Decimal(4, 3)
  sourceLabel      String?               @map("source_label")
  parseWarningJson Json?                 @map("parse_warning_json")
  uploadedBy       String                @map("uploaded_by") @db.Uuid
  createdAt        DateTime              @default(now()) @map("created_at") @db.Timestamptz(6)
  processedAt      DateTime?             @map("processed_at") @db.Timestamptz(6)
  document         Document              @relation(fields: [documentId], references: [id])
  project          Project               @relation(fields: [projectId], references: [id])
  uploader         User                  @relation("uploaded_versions", fields: [uploadedBy], references: [id])
  sections         DocumentSection[]
  chunks           DocumentChunk[]
  liveDocSources   ProjectLiveDocSource[]

  @@unique([documentId, checksumSha256])
  @@index([documentId, createdAt(sort: Desc)])
  @@index([projectId, status, processedAt(sort: Desc)])
  @@map("document_versions")
}
```

| Prisma field | DB column | Type | Optional | List | Default | DB type | Relation | Attributes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| id | id | String | no | no | @default(uuid()) | @db.Uuid | - | @id @default(uuid()) @db.Uuid |
| documentId | document_id | String | no | no | - | @db.Uuid | - | @map("document_id") @db.Uuid |
| projectId | project_id | String | no | no | - | @db.Uuid | - | @map("project_id") @db.Uuid |
| fileKey | file_key | String | no | no | - | - | - | @map("file_key") |
| checksumSha256 | checksum_sha256 | String | no | no | - | - | - | @map("checksum_sha256") |
| mimeType | mime_type | String | no | no | - | - | - | @map("mime_type") |
| fileSize | file_size | BigInt | no | no | - | - | - | @map("file_size") |
| status | status | DocumentVersionStatus | no | no | - | - | - | - |
| parseRevision | parse_revision | Int | no | no | @default(1) @map("parse_revision") | - | - | @default(1) @map("parse_revision") |
| parseConfidence | parse_confidence | Decimal? | yes | no | - | @db.Decimal(4, 3) | - | @map("parse_confidence") @db.Decimal(4, 3) |
| sourceLabel | source_label | String? | yes | no | - | - | - | @map("source_label") |
| parseWarningJson | parse_warning_json | Json? | yes | no | - | - | - | @map("parse_warning_json") |
| uploadedBy | uploaded_by | String | no | no | - | @db.Uuid | - | @map("uploaded_by") @db.Uuid |
| createdAt | created_at | DateTime | no | no | @default(now()) | @db.Timestamptz(6) | - | @default(now()) @map("created_at") @db.Timestamptz(6) |
| processedAt | processed_at | DateTime? | yes | no | - | @db.Timestamptz(6) | - | @map("processed_at") @db.Timestamptz(6) |
| document | document | Document | no | no | - | - | @relation(fields: [documentId], references: [id]) | @relation(fields: [documentId], references: [id]) |
| project | project | Project | no | no | - | - | @relation(fields: [projectId], references: [id]) | @relation(fields: [projectId], references: [id]) |
| uploader | uploader | User | no | no | - | - | @relation("uploaded_versions", fields: [uploadedBy], references: [id]) | @relation("uploaded_versions", fields: [uploadedBy], references: [id]) |
| sections | sections | DocumentSection[] | no | yes | - | - | DocumentSection | - |
| chunks | chunks | DocumentChunk[] | no | yes | - | - | DocumentChunk | - |
| liveDocSources | liveDocSources | ProjectLiveDocSource[] | no | yes | - | - | ProjectLiveDocSource | - |

Constraints and mappings:

- `@@unique([documentId, checksumSha256])`
- `@@index([documentId, createdAt(sort: Desc)])`
- `@@index([projectId, status, processedAt(sort: Desc)])`
- `@@map("document_versions")`


### DocumentSection

DB table: `document_sections`

Primary key: `id`

```prisma
model DocumentSection {
  id                String      @id @default(uuid()) @db.Uuid
  documentVersionId String      @map("document_version_id") @db.Uuid
  projectId         String      @map("project_id") @db.Uuid
  parseRevision     Int         @default(1) @map("parse_revision")
  sectionKey        String      @map("section_key")
  headingPath       String[]    @map("heading_path")
  pageNumber        Int?        @map("page_number")
  pageStart         Int?        @map("page_start")
  pageEnd           Int?        @map("page_end")
  anchorId          String      @map("anchor_id")
  anchorText        String?     @map("anchor_text")
  normalizedText    String      @map("normalized_text")
  charStart         Int?        @map("char_start")
  charEnd           Int?        @map("char_end")
  orderIndex        Int         @map("order_index")
  metadataJson      Json?       @map("metadata_json")
  createdAt         DateTime    @default(now()) @map("created_at") @db.Timestamptz(6)
  documentVersion   DocumentVersion @relation(fields: [documentVersionId], references: [id])
  project           Project     @relation(fields: [projectId], references: [id])
  chunks            DocumentChunk[]
  brainLinks        BrainSectionLink[]

  @@unique([documentVersionId, parseRevision, anchorId])
  @@unique([documentVersionId, parseRevision, sectionKey])
  @@index([projectId, anchorId])
  @@index([documentVersionId, parseRevision, orderIndex])
  @@index([projectId, pageNumber, orderIndex])
  @@map("document_sections")
}
```

| Prisma field | DB column | Type | Optional | List | Default | DB type | Relation | Attributes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| id | id | String | no | no | @default(uuid()) | @db.Uuid | - | @id @default(uuid()) @db.Uuid |
| documentVersionId | document_version_id | String | no | no | - | @db.Uuid | - | @map("document_version_id") @db.Uuid |
| projectId | project_id | String | no | no | - | @db.Uuid | - | @map("project_id") @db.Uuid |
| parseRevision | parse_revision | Int | no | no | @default(1) @map("parse_revision") | - | - | @default(1) @map("parse_revision") |
| sectionKey | section_key | String | no | no | - | - | - | @map("section_key") |
| headingPath | heading_path | String[] | no | yes | - | - | - | @map("heading_path") |
| pageNumber | page_number | Int? | yes | no | - | - | - | @map("page_number") |
| pageStart | page_start | Int? | yes | no | - | - | - | @map("page_start") |
| pageEnd | page_end | Int? | yes | no | - | - | - | @map("page_end") |
| anchorId | anchor_id | String | no | no | - | - | - | @map("anchor_id") |
| anchorText | anchor_text | String? | yes | no | - | - | - | @map("anchor_text") |
| normalizedText | normalized_text | String | no | no | - | - | - | @map("normalized_text") |
| charStart | char_start | Int? | yes | no | - | - | - | @map("char_start") |
| charEnd | char_end | Int? | yes | no | - | - | - | @map("char_end") |
| orderIndex | order_index | Int | no | no | - | - | - | @map("order_index") |
| metadataJson | metadata_json | Json? | yes | no | - | - | - | @map("metadata_json") |
| createdAt | created_at | DateTime | no | no | @default(now()) | @db.Timestamptz(6) | - | @default(now()) @map("created_at") @db.Timestamptz(6) |
| documentVersion | documentVersion | DocumentVersion | no | no | - | - | @relation(fields: [documentVersionId], references: [id]) | @relation(fields: [documentVersionId], references: [id]) |
| project | project | Project | no | no | - | - | @relation(fields: [projectId], references: [id]) | @relation(fields: [projectId], references: [id]) |
| chunks | chunks | DocumentChunk[] | no | yes | - | - | DocumentChunk | - |
| brainLinks | brainLinks | BrainSectionLink[] | no | yes | - | - | BrainSectionLink | - |

Constraints and mappings:

- `@@unique([documentVersionId, parseRevision, anchorId])`
- `@@unique([documentVersionId, parseRevision, sectionKey])`
- `@@index([projectId, anchorId])`
- `@@index([documentVersionId, parseRevision, orderIndex])`
- `@@index([projectId, pageNumber, orderIndex])`
- `@@map("document_sections")`


### DocumentChunk

DB table: `document_chunks`

Primary key: `id`

```prisma
model DocumentChunk {
  id                String                    @id @default(uuid()) @db.Uuid
  documentVersionId String                    @map("document_version_id") @db.Uuid
  sectionId         String?                   @map("section_id") @db.Uuid
  projectId         String                    @map("project_id") @db.Uuid
  parseRevision     Int                       @default(1) @map("parse_revision")
  chunkIndex        Int                       @map("chunk_index")
  content           String
  contextualContent String?                   @map("contextual_content")
  lexicalContent    String                    @map("lexical_content")
  embedding         Unsupported("vector(1536)")?
  tokenCount        Int                       @map("token_count")
  pageNumber        Int?                      @map("page_number")
  metadataJson      Json?                     @map("metadata_json")
  createdAt         DateTime                  @default(now()) @map("created_at") @db.Timestamptz(6)
  documentVersion   DocumentVersion           @relation(fields: [documentVersionId], references: [id])
  section           DocumentSection?          @relation(fields: [sectionId], references: [id])
  project           Project                   @relation(fields: [projectId], references: [id])

  @@unique([documentVersionId, parseRevision, chunkIndex])
  @@index([projectId, sectionId])
  @@index([documentVersionId, parseRevision, sectionId])
  @@map("document_chunks")
}
```

| Prisma field | DB column | Type | Optional | List | Default | DB type | Relation | Attributes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| id | id | String | no | no | @default(uuid()) | @db.Uuid | - | @id @default(uuid()) @db.Uuid |
| documentVersionId | document_version_id | String | no | no | - | @db.Uuid | - | @map("document_version_id") @db.Uuid |
| sectionId | section_id | String? | yes | no | - | @db.Uuid | - | @map("section_id") @db.Uuid |
| projectId | project_id | String | no | no | - | @db.Uuid | - | @map("project_id") @db.Uuid |
| parseRevision | parse_revision | Int | no | no | @default(1) @map("parse_revision") | - | - | @default(1) @map("parse_revision") |
| chunkIndex | chunk_index | Int | no | no | - | - | - | @map("chunk_index") |
| content | content | String | no | no | - | - | - | - |
| contextualContent | contextual_content | String? | yes | no | - | - | - | @map("contextual_content") |
| lexicalContent | lexical_content | String | no | no | - | - | - | @map("lexical_content") |
| embedding | embedding | Unsupported("vector(1536)")? | yes | no | - | - | - | - |
| tokenCount | token_count | Int | no | no | - | - | - | @map("token_count") |
| pageNumber | page_number | Int? | yes | no | - | - | - | @map("page_number") |
| metadataJson | metadata_json | Json? | yes | no | - | - | - | @map("metadata_json") |
| createdAt | created_at | DateTime | no | no | @default(now()) | @db.Timestamptz(6) | - | @default(now()) @map("created_at") @db.Timestamptz(6) |
| documentVersion | documentVersion | DocumentVersion | no | no | - | - | @relation(fields: [documentVersionId], references: [id]) | @relation(fields: [documentVersionId], references: [id]) |
| section | section | DocumentSection? | yes | no | - | - | @relation(fields: [sectionId], references: [id]) | @relation(fields: [sectionId], references: [id]) |
| project | project | Project | no | no | - | - | @relation(fields: [projectId], references: [id]) | @relation(fields: [projectId], references: [id]) |

Constraints and mappings:

- `@@unique([documentVersionId, parseRevision, chunkIndex])`
- `@@index([projectId, sectionId])`
- `@@index([documentVersionId, parseRevision, sectionId])`
- `@@map("document_chunks")`


### ProjectLiveDocSource

DB table: `project_live_doc_sources`

Primary key: `id`

```prisma
model ProjectLiveDocSource {
  id                String                   @id @default(uuid()) @db.Uuid
  orgId             String                   @map("org_id") @db.Uuid
  projectId         String                   @unique @map("project_id") @db.Uuid
  documentId        String                   @map("document_id") @db.Uuid
  documentVersionId String?                  @map("document_version_id") @db.Uuid
  sourceKind        ProjectLiveDocSourceKind @map("source_kind")
  setByUserId       String                   @map("set_by_user_id") @db.Uuid
  createdAt         DateTime                 @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt         DateTime                 @updatedAt @map("updated_at") @db.Timestamptz(6)
  organization      Organization             @relation(fields: [orgId], references: [id])
  project           Project                  @relation(fields: [projectId], references: [id])
  document          Document                 @relation(fields: [documentId], references: [id])
  documentVersion   DocumentVersion?         @relation(fields: [documentVersionId], references: [id])
  setter            User                     @relation("live_doc_source_setter", fields: [setByUserId], references: [id])

  @@index([orgId])
  @@index([documentId])
  @@index([documentVersionId])
  @@index([sourceKind])
  @@map("project_live_doc_sources")
}
```

| Prisma field | DB column | Type | Optional | List | Default | DB type | Relation | Attributes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| id | id | String | no | no | @default(uuid()) | @db.Uuid | - | @id @default(uuid()) @db.Uuid |
| orgId | org_id | String | no | no | - | @db.Uuid | - | @map("org_id") @db.Uuid |
| projectId | project_id | String | no | no | - | @db.Uuid | - | @unique @map("project_id") @db.Uuid |
| documentId | document_id | String | no | no | - | @db.Uuid | - | @map("document_id") @db.Uuid |
| documentVersionId | document_version_id | String? | yes | no | - | @db.Uuid | - | @map("document_version_id") @db.Uuid |
| sourceKind | source_kind | ProjectLiveDocSourceKind | no | no | - | - | - | @map("source_kind") |
| setByUserId | set_by_user_id | String | no | no | - | @db.Uuid | - | @map("set_by_user_id") @db.Uuid |
| createdAt | created_at | DateTime | no | no | @default(now()) | @db.Timestamptz(6) | - | @default(now()) @map("created_at") @db.Timestamptz(6) |
| updatedAt | updated_at | DateTime | no | no | - | @db.Timestamptz(6) | - | @updatedAt @map("updated_at") @db.Timestamptz(6) |
| organization | organization | Organization | no | no | - | - | @relation(fields: [orgId], references: [id]) | @relation(fields: [orgId], references: [id]) |
| project | project | Project | no | no | - | - | @relation(fields: [projectId], references: [id]) | @relation(fields: [projectId], references: [id]) |
| document | document | Document | no | no | - | - | @relation(fields: [documentId], references: [id]) | @relation(fields: [documentId], references: [id]) |
| documentVersion | documentVersion | DocumentVersion? | yes | no | - | - | @relation(fields: [documentVersionId], references: [id]) | @relation(fields: [documentVersionId], references: [id]) |
| setter | setter | User | no | no | - | - | @relation("live_doc_source_setter", fields: [setByUserId], references: [id]) | @relation("live_doc_source_setter", fields: [setByUserId], references: [id]) |

Constraints and mappings:

- `@@index([orgId])`
- `@@index([documentId])`
- `@@index([documentVersionId])`
- `@@index([sourceKind])`
- `@@map("project_live_doc_sources")`


### ArtifactVersion

DB table: `artifact_versions`

Primary key: `id`

```prisma
model ArtifactVersion {
  id              String         @id @default(uuid()) @db.Uuid
  projectId       String         @map("project_id") @db.Uuid
  artifactType    ArtifactType   @map("artifact_type")
  versionNumber   Int            @map("version_number")
  parentVersionId String?        @map("parent_version_id") @db.Uuid
  status          ArtifactStatus
  sourceRefsJson  Json?          @map("source_refs_json")
  payloadJson     Json           @map("payload_json")
  changeSummary   String?        @map("change_summary")
  createdBy       String?        @map("created_by") @db.Uuid
  createdAt       DateTime       @default(now()) @map("created_at") @db.Timestamptz(6)
  acceptedAt      DateTime?      @map("accepted_at") @db.Timestamptz(6)
  project         Project        @relation(fields: [projectId], references: [id])
  creator         User?          @relation("created_artifacts", fields: [createdBy], references: [id])
  parentVersion   ArtifactVersion? @relation("artifact_parent", fields: [parentVersionId], references: [id])
  childVersions   ArtifactVersion[] @relation("artifact_parent")
  brainNodes      BrainNode[]
  brainEdges      BrainEdge[]
  brainSectionLinks BrainSectionLink[]
  acceptedProposals SpecChangeProposal[] @relation("accepted_brain_versions")
  liveDocDrafts     LiveDocSectionDraft[]
  liveDocRevisions  LiveDocSectionRevision[]
  linkedProjectDiagrams ProjectDiagram[] @relation("linked_project_diagram_artifact_versions")
  codingRequirements ProjectCodingRequirements[] @relation("coding_requirements_artifact_versions")

  @@unique([projectId, artifactType, versionNumber])
  @@map("artifact_versions")
}
```

| Prisma field | DB column | Type | Optional | List | Default | DB type | Relation | Attributes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| id | id | String | no | no | @default(uuid()) | @db.Uuid | - | @id @default(uuid()) @db.Uuid |
| projectId | project_id | String | no | no | - | @db.Uuid | - | @map("project_id") @db.Uuid |
| artifactType | artifact_type | ArtifactType | no | no | - | - | - | @map("artifact_type") |
| versionNumber | version_number | Int | no | no | - | - | - | @map("version_number") |
| parentVersionId | parent_version_id | String? | yes | no | - | @db.Uuid | - | @map("parent_version_id") @db.Uuid |
| status | status | ArtifactStatus | no | no | - | - | - | - |
| sourceRefsJson | source_refs_json | Json? | yes | no | - | - | - | @map("source_refs_json") |
| payloadJson | payload_json | Json | no | no | - | - | - | @map("payload_json") |
| changeSummary | change_summary | String? | yes | no | - | - | - | @map("change_summary") |
| createdBy | created_by | String? | yes | no | - | @db.Uuid | - | @map("created_by") @db.Uuid |
| createdAt | created_at | DateTime | no | no | @default(now()) | @db.Timestamptz(6) | - | @default(now()) @map("created_at") @db.Timestamptz(6) |
| acceptedAt | accepted_at | DateTime? | yes | no | - | @db.Timestamptz(6) | - | @map("accepted_at") @db.Timestamptz(6) |
| project | project | Project | no | no | - | - | @relation(fields: [projectId], references: [id]) | @relation(fields: [projectId], references: [id]) |
| creator | creator | User? | yes | no | - | - | @relation("created_artifacts", fields: [createdBy], references: [id]) | @relation("created_artifacts", fields: [createdBy], references: [id]) |
| parentVersion | parentVersion | ArtifactVersion? | yes | no | - | - | @relation("artifact_parent", fields: [parentVersionId], references: [id]) | @relation("artifact_parent", fields: [parentVersionId], references: [id]) |
| childVersions | childVersions | ArtifactVersion[] | no | yes | - | - | @relation("artifact_parent") | @relation("artifact_parent") |
| brainNodes | brainNodes | BrainNode[] | no | yes | - | - | BrainNode | - |
| brainEdges | brainEdges | BrainEdge[] | no | yes | - | - | BrainEdge | - |
| brainSectionLinks | brainSectionLinks | BrainSectionLink[] | no | yes | - | - | BrainSectionLink | - |
| acceptedProposals | acceptedProposals | SpecChangeProposal[] | no | yes | - | - | @relation("accepted_brain_versions") | @relation("accepted_brain_versions") |
| liveDocDrafts | liveDocDrafts | LiveDocSectionDraft[] | no | yes | - | - | LiveDocSectionDraft | - |
| liveDocRevisions | liveDocRevisions | LiveDocSectionRevision[] | no | yes | - | - | LiveDocSectionRevision | - |
| linkedProjectDiagrams | linkedProjectDiagrams | ProjectDiagram[] | no | yes | - | - | @relation("linked_project_diagram_artifact_versions") | @relation("linked_project_diagram_artifact_versions") |
| codingRequirements | codingRequirements | ProjectCodingRequirements[] | no | yes | - | - | @relation("coding_requirements_artifact_versions") | @relation("coding_requirements_artifact_versions") |

Constraints and mappings:

- `@@unique([projectId, artifactType, versionNumber])`
- `@@map("artifact_versions")`


### BrainNode

DB table: `brain_nodes`

Primary key: `id`

```prisma
model BrainNode {
  id                String            @id @default(uuid()) @db.Uuid
  artifactVersionId String            @map("artifact_version_id") @db.Uuid
  projectId         String            @map("project_id") @db.Uuid
  nodeKey           String            @map("node_key")
  nodeType          BrainNodeType     @map("node_type")
  title             String
  summary           String
  status            BrainNodeStatus
  priority          BrainNodePriority?
  metadataJson      Json?             @map("metadata_json")
  createdAt         DateTime          @default(now()) @map("created_at") @db.Timestamptz(6)
  artifactVersion   ArtifactVersion   @relation(fields: [artifactVersionId], references: [id])
  project           Project           @relation(fields: [projectId], references: [id])
  fromEdges         BrainEdge[]       @relation("brain_edge_from")
  toEdges           BrainEdge[]       @relation("brain_edge_to")
  sectionLinks      BrainSectionLink[]

  @@unique([artifactVersionId, nodeKey])
  @@map("brain_nodes")
}
```

| Prisma field | DB column | Type | Optional | List | Default | DB type | Relation | Attributes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| id | id | String | no | no | @default(uuid()) | @db.Uuid | - | @id @default(uuid()) @db.Uuid |
| artifactVersionId | artifact_version_id | String | no | no | - | @db.Uuid | - | @map("artifact_version_id") @db.Uuid |
| projectId | project_id | String | no | no | - | @db.Uuid | - | @map("project_id") @db.Uuid |
| nodeKey | node_key | String | no | no | - | - | - | @map("node_key") |
| nodeType | node_type | BrainNodeType | no | no | - | - | - | @map("node_type") |
| title | title | String | no | no | - | - | - | - |
| summary | summary | String | no | no | - | - | - | - |
| status | status | BrainNodeStatus | no | no | - | - | - | - |
| priority | priority | BrainNodePriority? | yes | no | - | - | - | - |
| metadataJson | metadata_json | Json? | yes | no | - | - | - | @map("metadata_json") |
| createdAt | created_at | DateTime | no | no | @default(now()) | @db.Timestamptz(6) | - | @default(now()) @map("created_at") @db.Timestamptz(6) |
| artifactVersion | artifactVersion | ArtifactVersion | no | no | - | - | @relation(fields: [artifactVersionId], references: [id]) | @relation(fields: [artifactVersionId], references: [id]) |
| project | project | Project | no | no | - | - | @relation(fields: [projectId], references: [id]) | @relation(fields: [projectId], references: [id]) |
| fromEdges | fromEdges | BrainEdge[] | no | yes | - | - | @relation("brain_edge_from") | @relation("brain_edge_from") |
| toEdges | toEdges | BrainEdge[] | no | yes | - | - | @relation("brain_edge_to") | @relation("brain_edge_to") |
| sectionLinks | sectionLinks | BrainSectionLink[] | no | yes | - | - | BrainSectionLink | - |

Constraints and mappings:

- `@@unique([artifactVersionId, nodeKey])`
- `@@map("brain_nodes")`


### BrainEdge

DB table: `brain_edges`

Primary key: `id`

```prisma
model BrainEdge {
  id                String          @id @default(uuid()) @db.Uuid
  artifactVersionId String          @map("artifact_version_id") @db.Uuid
  projectId         String          @map("project_id") @db.Uuid
  fromNodeId        String          @map("from_node_id") @db.Uuid
  toNodeId          String          @map("to_node_id") @db.Uuid
  edgeType          BrainEdgeType   @map("edge_type")
  weight            Decimal?        @db.Decimal(5, 2)
  metadataJson      Json?           @map("metadata_json")
  createdAt         DateTime        @default(now()) @map("created_at") @db.Timestamptz(6)
  artifactVersion   ArtifactVersion @relation(fields: [artifactVersionId], references: [id])
  project           Project         @relation(fields: [projectId], references: [id])
  fromNode          BrainNode       @relation("brain_edge_from", fields: [fromNodeId], references: [id])
  toNode            BrainNode       @relation("brain_edge_to", fields: [toNodeId], references: [id])

  @@unique([artifactVersionId, fromNodeId, toNodeId, edgeType])
  @@map("brain_edges")
}
```

| Prisma field | DB column | Type | Optional | List | Default | DB type | Relation | Attributes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| id | id | String | no | no | @default(uuid()) | @db.Uuid | - | @id @default(uuid()) @db.Uuid |
| artifactVersionId | artifact_version_id | String | no | no | - | @db.Uuid | - | @map("artifact_version_id") @db.Uuid |
| projectId | project_id | String | no | no | - | @db.Uuid | - | @map("project_id") @db.Uuid |
| fromNodeId | from_node_id | String | no | no | - | @db.Uuid | - | @map("from_node_id") @db.Uuid |
| toNodeId | to_node_id | String | no | no | - | @db.Uuid | - | @map("to_node_id") @db.Uuid |
| edgeType | edge_type | BrainEdgeType | no | no | - | - | - | @map("edge_type") |
| weight | weight | Decimal? | yes | no | - | @db.Decimal(5, 2) | - | @db.Decimal(5, 2) |
| metadataJson | metadata_json | Json? | yes | no | - | - | - | @map("metadata_json") |
| createdAt | created_at | DateTime | no | no | @default(now()) | @db.Timestamptz(6) | - | @default(now()) @map("created_at") @db.Timestamptz(6) |
| artifactVersion | artifactVersion | ArtifactVersion | no | no | - | - | @relation(fields: [artifactVersionId], references: [id]) | @relation(fields: [artifactVersionId], references: [id]) |
| project | project | Project | no | no | - | - | @relation(fields: [projectId], references: [id]) | @relation(fields: [projectId], references: [id]) |
| fromNode | fromNode | BrainNode | no | no | - | - | @relation("brain_edge_from", fields: [fromNodeId], references: [id]) | @relation("brain_edge_from", fields: [fromNodeId], references: [id]) |
| toNode | toNode | BrainNode | no | no | - | - | @relation("brain_edge_to", fields: [toNodeId], references: [id]) | @relation("brain_edge_to", fields: [toNodeId], references: [id]) |

Constraints and mappings:

- `@@unique([artifactVersionId, fromNodeId, toNodeId, edgeType])`
- `@@map("brain_edges")`


### BrainSectionLink

DB table: `brain_section_links`

Primary key: `id`

```prisma
model BrainSectionLink {
  id               String                    @id @default(uuid()) @db.Uuid
  projectId        String                    @map("project_id") @db.Uuid
  artifactVersionId String                   @map("artifact_version_id") @db.Uuid
  brainNodeId      String                    @map("brain_node_id") @db.Uuid
  documentSectionId String                   @map("document_section_id") @db.Uuid
  relationship     BrainSectionRelationship
  createdAt        DateTime                  @default(now()) @map("created_at") @db.Timestamptz(6)
  project          Project                   @relation(fields: [projectId], references: [id])
  artifactVersion  ArtifactVersion           @relation(fields: [artifactVersionId], references: [id])
  brainNode        BrainNode                 @relation(fields: [brainNodeId], references: [id])
  documentSection  DocumentSection           @relation(fields: [documentSectionId], references: [id])

  @@unique([artifactVersionId, brainNodeId, documentSectionId, relationship])
  @@map("brain_section_links")
}
```

| Prisma field | DB column | Type | Optional | List | Default | DB type | Relation | Attributes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| id | id | String | no | no | @default(uuid()) | @db.Uuid | - | @id @default(uuid()) @db.Uuid |
| projectId | project_id | String | no | no | - | @db.Uuid | - | @map("project_id") @db.Uuid |
| artifactVersionId | artifact_version_id | String | no | no | - | @db.Uuid | - | @map("artifact_version_id") @db.Uuid |
| brainNodeId | brain_node_id | String | no | no | - | @db.Uuid | - | @map("brain_node_id") @db.Uuid |
| documentSectionId | document_section_id | String | no | no | - | @db.Uuid | - | @map("document_section_id") @db.Uuid |
| relationship | relationship | BrainSectionRelationship | no | no | - | - | - | - |
| createdAt | created_at | DateTime | no | no | @default(now()) | @db.Timestamptz(6) | - | @default(now()) @map("created_at") @db.Timestamptz(6) |
| project | project | Project | no | no | - | - | @relation(fields: [projectId], references: [id]) | @relation(fields: [projectId], references: [id]) |
| artifactVersion | artifactVersion | ArtifactVersion | no | no | - | - | @relation(fields: [artifactVersionId], references: [id]) | @relation(fields: [artifactVersionId], references: [id]) |
| brainNode | brainNode | BrainNode | no | no | - | - | @relation(fields: [brainNodeId], references: [id]) | @relation(fields: [brainNodeId], references: [id]) |
| documentSection | documentSection | DocumentSection | no | no | - | - | @relation(fields: [documentSectionId], references: [id]) | @relation(fields: [documentSectionId], references: [id]) |

Constraints and mappings:

- `@@unique([artifactVersionId, brainNodeId, documentSectionId, relationship])`
- `@@map("brain_section_links")`


### SpecChangeProposal

DB table: `spec_change_proposals`

Primary key: `id`

```prisma
model SpecChangeProposal {
  id                     String          @id @default(uuid()) @db.Uuid
  projectId              String          @map("project_id") @db.Uuid
  title                  String
  summary                String
  proposalType           ProposalType    @map("proposal_type")
  status                 ProposalStatus
  sourceMessageCount     Int             @default(0) @map("source_message_count")
  oldUnderstandingJson   Json?           @map("old_understanding_json")
  newUnderstandingJson   Json?           @map("new_understanding_json")
  impactSummaryJson      Json?           @map("impact_summary_json")
  externalEvidenceRefsJson Json?         @map("external_evidence_refs_json")
  acceptedBrainVersionId String?         @map("accepted_brain_version_id") @db.Uuid
  decisionRecordId       String?         @map("decision_record_id") @db.Uuid
  acceptedBy             String?         @map("accepted_by") @db.Uuid
  acceptedAt             DateTime?       @map("accepted_at") @db.Timestamptz(6)
  createdAt              DateTime        @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt              DateTime        @updatedAt @map("updated_at") @db.Timestamptz(6)
  project                Project         @relation(fields: [projectId], references: [id])
  acceptedBrainVersion   ArtifactVersion? @relation("accepted_brain_versions", fields: [acceptedBrainVersionId], references: [id])
  decisionRecord         DecisionRecord? @relation(fields: [decisionRecordId], references: [id])
  accepter               User?           @relation("accepted_proposals", fields: [acceptedBy], references: [id])
  links                  SpecChangeLink[]
  generatedFromMessageInsights MessageInsight[] @relation("generated_message_insights")
  generatedFromThreadInsights  ThreadInsight[]  @relation("generated_thread_insights")
  liveDocDrafts          LiveDocSectionDraft[]  @relation("live_doc_linked_proposal")
  liveDocRevisions       LiveDocSectionRevision[] @relation("live_doc_revision_proposal")

  @@map("spec_change_proposals")
}
```

| Prisma field | DB column | Type | Optional | List | Default | DB type | Relation | Attributes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| id | id | String | no | no | @default(uuid()) | @db.Uuid | - | @id @default(uuid()) @db.Uuid |
| projectId | project_id | String | no | no | - | @db.Uuid | - | @map("project_id") @db.Uuid |
| title | title | String | no | no | - | - | - | - |
| summary | summary | String | no | no | - | - | - | - |
| proposalType | proposal_type | ProposalType | no | no | - | - | - | @map("proposal_type") |
| status | status | ProposalStatus | no | no | - | - | - | - |
| sourceMessageCount | source_message_count | Int | no | no | @default(0) @map("source_message_count") | - | - | @default(0) @map("source_message_count") |
| oldUnderstandingJson | old_understanding_json | Json? | yes | no | - | - | - | @map("old_understanding_json") |
| newUnderstandingJson | new_understanding_json | Json? | yes | no | - | - | - | @map("new_understanding_json") |
| impactSummaryJson | impact_summary_json | Json? | yes | no | - | - | - | @map("impact_summary_json") |
| externalEvidenceRefsJson | external_evidence_refs_json | Json? | yes | no | - | - | - | @map("external_evidence_refs_json") |
| acceptedBrainVersionId | accepted_brain_version_id | String? | yes | no | - | @db.Uuid | - | @map("accepted_brain_version_id") @db.Uuid |
| decisionRecordId | decision_record_id | String? | yes | no | - | @db.Uuid | - | @map("decision_record_id") @db.Uuid |
| acceptedBy | accepted_by | String? | yes | no | - | @db.Uuid | - | @map("accepted_by") @db.Uuid |
| acceptedAt | accepted_at | DateTime? | yes | no | - | @db.Timestamptz(6) | - | @map("accepted_at") @db.Timestamptz(6) |
| createdAt | created_at | DateTime | no | no | @default(now()) | @db.Timestamptz(6) | - | @default(now()) @map("created_at") @db.Timestamptz(6) |
| updatedAt | updated_at | DateTime | no | no | - | @db.Timestamptz(6) | - | @updatedAt @map("updated_at") @db.Timestamptz(6) |
| project | project | Project | no | no | - | - | @relation(fields: [projectId], references: [id]) | @relation(fields: [projectId], references: [id]) |
| acceptedBrainVersion | acceptedBrainVersion | ArtifactVersion? | yes | no | - | - | @relation("accepted_brain_versions", fields: [acceptedBrainVersionId], references: [id]) | @relation("accepted_brain_versions", fields: [acceptedBrainVersionId], references: [id]) |
| decisionRecord | decisionRecord | DecisionRecord? | yes | no | - | - | @relation(fields: [decisionRecordId], references: [id]) | @relation(fields: [decisionRecordId], references: [id]) |
| accepter | accepter | User? | yes | no | - | - | @relation("accepted_proposals", fields: [acceptedBy], references: [id]) | @relation("accepted_proposals", fields: [acceptedBy], references: [id]) |
| links | links | SpecChangeLink[] | no | yes | - | - | SpecChangeLink | - |
| generatedFromMessageInsights | generatedFromMessageInsights | MessageInsight[] | no | yes | - | - | @relation("generated_message_insights") | @relation("generated_message_insights") |
| generatedFromThreadInsights | generatedFromThreadInsights | ThreadInsight[] | no | yes | - | - | @relation("generated_thread_insights") | @relation("generated_thread_insights") |
| liveDocDrafts | liveDocDrafts | LiveDocSectionDraft[] | no | yes | - | - | @relation("live_doc_linked_proposal") | @relation("live_doc_linked_proposal") |
| liveDocRevisions | liveDocRevisions | LiveDocSectionRevision[] | no | yes | - | - | @relation("live_doc_revision_proposal") | @relation("live_doc_revision_proposal") |

Constraints and mappings:

- `@@map("spec_change_proposals")`


### SpecChangeLink

DB table: `spec_change_links`

Primary key: `id`

```prisma
model SpecChangeLink {
  id                   String             @id @default(uuid()) @db.Uuid
  specChangeProposalId String             @map("spec_change_proposal_id") @db.Uuid
  projectId            String             @map("project_id") @db.Uuid
  linkType             ChangeLinkType     @map("link_type")
  linkRefId            String             @map("link_ref_id")
  relationship         ChangeRelationship
  createdAt            DateTime           @default(now()) @map("created_at") @db.Timestamptz(6)
  proposal             SpecChangeProposal @relation(fields: [specChangeProposalId], references: [id])
  project              Project            @relation(fields: [projectId], references: [id])

  @@unique([specChangeProposalId, linkType, linkRefId, relationship])
  @@index([projectId, linkType, linkRefId])
  @@map("spec_change_links")
}
```

| Prisma field | DB column | Type | Optional | List | Default | DB type | Relation | Attributes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| id | id | String | no | no | @default(uuid()) | @db.Uuid | - | @id @default(uuid()) @db.Uuid |
| specChangeProposalId | spec_change_proposal_id | String | no | no | - | @db.Uuid | - | @map("spec_change_proposal_id") @db.Uuid |
| projectId | project_id | String | no | no | - | @db.Uuid | - | @map("project_id") @db.Uuid |
| linkType | link_type | ChangeLinkType | no | no | - | - | - | @map("link_type") |
| linkRefId | link_ref_id | String | no | no | - | - | - | @map("link_ref_id") |
| relationship | relationship | ChangeRelationship | no | no | - | - | - | - |
| createdAt | created_at | DateTime | no | no | @default(now()) | @db.Timestamptz(6) | - | @default(now()) @map("created_at") @db.Timestamptz(6) |
| proposal | proposal | SpecChangeProposal | no | no | - | - | @relation(fields: [specChangeProposalId], references: [id]) | @relation(fields: [specChangeProposalId], references: [id]) |
| project | project | Project | no | no | - | - | @relation(fields: [projectId], references: [id]) | @relation(fields: [projectId], references: [id]) |

Constraints and mappings:

- `@@unique([specChangeProposalId, linkType, linkRefId, relationship])`
- `@@index([projectId, linkType, linkRefId])`
- `@@map("spec_change_links")`


### DecisionRecord

DB table: `decision_records`

Primary key: `id`

```prisma
model DecisionRecord {
  id            String         @id @default(uuid()) @db.Uuid
  projectId     String         @map("project_id") @db.Uuid
  title         String
  statement     String
  status        DecisionStatus
  sourceSummary String?        @map("source_summary")
  acceptedBy    String?        @map("accepted_by") @db.Uuid
  acceptedAt    DateTime?      @map("accepted_at") @db.Timestamptz(6)
  createdAt     DateTime       @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt     DateTime       @updatedAt @map("updated_at") @db.Timestamptz(6)
  project       Project        @relation(fields: [projectId], references: [id])
  accepter      User?          @relation("accepted_decisions", fields: [acceptedBy], references: [id])
  proposals     SpecChangeProposal[]
  generatedFromMessageInsights MessageInsight[] @relation("generated_message_insights")
  generatedFromThreadInsights  ThreadInsight[]  @relation("generated_thread_insights")
  fdeEngineeringLinks FdeDecisionEngineeringLink[]

  @@map("decision_records")
}
```

| Prisma field | DB column | Type | Optional | List | Default | DB type | Relation | Attributes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| id | id | String | no | no | @default(uuid()) | @db.Uuid | - | @id @default(uuid()) @db.Uuid |
| projectId | project_id | String | no | no | - | @db.Uuid | - | @map("project_id") @db.Uuid |
| title | title | String | no | no | - | - | - | - |
| statement | statement | String | no | no | - | - | - | - |
| status | status | DecisionStatus | no | no | - | - | - | - |
| sourceSummary | source_summary | String? | yes | no | - | - | - | @map("source_summary") |
| acceptedBy | accepted_by | String? | yes | no | - | @db.Uuid | - | @map("accepted_by") @db.Uuid |
| acceptedAt | accepted_at | DateTime? | yes | no | - | @db.Timestamptz(6) | - | @map("accepted_at") @db.Timestamptz(6) |
| createdAt | created_at | DateTime | no | no | @default(now()) | @db.Timestamptz(6) | - | @default(now()) @map("created_at") @db.Timestamptz(6) |
| updatedAt | updated_at | DateTime | no | no | - | @db.Timestamptz(6) | - | @updatedAt @map("updated_at") @db.Timestamptz(6) |
| project | project | Project | no | no | - | - | @relation(fields: [projectId], references: [id]) | @relation(fields: [projectId], references: [id]) |
| accepter | accepter | User? | yes | no | - | - | @relation("accepted_decisions", fields: [acceptedBy], references: [id]) | @relation("accepted_decisions", fields: [acceptedBy], references: [id]) |
| proposals | proposals | SpecChangeProposal[] | no | yes | - | - | SpecChangeProposal | - |
| generatedFromMessageInsights | generatedFromMessageInsights | MessageInsight[] | no | yes | - | - | @relation("generated_message_insights") | @relation("generated_message_insights") |
| generatedFromThreadInsights | generatedFromThreadInsights | ThreadInsight[] | no | yes | - | - | @relation("generated_thread_insights") | @relation("generated_thread_insights") |
| fdeEngineeringLinks | fdeEngineeringLinks | FdeDecisionEngineeringLink[] | no | yes | - | - | FdeDecisionEngineeringLink | - |

Constraints and mappings:

- `@@map("decision_records")`


### CommunicationThread

DB table: `communication_threads`

Primary key: `id`

```prisma
model CommunicationThread {
  id                String                  @id @default(uuid()) @db.Uuid
  projectId         String                  @map("project_id") @db.Uuid
  connectorId       String                  @map("connector_id") @db.Uuid
  provider          CommunicationProvider
  providerThreadId  String                  @map("provider_thread_id")
  subject           String?
  normalizedSubject String?                 @map("normalized_subject")
  participantsJson  Json                    @map("participants_json")
  threadUrl         String?                 @map("thread_url")
  rawMetadataJson   Json?                   @map("raw_metadata_json")
  startedAt         DateTime?               @map("started_at") @db.Timestamptz(6)
  lastMessageAt     DateTime?               @map("last_message_at") @db.Timestamptz(6)
  createdAt         DateTime                @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt         DateTime                @updatedAt @map("updated_at") @db.Timestamptz(6)
  project           Project                 @relation(fields: [projectId], references: [id])
  connector         CommunicationConnector  @relation(fields: [connectorId], references: [id])
  messages          CommunicationMessage[]
  chunks            CommunicationMessageChunk[]
  messageInsights   MessageInsight[]
  threadInsights    ThreadInsight[]

  @@unique([connectorId, providerThreadId])
  @@index([projectId, provider, lastMessageAt(sort: Desc)])
  @@index([connectorId, lastMessageAt(sort: Desc)])
  @@map("communication_threads")
}
```

| Prisma field | DB column | Type | Optional | List | Default | DB type | Relation | Attributes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| id | id | String | no | no | @default(uuid()) | @db.Uuid | - | @id @default(uuid()) @db.Uuid |
| projectId | project_id | String | no | no | - | @db.Uuid | - | @map("project_id") @db.Uuid |
| connectorId | connector_id | String | no | no | - | @db.Uuid | - | @map("connector_id") @db.Uuid |
| provider | provider | CommunicationProvider | no | no | - | - | - | - |
| providerThreadId | provider_thread_id | String | no | no | - | - | - | @map("provider_thread_id") |
| subject | subject | String? | yes | no | - | - | - | - |
| normalizedSubject | normalized_subject | String? | yes | no | - | - | - | @map("normalized_subject") |
| participantsJson | participants_json | Json | no | no | - | - | - | @map("participants_json") |
| threadUrl | thread_url | String? | yes | no | - | - | - | @map("thread_url") |
| rawMetadataJson | raw_metadata_json | Json? | yes | no | - | - | - | @map("raw_metadata_json") |
| startedAt | started_at | DateTime? | yes | no | - | @db.Timestamptz(6) | - | @map("started_at") @db.Timestamptz(6) |
| lastMessageAt | last_message_at | DateTime? | yes | no | - | @db.Timestamptz(6) | - | @map("last_message_at") @db.Timestamptz(6) |
| createdAt | created_at | DateTime | no | no | @default(now()) | @db.Timestamptz(6) | - | @default(now()) @map("created_at") @db.Timestamptz(6) |
| updatedAt | updated_at | DateTime | no | no | - | @db.Timestamptz(6) | - | @updatedAt @map("updated_at") @db.Timestamptz(6) |
| project | project | Project | no | no | - | - | @relation(fields: [projectId], references: [id]) | @relation(fields: [projectId], references: [id]) |
| connector | connector | CommunicationConnector | no | no | - | - | @relation(fields: [connectorId], references: [id]) | @relation(fields: [connectorId], references: [id]) |
| messages | messages | CommunicationMessage[] | no | yes | - | - | CommunicationMessage | - |
| chunks | chunks | CommunicationMessageChunk[] | no | yes | - | - | CommunicationMessageChunk | - |
| messageInsights | messageInsights | MessageInsight[] | no | yes | - | - | MessageInsight | - |
| threadInsights | threadInsights | ThreadInsight[] | no | yes | - | - | ThreadInsight | - |

Constraints and mappings:

- `@@unique([connectorId, providerThreadId])`
- `@@index([projectId, provider, lastMessageAt(sort: Desc)])`
- `@@index([connectorId, lastMessageAt(sort: Desc)])`
- `@@map("communication_threads")`


### CommunicationMessage

DB table: `communication_messages`

Primary key: `id`

```prisma
model CommunicationMessage {
  id                String                     @id @default(uuid()) @db.Uuid
  projectId         String                     @map("project_id") @db.Uuid
  connectorId       String                     @map("connector_id") @db.Uuid
  threadId          String                     @map("thread_id") @db.Uuid
  provider          CommunicationProvider
  providerMessageId String                     @map("provider_message_id")
  providerPermalink String?                    @map("provider_permalink")
  senderLabel       String                     @map("sender_label")
  senderExternalRef String?                    @map("sender_external_ref")
  senderEmail       String?                    @map("sender_email")
  sentAt            DateTime                   @map("sent_at") @db.Timestamptz(6)
  bodyText          String                     @map("body_text")
  bodyHtml          String?                    @map("body_html")
  bodyHash          String                     @map("body_hash")
  messageType       CommunicationMessageType @map("message_type")
  isEdited          Boolean                  @default(false) @map("is_edited")
  isDeletedByProvider Boolean                @default(false) @map("is_deleted_by_provider")
  replyToMessageId  String?                  @map("reply_to_message_id") @db.Uuid
  rawMetadataJson   Json?                    @map("raw_metadata_json")
  createdAt         DateTime                 @default(now()) @map("created_at") @db.Timestamptz(6)
  project           Project                  @relation(fields: [projectId], references: [id])
  connector         CommunicationConnector   @relation(fields: [connectorId], references: [id])
  thread            CommunicationThread      @relation(fields: [threadId], references: [id])
  replyTo           CommunicationMessage?    @relation("message_reply", fields: [replyToMessageId], references: [id])
  replies           CommunicationMessage[]   @relation("message_reply")
  revisions         CommunicationMessageRevision[]
  attachments       CommunicationAttachment[]
  chunks            CommunicationMessageChunk[]
  insights          MessageInsight[]

  @@unique([connectorId, providerMessageId])
  @@index([projectId, provider, sentAt(sort: Desc)])
  @@index([threadId, sentAt(sort: Desc)])
  @@map("communication_messages")
}
```

| Prisma field | DB column | Type | Optional | List | Default | DB type | Relation | Attributes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| id | id | String | no | no | @default(uuid()) | @db.Uuid | - | @id @default(uuid()) @db.Uuid |
| projectId | project_id | String | no | no | - | @db.Uuid | - | @map("project_id") @db.Uuid |
| connectorId | connector_id | String | no | no | - | @db.Uuid | - | @map("connector_id") @db.Uuid |
| threadId | thread_id | String | no | no | - | @db.Uuid | - | @map("thread_id") @db.Uuid |
| provider | provider | CommunicationProvider | no | no | - | - | - | - |
| providerMessageId | provider_message_id | String | no | no | - | - | - | @map("provider_message_id") |
| providerPermalink | provider_permalink | String? | yes | no | - | - | - | @map("provider_permalink") |
| senderLabel | sender_label | String | no | no | - | - | - | @map("sender_label") |
| senderExternalRef | sender_external_ref | String? | yes | no | - | - | - | @map("sender_external_ref") |
| senderEmail | sender_email | String? | yes | no | - | - | - | @map("sender_email") |
| sentAt | sent_at | DateTime | no | no | - | @db.Timestamptz(6) | - | @map("sent_at") @db.Timestamptz(6) |
| bodyText | body_text | String | no | no | - | - | - | @map("body_text") |
| bodyHtml | body_html | String? | yes | no | - | - | - | @map("body_html") |
| bodyHash | body_hash | String | no | no | - | - | - | @map("body_hash") |
| messageType | message_type | CommunicationMessageType | no | no | - | - | - | @map("message_type") |
| isEdited | is_edited | Boolean | no | no | @default(false) @map("is_edited") | - | - | @default(false) @map("is_edited") |
| isDeletedByProvider | is_deleted_by_provider | Boolean | no | no | @default(false) @map("is_deleted_by_provider") | - | - | @default(false) @map("is_deleted_by_provider") |
| replyToMessageId | reply_to_message_id | String? | yes | no | - | @db.Uuid | - | @map("reply_to_message_id") @db.Uuid |
| rawMetadataJson | raw_metadata_json | Json? | yes | no | - | - | - | @map("raw_metadata_json") |
| createdAt | created_at | DateTime | no | no | @default(now()) | @db.Timestamptz(6) | - | @default(now()) @map("created_at") @db.Timestamptz(6) |
| project | project | Project | no | no | - | - | @relation(fields: [projectId], references: [id]) | @relation(fields: [projectId], references: [id]) |
| connector | connector | CommunicationConnector | no | no | - | - | @relation(fields: [connectorId], references: [id]) | @relation(fields: [connectorId], references: [id]) |
| thread | thread | CommunicationThread | no | no | - | - | @relation(fields: [threadId], references: [id]) | @relation(fields: [threadId], references: [id]) |
| replyTo | replyTo | CommunicationMessage? | yes | no | - | - | @relation("message_reply", fields: [replyToMessageId], references: [id]) | @relation("message_reply", fields: [replyToMessageId], references: [id]) |
| replies | replies | CommunicationMessage[] | no | yes | - | - | @relation("message_reply") | @relation("message_reply") |
| revisions | revisions | CommunicationMessageRevision[] | no | yes | - | - | CommunicationMessageRevision | - |
| attachments | attachments | CommunicationAttachment[] | no | yes | - | - | CommunicationAttachment | - |
| chunks | chunks | CommunicationMessageChunk[] | no | yes | - | - | CommunicationMessageChunk | - |
| insights | insights | MessageInsight[] | no | yes | - | - | MessageInsight | - |

Constraints and mappings:

- `@@unique([connectorId, providerMessageId])`
- `@@index([projectId, provider, sentAt(sort: Desc)])`
- `@@index([threadId, sentAt(sort: Desc)])`
- `@@map("communication_messages")`


### CommunicationMessageRevision

DB table: `communication_message_revisions`

Primary key: `id`

```prisma
model CommunicationMessageRevision {
  id             String                 @id @default(uuid()) @db.Uuid
  messageId      String                 @map("message_id") @db.Uuid
  projectId      String                 @map("project_id") @db.Uuid
  connectorId    String                 @map("connector_id") @db.Uuid
  provider       CommunicationProvider
  revisionIndex  Int                    @map("revision_index")
  bodyText       String                 @map("body_text")
  bodyHtml       String?                @map("body_html")
  bodyHash       String                 @map("body_hash")
  rawMetadataJson Json?                 @map("raw_metadata_json")
  editedAt       DateTime?              @map("edited_at") @db.Timestamptz(6)
  createdAt      DateTime               @default(now()) @map("created_at") @db.Timestamptz(6)
  message        CommunicationMessage   @relation(fields: [messageId], references: [id])
  project        Project                @relation(fields: [projectId], references: [id])
  connector      CommunicationConnector @relation(fields: [connectorId], references: [id])

  @@unique([messageId, revisionIndex])
  @@index([projectId, provider, createdAt(sort: Desc)])
  @@index([messageId, createdAt(sort: Desc)])
  @@map("communication_message_revisions")
}
```

| Prisma field | DB column | Type | Optional | List | Default | DB type | Relation | Attributes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| id | id | String | no | no | @default(uuid()) | @db.Uuid | - | @id @default(uuid()) @db.Uuid |
| messageId | message_id | String | no | no | - | @db.Uuid | - | @map("message_id") @db.Uuid |
| projectId | project_id | String | no | no | - | @db.Uuid | - | @map("project_id") @db.Uuid |
| connectorId | connector_id | String | no | no | - | @db.Uuid | - | @map("connector_id") @db.Uuid |
| provider | provider | CommunicationProvider | no | no | - | - | - | - |
| revisionIndex | revision_index | Int | no | no | - | - | - | @map("revision_index") |
| bodyText | body_text | String | no | no | - | - | - | @map("body_text") |
| bodyHtml | body_html | String? | yes | no | - | - | - | @map("body_html") |
| bodyHash | body_hash | String | no | no | - | - | - | @map("body_hash") |
| rawMetadataJson | raw_metadata_json | Json? | yes | no | - | - | - | @map("raw_metadata_json") |
| editedAt | edited_at | DateTime? | yes | no | - | @db.Timestamptz(6) | - | @map("edited_at") @db.Timestamptz(6) |
| createdAt | created_at | DateTime | no | no | @default(now()) | @db.Timestamptz(6) | - | @default(now()) @map("created_at") @db.Timestamptz(6) |
| message | message | CommunicationMessage | no | no | - | - | @relation(fields: [messageId], references: [id]) | @relation(fields: [messageId], references: [id]) |
| project | project | Project | no | no | - | - | @relation(fields: [projectId], references: [id]) | @relation(fields: [projectId], references: [id]) |
| connector | connector | CommunicationConnector | no | no | - | - | @relation(fields: [connectorId], references: [id]) | @relation(fields: [connectorId], references: [id]) |

Constraints and mappings:

- `@@unique([messageId, revisionIndex])`
- `@@index([projectId, provider, createdAt(sort: Desc)])`
- `@@index([messageId, createdAt(sort: Desc)])`
- `@@map("communication_message_revisions")`


### CommunicationAttachment

DB table: `communication_attachments`

Primary key: `id`

```prisma
model CommunicationAttachment {
  id                String                 @id @default(uuid()) @db.Uuid
  messageId         String                 @map("message_id") @db.Uuid
  projectId         String                 @map("project_id") @db.Uuid
  connectorId       String                 @map("connector_id") @db.Uuid
  provider          CommunicationProvider
  providerAttachmentId String?             @map("provider_attachment_id")
  filename          String?
  mimeType          String?                @map("mime_type")
  fileSize          BigInt?                @map("file_size")
  providerUrl       String?                @map("provider_url")
  storageStatus     AttachmentStorageStatus @default(metadata_only) @map("storage_status")
  fileKey           String?                @map("file_key")
  extractionText    String?                @map("extraction_text")
  rawMetadataJson   Json?                  @map("raw_metadata_json")
  createdAt         DateTime               @default(now()) @map("created_at") @db.Timestamptz(6)
  message           CommunicationMessage   @relation(fields: [messageId], references: [id])
  project           Project                @relation(fields: [projectId], references: [id])
  connector         CommunicationConnector @relation(fields: [connectorId], references: [id])

  @@unique([messageId, providerAttachmentId])
  @@index([projectId, provider, createdAt(sort: Desc)])
  @@index([messageId])
  @@map("communication_attachments")
}
```

| Prisma field | DB column | Type | Optional | List | Default | DB type | Relation | Attributes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| id | id | String | no | no | @default(uuid()) | @db.Uuid | - | @id @default(uuid()) @db.Uuid |
| messageId | message_id | String | no | no | - | @db.Uuid | - | @map("message_id") @db.Uuid |
| projectId | project_id | String | no | no | - | @db.Uuid | - | @map("project_id") @db.Uuid |
| connectorId | connector_id | String | no | no | - | @db.Uuid | - | @map("connector_id") @db.Uuid |
| provider | provider | CommunicationProvider | no | no | - | - | - | - |
| providerAttachmentId | provider_attachment_id | String? | yes | no | - | - | - | @map("provider_attachment_id") |
| filename | filename | String? | yes | no | - | - | - | - |
| mimeType | mime_type | String? | yes | no | - | - | - | @map("mime_type") |
| fileSize | file_size | BigInt? | yes | no | - | - | - | @map("file_size") |
| providerUrl | provider_url | String? | yes | no | - | - | - | @map("provider_url") |
| storageStatus | storage_status | AttachmentStorageStatus | no | no | @default(metadata_only) @map("storage_status") | - | - | @default(metadata_only) @map("storage_status") |
| fileKey | file_key | String? | yes | no | - | - | - | @map("file_key") |
| extractionText | extraction_text | String? | yes | no | - | - | - | @map("extraction_text") |
| rawMetadataJson | raw_metadata_json | Json? | yes | no | - | - | - | @map("raw_metadata_json") |
| createdAt | created_at | DateTime | no | no | @default(now()) | @db.Timestamptz(6) | - | @default(now()) @map("created_at") @db.Timestamptz(6) |
| message | message | CommunicationMessage | no | no | - | - | @relation(fields: [messageId], references: [id]) | @relation(fields: [messageId], references: [id]) |
| project | project | Project | no | no | - | - | @relation(fields: [projectId], references: [id]) | @relation(fields: [projectId], references: [id]) |
| connector | connector | CommunicationConnector | no | no | - | - | @relation(fields: [connectorId], references: [id]) | @relation(fields: [connectorId], references: [id]) |

Constraints and mappings:

- `@@unique([messageId, providerAttachmentId])`
- `@@index([projectId, provider, createdAt(sort: Desc)])`
- `@@index([messageId])`
- `@@map("communication_attachments")`


### CommunicationMessageChunk

DB table: `communication_message_chunks`

Primary key: `id`

```prisma
model CommunicationMessageChunk {
  id                String                  @id @default(uuid()) @db.Uuid
  messageId         String                  @map("message_id") @db.Uuid
  threadId          String                  @map("thread_id") @db.Uuid
  projectId         String                  @map("project_id") @db.Uuid
  connectorId       String                  @map("connector_id") @db.Uuid
  provider          CommunicationProvider
  chunkIndex        Int                     @map("chunk_index")
  content           String
  contextualContent String?                 @map("contextual_content")
  lexicalContent    String                  @map("lexical_content")
  embedding         Unsupported("vector(1536)")?
  tokenCount        Int                     @map("token_count")
  metadataJson      Json?                   @map("metadata_json")
  createdAt         DateTime                @default(now()) @map("created_at") @db.Timestamptz(6)
  message           CommunicationMessage    @relation(fields: [messageId], references: [id])
  thread            CommunicationThread     @relation(fields: [threadId], references: [id])
  project           Project                 @relation(fields: [projectId], references: [id])
  connector         CommunicationConnector  @relation(fields: [connectorId], references: [id])

  @@unique([messageId, chunkIndex])
  @@index([projectId, provider, threadId])
  @@index([messageId])
  @@map("communication_message_chunks")
}
```

| Prisma field | DB column | Type | Optional | List | Default | DB type | Relation | Attributes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| id | id | String | no | no | @default(uuid()) | @db.Uuid | - | @id @default(uuid()) @db.Uuid |
| messageId | message_id | String | no | no | - | @db.Uuid | - | @map("message_id") @db.Uuid |
| threadId | thread_id | String | no | no | - | @db.Uuid | - | @map("thread_id") @db.Uuid |
| projectId | project_id | String | no | no | - | @db.Uuid | - | @map("project_id") @db.Uuid |
| connectorId | connector_id | String | no | no | - | @db.Uuid | - | @map("connector_id") @db.Uuid |
| provider | provider | CommunicationProvider | no | no | - | - | - | - |
| chunkIndex | chunk_index | Int | no | no | - | - | - | @map("chunk_index") |
| content | content | String | no | no | - | - | - | - |
| contextualContent | contextual_content | String? | yes | no | - | - | - | @map("contextual_content") |
| lexicalContent | lexical_content | String | no | no | - | - | - | @map("lexical_content") |
| embedding | embedding | Unsupported("vector(1536)")? | yes | no | - | - | - | - |
| tokenCount | token_count | Int | no | no | - | - | - | @map("token_count") |
| metadataJson | metadata_json | Json? | yes | no | - | - | - | @map("metadata_json") |
| createdAt | created_at | DateTime | no | no | @default(now()) | @db.Timestamptz(6) | - | @default(now()) @map("created_at") @db.Timestamptz(6) |
| message | message | CommunicationMessage | no | no | - | - | @relation(fields: [messageId], references: [id]) | @relation(fields: [messageId], references: [id]) |
| thread | thread | CommunicationThread | no | no | - | - | @relation(fields: [threadId], references: [id]) | @relation(fields: [threadId], references: [id]) |
| project | project | Project | no | no | - | - | @relation(fields: [projectId], references: [id]) | @relation(fields: [projectId], references: [id]) |
| connector | connector | CommunicationConnector | no | no | - | - | @relation(fields: [connectorId], references: [id]) | @relation(fields: [connectorId], references: [id]) |

Constraints and mappings:

- `@@unique([messageId, chunkIndex])`
- `@@index([projectId, provider, threadId])`
- `@@index([messageId])`
- `@@map("communication_message_chunks")`


### CommunicationConnector

DB table: `communication_connectors`

Primary key: `id`

```prisma
model CommunicationConnector {
  id                String                       @id @default(uuid()) @db.Uuid
  projectId         String                       @map("project_id") @db.Uuid
  provider          CommunicationProvider
  accountLabel      String                       @map("account_label")
  status            CommunicationConnectorStatus
  credentialsRef    String?                      @map("credentials_ref")
  configJson        Json?                        @map("config_json")
  providerCursorJson Json?                       @map("provider_cursor_json")
  lastSyncedAt      DateTime?                    @map("last_synced_at") @db.Timestamptz(6)
  lastError         String?                      @map("last_error")
  createdBy         String                       @map("created_by") @db.Uuid
  createdAt         DateTime                     @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt         DateTime                     @updatedAt @map("updated_at") @db.Timestamptz(6)
  project           Project                      @relation(fields: [projectId], references: [id])
  creator           User                         @relation("created_connectors", fields: [createdBy], references: [id])
  syncRuns          CommunicationSyncRun[]
  threads           CommunicationThread[]
  messages          CommunicationMessage[]
  messageRevisions  CommunicationMessageRevision[]
  attachments       CommunicationAttachment[]
  messageChunks     CommunicationMessageChunk[]
  webhookEvents     ProviderWebhookEvent[]
  messageInsights   MessageInsight[]
  threadInsights    ThreadInsight[]

  @@unique([projectId, provider])
  @@index([projectId, status])
  @@map("communication_connectors")
}
```

| Prisma field | DB column | Type | Optional | List | Default | DB type | Relation | Attributes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| id | id | String | no | no | @default(uuid()) | @db.Uuid | - | @id @default(uuid()) @db.Uuid |
| projectId | project_id | String | no | no | - | @db.Uuid | - | @map("project_id") @db.Uuid |
| provider | provider | CommunicationProvider | no | no | - | - | - | - |
| accountLabel | account_label | String | no | no | - | - | - | @map("account_label") |
| status | status | CommunicationConnectorStatus | no | no | - | - | - | - |
| credentialsRef | credentials_ref | String? | yes | no | - | - | - | @map("credentials_ref") |
| configJson | config_json | Json? | yes | no | - | - | - | @map("config_json") |
| providerCursorJson | provider_cursor_json | Json? | yes | no | - | - | - | @map("provider_cursor_json") |
| lastSyncedAt | last_synced_at | DateTime? | yes | no | - | @db.Timestamptz(6) | - | @map("last_synced_at") @db.Timestamptz(6) |
| lastError | last_error | String? | yes | no | - | - | - | @map("last_error") |
| createdBy | created_by | String | no | no | - | @db.Uuid | - | @map("created_by") @db.Uuid |
| createdAt | created_at | DateTime | no | no | @default(now()) | @db.Timestamptz(6) | - | @default(now()) @map("created_at") @db.Timestamptz(6) |
| updatedAt | updated_at | DateTime | no | no | - | @db.Timestamptz(6) | - | @updatedAt @map("updated_at") @db.Timestamptz(6) |
| project | project | Project | no | no | - | - | @relation(fields: [projectId], references: [id]) | @relation(fields: [projectId], references: [id]) |
| creator | creator | User | no | no | - | - | @relation("created_connectors", fields: [createdBy], references: [id]) | @relation("created_connectors", fields: [createdBy], references: [id]) |
| syncRuns | syncRuns | CommunicationSyncRun[] | no | yes | - | - | CommunicationSyncRun | - |
| threads | threads | CommunicationThread[] | no | yes | - | - | CommunicationThread | - |
| messages | messages | CommunicationMessage[] | no | yes | - | - | CommunicationMessage | - |
| messageRevisions | messageRevisions | CommunicationMessageRevision[] | no | yes | - | - | CommunicationMessageRevision | - |
| attachments | attachments | CommunicationAttachment[] | no | yes | - | - | CommunicationAttachment | - |
| messageChunks | messageChunks | CommunicationMessageChunk[] | no | yes | - | - | CommunicationMessageChunk | - |
| webhookEvents | webhookEvents | ProviderWebhookEvent[] | no | yes | - | - | ProviderWebhookEvent | - |
| messageInsights | messageInsights | MessageInsight[] | no | yes | - | - | MessageInsight | - |
| threadInsights | threadInsights | ThreadInsight[] | no | yes | - | - | ThreadInsight | - |

Constraints and mappings:

- `@@unique([projectId, provider])`
- `@@index([projectId, status])`
- `@@map("communication_connectors")`


### CommunicationSyncRun

DB table: `communication_sync_runs`

Primary key: `id`

```prisma
model CommunicationSyncRun {
  id               String                   @id @default(uuid()) @db.Uuid
  connectorId      String                   @map("connector_id") @db.Uuid
  projectId        String                   @map("project_id") @db.Uuid
  provider         CommunicationProvider
  syncType         CommunicationSyncType    @map("sync_type")
  status           CommunicationSyncStatus
  cursorBeforeJson Json?                    @map("cursor_before_json")
  cursorAfterJson  Json?                    @map("cursor_after_json")
  summaryJson      Json?                    @map("summary_json")
  errorMessage     String?                  @map("error_message")
  startedAt        DateTime?                @map("started_at") @db.Timestamptz(6)
  finishedAt       DateTime?                @map("finished_at") @db.Timestamptz(6)
  createdAt        DateTime                 @default(now()) @map("created_at") @db.Timestamptz(6)
  connector        CommunicationConnector   @relation(fields: [connectorId], references: [id])
  project          Project                  @relation(fields: [projectId], references: [id])

  @@index([connectorId, createdAt(sort: Desc)])
  @@index([projectId, status])
  @@map("communication_sync_runs")
}
```

| Prisma field | DB column | Type | Optional | List | Default | DB type | Relation | Attributes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| id | id | String | no | no | @default(uuid()) | @db.Uuid | - | @id @default(uuid()) @db.Uuid |
| connectorId | connector_id | String | no | no | - | @db.Uuid | - | @map("connector_id") @db.Uuid |
| projectId | project_id | String | no | no | - | @db.Uuid | - | @map("project_id") @db.Uuid |
| provider | provider | CommunicationProvider | no | no | - | - | - | - |
| syncType | sync_type | CommunicationSyncType | no | no | - | - | - | @map("sync_type") |
| status | status | CommunicationSyncStatus | no | no | - | - | - | - |
| cursorBeforeJson | cursor_before_json | Json? | yes | no | - | - | - | @map("cursor_before_json") |
| cursorAfterJson | cursor_after_json | Json? | yes | no | - | - | - | @map("cursor_after_json") |
| summaryJson | summary_json | Json? | yes | no | - | - | - | @map("summary_json") |
| errorMessage | error_message | String? | yes | no | - | - | - | @map("error_message") |
| startedAt | started_at | DateTime? | yes | no | - | @db.Timestamptz(6) | - | @map("started_at") @db.Timestamptz(6) |
| finishedAt | finished_at | DateTime? | yes | no | - | @db.Timestamptz(6) | - | @map("finished_at") @db.Timestamptz(6) |
| createdAt | created_at | DateTime | no | no | @default(now()) | @db.Timestamptz(6) | - | @default(now()) @map("created_at") @db.Timestamptz(6) |
| connector | connector | CommunicationConnector | no | no | - | - | @relation(fields: [connectorId], references: [id]) | @relation(fields: [connectorId], references: [id]) |
| project | project | Project | no | no | - | - | @relation(fields: [projectId], references: [id]) | @relation(fields: [projectId], references: [id]) |

Constraints and mappings:

- `@@index([connectorId, createdAt(sort: Desc)])`
- `@@index([projectId, status])`
- `@@map("communication_sync_runs")`


### OAuthState

DB table: `oauth_states`

Primary key: `id`

```prisma
model OAuthState {
  id            String                 @id @default(uuid()) @db.Uuid
  orgId         String                 @map("org_id") @db.Uuid
  projectId     String                 @map("project_id") @db.Uuid
  provider      CommunicationProvider
  actorUserId   String                 @map("actor_user_id") @db.Uuid
  nonceHash     String                 @unique @map("nonce_hash")
  redirectAfter String?                @map("redirect_after")
  expiresAt     DateTime               @map("expires_at") @db.Timestamptz(6)
  usedAt        DateTime?              @map("used_at") @db.Timestamptz(6)
  createdAt     DateTime               @default(now()) @map("created_at") @db.Timestamptz(6)
  organization  Organization           @relation(fields: [orgId], references: [id])
  project       Project                @relation(fields: [projectId], references: [id])
  actor         User                   @relation("oauth_actor", fields: [actorUserId], references: [id])

  @@index([projectId, provider])
  @@index([expiresAt])
  @@map("oauth_states")
}
```

| Prisma field | DB column | Type | Optional | List | Default | DB type | Relation | Attributes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| id | id | String | no | no | @default(uuid()) | @db.Uuid | - | @id @default(uuid()) @db.Uuid |
| orgId | org_id | String | no | no | - | @db.Uuid | - | @map("org_id") @db.Uuid |
| projectId | project_id | String | no | no | - | @db.Uuid | - | @map("project_id") @db.Uuid |
| provider | provider | CommunicationProvider | no | no | - | - | - | - |
| actorUserId | actor_user_id | String | no | no | - | @db.Uuid | - | @map("actor_user_id") @db.Uuid |
| nonceHash | nonce_hash | String | no | no | - | - | - | @unique @map("nonce_hash") |
| redirectAfter | redirect_after | String? | yes | no | - | - | - | @map("redirect_after") |
| expiresAt | expires_at | DateTime | no | no | - | @db.Timestamptz(6) | - | @map("expires_at") @db.Timestamptz(6) |
| usedAt | used_at | DateTime? | yes | no | - | @db.Timestamptz(6) | - | @map("used_at") @db.Timestamptz(6) |
| createdAt | created_at | DateTime | no | no | @default(now()) | @db.Timestamptz(6) | - | @default(now()) @map("created_at") @db.Timestamptz(6) |
| organization | organization | Organization | no | no | - | - | @relation(fields: [orgId], references: [id]) | @relation(fields: [orgId], references: [id]) |
| project | project | Project | no | no | - | - | @relation(fields: [projectId], references: [id]) | @relation(fields: [projectId], references: [id]) |
| actor | actor | User | no | no | - | - | @relation("oauth_actor", fields: [actorUserId], references: [id]) | @relation("oauth_actor", fields: [actorUserId], references: [id]) |

Constraints and mappings:

- `@@index([projectId, provider])`
- `@@index([expiresAt])`
- `@@map("oauth_states")`


### ProviderWebhookEvent

DB table: `provider_webhook_events`

Primary key: `id`

```prisma
model ProviderWebhookEvent {
  id             String                 @id @default(uuid()) @db.Uuid
  provider       CommunicationProvider
  providerEventId String                @map("provider_event_id")
  connectorId    String?                @map("connector_id") @db.Uuid
  projectId      String?                @map("project_id") @db.Uuid
  eventType      String                 @map("event_type")
  rawPayloadHash String                 @map("raw_payload_hash")
  status         WebhookEventStatus
  receivedAt     DateTime               @map("received_at") @db.Timestamptz(6)
  processedAt    DateTime?              @map("processed_at") @db.Timestamptz(6)
  createdAt      DateTime               @default(now()) @map("created_at") @db.Timestamptz(6)
  connector      CommunicationConnector? @relation(fields: [connectorId], references: [id])
  project        Project?               @relation(fields: [projectId], references: [id])

  @@unique([provider, providerEventId])
  @@index([provider, receivedAt(sort: Desc)])
  @@index([projectId, status])
  @@map("provider_webhook_events")
}
```

| Prisma field | DB column | Type | Optional | List | Default | DB type | Relation | Attributes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| id | id | String | no | no | @default(uuid()) | @db.Uuid | - | @id @default(uuid()) @db.Uuid |
| provider | provider | CommunicationProvider | no | no | - | - | - | - |
| providerEventId | provider_event_id | String | no | no | - | - | - | @map("provider_event_id") |
| connectorId | connector_id | String? | yes | no | - | @db.Uuid | - | @map("connector_id") @db.Uuid |
| projectId | project_id | String? | yes | no | - | @db.Uuid | - | @map("project_id") @db.Uuid |
| eventType | event_type | String | no | no | - | - | - | @map("event_type") |
| rawPayloadHash | raw_payload_hash | String | no | no | - | - | - | @map("raw_payload_hash") |
| status | status | WebhookEventStatus | no | no | - | - | - | - |
| receivedAt | received_at | DateTime | no | no | - | @db.Timestamptz(6) | - | @map("received_at") @db.Timestamptz(6) |
| processedAt | processed_at | DateTime? | yes | no | - | @db.Timestamptz(6) | - | @map("processed_at") @db.Timestamptz(6) |
| createdAt | created_at | DateTime | no | no | @default(now()) | @db.Timestamptz(6) | - | @default(now()) @map("created_at") @db.Timestamptz(6) |
| connector | connector | CommunicationConnector? | yes | no | - | - | @relation(fields: [connectorId], references: [id]) | @relation(fields: [connectorId], references: [id]) |
| project | project | Project? | yes | no | - | - | @relation(fields: [projectId], references: [id]) | @relation(fields: [projectId], references: [id]) |

Constraints and mappings:

- `@@unique([provider, providerEventId])`
- `@@index([provider, receivedAt(sort: Desc)])`
- `@@index([projectId, status])`
- `@@map("provider_webhook_events")`


### MessageInsight

DB table: `message_insights`

Primary key: `id`

```prisma
model MessageInsight {
  id                   String                 @id @default(uuid()) @db.Uuid
  projectId            String                 @map("project_id") @db.Uuid
  connectorId          String                 @map("connector_id") @db.Uuid
  provider             CommunicationProvider
  messageId            String                 @map("message_id") @db.Uuid
  threadId             String                 @map("thread_id") @db.Uuid
  bodyHash             String                 @map("body_hash")
  insightType          MessageInsightType     @map("insight_type")
  status               MessageInsightStatus   @default(detected)
  summary              String
  confidence           Decimal                @db.Decimal(4, 3)
  shouldCreateProposal Boolean                @default(false) @map("should_create_proposal")
  shouldCreateDecision Boolean                @default(false) @map("should_create_decision")
  proposalType         ProposalType?          @map("proposal_type")
  affectedRefsJson     Json?                  @map("affected_refs_json")
  evidenceJson         Json?                  @map("evidence_json")
  oldUnderstandingJson Json?                  @map("old_understanding_json")
  newUnderstandingJson Json?                  @map("new_understanding_json")
  decisionStatement    String?                @map("decision_statement")
  impactSummaryJson    Json?                  @map("impact_summary_json")
  uncertaintyJson      Json?                  @map("uncertainty_json")
  modelJson            Json?                  @map("model_json")
  generatedProposalId  String?                @map("generated_proposal_id") @db.Uuid
  generatedDecisionId  String?                @map("generated_decision_id") @db.Uuid
  createdAt            DateTime               @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt            DateTime               @updatedAt @map("updated_at") @db.Timestamptz(6)
  project              Project                @relation(fields: [projectId], references: [id])
  connector            CommunicationConnector @relation(fields: [connectorId], references: [id])
  message              CommunicationMessage   @relation(fields: [messageId], references: [id])
  thread               CommunicationThread    @relation(fields: [threadId], references: [id])
  generatedProposal    SpecChangeProposal?    @relation("generated_message_insights", fields: [generatedProposalId], references: [id])
  generatedDecision    DecisionRecord?        @relation("generated_message_insights", fields: [generatedDecisionId], references: [id])

  @@unique([messageId, bodyHash])
  @@index([projectId, insightType, status])
  @@index([projectId, status, createdAt(sort: Desc)])
  @@index([threadId, createdAt(sort: Desc)])
  @@map("message_insights")
}
```

| Prisma field | DB column | Type | Optional | List | Default | DB type | Relation | Attributes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| id | id | String | no | no | @default(uuid()) | @db.Uuid | - | @id @default(uuid()) @db.Uuid |
| projectId | project_id | String | no | no | - | @db.Uuid | - | @map("project_id") @db.Uuid |
| connectorId | connector_id | String | no | no | - | @db.Uuid | - | @map("connector_id") @db.Uuid |
| provider | provider | CommunicationProvider | no | no | - | - | - | - |
| messageId | message_id | String | no | no | - | @db.Uuid | - | @map("message_id") @db.Uuid |
| threadId | thread_id | String | no | no | - | @db.Uuid | - | @map("thread_id") @db.Uuid |
| bodyHash | body_hash | String | no | no | - | - | - | @map("body_hash") |
| insightType | insight_type | MessageInsightType | no | no | - | - | - | @map("insight_type") |
| status | status | MessageInsightStatus | no | no | @default(detected) | - | - | @default(detected) |
| summary | summary | String | no | no | - | - | - | - |
| confidence | confidence | Decimal | no | no | - | @db.Decimal(4, 3) | - | @db.Decimal(4, 3) |
| shouldCreateProposal | should_create_proposal | Boolean | no | no | @default(false) @map("should_create_proposal") | - | - | @default(false) @map("should_create_proposal") |
| shouldCreateDecision | should_create_decision | Boolean | no | no | @default(false) @map("should_create_decision") | - | - | @default(false) @map("should_create_decision") |
| proposalType | proposal_type | ProposalType? | yes | no | - | - | - | @map("proposal_type") |
| affectedRefsJson | affected_refs_json | Json? | yes | no | - | - | - | @map("affected_refs_json") |
| evidenceJson | evidence_json | Json? | yes | no | - | - | - | @map("evidence_json") |
| oldUnderstandingJson | old_understanding_json | Json? | yes | no | - | - | - | @map("old_understanding_json") |
| newUnderstandingJson | new_understanding_json | Json? | yes | no | - | - | - | @map("new_understanding_json") |
| decisionStatement | decision_statement | String? | yes | no | - | - | - | @map("decision_statement") |
| impactSummaryJson | impact_summary_json | Json? | yes | no | - | - | - | @map("impact_summary_json") |
| uncertaintyJson | uncertainty_json | Json? | yes | no | - | - | - | @map("uncertainty_json") |
| modelJson | model_json | Json? | yes | no | - | - | - | @map("model_json") |
| generatedProposalId | generated_proposal_id | String? | yes | no | - | @db.Uuid | - | @map("generated_proposal_id") @db.Uuid |
| generatedDecisionId | generated_decision_id | String? | yes | no | - | @db.Uuid | - | @map("generated_decision_id") @db.Uuid |
| createdAt | created_at | DateTime | no | no | @default(now()) | @db.Timestamptz(6) | - | @default(now()) @map("created_at") @db.Timestamptz(6) |
| updatedAt | updated_at | DateTime | no | no | - | @db.Timestamptz(6) | - | @updatedAt @map("updated_at") @db.Timestamptz(6) |
| project | project | Project | no | no | - | - | @relation(fields: [projectId], references: [id]) | @relation(fields: [projectId], references: [id]) |
| connector | connector | CommunicationConnector | no | no | - | - | @relation(fields: [connectorId], references: [id]) | @relation(fields: [connectorId], references: [id]) |
| message | message | CommunicationMessage | no | no | - | - | @relation(fields: [messageId], references: [id]) | @relation(fields: [messageId], references: [id]) |
| thread | thread | CommunicationThread | no | no | - | - | @relation(fields: [threadId], references: [id]) | @relation(fields: [threadId], references: [id]) |
| generatedProposal | generatedProposal | SpecChangeProposal? | yes | no | - | - | @relation("generated_message_insights", fields: [generatedProposalId], references: [id]) | @relation("generated_message_insights", fields: [generatedProposalId], references: [id]) |
| generatedDecision | generatedDecision | DecisionRecord? | yes | no | - | - | @relation("generated_message_insights", fields: [generatedDecisionId], references: [id]) | @relation("generated_message_insights", fields: [generatedDecisionId], references: [id]) |

Constraints and mappings:

- `@@unique([messageId, bodyHash])`
- `@@index([projectId, insightType, status])`
- `@@index([projectId, status, createdAt(sort: Desc)])`
- `@@index([threadId, createdAt(sort: Desc)])`
- `@@map("message_insights")`


### ThreadInsight

DB table: `thread_insights`

Primary key: `id`

```prisma
model ThreadInsight {
  id                   String                 @id @default(uuid()) @db.Uuid
  projectId            String                 @map("project_id") @db.Uuid
  connectorId          String                 @map("connector_id") @db.Uuid
  provider             CommunicationProvider
  threadId             String                 @map("thread_id") @db.Uuid
  threadStateHash      String                 @map("thread_state_hash")
  insightType          MessageInsightType     @map("insight_type")
  status               MessageInsightStatus   @default(detected)
  summary              String
  confidence           Decimal                @db.Decimal(4, 3)
  shouldCreateProposal Boolean                @default(false) @map("should_create_proposal")
  shouldCreateDecision Boolean                @default(false) @map("should_create_decision")
  proposalType         ProposalType?          @map("proposal_type")
  sourceMessageIdsJson Json                   @map("source_message_ids_json")
  affectedRefsJson     Json?                  @map("affected_refs_json")
  evidenceJson         Json?                  @map("evidence_json")
  oldUnderstandingJson Json?                  @map("old_understanding_json")
  newUnderstandingJson Json?                  @map("new_understanding_json")
  decisionStatement    String?                @map("decision_statement")
  impactSummaryJson    Json?                  @map("impact_summary_json")
  uncertaintyJson      Json?                  @map("uncertainty_json")
  modelJson            Json?                  @map("model_json")
  generatedProposalId  String?                @map("generated_proposal_id") @db.Uuid
  generatedDecisionId  String?                @map("generated_decision_id") @db.Uuid
  createdAt            DateTime               @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt            DateTime               @updatedAt @map("updated_at") @db.Timestamptz(6)
  project              Project                @relation(fields: [projectId], references: [id])
  connector            CommunicationConnector @relation(fields: [connectorId], references: [id])
  thread               CommunicationThread    @relation(fields: [threadId], references: [id])
  generatedProposal    SpecChangeProposal?    @relation("generated_thread_insights", fields: [generatedProposalId], references: [id])
  generatedDecision    DecisionRecord?        @relation("generated_thread_insights", fields: [generatedDecisionId], references: [id])

  @@unique([threadId, threadStateHash])
  @@index([projectId, insightType, status])
  @@index([projectId, status, createdAt(sort: Desc)])
  @@index([threadId, createdAt(sort: Desc)])
  @@map("thread_insights")
}
```

| Prisma field | DB column | Type | Optional | List | Default | DB type | Relation | Attributes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| id | id | String | no | no | @default(uuid()) | @db.Uuid | - | @id @default(uuid()) @db.Uuid |
| projectId | project_id | String | no | no | - | @db.Uuid | - | @map("project_id") @db.Uuid |
| connectorId | connector_id | String | no | no | - | @db.Uuid | - | @map("connector_id") @db.Uuid |
| provider | provider | CommunicationProvider | no | no | - | - | - | - |
| threadId | thread_id | String | no | no | - | @db.Uuid | - | @map("thread_id") @db.Uuid |
| threadStateHash | thread_state_hash | String | no | no | - | - | - | @map("thread_state_hash") |
| insightType | insight_type | MessageInsightType | no | no | - | - | - | @map("insight_type") |
| status | status | MessageInsightStatus | no | no | @default(detected) | - | - | @default(detected) |
| summary | summary | String | no | no | - | - | - | - |
| confidence | confidence | Decimal | no | no | - | @db.Decimal(4, 3) | - | @db.Decimal(4, 3) |
| shouldCreateProposal | should_create_proposal | Boolean | no | no | @default(false) @map("should_create_proposal") | - | - | @default(false) @map("should_create_proposal") |
| shouldCreateDecision | should_create_decision | Boolean | no | no | @default(false) @map("should_create_decision") | - | - | @default(false) @map("should_create_decision") |
| proposalType | proposal_type | ProposalType? | yes | no | - | - | - | @map("proposal_type") |
| sourceMessageIdsJson | source_message_ids_json | Json | no | no | - | - | - | @map("source_message_ids_json") |
| affectedRefsJson | affected_refs_json | Json? | yes | no | - | - | - | @map("affected_refs_json") |
| evidenceJson | evidence_json | Json? | yes | no | - | - | - | @map("evidence_json") |
| oldUnderstandingJson | old_understanding_json | Json? | yes | no | - | - | - | @map("old_understanding_json") |
| newUnderstandingJson | new_understanding_json | Json? | yes | no | - | - | - | @map("new_understanding_json") |
| decisionStatement | decision_statement | String? | yes | no | - | - | - | @map("decision_statement") |
| impactSummaryJson | impact_summary_json | Json? | yes | no | - | - | - | @map("impact_summary_json") |
| uncertaintyJson | uncertainty_json | Json? | yes | no | - | - | - | @map("uncertainty_json") |
| modelJson | model_json | Json? | yes | no | - | - | - | @map("model_json") |
| generatedProposalId | generated_proposal_id | String? | yes | no | - | @db.Uuid | - | @map("generated_proposal_id") @db.Uuid |
| generatedDecisionId | generated_decision_id | String? | yes | no | - | @db.Uuid | - | @map("generated_decision_id") @db.Uuid |
| createdAt | created_at | DateTime | no | no | @default(now()) | @db.Timestamptz(6) | - | @default(now()) @map("created_at") @db.Timestamptz(6) |
| updatedAt | updated_at | DateTime | no | no | - | @db.Timestamptz(6) | - | @updatedAt @map("updated_at") @db.Timestamptz(6) |
| project | project | Project | no | no | - | - | @relation(fields: [projectId], references: [id]) | @relation(fields: [projectId], references: [id]) |
| connector | connector | CommunicationConnector | no | no | - | - | @relation(fields: [connectorId], references: [id]) | @relation(fields: [connectorId], references: [id]) |
| thread | thread | CommunicationThread | no | no | - | - | @relation(fields: [threadId], references: [id]) | @relation(fields: [threadId], references: [id]) |
| generatedProposal | generatedProposal | SpecChangeProposal? | yes | no | - | - | @relation("generated_thread_insights", fields: [generatedProposalId], references: [id]) | @relation("generated_thread_insights", fields: [generatedProposalId], references: [id]) |
| generatedDecision | generatedDecision | DecisionRecord? | yes | no | - | - | @relation("generated_thread_insights", fields: [generatedDecisionId], references: [id]) | @relation("generated_thread_insights", fields: [generatedDecisionId], references: [id]) |

Constraints and mappings:

- `@@unique([threadId, threadStateHash])`
- `@@index([projectId, insightType, status])`
- `@@index([projectId, status, createdAt(sort: Desc)])`
- `@@index([threadId, createdAt(sort: Desc)])`
- `@@map("thread_insights")`


### AuditEvent

DB table: `audit_events`

Primary key: `id`

```prisma
model AuditEvent {
  id          String      @id @default(uuid()) @db.Uuid
  projectId   String?     @map("project_id") @db.Uuid
  orgId       String      @map("org_id") @db.Uuid
  actorUserId String?     @map("actor_user_id") @db.Uuid
  eventType   String      @map("event_type")
  entityType  String      @map("entity_type")
  entityId    String?     @map("entity_id")
  payloadJson Json        @map("payload_json")
  createdAt   DateTime    @default(now()) @map("created_at") @db.Timestamptz(6)
  project     Project?    @relation(fields: [projectId], references: [id])
  organization Organization @relation(fields: [orgId], references: [id])
  actor       User?       @relation(fields: [actorUserId], references: [id])

  @@index([projectId, createdAt(sort: Desc)])
  @@index([orgId, createdAt(sort: Desc)])
  @@index([actorUserId, createdAt(sort: Desc)])
  @@index([orgId, eventType, createdAt(sort: Desc)])
  @@map("audit_events")
}
```

| Prisma field | DB column | Type | Optional | List | Default | DB type | Relation | Attributes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| id | id | String | no | no | @default(uuid()) | @db.Uuid | - | @id @default(uuid()) @db.Uuid |
| projectId | project_id | String? | yes | no | - | @db.Uuid | - | @map("project_id") @db.Uuid |
| orgId | org_id | String | no | no | - | @db.Uuid | - | @map("org_id") @db.Uuid |
| actorUserId | actor_user_id | String? | yes | no | - | @db.Uuid | - | @map("actor_user_id") @db.Uuid |
| eventType | event_type | String | no | no | - | - | - | @map("event_type") |
| entityType | entity_type | String | no | no | - | - | - | @map("entity_type") |
| entityId | entity_id | String? | yes | no | - | - | - | @map("entity_id") |
| payloadJson | payload_json | Json | no | no | - | - | - | @map("payload_json") |
| createdAt | created_at | DateTime | no | no | @default(now()) | @db.Timestamptz(6) | - | @default(now()) @map("created_at") @db.Timestamptz(6) |
| project | project | Project? | yes | no | - | - | @relation(fields: [projectId], references: [id]) | @relation(fields: [projectId], references: [id]) |
| organization | organization | Organization | no | no | - | - | @relation(fields: [orgId], references: [id]) | @relation(fields: [orgId], references: [id]) |
| actor | actor | User? | yes | no | - | - | @relation(fields: [actorUserId], references: [id]) | @relation(fields: [actorUserId], references: [id]) |

Constraints and mappings:

- `@@index([projectId, createdAt(sort: Desc)])`
- `@@index([orgId, createdAt(sort: Desc)])`
- `@@index([actorUserId, createdAt(sort: Desc)])`
- `@@index([orgId, eventType, createdAt(sort: Desc)])`
- `@@map("audit_events")`


### SocratesSession

DB table: `socrates_sessions`

Primary key: `id`

```prisma
model SocratesSession {
  id              String                   @id @default(uuid()) @db.Uuid
  projectId       String                   @map("project_id") @db.Uuid
  userId          String                   @map("user_id") @db.Uuid
  pageContext     SocratesPageContext       @map("page_context")
  selectedRefType SocratesSelectedRefType? @map("selected_ref_type")
  selectedRefId   String?                  @map("selected_ref_id") @db.Uuid
  viewerStateJson Json?                    @map("viewer_state_json")
  createdAt       DateTime                 @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt       DateTime                 @updatedAt @map("updated_at") @db.Timestamptz(6)
  project         Project                  @relation(fields: [projectId], references: [id])
  user            User                     @relation("socrates_sessions", fields: [userId], references: [id])
  messages        SocratesMessage[]
  suggestions     SocratesSuggestion[]
  actions         SocratesAction[]

  @@index([projectId, pageContext])
  @@map("socrates_sessions")
}
```

| Prisma field | DB column | Type | Optional | List | Default | DB type | Relation | Attributes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| id | id | String | no | no | @default(uuid()) | @db.Uuid | - | @id @default(uuid()) @db.Uuid |
| projectId | project_id | String | no | no | - | @db.Uuid | - | @map("project_id") @db.Uuid |
| userId | user_id | String | no | no | - | @db.Uuid | - | @map("user_id") @db.Uuid |
| pageContext | page_context | SocratesPageContext | no | no | - | - | - | @map("page_context") |
| selectedRefType | selected_ref_type | SocratesSelectedRefType? | yes | no | - | - | - | @map("selected_ref_type") |
| selectedRefId | selected_ref_id | String? | yes | no | - | @db.Uuid | - | @map("selected_ref_id") @db.Uuid |
| viewerStateJson | viewer_state_json | Json? | yes | no | - | - | - | @map("viewer_state_json") |
| createdAt | created_at | DateTime | no | no | @default(now()) | @db.Timestamptz(6) | - | @default(now()) @map("created_at") @db.Timestamptz(6) |
| updatedAt | updated_at | DateTime | no | no | - | @db.Timestamptz(6) | - | @updatedAt @map("updated_at") @db.Timestamptz(6) |
| project | project | Project | no | no | - | - | @relation(fields: [projectId], references: [id]) | @relation(fields: [projectId], references: [id]) |
| user | user | User | no | no | - | - | @relation("socrates_sessions", fields: [userId], references: [id]) | @relation("socrates_sessions", fields: [userId], references: [id]) |
| messages | messages | SocratesMessage[] | no | yes | - | - | SocratesMessage | - |
| suggestions | suggestions | SocratesSuggestion[] | no | yes | - | - | SocratesSuggestion | - |
| actions | actions | SocratesAction[] | no | yes | - | - | SocratesAction | - |

Constraints and mappings:

- `@@index([projectId, pageContext])`
- `@@map("socrates_sessions")`


### SocratesMessage

DB table: `socrates_messages`

Primary key: `id`

```prisma
model SocratesMessage {
  id             String                  @id @default(uuid()) @db.Uuid
  sessionId      String                  @map("session_id") @db.Uuid
  role           SocratesMessageRole
  content        String
  answerPayloadJson Json?                   @map("answer_payload_json")
  responseStatus SocratesResponseStatus? @map("response_status")
  createdAt      DateTime                @default(now()) @map("created_at") @db.Timestamptz(6)
  session        SocratesSession         @relation(fields: [sessionId], references: [id])
  citations      SocratesCitation[]
  openTargets    SocratesOpenTarget[]
  proposedActions SocratesAction[] @relation("socrates_action_proposed_messages")

  @@index([sessionId])
  @@index([sessionId, createdAt(sort: Desc)])
  @@map("socrates_messages")
}
```

| Prisma field | DB column | Type | Optional | List | Default | DB type | Relation | Attributes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| id | id | String | no | no | @default(uuid()) | @db.Uuid | - | @id @default(uuid()) @db.Uuid |
| sessionId | session_id | String | no | no | - | @db.Uuid | - | @map("session_id") @db.Uuid |
| role | role | SocratesMessageRole | no | no | - | - | - | - |
| content | content | String | no | no | - | - | - | - |
| answerPayloadJson | answer_payload_json | Json? | yes | no | - | - | - | @map("answer_payload_json") |
| responseStatus | response_status | SocratesResponseStatus? | yes | no | - | - | - | @map("response_status") |
| createdAt | created_at | DateTime | no | no | @default(now()) | @db.Timestamptz(6) | - | @default(now()) @map("created_at") @db.Timestamptz(6) |
| session | session | SocratesSession | no | no | - | - | @relation(fields: [sessionId], references: [id]) | @relation(fields: [sessionId], references: [id]) |
| citations | citations | SocratesCitation[] | no | yes | - | - | SocratesCitation | - |
| openTargets | openTargets | SocratesOpenTarget[] | no | yes | - | - | SocratesOpenTarget | - |
| proposedActions | proposedActions | SocratesAction[] | no | yes | - | - | @relation("socrates_action_proposed_messages") | @relation("socrates_action_proposed_messages") |

Constraints and mappings:

- `@@index([sessionId])`
- `@@index([sessionId, createdAt(sort: Desc)])`
- `@@map("socrates_messages")`


### SocratesCitation

DB table: `socrates_citations`

Primary key: `id`

```prisma
model SocratesCitation {
  id                 String               @id @default(uuid()) @db.Uuid
  assistantMessageId String               @map("assistant_message_id") @db.Uuid
  projectId          String               @map("project_id") @db.Uuid
  citationType       SocratesCitationType @map("citation_type")
  refId              String               @map("ref_id") @db.Uuid
  label              String
  pageNumber         Int?                 @map("page_number")
  confidence         Decimal?             @db.Decimal(4, 3)
  orderIndex         Int                  @map("order_index")
  createdAt          DateTime             @default(now()) @map("created_at") @db.Timestamptz(6)
  assistantMessage   SocratesMessage      @relation(fields: [assistantMessageId], references: [id])

  @@index([assistantMessageId])
  @@index([projectId, citationType, refId])
  @@map("socrates_citations")
}
```

| Prisma field | DB column | Type | Optional | List | Default | DB type | Relation | Attributes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| id | id | String | no | no | @default(uuid()) | @db.Uuid | - | @id @default(uuid()) @db.Uuid |
| assistantMessageId | assistant_message_id | String | no | no | - | @db.Uuid | - | @map("assistant_message_id") @db.Uuid |
| projectId | project_id | String | no | no | - | @db.Uuid | - | @map("project_id") @db.Uuid |
| citationType | citation_type | SocratesCitationType | no | no | - | - | - | @map("citation_type") |
| refId | ref_id | String | no | no | - | @db.Uuid | - | @map("ref_id") @db.Uuid |
| label | label | String | no | no | - | - | - | - |
| pageNumber | page_number | Int? | yes | no | - | - | - | @map("page_number") |
| confidence | confidence | Decimal? | yes | no | - | @db.Decimal(4, 3) | - | @db.Decimal(4, 3) |
| orderIndex | order_index | Int | no | no | - | - | - | @map("order_index") |
| createdAt | created_at | DateTime | no | no | @default(now()) | @db.Timestamptz(6) | - | @default(now()) @map("created_at") @db.Timestamptz(6) |
| assistantMessage | assistantMessage | SocratesMessage | no | no | - | - | @relation(fields: [assistantMessageId], references: [id]) | @relation(fields: [assistantMessageId], references: [id]) |

Constraints and mappings:

- `@@index([assistantMessageId])`
- `@@index([projectId, citationType, refId])`
- `@@map("socrates_citations")`


### SocratesOpenTarget

DB table: `socrates_open_targets`

Primary key: `id`

```prisma
model SocratesOpenTarget {
  id                 String                 @id @default(uuid()) @db.Uuid
  assistantMessageId String                 @map("assistant_message_id") @db.Uuid
  targetType         SocratesOpenTargetType @map("target_type")
  targetPayloadJson  Json                   @map("target_payload_json")
  orderIndex         Int                    @map("order_index")
  createdAt          DateTime               @default(now()) @map("created_at") @db.Timestamptz(6)
  assistantMessage   SocratesMessage        @relation(fields: [assistantMessageId], references: [id])

  @@index([assistantMessageId])
  @@map("socrates_open_targets")
}
```

| Prisma field | DB column | Type | Optional | List | Default | DB type | Relation | Attributes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| id | id | String | no | no | @default(uuid()) | @db.Uuid | - | @id @default(uuid()) @db.Uuid |
| assistantMessageId | assistant_message_id | String | no | no | - | @db.Uuid | - | @map("assistant_message_id") @db.Uuid |
| targetType | target_type | SocratesOpenTargetType | no | no | - | - | - | @map("target_type") |
| targetPayloadJson | target_payload_json | Json | no | no | - | - | - | @map("target_payload_json") |
| orderIndex | order_index | Int | no | no | - | - | - | @map("order_index") |
| createdAt | created_at | DateTime | no | no | @default(now()) | @db.Timestamptz(6) | - | @default(now()) @map("created_at") @db.Timestamptz(6) |
| assistantMessage | assistantMessage | SocratesMessage | no | no | - | - | @relation(fields: [assistantMessageId], references: [id]) | @relation(fields: [assistantMessageId], references: [id]) |

Constraints and mappings:

- `@@index([assistantMessageId])`
- `@@map("socrates_open_targets")`


### SocratesSuggestion

DB table: `socrates_suggestions`

Primary key: `id`

```prisma
model SocratesSuggestion {
  id              String          @id @default(uuid()) @db.Uuid
  sessionId       String          @map("session_id") @db.Uuid
  pageContext     SocratesPageContext @map("page_context")
  suggestionsJson Json            @map("suggestions_json")
  createdAt       DateTime        @default(now()) @map("created_at") @db.Timestamptz(6)
  expiresAt       DateTime?       @map("expires_at") @db.Timestamptz(6)
  session         SocratesSession @relation(fields: [sessionId], references: [id])

  @@index([sessionId, pageContext])
  @@index([sessionId, pageContext, expiresAt(sort: Desc)])
  @@map("socrates_suggestions")
}
```

| Prisma field | DB column | Type | Optional | List | Default | DB type | Relation | Attributes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| id | id | String | no | no | @default(uuid()) | @db.Uuid | - | @id @default(uuid()) @db.Uuid |
| sessionId | session_id | String | no | no | - | @db.Uuid | - | @map("session_id") @db.Uuid |
| pageContext | page_context | SocratesPageContext | no | no | - | - | - | @map("page_context") |
| suggestionsJson | suggestions_json | Json | no | no | - | - | - | @map("suggestions_json") |
| createdAt | created_at | DateTime | no | no | @default(now()) | @db.Timestamptz(6) | - | @default(now()) @map("created_at") @db.Timestamptz(6) |
| expiresAt | expires_at | DateTime? | yes | no | - | @db.Timestamptz(6) | - | @map("expires_at") @db.Timestamptz(6) |
| session | session | SocratesSession | no | no | - | - | @relation(fields: [sessionId], references: [id]) | @relation(fields: [sessionId], references: [id]) |

Constraints and mappings:

- `@@index([sessionId, pageContext])`
- `@@index([sessionId, pageContext, expiresAt(sort: Desc)])`
- `@@map("socrates_suggestions")`


### SocratesAction

DB table: `socrates_actions`

Primary key: `id`

```prisma
model SocratesAction {
  id                  String                @id @default(uuid()) @db.Uuid
  orgId               String                @map("org_id") @db.Uuid
  projectId           String                @map("project_id") @db.Uuid
  sessionId           String?               @map("session_id") @db.Uuid
  proposedByMessageId String?               @map("proposed_by_message_id") @db.Uuid
  actionType          SocratesActionType    @map("action_type")
  label               String
  payloadJson         Json                  @map("payload_json")
  status              SocratesActionStatus  @default(proposed)
  resultJson          Json?                 @map("result_json")
  failureReason       String?               @map("failure_reason")
  createdByUserId     String                @map("created_by_user_id") @db.Uuid
  appliedByUserId     String?               @map("applied_by_user_id") @db.Uuid
  rejectedByUserId    String?               @map("rejected_by_user_id") @db.Uuid
  createdAt           DateTime              @default(now()) @map("created_at") @db.Timestamptz(6)
  appliedAt           DateTime?             @map("applied_at") @db.Timestamptz(6)
  rejectedAt          DateTime?             @map("rejected_at") @db.Timestamptz(6)
  updatedAt           DateTime              @updatedAt @map("updated_at") @db.Timestamptz(6)
  organization        Organization          @relation(fields: [orgId], references: [id])
  project             Project               @relation(fields: [projectId], references: [id])
  session             SocratesSession?      @relation(fields: [sessionId], references: [id])
  proposedByMessage   SocratesMessage?      @relation("socrates_action_proposed_messages", fields: [proposedByMessageId], references: [id])
  createdBy           User                  @relation("created_socrates_actions", fields: [createdByUserId], references: [id])
  appliedBy           User?                 @relation("applied_socrates_actions", fields: [appliedByUserId], references: [id])
  rejectedBy          User?                 @relation("rejected_socrates_actions", fields: [rejectedByUserId], references: [id])

  @@index([orgId])
  @@index([projectId, status])
  @@index([projectId, actionType])
  @@index([projectId, sessionId])
  @@index([projectId, createdAt(sort: Desc)])
  @@map("socrates_actions")
}
```

| Prisma field | DB column | Type | Optional | List | Default | DB type | Relation | Attributes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| id | id | String | no | no | @default(uuid()) | @db.Uuid | - | @id @default(uuid()) @db.Uuid |
| orgId | org_id | String | no | no | - | @db.Uuid | - | @map("org_id") @db.Uuid |
| projectId | project_id | String | no | no | - | @db.Uuid | - | @map("project_id") @db.Uuid |
| sessionId | session_id | String? | yes | no | - | @db.Uuid | - | @map("session_id") @db.Uuid |
| proposedByMessageId | proposed_by_message_id | String? | yes | no | - | @db.Uuid | - | @map("proposed_by_message_id") @db.Uuid |
| actionType | action_type | SocratesActionType | no | no | - | - | - | @map("action_type") |
| label | label | String | no | no | - | - | - | - |
| payloadJson | payload_json | Json | no | no | - | - | - | @map("payload_json") |
| status | status | SocratesActionStatus | no | no | @default(proposed) | - | - | @default(proposed) |
| resultJson | result_json | Json? | yes | no | - | - | - | @map("result_json") |
| failureReason | failure_reason | String? | yes | no | - | - | - | @map("failure_reason") |
| createdByUserId | created_by_user_id | String | no | no | - | @db.Uuid | - | @map("created_by_user_id") @db.Uuid |
| appliedByUserId | applied_by_user_id | String? | yes | no | - | @db.Uuid | - | @map("applied_by_user_id") @db.Uuid |
| rejectedByUserId | rejected_by_user_id | String? | yes | no | - | @db.Uuid | - | @map("rejected_by_user_id") @db.Uuid |
| createdAt | created_at | DateTime | no | no | @default(now()) | @db.Timestamptz(6) | - | @default(now()) @map("created_at") @db.Timestamptz(6) |
| appliedAt | applied_at | DateTime? | yes | no | - | @db.Timestamptz(6) | - | @map("applied_at") @db.Timestamptz(6) |
| rejectedAt | rejected_at | DateTime? | yes | no | - | @db.Timestamptz(6) | - | @map("rejected_at") @db.Timestamptz(6) |
| updatedAt | updated_at | DateTime | no | no | - | @db.Timestamptz(6) | - | @updatedAt @map("updated_at") @db.Timestamptz(6) |
| organization | organization | Organization | no | no | - | - | @relation(fields: [orgId], references: [id]) | @relation(fields: [orgId], references: [id]) |
| project | project | Project | no | no | - | - | @relation(fields: [projectId], references: [id]) | @relation(fields: [projectId], references: [id]) |
| session | session | SocratesSession? | yes | no | - | - | @relation(fields: [sessionId], references: [id]) | @relation(fields: [sessionId], references: [id]) |
| proposedByMessage | proposedByMessage | SocratesMessage? | yes | no | - | - | @relation("socrates_action_proposed_messages", fields: [proposedByMessageId], references: [id]) | @relation("socrates_action_proposed_messages", fields: [proposedByMessageId], references: [id]) |
| createdBy | createdBy | User | no | no | - | - | @relation("created_socrates_actions", fields: [createdByUserId], references: [id]) | @relation("created_socrates_actions", fields: [createdByUserId], references: [id]) |
| appliedBy | appliedBy | User? | yes | no | - | - | @relation("applied_socrates_actions", fields: [appliedByUserId], references: [id]) | @relation("applied_socrates_actions", fields: [appliedByUserId], references: [id]) |
| rejectedBy | rejectedBy | User? | yes | no | - | - | @relation("rejected_socrates_actions", fields: [rejectedByUserId], references: [id]) | @relation("rejected_socrates_actions", fields: [rejectedByUserId], references: [id]) |

Constraints and mappings:

- `@@index([orgId])`
- `@@index([projectId, status])`
- `@@index([projectId, actionType])`
- `@@index([projectId, sessionId])`
- `@@index([projectId, createdAt(sort: Desc)])`
- `@@map("socrates_actions")`


### DashboardSnapshot

DB table: `dashboard_snapshots`

Primary key: `id`

```prisma
model DashboardSnapshot {
  id          String                 @id @default(uuid()) @db.Uuid
  projectId   String?                @map("project_id") @db.Uuid
  orgId       String                 @map("org_id") @db.Uuid
  scope       DashboardSnapshotScope
  payloadJson Json                   @map("payload_json")
  computedAt  DateTime               @map("computed_at") @db.Timestamptz(6)
  organization Organization          @relation(fields: [orgId], references: [id])
  project     Project?               @relation(fields: [projectId], references: [id])

  @@index([orgId, scope, computedAt(sort: Desc)])
  @@index([projectId, scope, computedAt(sort: Desc)])
  @@map("dashboard_snapshots")
}
```

| Prisma field | DB column | Type | Optional | List | Default | DB type | Relation | Attributes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| id | id | String | no | no | @default(uuid()) | @db.Uuid | - | @id @default(uuid()) @db.Uuid |
| projectId | project_id | String? | yes | no | - | @db.Uuid | - | @map("project_id") @db.Uuid |
| orgId | org_id | String | no | no | - | @db.Uuid | - | @map("org_id") @db.Uuid |
| scope | scope | DashboardSnapshotScope | no | no | - | - | - | - |
| payloadJson | payload_json | Json | no | no | - | - | - | @map("payload_json") |
| computedAt | computed_at | DateTime | no | no | - | @db.Timestamptz(6) | - | @map("computed_at") @db.Timestamptz(6) |
| organization | organization | Organization | no | no | - | - | @relation(fields: [orgId], references: [id]) | @relation(fields: [orgId], references: [id]) |
| project | project | Project? | yes | no | - | - | @relation(fields: [projectId], references: [id]) | @relation(fields: [projectId], references: [id]) |

Constraints and mappings:

- `@@index([orgId, scope, computedAt(sort: Desc)])`
- `@@index([projectId, scope, computedAt(sort: Desc)])`
- `@@map("dashboard_snapshots")`


### ProjectEvent

DB table: `project_events`

Primary key: `id`

```prisma
model ProjectEvent {
  id                      String             @id @default(uuid()) @db.Uuid
  orgId                   String             @map("org_id") @db.Uuid
  projectId               String             @map("project_id") @db.Uuid
  title                   String
  description             String?
  eventType               ProjectEventType   @map("event_type")
  source                  ProjectEventSource @default(manual)
  startsAt                DateTime           @map("starts_at") @db.Timestamptz(6)
  endsAt                  DateTime?          @map("ends_at") @db.Timestamptz(6)
  timezone                String?
  createdBy               String             @map("created_by") @db.Uuid
  linkedRefType           String?            @map("linked_ref_type")
  linkedRefId             String?            @map("linked_ref_id")
  isAllDay                Boolean            @default(false) @map("is_all_day")
  seriesId                String?            @map("series_id") @db.Uuid
  isGeneratedOccurrence   Boolean            @default(false) @map("is_generated_occurrence")
  externalCalendarRef     String?            @map("external_calendar_ref")
  providerCalendarId      String?            @map("provider_calendar_id")
  createdAt               DateTime           @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt               DateTime           @updatedAt @map("updated_at") @db.Timestamptz(6)
  organization            Organization       @relation(fields: [orgId], references: [id])
  project                 Project            @relation(fields: [projectId], references: [id])
  creator                 User               @relation("created_project_events", fields: [createdBy], references: [id])
  series                  ProjectEventSeries? @relation(fields: [seriesId], references: [id])

  @@index([projectId, startsAt(sort: Asc)])
  @@index([orgId, startsAt(sort: Asc)])
  @@index([projectId, eventType, startsAt(sort: Asc)])
  @@index([seriesId])
  @@map("project_events")
}
```

| Prisma field | DB column | Type | Optional | List | Default | DB type | Relation | Attributes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| id | id | String | no | no | @default(uuid()) | @db.Uuid | - | @id @default(uuid()) @db.Uuid |
| orgId | org_id | String | no | no | - | @db.Uuid | - | @map("org_id") @db.Uuid |
| projectId | project_id | String | no | no | - | @db.Uuid | - | @map("project_id") @db.Uuid |
| title | title | String | no | no | - | - | - | - |
| description | description | String? | yes | no | - | - | - | - |
| eventType | event_type | ProjectEventType | no | no | - | - | - | @map("event_type") |
| source | source | ProjectEventSource | no | no | @default(manual) | - | - | @default(manual) |
| startsAt | starts_at | DateTime | no | no | - | @db.Timestamptz(6) | - | @map("starts_at") @db.Timestamptz(6) |
| endsAt | ends_at | DateTime? | yes | no | - | @db.Timestamptz(6) | - | @map("ends_at") @db.Timestamptz(6) |
| timezone | timezone | String? | yes | no | - | - | - | - |
| createdBy | created_by | String | no | no | - | @db.Uuid | - | @map("created_by") @db.Uuid |
| linkedRefType | linked_ref_type | String? | yes | no | - | - | - | @map("linked_ref_type") |
| linkedRefId | linked_ref_id | String? | yes | no | - | - | - | @map("linked_ref_id") |
| isAllDay | is_all_day | Boolean | no | no | @default(false) @map("is_all_day") | - | - | @default(false) @map("is_all_day") |
| seriesId | series_id | String? | yes | no | - | @db.Uuid | - | @map("series_id") @db.Uuid |
| isGeneratedOccurrence | is_generated_occurrence | Boolean | no | no | @default(false) @map("is_generated_occurrence") | - | - | @default(false) @map("is_generated_occurrence") |
| externalCalendarRef | external_calendar_ref | String? | yes | no | - | - | - | @map("external_calendar_ref") |
| providerCalendarId | provider_calendar_id | String? | yes | no | - | - | - | @map("provider_calendar_id") |
| createdAt | created_at | DateTime | no | no | @default(now()) | @db.Timestamptz(6) | - | @default(now()) @map("created_at") @db.Timestamptz(6) |
| updatedAt | updated_at | DateTime | no | no | - | @db.Timestamptz(6) | - | @updatedAt @map("updated_at") @db.Timestamptz(6) |
| organization | organization | Organization | no | no | - | - | @relation(fields: [orgId], references: [id]) | @relation(fields: [orgId], references: [id]) |
| project | project | Project | no | no | - | - | @relation(fields: [projectId], references: [id]) | @relation(fields: [projectId], references: [id]) |
| creator | creator | User | no | no | - | - | @relation("created_project_events", fields: [createdBy], references: [id]) | @relation("created_project_events", fields: [createdBy], references: [id]) |
| series | series | ProjectEventSeries? | yes | no | - | - | @relation(fields: [seriesId], references: [id]) | @relation(fields: [seriesId], references: [id]) |

Constraints and mappings:

- `@@index([projectId, startsAt(sort: Asc)])`
- `@@index([orgId, startsAt(sort: Asc)])`
- `@@index([projectId, eventType, startsAt(sort: Asc)])`
- `@@index([seriesId])`
- `@@map("project_events")`


### ProjectEventSeries

DB table: `project_event_series`

Primary key: `id`

```prisma
model ProjectEventSeries {
  id              String                   @id @default(uuid()) @db.Uuid
  orgId           String                   @map("org_id") @db.Uuid
  projectId       String                   @map("project_id") @db.Uuid
  title           String
  description     String?
  eventType       ProjectEventType         @map("event_type")
  timezone        String
  isAllDay        Boolean                  @default(false) @map("is_all_day")
  frequency       EventRecurrenceFrequency
  interval        Int                      @default(1)
  byWeekdayJson   Json?                    @map("by_weekday_json")
  dayOfMonth      Int?                     @map("day_of_month")
  startDate       DateTime                 @map("start_date") @db.Timestamptz(6)
  endDate         DateTime?                @map("end_date") @db.Timestamptz(6)
  maxOccurrences  Int?                     @map("max_occurrences")
  status          EventRecurrenceStatus    @default(active)
  source          ProjectEventSource       @default(manual)
  createdBy       String                   @map("created_by") @db.Uuid
  createdAt       DateTime                 @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt       DateTime                 @updatedAt @map("updated_at") @db.Timestamptz(6)
  organization    Organization             @relation(fields: [orgId], references: [id])
  project         Project                  @relation(fields: [projectId], references: [id])
  creator         User                     @relation("created_event_series", fields: [createdBy], references: [id])
  occurrences     ProjectEvent[]

  @@index([projectId, status])
  @@index([projectId, startDate(sort: Asc)])
  @@index([orgId, startDate(sort: Asc)])
  @@map("project_event_series")
}
```

| Prisma field | DB column | Type | Optional | List | Default | DB type | Relation | Attributes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| id | id | String | no | no | @default(uuid()) | @db.Uuid | - | @id @default(uuid()) @db.Uuid |
| orgId | org_id | String | no | no | - | @db.Uuid | - | @map("org_id") @db.Uuid |
| projectId | project_id | String | no | no | - | @db.Uuid | - | @map("project_id") @db.Uuid |
| title | title | String | no | no | - | - | - | - |
| description | description | String? | yes | no | - | - | - | - |
| eventType | event_type | ProjectEventType | no | no | - | - | - | @map("event_type") |
| timezone | timezone | String | no | no | - | - | - | - |
| isAllDay | is_all_day | Boolean | no | no | @default(false) @map("is_all_day") | - | - | @default(false) @map("is_all_day") |
| frequency | frequency | EventRecurrenceFrequency | no | no | - | - | - | - |
| interval | interval | Int | no | no | @default(1) | - | - | @default(1) |
| byWeekdayJson | by_weekday_json | Json? | yes | no | - | - | - | @map("by_weekday_json") |
| dayOfMonth | day_of_month | Int? | yes | no | - | - | - | @map("day_of_month") |
| startDate | start_date | DateTime | no | no | - | @db.Timestamptz(6) | - | @map("start_date") @db.Timestamptz(6) |
| endDate | end_date | DateTime? | yes | no | - | @db.Timestamptz(6) | - | @map("end_date") @db.Timestamptz(6) |
| maxOccurrences | max_occurrences | Int? | yes | no | - | - | - | @map("max_occurrences") |
| status | status | EventRecurrenceStatus | no | no | @default(active) | - | - | @default(active) |
| source | source | ProjectEventSource | no | no | @default(manual) | - | - | @default(manual) |
| createdBy | created_by | String | no | no | - | @db.Uuid | - | @map("created_by") @db.Uuid |
| createdAt | created_at | DateTime | no | no | @default(now()) | @db.Timestamptz(6) | - | @default(now()) @map("created_at") @db.Timestamptz(6) |
| updatedAt | updated_at | DateTime | no | no | - | @db.Timestamptz(6) | - | @updatedAt @map("updated_at") @db.Timestamptz(6) |
| organization | organization | Organization | no | no | - | - | @relation(fields: [orgId], references: [id]) | @relation(fields: [orgId], references: [id]) |
| project | project | Project | no | no | - | - | @relation(fields: [projectId], references: [id]) | @relation(fields: [projectId], references: [id]) |
| creator | creator | User | no | no | - | - | @relation("created_event_series", fields: [createdBy], references: [id]) | @relation("created_event_series", fields: [createdBy], references: [id]) |
| occurrences | occurrences | ProjectEvent[] | no | yes | - | - | ProjectEvent | - |

Constraints and mappings:

- `@@index([projectId, status])`
- `@@index([projectId, startDate(sort: Asc)])`
- `@@index([orgId, startDate(sort: Asc)])`
- `@@map("project_event_series")`


### ProjectCalendarConnection

DB table: `project_calendar_connections`

Primary key: `id`

```prisma
model ProjectCalendarConnection {
  id                  String                   @id @default(uuid()) @db.Uuid
  orgId               String                   @map("org_id") @db.Uuid
  projectId           String                   @map("project_id") @db.Uuid
  provider            ProjectCalendarProvider
  accountLabel        String                   @map("account_label")
  status              CalendarConnectionStatus @default(pending_auth)
  credentialsRef      String?                  @map("credentials_ref")
  configJson          Json?                    @map("config_json")
  providerCursorJson  Json?                    @map("provider_cursor_json")
  lastSyncedAt        DateTime?                @map("last_synced_at") @db.Timestamptz(6)
  lastError           String?                  @map("last_error")
  createdBy           String                   @map("created_by") @db.Uuid
  createdAt           DateTime                 @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt           DateTime                 @updatedAt @map("updated_at") @db.Timestamptz(6)
  organization        Organization             @relation(fields: [orgId], references: [id])
  project             Project                  @relation(fields: [projectId], references: [id])
  creator             User                     @relation("created_calendar_connections", fields: [createdBy], references: [id])
  syncRuns            ProjectCalendarSyncRun[]

  @@index([projectId, provider])
  @@index([projectId, status])
  @@map("project_calendar_connections")
}
```

| Prisma field | DB column | Type | Optional | List | Default | DB type | Relation | Attributes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| id | id | String | no | no | @default(uuid()) | @db.Uuid | - | @id @default(uuid()) @db.Uuid |
| orgId | org_id | String | no | no | - | @db.Uuid | - | @map("org_id") @db.Uuid |
| projectId | project_id | String | no | no | - | @db.Uuid | - | @map("project_id") @db.Uuid |
| provider | provider | ProjectCalendarProvider | no | no | - | - | - | - |
| accountLabel | account_label | String | no | no | - | - | - | @map("account_label") |
| status | status | CalendarConnectionStatus | no | no | @default(pending_auth) | - | - | @default(pending_auth) |
| credentialsRef | credentials_ref | String? | yes | no | - | - | - | @map("credentials_ref") |
| configJson | config_json | Json? | yes | no | - | - | - | @map("config_json") |
| providerCursorJson | provider_cursor_json | Json? | yes | no | - | - | - | @map("provider_cursor_json") |
| lastSyncedAt | last_synced_at | DateTime? | yes | no | - | @db.Timestamptz(6) | - | @map("last_synced_at") @db.Timestamptz(6) |
| lastError | last_error | String? | yes | no | - | - | - | @map("last_error") |
| createdBy | created_by | String | no | no | - | @db.Uuid | - | @map("created_by") @db.Uuid |
| createdAt | created_at | DateTime | no | no | @default(now()) | @db.Timestamptz(6) | - | @default(now()) @map("created_at") @db.Timestamptz(6) |
| updatedAt | updated_at | DateTime | no | no | - | @db.Timestamptz(6) | - | @updatedAt @map("updated_at") @db.Timestamptz(6) |
| organization | organization | Organization | no | no | - | - | @relation(fields: [orgId], references: [id]) | @relation(fields: [orgId], references: [id]) |
| project | project | Project | no | no | - | - | @relation(fields: [projectId], references: [id]) | @relation(fields: [projectId], references: [id]) |
| creator | creator | User | no | no | - | - | @relation("created_calendar_connections", fields: [createdBy], references: [id]) | @relation("created_calendar_connections", fields: [createdBy], references: [id]) |
| syncRuns | syncRuns | ProjectCalendarSyncRun[] | no | yes | - | - | ProjectCalendarSyncRun | - |

Constraints and mappings:

- `@@index([projectId, provider])`
- `@@index([projectId, status])`
- `@@map("project_calendar_connections")`


### ProjectCalendarSyncRun

DB table: `project_calendar_sync_runs`

Primary key: `id`

```prisma
model ProjectCalendarSyncRun {
  id                String                    @id @default(uuid()) @db.Uuid
  connectionId      String                    @map("connection_id") @db.Uuid
  orgId             String                    @map("org_id") @db.Uuid
  projectId         String                    @map("project_id") @db.Uuid
  provider          ProjectCalendarProvider
  syncType          CalendarSyncType          @map("sync_type")
  status            CalendarSyncStatus        @default(queued)
  cursorBeforeJson  Json?                     @map("cursor_before_json")
  cursorAfterJson   Json?                     @map("cursor_after_json")
  summaryJson       Json?                     @map("summary_json")
  errorMessage      String?                   @map("error_message")
  startedAt         DateTime?                 @map("started_at") @db.Timestamptz(6)
  finishedAt        DateTime?                 @map("finished_at") @db.Timestamptz(6)
  createdAt         DateTime                  @default(now()) @map("created_at") @db.Timestamptz(6)
  connection        ProjectCalendarConnection @relation(fields: [connectionId], references: [id])
  organization      Organization             @relation(fields: [orgId], references: [id])
  project           Project                  @relation(fields: [projectId], references: [id])

  @@index([connectionId, createdAt(sort: Desc)])
  @@index([projectId, status])
  @@map("project_calendar_sync_runs")
}
```

| Prisma field | DB column | Type | Optional | List | Default | DB type | Relation | Attributes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| id | id | String | no | no | @default(uuid()) | @db.Uuid | - | @id @default(uuid()) @db.Uuid |
| connectionId | connection_id | String | no | no | - | @db.Uuid | - | @map("connection_id") @db.Uuid |
| orgId | org_id | String | no | no | - | @db.Uuid | - | @map("org_id") @db.Uuid |
| projectId | project_id | String | no | no | - | @db.Uuid | - | @map("project_id") @db.Uuid |
| provider | provider | ProjectCalendarProvider | no | no | - | - | - | - |
| syncType | sync_type | CalendarSyncType | no | no | - | - | - | @map("sync_type") |
| status | status | CalendarSyncStatus | no | no | @default(queued) | - | - | @default(queued) |
| cursorBeforeJson | cursor_before_json | Json? | yes | no | - | - | - | @map("cursor_before_json") |
| cursorAfterJson | cursor_after_json | Json? | yes | no | - | - | - | @map("cursor_after_json") |
| summaryJson | summary_json | Json? | yes | no | - | - | - | @map("summary_json") |
| errorMessage | error_message | String? | yes | no | - | - | - | @map("error_message") |
| startedAt | started_at | DateTime? | yes | no | - | @db.Timestamptz(6) | - | @map("started_at") @db.Timestamptz(6) |
| finishedAt | finished_at | DateTime? | yes | no | - | @db.Timestamptz(6) | - | @map("finished_at") @db.Timestamptz(6) |
| createdAt | created_at | DateTime | no | no | @default(now()) | @db.Timestamptz(6) | - | @default(now()) @map("created_at") @db.Timestamptz(6) |
| connection | connection | ProjectCalendarConnection | no | no | - | - | @relation(fields: [connectionId], references: [id]) | @relation(fields: [connectionId], references: [id]) |
| organization | organization | Organization | no | no | - | - | @relation(fields: [orgId], references: [id]) | @relation(fields: [orgId], references: [id]) |
| project | project | Project | no | no | - | - | @relation(fields: [projectId], references: [id]) | @relation(fields: [projectId], references: [id]) |

Constraints and mappings:

- `@@index([connectionId, createdAt(sort: Desc)])`
- `@@index([projectId, status])`
- `@@map("project_calendar_sync_runs")`


### ProjectCostEntry

DB table: `project_cost_entries`

Primary key: `id`

```prisma
model ProjectCostEntry {
  id          String            @id @default(uuid()) @db.Uuid
  orgId       String            @map("org_id") @db.Uuid
  projectId   String            @map("project_id") @db.Uuid
  category    CostEntryCategory
  title       String
  description String?
  amount      Decimal           @db.Decimal(12, 2)
  currency    String            @default("USD")
  occurredAt  DateTime          @map("occurred_at") @db.Timestamptz(6)
  source      String            @default("manual")
  createdBy   String            @map("created_by") @db.Uuid
  createdAt   DateTime          @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt   DateTime          @updatedAt @map("updated_at") @db.Timestamptz(6)
  organization Organization     @relation(fields: [orgId], references: [id])
  project     Project           @relation(fields: [projectId], references: [id])
  creator     User              @relation("created_cost_entries", fields: [createdBy], references: [id])

  @@index([projectId, occurredAt(sort: Desc)])
  @@index([projectId, category, occurredAt(sort: Desc)])
  @@index([orgId, occurredAt(sort: Desc)])
  @@map("project_cost_entries")
}
```

| Prisma field | DB column | Type | Optional | List | Default | DB type | Relation | Attributes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| id | id | String | no | no | @default(uuid()) | @db.Uuid | - | @id @default(uuid()) @db.Uuid |
| orgId | org_id | String | no | no | - | @db.Uuid | - | @map("org_id") @db.Uuid |
| projectId | project_id | String | no | no | - | @db.Uuid | - | @map("project_id") @db.Uuid |
| category | category | CostEntryCategory | no | no | - | - | - | - |
| title | title | String | no | no | - | - | - | - |
| description | description | String? | yes | no | - | - | - | - |
| amount | amount | Decimal | no | no | - | @db.Decimal(12, 2) | - | @db.Decimal(12, 2) |
| currency | currency | String | no | no | @default("USD") | - | - | @default("USD") |
| occurredAt | occurred_at | DateTime | no | no | - | @db.Timestamptz(6) | - | @map("occurred_at") @db.Timestamptz(6) |
| source | source | String | no | no | @default("manual") | - | - | @default("manual") |
| createdBy | created_by | String | no | no | - | @db.Uuid | - | @map("created_by") @db.Uuid |
| createdAt | created_at | DateTime | no | no | @default(now()) | @db.Timestamptz(6) | - | @default(now()) @map("created_at") @db.Timestamptz(6) |
| updatedAt | updated_at | DateTime | no | no | - | @db.Timestamptz(6) | - | @updatedAt @map("updated_at") @db.Timestamptz(6) |
| organization | organization | Organization | no | no | - | - | @relation(fields: [orgId], references: [id]) | @relation(fields: [orgId], references: [id]) |
| project | project | Project | no | no | - | - | @relation(fields: [projectId], references: [id]) | @relation(fields: [projectId], references: [id]) |
| creator | creator | User | no | no | - | - | @relation("created_cost_entries", fields: [createdBy], references: [id]) | @relation("created_cost_entries", fields: [createdBy], references: [id]) |

Constraints and mappings:

- `@@index([projectId, occurredAt(sort: Desc)])`
- `@@index([projectId, category, occurredAt(sort: Desc)])`
- `@@index([orgId, occurredAt(sort: Desc)])`
- `@@map("project_cost_entries")`


### ProjectDeadline

DB table: `project_deadlines`

Primary key: `id`

```prisma
model ProjectDeadline {
  id          String         @id @default(uuid()) @db.Uuid
  orgId       String         @map("org_id") @db.Uuid
  projectId   String         @map("project_id") @db.Uuid
  title       String
  description String?
  dueAt       DateTime       @map("due_at") @db.Timestamptz(6)
  status      DeadlineStatus
  linkedRefType String?      @map("linked_ref_type")
  linkedRefId String?        @map("linked_ref_id")
  createdBy   String         @map("created_by") @db.Uuid
  completedAt DateTime?      @map("completed_at") @db.Timestamptz(6)
  createdAt   DateTime       @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt   DateTime       @updatedAt @map("updated_at") @db.Timestamptz(6)
  organization Organization  @relation(fields: [orgId], references: [id])
  project     Project        @relation(fields: [projectId], references: [id])
  creator     User           @relation("created_project_deadlines", fields: [createdBy], references: [id])

  @@index([projectId, dueAt(sort: Asc)])
  @@index([orgId, dueAt(sort: Asc)])
  @@index([projectId, status, dueAt(sort: Asc)])
  @@map("project_deadlines")
}
```

| Prisma field | DB column | Type | Optional | List | Default | DB type | Relation | Attributes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| id | id | String | no | no | @default(uuid()) | @db.Uuid | - | @id @default(uuid()) @db.Uuid |
| orgId | org_id | String | no | no | - | @db.Uuid | - | @map("org_id") @db.Uuid |
| projectId | project_id | String | no | no | - | @db.Uuid | - | @map("project_id") @db.Uuid |
| title | title | String | no | no | - | - | - | - |
| description | description | String? | yes | no | - | - | - | - |
| dueAt | due_at | DateTime | no | no | - | @db.Timestamptz(6) | - | @map("due_at") @db.Timestamptz(6) |
| status | status | DeadlineStatus | no | no | - | - | - | - |
| linkedRefType | linked_ref_type | String? | yes | no | - | - | - | @map("linked_ref_type") |
| linkedRefId | linked_ref_id | String? | yes | no | - | - | - | @map("linked_ref_id") |
| createdBy | created_by | String | no | no | - | @db.Uuid | - | @map("created_by") @db.Uuid |
| completedAt | completed_at | DateTime? | yes | no | - | @db.Timestamptz(6) | - | @map("completed_at") @db.Timestamptz(6) |
| createdAt | created_at | DateTime | no | no | @default(now()) | @db.Timestamptz(6) | - | @default(now()) @map("created_at") @db.Timestamptz(6) |
| updatedAt | updated_at | DateTime | no | no | - | @db.Timestamptz(6) | - | @updatedAt @map("updated_at") @db.Timestamptz(6) |
| organization | organization | Organization | no | no | - | - | @relation(fields: [orgId], references: [id]) | @relation(fields: [orgId], references: [id]) |
| project | project | Project | no | no | - | - | @relation(fields: [projectId], references: [id]) | @relation(fields: [projectId], references: [id]) |
| creator | creator | User | no | no | - | - | @relation("created_project_deadlines", fields: [createdBy], references: [id]) | @relation("created_project_deadlines", fields: [createdBy], references: [id]) |

Constraints and mappings:

- `@@index([projectId, dueAt(sort: Asc)])`
- `@@index([orgId, dueAt(sort: Asc)])`
- `@@index([projectId, status, dueAt(sort: Asc)])`
- `@@map("project_deadlines")`


### ProjectFinancialSummary

DB table: `project_financial_summaries`

Primary key: `id`

```prisma
model ProjectFinancialSummary {
  id           String        @id @default(uuid()) @db.Uuid
  orgId        String        @map("org_id") @db.Uuid
  projectId    String        @unique @map("project_id") @db.Uuid
  currency     String        @default("USD")
  budgetAmount Decimal?      @map("budget_amount") @db.Decimal(12, 2)
  spentAmount  Decimal       @default(0) @map("spent_amount") @db.Decimal(12, 2)
  notes        String?
  updatedBy    String        @map("updated_by") @db.Uuid
  createdAt    DateTime      @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt    DateTime      @updatedAt @map("updated_at") @db.Timestamptz(6)
  organization Organization  @relation(fields: [orgId], references: [id])
  project      Project       @relation(fields: [projectId], references: [id])
  updater      User          @relation("updated_project_financials", fields: [updatedBy], references: [id])

  @@index([orgId, projectId])
  @@map("project_financial_summaries")
}
```

| Prisma field | DB column | Type | Optional | List | Default | DB type | Relation | Attributes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| id | id | String | no | no | @default(uuid()) | @db.Uuid | - | @id @default(uuid()) @db.Uuid |
| orgId | org_id | String | no | no | - | @db.Uuid | - | @map("org_id") @db.Uuid |
| projectId | project_id | String | no | no | - | @db.Uuid | - | @unique @map("project_id") @db.Uuid |
| currency | currency | String | no | no | @default("USD") | - | - | @default("USD") |
| budgetAmount | budget_amount | Decimal? | yes | no | - | @db.Decimal(12, 2) | - | @map("budget_amount") @db.Decimal(12, 2) |
| spentAmount | spent_amount | Decimal | no | no | @default(0) @map("spent_amount") | @db.Decimal(12, 2) | - | @default(0) @map("spent_amount") @db.Decimal(12, 2) |
| notes | notes | String? | yes | no | - | - | - | - |
| updatedBy | updated_by | String | no | no | - | @db.Uuid | - | @map("updated_by") @db.Uuid |
| createdAt | created_at | DateTime | no | no | @default(now()) | @db.Timestamptz(6) | - | @default(now()) @map("created_at") @db.Timestamptz(6) |
| updatedAt | updated_at | DateTime | no | no | - | @db.Timestamptz(6) | - | @updatedAt @map("updated_at") @db.Timestamptz(6) |
| organization | organization | Organization | no | no | - | - | @relation(fields: [orgId], references: [id]) | @relation(fields: [orgId], references: [id]) |
| project | project | Project | no | no | - | - | @relation(fields: [projectId], references: [id]) | @relation(fields: [projectId], references: [id]) |
| updater | updater | User | no | no | - | - | @relation("updated_project_financials", fields: [updatedBy], references: [id]) | @relation("updated_project_financials", fields: [updatedBy], references: [id]) |

Constraints and mappings:

- `@@index([orgId, projectId])`
- `@@map("project_financial_summaries")`


### ProjectSubscription

DB table: `project_subscriptions`

Primary key: `id`

```prisma
model ProjectSubscription {
  id          String             @id @default(uuid()) @db.Uuid
  orgId       String             @map("org_id") @db.Uuid
  projectId   String             @map("project_id") @db.Uuid
  name        String
  category    String
  cost        Decimal            @db.Decimal(12, 2)
  billingType BillingType        @map("billing_type")
  status      SubscriptionStatus
  provider    String?
  externalRef String?            @map("external_ref")
  renewsAt    DateTime?          @map("renews_at") @db.Timestamptz(6)
  createdBy   String             @map("created_by") @db.Uuid
  createdAt   DateTime           @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt   DateTime           @updatedAt @map("updated_at") @db.Timestamptz(6)
  organization Organization      @relation(fields: [orgId], references: [id])
  project     Project            @relation(fields: [projectId], references: [id])
  creator     User               @relation("created_project_subscriptions", fields: [createdBy], references: [id])

  @@index([projectId, status])
  @@index([projectId, billingType])
  @@index([projectId, name])
  @@map("project_subscriptions")
}
```

| Prisma field | DB column | Type | Optional | List | Default | DB type | Relation | Attributes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| id | id | String | no | no | @default(uuid()) | @db.Uuid | - | @id @default(uuid()) @db.Uuid |
| orgId | org_id | String | no | no | - | @db.Uuid | - | @map("org_id") @db.Uuid |
| projectId | project_id | String | no | no | - | @db.Uuid | - | @map("project_id") @db.Uuid |
| name | name | String | no | no | - | - | - | - |
| category | category | String | no | no | - | - | - | - |
| cost | cost | Decimal | no | no | - | @db.Decimal(12, 2) | - | @db.Decimal(12, 2) |
| billingType | billing_type | BillingType | no | no | - | - | - | @map("billing_type") |
| status | status | SubscriptionStatus | no | no | - | - | - | - |
| provider | provider | String? | yes | no | - | - | - | - |
| externalRef | external_ref | String? | yes | no | - | - | - | @map("external_ref") |
| renewsAt | renews_at | DateTime? | yes | no | - | @db.Timestamptz(6) | - | @map("renews_at") @db.Timestamptz(6) |
| createdBy | created_by | String | no | no | - | @db.Uuid | - | @map("created_by") @db.Uuid |
| createdAt | created_at | DateTime | no | no | @default(now()) | @db.Timestamptz(6) | - | @default(now()) @map("created_at") @db.Timestamptz(6) |
| updatedAt | updated_at | DateTime | no | no | - | @db.Timestamptz(6) | - | @updatedAt @map("updated_at") @db.Timestamptz(6) |
| organization | organization | Organization | no | no | - | - | @relation(fields: [orgId], references: [id]) | @relation(fields: [orgId], references: [id]) |
| project | project | Project | no | no | - | - | @relation(fields: [projectId], references: [id]) | @relation(fields: [projectId], references: [id]) |
| creator | creator | User | no | no | - | - | @relation("created_project_subscriptions", fields: [createdBy], references: [id]) | @relation("created_project_subscriptions", fields: [createdBy], references: [id]) |

Constraints and mappings:

- `@@index([projectId, status])`
- `@@index([projectId, billingType])`
- `@@index([projectId, name])`
- `@@map("project_subscriptions")`


### LiveDocSectionDraft

DB table: `live_doc_section_drafts`

Primary key: `id`

```prisma
model LiveDocSectionDraft {
  id              String              @id @default(uuid()) @db.Uuid
  projectId       String              @map("project_id") @db.Uuid
  artifactVersionId String?           @map("artifact_version_id") @db.Uuid
  sectionKey      String              @map("section_key")
  sectionLabel    String              @map("section_label")
  baseContent     String              @map("base_content")
  proposedContent String              @map("proposed_content")
  sourceDocumentId String?            @map("source_document_id") @db.Uuid
  sourceDocumentVersionId String?     @map("source_document_version_id") @db.Uuid
  documentSectionId String?           @map("document_section_id") @db.Uuid
  anchorId        String?             @map("anchor_id")
  status          LiveDocDraftStatus
  createdBy       String              @map("created_by") @db.Uuid
  linkedProposalId String?            @map("linked_proposal_id") @db.Uuid
  createdAt       DateTime            @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt       DateTime            @updatedAt @map("updated_at") @db.Timestamptz(6)
  project         Project             @relation(fields: [projectId], references: [id])
  artifactVersion ArtifactVersion?    @relation(fields: [artifactVersionId], references: [id])
  creator         User                @relation("live_doc_draft_creator", fields: [createdBy], references: [id])
  linkedProposal  SpecChangeProposal? @relation("live_doc_linked_proposal", fields: [linkedProposalId], references: [id])
  comments        LiveDocComment[]
  revisions       LiveDocSectionRevision[]

  @@unique([projectId, sectionKey])
  @@index([projectId, status, updatedAt(sort: Desc)])
  @@index([artifactVersionId, sectionKey])
  @@index([projectId, documentSectionId])
  @@map("live_doc_section_drafts")
}
```

| Prisma field | DB column | Type | Optional | List | Default | DB type | Relation | Attributes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| id | id | String | no | no | @default(uuid()) | @db.Uuid | - | @id @default(uuid()) @db.Uuid |
| projectId | project_id | String | no | no | - | @db.Uuid | - | @map("project_id") @db.Uuid |
| artifactVersionId | artifact_version_id | String? | yes | no | - | @db.Uuid | - | @map("artifact_version_id") @db.Uuid |
| sectionKey | section_key | String | no | no | - | - | - | @map("section_key") |
| sectionLabel | section_label | String | no | no | - | - | - | @map("section_label") |
| baseContent | base_content | String | no | no | - | - | - | @map("base_content") |
| proposedContent | proposed_content | String | no | no | - | - | - | @map("proposed_content") |
| sourceDocumentId | source_document_id | String? | yes | no | - | @db.Uuid | - | @map("source_document_id") @db.Uuid |
| sourceDocumentVersionId | source_document_version_id | String? | yes | no | - | @db.Uuid | - | @map("source_document_version_id") @db.Uuid |
| documentSectionId | document_section_id | String? | yes | no | - | @db.Uuid | - | @map("document_section_id") @db.Uuid |
| anchorId | anchor_id | String? | yes | no | - | - | - | @map("anchor_id") |
| status | status | LiveDocDraftStatus | no | no | - | - | - | - |
| createdBy | created_by | String | no | no | - | @db.Uuid | - | @map("created_by") @db.Uuid |
| linkedProposalId | linked_proposal_id | String? | yes | no | - | @db.Uuid | - | @map("linked_proposal_id") @db.Uuid |
| createdAt | created_at | DateTime | no | no | @default(now()) | @db.Timestamptz(6) | - | @default(now()) @map("created_at") @db.Timestamptz(6) |
| updatedAt | updated_at | DateTime | no | no | - | @db.Timestamptz(6) | - | @updatedAt @map("updated_at") @db.Timestamptz(6) |
| project | project | Project | no | no | - | - | @relation(fields: [projectId], references: [id]) | @relation(fields: [projectId], references: [id]) |
| artifactVersion | artifactVersion | ArtifactVersion? | yes | no | - | - | @relation(fields: [artifactVersionId], references: [id]) | @relation(fields: [artifactVersionId], references: [id]) |
| creator | creator | User | no | no | - | - | @relation("live_doc_draft_creator", fields: [createdBy], references: [id]) | @relation("live_doc_draft_creator", fields: [createdBy], references: [id]) |
| linkedProposal | linkedProposal | SpecChangeProposal? | yes | no | - | - | @relation("live_doc_linked_proposal", fields: [linkedProposalId], references: [id]) | @relation("live_doc_linked_proposal", fields: [linkedProposalId], references: [id]) |
| comments | comments | LiveDocComment[] | no | yes | - | - | LiveDocComment | - |
| revisions | revisions | LiveDocSectionRevision[] | no | yes | - | - | LiveDocSectionRevision | - |

Constraints and mappings:

- `@@unique([projectId, sectionKey])`
- `@@index([projectId, status, updatedAt(sort: Desc)])`
- `@@index([artifactVersionId, sectionKey])`
- `@@index([projectId, documentSectionId])`
- `@@map("live_doc_section_drafts")`


### LiveDocComment

DB table: `live_doc_comments`

Primary key: `id`

```prisma
model LiveDocComment {
  id           String             @id @default(uuid()) @db.Uuid
  projectId    String             @map("project_id") @db.Uuid
  sectionKey   String             @map("section_key")
  draftId      String?            @map("draft_id") @db.Uuid
  commentType  LiveDocCommentType @map("comment_type")
  bodyText     String             @map("body_text")
  authorUserId String?            @map("author_user_id") @db.Uuid
  sourceLabel  String?            @map("source_label")
  createdAt    DateTime           @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt    DateTime           @updatedAt @map("updated_at") @db.Timestamptz(6)
  project      Project            @relation(fields: [projectId], references: [id])
  draft        LiveDocSectionDraft? @relation(fields: [draftId], references: [id])
  author       User?              @relation("live_doc_comment_author", fields: [authorUserId], references: [id])

  @@index([projectId, sectionKey, createdAt(sort: Desc)])
  @@index([draftId, createdAt(sort: Desc)])
  @@map("live_doc_comments")
}
```

| Prisma field | DB column | Type | Optional | List | Default | DB type | Relation | Attributes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| id | id | String | no | no | @default(uuid()) | @db.Uuid | - | @id @default(uuid()) @db.Uuid |
| projectId | project_id | String | no | no | - | @db.Uuid | - | @map("project_id") @db.Uuid |
| sectionKey | section_key | String | no | no | - | - | - | @map("section_key") |
| draftId | draft_id | String? | yes | no | - | @db.Uuid | - | @map("draft_id") @db.Uuid |
| commentType | comment_type | LiveDocCommentType | no | no | - | - | - | @map("comment_type") |
| bodyText | body_text | String | no | no | - | - | - | @map("body_text") |
| authorUserId | author_user_id | String? | yes | no | - | @db.Uuid | - | @map("author_user_id") @db.Uuid |
| sourceLabel | source_label | String? | yes | no | - | - | - | @map("source_label") |
| createdAt | created_at | DateTime | no | no | @default(now()) | @db.Timestamptz(6) | - | @default(now()) @map("created_at") @db.Timestamptz(6) |
| updatedAt | updated_at | DateTime | no | no | - | @db.Timestamptz(6) | - | @updatedAt @map("updated_at") @db.Timestamptz(6) |
| project | project | Project | no | no | - | - | @relation(fields: [projectId], references: [id]) | @relation(fields: [projectId], references: [id]) |
| draft | draft | LiveDocSectionDraft? | yes | no | - | - | @relation(fields: [draftId], references: [id]) | @relation(fields: [draftId], references: [id]) |
| author | author | User? | yes | no | - | - | @relation("live_doc_comment_author", fields: [authorUserId], references: [id]) | @relation("live_doc_comment_author", fields: [authorUserId], references: [id]) |

Constraints and mappings:

- `@@index([projectId, sectionKey, createdAt(sort: Desc)])`
- `@@index([draftId, createdAt(sort: Desc)])`
- `@@map("live_doc_comments")`


### LiveDocSectionRevision

DB table: `live_doc_section_revisions`

Primary key: `id`

```prisma
model LiveDocSectionRevision {
  id              String                    @id @default(uuid()) @db.Uuid
  projectId       String                    @map("project_id") @db.Uuid
  sectionKey      String                    @map("section_key")
  artifactVersionId String?                 @map("artifact_version_id") @db.Uuid
  draftId         String?                   @map("draft_id") @db.Uuid
  proposalId      String?                   @map("proposal_id") @db.Uuid
  actorUserId     String?                   @map("actor_user_id") @db.Uuid
  sourceDocumentId String?                  @map("source_document_id") @db.Uuid
  sourceDocumentVersionId String?           @map("source_document_version_id") @db.Uuid
  documentSectionId String?                 @map("document_section_id") @db.Uuid
  anchorId        String?                   @map("anchor_id")
  eventType       LiveDocRevisionEventType  @map("event_type")
  previousContent String?                   @map("previous_content")
  nextContent     String?                   @map("next_content")
  changeSummary   String?                   @map("change_summary")
  eventKey        String?                   @unique @map("event_key")
  createdAt       DateTime                  @default(now()) @map("created_at") @db.Timestamptz(6)
  project         Project                   @relation(fields: [projectId], references: [id])
  artifactVersion ArtifactVersion?          @relation(fields: [artifactVersionId], references: [id])
  draft           LiveDocSectionDraft?      @relation(fields: [draftId], references: [id])
  proposal        SpecChangeProposal?       @relation("live_doc_revision_proposal", fields: [proposalId], references: [id])
  actor           User?                     @relation("live_doc_revision_actor", fields: [actorUserId], references: [id])

  @@index([projectId, sectionKey, createdAt(sort: Desc)])
  @@index([proposalId, createdAt(sort: Desc)])
  @@index([draftId, createdAt(sort: Desc)])
  @@index([projectId, documentSectionId])
  @@map("live_doc_section_revisions")
}
```

| Prisma field | DB column | Type | Optional | List | Default | DB type | Relation | Attributes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| id | id | String | no | no | @default(uuid()) | @db.Uuid | - | @id @default(uuid()) @db.Uuid |
| projectId | project_id | String | no | no | - | @db.Uuid | - | @map("project_id") @db.Uuid |
| sectionKey | section_key | String | no | no | - | - | - | @map("section_key") |
| artifactVersionId | artifact_version_id | String? | yes | no | - | @db.Uuid | - | @map("artifact_version_id") @db.Uuid |
| draftId | draft_id | String? | yes | no | - | @db.Uuid | - | @map("draft_id") @db.Uuid |
| proposalId | proposal_id | String? | yes | no | - | @db.Uuid | - | @map("proposal_id") @db.Uuid |
| actorUserId | actor_user_id | String? | yes | no | - | @db.Uuid | - | @map("actor_user_id") @db.Uuid |
| sourceDocumentId | source_document_id | String? | yes | no | - | @db.Uuid | - | @map("source_document_id") @db.Uuid |
| sourceDocumentVersionId | source_document_version_id | String? | yes | no | - | @db.Uuid | - | @map("source_document_version_id") @db.Uuid |
| documentSectionId | document_section_id | String? | yes | no | - | @db.Uuid | - | @map("document_section_id") @db.Uuid |
| anchorId | anchor_id | String? | yes | no | - | - | - | @map("anchor_id") |
| eventType | event_type | LiveDocRevisionEventType | no | no | - | - | - | @map("event_type") |
| previousContent | previous_content | String? | yes | no | - | - | - | @map("previous_content") |
| nextContent | next_content | String? | yes | no | - | - | - | @map("next_content") |
| changeSummary | change_summary | String? | yes | no | - | - | - | @map("change_summary") |
| eventKey | event_key | String? | yes | no | - | - | - | @unique @map("event_key") |
| createdAt | created_at | DateTime | no | no | @default(now()) | @db.Timestamptz(6) | - | @default(now()) @map("created_at") @db.Timestamptz(6) |
| project | project | Project | no | no | - | - | @relation(fields: [projectId], references: [id]) | @relation(fields: [projectId], references: [id]) |
| artifactVersion | artifactVersion | ArtifactVersion? | yes | no | - | - | @relation(fields: [artifactVersionId], references: [id]) | @relation(fields: [artifactVersionId], references: [id]) |
| draft | draft | LiveDocSectionDraft? | yes | no | - | - | @relation(fields: [draftId], references: [id]) | @relation(fields: [draftId], references: [id]) |
| proposal | proposal | SpecChangeProposal? | yes | no | - | - | @relation("live_doc_revision_proposal", fields: [proposalId], references: [id]) | @relation("live_doc_revision_proposal", fields: [proposalId], references: [id]) |
| actor | actor | User? | yes | no | - | - | @relation("live_doc_revision_actor", fields: [actorUserId], references: [id]) | @relation("live_doc_revision_actor", fields: [actorUserId], references: [id]) |

Constraints and mappings:

- `@@index([projectId, sectionKey, createdAt(sort: Desc)])`
- `@@index([proposalId, createdAt(sort: Desc)])`
- `@@index([draftId, createdAt(sort: Desc)])`
- `@@index([projectId, documentSectionId])`
- `@@map("live_doc_section_revisions")`


### AgentContextPack

DB table: `agent_context_packs`

Primary key: `id`

```prisma
model AgentContextPack {
  id                    String                         @id @default(uuid()) @db.Uuid
  orgId                 String                         @map("org_id") @db.Uuid
  projectId             String                         @map("project_id") @db.Uuid
  createdByUserId       String                         @map("created_by_user_id") @db.Uuid
  updatedByUserId       String?                        @map("updated_by_user_id") @db.Uuid
  refreshedByUserId     String?                        @map("refreshed_by_user_id") @db.Uuid
  title                 String
  taskPrompt            String                         @map("task_prompt")
  taskType              AgentContextPackTaskType       @map("task_type")
  targetAgentJson       Json?                          @map("target_agent_json")
  sourceMode            AgentContextPackSourceMode     @map("source_mode")
  seedRefJson           Json?                          @map("seed_ref_json")
  status                AgentContextPackStatus         @default(active)
  visibility            AgentContextPackVisibility     @default(internal)
  budgetPreset          AgentContextPackBudgetPreset   @default(normal) @map("budget_preset")
  maxTokenBudget        Int?                           @map("max_token_budget")
  tokenEstimate         Int                            @map("token_estimate")
  tokenEstimateMethod   String                         @map("token_estimate_method")
  sourceCount           Int                            @map("source_count")
  evidenceCount         Int                            @map("evidence_count")
  citationCount         Int                            @map("citation_count")
  openTargetCount       Int                            @map("open_target_count")
  productBrainVersionId String?                        @map("product_brain_version_id") @db.Uuid
  liveDocVersionId      String?                        @map("live_doc_version_id") @db.Uuid
  documentVersionId     String?                        @map("document_version_id") @db.Uuid
  artifactVersionId     String?                        @map("artifact_version_id") @db.Uuid
  sectionsJson          Json                           @map("sections_json")
  bodyMarkdown          String                         @map("body_markdown")
  limitationsJson       Json                           @map("limitations_json")
  warningsJson          Json                           @map("warnings_json")
  errorsJson            Json?                          @map("errors_json")
  generatedAt           DateTime                       @map("generated_at") @db.Timestamptz(6)
  refreshedAt           DateTime?                      @map("refreshed_at") @db.Timestamptz(6)
  archivedAt            DateTime?                      @map("archived_at") @db.Timestamptz(6)
  deletedAt             DateTime?                      @map("deleted_at") @db.Timestamptz(6)
  createdAt             DateTime                       @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt             DateTime                       @updatedAt @map("updated_at") @db.Timestamptz(6)
  sources               AgentContextPackSource[]

  @@index([orgId, projectId, status, updatedAt])
  @@index([projectId, createdAt])
  @@map("agent_context_packs")
}
```

| Prisma field | DB column | Type | Optional | List | Default | DB type | Relation | Attributes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| id | id | String | no | no | @default(uuid()) | @db.Uuid | - | @id @default(uuid()) @db.Uuid |
| orgId | org_id | String | no | no | - | @db.Uuid | - | @map("org_id") @db.Uuid |
| projectId | project_id | String | no | no | - | @db.Uuid | - | @map("project_id") @db.Uuid |
| createdByUserId | created_by_user_id | String | no | no | - | @db.Uuid | - | @map("created_by_user_id") @db.Uuid |
| updatedByUserId | updated_by_user_id | String? | yes | no | - | @db.Uuid | - | @map("updated_by_user_id") @db.Uuid |
| refreshedByUserId | refreshed_by_user_id | String? | yes | no | - | @db.Uuid | - | @map("refreshed_by_user_id") @db.Uuid |
| title | title | String | no | no | - | - | - | - |
| taskPrompt | task_prompt | String | no | no | - | - | - | @map("task_prompt") |
| taskType | task_type | AgentContextPackTaskType | no | no | - | - | - | @map("task_type") |
| targetAgentJson | target_agent_json | Json? | yes | no | - | - | - | @map("target_agent_json") |
| sourceMode | source_mode | AgentContextPackSourceMode | no | no | - | - | - | @map("source_mode") |
| seedRefJson | seed_ref_json | Json? | yes | no | - | - | - | @map("seed_ref_json") |
| status | status | AgentContextPackStatus | no | no | @default(active) | - | - | @default(active) |
| visibility | visibility | AgentContextPackVisibility | no | no | @default(internal) | - | - | @default(internal) |
| budgetPreset | budget_preset | AgentContextPackBudgetPreset | no | no | @default(normal) @map("budget_preset") | - | - | @default(normal) @map("budget_preset") |
| maxTokenBudget | max_token_budget | Int? | yes | no | - | - | - | @map("max_token_budget") |
| tokenEstimate | token_estimate | Int | no | no | - | - | - | @map("token_estimate") |
| tokenEstimateMethod | token_estimate_method | String | no | no | - | - | - | @map("token_estimate_method") |
| sourceCount | source_count | Int | no | no | - | - | - | @map("source_count") |
| evidenceCount | evidence_count | Int | no | no | - | - | - | @map("evidence_count") |
| citationCount | citation_count | Int | no | no | - | - | - | @map("citation_count") |
| openTargetCount | open_target_count | Int | no | no | - | - | - | @map("open_target_count") |
| productBrainVersionId | product_brain_version_id | String? | yes | no | - | @db.Uuid | - | @map("product_brain_version_id") @db.Uuid |
| liveDocVersionId | live_doc_version_id | String? | yes | no | - | @db.Uuid | - | @map("live_doc_version_id") @db.Uuid |
| documentVersionId | document_version_id | String? | yes | no | - | @db.Uuid | - | @map("document_version_id") @db.Uuid |
| artifactVersionId | artifact_version_id | String? | yes | no | - | @db.Uuid | - | @map("artifact_version_id") @db.Uuid |
| sectionsJson | sections_json | Json | no | no | - | - | - | @map("sections_json") |
| bodyMarkdown | body_markdown | String | no | no | - | - | - | @map("body_markdown") |
| limitationsJson | limitations_json | Json | no | no | - | - | - | @map("limitations_json") |
| warningsJson | warnings_json | Json | no | no | - | - | - | @map("warnings_json") |
| errorsJson | errors_json | Json? | yes | no | - | - | - | @map("errors_json") |
| generatedAt | generated_at | DateTime | no | no | - | @db.Timestamptz(6) | - | @map("generated_at") @db.Timestamptz(6) |
| refreshedAt | refreshed_at | DateTime? | yes | no | - | @db.Timestamptz(6) | - | @map("refreshed_at") @db.Timestamptz(6) |
| archivedAt | archived_at | DateTime? | yes | no | - | @db.Timestamptz(6) | - | @map("archived_at") @db.Timestamptz(6) |
| deletedAt | deleted_at | DateTime? | yes | no | - | @db.Timestamptz(6) | - | @map("deleted_at") @db.Timestamptz(6) |
| createdAt | created_at | DateTime | no | no | @default(now()) | @db.Timestamptz(6) | - | @default(now()) @map("created_at") @db.Timestamptz(6) |
| updatedAt | updated_at | DateTime | no | no | - | @db.Timestamptz(6) | - | @updatedAt @map("updated_at") @db.Timestamptz(6) |
| sources | sources | AgentContextPackSource[] | no | yes | - | - | AgentContextPackSource | - |

Constraints and mappings:

- `@@index([orgId, projectId, status, updatedAt])`
- `@@index([projectId, createdAt])`
- `@@map("agent_context_packs")`


### AgentContextPackSource

DB table: `agent_context_pack_sources`

Primary key: `id`

```prisma
model AgentContextPackSource {
  id             String                         @id @default(uuid()) @db.Uuid
  orgId          String                         @map("org_id") @db.Uuid
  projectId      String                         @map("project_id") @db.Uuid
  packId         String                         @map("pack_id") @db.Uuid
  sourceType     String                         @map("source_type")
  sourceRefType  String                         @map("source_ref_type")
  sourceRefId    String                         @map("source_ref_id")
  relationship   String
  title          String
  excerpt        String?
  summary        String?
  whyItMatters   String?                        @map("why_it_matters")
  citationJson   Json?                          @map("citation_json")
  openTargetJson Json?                          @map("open_target_json")
  evidenceStatus AgentContextEvidenceStatus     @map("evidence_status")
  confidence     Float?
  sortOrder      Int                            @map("sort_order")
  visibility     AgentContextPackVisibility     @default(internal)
  provider       String?
  sourceDomain   String?                        @map("source_domain")
  createdAt      DateTime                       @default(now()) @map("created_at") @db.Timestamptz(6)
  pack           AgentContextPack               @relation(fields: [packId], references: [id], onDelete: Cascade)

  @@index([orgId, projectId])
  @@index([packId, sortOrder])
  @@index([projectId, sourceRefType, sourceRefId])
  @@map("agent_context_pack_sources")
}
```

| Prisma field | DB column | Type | Optional | List | Default | DB type | Relation | Attributes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| id | id | String | no | no | @default(uuid()) | @db.Uuid | - | @id @default(uuid()) @db.Uuid |
| orgId | org_id | String | no | no | - | @db.Uuid | - | @map("org_id") @db.Uuid |
| projectId | project_id | String | no | no | - | @db.Uuid | - | @map("project_id") @db.Uuid |
| packId | pack_id | String | no | no | - | @db.Uuid | - | @map("pack_id") @db.Uuid |
| sourceType | source_type | String | no | no | - | - | - | @map("source_type") |
| sourceRefType | source_ref_type | String | no | no | - | - | - | @map("source_ref_type") |
| sourceRefId | source_ref_id | String | no | no | - | - | - | @map("source_ref_id") |
| relationship | relationship | String | no | no | - | - | - | - |
| title | title | String | no | no | - | - | - | - |
| excerpt | excerpt | String? | yes | no | - | - | - | - |
| summary | summary | String? | yes | no | - | - | - | - |
| whyItMatters | why_it_matters | String? | yes | no | - | - | - | @map("why_it_matters") |
| citationJson | citation_json | Json? | yes | no | - | - | - | @map("citation_json") |
| openTargetJson | open_target_json | Json? | yes | no | - | - | - | @map("open_target_json") |
| evidenceStatus | evidence_status | AgentContextEvidenceStatus | no | no | - | - | - | @map("evidence_status") |
| confidence | confidence | Float? | yes | no | - | - | - | - |
| sortOrder | sort_order | Int | no | no | - | - | - | @map("sort_order") |
| visibility | visibility | AgentContextPackVisibility | no | no | @default(internal) | - | - | @default(internal) |
| provider | provider | String? | yes | no | - | - | - | - |
| sourceDomain | source_domain | String? | yes | no | - | - | - | @map("source_domain") |
| createdAt | created_at | DateTime | no | no | @default(now()) | @db.Timestamptz(6) | - | @default(now()) @map("created_at") @db.Timestamptz(6) |
| pack | pack | AgentContextPack | no | no | - | - | @relation(fields: [packId], references: [id], onDelete: Cascade) | @relation(fields: [packId], references: [id], onDelete: Cascade) |

Constraints and mappings:

- `@@index([orgId, projectId])`
- `@@index([packId, sortOrder])`
- `@@index([projectId, sourceRefType, sourceRefId])`
- `@@map("agent_context_pack_sources")`


### AgentRun

DB table: `agent_runs`

Primary key: `id`

```prisma
model AgentRun {
  id                              String                 @id @default(uuid()) @db.Uuid
  orgId                           String                 @map("org_id") @db.Uuid
  projectId                       String                 @map("project_id") @db.Uuid
  contextPackId                   String?                @map("context_pack_id") @db.Uuid
  contextPackGeneratedAt          DateTime?              @map("context_pack_generated_at") @db.Timestamptz(6)
  exportRefJson                   Json?                  @map("export_ref_json")
  exportFormat                    String?                @map("export_format")
  createdByUserId                 String                 @map("created_by_user_id") @db.Uuid
  updatedByUserId                 String?                @map("updated_by_user_id") @db.Uuid
  reviewedByUserId                String?                @map("reviewed_by_user_id") @db.Uuid
  targetAgentJson                 Json?                  @map("target_agent_json")
  provider                        String?
  agentLabel                      String?                @map("agent_label")
  taskTitle                       String                 @map("task_title")
  taskType                        AgentRunTaskType       @map("task_type")
  taskDescription                 String?                @map("task_description")
  promptSource                    AgentRunPromptSource   @default(manually_pasted) @map("prompt_source")
  promptSent                      String?                @map("prompt_sent")
  promptHash                      String?                @map("prompt_hash")
  status                          AgentRunStatus         @default(planned)
  outputSummary                   String?                @map("output_summary")
  fullOutput                      String?                @map("full_output")
  implementationNotes             String?                @map("implementation_notes")
  branchName                      String?                @map("branch_name")
  commitSha                       String?                @map("commit_sha")
  prUrl                           String?                @map("pr_url")
  filesChangedJson                Json                   @map("files_changed_json")
  modulesTouchedJson              Json                   @map("modules_touched_json")
  testsRunJson                    Json                   @map("tests_run_json")
  testStatus                      String?                @map("test_status")
  docsUpdatedJson                 Json                   @map("docs_updated_json")
  risksFoundJson                  Json                   @map("risks_found_json")
  followUpQuestionsJson           Json                   @map("follow_up_questions_json")
  humanReviewResult               AgentRunReviewResult   @default(unreviewed) @map("human_review_result")
  humanReviewNotes                String?                @map("human_review_notes")
  possibleProductBrainImplications Boolean               @default(false) @map("possible_product_brain_implications")
  productBrainImplicationsJson    Json?                  @map("product_brain_implications_json")
  limitationsJson                 Json                   @map("limitations_json")
  warningsJson                    Json                   @map("warnings_json")
  unverifiedClaims                Boolean                @default(true) @map("unverified_claims")
  requiresHumanReview             Boolean                @default(true) @map("requires_human_review")
  visibility                      AgentContextPackVisibility @default(internal)
  indexedForSocrates              Boolean                @default(true) @map("indexed_for_socrates")
  indexedAt                       DateTime?              @map("indexed_at") @db.Timestamptz(6)
  retrievalSummary                String?                @map("retrieval_summary")
  citationJson                    Json?                  @map("citation_json")
  openTargetJson                  Json?                  @map("open_target_json")
  reviewedAt                      DateTime?              @map("reviewed_at") @db.Timestamptz(6)
  archivedAt                      DateTime?              @map("archived_at") @db.Timestamptz(6)
  deletedAt                       DateTime?              @map("deleted_at") @db.Timestamptz(6)
  createdAt                       DateTime               @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt                       DateTime               @updatedAt @map("updated_at") @db.Timestamptz(6)

  @@index([orgId, projectId, status, updatedAt])
  @@index([projectId, contextPackId, createdAt])
  @@index([projectId, provider, createdAt])
  @@index([projectId, taskType, createdAt])
  @@index([projectId, humanReviewResult, reviewedAt])
  @@index([projectId, branchName])
  @@map("agent_runs")
}
```

| Prisma field | DB column | Type | Optional | List | Default | DB type | Relation | Attributes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| id | id | String | no | no | @default(uuid()) | @db.Uuid | - | @id @default(uuid()) @db.Uuid |
| orgId | org_id | String | no | no | - | @db.Uuid | - | @map("org_id") @db.Uuid |
| projectId | project_id | String | no | no | - | @db.Uuid | - | @map("project_id") @db.Uuid |
| contextPackId | context_pack_id | String? | yes | no | - | @db.Uuid | - | @map("context_pack_id") @db.Uuid |
| contextPackGeneratedAt | context_pack_generated_at | DateTime? | yes | no | - | @db.Timestamptz(6) | - | @map("context_pack_generated_at") @db.Timestamptz(6) |
| exportRefJson | export_ref_json | Json? | yes | no | - | - | - | @map("export_ref_json") |
| exportFormat | export_format | String? | yes | no | - | - | - | @map("export_format") |
| createdByUserId | created_by_user_id | String | no | no | - | @db.Uuid | - | @map("created_by_user_id") @db.Uuid |
| updatedByUserId | updated_by_user_id | String? | yes | no | - | @db.Uuid | - | @map("updated_by_user_id") @db.Uuid |
| reviewedByUserId | reviewed_by_user_id | String? | yes | no | - | @db.Uuid | - | @map("reviewed_by_user_id") @db.Uuid |
| targetAgentJson | target_agent_json | Json? | yes | no | - | - | - | @map("target_agent_json") |
| provider | provider | String? | yes | no | - | - | - | - |
| agentLabel | agent_label | String? | yes | no | - | - | - | @map("agent_label") |
| taskTitle | task_title | String | no | no | - | - | - | @map("task_title") |
| taskType | task_type | AgentRunTaskType | no | no | - | - | - | @map("task_type") |
| taskDescription | task_description | String? | yes | no | - | - | - | @map("task_description") |
| promptSource | prompt_source | AgentRunPromptSource | no | no | @default(manually_pasted) @map("prompt_source") | - | - | @default(manually_pasted) @map("prompt_source") |
| promptSent | prompt_sent | String? | yes | no | - | - | - | @map("prompt_sent") |
| promptHash | prompt_hash | String? | yes | no | - | - | - | @map("prompt_hash") |
| status | status | AgentRunStatus | no | no | @default(planned) | - | - | @default(planned) |
| outputSummary | output_summary | String? | yes | no | - | - | - | @map("output_summary") |
| fullOutput | full_output | String? | yes | no | - | - | - | @map("full_output") |
| implementationNotes | implementation_notes | String? | yes | no | - | - | - | @map("implementation_notes") |
| branchName | branch_name | String? | yes | no | - | - | - | @map("branch_name") |
| commitSha | commit_sha | String? | yes | no | - | - | - | @map("commit_sha") |
| prUrl | pr_url | String? | yes | no | - | - | - | @map("pr_url") |
| filesChangedJson | files_changed_json | Json | no | no | - | - | - | @map("files_changed_json") |
| modulesTouchedJson | modules_touched_json | Json | no | no | - | - | - | @map("modules_touched_json") |
| testsRunJson | tests_run_json | Json | no | no | - | - | - | @map("tests_run_json") |
| testStatus | test_status | String? | yes | no | - | - | - | @map("test_status") |
| docsUpdatedJson | docs_updated_json | Json | no | no | - | - | - | @map("docs_updated_json") |
| risksFoundJson | risks_found_json | Json | no | no | - | - | - | @map("risks_found_json") |
| followUpQuestionsJson | follow_up_questions_json | Json | no | no | - | - | - | @map("follow_up_questions_json") |
| humanReviewResult | human_review_result | AgentRunReviewResult | no | no | @default(unreviewed) @map("human_review_result") | - | - | @default(unreviewed) @map("human_review_result") |
| humanReviewNotes | human_review_notes | String? | yes | no | - | - | - | @map("human_review_notes") |
| possibleProductBrainImplications | possible_product_brain_implications | Boolean | no | no | @default(false) @map("possible_product_brain_implications") | - | - | @default(false) @map("possible_product_brain_implications") |
| productBrainImplicationsJson | product_brain_implications_json | Json? | yes | no | - | - | - | @map("product_brain_implications_json") |
| limitationsJson | limitations_json | Json | no | no | - | - | - | @map("limitations_json") |
| warningsJson | warnings_json | Json | no | no | - | - | - | @map("warnings_json") |
| unverifiedClaims | unverified_claims | Boolean | no | no | @default(true) @map("unverified_claims") | - | - | @default(true) @map("unverified_claims") |
| requiresHumanReview | requires_human_review | Boolean | no | no | @default(true) @map("requires_human_review") | - | - | @default(true) @map("requires_human_review") |
| visibility | visibility | AgentContextPackVisibility | no | no | @default(internal) | - | - | @default(internal) |
| indexedForSocrates | indexed_for_socrates | Boolean | no | no | @default(true) @map("indexed_for_socrates") | - | - | @default(true) @map("indexed_for_socrates") |
| indexedAt | indexed_at | DateTime? | yes | no | - | @db.Timestamptz(6) | - | @map("indexed_at") @db.Timestamptz(6) |
| retrievalSummary | retrieval_summary | String? | yes | no | - | - | - | @map("retrieval_summary") |
| citationJson | citation_json | Json? | yes | no | - | - | - | @map("citation_json") |
| openTargetJson | open_target_json | Json? | yes | no | - | - | - | @map("open_target_json") |
| reviewedAt | reviewed_at | DateTime? | yes | no | - | @db.Timestamptz(6) | - | @map("reviewed_at") @db.Timestamptz(6) |
| archivedAt | archived_at | DateTime? | yes | no | - | @db.Timestamptz(6) | - | @map("archived_at") @db.Timestamptz(6) |
| deletedAt | deleted_at | DateTime? | yes | no | - | @db.Timestamptz(6) | - | @map("deleted_at") @db.Timestamptz(6) |
| createdAt | created_at | DateTime | no | no | @default(now()) | @db.Timestamptz(6) | - | @default(now()) @map("created_at") @db.Timestamptz(6) |
| updatedAt | updated_at | DateTime | no | no | - | @db.Timestamptz(6) | - | @updatedAt @map("updated_at") @db.Timestamptz(6) |

Constraints and mappings:

- `@@index([orgId, projectId, status, updatedAt])`
- `@@index([projectId, contextPackId, createdAt])`
- `@@index([projectId, provider, createdAt])`
- `@@index([projectId, taskType, createdAt])`
- `@@index([projectId, humanReviewResult, reviewedAt])`
- `@@index([projectId, branchName])`
- `@@map("agent_runs")`


### McpToken

DB table: `mcp_tokens`

Primary key: `id`

```prisma
model McpToken {
  id                    String         @id @default(uuid()) @db.Uuid
  orgId                 String         @map("org_id") @db.Uuid
  createdByUserId       String         @map("created_by_user_id") @db.Uuid
  revokedByUserId       String?        @map("revoked_by_user_id") @db.Uuid
  label                 String
  tokenPrefix           String         @map("token_prefix")
  tokenHash             String         @unique @map("token_hash")
  mode                  McpTokenMode
  status                McpTokenStatus @default(active)
  allowedProjectIdsJson Json           @map("allowed_project_ids_json")
  allowedToolsJson      Json           @map("allowed_tools_json")
  readOnly              Boolean        @default(true) @map("read_only")
  allowControlledWrites Boolean        @default(false) @map("allow_controlled_writes")
  rateLimitProfile      String         @default("standard") @map("rate_limit_profile")
  expiresAt             DateTime?      @map("expires_at") @db.Timestamptz(6)
  lastUsedAt            DateTime?      @map("last_used_at") @db.Timestamptz(6)
  revokedAt             DateTime?      @map("revoked_at") @db.Timestamptz(6)
  createdAt             DateTime       @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt             DateTime       @updatedAt @map("updated_at") @db.Timestamptz(6)

  @@index([orgId, createdByUserId, status, createdAt])
  @@index([tokenPrefix])
  @@index([status, expiresAt])
  @@map("mcp_tokens")
}
```

| Prisma field | DB column | Type | Optional | List | Default | DB type | Relation | Attributes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| id | id | String | no | no | @default(uuid()) | @db.Uuid | - | @id @default(uuid()) @db.Uuid |
| orgId | org_id | String | no | no | - | @db.Uuid | - | @map("org_id") @db.Uuid |
| createdByUserId | created_by_user_id | String | no | no | - | @db.Uuid | - | @map("created_by_user_id") @db.Uuid |
| revokedByUserId | revoked_by_user_id | String? | yes | no | - | @db.Uuid | - | @map("revoked_by_user_id") @db.Uuid |
| label | label | String | no | no | - | - | - | - |
| tokenPrefix | token_prefix | String | no | no | - | - | - | @map("token_prefix") |
| tokenHash | token_hash | String | no | no | - | - | - | @unique @map("token_hash") |
| mode | mode | McpTokenMode | no | no | - | - | - | - |
| status | status | McpTokenStatus | no | no | @default(active) | - | - | @default(active) |
| allowedProjectIdsJson | allowed_project_ids_json | Json | no | no | - | - | - | @map("allowed_project_ids_json") |
| allowedToolsJson | allowed_tools_json | Json | no | no | - | - | - | @map("allowed_tools_json") |
| readOnly | read_only | Boolean | no | no | @default(true) @map("read_only") | - | - | @default(true) @map("read_only") |
| allowControlledWrites | allow_controlled_writes | Boolean | no | no | @default(false) @map("allow_controlled_writes") | - | - | @default(false) @map("allow_controlled_writes") |
| rateLimitProfile | rate_limit_profile | String | no | no | @default("standard") @map("rate_limit_profile") | - | - | @default("standard") @map("rate_limit_profile") |
| expiresAt | expires_at | DateTime? | yes | no | - | @db.Timestamptz(6) | - | @map("expires_at") @db.Timestamptz(6) |
| lastUsedAt | last_used_at | DateTime? | yes | no | - | @db.Timestamptz(6) | - | @map("last_used_at") @db.Timestamptz(6) |
| revokedAt | revoked_at | DateTime? | yes | no | - | @db.Timestamptz(6) | - | @map("revoked_at") @db.Timestamptz(6) |
| createdAt | created_at | DateTime | no | no | @default(now()) | @db.Timestamptz(6) | - | @default(now()) @map("created_at") @db.Timestamptz(6) |
| updatedAt | updated_at | DateTime | no | no | - | @db.Timestamptz(6) | - | @updatedAt @map("updated_at") @db.Timestamptz(6) |

Constraints and mappings:

- `@@index([orgId, createdByUserId, status, createdAt])`
- `@@index([tokenPrefix])`
- `@@index([status, expiresAt])`
- `@@map("mcp_tokens")`


### AgentQualityReview

DB table: `agent_quality_reviews`

Primary key: `id`

```prisma
model AgentQualityReview {
  id                         String                     @id @default(uuid()) @db.Uuid
  orgId                      String                     @map("org_id") @db.Uuid
  projectId                  String                     @map("project_id") @db.Uuid
  contextPackId              String?                    @map("context_pack_id") @db.Uuid
  agentRunId                 String?                    @map("agent_run_id") @db.Uuid
  exportRefJson              Json?                      @map("export_ref_json")
  createdByUserId            String                     @map("created_by_user_id") @db.Uuid
  archivedByUserId           String?                    @map("archived_by_user_id") @db.Uuid
  reviewType                 AgentQualityReviewType     @map("review_type")
  reviewMode                 String                     @default("deterministic") @map("review_mode")
  status                     AgentQualityReviewStatus   @default(completed)
  overallScore               Float                      @map("overall_score")
  scoreLabel                 AgentQualityScoreLabel     @map("score_label")
  recommendation             AgentQualityRecommendation
  readinessToExport          Boolean?                   @map("readiness_to_export")
  needsFollowUp              Boolean                    @default(false) @map("needs_follow_up")
  highSeverityFindingCount   Int                        @default(0) @map("high_severity_finding_count")
  criticalFindingCount       Int                        @default(0) @map("critical_finding_count")
  summary                    String
  inputSummary               String?                    @map("input_summary")
  scoresJson                 Json                       @map("scores_json")
  findingsJson               Json                       @map("findings_json")
  matchedRequirementsJson    Json                       @map("matched_requirements_json")
  missingRequirementsJson    Json                       @map("missing_requirements_json")
  hallucinatedAssumptionsJson Json                      @map("hallucinated_assumptions_json")
  driftFindingsJson          Json                       @map("drift_findings_json")
  riskFindingsJson           Json                       @map("risk_findings_json")
  testGapsJson               Json                       @map("test_gaps_json")
  docsGapsJson               Json                       @map("docs_gaps_json")
  openQuestionsJson          Json                       @map("open_questions_json")
  carryForwardNotesJson      Json                       @map("carry_forward_notes_json")
  citationsJson              Json                       @map("citations_json")
  openTargetsJson            Json                       @map("open_targets_json")
  limitationsJson            Json                       @map("limitations_json")
  warningsJson               Json                       @map("warnings_json")
  modelMetadataJson          Json?                      @map("model_metadata_json")
  fallbackMetadataJson       Json?                      @map("fallback_metadata_json")
  indexedForSocrates         Boolean                    @default(true) @map("indexed_for_socrates")
  indexedAt                  DateTime?                  @map("indexed_at") @db.Timestamptz(6)
  retrievalSummary           String?                    @map("retrieval_summary")
  archivedAt                 DateTime?                  @map("archived_at") @db.Timestamptz(6)
  deletedAt                  DateTime?                  @map("deleted_at") @db.Timestamptz(6)
  createdAt                  DateTime                   @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt                  DateTime                   @updatedAt @map("updated_at") @db.Timestamptz(6)

  @@index([orgId, projectId, reviewType, status, createdAt])
  @@index([projectId, contextPackId, reviewType, createdAt])
  @@index([projectId, agentRunId, reviewType, createdAt])
  @@index([projectId, scoreLabel, createdAt])
  @@index([projectId, needsFollowUp, createdAt])
  @@map("agent_quality_reviews")
}
```

| Prisma field | DB column | Type | Optional | List | Default | DB type | Relation | Attributes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| id | id | String | no | no | @default(uuid()) | @db.Uuid | - | @id @default(uuid()) @db.Uuid |
| orgId | org_id | String | no | no | - | @db.Uuid | - | @map("org_id") @db.Uuid |
| projectId | project_id | String | no | no | - | @db.Uuid | - | @map("project_id") @db.Uuid |
| contextPackId | context_pack_id | String? | yes | no | - | @db.Uuid | - | @map("context_pack_id") @db.Uuid |
| agentRunId | agent_run_id | String? | yes | no | - | @db.Uuid | - | @map("agent_run_id") @db.Uuid |
| exportRefJson | export_ref_json | Json? | yes | no | - | - | - | @map("export_ref_json") |
| createdByUserId | created_by_user_id | String | no | no | - | @db.Uuid | - | @map("created_by_user_id") @db.Uuid |
| archivedByUserId | archived_by_user_id | String? | yes | no | - | @db.Uuid | - | @map("archived_by_user_id") @db.Uuid |
| reviewType | review_type | AgentQualityReviewType | no | no | - | - | - | @map("review_type") |
| reviewMode | review_mode | String | no | no | @default("deterministic") @map("review_mode") | - | - | @default("deterministic") @map("review_mode") |
| status | status | AgentQualityReviewStatus | no | no | @default(completed) | - | - | @default(completed) |
| overallScore | overall_score | Float | no | no | - | - | - | @map("overall_score") |
| scoreLabel | score_label | AgentQualityScoreLabel | no | no | - | - | - | @map("score_label") |
| recommendation | recommendation | AgentQualityRecommendation | no | no | - | - | - | - |
| readinessToExport | readiness_to_export | Boolean? | yes | no | - | - | - | @map("readiness_to_export") |
| needsFollowUp | needs_follow_up | Boolean | no | no | @default(false) @map("needs_follow_up") | - | - | @default(false) @map("needs_follow_up") |
| highSeverityFindingCount | high_severity_finding_count | Int | no | no | @default(0) @map("high_severity_finding_count") | - | - | @default(0) @map("high_severity_finding_count") |
| criticalFindingCount | critical_finding_count | Int | no | no | @default(0) @map("critical_finding_count") | - | - | @default(0) @map("critical_finding_count") |
| summary | summary | String | no | no | - | - | - | - |
| inputSummary | input_summary | String? | yes | no | - | - | - | @map("input_summary") |
| scoresJson | scores_json | Json | no | no | - | - | - | @map("scores_json") |
| findingsJson | findings_json | Json | no | no | - | - | - | @map("findings_json") |
| matchedRequirementsJson | matched_requirements_json | Json | no | no | - | - | - | @map("matched_requirements_json") |
| missingRequirementsJson | missing_requirements_json | Json | no | no | - | - | - | @map("missing_requirements_json") |
| hallucinatedAssumptionsJson | hallucinated_assumptions_json | Json | no | no | - | - | - | @map("hallucinated_assumptions_json") |
| driftFindingsJson | drift_findings_json | Json | no | no | - | - | - | @map("drift_findings_json") |
| riskFindingsJson | risk_findings_json | Json | no | no | - | - | - | @map("risk_findings_json") |
| testGapsJson | test_gaps_json | Json | no | no | - | - | - | @map("test_gaps_json") |
| docsGapsJson | docs_gaps_json | Json | no | no | - | - | - | @map("docs_gaps_json") |
| openQuestionsJson | open_questions_json | Json | no | no | - | - | - | @map("open_questions_json") |
| carryForwardNotesJson | carry_forward_notes_json | Json | no | no | - | - | - | @map("carry_forward_notes_json") |
| citationsJson | citations_json | Json | no | no | - | - | - | @map("citations_json") |
| openTargetsJson | open_targets_json | Json | no | no | - | - | - | @map("open_targets_json") |
| limitationsJson | limitations_json | Json | no | no | - | - | - | @map("limitations_json") |
| warningsJson | warnings_json | Json | no | no | - | - | - | @map("warnings_json") |
| modelMetadataJson | model_metadata_json | Json? | yes | no | - | - | - | @map("model_metadata_json") |
| fallbackMetadataJson | fallback_metadata_json | Json? | yes | no | - | - | - | @map("fallback_metadata_json") |
| indexedForSocrates | indexed_for_socrates | Boolean | no | no | @default(true) @map("indexed_for_socrates") | - | - | @default(true) @map("indexed_for_socrates") |
| indexedAt | indexed_at | DateTime? | yes | no | - | @db.Timestamptz(6) | - | @map("indexed_at") @db.Timestamptz(6) |
| retrievalSummary | retrieval_summary | String? | yes | no | - | - | - | @map("retrieval_summary") |
| archivedAt | archived_at | DateTime? | yes | no | - | @db.Timestamptz(6) | - | @map("archived_at") @db.Timestamptz(6) |
| deletedAt | deleted_at | DateTime? | yes | no | - | @db.Timestamptz(6) | - | @map("deleted_at") @db.Timestamptz(6) |
| createdAt | created_at | DateTime | no | no | @default(now()) | @db.Timestamptz(6) | - | @default(now()) @map("created_at") @db.Timestamptz(6) |
| updatedAt | updated_at | DateTime | no | no | - | @db.Timestamptz(6) | - | @updatedAt @map("updated_at") @db.Timestamptz(6) |

Constraints and mappings:

- `@@index([orgId, projectId, reviewType, status, createdAt])`
- `@@index([projectId, contextPackId, reviewType, createdAt])`
- `@@index([projectId, agentRunId, reviewType, createdAt])`
- `@@index([projectId, scoreLabel, createdAt])`
- `@@index([projectId, needsFollowUp, createdAt])`
- `@@map("agent_quality_reviews")`


### AgentMarkdownFileSet

DB table: `agent_markdown_file_sets`

Primary key: `id`

```prisma
model AgentMarkdownFileSet {
  id                     String                       @id @default(uuid()) @db.Uuid
  orgId                  String                       @map("org_id") @db.Uuid
  projectId              String                       @map("project_id") @db.Uuid
  name                   String
  description            String?
  repoOwner              String?                      @map("repo_owner")
  repoName               String?                      @map("repo_name")
  targetBranch           String                       @map("target_branch")
  branchProfile          AgentMarkdownBranchProfile   @map("branch_profile")
  status                 AgentMarkdownFileSetStatus   @default(active)
  visibility             AgentContextPackVisibility   @default(internal)
  redactionMode          String                       @default("internal") @map("redaction_mode")
  sourceDomainsJson      Json                         @default("[]") @map("source_domains_json")
  defaultTemplateVersion String                       @default("feature12-step1-v1") @map("default_template_version")
  createdByUserId        String                       @map("created_by_user_id") @db.Uuid
  updatedByUserId        String?                      @map("updated_by_user_id") @db.Uuid
  archivedAt             DateTime?                    @map("archived_at") @db.Timestamptz(6)
  createdAt              DateTime                     @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt              DateTime                     @updatedAt @map("updated_at") @db.Timestamptz(6)
  files                  AgentMarkdownFile[]
  versions               AgentMarkdownFileVersion[]
  syncRuns               AgentMarkdownSyncRun[]
  qualityReports         AgentMarkdownFileQualityReport[]
  driftReports           AgentMarkdownFileDriftReport[]

  @@index([orgId, projectId, status, updatedAt], map: "amfs_org_project_status_updated_idx")
  @@index([projectId, branchProfile, targetBranch], map: "amfs_project_profile_branch_idx")
  @@map("agent_markdown_file_sets")
}
```

| Prisma field | DB column | Type | Optional | List | Default | DB type | Relation | Attributes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| id | id | String | no | no | @default(uuid()) | @db.Uuid | - | @id @default(uuid()) @db.Uuid |
| orgId | org_id | String | no | no | - | @db.Uuid | - | @map("org_id") @db.Uuid |
| projectId | project_id | String | no | no | - | @db.Uuid | - | @map("project_id") @db.Uuid |
| name | name | String | no | no | - | - | - | - |
| description | description | String? | yes | no | - | - | - | - |
| repoOwner | repo_owner | String? | yes | no | - | - | - | @map("repo_owner") |
| repoName | repo_name | String? | yes | no | - | - | - | @map("repo_name") |
| targetBranch | target_branch | String | no | no | - | - | - | @map("target_branch") |
| branchProfile | branch_profile | AgentMarkdownBranchProfile | no | no | - | - | - | @map("branch_profile") |
| status | status | AgentMarkdownFileSetStatus | no | no | @default(active) | - | - | @default(active) |
| visibility | visibility | AgentContextPackVisibility | no | no | @default(internal) | - | - | @default(internal) |
| redactionMode | redaction_mode | String | no | no | @default("internal") @map("redaction_mode") | - | - | @default("internal") @map("redaction_mode") |
| sourceDomainsJson | source_domains_json | Json | no | no | @default("[]") @map("source_domains_json") | - | - | @default("[]") @map("source_domains_json") |
| defaultTemplateVersion | default_template_version | String | no | no | @default("feature12-step1-v1") @map("default_template_version") | - | - | @default("feature12-step1-v1") @map("default_template_version") |
| createdByUserId | created_by_user_id | String | no | no | - | @db.Uuid | - | @map("created_by_user_id") @db.Uuid |
| updatedByUserId | updated_by_user_id | String? | yes | no | - | @db.Uuid | - | @map("updated_by_user_id") @db.Uuid |
| archivedAt | archived_at | DateTime? | yes | no | - | @db.Timestamptz(6) | - | @map("archived_at") @db.Timestamptz(6) |
| createdAt | created_at | DateTime | no | no | @default(now()) | @db.Timestamptz(6) | - | @default(now()) @map("created_at") @db.Timestamptz(6) |
| updatedAt | updated_at | DateTime | no | no | - | @db.Timestamptz(6) | - | @updatedAt @map("updated_at") @db.Timestamptz(6) |
| files | files | AgentMarkdownFile[] | no | yes | - | - | AgentMarkdownFile | - |
| versions | versions | AgentMarkdownFileVersion[] | no | yes | - | - | AgentMarkdownFileVersion | - |
| syncRuns | syncRuns | AgentMarkdownSyncRun[] | no | yes | - | - | AgentMarkdownSyncRun | - |
| qualityReports | qualityReports | AgentMarkdownFileQualityReport[] | no | yes | - | - | AgentMarkdownFileQualityReport | - |
| driftReports | driftReports | AgentMarkdownFileDriftReport[] | no | yes | - | - | AgentMarkdownFileDriftReport | - |

Constraints and mappings:

- `@@index([orgId, projectId, status, updatedAt], map: "amfs_org_project_status_updated_idx")`
- `@@index([projectId, branchProfile, targetBranch], map: "amfs_project_profile_branch_idx")`
- `@@map("agent_markdown_file_sets")`


### AgentMarkdownFile

DB table: `agent_markdown_files`

Primary key: `id`

```prisma
model AgentMarkdownFile {
  id                String                   @id @default(uuid()) @db.Uuid
  orgId             String                   @map("org_id") @db.Uuid
  projectId         String                   @map("project_id") @db.Uuid
  fileSetId         String                   @map("file_set_id") @db.Uuid
  filePath          String                   @map("file_path")
  fileKind          AgentMarkdownFileKind    @map("file_kind")
  templateKey       String                   @map("template_key")
  title             String
  description       String?
  status            AgentMarkdownFileStatus  @default(active)
  sourceDomainsJson Json                     @default("[]") @map("source_domains_json")
  generationOrder   Int                      @map("generation_order")
  required          Boolean                  @default(true)
  createdByUserId   String                   @map("created_by_user_id") @db.Uuid
  updatedByUserId   String?                  @map("updated_by_user_id") @db.Uuid
  archivedAt        DateTime?                @map("archived_at") @db.Timestamptz(6)
  createdAt         DateTime                 @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt         DateTime                 @updatedAt @map("updated_at") @db.Timestamptz(6)
  fileSet           AgentMarkdownFileSet     @relation(fields: [fileSetId], references: [id], onDelete: Cascade)
  versions          AgentMarkdownFileVersion[]

  @@unique([fileSetId, filePath], map: "amf_file_set_path_key")
  @@index([orgId, projectId, status], map: "amf_org_project_status_idx")
  @@index([projectId, fileKind], map: "amf_project_kind_idx")
  @@map("agent_markdown_files")
}
```

| Prisma field | DB column | Type | Optional | List | Default | DB type | Relation | Attributes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| id | id | String | no | no | @default(uuid()) | @db.Uuid | - | @id @default(uuid()) @db.Uuid |
| orgId | org_id | String | no | no | - | @db.Uuid | - | @map("org_id") @db.Uuid |
| projectId | project_id | String | no | no | - | @db.Uuid | - | @map("project_id") @db.Uuid |
| fileSetId | file_set_id | String | no | no | - | @db.Uuid | - | @map("file_set_id") @db.Uuid |
| filePath | file_path | String | no | no | - | - | - | @map("file_path") |
| fileKind | file_kind | AgentMarkdownFileKind | no | no | - | - | - | @map("file_kind") |
| templateKey | template_key | String | no | no | - | - | - | @map("template_key") |
| title | title | String | no | no | - | - | - | - |
| description | description | String? | yes | no | - | - | - | - |
| status | status | AgentMarkdownFileStatus | no | no | @default(active) | - | - | @default(active) |
| sourceDomainsJson | source_domains_json | Json | no | no | @default("[]") @map("source_domains_json") | - | - | @default("[]") @map("source_domains_json") |
| generationOrder | generation_order | Int | no | no | - | - | - | @map("generation_order") |
| required | required | Boolean | no | no | @default(true) | - | - | @default(true) |
| createdByUserId | created_by_user_id | String | no | no | - | @db.Uuid | - | @map("created_by_user_id") @db.Uuid |
| updatedByUserId | updated_by_user_id | String? | yes | no | - | @db.Uuid | - | @map("updated_by_user_id") @db.Uuid |
| archivedAt | archived_at | DateTime? | yes | no | - | @db.Timestamptz(6) | - | @map("archived_at") @db.Timestamptz(6) |
| createdAt | created_at | DateTime | no | no | @default(now()) | @db.Timestamptz(6) | - | @default(now()) @map("created_at") @db.Timestamptz(6) |
| updatedAt | updated_at | DateTime | no | no | - | @db.Timestamptz(6) | - | @updatedAt @map("updated_at") @db.Timestamptz(6) |
| fileSet | fileSet | AgentMarkdownFileSet | no | no | - | - | @relation(fields: [fileSetId], references: [id], onDelete: Cascade) | @relation(fields: [fileSetId], references: [id], onDelete: Cascade) |
| versions | versions | AgentMarkdownFileVersion[] | no | yes | - | - | AgentMarkdownFileVersion | - |

Constraints and mappings:

- `@@unique([fileSetId, filePath], map: "amf_file_set_path_key")`
- `@@index([orgId, projectId, status], map: "amf_org_project_status_idx")`
- `@@index([projectId, fileKind], map: "amf_project_kind_idx")`
- `@@map("agent_markdown_files")`


### AgentMarkdownFileVersion

DB table: `agent_markdown_file_versions`

Primary key: `id`

```prisma
model AgentMarkdownFileVersion {
  id                                   String                         @id @default(uuid()) @db.Uuid
  orgId                                String                         @map("org_id") @db.Uuid
  projectId                            String                         @map("project_id") @db.Uuid
  fileSetId                            String                         @map("file_set_id") @db.Uuid
  fileId                               String                         @map("file_id") @db.Uuid
  versionNumber                        Int                            @map("version_number")
  contentMarkdown                      String                         @map("content_markdown")
  contentHash                          String                         @map("content_hash")
  generatedFromProductBrainVersionId   String?                        @map("generated_from_product_brain_version_id") @db.Uuid
  generatedFromLiveDocVersionId        String?                        @map("generated_from_live_doc_version_id") @db.Uuid
  generatedFromDocumentVersionIdsJson  Json                           @default("[]") @map("generated_from_document_version_ids_json")
  generatedFromArtifactVersionIdsJson  Json                           @default("[]") @map("generated_from_artifact_version_ids_json")
  contextPackIdsJson                   Json                           @default("[]") @map("context_pack_ids_json")
  agentRunCutoffAt                     DateTime?                      @map("agent_run_cutoff_at") @db.Timestamptz(6)
  reviewCutoffAt                       DateTime?                      @map("review_cutoff_at") @db.Timestamptz(6)
  sourceRefsJson                       Json                           @default("[]") @map("source_refs_json")
  citationsJson                        Json                           @default("[]") @map("citations_json")
  openTargetsJson                      Json                           @default("[]") @map("open_targets_json")
  limitationsJson                      Json                           @default("[]") @map("limitations_json")
  warningsJson                         Json                           @default("[]") @map("warnings_json")
  staleReasonsJson                     Json                           @default("[]") @map("stale_reasons_json")
  status                               AgentMarkdownFileVersionStatus @default(generated)
  generatedByUserId                    String                         @map("generated_by_user_id") @db.Uuid
  generatedAt                          DateTime                       @map("generated_at") @db.Timestamptz(6)
  createdAt                            DateTime                       @default(now()) @map("created_at") @db.Timestamptz(6)
  fileSet                              AgentMarkdownFileSet           @relation(fields: [fileSetId], references: [id], onDelete: Cascade)
  file                                 AgentMarkdownFile              @relation(fields: [fileId], references: [id], onDelete: Cascade)

  @@unique([fileId, versionNumber], map: "amfv_file_version_key")
  @@index([orgId, projectId, generatedAt], map: "amfv_org_project_generated_idx")
  @@index([projectId, fileSetId, generatedAt], map: "amfv_project_set_generated_idx")
  @@index([projectId, contentHash], map: "amfv_project_hash_idx")
  @@map("agent_markdown_file_versions")
}
```

| Prisma field | DB column | Type | Optional | List | Default | DB type | Relation | Attributes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| id | id | String | no | no | @default(uuid()) | @db.Uuid | - | @id @default(uuid()) @db.Uuid |
| orgId | org_id | String | no | no | - | @db.Uuid | - | @map("org_id") @db.Uuid |
| projectId | project_id | String | no | no | - | @db.Uuid | - | @map("project_id") @db.Uuid |
| fileSetId | file_set_id | String | no | no | - | @db.Uuid | - | @map("file_set_id") @db.Uuid |
| fileId | file_id | String | no | no | - | @db.Uuid | - | @map("file_id") @db.Uuid |
| versionNumber | version_number | Int | no | no | - | - | - | @map("version_number") |
| contentMarkdown | content_markdown | String | no | no | - | - | - | @map("content_markdown") |
| contentHash | content_hash | String | no | no | - | - | - | @map("content_hash") |
| generatedFromProductBrainVersionId | generated_from_product_brain_version_id | String? | yes | no | - | @db.Uuid | - | @map("generated_from_product_brain_version_id") @db.Uuid |
| generatedFromLiveDocVersionId | generated_from_live_doc_version_id | String? | yes | no | - | @db.Uuid | - | @map("generated_from_live_doc_version_id") @db.Uuid |
| generatedFromDocumentVersionIdsJson | generated_from_document_version_ids_json | Json | no | no | @default("[]") @map("generated_from_document_version_ids_json") | - | - | @default("[]") @map("generated_from_document_version_ids_json") |
| generatedFromArtifactVersionIdsJson | generated_from_artifact_version_ids_json | Json | no | no | @default("[]") @map("generated_from_artifact_version_ids_json") | - | - | @default("[]") @map("generated_from_artifact_version_ids_json") |
| contextPackIdsJson | context_pack_ids_json | Json | no | no | @default("[]") @map("context_pack_ids_json") | - | - | @default("[]") @map("context_pack_ids_json") |
| agentRunCutoffAt | agent_run_cutoff_at | DateTime? | yes | no | - | @db.Timestamptz(6) | - | @map("agent_run_cutoff_at") @db.Timestamptz(6) |
| reviewCutoffAt | review_cutoff_at | DateTime? | yes | no | - | @db.Timestamptz(6) | - | @map("review_cutoff_at") @db.Timestamptz(6) |
| sourceRefsJson | source_refs_json | Json | no | no | @default("[]") @map("source_refs_json") | - | - | @default("[]") @map("source_refs_json") |
| citationsJson | citations_json | Json | no | no | @default("[]") @map("citations_json") | - | - | @default("[]") @map("citations_json") |
| openTargetsJson | open_targets_json | Json | no | no | @default("[]") @map("open_targets_json") | - | - | @default("[]") @map("open_targets_json") |
| limitationsJson | limitations_json | Json | no | no | @default("[]") @map("limitations_json") | - | - | @default("[]") @map("limitations_json") |
| warningsJson | warnings_json | Json | no | no | @default("[]") @map("warnings_json") | - | - | @default("[]") @map("warnings_json") |
| staleReasonsJson | stale_reasons_json | Json | no | no | @default("[]") @map("stale_reasons_json") | - | - | @default("[]") @map("stale_reasons_json") |
| status | status | AgentMarkdownFileVersionStatus | no | no | @default(generated) | - | - | @default(generated) |
| generatedByUserId | generated_by_user_id | String | no | no | - | @db.Uuid | - | @map("generated_by_user_id") @db.Uuid |
| generatedAt | generated_at | DateTime | no | no | - | @db.Timestamptz(6) | - | @map("generated_at") @db.Timestamptz(6) |
| createdAt | created_at | DateTime | no | no | @default(now()) | @db.Timestamptz(6) | - | @default(now()) @map("created_at") @db.Timestamptz(6) |
| fileSet | fileSet | AgentMarkdownFileSet | no | no | - | - | @relation(fields: [fileSetId], references: [id], onDelete: Cascade) | @relation(fields: [fileSetId], references: [id], onDelete: Cascade) |
| file | file | AgentMarkdownFile | no | no | - | - | @relation(fields: [fileId], references: [id], onDelete: Cascade) | @relation(fields: [fileId], references: [id], onDelete: Cascade) |

Constraints and mappings:

- `@@unique([fileId, versionNumber], map: "amfv_file_version_key")`
- `@@index([orgId, projectId, generatedAt], map: "amfv_org_project_generated_idx")`
- `@@index([projectId, fileSetId, generatedAt], map: "amfv_project_set_generated_idx")`
- `@@index([projectId, contentHash], map: "amfv_project_hash_idx")`
- `@@map("agent_markdown_file_versions")`


### AgentMarkdownSyncRun

DB table: `agent_markdown_sync_runs`

Primary key: `id`

```prisma
model AgentMarkdownSyncRun {
  id               String                    @id @default(uuid()) @db.Uuid
  orgId            String                    @map("org_id") @db.Uuid
  projectId        String                    @map("project_id") @db.Uuid
  fileSetId        String                    @map("file_set_id") @db.Uuid
  mode             AgentMarkdownSyncMode
  status           AgentMarkdownSyncStatus   @default(running)
  summaryJson      Json                      @default("{}") @map("summary_json")
  changedFilesJson Json                      @default("[]") @map("changed_files_json")
  warningsJson     Json                      @default("[]") @map("warnings_json")
  limitationsJson  Json                      @default("[]") @map("limitations_json")
  createdByUserId  String                    @map("created_by_user_id") @db.Uuid
  startedAt        DateTime                  @map("started_at") @db.Timestamptz(6)
  finishedAt       DateTime?                 @map("finished_at") @db.Timestamptz(6)
  createdAt        DateTime                  @default(now()) @map("created_at") @db.Timestamptz(6)
  fileSet          AgentMarkdownFileSet      @relation(fields: [fileSetId], references: [id], onDelete: Cascade)

  @@index([orgId, projectId, status, createdAt], map: "amsr_org_project_status_created_idx")
  @@index([projectId, fileSetId, createdAt], map: "amsr_project_set_created_idx")
  @@map("agent_markdown_sync_runs")
}
```

| Prisma field | DB column | Type | Optional | List | Default | DB type | Relation | Attributes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| id | id | String | no | no | @default(uuid()) | @db.Uuid | - | @id @default(uuid()) @db.Uuid |
| orgId | org_id | String | no | no | - | @db.Uuid | - | @map("org_id") @db.Uuid |
| projectId | project_id | String | no | no | - | @db.Uuid | - | @map("project_id") @db.Uuid |
| fileSetId | file_set_id | String | no | no | - | @db.Uuid | - | @map("file_set_id") @db.Uuid |
| mode | mode | AgentMarkdownSyncMode | no | no | - | - | - | - |
| status | status | AgentMarkdownSyncStatus | no | no | @default(running) | - | - | @default(running) |
| summaryJson | summary_json | Json | no | no | @default("{}") @map("summary_json") | - | - | @default("{}") @map("summary_json") |
| changedFilesJson | changed_files_json | Json | no | no | @default("[]") @map("changed_files_json") | - | - | @default("[]") @map("changed_files_json") |
| warningsJson | warnings_json | Json | no | no | @default("[]") @map("warnings_json") | - | - | @default("[]") @map("warnings_json") |
| limitationsJson | limitations_json | Json | no | no | @default("[]") @map("limitations_json") | - | - | @default("[]") @map("limitations_json") |
| createdByUserId | created_by_user_id | String | no | no | - | @db.Uuid | - | @map("created_by_user_id") @db.Uuid |
| startedAt | started_at | DateTime | no | no | - | @db.Timestamptz(6) | - | @map("started_at") @db.Timestamptz(6) |
| finishedAt | finished_at | DateTime? | yes | no | - | @db.Timestamptz(6) | - | @map("finished_at") @db.Timestamptz(6) |
| createdAt | created_at | DateTime | no | no | @default(now()) | @db.Timestamptz(6) | - | @default(now()) @map("created_at") @db.Timestamptz(6) |
| fileSet | fileSet | AgentMarkdownFileSet | no | no | - | - | @relation(fields: [fileSetId], references: [id], onDelete: Cascade) | @relation(fields: [fileSetId], references: [id], onDelete: Cascade) |

Constraints and mappings:

- `@@index([orgId, projectId, status, createdAt], map: "amsr_org_project_status_created_idx")`
- `@@index([projectId, fileSetId, createdAt], map: "amsr_project_set_created_idx")`
- `@@map("agent_markdown_sync_runs")`


### AgentMarkdownFileQualityReport

DB table: `agent_markdown_file_quality_reports`

Primary key: `id`

```prisma
model AgentMarkdownFileQualityReport {
  id                       String                     @id @default(uuid()) @db.Uuid
  orgId                    String                     @map("org_id") @db.Uuid
  projectId                String                     @map("project_id") @db.Uuid
  fileSetId                String                     @map("file_set_id") @db.Uuid
  overallScore             Int                        @map("overall_score")
  scoreLabel               AgentMarkdownQualityLabel  @map("score_label")
  criticalIssueCount       Int                        @default(0) @map("critical_issue_count")
  warningCount             Int                        @default(0) @map("warning_count")
  perFileScoresJson        Json                       @default("[]") @map("per_file_scores_json")
  findingsJson             Json                       @default("[]") @map("findings_json")
  invalidOpenTargetsJson   Json                       @default("[]") @map("invalid_open_targets_json")
  staleFilesJson           Json                       @default("[]") @map("stale_files_json")
  missingFilesJson         Json                       @default("[]") @map("missing_files_json")
  readinessJson            Json                       @default("{}") @map("readiness_json")
  limitationsJson          Json                       @default("[]") @map("limitations_json")
  warningsJson             Json                       @default("[]") @map("warnings_json")
  createdByUserId          String                     @map("created_by_user_id") @db.Uuid
  createdAt                DateTime                   @default(now()) @map("created_at") @db.Timestamptz(6)
  fileSet                  AgentMarkdownFileSet       @relation(fields: [fileSetId], references: [id], onDelete: Cascade)

  @@index([orgId, projectId, scoreLabel, createdAt], map: "amfqr_org_project_label_created_idx")
  @@index([projectId, fileSetId, createdAt], map: "amfqr_project_set_created_idx")
  @@map("agent_markdown_file_quality_reports")
}
```

| Prisma field | DB column | Type | Optional | List | Default | DB type | Relation | Attributes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| id | id | String | no | no | @default(uuid()) | @db.Uuid | - | @id @default(uuid()) @db.Uuid |
| orgId | org_id | String | no | no | - | @db.Uuid | - | @map("org_id") @db.Uuid |
| projectId | project_id | String | no | no | - | @db.Uuid | - | @map("project_id") @db.Uuid |
| fileSetId | file_set_id | String | no | no | - | @db.Uuid | - | @map("file_set_id") @db.Uuid |
| overallScore | overall_score | Int | no | no | - | - | - | @map("overall_score") |
| scoreLabel | score_label | AgentMarkdownQualityLabel | no | no | - | - | - | @map("score_label") |
| criticalIssueCount | critical_issue_count | Int | no | no | @default(0) @map("critical_issue_count") | - | - | @default(0) @map("critical_issue_count") |
| warningCount | warning_count | Int | no | no | @default(0) @map("warning_count") | - | - | @default(0) @map("warning_count") |
| perFileScoresJson | per_file_scores_json | Json | no | no | @default("[]") @map("per_file_scores_json") | - | - | @default("[]") @map("per_file_scores_json") |
| findingsJson | findings_json | Json | no | no | @default("[]") @map("findings_json") | - | - | @default("[]") @map("findings_json") |
| invalidOpenTargetsJson | invalid_open_targets_json | Json | no | no | @default("[]") @map("invalid_open_targets_json") | - | - | @default("[]") @map("invalid_open_targets_json") |
| staleFilesJson | stale_files_json | Json | no | no | @default("[]") @map("stale_files_json") | - | - | @default("[]") @map("stale_files_json") |
| missingFilesJson | missing_files_json | Json | no | no | @default("[]") @map("missing_files_json") | - | - | @default("[]") @map("missing_files_json") |
| readinessJson | readiness_json | Json | no | no | @default("{}") @map("readiness_json") | - | - | @default("{}") @map("readiness_json") |
| limitationsJson | limitations_json | Json | no | no | @default("[]") @map("limitations_json") | - | - | @default("[]") @map("limitations_json") |
| warningsJson | warnings_json | Json | no | no | @default("[]") @map("warnings_json") | - | - | @default("[]") @map("warnings_json") |
| createdByUserId | created_by_user_id | String | no | no | - | @db.Uuid | - | @map("created_by_user_id") @db.Uuid |
| createdAt | created_at | DateTime | no | no | @default(now()) | @db.Timestamptz(6) | - | @default(now()) @map("created_at") @db.Timestamptz(6) |
| fileSet | fileSet | AgentMarkdownFileSet | no | no | - | - | @relation(fields: [fileSetId], references: [id], onDelete: Cascade) | @relation(fields: [fileSetId], references: [id], onDelete: Cascade) |

Constraints and mappings:

- `@@index([orgId, projectId, scoreLabel, createdAt], map: "amfqr_org_project_label_created_idx")`
- `@@index([projectId, fileSetId, createdAt], map: "amfqr_project_set_created_idx")`
- `@@map("agent_markdown_file_quality_reports")`


### AgentMarkdownFileDriftReport

DB table: `agent_markdown_file_drift_reports`

Primary key: `id`

```prisma
model AgentMarkdownFileDriftReport {
  id                       String                       @id @default(uuid()) @db.Uuid
  orgId                    String                       @map("org_id") @db.Uuid
  projectId                String                       @map("project_id") @db.Uuid
  fileSetId                String                       @map("file_set_id") @db.Uuid
  status                   String                       @default("completed")
  highestSeverity          AgentMarkdownDriftSeverity   @default(info) @map("highest_severity")
  criticalFindingCount     Int                          @default(0) @map("critical_finding_count")
  highFindingCount         Int                          @default(0) @map("high_finding_count")
  findingsJson             Json                         @default("[]") @map("findings_json")
  recommendationsJson      Json                         @default("[]") @map("recommendations_json")
  citationsJson            Json                         @default("[]") @map("citations_json")
  openTargetsJson          Json                         @default("[]") @map("open_targets_json")
  limitationsJson          Json                         @default("[]") @map("limitations_json")
  warningsJson             Json                         @default("[]") @map("warnings_json")
  createdByUserId          String                       @map("created_by_user_id") @db.Uuid
  createdAt                DateTime                     @default(now()) @map("created_at") @db.Timestamptz(6)
  fileSet                  AgentMarkdownFileSet         @relation(fields: [fileSetId], references: [id], onDelete: Cascade)

  @@index([orgId, projectId, highestSeverity, createdAt], map: "amfdr_org_project_severity_created_idx")
  @@index([projectId, fileSetId, createdAt], map: "amfdr_project_set_created_idx")
  @@map("agent_markdown_file_drift_reports")
}
```

| Prisma field | DB column | Type | Optional | List | Default | DB type | Relation | Attributes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| id | id | String | no | no | @default(uuid()) | @db.Uuid | - | @id @default(uuid()) @db.Uuid |
| orgId | org_id | String | no | no | - | @db.Uuid | - | @map("org_id") @db.Uuid |
| projectId | project_id | String | no | no | - | @db.Uuid | - | @map("project_id") @db.Uuid |
| fileSetId | file_set_id | String | no | no | - | @db.Uuid | - | @map("file_set_id") @db.Uuid |
| status | status | String | no | no | @default("completed") | - | - | @default("completed") |
| highestSeverity | highest_severity | AgentMarkdownDriftSeverity | no | no | @default(info) @map("highest_severity") | - | - | @default(info) @map("highest_severity") |
| criticalFindingCount | critical_finding_count | Int | no | no | @default(0) @map("critical_finding_count") | - | - | @default(0) @map("critical_finding_count") |
| highFindingCount | high_finding_count | Int | no | no | @default(0) @map("high_finding_count") | - | - | @default(0) @map("high_finding_count") |
| findingsJson | findings_json | Json | no | no | @default("[]") @map("findings_json") | - | - | @default("[]") @map("findings_json") |
| recommendationsJson | recommendations_json | Json | no | no | @default("[]") @map("recommendations_json") | - | - | @default("[]") @map("recommendations_json") |
| citationsJson | citations_json | Json | no | no | @default("[]") @map("citations_json") | - | - | @default("[]") @map("citations_json") |
| openTargetsJson | open_targets_json | Json | no | no | @default("[]") @map("open_targets_json") | - | - | @default("[]") @map("open_targets_json") |
| limitationsJson | limitations_json | Json | no | no | @default("[]") @map("limitations_json") | - | - | @default("[]") @map("limitations_json") |
| warningsJson | warnings_json | Json | no | no | @default("[]") @map("warnings_json") | - | - | @default("[]") @map("warnings_json") |
| createdByUserId | created_by_user_id | String | no | no | - | @db.Uuid | - | @map("created_by_user_id") @db.Uuid |
| createdAt | created_at | DateTime | no | no | @default(now()) | @db.Timestamptz(6) | - | @default(now()) @map("created_at") @db.Timestamptz(6) |
| fileSet | fileSet | AgentMarkdownFileSet | no | no | - | - | @relation(fields: [fileSetId], references: [id], onDelete: Cascade) | @relation(fields: [fileSetId], references: [id], onDelete: Cascade) |

Constraints and mappings:

- `@@index([orgId, projectId, highestSeverity, createdAt], map: "amfdr_org_project_severity_created_idx")`
- `@@index([projectId, fileSetId, createdAt], map: "amfdr_project_set_created_idx")`
- `@@map("agent_markdown_file_drift_reports")`


### GitHubInstallation

DB table: `github_installations`

Primary key: `id`

```prisma
model GitHubInstallation {
  id                    String                  @id @default(uuid()) @db.Uuid
  orgId                 String                  @map("org_id") @db.Uuid
  githubInstallationId  String                  @map("github_installation_id")
  githubAccountId       String?                 @map("github_account_id")
  githubAccountLogin    String?                 @map("github_account_login")
  githubAccountType     String?                 @map("github_account_type")
  repositorySelection   String?                 @map("repository_selection")
  permissionsJson       Json                    @default("{}") @map("permissions_json")
  eventsJson            Json                    @default("[]") @map("events_json")
  status                GitHubIntegrationStatus @default(pending)
  installedAt           DateTime?               @map("installed_at") @db.Timestamptz(6)
  suspendedAt           DateTime?               @map("suspended_at") @db.Timestamptz(6)
  archivedAt            DateTime?               @map("archived_at") @db.Timestamptz(6)
  createdAt             DateTime                @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt             DateTime                @updatedAt @map("updated_at") @db.Timestamptz(6)
  organization          Organization            @relation(fields: [orgId], references: [id])
  repositories          GitHubRepository[]
  repositoryLinks       GitHubRepositoryProjectLink[]
  webhookEvents         GitHubWebhookEvent[]
  syncRuns              GitHubSyncRun[]
  evidenceItems         GitHubEngineeringEvidence[]

  @@unique([orgId, githubInstallationId], map: "github_installations_org_installation_key")
  @@index([orgId, status, updatedAt], map: "github_installations_org_status_updated_idx")
  @@map("github_installations")
}
```

| Prisma field | DB column | Type | Optional | List | Default | DB type | Relation | Attributes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| id | id | String | no | no | @default(uuid()) | @db.Uuid | - | @id @default(uuid()) @db.Uuid |
| orgId | org_id | String | no | no | - | @db.Uuid | - | @map("org_id") @db.Uuid |
| githubInstallationId | github_installation_id | String | no | no | - | - | - | @map("github_installation_id") |
| githubAccountId | github_account_id | String? | yes | no | - | - | - | @map("github_account_id") |
| githubAccountLogin | github_account_login | String? | yes | no | - | - | - | @map("github_account_login") |
| githubAccountType | github_account_type | String? | yes | no | - | - | - | @map("github_account_type") |
| repositorySelection | repository_selection | String? | yes | no | - | - | - | @map("repository_selection") |
| permissionsJson | permissions_json | Json | no | no | @default("{}") @map("permissions_json") | - | - | @default("{}") @map("permissions_json") |
| eventsJson | events_json | Json | no | no | @default("[]") @map("events_json") | - | - | @default("[]") @map("events_json") |
| status | status | GitHubIntegrationStatus | no | no | @default(pending) | - | - | @default(pending) |
| installedAt | installed_at | DateTime? | yes | no | - | @db.Timestamptz(6) | - | @map("installed_at") @db.Timestamptz(6) |
| suspendedAt | suspended_at | DateTime? | yes | no | - | @db.Timestamptz(6) | - | @map("suspended_at") @db.Timestamptz(6) |
| archivedAt | archived_at | DateTime? | yes | no | - | @db.Timestamptz(6) | - | @map("archived_at") @db.Timestamptz(6) |
| createdAt | created_at | DateTime | no | no | @default(now()) | @db.Timestamptz(6) | - | @default(now()) @map("created_at") @db.Timestamptz(6) |
| updatedAt | updated_at | DateTime | no | no | - | @db.Timestamptz(6) | - | @updatedAt @map("updated_at") @db.Timestamptz(6) |
| organization | organization | Organization | no | no | - | - | @relation(fields: [orgId], references: [id]) | @relation(fields: [orgId], references: [id]) |
| repositories | repositories | GitHubRepository[] | no | yes | - | - | GitHubRepository | - |
| repositoryLinks | repositoryLinks | GitHubRepositoryProjectLink[] | no | yes | - | - | GitHubRepositoryProjectLink | - |
| webhookEvents | webhookEvents | GitHubWebhookEvent[] | no | yes | - | - | GitHubWebhookEvent | - |
| syncRuns | syncRuns | GitHubSyncRun[] | no | yes | - | - | GitHubSyncRun | - |
| evidenceItems | evidenceItems | GitHubEngineeringEvidence[] | no | yes | - | - | GitHubEngineeringEvidence | - |

Constraints and mappings:

- `@@unique([orgId, githubInstallationId], map: "github_installations_org_installation_key")`
- `@@index([orgId, status, updatedAt], map: "github_installations_org_status_updated_idx")`
- `@@map("github_installations")`


### GitHubRepository

DB table: `github_repositories`

Primary key: `id`

```prisma
model GitHubRepository {
  id                   String                  @id @default(uuid()) @db.Uuid
  orgId                String                  @map("org_id") @db.Uuid
  installationId       String                  @map("installation_id") @db.Uuid
  githubRepositoryId   String                  @map("github_repository_id")
  owner                String
  name                 String
  fullName             String                  @map("full_name")
  defaultBranch        String?                 @map("default_branch")
  private              Boolean                 @default(false)
  fork                 Boolean                 @default(false)
  htmlUrl              String?                 @map("html_url")
  status               GitHubIntegrationStatus @default(active)
  lastSyncedAt         DateTime?               @map("last_synced_at") @db.Timestamptz(6)
  archivedAt           DateTime?               @map("archived_at") @db.Timestamptz(6)
  createdAt            DateTime                @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt            DateTime                @updatedAt @map("updated_at") @db.Timestamptz(6)
  organization         Organization            @relation(fields: [orgId], references: [id])
  installation         GitHubInstallation      @relation(fields: [installationId], references: [id], onDelete: Cascade)
  projectLinks         GitHubRepositoryProjectLink[]
  webhookEvents        GitHubWebhookEvent[]
  evidenceItems        GitHubEngineeringEvidence[]

  @@unique([installationId, githubRepositoryId], map: "github_repositories_installation_repo_key")
  @@index([orgId, owner, name], map: "github_repositories_org_owner_name_idx")
  @@index([orgId, status, updatedAt], map: "github_repositories_org_status_updated_idx")
  @@map("github_repositories")
}
```

| Prisma field | DB column | Type | Optional | List | Default | DB type | Relation | Attributes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| id | id | String | no | no | @default(uuid()) | @db.Uuid | - | @id @default(uuid()) @db.Uuid |
| orgId | org_id | String | no | no | - | @db.Uuid | - | @map("org_id") @db.Uuid |
| installationId | installation_id | String | no | no | - | @db.Uuid | - | @map("installation_id") @db.Uuid |
| githubRepositoryId | github_repository_id | String | no | no | - | - | - | @map("github_repository_id") |
| owner | owner | String | no | no | - | - | - | - |
| name | name | String | no | no | - | - | - | - |
| fullName | full_name | String | no | no | - | - | - | @map("full_name") |
| defaultBranch | default_branch | String? | yes | no | - | - | - | @map("default_branch") |
| private | private | Boolean | no | no | @default(false) | - | - | @default(false) |
| fork | fork | Boolean | no | no | @default(false) | - | - | @default(false) |
| htmlUrl | html_url | String? | yes | no | - | - | - | @map("html_url") |
| status | status | GitHubIntegrationStatus | no | no | @default(active) | - | - | @default(active) |
| lastSyncedAt | last_synced_at | DateTime? | yes | no | - | @db.Timestamptz(6) | - | @map("last_synced_at") @db.Timestamptz(6) |
| archivedAt | archived_at | DateTime? | yes | no | - | @db.Timestamptz(6) | - | @map("archived_at") @db.Timestamptz(6) |
| createdAt | created_at | DateTime | no | no | @default(now()) | @db.Timestamptz(6) | - | @default(now()) @map("created_at") @db.Timestamptz(6) |
| updatedAt | updated_at | DateTime | no | no | - | @db.Timestamptz(6) | - | @updatedAt @map("updated_at") @db.Timestamptz(6) |
| organization | organization | Organization | no | no | - | - | @relation(fields: [orgId], references: [id]) | @relation(fields: [orgId], references: [id]) |
| installation | installation | GitHubInstallation | no | no | - | - | @relation(fields: [installationId], references: [id], onDelete: Cascade) | @relation(fields: [installationId], references: [id], onDelete: Cascade) |
| projectLinks | projectLinks | GitHubRepositoryProjectLink[] | no | yes | - | - | GitHubRepositoryProjectLink | - |
| webhookEvents | webhookEvents | GitHubWebhookEvent[] | no | yes | - | - | GitHubWebhookEvent | - |
| evidenceItems | evidenceItems | GitHubEngineeringEvidence[] | no | yes | - | - | GitHubEngineeringEvidence | - |

Constraints and mappings:

- `@@unique([installationId, githubRepositoryId], map: "github_repositories_installation_repo_key")`
- `@@index([orgId, owner, name], map: "github_repositories_org_owner_name_idx")`
- `@@index([orgId, status, updatedAt], map: "github_repositories_org_status_updated_idx")`
- `@@map("github_repositories")`


### GitHubRepositoryProjectLink

DB table: `github_repository_project_links`

Primary key: `id`

```prisma
model GitHubRepositoryProjectLink {
  id                  String                  @id @default(uuid()) @db.Uuid
  orgId               String                  @map("org_id") @db.Uuid
  projectId           String                  @map("project_id") @db.Uuid
  installationId      String                  @map("installation_id") @db.Uuid
  repositoryId        String                  @map("repository_id") @db.Uuid
  linkedByUserId      String?                 @map("linked_by_user_id") @db.Uuid
  status              GitHubIntegrationStatus @default(active)
  syncCursorJson      Json                    @default("{}") @map("sync_cursor_json")
  lastSyncedAt        DateTime?               @map("last_synced_at") @db.Timestamptz(6)
  archivedAt          DateTime?               @map("archived_at") @db.Timestamptz(6)
  createdAt           DateTime                @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt           DateTime                @updatedAt @map("updated_at") @db.Timestamptz(6)
  organization        Organization            @relation(fields: [orgId], references: [id])
  project             Project                 @relation(fields: [projectId], references: [id], onDelete: Cascade)
  installation        GitHubInstallation      @relation(fields: [installationId], references: [id], onDelete: Cascade)
  repository          GitHubRepository        @relation(fields: [repositoryId], references: [id], onDelete: Cascade)
  linkedByUser        User?                   @relation("github_repository_linker", fields: [linkedByUserId], references: [id])
  webhookEvents       GitHubWebhookEvent[]
  syncRuns            GitHubSyncRun[]
  evidenceItems       GitHubEngineeringEvidence[]
  engineeringEvidenceItems EngineeringEvidenceItem[]

  @@unique([projectId, repositoryId], map: "github_repository_project_links_project_repo_key")
  @@index([orgId, projectId, status], map: "github_repository_project_links_org_project_status_idx")
  @@index([installationId, repositoryId, status], map: "github_repository_project_links_install_repo_status_idx")
  @@map("github_repository_project_links")
}
```

| Prisma field | DB column | Type | Optional | List | Default | DB type | Relation | Attributes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| id | id | String | no | no | @default(uuid()) | @db.Uuid | - | @id @default(uuid()) @db.Uuid |
| orgId | org_id | String | no | no | - | @db.Uuid | - | @map("org_id") @db.Uuid |
| projectId | project_id | String | no | no | - | @db.Uuid | - | @map("project_id") @db.Uuid |
| installationId | installation_id | String | no | no | - | @db.Uuid | - | @map("installation_id") @db.Uuid |
| repositoryId | repository_id | String | no | no | - | @db.Uuid | - | @map("repository_id") @db.Uuid |
| linkedByUserId | linked_by_user_id | String? | yes | no | - | @db.Uuid | - | @map("linked_by_user_id") @db.Uuid |
| status | status | GitHubIntegrationStatus | no | no | @default(active) | - | - | @default(active) |
| syncCursorJson | sync_cursor_json | Json | no | no | @default("{}") @map("sync_cursor_json") | - | - | @default("{}") @map("sync_cursor_json") |
| lastSyncedAt | last_synced_at | DateTime? | yes | no | - | @db.Timestamptz(6) | - | @map("last_synced_at") @db.Timestamptz(6) |
| archivedAt | archived_at | DateTime? | yes | no | - | @db.Timestamptz(6) | - | @map("archived_at") @db.Timestamptz(6) |
| createdAt | created_at | DateTime | no | no | @default(now()) | @db.Timestamptz(6) | - | @default(now()) @map("created_at") @db.Timestamptz(6) |
| updatedAt | updated_at | DateTime | no | no | - | @db.Timestamptz(6) | - | @updatedAt @map("updated_at") @db.Timestamptz(6) |
| organization | organization | Organization | no | no | - | - | @relation(fields: [orgId], references: [id]) | @relation(fields: [orgId], references: [id]) |
| project | project | Project | no | no | - | - | @relation(fields: [projectId], references: [id], onDelete: Cascade) | @relation(fields: [projectId], references: [id], onDelete: Cascade) |
| installation | installation | GitHubInstallation | no | no | - | - | @relation(fields: [installationId], references: [id], onDelete: Cascade) | @relation(fields: [installationId], references: [id], onDelete: Cascade) |
| repository | repository | GitHubRepository | no | no | - | - | @relation(fields: [repositoryId], references: [id], onDelete: Cascade) | @relation(fields: [repositoryId], references: [id], onDelete: Cascade) |
| linkedByUser | linkedByUser | User? | yes | no | - | - | @relation("github_repository_linker", fields: [linkedByUserId], references: [id]) | @relation("github_repository_linker", fields: [linkedByUserId], references: [id]) |
| webhookEvents | webhookEvents | GitHubWebhookEvent[] | no | yes | - | - | GitHubWebhookEvent | - |
| syncRuns | syncRuns | GitHubSyncRun[] | no | yes | - | - | GitHubSyncRun | - |
| evidenceItems | evidenceItems | GitHubEngineeringEvidence[] | no | yes | - | - | GitHubEngineeringEvidence | - |
| engineeringEvidenceItems | engineeringEvidenceItems | EngineeringEvidenceItem[] | no | yes | - | - | EngineeringEvidenceItem | - |

Constraints and mappings:

- `@@unique([projectId, repositoryId], map: "github_repository_project_links_project_repo_key")`
- `@@index([orgId, projectId, status], map: "github_repository_project_links_org_project_status_idx")`
- `@@index([installationId, repositoryId, status], map: "github_repository_project_links_install_repo_status_idx")`
- `@@map("github_repository_project_links")`


### GitHubUserLink

DB table: `github_user_links`

Primary key: `id`

```prisma
model GitHubUserLink {
  id              String               @id @default(uuid()) @db.Uuid
  orgId           String               @map("org_id") @db.Uuid
  userId          String               @map("user_id") @db.Uuid
  githubUserId    String               @map("github_user_id")
  githubLogin     String               @map("github_login")
  githubAvatarUrl String?              @map("github_avatar_url")
  githubEmailHash String?              @map("github_email_hash")
  status          GitHubUserLinkStatus @default(active)
  linkedAt        DateTime             @default(now()) @map("linked_at") @db.Timestamptz(6)
  revokedAt       DateTime?            @map("revoked_at") @db.Timestamptz(6)
  lastSeenAt      DateTime?            @map("last_seen_at") @db.Timestamptz(6)
  createdAt       DateTime             @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt       DateTime             @updatedAt @map("updated_at") @db.Timestamptz(6)
  organization    Organization         @relation(fields: [orgId], references: [id])
  user            User                 @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@unique([orgId, userId, githubUserId], map: "github_user_links_org_user_github_key")
  @@index([orgId, githubLogin, status], map: "github_user_links_org_login_status_idx")
  @@map("github_user_links")
}
```

| Prisma field | DB column | Type | Optional | List | Default | DB type | Relation | Attributes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| id | id | String | no | no | @default(uuid()) | @db.Uuid | - | @id @default(uuid()) @db.Uuid |
| orgId | org_id | String | no | no | - | @db.Uuid | - | @map("org_id") @db.Uuid |
| userId | user_id | String | no | no | - | @db.Uuid | - | @map("user_id") @db.Uuid |
| githubUserId | github_user_id | String | no | no | - | - | - | @map("github_user_id") |
| githubLogin | github_login | String | no | no | - | - | - | @map("github_login") |
| githubAvatarUrl | github_avatar_url | String? | yes | no | - | - | - | @map("github_avatar_url") |
| githubEmailHash | github_email_hash | String? | yes | no | - | - | - | @map("github_email_hash") |
| status | status | GitHubUserLinkStatus | no | no | @default(active) | - | - | @default(active) |
| linkedAt | linked_at | DateTime | no | no | @default(now()) | @db.Timestamptz(6) | - | @default(now()) @map("linked_at") @db.Timestamptz(6) |
| revokedAt | revoked_at | DateTime? | yes | no | - | @db.Timestamptz(6) | - | @map("revoked_at") @db.Timestamptz(6) |
| lastSeenAt | last_seen_at | DateTime? | yes | no | - | @db.Timestamptz(6) | - | @map("last_seen_at") @db.Timestamptz(6) |
| createdAt | created_at | DateTime | no | no | @default(now()) | @db.Timestamptz(6) | - | @default(now()) @map("created_at") @db.Timestamptz(6) |
| updatedAt | updated_at | DateTime | no | no | - | @db.Timestamptz(6) | - | @updatedAt @map("updated_at") @db.Timestamptz(6) |
| organization | organization | Organization | no | no | - | - | @relation(fields: [orgId], references: [id]) | @relation(fields: [orgId], references: [id]) |
| user | user | User | no | no | - | - | @relation(fields: [userId], references: [id], onDelete: Cascade) | @relation(fields: [userId], references: [id], onDelete: Cascade) |

Constraints and mappings:

- `@@unique([orgId, userId, githubUserId], map: "github_user_links_org_user_github_key")`
- `@@index([orgId, githubLogin, status], map: "github_user_links_org_login_status_idx")`
- `@@map("github_user_links")`


### GitHubWebhookEvent

DB table: `github_webhook_events`

Primary key: `id`

```prisma
model GitHubWebhookEvent {
  id                String                   @id @default(uuid()) @db.Uuid
  orgId             String?                  @map("org_id") @db.Uuid
  installationId    String?                  @map("installation_id") @db.Uuid
  repositoryId      String?                  @map("repository_id") @db.Uuid
  repositoryLinkId  String?                  @map("repository_link_id") @db.Uuid
  githubDeliveryId  String                   @map("github_delivery_id")
  eventType         String                   @map("event_type")
  action            String?
  status            GitHubWebhookEventStatus @default(received)
  payloadJson       Json                     @default("{}") @map("payload_json")
  errorMessage      String?                  @map("error_message")
  receivedAt        DateTime                 @default(now()) @map("received_at") @db.Timestamptz(6)
  processedAt       DateTime?                @map("processed_at") @db.Timestamptz(6)
  createdAt         DateTime                 @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt         DateTime                 @updatedAt @map("updated_at") @db.Timestamptz(6)
  organization      Organization?            @relation(fields: [orgId], references: [id])
  installation      GitHubInstallation?      @relation(fields: [installationId], references: [id], onDelete: SetNull)
  repository        GitHubRepository?        @relation(fields: [repositoryId], references: [id], onDelete: SetNull)
  repositoryLink    GitHubRepositoryProjectLink? @relation(fields: [repositoryLinkId], references: [id], onDelete: SetNull)

  @@unique([githubDeliveryId, eventType, installationId], map: "github_webhook_events_delivery_event_install_key")
  @@index([orgId, status, receivedAt], map: "github_webhook_events_org_status_received_idx")
  @@index([repositoryLinkId, eventType, receivedAt], map: "github_webhook_events_link_event_received_idx")
  @@map("github_webhook_events")
}
```

| Prisma field | DB column | Type | Optional | List | Default | DB type | Relation | Attributes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| id | id | String | no | no | @default(uuid()) | @db.Uuid | - | @id @default(uuid()) @db.Uuid |
| orgId | org_id | String? | yes | no | - | @db.Uuid | - | @map("org_id") @db.Uuid |
| installationId | installation_id | String? | yes | no | - | @db.Uuid | - | @map("installation_id") @db.Uuid |
| repositoryId | repository_id | String? | yes | no | - | @db.Uuid | - | @map("repository_id") @db.Uuid |
| repositoryLinkId | repository_link_id | String? | yes | no | - | @db.Uuid | - | @map("repository_link_id") @db.Uuid |
| githubDeliveryId | github_delivery_id | String | no | no | - | - | - | @map("github_delivery_id") |
| eventType | event_type | String | no | no | - | - | - | @map("event_type") |
| action | action | String? | yes | no | - | - | - | - |
| status | status | GitHubWebhookEventStatus | no | no | @default(received) | - | - | @default(received) |
| payloadJson | payload_json | Json | no | no | @default("{}") @map("payload_json") | - | - | @default("{}") @map("payload_json") |
| errorMessage | error_message | String? | yes | no | - | - | - | @map("error_message") |
| receivedAt | received_at | DateTime | no | no | @default(now()) | @db.Timestamptz(6) | - | @default(now()) @map("received_at") @db.Timestamptz(6) |
| processedAt | processed_at | DateTime? | yes | no | - | @db.Timestamptz(6) | - | @map("processed_at") @db.Timestamptz(6) |
| createdAt | created_at | DateTime | no | no | @default(now()) | @db.Timestamptz(6) | - | @default(now()) @map("created_at") @db.Timestamptz(6) |
| updatedAt | updated_at | DateTime | no | no | - | @db.Timestamptz(6) | - | @updatedAt @map("updated_at") @db.Timestamptz(6) |
| organization | organization | Organization? | yes | no | - | - | @relation(fields: [orgId], references: [id]) | @relation(fields: [orgId], references: [id]) |
| installation | installation | GitHubInstallation? | yes | no | - | - | @relation(fields: [installationId], references: [id], onDelete: SetNull) | @relation(fields: [installationId], references: [id], onDelete: SetNull) |
| repository | repository | GitHubRepository? | yes | no | - | - | @relation(fields: [repositoryId], references: [id], onDelete: SetNull) | @relation(fields: [repositoryId], references: [id], onDelete: SetNull) |
| repositoryLink | repositoryLink | GitHubRepositoryProjectLink? | yes | no | - | - | @relation(fields: [repositoryLinkId], references: [id], onDelete: SetNull) | @relation(fields: [repositoryLinkId], references: [id], onDelete: SetNull) |

Constraints and mappings:

- `@@unique([githubDeliveryId, eventType, installationId], map: "github_webhook_events_delivery_event_install_key")`
- `@@index([orgId, status, receivedAt], map: "github_webhook_events_org_status_received_idx")`
- `@@index([repositoryLinkId, eventType, receivedAt], map: "github_webhook_events_link_event_received_idx")`
- `@@map("github_webhook_events")`


### GitHubSyncRun

DB table: `github_sync_runs`

Primary key: `id`

```prisma
model GitHubSyncRun {
  id                String                  @id @default(uuid()) @db.Uuid
  orgId             String                  @map("org_id") @db.Uuid
  projectId         String?                 @map("project_id") @db.Uuid
  installationId    String?                 @map("installation_id") @db.Uuid
  repositoryLinkId  String?                 @map("repository_link_id") @db.Uuid
  mode              String                  @default("backfill")
  status            GitHubSyncRunStatus     @default(queued)
  startedByUserId   String?                 @map("started_by_user_id") @db.Uuid
  startedAt         DateTime                @default(now()) @map("started_at") @db.Timestamptz(6)
  finishedAt        DateTime?               @map("finished_at") @db.Timestamptz(6)
  cursorJson        Json                    @default("{}") @map("cursor_json")
  countsJson        Json                    @default("{}") @map("counts_json")
  warningsJson      Json                    @default("[]") @map("warnings_json")
  errorsJson        Json                    @default("[]") @map("errors_json")
  createdAt         DateTime                @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt         DateTime                @updatedAt @map("updated_at") @db.Timestamptz(6)
  organization      Organization            @relation(fields: [orgId], references: [id])
  project           Project?                @relation(fields: [projectId], references: [id], onDelete: Cascade)
  installation      GitHubInstallation?     @relation(fields: [installationId], references: [id], onDelete: SetNull)
  repositoryLink    GitHubRepositoryProjectLink? @relation(fields: [repositoryLinkId], references: [id], onDelete: SetNull)
  startedByUser     User?                   @relation("github_sync_starter", fields: [startedByUserId], references: [id])

  @@index([orgId, projectId, status, createdAt], map: "github_sync_runs_org_project_status_created_idx")
  @@index([repositoryLinkId, status, createdAt], map: "github_sync_runs_link_status_created_idx")
  @@map("github_sync_runs")
}
```

| Prisma field | DB column | Type | Optional | List | Default | DB type | Relation | Attributes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| id | id | String | no | no | @default(uuid()) | @db.Uuid | - | @id @default(uuid()) @db.Uuid |
| orgId | org_id | String | no | no | - | @db.Uuid | - | @map("org_id") @db.Uuid |
| projectId | project_id | String? | yes | no | - | @db.Uuid | - | @map("project_id") @db.Uuid |
| installationId | installation_id | String? | yes | no | - | @db.Uuid | - | @map("installation_id") @db.Uuid |
| repositoryLinkId | repository_link_id | String? | yes | no | - | @db.Uuid | - | @map("repository_link_id") @db.Uuid |
| mode | mode | String | no | no | @default("backfill") | - | - | @default("backfill") |
| status | status | GitHubSyncRunStatus | no | no | @default(queued) | - | - | @default(queued) |
| startedByUserId | started_by_user_id | String? | yes | no | - | @db.Uuid | - | @map("started_by_user_id") @db.Uuid |
| startedAt | started_at | DateTime | no | no | @default(now()) | @db.Timestamptz(6) | - | @default(now()) @map("started_at") @db.Timestamptz(6) |
| finishedAt | finished_at | DateTime? | yes | no | - | @db.Timestamptz(6) | - | @map("finished_at") @db.Timestamptz(6) |
| cursorJson | cursor_json | Json | no | no | @default("{}") @map("cursor_json") | - | - | @default("{}") @map("cursor_json") |
| countsJson | counts_json | Json | no | no | @default("{}") @map("counts_json") | - | - | @default("{}") @map("counts_json") |
| warningsJson | warnings_json | Json | no | no | @default("[]") @map("warnings_json") | - | - | @default("[]") @map("warnings_json") |
| errorsJson | errors_json | Json | no | no | @default("[]") @map("errors_json") | - | - | @default("[]") @map("errors_json") |
| createdAt | created_at | DateTime | no | no | @default(now()) | @db.Timestamptz(6) | - | @default(now()) @map("created_at") @db.Timestamptz(6) |
| updatedAt | updated_at | DateTime | no | no | - | @db.Timestamptz(6) | - | @updatedAt @map("updated_at") @db.Timestamptz(6) |
| organization | organization | Organization | no | no | - | - | @relation(fields: [orgId], references: [id]) | @relation(fields: [orgId], references: [id]) |
| project | project | Project? | yes | no | - | - | @relation(fields: [projectId], references: [id], onDelete: Cascade) | @relation(fields: [projectId], references: [id], onDelete: Cascade) |
| installation | installation | GitHubInstallation? | yes | no | - | - | @relation(fields: [installationId], references: [id], onDelete: SetNull) | @relation(fields: [installationId], references: [id], onDelete: SetNull) |
| repositoryLink | repositoryLink | GitHubRepositoryProjectLink? | yes | no | - | - | @relation(fields: [repositoryLinkId], references: [id], onDelete: SetNull) | @relation(fields: [repositoryLinkId], references: [id], onDelete: SetNull) |
| startedByUser | startedByUser | User? | yes | no | - | - | @relation("github_sync_starter", fields: [startedByUserId], references: [id]) | @relation("github_sync_starter", fields: [startedByUserId], references: [id]) |

Constraints and mappings:

- `@@index([orgId, projectId, status, createdAt], map: "github_sync_runs_org_project_status_created_idx")`
- `@@index([repositoryLinkId, status, createdAt], map: "github_sync_runs_link_status_created_idx")`
- `@@map("github_sync_runs")`


### GitHubEngineeringEvidence

DB table: `github_engineering_evidence`

Primary key: `id`

```prisma
model GitHubEngineeringEvidence {
  id                  String               @id @default(uuid()) @db.Uuid
  orgId               String               @map("org_id") @db.Uuid
  projectId           String               @map("project_id") @db.Uuid
  installationId      String               @map("installation_id") @db.Uuid
  repositoryId        String               @map("repository_id") @db.Uuid
  repositoryLinkId    String               @map("repository_link_id") @db.Uuid
  githubRepositoryId  String               @map("github_repository_id")
  repositoryOwner     String               @map("repository_owner")
  repositoryName      String               @map("repository_name")
  evidenceType        GitHubEvidenceType   @map("evidence_type")
  providerId          String               @map("provider_id")
  title               String?
  summary             String?
  branch              String?
  sha                 String?
  pullRequestNumber   Int?                 @map("pull_request_number")
  path                String?
  status              String?
  actorGithubUserId   String?              @map("actor_github_user_id")
  actorGithubLogin    String?              @map("actor_github_login")
  mappedUserId        String?              @map("mapped_user_id") @db.Uuid
  sourceUrl           String?              @map("source_url")
  occurredAt          DateTime?            @map("occurred_at") @db.Timestamptz(6)
  payloadJson         Json                 @default("{}") @map("payload_json")
  citationJson        Json                 @default("{}") @map("citation_json")
  openTargetJson      Json                 @default("{}") @map("open_target_json")
  evidenceStatus      GitHubEvidenceStatus @default(active) @map("evidence_status")
  createdAt           DateTime             @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt           DateTime             @updatedAt @map("updated_at") @db.Timestamptz(6)
  organization        Organization         @relation(fields: [orgId], references: [id])
  project             Project              @relation(fields: [projectId], references: [id], onDelete: Cascade)
  installation        GitHubInstallation   @relation(fields: [installationId], references: [id], onDelete: Cascade)
  repository          GitHubRepository     @relation(fields: [repositoryId], references: [id], onDelete: Cascade)
  repositoryLink      GitHubRepositoryProjectLink @relation(fields: [repositoryLinkId], references: [id], onDelete: Cascade)
  mappedUser          User?                @relation("github_evidence_mapped_user", fields: [mappedUserId], references: [id])

  @@unique([repositoryLinkId, evidenceType, providerId], map: "github_engineering_evidence_link_type_provider_key")
  @@index([orgId, projectId, evidenceType, occurredAt], map: "github_engineering_evidence_org_project_type_time_idx")
  @@index([repositoryLinkId, branch, occurredAt], map: "github_engineering_evidence_link_branch_time_idx")
  @@index([repositoryLinkId, pullRequestNumber, evidenceType], map: "github_engineering_evidence_link_pr_type_idx")
  @@map("github_engineering_evidence")
}
```

| Prisma field | DB column | Type | Optional | List | Default | DB type | Relation | Attributes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| id | id | String | no | no | @default(uuid()) | @db.Uuid | - | @id @default(uuid()) @db.Uuid |
| orgId | org_id | String | no | no | - | @db.Uuid | - | @map("org_id") @db.Uuid |
| projectId | project_id | String | no | no | - | @db.Uuid | - | @map("project_id") @db.Uuid |
| installationId | installation_id | String | no | no | - | @db.Uuid | - | @map("installation_id") @db.Uuid |
| repositoryId | repository_id | String | no | no | - | @db.Uuid | - | @map("repository_id") @db.Uuid |
| repositoryLinkId | repository_link_id | String | no | no | - | @db.Uuid | - | @map("repository_link_id") @db.Uuid |
| githubRepositoryId | github_repository_id | String | no | no | - | - | - | @map("github_repository_id") |
| repositoryOwner | repository_owner | String | no | no | - | - | - | @map("repository_owner") |
| repositoryName | repository_name | String | no | no | - | - | - | @map("repository_name") |
| evidenceType | evidence_type | GitHubEvidenceType | no | no | - | - | - | @map("evidence_type") |
| providerId | provider_id | String | no | no | - | - | - | @map("provider_id") |
| title | title | String? | yes | no | - | - | - | - |
| summary | summary | String? | yes | no | - | - | - | - |
| branch | branch | String? | yes | no | - | - | - | - |
| sha | sha | String? | yes | no | - | - | - | - |
| pullRequestNumber | pull_request_number | Int? | yes | no | - | - | - | @map("pull_request_number") |
| path | path | String? | yes | no | - | - | - | - |
| status | status | String? | yes | no | - | - | - | - |
| actorGithubUserId | actor_github_user_id | String? | yes | no | - | - | - | @map("actor_github_user_id") |
| actorGithubLogin | actor_github_login | String? | yes | no | - | - | - | @map("actor_github_login") |
| mappedUserId | mapped_user_id | String? | yes | no | - | @db.Uuid | - | @map("mapped_user_id") @db.Uuid |
| sourceUrl | source_url | String? | yes | no | - | - | - | @map("source_url") |
| occurredAt | occurred_at | DateTime? | yes | no | - | @db.Timestamptz(6) | - | @map("occurred_at") @db.Timestamptz(6) |
| payloadJson | payload_json | Json | no | no | @default("{}") @map("payload_json") | - | - | @default("{}") @map("payload_json") |
| citationJson | citation_json | Json | no | no | @default("{}") @map("citation_json") | - | - | @default("{}") @map("citation_json") |
| openTargetJson | open_target_json | Json | no | no | @default("{}") @map("open_target_json") | - | - | @default("{}") @map("open_target_json") |
| evidenceStatus | evidence_status | GitHubEvidenceStatus | no | no | @default(active) @map("evidence_status") | - | - | @default(active) @map("evidence_status") |
| createdAt | created_at | DateTime | no | no | @default(now()) | @db.Timestamptz(6) | - | @default(now()) @map("created_at") @db.Timestamptz(6) |
| updatedAt | updated_at | DateTime | no | no | - | @db.Timestamptz(6) | - | @updatedAt @map("updated_at") @db.Timestamptz(6) |
| organization | organization | Organization | no | no | - | - | @relation(fields: [orgId], references: [id]) | @relation(fields: [orgId], references: [id]) |
| project | project | Project | no | no | - | - | @relation(fields: [projectId], references: [id], onDelete: Cascade) | @relation(fields: [projectId], references: [id], onDelete: Cascade) |
| installation | installation | GitHubInstallation | no | no | - | - | @relation(fields: [installationId], references: [id], onDelete: Cascade) | @relation(fields: [installationId], references: [id], onDelete: Cascade) |
| repository | repository | GitHubRepository | no | no | - | - | @relation(fields: [repositoryId], references: [id], onDelete: Cascade) | @relation(fields: [repositoryId], references: [id], onDelete: Cascade) |
| repositoryLink | repositoryLink | GitHubRepositoryProjectLink | no | no | - | - | @relation(fields: [repositoryLinkId], references: [id], onDelete: Cascade) | @relation(fields: [repositoryLinkId], references: [id], onDelete: Cascade) |
| mappedUser | mappedUser | User? | yes | no | - | - | @relation("github_evidence_mapped_user", fields: [mappedUserId], references: [id]) | @relation("github_evidence_mapped_user", fields: [mappedUserId], references: [id]) |

Constraints and mappings:

- `@@unique([repositoryLinkId, evidenceType, providerId], map: "github_engineering_evidence_link_type_provider_key")`
- `@@index([orgId, projectId, evidenceType, occurredAt], map: "github_engineering_evidence_org_project_type_time_idx")`
- `@@index([repositoryLinkId, branch, occurredAt], map: "github_engineering_evidence_link_branch_time_idx")`
- `@@index([repositoryLinkId, pullRequestNumber, evidenceType], map: "github_engineering_evidence_link_pr_type_idx")`
- `@@map("github_engineering_evidence")`


### EngineeringEvidenceItem

DB table: `engineering_evidence_items`

Primary key: `id`

```prisma
model EngineeringEvidenceItem {
  id                  String    @id @default(uuid()) @db.Uuid
  orgId               String    @map("org_id") @db.Uuid
  projectId           String    @map("project_id") @db.Uuid
  provider            String
  sourceType          String    @map("source_type")
  sourceSubType       String    @map("source_sub_type")
  evidenceKey         String    @map("evidence_key")
  repositoryLinkId    String?   @map("repository_link_id") @db.Uuid
  repositoryOwner     String?   @map("repository_owner")
  repositoryName      String?   @map("repository_name")
  branch              String?
  sha                 String?
  pullRequestNumber   Int?      @map("pull_request_number")
  filePath            String?   @map("file_path")
  lineStart           Int?      @map("line_start")
  lineEnd             Int?      @map("line_end")
  routeMethod         String?   @map("route_method")
  routePath           String?   @map("route_path")
  environment         String?
  actorGithubUserId   String?   @map("actor_github_user_id")
  actorGithubLogin    String?   @map("actor_github_login")
  mappedUserId        String?   @map("mapped_user_id") @db.Uuid
  occurredAt          DateTime? @map("occurred_at") @db.Timestamptz(6)
  status              String    @default("active")
  confidence          String    @default("medium")
  severity            String?
  sourceUrl           String?   @map("source_url")
  providerRawId       String?   @map("provider_raw_id")
  title               String?
  summary             String?
  citationJson        Json      @default("{}") @map("citation_json")
  openTargetJson      Json      @default("{}") @map("open_target_json")
  metadataJson        Json      @default("{}") @map("metadata_json")
  archivedAt          DateTime? @map("archived_at") @db.Timestamptz(6)
  createdAt           DateTime  @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt           DateTime  @updatedAt @map("updated_at") @db.Timestamptz(6)
  organization        Organization @relation(fields: [orgId], references: [id])
  project             Project      @relation(fields: [projectId], references: [id], onDelete: Cascade)
  repositoryLink      GitHubRepositoryProjectLink? @relation(fields: [repositoryLinkId], references: [id], onDelete: SetNull)
  mappedUser          User?        @relation("engineering_evidence_mapped_user", fields: [mappedUserId], references: [id])

  @@unique([projectId, evidenceKey], map: "engineering_evidence_project_key")
  @@index([orgId, projectId, sourceType, sourceSubType, occurredAt], map: "engineering_evidence_org_project_source_time_idx")
  @@index([projectId, provider, status, updatedAt], map: "engineering_evidence_project_provider_status_idx")
  @@index([projectId, repositoryLinkId, branch, occurredAt], map: "engineering_evidence_project_repo_branch_idx")
  @@index([projectId, pullRequestNumber, sourceSubType], map: "engineering_evidence_project_pr_type_idx")
  @@index([projectId, filePath], map: "engineering_evidence_project_file_idx")
  @@index([projectId, routeMethod, routePath], map: "engineering_evidence_project_route_idx")
  @@map("engineering_evidence_items")
}
```

| Prisma field | DB column | Type | Optional | List | Default | DB type | Relation | Attributes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| id | id | String | no | no | @default(uuid()) | @db.Uuid | - | @id @default(uuid()) @db.Uuid |
| orgId | org_id | String | no | no | - | @db.Uuid | - | @map("org_id") @db.Uuid |
| projectId | project_id | String | no | no | - | @db.Uuid | - | @map("project_id") @db.Uuid |
| provider | provider | String | no | no | - | - | - | - |
| sourceType | source_type | String | no | no | - | - | - | @map("source_type") |
| sourceSubType | source_sub_type | String | no | no | - | - | - | @map("source_sub_type") |
| evidenceKey | evidence_key | String | no | no | - | - | - | @map("evidence_key") |
| repositoryLinkId | repository_link_id | String? | yes | no | - | @db.Uuid | - | @map("repository_link_id") @db.Uuid |
| repositoryOwner | repository_owner | String? | yes | no | - | - | - | @map("repository_owner") |
| repositoryName | repository_name | String? | yes | no | - | - | - | @map("repository_name") |
| branch | branch | String? | yes | no | - | - | - | - |
| sha | sha | String? | yes | no | - | - | - | - |
| pullRequestNumber | pull_request_number | Int? | yes | no | - | - | - | @map("pull_request_number") |
| filePath | file_path | String? | yes | no | - | - | - | @map("file_path") |
| lineStart | line_start | Int? | yes | no | - | - | - | @map("line_start") |
| lineEnd | line_end | Int? | yes | no | - | - | - | @map("line_end") |
| routeMethod | route_method | String? | yes | no | - | - | - | @map("route_method") |
| routePath | route_path | String? | yes | no | - | - | - | @map("route_path") |
| environment | environment | String? | yes | no | - | - | - | - |
| actorGithubUserId | actor_github_user_id | String? | yes | no | - | - | - | @map("actor_github_user_id") |
| actorGithubLogin | actor_github_login | String? | yes | no | - | - | - | @map("actor_github_login") |
| mappedUserId | mapped_user_id | String? | yes | no | - | @db.Uuid | - | @map("mapped_user_id") @db.Uuid |
| occurredAt | occurred_at | DateTime? | yes | no | - | @db.Timestamptz(6) | - | @map("occurred_at") @db.Timestamptz(6) |
| status | status | String | no | no | @default("active") | - | - | @default("active") |
| confidence | confidence | String | no | no | @default("medium") | - | - | @default("medium") |
| severity | severity | String? | yes | no | - | - | - | - |
| sourceUrl | source_url | String? | yes | no | - | - | - | @map("source_url") |
| providerRawId | provider_raw_id | String? | yes | no | - | - | - | @map("provider_raw_id") |
| title | title | String? | yes | no | - | - | - | - |
| summary | summary | String? | yes | no | - | - | - | - |
| citationJson | citation_json | Json | no | no | @default("{}") @map("citation_json") | - | - | @default("{}") @map("citation_json") |
| openTargetJson | open_target_json | Json | no | no | @default("{}") @map("open_target_json") | - | - | @default("{}") @map("open_target_json") |
| metadataJson | metadata_json | Json | no | no | @default("{}") @map("metadata_json") | - | - | @default("{}") @map("metadata_json") |
| archivedAt | archived_at | DateTime? | yes | no | - | @db.Timestamptz(6) | - | @map("archived_at") @db.Timestamptz(6) |
| createdAt | created_at | DateTime | no | no | @default(now()) | @db.Timestamptz(6) | - | @default(now()) @map("created_at") @db.Timestamptz(6) |
| updatedAt | updated_at | DateTime | no | no | - | @db.Timestamptz(6) | - | @updatedAt @map("updated_at") @db.Timestamptz(6) |
| organization | organization | Organization | no | no | - | - | @relation(fields: [orgId], references: [id]) | @relation(fields: [orgId], references: [id]) |
| project | project | Project | no | no | - | - | @relation(fields: [projectId], references: [id], onDelete: Cascade) | @relation(fields: [projectId], references: [id], onDelete: Cascade) |
| repositoryLink | repositoryLink | GitHubRepositoryProjectLink? | yes | no | - | - | @relation(fields: [repositoryLinkId], references: [id], onDelete: SetNull) | @relation(fields: [repositoryLinkId], references: [id], onDelete: SetNull) |
| mappedUser | mappedUser | User? | yes | no | - | - | @relation("engineering_evidence_mapped_user", fields: [mappedUserId], references: [id]) | @relation("engineering_evidence_mapped_user", fields: [mappedUserId], references: [id]) |

Constraints and mappings:

- `@@unique([projectId, evidenceKey], map: "engineering_evidence_project_key")`
- `@@index([orgId, projectId, sourceType, sourceSubType, occurredAt], map: "engineering_evidence_org_project_source_time_idx")`
- `@@index([projectId, provider, status, updatedAt], map: "engineering_evidence_project_provider_status_idx")`
- `@@index([projectId, repositoryLinkId, branch, occurredAt], map: "engineering_evidence_project_repo_branch_idx")`
- `@@index([projectId, pullRequestNumber, sourceSubType], map: "engineering_evidence_project_pr_type_idx")`
- `@@index([projectId, filePath], map: "engineering_evidence_project_file_idx")`
- `@@index([projectId, routeMethod, routePath], map: "engineering_evidence_project_route_idx")`
- `@@map("engineering_evidence_items")`


### EngineeringEvidenceRefreshRun

DB table: `engineering_evidence_refresh_runs`

Primary key: `id`

```prisma
model EngineeringEvidenceRefreshRun {
  id             String    @id @default(uuid()) @db.Uuid
  orgId          String    @map("org_id") @db.Uuid
  projectId      String    @map("project_id") @db.Uuid
  startedByUserId String?  @map("started_by_user_id") @db.Uuid
  status         String    @default("running")
  sourceTypesJson Json     @default("[]") @map("source_types_json")
  countsJson     Json      @default("{}") @map("counts_json")
  warningsJson   Json      @default("[]") @map("warnings_json")
  errorsJson     Json      @default("[]") @map("errors_json")
  startedAt      DateTime  @default(now()) @map("started_at") @db.Timestamptz(6)
  finishedAt     DateTime? @map("finished_at") @db.Timestamptz(6)
  createdAt      DateTime  @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt      DateTime  @updatedAt @map("updated_at") @db.Timestamptz(6)
  organization   Organization @relation(fields: [orgId], references: [id])
  project        Project      @relation(fields: [projectId], references: [id], onDelete: Cascade)

  @@index([orgId, projectId, status, createdAt], map: "engineering_evidence_refresh_org_project_status_idx")
  @@map("engineering_evidence_refresh_runs")
}
```

| Prisma field | DB column | Type | Optional | List | Default | DB type | Relation | Attributes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| id | id | String | no | no | @default(uuid()) | @db.Uuid | - | @id @default(uuid()) @db.Uuid |
| orgId | org_id | String | no | no | - | @db.Uuid | - | @map("org_id") @db.Uuid |
| projectId | project_id | String | no | no | - | @db.Uuid | - | @map("project_id") @db.Uuid |
| startedByUserId | started_by_user_id | String? | yes | no | - | @db.Uuid | - | @map("started_by_user_id") @db.Uuid |
| status | status | String | no | no | @default("running") | - | - | @default("running") |
| sourceTypesJson | source_types_json | Json | no | no | @default("[]") @map("source_types_json") | - | - | @default("[]") @map("source_types_json") |
| countsJson | counts_json | Json | no | no | @default("{}") @map("counts_json") | - | - | @default("{}") @map("counts_json") |
| warningsJson | warnings_json | Json | no | no | @default("[]") @map("warnings_json") | - | - | @default("[]") @map("warnings_json") |
| errorsJson | errors_json | Json | no | no | @default("[]") @map("errors_json") | - | - | @default("[]") @map("errors_json") |
| startedAt | started_at | DateTime | no | no | @default(now()) | @db.Timestamptz(6) | - | @default(now()) @map("started_at") @db.Timestamptz(6) |
| finishedAt | finished_at | DateTime? | yes | no | - | @db.Timestamptz(6) | - | @map("finished_at") @db.Timestamptz(6) |
| createdAt | created_at | DateTime | no | no | @default(now()) | @db.Timestamptz(6) | - | @default(now()) @map("created_at") @db.Timestamptz(6) |
| updatedAt | updated_at | DateTime | no | no | - | @db.Timestamptz(6) | - | @updatedAt @map("updated_at") @db.Timestamptz(6) |
| organization | organization | Organization | no | no | - | - | @relation(fields: [orgId], references: [id]) | @relation(fields: [orgId], references: [id]) |
| project | project | Project | no | no | - | - | @relation(fields: [projectId], references: [id], onDelete: Cascade) | @relation(fields: [projectId], references: [id], onDelete: Cascade) |

Constraints and mappings:

- `@@index([orgId, projectId, status, createdAt], map: "engineering_evidence_refresh_org_project_status_idx")`
- `@@map("engineering_evidence_refresh_runs")`


### EngineeringEvidenceManualEntry

DB table: `engineering_evidence_manual_entries`

Primary key: `id`

```prisma
model EngineeringEvidenceManualEntry {
  id              String    @id @default(uuid()) @db.Uuid
  orgId           String    @map("org_id") @db.Uuid
  projectId       String    @map("project_id") @db.Uuid
  createdByUserId String    @map("created_by_user_id") @db.Uuid
  entryType       String    @map("entry_type")
  targetKind      String    @map("target_kind")
  targetRef       String?   @map("target_ref")
  title           String
  summary         String?
  status          String
  confidence      String    @default("medium")
  severity        String?
  citationJson    Json      @default("{}") @map("citation_json")
  openTargetJson  Json      @default("{}") @map("open_target_json")
  metadataJson    Json      @default("{}") @map("metadata_json")
  archivedAt      DateTime? @map("archived_at") @db.Timestamptz(6)
  createdAt       DateTime  @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt       DateTime  @updatedAt @map("updated_at") @db.Timestamptz(6)
  organization    Organization @relation(fields: [orgId], references: [id])
  project         Project      @relation(fields: [projectId], references: [id], onDelete: Cascade)
  createdBy       User         @relation("engineering_evidence_manual_creator", fields: [createdByUserId], references: [id])

  @@index([orgId, projectId, entryType, status], map: "engineering_manual_org_project_type_status_idx")
  @@index([projectId, targetKind, targetRef], map: "engineering_manual_project_target_idx")
  @@map("engineering_evidence_manual_entries")
}
```

| Prisma field | DB column | Type | Optional | List | Default | DB type | Relation | Attributes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| id | id | String | no | no | @default(uuid()) | @db.Uuid | - | @id @default(uuid()) @db.Uuid |
| orgId | org_id | String | no | no | - | @db.Uuid | - | @map("org_id") @db.Uuid |
| projectId | project_id | String | no | no | - | @db.Uuid | - | @map("project_id") @db.Uuid |
| createdByUserId | created_by_user_id | String | no | no | - | @db.Uuid | - | @map("created_by_user_id") @db.Uuid |
| entryType | entry_type | String | no | no | - | - | - | @map("entry_type") |
| targetKind | target_kind | String | no | no | - | - | - | @map("target_kind") |
| targetRef | target_ref | String? | yes | no | - | - | - | @map("target_ref") |
| title | title | String | no | no | - | - | - | - |
| summary | summary | String? | yes | no | - | - | - | - |
| status | status | String | no | no | - | - | - | - |
| confidence | confidence | String | no | no | @default("medium") | - | - | @default("medium") |
| severity | severity | String? | yes | no | - | - | - | - |
| citationJson | citation_json | Json | no | no | @default("{}") @map("citation_json") | - | - | @default("{}") @map("citation_json") |
| openTargetJson | open_target_json | Json | no | no | @default("{}") @map("open_target_json") | - | - | @default("{}") @map("open_target_json") |
| metadataJson | metadata_json | Json | no | no | @default("{}") @map("metadata_json") | - | - | @default("{}") @map("metadata_json") |
| archivedAt | archived_at | DateTime? | yes | no | - | @db.Timestamptz(6) | - | @map("archived_at") @db.Timestamptz(6) |
| createdAt | created_at | DateTime | no | no | @default(now()) | @db.Timestamptz(6) | - | @default(now()) @map("created_at") @db.Timestamptz(6) |
| updatedAt | updated_at | DateTime | no | no | - | @db.Timestamptz(6) | - | @updatedAt @map("updated_at") @db.Timestamptz(6) |
| organization | organization | Organization | no | no | - | - | @relation(fields: [orgId], references: [id]) | @relation(fields: [orgId], references: [id]) |
| project | project | Project | no | no | - | - | @relation(fields: [projectId], references: [id], onDelete: Cascade) | @relation(fields: [projectId], references: [id], onDelete: Cascade) |
| createdBy | createdBy | User | no | no | - | - | @relation("engineering_evidence_manual_creator", fields: [createdByUserId], references: [id]) | @relation("engineering_evidence_manual_creator", fields: [createdByUserId], references: [id]) |

Constraints and mappings:

- `@@index([orgId, projectId, entryType, status], map: "engineering_manual_org_project_type_status_idx")`
- `@@index([projectId, targetKind, targetRef], map: "engineering_manual_project_target_idx")`
- `@@map("engineering_evidence_manual_entries")`


### FdeReadinessRun

DB table: `fde_readiness_runs`

Primary key: `id`

```prisma
model FdeReadinessRun {
  id              String    @id @default(uuid()) @db.Uuid
  orgId           String    @map("org_id") @db.Uuid
  projectId       String    @map("project_id") @db.Uuid
  startedByUserId String?   @map("started_by_user_id") @db.Uuid
  runType         String    @map("run_type")
  status          String    @default("running")
  countsJson      Json      @default("{}") @map("counts_json")
  warningsJson    Json      @default("[]") @map("warnings_json")
  errorsJson      Json      @default("[]") @map("errors_json")
  startedAt       DateTime  @default(now()) @map("started_at") @db.Timestamptz(6)
  finishedAt      DateTime? @map("finished_at") @db.Timestamptz(6)
  createdAt       DateTime  @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt       DateTime  @updatedAt @map("updated_at") @db.Timestamptz(6)
  organization    Organization @relation(fields: [orgId], references: [id])
  project         Project      @relation(fields: [projectId], references: [id], onDelete: Cascade)
  startedBy       User?        @relation("fde_readiness_run_creator", fields: [startedByUserId], references: [id])

  @@index([orgId, projectId, runType, status, createdAt], map: "fde_readiness_runs_org_project_type_status_idx")
  @@map("fde_readiness_runs")
}
```

| Prisma field | DB column | Type | Optional | List | Default | DB type | Relation | Attributes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| id | id | String | no | no | @default(uuid()) | @db.Uuid | - | @id @default(uuid()) @db.Uuid |
| orgId | org_id | String | no | no | - | @db.Uuid | - | @map("org_id") @db.Uuid |
| projectId | project_id | String | no | no | - | @db.Uuid | - | @map("project_id") @db.Uuid |
| startedByUserId | started_by_user_id | String? | yes | no | - | @db.Uuid | - | @map("started_by_user_id") @db.Uuid |
| runType | run_type | String | no | no | - | - | - | @map("run_type") |
| status | status | String | no | no | @default("running") | - | - | @default("running") |
| countsJson | counts_json | Json | no | no | @default("{}") @map("counts_json") | - | - | @default("{}") @map("counts_json") |
| warningsJson | warnings_json | Json | no | no | @default("[]") @map("warnings_json") | - | - | @default("[]") @map("warnings_json") |
| errorsJson | errors_json | Json | no | no | @default("[]") @map("errors_json") | - | - | @default("[]") @map("errors_json") |
| startedAt | started_at | DateTime | no | no | @default(now()) | @db.Timestamptz(6) | - | @default(now()) @map("started_at") @db.Timestamptz(6) |
| finishedAt | finished_at | DateTime? | yes | no | - | @db.Timestamptz(6) | - | @map("finished_at") @db.Timestamptz(6) |
| createdAt | created_at | DateTime | no | no | @default(now()) | @db.Timestamptz(6) | - | @default(now()) @map("created_at") @db.Timestamptz(6) |
| updatedAt | updated_at | DateTime | no | no | - | @db.Timestamptz(6) | - | @updatedAt @map("updated_at") @db.Timestamptz(6) |
| organization | organization | Organization | no | no | - | - | @relation(fields: [orgId], references: [id]) | @relation(fields: [orgId], references: [id]) |
| project | project | Project | no | no | - | - | @relation(fields: [projectId], references: [id], onDelete: Cascade) | @relation(fields: [projectId], references: [id], onDelete: Cascade) |
| startedBy | startedBy | User? | yes | no | - | - | @relation("fde_readiness_run_creator", fields: [startedByUserId], references: [id]) | @relation("fde_readiness_run_creator", fields: [startedByUserId], references: [id]) |

Constraints and mappings:

- `@@index([orgId, projectId, runType, status, createdAt], map: "fde_readiness_runs_org_project_type_status_idx")`
- `@@map("fde_readiness_runs")`


### FdeReadinessFinding

DB table: `fde_readiness_findings`

Primary key: `id`

```prisma
model FdeReadinessFinding {
  id                String    @id @default(uuid()) @db.Uuid
  orgId             String    @map("org_id") @db.Uuid
  projectId         String    @map("project_id") @db.Uuid
  findingType       String    @map("finding_type")
  findingSubType    String    @map("finding_sub_type")
  findingKey        String    @map("finding_key")
  targetKind        String?   @map("target_kind")
  targetRef         String?   @map("target_ref")
  status            String    @default("active")
  severity          String    @default("info")
  confidence        String    @default("medium")
  summary           String
  whyItMatters      String?   @map("why_it_matters")
  suggestedAction   String?   @map("suggested_action")
  sourceDomainsJson Json      @default("[]") @map("source_domains_json")
  evidenceIdsJson   Json      @default("[]") @map("evidence_ids_json")
  affectedJson      Json      @default("{}") @map("affected_json")
  actorsJson        Json      @default("[]") @map("actors_json")
  citationsJson     Json      @default("[]") @map("citations_json")
  openTargetsJson   Json      @default("[]") @map("open_targets_json")
  reasonsJson       Json      @default("[]") @map("reasons_json")
  limitationsJson   Json      @default("[]") @map("limitations_json")
  warningsJson      Json      @default("[]") @map("warnings_json")
  metadataJson      Json      @default("{}") @map("metadata_json")
  createdByUserId   String?   @map("created_by_user_id") @db.Uuid
  dismissedAt       DateTime? @map("dismissed_at") @db.Timestamptz(6)
  archivedAt        DateTime? @map("archived_at") @db.Timestamptz(6)
  createdAt         DateTime  @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt         DateTime  @updatedAt @map("updated_at") @db.Timestamptz(6)
  organization      Organization @relation(fields: [orgId], references: [id])
  project           Project      @relation(fields: [projectId], references: [id], onDelete: Cascade)
  createdBy         User?        @relation("fde_readiness_finding_creator", fields: [createdByUserId], references: [id])

  @@unique([projectId, findingKey], map: "fde_readiness_findings_project_key")
  @@index([orgId, projectId, findingType, status, updatedAt], map: "fde_findings_org_project_type_status_idx")
  @@index([projectId, targetKind, targetRef], map: "fde_findings_project_target_idx")
  @@index([projectId, severity, confidence], map: "fde_findings_project_severity_confidence_idx")
  @@map("fde_readiness_findings")
}
```

| Prisma field | DB column | Type | Optional | List | Default | DB type | Relation | Attributes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| id | id | String | no | no | @default(uuid()) | @db.Uuid | - | @id @default(uuid()) @db.Uuid |
| orgId | org_id | String | no | no | - | @db.Uuid | - | @map("org_id") @db.Uuid |
| projectId | project_id | String | no | no | - | @db.Uuid | - | @map("project_id") @db.Uuid |
| findingType | finding_type | String | no | no | - | - | - | @map("finding_type") |
| findingSubType | finding_sub_type | String | no | no | - | - | - | @map("finding_sub_type") |
| findingKey | finding_key | String | no | no | - | - | - | @map("finding_key") |
| targetKind | target_kind | String? | yes | no | - | - | - | @map("target_kind") |
| targetRef | target_ref | String? | yes | no | - | - | - | @map("target_ref") |
| status | status | String | no | no | @default("active") | - | - | @default("active") |
| severity | severity | String | no | no | @default("info") | - | - | @default("info") |
| confidence | confidence | String | no | no | @default("medium") | - | - | @default("medium") |
| summary | summary | String | no | no | - | - | - | - |
| whyItMatters | why_it_matters | String? | yes | no | - | - | - | @map("why_it_matters") |
| suggestedAction | suggested_action | String? | yes | no | - | - | - | @map("suggested_action") |
| sourceDomainsJson | source_domains_json | Json | no | no | @default("[]") @map("source_domains_json") | - | - | @default("[]") @map("source_domains_json") |
| evidenceIdsJson | evidence_ids_json | Json | no | no | @default("[]") @map("evidence_ids_json") | - | - | @default("[]") @map("evidence_ids_json") |
| affectedJson | affected_json | Json | no | no | @default("{}") @map("affected_json") | - | - | @default("{}") @map("affected_json") |
| actorsJson | actors_json | Json | no | no | @default("[]") @map("actors_json") | - | - | @default("[]") @map("actors_json") |
| citationsJson | citations_json | Json | no | no | @default("[]") @map("citations_json") | - | - | @default("[]") @map("citations_json") |
| openTargetsJson | open_targets_json | Json | no | no | @default("[]") @map("open_targets_json") | - | - | @default("[]") @map("open_targets_json") |
| reasonsJson | reasons_json | Json | no | no | @default("[]") @map("reasons_json") | - | - | @default("[]") @map("reasons_json") |
| limitationsJson | limitations_json | Json | no | no | @default("[]") @map("limitations_json") | - | - | @default("[]") @map("limitations_json") |
| warningsJson | warnings_json | Json | no | no | @default("[]") @map("warnings_json") | - | - | @default("[]") @map("warnings_json") |
| metadataJson | metadata_json | Json | no | no | @default("{}") @map("metadata_json") | - | - | @default("{}") @map("metadata_json") |
| createdByUserId | created_by_user_id | String? | yes | no | - | @db.Uuid | - | @map("created_by_user_id") @db.Uuid |
| dismissedAt | dismissed_at | DateTime? | yes | no | - | @db.Timestamptz(6) | - | @map("dismissed_at") @db.Timestamptz(6) |
| archivedAt | archived_at | DateTime? | yes | no | - | @db.Timestamptz(6) | - | @map("archived_at") @db.Timestamptz(6) |
| createdAt | created_at | DateTime | no | no | @default(now()) | @db.Timestamptz(6) | - | @default(now()) @map("created_at") @db.Timestamptz(6) |
| updatedAt | updated_at | DateTime | no | no | - | @db.Timestamptz(6) | - | @updatedAt @map("updated_at") @db.Timestamptz(6) |
| organization | organization | Organization | no | no | - | - | @relation(fields: [orgId], references: [id]) | @relation(fields: [orgId], references: [id]) |
| project | project | Project | no | no | - | - | @relation(fields: [projectId], references: [id], onDelete: Cascade) | @relation(fields: [projectId], references: [id], onDelete: Cascade) |
| createdBy | createdBy | User? | yes | no | - | - | @relation("fde_readiness_finding_creator", fields: [createdByUserId], references: [id]) | @relation("fde_readiness_finding_creator", fields: [createdByUserId], references: [id]) |

Constraints and mappings:

- `@@unique([projectId, findingKey], map: "fde_readiness_findings_project_key")`
- `@@index([orgId, projectId, findingType, status, updatedAt], map: "fde_findings_org_project_type_status_idx")`
- `@@index([projectId, targetKind, targetRef], map: "fde_findings_project_target_idx")`
- `@@index([projectId, severity, confidence], map: "fde_findings_project_severity_confidence_idx")`
- `@@map("fde_readiness_findings")`


### FdeRationaleTrace

DB table: `fde_rationale_traces`

Primary key: `id`

```prisma
model FdeRationaleTrace {
  id              String    @id @default(uuid()) @db.Uuid
  orgId           String    @map("org_id") @db.Uuid
  projectId       String    @map("project_id") @db.Uuid
  anchorType      String    @map("anchor_type")
  anchorRef       String    @map("anchor_ref")
  status          String    @default("partial")
  overallConfidence String  @default("unverified") @map("overall_confidence")
  summary         String?
  citationsJson   Json      @default("[]") @map("citations_json")
  openTargetsJson Json      @default("[]") @map("open_targets_json")
  limitationsJson Json      @default("[]") @map("limitations_json")
  warningsJson    Json      @default("[]") @map("warnings_json")
  metadataJson    Json      @default("{}") @map("metadata_json")
  createdByUserId String?   @map("created_by_user_id") @db.Uuid
  generatedAt     DateTime  @default(now()) @map("generated_at") @db.Timestamptz(6)
  archivedAt      DateTime? @map("archived_at") @db.Timestamptz(6)
  createdAt       DateTime  @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt       DateTime  @updatedAt @map("updated_at") @db.Timestamptz(6)
  organization    Organization @relation(fields: [orgId], references: [id])
  project         Project      @relation(fields: [projectId], references: [id], onDelete: Cascade)
  createdBy       User?        @relation("fde_rationale_trace_creator", fields: [createdByUserId], references: [id])
  hops            FdeRationaleTraceHop[]

  @@index([orgId, projectId, anchorType, generatedAt], map: "fde_traces_org_project_anchor_idx")
  @@map("fde_rationale_traces")
}
```

| Prisma field | DB column | Type | Optional | List | Default | DB type | Relation | Attributes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| id | id | String | no | no | @default(uuid()) | @db.Uuid | - | @id @default(uuid()) @db.Uuid |
| orgId | org_id | String | no | no | - | @db.Uuid | - | @map("org_id") @db.Uuid |
| projectId | project_id | String | no | no | - | @db.Uuid | - | @map("project_id") @db.Uuid |
| anchorType | anchor_type | String | no | no | - | - | - | @map("anchor_type") |
| anchorRef | anchor_ref | String | no | no | - | - | - | @map("anchor_ref") |
| status | status | String | no | no | @default("partial") | - | - | @default("partial") |
| overallConfidence | overall_confidence | String | no | no | @default("unverified") @map("overall_confidence") | - | - | @default("unverified") @map("overall_confidence") |
| summary | summary | String? | yes | no | - | - | - | - |
| citationsJson | citations_json | Json | no | no | @default("[]") @map("citations_json") | - | - | @default("[]") @map("citations_json") |
| openTargetsJson | open_targets_json | Json | no | no | @default("[]") @map("open_targets_json") | - | - | @default("[]") @map("open_targets_json") |
| limitationsJson | limitations_json | Json | no | no | @default("[]") @map("limitations_json") | - | - | @default("[]") @map("limitations_json") |
| warningsJson | warnings_json | Json | no | no | @default("[]") @map("warnings_json") | - | - | @default("[]") @map("warnings_json") |
| metadataJson | metadata_json | Json | no | no | @default("{}") @map("metadata_json") | - | - | @default("{}") @map("metadata_json") |
| createdByUserId | created_by_user_id | String? | yes | no | - | @db.Uuid | - | @map("created_by_user_id") @db.Uuid |
| generatedAt | generated_at | DateTime | no | no | @default(now()) | @db.Timestamptz(6) | - | @default(now()) @map("generated_at") @db.Timestamptz(6) |
| archivedAt | archived_at | DateTime? | yes | no | - | @db.Timestamptz(6) | - | @map("archived_at") @db.Timestamptz(6) |
| createdAt | created_at | DateTime | no | no | @default(now()) | @db.Timestamptz(6) | - | @default(now()) @map("created_at") @db.Timestamptz(6) |
| updatedAt | updated_at | DateTime | no | no | - | @db.Timestamptz(6) | - | @updatedAt @map("updated_at") @db.Timestamptz(6) |
| organization | organization | Organization | no | no | - | - | @relation(fields: [orgId], references: [id]) | @relation(fields: [orgId], references: [id]) |
| project | project | Project | no | no | - | - | @relation(fields: [projectId], references: [id], onDelete: Cascade) | @relation(fields: [projectId], references: [id], onDelete: Cascade) |
| createdBy | createdBy | User? | yes | no | - | - | @relation("fde_rationale_trace_creator", fields: [createdByUserId], references: [id]) | @relation("fde_rationale_trace_creator", fields: [createdByUserId], references: [id]) |
| hops | hops | FdeRationaleTraceHop[] | no | yes | - | - | FdeRationaleTraceHop | - |

Constraints and mappings:

- `@@index([orgId, projectId, anchorType, generatedAt], map: "fde_traces_org_project_anchor_idx")`
- `@@map("fde_rationale_traces")`


### FdeRationaleTraceHop

DB table: `fde_rationale_trace_hops`

Primary key: `id`

```prisma
model FdeRationaleTraceHop {
  id              String    @id @default(uuid()) @db.Uuid
  traceId         String    @map("trace_id") @db.Uuid
  projectId       String    @map("project_id") @db.Uuid
  hopOrder        Int       @map("hop_order")
  hopType         String    @map("hop_type")
  sourceType      String    @map("source_type")
  sourceRef       String?   @map("source_ref")
  title           String?
  excerpt         String?
  actor           String?
  occurredAt      DateTime? @map("occurred_at") @db.Timestamptz(6)
  confidence      String
  citationJson    Json      @default("{}") @map("citation_json")
  openTargetJson  Json      @default("{}") @map("open_target_json")
  inclusionReason String?   @map("inclusion_reason")
  orderingReason  String?   @map("ordering_reason")
  limitationsJson Json      @default("[]") @map("limitations_json")
  createdAt       DateTime  @default(now()) @map("created_at") @db.Timestamptz(6)
  trace           FdeRationaleTrace @relation(fields: [traceId], references: [id], onDelete: Cascade)

  @@unique([traceId, hopOrder], map: "fde_trace_hops_trace_order_key")
  @@index([projectId, hopType, sourceType], map: "fde_trace_hops_project_type_idx")
  @@map("fde_rationale_trace_hops")
}
```

| Prisma field | DB column | Type | Optional | List | Default | DB type | Relation | Attributes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| id | id | String | no | no | @default(uuid()) | @db.Uuid | - | @id @default(uuid()) @db.Uuid |
| traceId | trace_id | String | no | no | - | @db.Uuid | - | @map("trace_id") @db.Uuid |
| projectId | project_id | String | no | no | - | @db.Uuid | - | @map("project_id") @db.Uuid |
| hopOrder | hop_order | Int | no | no | - | - | - | @map("hop_order") |
| hopType | hop_type | String | no | no | - | - | - | @map("hop_type") |
| sourceType | source_type | String | no | no | - | - | - | @map("source_type") |
| sourceRef | source_ref | String? | yes | no | - | - | - | @map("source_ref") |
| title | title | String? | yes | no | - | - | - | - |
| excerpt | excerpt | String? | yes | no | - | - | - | - |
| actor | actor | String? | yes | no | - | - | - | - |
| occurredAt | occurred_at | DateTime? | yes | no | - | @db.Timestamptz(6) | - | @map("occurred_at") @db.Timestamptz(6) |
| confidence | confidence | String | no | no | - | - | - | - |
| citationJson | citation_json | Json | no | no | @default("{}") @map("citation_json") | - | - | @default("{}") @map("citation_json") |
| openTargetJson | open_target_json | Json | no | no | @default("{}") @map("open_target_json") | - | - | @default("{}") @map("open_target_json") |
| inclusionReason | inclusion_reason | String? | yes | no | - | - | - | @map("inclusion_reason") |
| orderingReason | ordering_reason | String? | yes | no | - | - | - | @map("ordering_reason") |
| limitationsJson | limitations_json | Json | no | no | @default("[]") @map("limitations_json") | - | - | @default("[]") @map("limitations_json") |
| createdAt | created_at | DateTime | no | no | @default(now()) | @db.Timestamptz(6) | - | @default(now()) @map("created_at") @db.Timestamptz(6) |
| trace | trace | FdeRationaleTrace | no | no | - | - | @relation(fields: [traceId], references: [id], onDelete: Cascade) | @relation(fields: [traceId], references: [id], onDelete: Cascade) |

Constraints and mappings:

- `@@unique([traceId, hopOrder], map: "fde_trace_hops_trace_order_key")`
- `@@index([projectId, hopType, sourceType], map: "fde_trace_hops_project_type_idx")`
- `@@map("fde_rationale_trace_hops")`


### FdeDecisionEngineeringLink

DB table: `fde_decision_engineering_links`

Primary key: `id`

```prisma
model FdeDecisionEngineeringLink {
  id              String    @id @default(uuid()) @db.Uuid
  orgId           String    @map("org_id") @db.Uuid
  projectId       String    @map("project_id") @db.Uuid
  decisionId      String    @map("decision_id") @db.Uuid
  targetType      String    @map("target_type")
  targetRef       String    @map("target_ref")
  relationshipType String  @map("relationship_type")
  confidence      String    @default("manual_linked")
  evidenceIdsJson Json      @default("[]") @map("evidence_ids_json")
  citationsJson   Json      @default("[]") @map("citations_json")
  openTargetsJson Json      @default("[]") @map("open_targets_json")
  limitationsJson Json      @default("[]") @map("limitations_json")
  metadataJson    Json      @default("{}") @map("metadata_json")
  createdByUserId String?   @map("created_by_user_id") @db.Uuid
  archivedAt      DateTime? @map("archived_at") @db.Timestamptz(6)
  createdAt       DateTime  @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt       DateTime  @updatedAt @map("updated_at") @db.Timestamptz(6)
  organization    Organization @relation(fields: [orgId], references: [id])
  project         Project      @relation(fields: [projectId], references: [id], onDelete: Cascade)
  decision        DecisionRecord @relation(fields: [decisionId], references: [id], onDelete: Cascade)
  createdBy       User?        @relation("fde_decision_link_creator", fields: [createdByUserId], references: [id])

  @@unique([projectId, decisionId, targetType, targetRef, relationshipType], map: "fde_decision_links_project_target_key")
  @@index([orgId, projectId, targetType, archivedAt], map: "fde_decision_links_org_project_target_idx")
  @@map("fde_decision_engineering_links")
}
```

| Prisma field | DB column | Type | Optional | List | Default | DB type | Relation | Attributes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| id | id | String | no | no | @default(uuid()) | @db.Uuid | - | @id @default(uuid()) @db.Uuid |
| orgId | org_id | String | no | no | - | @db.Uuid | - | @map("org_id") @db.Uuid |
| projectId | project_id | String | no | no | - | @db.Uuid | - | @map("project_id") @db.Uuid |
| decisionId | decision_id | String | no | no | - | @db.Uuid | - | @map("decision_id") @db.Uuid |
| targetType | target_type | String | no | no | - | - | - | @map("target_type") |
| targetRef | target_ref | String | no | no | - | - | - | @map("target_ref") |
| relationshipType | relationship_type | String | no | no | - | - | - | @map("relationship_type") |
| confidence | confidence | String | no | no | @default("manual_linked") | - | - | @default("manual_linked") |
| evidenceIdsJson | evidence_ids_json | Json | no | no | @default("[]") @map("evidence_ids_json") | - | - | @default("[]") @map("evidence_ids_json") |
| citationsJson | citations_json | Json | no | no | @default("[]") @map("citations_json") | - | - | @default("[]") @map("citations_json") |
| openTargetsJson | open_targets_json | Json | no | no | @default("[]") @map("open_targets_json") | - | - | @default("[]") @map("open_targets_json") |
| limitationsJson | limitations_json | Json | no | no | @default("[]") @map("limitations_json") | - | - | @default("[]") @map("limitations_json") |
| metadataJson | metadata_json | Json | no | no | @default("{}") @map("metadata_json") | - | - | @default("{}") @map("metadata_json") |
| createdByUserId | created_by_user_id | String? | yes | no | - | @db.Uuid | - | @map("created_by_user_id") @db.Uuid |
| archivedAt | archived_at | DateTime? | yes | no | - | @db.Timestamptz(6) | - | @map("archived_at") @db.Timestamptz(6) |
| createdAt | created_at | DateTime | no | no | @default(now()) | @db.Timestamptz(6) | - | @default(now()) @map("created_at") @db.Timestamptz(6) |
| updatedAt | updated_at | DateTime | no | no | - | @db.Timestamptz(6) | - | @updatedAt @map("updated_at") @db.Timestamptz(6) |
| organization | organization | Organization | no | no | - | - | @relation(fields: [orgId], references: [id]) | @relation(fields: [orgId], references: [id]) |
| project | project | Project | no | no | - | - | @relation(fields: [projectId], references: [id], onDelete: Cascade) | @relation(fields: [projectId], references: [id], onDelete: Cascade) |
| decision | decision | DecisionRecord | no | no | - | - | @relation(fields: [decisionId], references: [id], onDelete: Cascade) | @relation(fields: [decisionId], references: [id], onDelete: Cascade) |
| createdBy | createdBy | User? | yes | no | - | - | @relation("fde_decision_link_creator", fields: [createdByUserId], references: [id]) | @relation("fde_decision_link_creator", fields: [createdByUserId], references: [id]) |

Constraints and mappings:

- `@@unique([projectId, decisionId, targetType, targetRef, relationshipType], map: "fde_decision_links_project_target_key")`
- `@@index([orgId, projectId, targetType, archivedAt], map: "fde_decision_links_org_project_target_idx")`
- `@@map("fde_decision_engineering_links")`


### JobRun

DB table: `job_runs`

Primary key: `id`

```prisma
model JobRun {
  id             String       @id @default(uuid()) @db.Uuid
  jobType        String       @map("job_type")
  status         JobRunStatus
  idempotencyKey String?      @unique @map("idempotency_key")
  payloadJson    Json?        @map("payload_json")
  attemptCount   Int          @default(0) @map("attempt_count")
  scheduledAt    DateTime     @default(now()) @map("scheduled_at") @db.Timestamptz(6)
  startedAt      DateTime?    @map("started_at") @db.Timestamptz(6)
  finishedAt     DateTime?    @map("finished_at") @db.Timestamptz(6)
  lastError      String?      @map("last_error")
  createdAt      DateTime     @default(now()) @map("created_at") @db.Timestamptz(6)

  @@map("job_runs")
}
```

| Prisma field | DB column | Type | Optional | List | Default | DB type | Relation | Attributes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| id | id | String | no | no | @default(uuid()) | @db.Uuid | - | @id @default(uuid()) @db.Uuid |
| jobType | job_type | String | no | no | - | - | - | @map("job_type") |
| status | status | JobRunStatus | no | no | - | - | - | - |
| idempotencyKey | idempotency_key | String? | yes | no | - | - | - | @unique @map("idempotency_key") |
| payloadJson | payload_json | Json? | yes | no | - | - | - | @map("payload_json") |
| attemptCount | attempt_count | Int | no | no | @default(0) @map("attempt_count") | - | - | @default(0) @map("attempt_count") |
| scheduledAt | scheduled_at | DateTime | no | no | @default(now()) | @db.Timestamptz(6) | - | @default(now()) @map("scheduled_at") @db.Timestamptz(6) |
| startedAt | started_at | DateTime? | yes | no | - | @db.Timestamptz(6) | - | @map("started_at") @db.Timestamptz(6) |
| finishedAt | finished_at | DateTime? | yes | no | - | @db.Timestamptz(6) | - | @map("finished_at") @db.Timestamptz(6) |
| lastError | last_error | String? | yes | no | - | - | - | @map("last_error") |
| createdAt | created_at | DateTime | no | no | @default(now()) | @db.Timestamptz(6) | - | @default(now()) @map("created_at") @db.Timestamptz(6) |

Constraints and mappings:

- `@@map("job_runs")`


### ProjectClientShare

DB table: `project_client_shares`

Primary key: `id`

```prisma
model ProjectClientShare {
  id             String            @id @default(uuid()) @db.Uuid
  projectId      String            @map("project_id") @db.Uuid
  orgId          String            @map("org_id") @db.Uuid
  name           String
  tokenHash      String            @unique @map("token_hash")
  tokenPrefix    String            @map("token_prefix")
  status         ClientShareStatus @default(active)
  expiresAt      DateTime?         @map("expires_at") @db.Timestamptz(6)
  revokedAt      DateTime?         @map("revoked_at") @db.Timestamptz(6)
  revokedBy      String?           @map("revoked_by") @db.Uuid
  createdBy      String            @map("created_by") @db.Uuid
  createdAt      DateTime          @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt      DateTime          @updatedAt @map("updated_at") @db.Timestamptz(6)
  lastAccessedAt DateTime?         @map("last_accessed_at") @db.Timestamptz(6)
  configJson     Json?             @map("config_json")
  project        Project           @relation(fields: [projectId], references: [id])
  organization   Organization      @relation(fields: [orgId], references: [id])
  creator        User              @relation("client_share_creator", fields: [createdBy], references: [id])

  @@index([projectId, status])
  @@index([orgId, status])
  @@index([expiresAt])
  @@map("project_client_shares")
}
```

| Prisma field | DB column | Type | Optional | List | Default | DB type | Relation | Attributes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| id | id | String | no | no | @default(uuid()) | @db.Uuid | - | @id @default(uuid()) @db.Uuid |
| projectId | project_id | String | no | no | - | @db.Uuid | - | @map("project_id") @db.Uuid |
| orgId | org_id | String | no | no | - | @db.Uuid | - | @map("org_id") @db.Uuid |
| name | name | String | no | no | - | - | - | - |
| tokenHash | token_hash | String | no | no | - | - | - | @unique @map("token_hash") |
| tokenPrefix | token_prefix | String | no | no | - | - | - | @map("token_prefix") |
| status | status | ClientShareStatus | no | no | @default(active) | - | - | @default(active) |
| expiresAt | expires_at | DateTime? | yes | no | - | @db.Timestamptz(6) | - | @map("expires_at") @db.Timestamptz(6) |
| revokedAt | revoked_at | DateTime? | yes | no | - | @db.Timestamptz(6) | - | @map("revoked_at") @db.Timestamptz(6) |
| revokedBy | revoked_by | String? | yes | no | - | @db.Uuid | - | @map("revoked_by") @db.Uuid |
| createdBy | created_by | String | no | no | - | @db.Uuid | - | @map("created_by") @db.Uuid |
| createdAt | created_at | DateTime | no | no | @default(now()) | @db.Timestamptz(6) | - | @default(now()) @map("created_at") @db.Timestamptz(6) |
| updatedAt | updated_at | DateTime | no | no | - | @db.Timestamptz(6) | - | @updatedAt @map("updated_at") @db.Timestamptz(6) |
| lastAccessedAt | last_accessed_at | DateTime? | yes | no | - | @db.Timestamptz(6) | - | @map("last_accessed_at") @db.Timestamptz(6) |
| configJson | config_json | Json? | yes | no | - | - | - | @map("config_json") |
| project | project | Project | no | no | - | - | @relation(fields: [projectId], references: [id]) | @relation(fields: [projectId], references: [id]) |
| organization | organization | Organization | no | no | - | - | @relation(fields: [orgId], references: [id]) | @relation(fields: [orgId], references: [id]) |
| creator | creator | User | no | no | - | - | @relation("client_share_creator", fields: [createdBy], references: [id]) | @relation("client_share_creator", fields: [createdBy], references: [id]) |

Constraints and mappings:

- `@@index([projectId, status])`
- `@@index([orgId, status])`
- `@@index([expiresAt])`
- `@@map("project_client_shares")`


## 3. Prisma Enums

Every enum block below is copied exactly from `prisma/schema.prisma`.


### GlobalRole

Values: `owner`, `admin`, `member`

```prisma
enum GlobalRole {
  owner
  admin
  member
}
```


### WorkspaceRoleDefault

Values: `manager`, `dev`, `client`

```prisma
enum WorkspaceRoleDefault {
  manager
  dev
  client
}
```


### ProjectStatus

Values: `active`, `paused`, `archived`

```prisma
enum ProjectStatus {
  active
  paused
  archived
}
```


### ProjectRole

Values: `manager`, `dev`, `client`

```prisma
enum ProjectRole {
  manager
  dev
  client
}
```


### ProjectResponsibilityArea

Values: `frontend`, `backend`, `api`, `ai`, `design`, `qa`, `docs`, `devops`, `product`, `other`

```prisma
enum ProjectResponsibilityArea {
  frontend
  backend
  api
  ai
  design
  qa
  docs
  devops
  product
  other
}
```


### ProjectResponsibilityStatus

Values: `open`, `in_progress`, `done`, `blocked`

```prisma
enum ProjectResponsibilityStatus {
  open
  in_progress
  done
  blocked
}
```


### ProjectResponsibilitySource

Values: `manual`, `socrates`

```prisma
enum ProjectResponsibilitySource {
  manual
  socrates
}
```


### ProjectContextType

Values: `manual_note`, `decision_note`, `team_note`, `task_note`, `chat_export`, `manual_transcript`, `meeting_note`, `chart_caption`, `screenshot_caption`, `generated_prd`, `generated_srs`, `other`

```prisma
enum ProjectContextType {
  manual_note
  decision_note
  team_note
  task_note
  chat_export
  manual_transcript
  meeting_note
  chart_caption
  screenshot_caption
  generated_prd
  generated_srs
  other
}
```


### ProjectContextImportance

Values: `normal`, `high`

```prisma
enum ProjectContextImportance {
  normal
  high
}
```


### ProjectContextSource

Values: `manual`, `socrates`, `generated`, `imported`

```prisma
enum ProjectContextSource {
  manual
  socrates
  generated
  imported
}
```


### ProjectContextStatus

Values: `active`, `deleted`

```prisma
enum ProjectContextStatus {
  active
  deleted
}
```


### ProjectContextAttachmentKind

Values: `image`, `document`, `text`, `other`

```prisma
enum ProjectContextAttachmentKind {
  image
  document
  text
  other
}
```


### ProjectContextAttachmentStorageStatus

Values: `stored`, `metadata_only`, `failed`

```prisma
enum ProjectContextAttachmentStorageStatus {
  stored
  metadata_only
  failed
}
```


### ProjectDiagramType

Values: `flowchart`, `coding_flow`, `requirement_flow`, `system_process`, `sequence`, `module_dependency`, `architecture`

```prisma
enum ProjectDiagramType {
  flowchart
  coding_flow
  requirement_flow
  system_process
  sequence
  module_dependency
  architecture
}
```


### ProjectDiagramSource

Values: `user_created`, `socrates_generated`

```prisma
enum ProjectDiagramSource {
  user_created
  socrates_generated
}
```


### ProjectDiagramStatus

Values: `active`, `deleted`

```prisma
enum ProjectDiagramStatus {
  active
  deleted
}
```


### DocumentKind

Values: `prd`, `srs`, `meeting_note`, `call_note`, `reference`, `internal_note`, `other`

```prisma
enum DocumentKind {
  prd
  srs
  meeting_note
  call_note
  reference
  internal_note
  other
}
```


### ProjectLiveDocSourceKind

Values: `uploaded_prd`, `uploaded_srs`, `generated_prd`, `generated_srs`

```prisma
enum ProjectLiveDocSourceKind {
  uploaded_prd
  uploaded_srs
  generated_prd
  generated_srs
}
```


### DocumentVisibility

Values: `internal`, `shared_with_client`

```prisma
enum DocumentVisibility {
  internal
  shared_with_client
}
```


### DocumentVersionStatus

Values: `pending`, `processing`, `ready`, `partial`, `failed`

```prisma
enum DocumentVersionStatus {
  pending
  processing
  ready
  partial
  failed
}
```


### ArtifactType

Values: `source_package`, `clarified_brief`, `brain_graph`, `product_brain`, `live_doc`, `dashboard_snapshot`, `engineering_requirements`

```prisma
enum ArtifactType {
  source_package
  clarified_brief
  brain_graph
  product_brain
  live_doc
  dashboard_snapshot
  engineering_requirements
}
```


### ArtifactStatus

Values: `draft`, `accepted`, `superseded`, `failed`

```prisma
enum ArtifactStatus {
  draft
  accepted
  superseded
  failed
}
```


### BrainNodeType

Values: `module`, `flow`, `constraint`, `integration`, `decision`, `unknown`, `source_cluster`

```prisma
enum BrainNodeType {
  module
  flow
  constraint
  integration
  decision
  unknown
  source_cluster
}
```


### BrainNodeStatus

Values: `active`, `unresolved`, `changed`, `deprecated`

```prisma
enum BrainNodeStatus {
  active
  unresolved
  changed
  deprecated
}
```


### BrainNodePriority

Values: `high`, `medium`, `low`

```prisma
enum BrainNodePriority {
  high
  medium
  low
}
```


### BrainEdgeType

Values: `depends_on`, `relates_to`, `changed_by`, `supported_by`, `references`

```prisma
enum BrainEdgeType {
  depends_on
  relates_to
  changed_by
  supported_by
  references
}
```


### BrainSectionRelationship

Values: `supports`, `defines`, `changes`, `clarifies`, `contradicts`

```prisma
enum BrainSectionRelationship {
  supports
  defines
  changes
  clarifies
  contradicts
}
```


### ProposalType

Values: `requirement_change`, `decision_change`, `clarification`, `contradiction_resolution`

```prisma
enum ProposalType {
  requirement_change
  decision_change
  clarification
  contradiction_resolution
}
```


### ProposalStatus

Values: `detected`, `needs_review`, `accepted`, `rejected`, `superseded`

```prisma
enum ProposalStatus {
  detected
  needs_review
  accepted
  rejected
  superseded
}
```


### ChangeLinkType

Values: `message`, `thread`, `document_section`, `brain_node`

```prisma
enum ChangeLinkType {
  message
  thread
  document_section
  brain_node
}
```


### ChangeRelationship

Values: `source`, `affected`, `evidence`

```prisma
enum ChangeRelationship {
  source
  affected
  evidence
}
```


### DecisionStatus

Values: `open`, `accepted`, `rejected`, `superseded`

```prisma
enum DecisionStatus {
  open
  accepted
  rejected
  superseded
}
```


### CommunicationProvider

Values: `manual_import`, `slack`, `gmail`, `outlook`, `microsoft_teams`, `whatsapp_business`, `fireflies_ai`, `clickup`, `granola`

```prisma
enum CommunicationProvider {
  manual_import
  slack
  gmail
  outlook
  microsoft_teams
  whatsapp_business
  fireflies_ai
  clickup
  granola
}
```


### CommunicationConnectorStatus

Values: `pending_auth`, `connected`, `syncing`, `error`, `revoked`

```prisma
enum CommunicationConnectorStatus {
  pending_auth
  connected
  syncing
  error
  revoked
}
```


### CommunicationSyncType

Values: `manual`, `webhook`, `backfill`, `incremental`

```prisma
enum CommunicationSyncType {
  manual
  webhook
  backfill
  incremental
}
```


### CommunicationSyncStatus

Values: `queued`, `running`, `completed`, `partial`, `failed`

```prisma
enum CommunicationSyncStatus {
  queued
  running
  completed
  partial
  failed
}
```


### CommunicationMessageType

Values: `user`, `system`, `bot`, `file_share`, `note`, `other`

```prisma
enum CommunicationMessageType {
  user
  system
  bot
  file_share
  note
  other
}
```


### AttachmentStorageStatus

Values: `metadata_only`, `stored`, `extraction_pending`, `extracted`, `failed`

```prisma
enum AttachmentStorageStatus {
  metadata_only
  stored
  extraction_pending
  extracted
  failed
}
```


### WebhookEventStatus

Values: `received`, `ignored_duplicate`, `queued`, `processed`, `failed`

```prisma
enum WebhookEventStatus {
  received
  ignored_duplicate
  queued
  processed
  failed
}
```


### MessageInsightType

Values: `info`, `clarification`, `decision`, `requirement_change`, `contradiction`, `blocker`, `action_needed`, `risk`, `approval`

```prisma
enum MessageInsightType {
  info
  clarification
  decision
  requirement_change
  contradiction
  blocker
  action_needed
  risk
  approval
}
```


### MessageInsightStatus

Values: `detected`, `ignored`, `converted_to_proposal`, `converted_to_decision`, `superseded`

```prisma
enum MessageInsightStatus {
  detected
  ignored
  converted_to_proposal
  converted_to_decision
  superseded
}
```


### JobRunStatus

Values: `pending`, `running`, `completed`, `failed`, `dead`

```prisma
enum JobRunStatus {
  pending
  running
  completed
  failed
  dead
}
```


### SocratesPageContext

Values: `dashboard_general`, `dashboard_project`, `brain_overview`, `brain_graph`, `doc_viewer`, `live_doc`, `coding_requirements`, `client_view`

```prisma
enum SocratesPageContext {
  dashboard_general
  dashboard_project
  brain_overview
  brain_graph
  doc_viewer
  live_doc
  coding_requirements
  client_view
}
```


### SocratesSelectedRefType

Values: `document`, `document_section`, `live_doc_section`, `brain_node`, `change_proposal`, `decision_record`, `dashboard_scope`, `project_diagram`, `coding_requirements`

```prisma
enum SocratesSelectedRefType {
  document
  document_section
  live_doc_section
  brain_node
  change_proposal
  decision_record
  dashboard_scope
  project_diagram
  coding_requirements
}
```


### SocratesMessageRole

Values: `user`, `assistant`

```prisma
enum SocratesMessageRole {
  user
  assistant
}
```


### SocratesResponseStatus

Values: `streaming`, `completed`, `failed`

```prisma
enum SocratesResponseStatus {
  streaming
  completed
  failed
}
```


### SocratesActionStatus

Values: `proposed`, `applying`, `applied`, `rejected`, `failed`

```prisma
enum SocratesActionStatus {
  proposed
  applying
  applied
  rejected
  failed
}
```


### SocratesActionType

Values: `generate_prd`, `generate_srs`, `create_context_note`, `create_diagram`, `embed_diagram_in_live_doc`, `generate_coding_requirements`, `create_responsibility`, `assign_task`, `update_team_member_responsibility`, `create_calendar_event`

```prisma
enum SocratesActionType {
  generate_prd
  generate_srs
  create_context_note
  create_diagram
  embed_diagram_in_live_doc
  generate_coding_requirements
  create_responsibility
  assign_task
  update_team_member_responsibility
  create_calendar_event
}
```


### SocratesCitationType

Values: `live_doc_section`, `document_section`, `document_chunk`, `message`, `brain_node`, `product_brain`, `change_proposal`, `decision_record`, `dashboard_snapshot`, `project_responsibility`, `project_context`, `project_diagram`, `coding_requirements`, `agent_run`, `agent_quality_review`, `agent_markdown_file`, `agent_markdown_file_version`, `agent_markdown_quality_report`, `agent_markdown_drift_report`, `agent_markdown_sync_run`

```prisma
enum SocratesCitationType {
  live_doc_section
  document_section
  document_chunk
  message
  brain_node
  product_brain
  change_proposal
  decision_record
  dashboard_snapshot
  project_responsibility
  project_context
  project_diagram
  coding_requirements
  agent_run
  agent_quality_review
  agent_markdown_file
  agent_markdown_file_version
  agent_markdown_quality_report
  agent_markdown_drift_report
  agent_markdown_sync_run
}
```


### SocratesOpenTargetType

Values: `live_doc_section`, `document_section`, `message`, `thread`, `brain_node`, `change_proposal`, `decision_record`, `dashboard_filter`, `project_responsibility`, `project_context`, `project_diagram`, `coding_requirements`, `project_event`, `agent_run`, `agent_quality_review`, `agent_markdown_file`, `agent_markdown_file_version`, `agent_markdown_quality_report`, `agent_markdown_drift_report`, `agent_markdown_sync_run`

```prisma
enum SocratesOpenTargetType {
  live_doc_section
  document_section
  message
  thread
  brain_node
  change_proposal
  decision_record
  dashboard_filter
  project_responsibility
  project_context
  project_diagram
  coding_requirements
  project_event
  agent_run
  agent_quality_review
  agent_markdown_file
  agent_markdown_file_version
  agent_markdown_quality_report
  agent_markdown_drift_report
  agent_markdown_sync_run
}
```


### DashboardSnapshotScope

Values: `general`, `project`

```prisma
enum DashboardSnapshotScope {
  general
  project
}
```


### ProjectEventType

Values: `standup`, `review`, `client`, `meeting`, `milestone`, `demo`, `other`

```prisma
enum ProjectEventType {
  standup
  review
  client
  meeting
  milestone
  demo
  other
}
```


### ProjectEventSource

Values: `manual`, `imported`, `generated`

```prisma
enum ProjectEventSource {
  manual
  imported
  generated
}
```


### DeadlineStatus

Values: `on_track`, `at_risk`, `critical`, `completed`

```prisma
enum DeadlineStatus {
  on_track
  at_risk
  critical
  completed
}
```


### BillingType

Values: `monthly`, `annual`, `per_transaction`, `one_time`, `usage_based`

```prisma
enum BillingType {
  monthly
  annual
  per_transaction
  one_time
  usage_based
}
```


### SubscriptionStatus

Values: `active`, `paused`, `cancelled`

```prisma
enum SubscriptionStatus {
  active
  paused
  cancelled
}
```


### EventRecurrenceFrequency

Values: `daily`, `weekly`, `monthly`, `yearly`

```prisma
enum EventRecurrenceFrequency {
  daily
  weekly
  monthly
  yearly
}
```


### EventRecurrenceStatus

Values: `active`, `paused`, `ended`

```prisma
enum EventRecurrenceStatus {
  active
  paused
  ended
}
```


### ProjectCalendarProvider

Values: `google_calendar`, `outlook_calendar`

```prisma
enum ProjectCalendarProvider {
  google_calendar
  outlook_calendar
}
```


### CalendarConnectionStatus

Values: `pending_auth`, `connected`, `syncing`, `error`, `revoked`

```prisma
enum CalendarConnectionStatus {
  pending_auth
  connected
  syncing
  error
  revoked
}
```


### CalendarSyncType

Values: `manual`, `backfill`, `incremental`

```prisma
enum CalendarSyncType {
  manual
  backfill
  incremental
}
```


### CalendarSyncStatus

Values: `queued`, `running`, `completed`, `partial`, `failed`

```prisma
enum CalendarSyncStatus {
  queued
  running
  completed
  partial
  failed
}
```


### CostEntryCategory

Values: `infrastructure`, `software`, `contractor`, `tools`, `cloud`, `communication`, `design`, `misc`

```prisma
enum CostEntryCategory {
  infrastructure
  software
  contractor
  tools
  cloud
  communication
  design
  misc
}
```


### LiveDocDraftStatus

Values: `draft`, `needs_review`, `accepted`, `rejected`, `superseded`, `withdrawn`

```prisma
enum LiveDocDraftStatus {
  draft
  needs_review
  accepted
  rejected
  superseded
  withdrawn
}
```


### LiveDocCommentType

Values: `review`, `system`

```prisma
enum LiveDocCommentType {
  review
  system
}
```


### LiveDocRevisionEventType

Values: `draft_created`, `draft_updated`, `proposal_created`, `proposal_accepted`, `proposal_rejected`, `published_refresh`

```prisma
enum LiveDocRevisionEventType {
  draft_created
  draft_updated
  proposal_created
  proposal_accepted
  proposal_rejected
  published_refresh
}
```


### AgentContextPackStatus

Values: `active`, `archived`, `deleted`, `failed`

```prisma
enum AgentContextPackStatus {
  active
  archived
  deleted
  failed
}
```


### AgentContextPackTaskType

Values: `implementation`, `review`, `test_writing`, `planning`, `debugging`, `documentation`, `handoff`, `other`

```prisma
enum AgentContextPackTaskType {
  implementation
  review
  test_writing
  planning
  debugging
  documentation
  handoff
  other
}
```


### AgentContextPackSourceMode

Values: `task_prompt`, `product_brain_node`, `product_brain_area`, `live_doc_section`, `coding_requirement`, `diagram`, `document_section`, `manual_context`, `responsibility_or_task`, `other`

```prisma
enum AgentContextPackSourceMode {
  task_prompt
  product_brain_node
  product_brain_area
  live_doc_section
  coding_requirement
  diagram
  document_section
  manual_context
  responsibility_or_task
  other
}
```


### AgentContextPackBudgetPreset

Values: `compact`, `normal`, `detailed`

```prisma
enum AgentContextPackBudgetPreset {
  compact
  normal
  detailed
}
```


### AgentContextPackVisibility

Values: `internal`, `redacted`

```prisma
enum AgentContextPackVisibility {
  internal
  redacted
}
```


### AgentContextEvidenceStatus

Values: `original_source`, `current_accepted_truth`, `accepted_change`, `accepted_decision`, `communication_evidence`, `transcript_evidence`, `manual_context`, `derived_artifact`, `diagram`, `coding_requirement`, `responsibility_task`, `dashboard_signal`, `pending_suggestion`, `limitation`

```prisma
enum AgentContextEvidenceStatus {
  original_source
  current_accepted_truth
  accepted_change
  accepted_decision
  communication_evidence
  transcript_evidence
  manual_context
  derived_artifact
  diagram
  coding_requirement
  responsibility_task
  dashboard_signal
  pending_suggestion
  limitation
}
```


### AgentMarkdownBranchProfile

Values: `main`, `mvp_v0`, `custom`

```prisma
enum AgentMarkdownBranchProfile {
  main
  mvp_v0 @map("mvp-v0")
  custom
}
```


### AgentMarkdownFileSetStatus

Values: `active`, `archived`

```prisma
enum AgentMarkdownFileSetStatus {
  active
  archived
}
```


### AgentMarkdownFileKind

Values: `agents`, `root_context`, `product_brain`, `coding_requirements`, `open_questions`, `agent_memory`, `drift_and_review`, `custom`

```prisma
enum AgentMarkdownFileKind {
  agents
  root_context
  product_brain
  coding_requirements
  open_questions
  agent_memory
  drift_and_review
  custom
}
```


### AgentMarkdownFileStatus

Values: `active`, `current`, `stale`, `generation_failed`, `sync_pending`, `sync_failed`, `manual_conflict`, `archived`

```prisma
enum AgentMarkdownFileStatus {
  active
  current
  stale
  generation_failed
  sync_pending
  sync_failed
  manual_conflict
  archived
}
```


### AgentMarkdownFileVersionStatus

Values: `generated`, `archived`

```prisma
enum AgentMarkdownFileVersionStatus {
  generated
  archived
}
```


### AgentMarkdownSyncMode

Values: `preview`, `generate`, `refresh`, `diff`, `download`, `manifest`, `local_cli`, `mcp_read`, `github_pr`, `github_branch`, `quality`, `drift`, `release_gate`, `future_download`, `future_local_cli`, `future_github_pr`

```prisma
enum AgentMarkdownSyncMode {
  preview
  generate
  refresh
  diff
  download
  manifest
  local_cli
  mcp_read
  github_pr
  github_branch
  quality
  drift
  release_gate
  future_download
  future_local_cli
  future_github_pr
}
```


### AgentMarkdownSyncStatus

Values: `running`, `completed`, `completed_with_warnings`, `failed`

```prisma
enum AgentMarkdownSyncStatus {
  running
  completed
  completed_with_warnings
  failed
}
```


### AgentMarkdownQualityLabel

Values: `excellent`, `good`, `usable_with_warnings`, `needs_improvement`, `unsafe_or_blocked`

```prisma
enum AgentMarkdownQualityLabel {
  excellent
  good
  usable_with_warnings
  needs_improvement
  unsafe_or_blocked
}
```


### AgentMarkdownDriftSeverity

Values: `info`, `low`, `medium`, `high`, `critical`

```prisma
enum AgentMarkdownDriftSeverity {
  info
  low
  medium
  high
  critical
}
```


### GitHubIntegrationStatus

Values: `pending`, `active`, `archived`, `suspended`, `revoked`, `failed`

```prisma
enum GitHubIntegrationStatus {
  pending
  active
  archived
  suspended
  revoked
  failed
}
```


### GitHubUserLinkStatus

Values: `active`, `revoked`

```prisma
enum GitHubUserLinkStatus {
  active
  revoked
}
```


### GitHubWebhookEventStatus

Values: `received`, `ignored`, `queued`, `processed`, `failed`, `duplicate`, `unauthorized`, `invalid_signature`

```prisma
enum GitHubWebhookEventStatus {
  received
  ignored
  queued
  processed
  failed
  duplicate
  unauthorized
  invalid_signature
}
```


### GitHubSyncRunStatus

Values: `queued`, `running`, `completed`, `completed_with_warnings`, `failed`, `canceled`

```prisma
enum GitHubSyncRunStatus {
  queued
  running
  completed
  completed_with_warnings
  failed
  canceled
}
```


### GitHubEvidenceType

Values: `github_repository`, `github_branch`, `github_pull_request`, `github_pull_request_file`, `github_commit`, `github_commit_file`, `github_review`, `github_review_comment`, `github_issue_comment`, `github_check_run`, `github_deployment`, `github_deployment_status`, `github_workflow_run`

```prisma
enum GitHubEvidenceType {
  github_repository
  github_branch
  github_pull_request
  github_pull_request_file
  github_commit
  github_commit_file
  github_review
  github_review_comment
  github_issue_comment
  github_check_run
  github_deployment
  github_deployment_status
  github_workflow_run
}
```


### GitHubEvidenceStatus

Values: `active`, `archived`, `deleted`, `unknown`

```prisma
enum GitHubEvidenceStatus {
  active
  archived
  deleted
  unknown
}
```


### AgentRunStatus

Values: `planned`, `context_generated`, `sent_to_agent`, `running`, `completed`, `human_reviewed`, `accepted`, `rejected`, `needs_follow_up`, `failed`, `archived`, `deleted`

```prisma
enum AgentRunStatus {
  planned
  context_generated
  sent_to_agent
  running
  completed
  human_reviewed
  accepted
  rejected
  needs_follow_up
  failed
  archived
  deleted
}
```


### AgentRunTaskType

Values: `implementation`, `review`, `test_writing`, `planning`, `debugging`, `documentation`, `refactor`, `handoff`, `research`, `other`

```prisma
enum AgentRunTaskType {
  implementation
  review
  test_writing
  planning
  debugging
  documentation
  refactor
  handoff
  research
  other
}
```


### AgentRunPromptSource

Values: `context_pack`, `export`, `manually_pasted`, `external`

```prisma
enum AgentRunPromptSource {
  context_pack
  export
  manually_pasted
  external
}
```


### AgentRunReviewResult

Values: `unreviewed`, `accepted`, `rejected`, `needs_follow_up`, `failed`

```prisma
enum AgentRunReviewResult {
  unreviewed
  accepted
  rejected
  needs_follow_up
  failed
}
```


### McpTokenMode

Values: `local_dev`, `team_internal`, `client_safe_future`

```prisma
enum McpTokenMode {
  local_dev
  team_internal
  client_safe_future
}
```


### McpTokenStatus

Values: `active`, `revoked`, `expired`

```prisma
enum McpTokenStatus {
  active
  revoked
  expired
}
```


### AgentQualityReviewStatus

Values: `queued`, `running`, `completed`, `completed_with_warnings`, `failed`, `archived`

```prisma
enum AgentQualityReviewStatus {
  queued
  running
  completed
  completed_with_warnings
  failed
  archived
}
```


### AgentQualityReviewType

Values: `context_pack_quality`, `agent_run_review`

```prisma
enum AgentQualityReviewType {
  context_pack_quality
  agent_run_review
}
```


### AgentQualityScoreLabel

Values: `excellent`, `good`, `usable_with_warnings`, `needs_improvement`, `unsafe_or_blocked`

```prisma
enum AgentQualityScoreLabel {
  excellent
  good
  usable_with_warnings
  needs_improvement
  unsafe_or_blocked
}
```


### AgentQualityRecommendation

Values: `looks_aligned`, `aligned_with_warnings`, `needs_human_review`, `needs_follow_up`, `possible_drift`, `blocked_by_missing_evidence`, `unsafe_or_noncompliant`

```prisma
enum AgentQualityRecommendation {
  looks_aligned
  aligned_with_warnings
  needs_human_review
  needs_follow_up
  possible_drift
  blocked_by_missing_evidence
  unsafe_or_noncompliant
}
```


### ClientShareStatus

Values: `active`, `revoked`, `expired`

```prisma
enum ClientShareStatus {
  active
  revoked
  expired
}
```


## 4. Database Table And Column Mapping

| Prisma model | DB table | Mapped field count | Relation field count |
| --- | --- | --- | --- |
| Organization | organizations | 2 | 38 |
| User | users | 9 | 49 |
| RefreshToken | refresh_tokens | 6 | 2 |
| Project | projects | 5 | 59 |
| ProjectMember | project_members | 14 | 4 |
| ProjectResponsibility | project_responsibilities | 8 | 5 |
| ProjectContextEntry | project_context_entries | 13 | 8 |
| ProjectContextChunk | project_context_chunks | 11 | 3 |
| ProjectContextAttachment | project_context_attachments | 15 | 4 |
| ProjectDiagram | project_diagrams | 14 | 8 |
| LiveDocSectionDiagram | live_doc_section_diagrams | 7 | 4 |
| ProjectCodingRequirements | project_coding_requirements | 7 | 5 |
| Document | documents | 5 | 4 |
| DocumentVersion | document_versions | 13 | 6 |
| DocumentSection | document_sections | 16 | 4 |
| DocumentChunk | document_chunks | 11 | 3 |
| ProjectLiveDocSource | project_live_doc_sources | 8 | 5 |
| ArtifactVersion | artifact_versions | 10 | 12 |
| BrainNode | brain_nodes | 6 | 5 |
| BrainEdge | brain_edges | 7 | 4 |
| BrainSectionLink | brain_section_links | 5 | 4 |
| SpecChangeProposal | spec_change_proposals | 13 | 9 |
| SpecChangeLink | spec_change_links | 5 | 2 |
| DecisionRecord | decision_records | 6 | 6 |
| CommunicationThread | communication_threads | 11 | 6 |
| CommunicationMessage | communication_messages | 18 | 9 |
| CommunicationMessageRevision | communication_message_revisions | 10 | 3 |
| CommunicationAttachment | communication_attachments | 12 | 3 |
| CommunicationMessageChunk | communication_message_chunks | 10 | 4 |
| CommunicationConnector | communication_connectors | 10 | 11 |
| CommunicationSyncRun | communication_sync_runs | 10 | 2 |
| OAuthState | oauth_states | 8 | 3 |
| ProviderWebhookEvent | provider_webhook_events | 8 | 2 |
| MessageInsight | message_insights | 21 | 6 |
| ThreadInsight | thread_insights | 21 | 5 |
| AuditEvent | audit_events | 8 | 3 |
| SocratesSession | socrates_sessions | 8 | 5 |
| SocratesMessage | socrates_messages | 4 | 4 |
| SocratesCitation | socrates_citations | 7 | 1 |
| SocratesOpenTarget | socrates_open_targets | 5 | 1 |
| SocratesSuggestion | socrates_suggestions | 5 | 1 |
| SocratesAction | socrates_actions | 15 | 7 |
| DashboardSnapshot | dashboard_snapshots | 4 | 2 |
| ProjectEvent | project_events | 15 | 4 |
| ProjectEventSeries | project_event_series | 12 | 4 |
| ProjectCalendarConnection | project_calendar_connections | 11 | 4 |
| ProjectCalendarSyncRun | project_calendar_sync_runs | 11 | 3 |
| ProjectCostEntry | project_cost_entries | 6 | 3 |
| ProjectDeadline | project_deadlines | 9 | 3 |
| ProjectFinancialSummary | project_financial_summaries | 7 | 3 |
| ProjectSubscription | project_subscriptions | 8 | 3 |
| LiveDocSectionDraft | live_doc_section_drafts | 14 | 6 |
| LiveDocComment | live_doc_comments | 9 | 3 |
| LiveDocSectionRevision | live_doc_section_revisions | 16 | 5 |
| AgentContextPack | agent_context_packs | 33 | 1 |
| AgentContextPackSource | agent_context_pack_sources | 13 | 1 |
| AgentRun | agent_runs | 48 | 0 |
| McpToken | mcp_tokens | 15 | 0 |
| AgentQualityReview | agent_quality_reviews | 40 | 0 |
| AgentMarkdownFileSet | agent_markdown_file_sets | 14 | 5 |
| AgentMarkdownFile | agent_markdown_files | 13 | 2 |
| AgentMarkdownFileVersion | agent_markdown_file_versions | 23 | 2 |
| AgentMarkdownSyncRun | agent_markdown_sync_runs | 11 | 1 |
| AgentMarkdownFileQualityReport | agent_markdown_file_quality_reports | 17 | 1 |
| AgentMarkdownFileDriftReport | agent_markdown_file_drift_reports | 14 | 1 |
| GitHubInstallation | github_installations | 13 | 6 |
| GitHubRepository | github_repositories | 10 | 5 |
| GitHubRepositoryProjectLink | github_repository_project_links | 10 | 9 |
| GitHubUserLink | github_user_links | 11 | 2 |
| GitHubWebhookEvent | github_webhook_events | 12 | 4 |
| GitHubSyncRun | github_sync_runs | 13 | 5 |
| GitHubEngineeringEvidence | github_engineering_evidence | 22 | 6 |
| EngineeringEvidenceItem | engineering_evidence_items | 26 | 4 |
| EngineeringEvidenceRefreshRun | engineering_evidence_refresh_runs | 11 | 2 |
| EngineeringEvidenceManualEntry | engineering_evidence_manual_entries | 12 | 3 |
| FdeReadinessRun | fde_readiness_runs | 11 | 3 |
| FdeReadinessFinding | fde_readiness_findings | 24 | 3 |
| FdeRationaleTrace | fde_rationale_traces | 15 | 4 |
| FdeRationaleTraceHop | fde_rationale_trace_hops | 13 | 1 |
| FdeDecisionEngineeringLink | fde_decision_engineering_links | 15 | 4 |
| JobRun | job_runs | 9 | 0 |
| ProjectClientShare | project_client_shares | 12 | 3 |


## 5. Database Indexes, Uniques, FKs, Cascade Behavior

Model-level indexes and uniques are generated from `@@index`, `@@unique`, and `@@id` lines. Relation fields with `@relation(... onDelete: ...)` define cascade or set-null behavior where present.

| Model | Constraint or mapping |
| --- | --- |
| Organization | @@map("organizations") |
| User | @@unique([orgId, email]) |
| User | @@map("users") |
| RefreshToken | @@map("refresh_tokens") |
| Project | @@unique([orgId, slug]) |
| Project | @@map("projects") |
| ProjectMember | @@unique([projectId, userId]) |
| ProjectMember | @@index([projectId, canApproveTruthChanges, isActive]) |
| ProjectMember | @@map("project_members") |
| ProjectResponsibility | @@index([orgId]) |
| ProjectResponsibility | @@index([projectId, status]) |
| ProjectResponsibility | @@index([projectId, area]) |
| ProjectResponsibility | @@index([projectId, memberId]) |
| ProjectResponsibility | @@index([projectId, createdAt]) |
| ProjectResponsibility | @@map("project_responsibilities") |
| ProjectContextEntry | @@index([orgId]) |
| ProjectContextEntry | @@index([projectId, type]) |
| ProjectContextEntry | @@index([projectId, status]) |
| ProjectContextEntry | @@index([projectId, importance]) |
| ProjectContextEntry | @@index([projectId, sourceDate]) |
| ProjectContextEntry | @@index([projectId, linkedMemberId]) |
| ProjectContextEntry | @@index([projectId, createdAt]) |
| ProjectContextEntry | @@map("project_context_entries") |
| ProjectContextChunk | @@unique([contextEntryId, chunkIndex]) |
| ProjectContextChunk | @@index([projectId]) |
| ProjectContextChunk | @@index([projectId, contextEntryId]) |
| ProjectContextChunk | @@map("project_context_chunks") |
| ProjectContextAttachment | @@index([projectId]) |
| ProjectContextAttachment | @@index([contextEntryId]) |
| ProjectContextAttachment | @@index([projectId, attachmentKind]) |
| ProjectContextAttachment | @@map("project_context_attachments") |
| ProjectDiagram | @@index([orgId]) |
| ProjectDiagram | @@index([projectId, status]) |
| ProjectDiagram | @@index([projectId, diagramType]) |
| ProjectDiagram | @@index([projectId, source]) |
| ProjectDiagram | @@index([projectId, createdAt]) |
| ProjectDiagram | @@map("project_diagrams") |
| LiveDocSectionDiagram | @@unique([projectId, sectionKey, diagramId]) |
| LiveDocSectionDiagram | @@index([projectId, sectionKey]) |
| LiveDocSectionDiagram | @@index([diagramId]) |
| LiveDocSectionDiagram | @@map("live_doc_section_diagrams") |
| ProjectCodingRequirements | @@index([orgId]) |
| ProjectCodingRequirements | @@index([projectId, createdAt]) |
| ProjectCodingRequirements | @@index([projectId, artifactVersionId]) |
| ProjectCodingRequirements | @@index([projectId, mermaidDiagramId]) |
| ProjectCodingRequirements | @@map("project_coding_requirements") |
| Document | @@map("documents") |
| DocumentVersion | @@unique([documentId, checksumSha256]) |
| DocumentVersion | @@index([documentId, createdAt(sort: Desc)]) |
| DocumentVersion | @@index([projectId, status, processedAt(sort: Desc)]) |
| DocumentVersion | @@map("document_versions") |
| DocumentSection | @@unique([documentVersionId, parseRevision, anchorId]) |
| DocumentSection | @@unique([documentVersionId, parseRevision, sectionKey]) |
| DocumentSection | @@index([projectId, anchorId]) |
| DocumentSection | @@index([documentVersionId, parseRevision, orderIndex]) |
| DocumentSection | @@index([projectId, pageNumber, orderIndex]) |
| DocumentSection | @@map("document_sections") |
| DocumentChunk | @@unique([documentVersionId, parseRevision, chunkIndex]) |
| DocumentChunk | @@index([projectId, sectionId]) |
| DocumentChunk | @@index([documentVersionId, parseRevision, sectionId]) |
| DocumentChunk | @@map("document_chunks") |
| ProjectLiveDocSource | @@index([orgId]) |
| ProjectLiveDocSource | @@index([documentId]) |
| ProjectLiveDocSource | @@index([documentVersionId]) |
| ProjectLiveDocSource | @@index([sourceKind]) |
| ProjectLiveDocSource | @@map("project_live_doc_sources") |
| ArtifactVersion | @@unique([projectId, artifactType, versionNumber]) |
| ArtifactVersion | @@map("artifact_versions") |
| BrainNode | @@unique([artifactVersionId, nodeKey]) |
| BrainNode | @@map("brain_nodes") |
| BrainEdge | @@unique([artifactVersionId, fromNodeId, toNodeId, edgeType]) |
| BrainEdge | @@map("brain_edges") |
| BrainSectionLink | @@unique([artifactVersionId, brainNodeId, documentSectionId, relationship]) |
| BrainSectionLink | @@map("brain_section_links") |
| SpecChangeProposal | @@map("spec_change_proposals") |
| SpecChangeLink | @@unique([specChangeProposalId, linkType, linkRefId, relationship]) |
| SpecChangeLink | @@index([projectId, linkType, linkRefId]) |
| SpecChangeLink | @@map("spec_change_links") |
| DecisionRecord | @@map("decision_records") |
| CommunicationThread | @@unique([connectorId, providerThreadId]) |
| CommunicationThread | @@index([projectId, provider, lastMessageAt(sort: Desc)]) |
| CommunicationThread | @@index([connectorId, lastMessageAt(sort: Desc)]) |
| CommunicationThread | @@map("communication_threads") |
| CommunicationMessage | @@unique([connectorId, providerMessageId]) |
| CommunicationMessage | @@index([projectId, provider, sentAt(sort: Desc)]) |
| CommunicationMessage | @@index([threadId, sentAt(sort: Desc)]) |
| CommunicationMessage | @@map("communication_messages") |
| CommunicationMessageRevision | @@unique([messageId, revisionIndex]) |
| CommunicationMessageRevision | @@index([projectId, provider, createdAt(sort: Desc)]) |
| CommunicationMessageRevision | @@index([messageId, createdAt(sort: Desc)]) |
| CommunicationMessageRevision | @@map("communication_message_revisions") |
| CommunicationAttachment | @@unique([messageId, providerAttachmentId]) |
| CommunicationAttachment | @@index([projectId, provider, createdAt(sort: Desc)]) |
| CommunicationAttachment | @@index([messageId]) |
| CommunicationAttachment | @@map("communication_attachments") |
| CommunicationMessageChunk | @@unique([messageId, chunkIndex]) |
| CommunicationMessageChunk | @@index([projectId, provider, threadId]) |
| CommunicationMessageChunk | @@index([messageId]) |
| CommunicationMessageChunk | @@map("communication_message_chunks") |
| CommunicationConnector | @@unique([projectId, provider]) |
| CommunicationConnector | @@index([projectId, status]) |
| CommunicationConnector | @@map("communication_connectors") |
| CommunicationSyncRun | @@index([connectorId, createdAt(sort: Desc)]) |
| CommunicationSyncRun | @@index([projectId, status]) |
| CommunicationSyncRun | @@map("communication_sync_runs") |
| OAuthState | @@index([projectId, provider]) |
| OAuthState | @@index([expiresAt]) |
| OAuthState | @@map("oauth_states") |
| ProviderWebhookEvent | @@unique([provider, providerEventId]) |
| ProviderWebhookEvent | @@index([provider, receivedAt(sort: Desc)]) |
| ProviderWebhookEvent | @@index([projectId, status]) |
| ProviderWebhookEvent | @@map("provider_webhook_events") |
| MessageInsight | @@unique([messageId, bodyHash]) |
| MessageInsight | @@index([projectId, insightType, status]) |
| MessageInsight | @@index([projectId, status, createdAt(sort: Desc)]) |
| MessageInsight | @@index([threadId, createdAt(sort: Desc)]) |
| MessageInsight | @@map("message_insights") |
| ThreadInsight | @@unique([threadId, threadStateHash]) |
| ThreadInsight | @@index([projectId, insightType, status]) |
| ThreadInsight | @@index([projectId, status, createdAt(sort: Desc)]) |
| ThreadInsight | @@index([threadId, createdAt(sort: Desc)]) |
| ThreadInsight | @@map("thread_insights") |
| AuditEvent | @@index([projectId, createdAt(sort: Desc)]) |
| AuditEvent | @@index([orgId, createdAt(sort: Desc)]) |
| AuditEvent | @@index([actorUserId, createdAt(sort: Desc)]) |
| AuditEvent | @@index([orgId, eventType, createdAt(sort: Desc)]) |
| AuditEvent | @@map("audit_events") |
| SocratesSession | @@index([projectId, pageContext]) |
| SocratesSession | @@map("socrates_sessions") |
| SocratesMessage | @@index([sessionId]) |
| SocratesMessage | @@index([sessionId, createdAt(sort: Desc)]) |
| SocratesMessage | @@map("socrates_messages") |
| SocratesCitation | @@index([assistantMessageId]) |
| SocratesCitation | @@index([projectId, citationType, refId]) |
| SocratesCitation | @@map("socrates_citations") |
| SocratesOpenTarget | @@index([assistantMessageId]) |
| SocratesOpenTarget | @@map("socrates_open_targets") |
| SocratesSuggestion | @@index([sessionId, pageContext]) |
| SocratesSuggestion | @@index([sessionId, pageContext, expiresAt(sort: Desc)]) |
| SocratesSuggestion | @@map("socrates_suggestions") |
| SocratesAction | @@index([orgId]) |
| SocratesAction | @@index([projectId, status]) |
| SocratesAction | @@index([projectId, actionType]) |
| SocratesAction | @@index([projectId, sessionId]) |
| SocratesAction | @@index([projectId, createdAt(sort: Desc)]) |
| SocratesAction | @@map("socrates_actions") |
| DashboardSnapshot | @@index([orgId, scope, computedAt(sort: Desc)]) |
| DashboardSnapshot | @@index([projectId, scope, computedAt(sort: Desc)]) |
| DashboardSnapshot | @@map("dashboard_snapshots") |
| ProjectEvent | @@index([projectId, startsAt(sort: Asc)]) |
| ProjectEvent | @@index([orgId, startsAt(sort: Asc)]) |
| ProjectEvent | @@index([projectId, eventType, startsAt(sort: Asc)]) |
| ProjectEvent | @@index([seriesId]) |
| ProjectEvent | @@map("project_events") |
| ProjectEventSeries | @@index([projectId, status]) |
| ProjectEventSeries | @@index([projectId, startDate(sort: Asc)]) |
| ProjectEventSeries | @@index([orgId, startDate(sort: Asc)]) |
| ProjectEventSeries | @@map("project_event_series") |
| ProjectCalendarConnection | @@index([projectId, provider]) |
| ProjectCalendarConnection | @@index([projectId, status]) |
| ProjectCalendarConnection | @@map("project_calendar_connections") |
| ProjectCalendarSyncRun | @@index([connectionId, createdAt(sort: Desc)]) |
| ProjectCalendarSyncRun | @@index([projectId, status]) |
| ProjectCalendarSyncRun | @@map("project_calendar_sync_runs") |
| ProjectCostEntry | @@index([projectId, occurredAt(sort: Desc)]) |
| ProjectCostEntry | @@index([projectId, category, occurredAt(sort: Desc)]) |
| ProjectCostEntry | @@index([orgId, occurredAt(sort: Desc)]) |
| ProjectCostEntry | @@map("project_cost_entries") |
| ProjectDeadline | @@index([projectId, dueAt(sort: Asc)]) |
| ProjectDeadline | @@index([orgId, dueAt(sort: Asc)]) |
| ProjectDeadline | @@index([projectId, status, dueAt(sort: Asc)]) |
| ProjectDeadline | @@map("project_deadlines") |
| ProjectFinancialSummary | @@index([orgId, projectId]) |
| ProjectFinancialSummary | @@map("project_financial_summaries") |
| ProjectSubscription | @@index([projectId, status]) |
| ProjectSubscription | @@index([projectId, billingType]) |
| ProjectSubscription | @@index([projectId, name]) |
| ProjectSubscription | @@map("project_subscriptions") |
| LiveDocSectionDraft | @@unique([projectId, sectionKey]) |
| LiveDocSectionDraft | @@index([projectId, status, updatedAt(sort: Desc)]) |
| LiveDocSectionDraft | @@index([artifactVersionId, sectionKey]) |
| LiveDocSectionDraft | @@index([projectId, documentSectionId]) |
| LiveDocSectionDraft | @@map("live_doc_section_drafts") |
| LiveDocComment | @@index([projectId, sectionKey, createdAt(sort: Desc)]) |
| LiveDocComment | @@index([draftId, createdAt(sort: Desc)]) |
| LiveDocComment | @@map("live_doc_comments") |
| LiveDocSectionRevision | @@index([projectId, sectionKey, createdAt(sort: Desc)]) |
| LiveDocSectionRevision | @@index([proposalId, createdAt(sort: Desc)]) |
| LiveDocSectionRevision | @@index([draftId, createdAt(sort: Desc)]) |
| LiveDocSectionRevision | @@index([projectId, documentSectionId]) |
| LiveDocSectionRevision | @@map("live_doc_section_revisions") |
| AgentContextPack | @@index([orgId, projectId, status, updatedAt]) |
| AgentContextPack | @@index([projectId, createdAt]) |
| AgentContextPack | @@map("agent_context_packs") |
| AgentContextPackSource | @@index([orgId, projectId]) |
| AgentContextPackSource | @@index([packId, sortOrder]) |
| AgentContextPackSource | @@index([projectId, sourceRefType, sourceRefId]) |
| AgentContextPackSource | @@map("agent_context_pack_sources") |
| AgentRun | @@index([orgId, projectId, status, updatedAt]) |
| AgentRun | @@index([projectId, contextPackId, createdAt]) |
| AgentRun | @@index([projectId, provider, createdAt]) |
| AgentRun | @@index([projectId, taskType, createdAt]) |
| AgentRun | @@index([projectId, humanReviewResult, reviewedAt]) |
| AgentRun | @@index([projectId, branchName]) |
| AgentRun | @@map("agent_runs") |
| McpToken | @@index([orgId, createdByUserId, status, createdAt]) |
| McpToken | @@index([tokenPrefix]) |
| McpToken | @@index([status, expiresAt]) |
| McpToken | @@map("mcp_tokens") |
| AgentQualityReview | @@index([orgId, projectId, reviewType, status, createdAt]) |
| AgentQualityReview | @@index([projectId, contextPackId, reviewType, createdAt]) |
| AgentQualityReview | @@index([projectId, agentRunId, reviewType, createdAt]) |
| AgentQualityReview | @@index([projectId, scoreLabel, createdAt]) |
| AgentQualityReview | @@index([projectId, needsFollowUp, createdAt]) |
| AgentQualityReview | @@map("agent_quality_reviews") |
| AgentMarkdownFileSet | @@index([orgId, projectId, status, updatedAt], map: "amfs_org_project_status_updated_idx") |
| AgentMarkdownFileSet | @@index([projectId, branchProfile, targetBranch], map: "amfs_project_profile_branch_idx") |
| AgentMarkdownFileSet | @@map("agent_markdown_file_sets") |
| AgentMarkdownFile | @@unique([fileSetId, filePath], map: "amf_file_set_path_key") |
| AgentMarkdownFile | @@index([orgId, projectId, status], map: "amf_org_project_status_idx") |
| AgentMarkdownFile | @@index([projectId, fileKind], map: "amf_project_kind_idx") |
| AgentMarkdownFile | @@map("agent_markdown_files") |
| AgentMarkdownFileVersion | @@unique([fileId, versionNumber], map: "amfv_file_version_key") |
| AgentMarkdownFileVersion | @@index([orgId, projectId, generatedAt], map: "amfv_org_project_generated_idx") |
| AgentMarkdownFileVersion | @@index([projectId, fileSetId, generatedAt], map: "amfv_project_set_generated_idx") |
| AgentMarkdownFileVersion | @@index([projectId, contentHash], map: "amfv_project_hash_idx") |
| AgentMarkdownFileVersion | @@map("agent_markdown_file_versions") |
| AgentMarkdownSyncRun | @@index([orgId, projectId, status, createdAt], map: "amsr_org_project_status_created_idx") |
| AgentMarkdownSyncRun | @@index([projectId, fileSetId, createdAt], map: "amsr_project_set_created_idx") |
| AgentMarkdownSyncRun | @@map("agent_markdown_sync_runs") |
| AgentMarkdownFileQualityReport | @@index([orgId, projectId, scoreLabel, createdAt], map: "amfqr_org_project_label_created_idx") |
| AgentMarkdownFileQualityReport | @@index([projectId, fileSetId, createdAt], map: "amfqr_project_set_created_idx") |
| AgentMarkdownFileQualityReport | @@map("agent_markdown_file_quality_reports") |
| AgentMarkdownFileDriftReport | @@index([orgId, projectId, highestSeverity, createdAt], map: "amfdr_org_project_severity_created_idx") |
| AgentMarkdownFileDriftReport | @@index([projectId, fileSetId, createdAt], map: "amfdr_project_set_created_idx") |
| AgentMarkdownFileDriftReport | @@map("agent_markdown_file_drift_reports") |
| GitHubInstallation | @@unique([orgId, githubInstallationId], map: "github_installations_org_installation_key") |
| GitHubInstallation | @@index([orgId, status, updatedAt], map: "github_installations_org_status_updated_idx") |
| GitHubInstallation | @@map("github_installations") |
| GitHubRepository | @@unique([installationId, githubRepositoryId], map: "github_repositories_installation_repo_key") |
| GitHubRepository | @@index([orgId, owner, name], map: "github_repositories_org_owner_name_idx") |
| GitHubRepository | @@index([orgId, status, updatedAt], map: "github_repositories_org_status_updated_idx") |
| GitHubRepository | @@map("github_repositories") |
| GitHubRepositoryProjectLink | @@unique([projectId, repositoryId], map: "github_repository_project_links_project_repo_key") |
| GitHubRepositoryProjectLink | @@index([orgId, projectId, status], map: "github_repository_project_links_org_project_status_idx") |
| GitHubRepositoryProjectLink | @@index([installationId, repositoryId, status], map: "github_repository_project_links_install_repo_status_idx") |
| GitHubRepositoryProjectLink | @@map("github_repository_project_links") |
| GitHubUserLink | @@unique([orgId, userId, githubUserId], map: "github_user_links_org_user_github_key") |
| GitHubUserLink | @@index([orgId, githubLogin, status], map: "github_user_links_org_login_status_idx") |
| GitHubUserLink | @@map("github_user_links") |
| GitHubWebhookEvent | @@unique([githubDeliveryId, eventType, installationId], map: "github_webhook_events_delivery_event_install_key") |
| GitHubWebhookEvent | @@index([orgId, status, receivedAt], map: "github_webhook_events_org_status_received_idx") |
| GitHubWebhookEvent | @@index([repositoryLinkId, eventType, receivedAt], map: "github_webhook_events_link_event_received_idx") |
| GitHubWebhookEvent | @@map("github_webhook_events") |
| GitHubSyncRun | @@index([orgId, projectId, status, createdAt], map: "github_sync_runs_org_project_status_created_idx") |
| GitHubSyncRun | @@index([repositoryLinkId, status, createdAt], map: "github_sync_runs_link_status_created_idx") |
| GitHubSyncRun | @@map("github_sync_runs") |
| GitHubEngineeringEvidence | @@unique([repositoryLinkId, evidenceType, providerId], map: "github_engineering_evidence_link_type_provider_key") |
| GitHubEngineeringEvidence | @@index([orgId, projectId, evidenceType, occurredAt], map: "github_engineering_evidence_org_project_type_time_idx") |
| GitHubEngineeringEvidence | @@index([repositoryLinkId, branch, occurredAt], map: "github_engineering_evidence_link_branch_time_idx") |
| GitHubEngineeringEvidence | @@index([repositoryLinkId, pullRequestNumber, evidenceType], map: "github_engineering_evidence_link_pr_type_idx") |
| GitHubEngineeringEvidence | @@map("github_engineering_evidence") |
| EngineeringEvidenceItem | @@unique([projectId, evidenceKey], map: "engineering_evidence_project_key") |
| EngineeringEvidenceItem | @@index([orgId, projectId, sourceType, sourceSubType, occurredAt], map: "engineering_evidence_org_project_source_time_idx") |
| EngineeringEvidenceItem | @@index([projectId, provider, status, updatedAt], map: "engineering_evidence_project_provider_status_idx") |
| EngineeringEvidenceItem | @@index([projectId, repositoryLinkId, branch, occurredAt], map: "engineering_evidence_project_repo_branch_idx") |
| EngineeringEvidenceItem | @@index([projectId, pullRequestNumber, sourceSubType], map: "engineering_evidence_project_pr_type_idx") |
| EngineeringEvidenceItem | @@index([projectId, filePath], map: "engineering_evidence_project_file_idx") |
| EngineeringEvidenceItem | @@index([projectId, routeMethod, routePath], map: "engineering_evidence_project_route_idx") |
| EngineeringEvidenceItem | @@map("engineering_evidence_items") |
| EngineeringEvidenceRefreshRun | @@index([orgId, projectId, status, createdAt], map: "engineering_evidence_refresh_org_project_status_idx") |
| EngineeringEvidenceRefreshRun | @@map("engineering_evidence_refresh_runs") |
| EngineeringEvidenceManualEntry | @@index([orgId, projectId, entryType, status], map: "engineering_manual_org_project_type_status_idx") |
| EngineeringEvidenceManualEntry | @@index([projectId, targetKind, targetRef], map: "engineering_manual_project_target_idx") |
| EngineeringEvidenceManualEntry | @@map("engineering_evidence_manual_entries") |
| FdeReadinessRun | @@index([orgId, projectId, runType, status, createdAt], map: "fde_readiness_runs_org_project_type_status_idx") |
| FdeReadinessRun | @@map("fde_readiness_runs") |
| FdeReadinessFinding | @@unique([projectId, findingKey], map: "fde_readiness_findings_project_key") |
| FdeReadinessFinding | @@index([orgId, projectId, findingType, status, updatedAt], map: "fde_findings_org_project_type_status_idx") |
| FdeReadinessFinding | @@index([projectId, targetKind, targetRef], map: "fde_findings_project_target_idx") |
| FdeReadinessFinding | @@index([projectId, severity, confidence], map: "fde_findings_project_severity_confidence_idx") |
| FdeReadinessFinding | @@map("fde_readiness_findings") |
| FdeRationaleTrace | @@index([orgId, projectId, anchorType, generatedAt], map: "fde_traces_org_project_anchor_idx") |
| FdeRationaleTrace | @@map("fde_rationale_traces") |
| FdeRationaleTraceHop | @@unique([traceId, hopOrder], map: "fde_trace_hops_trace_order_key") |
| FdeRationaleTraceHop | @@index([projectId, hopType, sourceType], map: "fde_trace_hops_project_type_idx") |
| FdeRationaleTraceHop | @@map("fde_rationale_trace_hops") |
| FdeDecisionEngineeringLink | @@unique([projectId, decisionId, targetType, targetRef, relationshipType], map: "fde_decision_links_project_target_key") |
| FdeDecisionEngineeringLink | @@index([orgId, projectId, targetType, archivedAt], map: "fde_decision_links_org_project_target_idx") |
| FdeDecisionEngineeringLink | @@map("fde_decision_engineering_links") |
| JobRun | @@map("job_runs") |
| ProjectClientShare | @@index([projectId, status]) |
| ProjectClientShare | @@index([orgId, status]) |
| ProjectClientShare | @@index([expiresAt]) |
| ProjectClientShare | @@map("project_client_shares") |


## 6. Migration History

| Migration | SQL file | Bytes |
| --- | --- | --- |
| 0001_init | prisma/migrations/0001_init/migration.sql | 25071 |
| 0002_socrates_and_dashboard | prisma/migrations/0002_socrates_and_dashboard/migration.sql | 4618 |
| 0003_socrates_perf_indexes | prisma/migrations/0003_socrates_perf_indexes/migration.sql | 500 |
| 0004_socrates_hardening | prisma/migrations/0004_socrates_hardening/migration.sql | 865 |
| 0005_communication_embeddings | prisma/migrations/0005_communication_embeddings/migration.sql | 1596 |
| 0006_live_doc_viewer_read_model_indexes | prisma/migrations/0006_live_doc_viewer_read_model_indexes/migration.sql | 1602 |
| 0007_dashboard_snapshot_project_index | prisma/migrations/0007_dashboard_snapshot_project_index/migration.sql | 138 |
| 0008_communication_layer_c1 | prisma/migrations/0008_communication_layer_c1/migration.sql | 15662 |
| 0009_communication_layer_c2 | prisma/migrations/0009_communication_layer_c2/migration.sql | 6018 |
| 0010_client_portal | prisma/migrations/0010_client_portal/migration.sql | 1840 |
| 0011_live_doc_surface | prisma/migrations/0011_live_doc_surface/migration.sql | 6244 |
| 0012_feature7_project_ops | prisma/migrations/0012_feature7_project_ops/migration.sql | 6296 |
| 0013_feature8_project_ops_automation | prisma/migrations/0013_feature8_project_ops_automation/migration.sql | 9282 |
| 0014_part3_socrates_answer_payload | prisma/migrations/0014_part3_socrates_answer_payload/migration.sql | 72 |
| 0015_fireflies_ai_provider | prisma/migrations/0015_fireflies_ai_provider/migration.sql | 75 |
| 0016_enterprise_audit_indexes | prisma/migrations/0016_enterprise_audit_indexes/migration.sql | 488 |
| 0017_mvp_project_responsibilities | prisma/migrations/0017_mvp_project_responsibilities/migration.sql | 2734 |
| 0018_mvp_manual_context | prisma/migrations/0018_mvp_manual_context/migration.sql | 6361 |
| 0019_mvp_image_context_attachments | prisma/migrations/0019_mvp_image_context_attachments/migration.sql | 2292 |
| 0020_mvp_project_diagrams | prisma/migrations/0020_mvp_project_diagrams/migration.sql | 4462 |
| 0021_mvp_coding_requirements | prisma/migrations/0021_mvp_coding_requirements/migration.sql | 2265 |
| 0022_mvp_socrates_actions | prisma/migrations/0022_mvp_socrates_actions/migration.sql | 2790 |
| 0023_mvp_socrates_project_event_open_targets | prisma/migrations/0023_mvp_socrates_project_event_open_targets/migration.sql | 77 |
| 0024_socrates_action_applying_status | prisma/migrations/0024_socrates_action_applying_status/migration.sql | 87 |
| 0025_agent_context_pack_step1 | prisma/migrations/0025_agent_context_pack_step1/migration.sql | 4228 |
| 0026_agent_run_memory_step3 | prisma/migrations/0026_agent_run_memory_step3/migration.sql | 3537 |
| 0027_orchestra_mcp_step4 | prisma/migrations/0027_orchestra_mcp_step4/migration.sql | 1527 |
| 0028_agent_quality_drift_step5 | prisma/migrations/0028_agent_quality_drift_step5/migration.sql | 3583 |
| 0029_product_brain_agent_files_step1 | prisma/migrations/0029_product_brain_agent_files_step1/migration.sql | 6759 |
| 0030_product_brain_agent_files_step2 | prisma/migrations/0030_product_brain_agent_files_step2/migration.sql | 1033 |
| 0031_product_brain_agent_files_step3 | prisma/migrations/0031_product_brain_agent_files_step3/migration.sql | 4761 |
| 0032_mvp_prd_backed_live_doc_source | prisma/migrations/0032_mvp_prd_backed_live_doc_source/migration.sql | 2845 |
| 0033_mvp_truth_approver_members | prisma/migrations/0033_mvp_truth_approver_members/migration.sql | 490 |
| 0034_mvp_github_integration_foundation | prisma/migrations/0034_mvp_github_integration_foundation/migration.sql | 14809 |
| 0035_mvp_engineering_evidence_index | prisma/migrations/0035_mvp_engineering_evidence_index/migration.sql | 5957 |
| 0036_mvp_fde_readiness_intelligence | prisma/migrations/0036_mvp_fde_readiness_intelligence/migration.sql | 8423 |


## 7. API Request/Response Schemas

API request validation is defined by exported Zod schemas in module `schemas.ts` files and inline route schemas. Response DTOs are often shaped in service methods; those are listed as service-shaped DTO sources and are inferred from code rather than generated Zod response schemas.

### Route inventory

| File | Method | Path | Auth/role detection |
| --- | --- | --- | --- |
| src/app/build-app.ts | GET | /health | public or route-local validation |
| src/app/build-app.ts | GET | /metrics | public or route-local validation |
| src/modules/agent-context/routes.ts | POST | /projects/:projectId/agent-context-packs | internalAuthGuard |
| src/modules/agent-context/routes.ts | GET | /projects/:projectId/agent-context-packs | internalAuthGuard |
| src/modules/agent-context/routes.ts | GET | /projects/:projectId/agent-context-packs/:packId | internalAuthGuard |
| src/modules/agent-context/routes.ts | DELETE | /projects/:projectId/agent-context-packs/:packId | internalAuthGuard |
| src/modules/agent-context/routes.ts | POST | /projects/:projectId/agent-context-packs/:packId/archive | internalAuthGuard |
| src/modules/agent-context/routes.ts | GET | /projects/:projectId/agent-context-packs/:packId/export-formats | internalAuthGuard |
| src/modules/agent-context/routes.ts | POST | /projects/:projectId/agent-context-packs/:packId/exports | internalAuthGuard |
| src/modules/agent-context/routes.ts | POST | /projects/:projectId/agent-context-packs/:packId/exports/preview | internalAuthGuard |
| src/modules/agent-context/routes.ts | POST | /projects/:projectId/agent-context-packs/:packId/quality-reports | internalAuthGuard |
| src/modules/agent-context/routes.ts | GET | /projects/:projectId/agent-context-packs/:packId/quality-reports | internalAuthGuard |
| src/modules/agent-context/routes.ts | GET | /projects/:projectId/agent-context-packs/:packId/quality-reports/latest | internalAuthGuard |
| src/modules/agent-context/routes.ts | POST | /projects/:projectId/agent-context-packs/:packId/quality-reports/refresh | internalAuthGuard |
| src/modules/agent-context/routes.ts | POST | /projects/:projectId/agent-context-packs/:packId/refresh | internalAuthGuard |
| src/modules/agent-context/routes.ts | GET | /projects/:projectId/agent-quality-reviews/:reviewId | internalAuthGuard |
| src/modules/agent-context/routes.ts | POST | /projects/:projectId/agent-quality-reviews/:reviewId/archive | internalAuthGuard |
| src/modules/agent-context/routes.ts | GET | /projects/:projectId/agent-quality-reviews/:reviewId/findings | internalAuthGuard |
| src/modules/agent-context/routes.ts | GET | /projects/:projectId/agent-quality-reviews/pressure | internalAuthGuard |
| src/modules/agent-context/routes.ts | POST | /projects/:projectId/agent-runs | internalAuthGuard |
| src/modules/agent-context/routes.ts | GET | /projects/:projectId/agent-runs | internalAuthGuard |
| src/modules/agent-context/routes.ts | GET | /projects/:projectId/agent-runs/:runId | internalAuthGuard |
| src/modules/agent-context/routes.ts | PATCH | /projects/:projectId/agent-runs/:runId | internalAuthGuard |
| src/modules/agent-context/routes.ts | DELETE | /projects/:projectId/agent-runs/:runId | internalAuthGuard |
| src/modules/agent-context/routes.ts | POST | /projects/:projectId/agent-runs/:runId/archive | internalAuthGuard |
| src/modules/agent-context/routes.ts | POST | /projects/:projectId/agent-runs/:runId/quality-reviews | internalAuthGuard |
| src/modules/agent-context/routes.ts | GET | /projects/:projectId/agent-runs/:runId/quality-reviews | internalAuthGuard |
| src/modules/agent-context/routes.ts | GET | /projects/:projectId/agent-runs/:runId/quality-reviews/latest | internalAuthGuard |
| src/modules/agent-context/routes.ts | POST | /projects/:projectId/agent-runs/:runId/quality-reviews/refresh | internalAuthGuard |
| src/modules/agent-context/routes.ts | POST | /projects/:projectId/agent-runs/:runId/review | internalAuthGuard |
| src/modules/agent-context/routes.ts | POST | /projects/:projectId/agent-runs/:runId/status | internalAuthGuard |
| src/modules/agent-files/routes.ts | GET | /projects/:projectId/agent-files | internalAuthGuard |
| src/modules/agent-files/routes.ts | GET | /projects/:projectId/agent-files/default | internalAuthGuard |
| src/modules/agent-files/routes.ts | POST | /projects/:projectId/agent-files/default/generate | internalAuthGuard |
| src/modules/agent-files/routes.ts | POST | /projects/:projectId/agent-files/default/preview | internalAuthGuard |
| src/modules/agent-files/routes.ts | POST | /projects/:projectId/agent-files/file-sets | internalAuthGuard |
| src/modules/agent-files/routes.ts | GET | /projects/:projectId/agent-files/file-sets/:fileSetId | internalAuthGuard |
| src/modules/agent-files/routes.ts | POST | /projects/:projectId/agent-files/file-sets/:fileSetId/archive | internalAuthGuard |
| src/modules/agent-files/routes.ts | POST | /projects/:projectId/agent-files/file-sets/:fileSetId/conflicts | internalAuthGuard |
| src/modules/agent-files/routes.ts | GET | /projects/:projectId/agent-files/file-sets/:fileSetId/diff | internalAuthGuard |
| src/modules/agent-files/routes.ts | GET | /projects/:projectId/agent-files/file-sets/:fileSetId/download | internalAuthGuard |
| src/modules/agent-files/routes.ts | GET | /projects/:projectId/agent-files/file-sets/:fileSetId/drift | internalAuthGuard |
| src/modules/agent-files/routes.ts | POST | /projects/:projectId/agent-files/file-sets/:fileSetId/drift/refresh | internalAuthGuard |
| src/modules/agent-files/routes.ts | GET | /projects/:projectId/agent-files/file-sets/:fileSetId/files/:fileId | internalAuthGuard |
| src/modules/agent-files/routes.ts | GET | /projects/:projectId/agent-files/file-sets/:fileSetId/files/:fileId/latest | internalAuthGuard |
| src/modules/agent-files/routes.ts | GET | /projects/:projectId/agent-files/file-sets/:fileSetId/files/:fileId/versions | internalAuthGuard |
| src/modules/agent-files/routes.ts | GET | /projects/:projectId/agent-files/file-sets/:fileSetId/files/:fileId/versions/:versionId | internalAuthGuard |
| src/modules/agent-files/routes.ts | POST | /projects/:projectId/agent-files/file-sets/:fileSetId/generate | internalAuthGuard |
| src/modules/agent-files/routes.ts | GET | /projects/:projectId/agent-files/file-sets/:fileSetId/github-readiness | internalAuthGuard |
| src/modules/agent-files/routes.ts | GET | /projects/:projectId/agent-files/file-sets/:fileSetId/manifest | internalAuthGuard |
| src/modules/agent-files/routes.ts | POST | /projects/:projectId/agent-files/file-sets/:fileSetId/preview | internalAuthGuard |
| src/modules/agent-files/routes.ts | GET | /projects/:projectId/agent-files/file-sets/:fileSetId/quality | internalAuthGuard |
| src/modules/agent-files/routes.ts | POST | /projects/:projectId/agent-files/file-sets/:fileSetId/quality/refresh | internalAuthGuard |
| src/modules/agent-files/routes.ts | POST | /projects/:projectId/agent-files/file-sets/:fileSetId/refresh | internalAuthGuard |
| src/modules/agent-files/routes.ts | GET | /projects/:projectId/agent-files/file-sets/:fileSetId/release-gate | internalAuthGuard |
| src/modules/agent-files/routes.ts | POST | /projects/:projectId/agent-files/file-sets/:fileSetId/release-gate/check | internalAuthGuard |
| src/modules/agent-files/routes.ts | GET | /projects/:projectId/agent-files/file-sets/:fileSetId/staleness | internalAuthGuard |
| src/modules/agent-files/routes.ts | POST | /projects/:projectId/agent-files/file-sets/:fileSetId/sync-runs | internalAuthGuard |
| src/modules/agent-files/routes.ts | GET | /projects/:projectId/agent-files/file-sets/:fileSetId/sync-runs | internalAuthGuard |
| src/modules/agent-files/routes.ts | GET | /projects/:projectId/agent-files/file-sets/:fileSetId/sync-runs/:syncRunId | internalAuthGuard |
| src/modules/agent-files/routes.ts | PATCH | /projects/:projectId/agent-files/file-sets/:fileSetId/sync-runs/:syncRunId | internalAuthGuard |
| src/modules/agent-files/routes.ts | POST | /projects/:projectId/agent-files/file-sets/:fileSetId/sync/github-pr | internalAuthGuard |
| src/modules/auth/routes.ts | POST | /login | public or route-local validation |
| src/modules/auth/routes.ts | POST | /logout | authGuard |
| src/modules/auth/routes.ts | GET | /me | authGuard |
| src/modules/auth/routes.ts | POST | /refresh | authGuard |
| src/modules/auth/routes.ts | POST | /signup | public or route-local validation |
| src/modules/brain/routes.ts | GET | /projects/:projectId/brain/current | internalAuthGuard |
| src/modules/brain/routes.ts | GET | /projects/:projectId/brain/graph/current | internalAuthGuard |
| src/modules/brain/routes.ts | POST | /projects/:projectId/brain/rebuild | internalAuthGuard + requireManager |
| src/modules/brain/routes.ts | GET | /projects/:projectId/brain/versions | internalAuthGuard |
| src/modules/changes/routes.ts | GET | /projects/:projectId/change-proposals | internalAuthGuard + requireManager |
| src/modules/changes/routes.ts | POST | /projects/:projectId/change-proposals | internalAuthGuard + requireManager |
| src/modules/changes/routes.ts | GET | /projects/:projectId/change-proposals/:proposalId | internalAuthGuard + requireManager |
| src/modules/changes/routes.ts | POST | /projects/:projectId/change-proposals/:proposalId/accept | internalAuthGuard + requireManager |
| src/modules/changes/routes.ts | POST | /projects/:projectId/change-proposals/:proposalId/reject | internalAuthGuard + requireManager |
| src/modules/client-view/client-view.routes.ts | GET | /client/:token/bootstrap | tokenized client share |
| src/modules/client-view/client-view.routes.ts | GET | /client/:token/brain | tokenized client share |
| src/modules/client-view/client-view.routes.ts | GET | /client/:token/brain/graph | tokenized client share |
| src/modules/client-view/client-view.routes.ts | GET | /client/:token/documents | tokenized client share |
| src/modules/client-view/client-view.routes.ts | GET | /client/:token/documents/:documentId/anchors/:anchorId | tokenized client share |
| src/modules/client-view/client-view.routes.ts | GET | /client/:token/documents/:documentId/anchors/:anchorId/provenance | tokenized client share |
| src/modules/client-view/client-view.routes.ts | GET | /client/:token/documents/:documentId/search | tokenized client share |
| src/modules/client-view/client-view.routes.ts | GET | /client/:token/documents/:documentId/view | tokenized client share |
| src/modules/client-view/client-view.routes.ts | GET | /client/:token/project-summary | tokenized client share |
| src/modules/client-view/client-view.routes.ts | GET | /projects/:projectId/client-shares | internalAuthGuard + requireManager |
| src/modules/client-view/client-view.routes.ts | POST | /projects/:projectId/client-shares | internalAuthGuard + requireManager |
| src/modules/client-view/client-view.routes.ts | GET | /projects/:projectId/client-shares/:shareId | internalAuthGuard + requireManager |
| src/modules/client-view/client-view.routes.ts | PATCH | /projects/:projectId/client-shares/:shareId | internalAuthGuard + requireManager |
| src/modules/client-view/client-view.routes.ts | POST | /projects/:projectId/client-shares/:shareId/revoke | tokenized client share |
| src/modules/client-view/client-view.routes.ts | POST | /projects/:projectId/client-shares/:shareId/rotate-token | internalAuthGuard + requireManager |
| src/modules/coding-requirements/routes.ts | GET | /projects/:projectId/coding-requirements/current | internalAuthGuard |
| src/modules/coding-requirements/routes.ts | GET | /projects/:projectId/coding-requirements/flowchart | internalAuthGuard |
| src/modules/coding-requirements/routes.ts | POST | /projects/:projectId/coding-requirements/generate | internalAuthGuard |
| src/modules/coding-requirements/routes.ts | GET | /projects/:projectId/coding-requirements/history | internalAuthGuard |
| src/modules/communications/communications.routes.ts | GET | /oauth/google/callback | OAuth callback/state verification |
| src/modules/communications/communications.routes.ts | GET | /oauth/microsoft/callback | OAuth callback/state verification |
| src/modules/communications/communications.routes.ts | GET | /oauth/slack/callback | OAuth callback/state verification |
| src/modules/communications/communications.routes.ts | GET | /projects/:projectId/communication-review | internalAuthGuard |
| src/modules/communications/communications.routes.ts | POST | /projects/:projectId/communications/import | internalAuthGuard |
| src/modules/communications/communications.routes.ts | GET | /projects/:projectId/communications/timeline | internalAuthGuard |
| src/modules/communications/communications.routes.ts | GET | /projects/:projectId/connectors | internalAuthGuard |
| src/modules/communications/communications.routes.ts | GET | /projects/:projectId/connectors/:connectorId | internalAuthGuard |
| src/modules/communications/communications.routes.ts | PATCH | /projects/:projectId/connectors/:connectorId | internalAuthGuard |
| src/modules/communications/communications.routes.ts | POST | /projects/:projectId/connectors/:connectorId/revoke | internalAuthGuard |
| src/modules/communications/communications.routes.ts | POST | /projects/:projectId/connectors/:connectorId/sync | internalAuthGuard |
| src/modules/communications/communications.routes.ts | GET | /projects/:projectId/connectors/:connectorId/sync-runs | internalAuthGuard |
| src/modules/communications/communications.routes.ts | POST | /projects/:projectId/connectors/:provider/connect | internalAuthGuard |
| src/modules/communications/communications.routes.ts | GET | /projects/:projectId/connectors/readiness | internalAuthGuard |
| src/modules/communications/communications.routes.ts | GET | /projects/:projectId/job-runs | internalAuthGuard |
| src/modules/communications/communications.routes.ts | GET | /projects/:projectId/message-insights | internalAuthGuard |
| src/modules/communications/communications.routes.ts | GET | /projects/:projectId/message-insights/:insightId | internalAuthGuard |
| src/modules/communications/communications.routes.ts | POST | /projects/:projectId/message-insights/:insightId/create-proposal | internalAuthGuard |
| src/modules/communications/communications.routes.ts | POST | /projects/:projectId/message-insights/:insightId/ignore | internalAuthGuard |
| src/modules/communications/communications.routes.ts | GET | /projects/:projectId/messages/:messageId | internalAuthGuard |
| src/modules/communications/communications.routes.ts | POST | /projects/:projectId/messages/:messageId/classify | internalAuthGuard |
| src/modules/communications/communications.routes.ts | GET | /projects/:projectId/threads | internalAuthGuard |
| src/modules/communications/communications.routes.ts | GET | /projects/:projectId/threads/:threadId | internalAuthGuard |
| src/modules/communications/communications.routes.ts | POST | /projects/:projectId/threads/:threadId/classify | internalAuthGuard |
| src/modules/communications/communications.routes.ts | POST | /webhooks/fireflies | provider webhook verification |
| src/modules/communications/communications.routes.ts | POST | /webhooks/outlook | provider webhook verification |
| src/modules/communications/communications.routes.ts | POST | /webhooks/slack | provider webhook verification |
| src/modules/communications/communications.routes.ts | POST | /webhooks/teams | provider webhook verification |
| src/modules/communications/communications.routes.ts | GET | /webhooks/whatsapp-business | provider webhook verification |
| src/modules/communications/communications.routes.ts | POST | /webhooks/whatsapp-business | provider webhook verification |
| src/modules/dashboard/routes.ts | GET | /dashboard/general | internalAuthGuard + requireManager |
| src/modules/dashboard/routes.ts | GET | /projects/:projectId/dashboard | internalAuthGuard + requireManager |
| src/modules/dashboard/routes.ts | GET | /projects/:projectId/dashboard/agent-activity | internalAuthGuard |
| src/modules/dashboard/routes.ts | GET | /projects/:projectId/dashboard/branch-deploy-truth | internalAuthGuard |
| src/modules/dashboard/routes.ts | GET | /projects/:projectId/dashboard/conflicts | internalAuthGuard |
| src/modules/dashboard/routes.ts | POST | /projects/:projectId/dashboard/context-snapshot | internalAuthGuard |
| src/modules/dashboard/routes.ts | GET | /projects/:projectId/dashboard/files/:filePath/safe-to-touch | internalAuthGuard |
| src/modules/dashboard/routes.ts | GET | /projects/:projectId/dashboard/mock-real | internalAuthGuard |
| src/modules/dashboard/routes.ts | GET | /projects/:projectId/dashboard/rationale-trace | internalAuthGuard |
| src/modules/dashboard/routes.ts | GET | /projects/:projectId/dashboard/readiness | internalAuthGuard |
| src/modules/dashboard/routes.ts | POST | /projects/:projectId/dashboard/refresh | internalAuthGuard + requireManager |
| src/modules/dashboard/routes.ts | GET | /projects/:projectId/dashboard/seams | internalAuthGuard |
| src/modules/dashboard/routes.ts | GET | /projects/:projectId/team-summary | internalAuthGuard + requireManager |
| src/modules/diagrams/routes.ts | POST | /projects/:projectId/diagrams | internalAuthGuard |
| src/modules/diagrams/routes.ts | GET | /projects/:projectId/diagrams | internalAuthGuard |
| src/modules/diagrams/routes.ts | GET | /projects/:projectId/diagrams/:diagramId | internalAuthGuard |
| src/modules/diagrams/routes.ts | PATCH | /projects/:projectId/diagrams/:diagramId | internalAuthGuard |
| src/modules/diagrams/routes.ts | DELETE | /projects/:projectId/diagrams/:diagramId | internalAuthGuard |
| src/modules/diagrams/routes.ts | POST | /projects/:projectId/diagrams/generate | internalAuthGuard |
| src/modules/diagrams/routes.ts | DELETE | /projects/:projectId/live-doc/sections/:sectionKey/diagrams/:diagramId | internalAuthGuard |
| src/modules/diagrams/routes.ts | POST | /projects/:projectId/live-doc/sections/:sectionKey/diagrams/:diagramId/embed | internalAuthGuard |
| src/modules/documents/routes.ts | GET | /projects/:projectId/documents | internalAuthGuard |
| src/modules/documents/routes.ts | GET | /projects/:projectId/documents/:documentId | internalAuthGuard |
| src/modules/documents/routes.ts | GET | /projects/:projectId/documents/:documentId/anchors/:anchorId | internalAuthGuard |
| src/modules/documents/routes.ts | GET | /projects/:projectId/documents/:documentId/anchors/:anchorId/provenance | internalAuthGuard + requireManager |
| src/modules/documents/routes.ts | POST | /projects/:projectId/documents/:documentId/reprocess | internalAuthGuard + requireManager |
| src/modules/documents/routes.ts | GET | /projects/:projectId/documents/:documentId/search | internalAuthGuard |
| src/modules/documents/routes.ts | GET | /projects/:projectId/documents/:documentId/view | internalAuthGuard |
| src/modules/documents/routes.ts | POST | /projects/:projectId/documents/generate | internalAuthGuard + requireManager |
| src/modules/documents/routes.ts | GET | /projects/:projectId/documents/generation-templates | internalAuthGuard + requireManager |
| src/modules/documents/routes.ts | POST | /projects/:projectId/documents/upload | internalAuthGuard + requireManager |
| src/modules/engineering-evidence/routes.ts | GET | /projects/:projectId/branch-deploy-truth | internalAuthGuard |
| src/modules/engineering-evidence/routes.ts | POST | /projects/:projectId/branch-deploy-truth/manual | internalAuthGuard |
| src/modules/engineering-evidence/routes.ts | POST | /projects/:projectId/branch-deploy-truth/refresh | internalAuthGuard |
| src/modules/engineering-evidence/routes.ts | GET | /projects/:projectId/engineering-evidence | internalAuthGuard |
| src/modules/engineering-evidence/routes.ts | GET | /projects/:projectId/engineering-evidence/:evidenceId | internalAuthGuard |
| src/modules/engineering-evidence/routes.ts | POST | /projects/:projectId/engineering-evidence/manual | internalAuthGuard |
| src/modules/engineering-evidence/routes.ts | POST | /projects/:projectId/engineering-evidence/refresh | internalAuthGuard |
| src/modules/engineering-evidence/routes.ts | GET | /projects/:projectId/engineering-evidence/sources | internalAuthGuard |
| src/modules/engineering-evidence/routes.ts | GET | /projects/:projectId/integration-seams | internalAuthGuard |
| src/modules/engineering-evidence/routes.ts | POST | /projects/:projectId/integration-seams/manual | internalAuthGuard |
| src/modules/engineering-evidence/routes.ts | POST | /projects/:projectId/integration-seams/refresh | internalAuthGuard |
| src/modules/engineering-evidence/routes.ts | GET | /projects/:projectId/mock-real-registry | internalAuthGuard |
| src/modules/engineering-evidence/routes.ts | POST | /projects/:projectId/mock-real-registry/manual | internalAuthGuard |
| src/modules/engineering-evidence/routes.ts | POST | /projects/:projectId/mock-real-registry/refresh | internalAuthGuard |
| src/modules/engineering-evidence/routes.ts | GET | /projects/:projectId/todo-fixme | internalAuthGuard |
| src/modules/engineering-evidence/routes.ts | POST | /projects/:projectId/todo-fixme/refresh | internalAuthGuard |
| src/modules/fde-readiness/routes.ts | GET | /projects/:projectId/fde-readiness/conflicts | internalAuthGuard |
| src/modules/fde-readiness/routes.ts | POST | /projects/:projectId/fde-readiness/conflicts/refresh | internalAuthGuard |
| src/modules/fde-readiness/routes.ts | GET | /projects/:projectId/fde-readiness/decision-links | internalAuthGuard |
| src/modules/fde-readiness/routes.ts | POST | /projects/:projectId/fde-readiness/decision-links | internalAuthGuard |
| src/modules/fde-readiness/routes.ts | GET | /projects/:projectId/fde-readiness/duplicates | internalAuthGuard |
| src/modules/fde-readiness/routes.ts | POST | /projects/:projectId/fde-readiness/duplicates/refresh | internalAuthGuard |
| src/modules/fde-readiness/routes.ts | GET | /projects/:projectId/fde-readiness/live-working-map | internalAuthGuard |
| src/modules/fde-readiness/routes.ts | POST | /projects/:projectId/fde-readiness/live-working-map/refresh | internalAuthGuard |
| src/modules/fde-readiness/routes.ts | GET | /projects/:projectId/fde-readiness/rationale-traces | internalAuthGuard |
| src/modules/fde-readiness/routes.ts | POST | /projects/:projectId/fde-readiness/rationale-traces | internalAuthGuard |
| src/modules/fde-readiness/routes.ts | GET | /projects/:projectId/fde-readiness/rationale-traces/:traceId | internalAuthGuard |
| src/modules/fde-readiness/routes.ts | POST | /projects/:projectId/fde-readiness/refresh | internalAuthGuard |
| src/modules/fde-readiness/routes.ts | GET | /projects/:projectId/fde-readiness/safe-to-touch | internalAuthGuard |
| src/modules/fde-readiness/routes.ts | GET | /projects/:projectId/fde-readiness/safe-to-touch/file | internalAuthGuard |
| src/modules/fde-readiness/routes.ts | POST | /projects/:projectId/fde-readiness/safe-to-touch/refresh | internalAuthGuard |
| src/modules/github/routes.ts | GET | /github/callback | internalAuthGuard |
| src/modules/github/routes.ts | GET | /github/install-url | internalAuthGuard |
| src/modules/github/routes.ts | GET | /github/installations | internalAuthGuard |
| src/modules/github/routes.ts | GET | /github/installations/:installationId/repositories | internalAuthGuard |
| src/modules/github/routes.ts | GET | /github/readiness | internalAuthGuard |
| src/modules/github/routes.ts | GET | /github/user-link | internalAuthGuard |
| src/modules/github/routes.ts | GET | /github/user-link/callback | internalAuthGuard |
| src/modules/github/routes.ts | POST | /github/user-link/revoke | internalAuthGuard |
| src/modules/github/routes.ts | GET | /github/user-link/start | internalAuthGuard |
| src/modules/github/routes.ts | GET | /projects/:projectId/github | internalAuthGuard |
| src/modules/github/routes.ts | POST | /projects/:projectId/github/backfill | internalAuthGuard |
| src/modules/github/routes.ts | POST | /projects/:projectId/github/repositories/:repoLinkId/archive | provider webhook verification |
| src/modules/github/routes.ts | POST | /projects/:projectId/github/repositories/link | internalAuthGuard |
| src/modules/github/routes.ts | GET | /projects/:projectId/github/sync-runs | internalAuthGuard |
| src/modules/github/routes.ts | POST | /webhooks/github | provider webhook verification |
| src/modules/live-doc/routes.ts | GET | /projects/:projectId/live-doc/comments | internalAuthGuard |
| src/modules/live-doc/routes.ts | POST | /projects/:projectId/live-doc/comments | internalAuthGuard |
| src/modules/live-doc/routes.ts | GET | /projects/:projectId/live-doc/current | internalAuthGuard |
| src/modules/live-doc/routes.ts | POST | /projects/:projectId/live-doc/diagrams/generate | internalAuthGuard |
| src/modules/live-doc/routes.ts | GET | /projects/:projectId/live-doc/review-items | internalAuthGuard |
| src/modules/live-doc/routes.ts | POST | /projects/:projectId/live-doc/review-items/:proposalId/accept | internalAuthGuard |
| src/modules/live-doc/routes.ts | POST | /projects/:projectId/live-doc/review-items/:proposalId/reject | internalAuthGuard |
| src/modules/live-doc/routes.ts | PATCH | /projects/:projectId/live-doc/sections/:sectionKey | internalAuthGuard |
| src/modules/live-doc/routes.ts | GET | /projects/:projectId/live-doc/sections/:sectionKey/history | internalAuthGuard |
| src/modules/live-doc/routes.ts | GET | /projects/:projectId/live-doc/sections/:sectionKey/provenance | internalAuthGuard |
| src/modules/live-doc/routes.ts | GET | /projects/:projectId/live-doc/sections/:sectionKey/review-items | internalAuthGuard |
| src/modules/live-doc/routes.ts | GET | /projects/:projectId/live-doc/source | internalAuthGuard |
| src/modules/live-doc/routes.ts | POST | /projects/:projectId/live-doc/source | internalAuthGuard |
| src/modules/mcp/routes.ts | POST | /mcp | public or route-local validation |
| src/modules/mcp/routes.ts | GET | /mcp/readiness | internalAuthGuard |
| src/modules/mcp/routes.ts | GET | /mcp/tokens | internalAuthGuard |
| src/modules/mcp/routes.ts | POST | /mcp/tokens | internalAuthGuard |
| src/modules/mcp/routes.ts | POST | /mcp/tokens/:tokenId/revoke | internalAuthGuard |
| src/modules/project-ops/routes.ts | GET | /calendar | internalAuthGuard + requireManager |
| src/modules/project-ops/routes.ts | GET | /oauth/google-calendar/callback | OAuth callback/state verification |
| src/modules/project-ops/routes.ts | GET | /oauth/outlook-calendar/callback | OAuth callback/state verification |
| src/modules/project-ops/routes.ts | GET | /projects/:projectId/calendar-connections | internalAuthGuard |
| src/modules/project-ops/routes.ts | GET | /projects/:projectId/calendar-connections/:connectionId | internalAuthGuard |
| src/modules/project-ops/routes.ts | POST | /projects/:projectId/calendar-connections/:connectionId/revoke | internalAuthGuard |
| src/modules/project-ops/routes.ts | POST | /projects/:projectId/calendar-connections/:connectionId/sync | internalAuthGuard |
| src/modules/project-ops/routes.ts | GET | /projects/:projectId/calendar-connections/:connectionId/sync-runs | OAuth callback/state verification |
| src/modules/project-ops/routes.ts | POST | /projects/:projectId/calendar-connections/:provider/connect | internalAuthGuard |
| src/modules/project-ops/routes.ts | GET | /projects/:projectId/cost-entries | internalAuthGuard |
| src/modules/project-ops/routes.ts | POST | /projects/:projectId/cost-entries | internalAuthGuard |
| src/modules/project-ops/routes.ts | GET | /projects/:projectId/cost-entries/:entryId | internalAuthGuard |
| src/modules/project-ops/routes.ts | PATCH | /projects/:projectId/cost-entries/:entryId | internalAuthGuard |
| src/modules/project-ops/routes.ts | DELETE | /projects/:projectId/cost-entries/:entryId | internalAuthGuard |
| src/modules/project-ops/routes.ts | GET | /projects/:projectId/deadlines | internalAuthGuard |
| src/modules/project-ops/routes.ts | POST | /projects/:projectId/deadlines | internalAuthGuard |
| src/modules/project-ops/routes.ts | GET | /projects/:projectId/deadlines/:deadlineId | internalAuthGuard |
| src/modules/project-ops/routes.ts | PATCH | /projects/:projectId/deadlines/:deadlineId | internalAuthGuard |
| src/modules/project-ops/routes.ts | DELETE | /projects/:projectId/deadlines/:deadlineId | internalAuthGuard |
| src/modules/project-ops/routes.ts | GET | /projects/:projectId/financials | internalAuthGuard |
| src/modules/project-ops/routes.ts | PUT | /projects/:projectId/financials | internalAuthGuard |
| src/modules/project-ops/routes.ts | GET | /projects/:projectId/financials/breakdown | internalAuthGuard |
| src/modules/project-ops/routes.ts | GET | /projects/:projectId/meeting-series | internalAuthGuard |
| src/modules/project-ops/routes.ts | POST | /projects/:projectId/meeting-series | internalAuthGuard |
| src/modules/project-ops/routes.ts | GET | /projects/:projectId/meeting-series/:seriesId | internalAuthGuard |
| src/modules/project-ops/routes.ts | PATCH | /projects/:projectId/meeting-series/:seriesId | internalAuthGuard |
| src/modules/project-ops/routes.ts | DELETE | /projects/:projectId/meeting-series/:seriesId | internalAuthGuard |
| src/modules/project-ops/routes.ts | GET | /projects/:projectId/meetings | internalAuthGuard |
| src/modules/project-ops/routes.ts | POST | /projects/:projectId/meetings | internalAuthGuard |
| src/modules/project-ops/routes.ts | GET | /projects/:projectId/meetings/:meetingId | internalAuthGuard |
| src/modules/project-ops/routes.ts | PATCH | /projects/:projectId/meetings/:meetingId | internalAuthGuard |
| src/modules/project-ops/routes.ts | DELETE | /projects/:projectId/meetings/:meetingId | internalAuthGuard |
| src/modules/project-ops/routes.ts | GET | /projects/:projectId/ops-summary | internalAuthGuard |
| src/modules/project-ops/routes.ts | GET | /projects/:projectId/subscriptions | internalAuthGuard |
| src/modules/project-ops/routes.ts | POST | /projects/:projectId/subscriptions | internalAuthGuard |
| src/modules/project-ops/routes.ts | GET | /projects/:projectId/subscriptions/:subscriptionId | internalAuthGuard |
| src/modules/project-ops/routes.ts | PATCH | /projects/:projectId/subscriptions/:subscriptionId | internalAuthGuard |
| src/modules/project-ops/routes.ts | DELETE | /projects/:projectId/subscriptions/:subscriptionId | internalAuthGuard |
| src/modules/project-ops/routes.ts | GET | /projects/:projectId/subscriptions/renewals | internalAuthGuard |
| src/modules/projects/context.routes.ts | POST | /projects/:projectId/context | internalAuthGuard |
| src/modules/projects/context.routes.ts | GET | /projects/:projectId/context | internalAuthGuard |
| src/modules/projects/context.routes.ts | GET | /projects/:projectId/context/:contextId | internalAuthGuard |
| src/modules/projects/context.routes.ts | PATCH | /projects/:projectId/context/:contextId | internalAuthGuard |
| src/modules/projects/context.routes.ts | DELETE | /projects/:projectId/context/:contextId | internalAuthGuard |
| src/modules/projects/context.routes.ts | GET | /projects/:projectId/context/:contextId/attachments/:attachmentId/content | internalAuthGuard |
| src/modules/projects/context.routes.ts | GET | /projects/:projectId/context/:contextId/attachments/:attachmentId/signed-url | internalAuthGuard |
| src/modules/projects/context.routes.ts | POST | /projects/:projectId/context/:contextId/reindex | internalAuthGuard |
| src/modules/projects/responsibilities.routes.ts | GET | /projects/:projectId/responsibilities | internalAuthGuard |
| src/modules/projects/responsibilities.routes.ts | POST | /projects/:projectId/responsibilities | internalAuthGuard |
| src/modules/projects/responsibilities.routes.ts | GET | /projects/:projectId/responsibilities/:responsibilityId | internalAuthGuard |
| src/modules/projects/responsibilities.routes.ts | PATCH | /projects/:projectId/responsibilities/:responsibilityId | internalAuthGuard |
| src/modules/projects/responsibilities.routes.ts | DELETE | /projects/:projectId/responsibilities/:responsibilityId | internalAuthGuard |
| src/modules/projects/routes.ts | POST | /projects | internalAuthGuard + requireManager |
| src/modules/projects/routes.ts | GET | /projects | internalAuthGuard |
| src/modules/projects/routes.ts | GET | /projects/:projectId | internalAuthGuard |
| src/modules/projects/routes.ts | GET | /projects/:projectId/audit-events | internalAuthGuard + requireManager |
| src/modules/projects/routes.ts | GET | /projects/:projectId/members | internalAuthGuard |
| src/modules/projects/routes.ts | POST | /projects/:projectId/members | internalAuthGuard + requireManager |
| src/modules/projects/routes.ts | PATCH | /projects/:projectId/members/:memberId | internalAuthGuard + requireManager |
| src/modules/projects/routes.ts | GET | /projects/:projectId/truth-approvers | internalAuthGuard + requireManager |
| src/modules/projects/routes.ts | POST | /projects/:projectId/truth-approvers | internalAuthGuard + requireManager |
| src/modules/projects/routes.ts | DELETE | /projects/:projectId/truth-approvers/:memberId | internalAuthGuard + requireManager |
| src/modules/socrates/actions.routes.ts | GET | /projects/:projectId/socrates/actions | internalAuthGuard |
| src/modules/socrates/actions.routes.ts | GET | /projects/:projectId/socrates/actions/:actionId | internalAuthGuard |
| src/modules/socrates/actions.routes.ts | POST | /projects/:projectId/socrates/actions/:actionId/apply | internalAuthGuard |
| src/modules/socrates/actions.routes.ts | POST | /projects/:projectId/socrates/actions/:actionId/reject | internalAuthGuard |
| src/modules/socrates/actions.routes.ts | POST | /projects/:projectId/socrates/sessions/:sessionId/actions | internalAuthGuard |
| src/modules/socrates/routes.ts | POST | /projects/:projectId/socrates/sessions | internalAuthGuard |
| src/modules/socrates/routes.ts | PATCH | /projects/:projectId/socrates/sessions/:sessionId/context | internalAuthGuard |
| src/modules/socrates/routes.ts | GET | /projects/:projectId/socrates/sessions/:sessionId/messages | internalAuthGuard |
| src/modules/socrates/routes.ts | POST | /projects/:projectId/socrates/sessions/:sessionId/messages/stream | internalAuthGuard |
| src/modules/socrates/routes.ts | GET | /projects/:projectId/socrates/sessions/:sessionId/suggestions | internalAuthGuard |

### Exported Zod schemas

| File | Schema |
| --- | --- |
| src/lib/ai-ops/ai-ops-schemas.ts | aiModelTierSchema |
| src/lib/ai-ops/ai-ops-schemas.ts | aiModelTaskSchema |
| src/lib/ai-ops/ai-ops-schemas.ts | degradationReasonSchema |
| src/lib/ai-ops/ai-ops-schemas.ts | aiCostEstimateSchema |
| src/lib/ai-ops/ai-ops-schemas.ts | aiCacheTelemetrySchema |
| src/lib/ai-ops/ai-ops-schemas.ts | aiLatencyBreakdownSchema |
| src/lib/ai-ops/ai-ops-schemas.ts | aiLimitCodeSchema |
| src/modules/agent-context/schemas.ts | agentContextTaskTypeSchema |
| src/modules/agent-context/schemas.ts | agentContextSourceModeSchema |
| src/modules/agent-context/schemas.ts | agentContextBudgetPresetSchema |
| src/modules/agent-context/schemas.ts | agentContextVisibilitySchema |
| src/modules/agent-context/schemas.ts | agentContextExportFormatSchema |
| src/modules/agent-context/schemas.ts | agentContextExportRedactionModeSchema |
| src/modules/agent-context/schemas.ts | agentRunStatusSchema |
| src/modules/agent-context/schemas.ts | agentRunTaskTypeSchema |
| src/modules/agent-context/schemas.ts | agentRunPromptSourceSchema |
| src/modules/agent-context/schemas.ts | agentRunReviewResultSchema |
| src/modules/agent-context/schemas.ts | agentQualityReviewModeSchema |
| src/modules/agent-context/schemas.ts | agentQualityReviewStatusSchema |
| src/modules/agent-context/schemas.ts | agentQualityReviewTypeSchema |
| src/modules/agent-context/schemas.ts | agentContextSeedReferenceSchema |
| src/modules/agent-context/schemas.ts | createAgentContextPackSchema |
| src/modules/agent-context/schemas.ts | listAgentContextPacksQuerySchema |
| src/modules/agent-context/schemas.ts | projectAgentContextParamsSchema |
| src/modules/agent-context/schemas.ts | agentContextPackParamsSchema |
| src/modules/agent-context/schemas.ts | agentContextExportRequestSchema |
| src/modules/agent-context/schemas.ts | createAgentRunSchema |
| src/modules/agent-context/schemas.ts | updateAgentRunSchema |
| src/modules/agent-context/schemas.ts | updateAgentRunStatusSchema |
| src/modules/agent-context/schemas.ts | reviewAgentRunSchema |
| src/modules/agent-context/schemas.ts | listAgentRunsQuerySchema |
| src/modules/agent-context/schemas.ts | agentRunParamsSchema |
| src/modules/agent-context/schemas.ts | agentQualityReviewParamsSchema |
| src/modules/agent-context/schemas.ts | createQualityReviewSchema |
| src/modules/agent-context/schemas.ts | listQualityReviewsQuerySchema |
| src/modules/agent-context/schemas.ts | listReviewFindingsQuerySchema |
| src/modules/agent-files/schemas.ts | agentFileBranchProfileSchema |
| src/modules/agent-files/schemas.ts | agentFileRedactionModeSchema |
| src/modules/agent-files/schemas.ts | projectAgentFilesParamsSchema |
| src/modules/agent-files/schemas.ts | agentFileSetParamsSchema |
| src/modules/agent-files/schemas.ts | agentFileParamsSchema |
| src/modules/agent-files/schemas.ts | agentFileVersionParamsSchema |
| src/modules/agent-files/schemas.ts | agentFileSyncRunParamsSchema |
| src/modules/agent-files/schemas.ts | createAgentFileSetSchema |
| src/modules/agent-files/schemas.ts | previewAgentFileSetSchema |
| src/modules/agent-files/schemas.ts | refreshAgentFileSetSchema |
| src/modules/agent-files/schemas.ts | agentFileConflictTypeSchema |
| src/modules/agent-files/schemas.ts | reportAgentFileConflictSchema |
| src/modules/agent-files/schemas.ts | syncRunStatusSchema |
| src/modules/agent-files/schemas.ts | createAgentFileSyncRunSchema |
| src/modules/agent-files/schemas.ts | updateAgentFileSyncRunSchema |
| src/modules/agent-files/schemas.ts | githubPrSyncSchema |
| src/modules/agent-files/schemas.ts | refreshQualityReportSchema |
| src/modules/agent-files/schemas.ts | refreshDriftReportSchema |
| src/modules/agent-files/schemas.ts | listAgentFileSetsQuerySchema |
| src/modules/brain/schemas.ts | evidenceRefSchema |
| src/modules/brain/schemas.ts | sourcePackageSchema |
| src/modules/brain/schemas.ts | clarifiedBriefSchema |
| src/modules/brain/schemas.ts | brainGraphNodeSchema |
| src/modules/brain/schemas.ts | brainGraphEdgeSchema |
| src/modules/brain/schemas.ts | brainGraphSchema |
| src/modules/brain/schemas.ts | productBrainSchema |
| src/modules/changes/schemas.ts | proposalParamsSchema |
| src/modules/changes/schemas.ts | createProposalSchema |
| src/modules/client-view/client-view.schemas.ts | clientShareConfigSchema |
| src/modules/client-view/client-view.schemas.ts | createClientShareBodySchema |
| src/modules/client-view/client-view.schemas.ts | updateClientShareBodySchema |
| src/modules/client-view/client-view.schemas.ts | managerShareParamsSchema |
| src/modules/client-view/client-view.schemas.ts | managerShareIdParamsSchema |
| src/modules/client-view/client-view.schemas.ts | clientShareTokenParamSchema |
| src/modules/client-view/client-view.schemas.ts | clientTokenParamsSchema |
| src/modules/client-view/client-view.schemas.ts | clientDocumentParamsSchema |
| src/modules/client-view/client-view.schemas.ts | clientAnchorParamsSchema |
| src/modules/client-view/client-view.schemas.ts | clientDocumentSearchQuerySchema |
| src/modules/client-view/client-view.schemas.ts | clientSessionParamsSchema |
| src/modules/client-view/client-view.schemas.ts | clientCreateSessionBodySchema |
| src/modules/client-view/client-view.schemas.ts | clientStreamBodySchema |
| src/modules/coding-requirements/schemas.ts | codingRequirementsFocusSchema |
| src/modules/coding-requirements/schemas.ts | codingRequirementsSourceRefSchema |
| src/modules/coding-requirements/schemas.ts | generateCodingRequirementsSchema |
| src/modules/coding-requirements/schemas.ts | codingRequirementsParamsSchema |
| src/modules/coding-requirements/schemas.ts | codingRequirementsHistoryQuerySchema |
| src/modules/coding-requirements/schemas.ts | codingBuildOrderItemSchema |
| src/modules/coding-requirements/schemas.ts | codingRequirementModuleSchema |
| src/modules/coding-requirements/schemas.ts | codingRequirementsPayloadSchema |
| src/modules/communications/insight-classifier.prompt.ts | insightRefSchema |
| src/modules/communications/insight-classifier.prompt.ts | communicationInsightOutputSchema |
| src/modules/communications/schemas.ts | communicationProviderSchema |
| src/modules/communications/schemas.ts | connectorStatusSchema |
| src/modules/communications/schemas.ts | syncTypeSchema |
| src/modules/communications/schemas.ts | syncStatusSchema |
| src/modules/communications/schemas.ts | jobRunStatusSchema |
| src/modules/communications/schemas.ts | communicationMessageTypeSchema |
| src/modules/communications/schemas.ts | messageInsightTypeSchema |
| src/modules/communications/schemas.ts | messageInsightStatusSchema |
| src/modules/communications/schemas.ts | projectParamsSchema |
| src/modules/communications/schemas.ts | connectorParamsSchema |
| src/modules/communications/schemas.ts | providerConnectParamsSchema |
| src/modules/communications/schemas.ts | oauthCallbackQuerySchema |
| src/modules/communications/schemas.ts | webhookChallengeQuerySchema |
| src/modules/communications/schemas.ts | threadParamsSchema |
| src/modules/communications/schemas.ts | messageParamsSchema |
| src/modules/communications/schemas.ts | messageInsightParamsSchema |
| src/modules/communications/schemas.ts | connectorPatchBodySchema |
| src/modules/communications/schemas.ts | connectorListQuerySchema |
| src/modules/communications/schemas.ts | syncQuerySchema |
| src/modules/communications/schemas.ts | jobRunQuerySchema |
| src/modules/communications/schemas.ts | connectorSyncBodySchema |
| src/modules/communications/schemas.ts | participantSchema |
| src/modules/communications/schemas.ts | attachmentSchema |
| src/modules/communications/schemas.ts | manualImportThreadSchema |
| src/modules/communications/schemas.ts | manualImportMessageSchema |
| src/modules/communications/schemas.ts | manualImportBodySchema |
| src/modules/communications/schemas.ts | firefliesParticipantSchema |
| src/modules/communications/schemas.ts | firefliesTranscriptSegmentSchema |
| src/modules/communications/schemas.ts | firefliesTranscriptImportBodySchema |
| src/modules/communications/schemas.ts | communicationImportBodySchema |
| src/modules/communications/schemas.ts | timelineQuerySchema |
| src/modules/communications/schemas.ts | threadListQuerySchema |
| src/modules/communications/schemas.ts | messageInsightListQuerySchema |
| src/modules/dashboard/schemas.ts | projectParamsSchema |
| src/modules/dashboard/schemas.ts | generalDashboardQuerySchema |
| src/modules/dashboard/schemas.ts | projectDashboardQuerySchema |
| src/modules/dashboard/schemas.ts | dashboardFileParamsSchema |
| src/modules/dashboard/schemas.ts | dashboardContextSnapshotSchema |
| src/modules/diagrams/schemas.ts | projectDiagramTypeSchema |
| src/modules/diagrams/schemas.ts | projectDiagramSourceSchema |
| src/modules/diagrams/schemas.ts | projectDiagramParamsSchema |
| src/modules/diagrams/schemas.ts | projectDiagramEntryParamsSchema |
| src/modules/diagrams/schemas.ts | liveDocDiagramParamsSchema |
| src/modules/diagrams/schemas.ts | createDiagramSchema |
| src/modules/diagrams/schemas.ts | updateDiagramSchema |
| src/modules/diagrams/schemas.ts | diagramSourceRefSchema |
| src/modules/diagrams/schemas.ts | generateDiagramSchema |
| src/modules/diagrams/schemas.ts | listDiagramsQuerySchema |
| src/modules/diagrams/schemas.ts | embedDiagramSchema |
| src/modules/documents/schemas.ts | pastedTextUploadSchema |
| src/modules/documents/schemas.ts | multipartUploadMetadataSchema |
| src/modules/documents/schemas.ts | documentParamsSchema |
| src/modules/documents/schemas.ts | anchorParamsSchema |
| src/modules/documents/schemas.ts | paginationQuerySchema |
| src/modules/documents/schemas.ts | viewerQuerySchema |
| src/modules/documents/schemas.ts | anchorQuerySchema |
| src/modules/documents/schemas.ts | documentSearchQuerySchema |
| src/modules/documents/schemas.ts | documentGenerationKindSchema |
| src/modules/documents/schemas.ts | documentGenerationTemplateSchema |
| src/modules/documents/schemas.ts | documentGenerationBodySchema |
| src/modules/engineering-evidence/schemas.ts | engineeringEvidenceParamsSchema |
| src/modules/engineering-evidence/schemas.ts | engineeringEvidenceItemParamsSchema |
| src/modules/engineering-evidence/schemas.ts | listEngineeringEvidenceQuerySchema |
| src/modules/engineering-evidence/schemas.ts | refreshEngineeringEvidenceSchema |
| src/modules/engineering-evidence/schemas.ts | manualEngineeringEvidenceSchema |
| src/modules/fde-readiness/schemas.ts | fdeReadinessParamsSchema |
| src/modules/fde-readiness/schemas.ts | fdeTraceParamsSchema |
| src/modules/fde-readiness/schemas.ts | safeToTouchFileQuerySchema |
| src/modules/fde-readiness/schemas.ts | fdeFindingQuerySchema |
| src/modules/fde-readiness/schemas.ts | rationaleTraceInputSchema |
| src/modules/fde-readiness/schemas.ts | decisionEngineeringLinkInputSchema |
| src/modules/github/schemas.ts | githubInstallationIdParamsSchema |
| src/modules/github/schemas.ts | projectGithubParamsSchema |
| src/modules/github/schemas.ts | projectGithubRepositoryParamsSchema |
| src/modules/github/schemas.ts | githubCallbackQuerySchema |
| src/modules/github/schemas.ts | githubUserCallbackQuerySchema |
| src/modules/github/schemas.ts | linkGithubRepositorySchema |
| src/modules/github/schemas.ts | backfillGithubSchema |
| src/modules/github/schemas.ts | syncRunQuerySchema |
| src/modules/live-doc/schemas.ts | projectParamsSchema |
| src/modules/live-doc/schemas.ts | setLiveDocSourceBodySchema |
| src/modules/live-doc/schemas.ts | sectionParamsSchema |
| src/modules/live-doc/schemas.ts | reviewItemParamsSchema |
| src/modules/live-doc/schemas.ts | liveDocCurrentQuerySchema |
| src/modules/live-doc/schemas.ts | patchSectionBodySchema |
| src/modules/live-doc/schemas.ts | listCommentsQuerySchema |
| src/modules/live-doc/schemas.ts | createCommentBodySchema |
| src/modules/live-doc/schemas.ts | generateDiagramBodySchema |
| src/modules/live-doc/schemas.ts | liveDocSourceRefSchema |
| src/modules/live-doc/schemas.ts | liveDocSectionArtifactSchema |
| src/modules/live-doc/schemas.ts | liveDocArtifactSchema |
| src/modules/mcp/schemas.ts | mcpTokenModeSchema |
| src/modules/mcp/schemas.ts | mcpToolNameSchema |
| src/modules/mcp/schemas.ts | mcpPromptNameSchema |
| src/modules/mcp/schemas.ts | createMcpTokenSchema |
| src/modules/mcp/schemas.ts | revokeMcpTokenParamsSchema |
| src/modules/mcp/schemas.ts | mcpJsonRpcRequestSchema |
| src/modules/mcp/schemas.ts | mcpToolCallParamsSchema |
| src/modules/mcp/schemas.ts | mcpResourceReadParamsSchema |
| src/modules/mcp/schemas.ts | mcpPromptGetParamsSchema |
| src/modules/project-ops/schemas.ts | projectParamsSchema |
| src/modules/project-ops/schemas.ts | meetingParamsSchema |
| src/modules/project-ops/schemas.ts | deadlineParamsSchema |
| src/modules/project-ops/schemas.ts | subscriptionParamsSchema |
| src/modules/project-ops/schemas.ts | projectOpsListQuerySchema |
| src/modules/project-ops/schemas.ts | calendarQuerySchema |
| src/modules/project-ops/schemas.ts | createMeetingSchema |
| src/modules/project-ops/schemas.ts | updateMeetingSchema |
| src/modules/project-ops/schemas.ts | createDeadlineSchema |
| src/modules/project-ops/schemas.ts | updateDeadlineSchema |
| src/modules/project-ops/schemas.ts | updateFinancialSummarySchema |
| src/modules/project-ops/schemas.ts | createSubscriptionSchema |
| src/modules/project-ops/schemas.ts | updateSubscriptionSchema |
| src/modules/project-ops/schemas.ts | seriesParamsSchema |
| src/modules/project-ops/schemas.ts | createSeriesSchema |
| src/modules/project-ops/schemas.ts | updateSeriesSchema |
| src/modules/project-ops/schemas.ts | calendarProviderParamsSchema |
| src/modules/project-ops/schemas.ts | connectionParamsSchema |
| src/modules/project-ops/schemas.ts | syncRunsQuerySchema |
| src/modules/project-ops/schemas.ts | costEntryParamsSchema |
| src/modules/project-ops/schemas.ts | createCostEntrySchema |
| src/modules/project-ops/schemas.ts | updateCostEntrySchema |
| src/modules/project-ops/schemas.ts | costEntryListQuerySchema |
| src/modules/project-ops/schemas.ts | financialBreakdownQuerySchema |
| src/modules/project-ops/schemas.ts | renewalsQuerySchema |
| src/modules/projects/context.schemas.ts | projectContextTypeSchema |
| src/modules/projects/context.schemas.ts | userCreatableProjectContextTypeSchema |
| src/modules/projects/context.schemas.ts | projectContextImportanceSchema |
| src/modules/projects/context.schemas.ts | projectContextParamsSchema |
| src/modules/projects/context.schemas.ts | projectContextEntryParamsSchema |
| src/modules/projects/context.schemas.ts | projectContextAttachmentParamsSchema |
| src/modules/projects/context.schemas.ts | projectContextUploadTypeSchema |
| src/modules/projects/context.schemas.ts | createProjectContextEntrySchema |
| src/modules/projects/context.schemas.ts | updateProjectContextEntrySchema |
| src/modules/projects/context.schemas.ts | listProjectContextEntriesQuerySchema |
| src/modules/projects/responsibilities.schemas.ts | responsibilityAreaSchema |
| src/modules/projects/responsibilities.schemas.ts | responsibilityStatusSchema |
| src/modules/projects/responsibilities.schemas.ts | responsibilitySourceSchema |
| src/modules/projects/responsibilities.schemas.ts | responsibilityParamsSchema |
| src/modules/projects/responsibilities.schemas.ts | projectResponsibilitiesParamsSchema |
| src/modules/projects/responsibilities.schemas.ts | listResponsibilitiesQuerySchema |
| src/modules/projects/responsibilities.schemas.ts | createResponsibilitySchema |
| src/modules/projects/responsibilities.schemas.ts | updateResponsibilitySchema |
| src/modules/socrates/actions.schemas.ts | socratesActionTypeSchema |
| src/modules/socrates/actions.schemas.ts | socratesActionStatusSchema |
| src/modules/socrates/actions.schemas.ts | generatePrdPayloadSchema |
| src/modules/socrates/actions.schemas.ts | generateSrsPayloadSchema |
| src/modules/socrates/actions.schemas.ts | contextNotePayloadSchema |
| src/modules/socrates/actions.schemas.ts | createDiagramPayloadSchema |
| src/modules/socrates/actions.schemas.ts | embedDiagramPayloadSchema |
| src/modules/socrates/actions.schemas.ts | codingRequirementsPayloadSchema |
| src/modules/socrates/actions.schemas.ts | createResponsibilityPayloadSchema |
| src/modules/socrates/actions.schemas.ts | assignTaskPayloadSchema |
| src/modules/socrates/actions.schemas.ts | updateTeamMemberResponsibilityPayloadSchema |
| src/modules/socrates/actions.schemas.ts | createCalendarEventPayloadSchema |
| src/modules/socrates/actions.schemas.ts | actionParamsSchema |
| src/modules/socrates/actions.schemas.ts | sessionActionParamsSchema |
| src/modules/socrates/actions.schemas.ts | listActionsQuerySchema |
| src/modules/socrates/actions.schemas.ts | rejectActionBodySchema |
| src/modules/socrates/actions.schemas.ts | createActionBodySchema |
| src/modules/socrates/actions.schemas.ts | suggestedActionSchema |
| src/modules/socrates/schemas.ts | pageContextEnum |
| src/modules/socrates/schemas.ts | selectedRefTypeEnum |
| src/modules/socrates/schemas.ts | viewerStateSchema |
| src/modules/socrates/schemas.ts | createSessionBodySchema |
| src/modules/socrates/schemas.ts | patchContextBodySchema |
| src/modules/socrates/schemas.ts | sessionParamsSchema |
| src/modules/socrates/schemas.ts | projectParamsSchema |
| src/modules/socrates/schemas.ts | streamMessageBodySchema |
| src/modules/socrates/schemas.ts | citationSchema |
| src/modules/socrates/schemas.ts | openTargetRefSchema |
| src/modules/socrates/schemas.ts | answerSchema |

### Inline Zod schemas

| File | Schema | Notes |
| --- | --- | --- |
| src/modules/auth/routes.ts | signupSchema | inline route/service schema |
| src/modules/auth/routes.ts | loginSchema | inline route/service schema |
| src/modules/auth/routes.ts | refreshSchema | inline route/service schema |
| src/modules/brain/routes.ts | projectParamsSchema | inline route/service schema |
| src/modules/projects/context.routes.ts | multipartFieldSchema | inline route/service schema |
| src/modules/projects/routes.ts | createProjectSchema | inline route/service schema |
| src/modules/projects/routes.ts | projectParamsSchema | inline route/service schema |
| src/modules/projects/routes.ts | auditEventsQuerySchema | inline route/service schema |
| src/modules/projects/routes.ts | truthApproverBodySchema | inline route/service schema |
| src/modules/projects/routes.ts | projectRoleSchema | inline route/service schema |
| src/modules/projects/routes.ts | addProjectMemberSchema | inline route/service schema |
| src/modules/diagrams/service.ts | generatedDiagramSchema | inline route/service schema |
| src/modules/documents/document-generation.service.ts | generatedDocumentSchema | inline route/service schema |
| src/modules/socrates/service.ts | suggestionsOutputSchema | inline route/service schema |

### Service-shaped DTO sources

| Module/source | File |
| --- | --- |
| agent-context | src/modules/agent-context/agent-runs.service.ts |
| agent-context | src/modules/agent-context/quality-drift.service.ts |
| agent-context | src/modules/agent-context/service.ts |
| agent-files | src/modules/agent-files/service.ts |
| audit | src/modules/audit/service.ts |
| auth | src/modules/auth/service.ts |
| brain | src/modules/brain/service.ts |
| changes | src/modules/changes/service.ts |
| client-view | src/modules/client-view/client-shares.service.ts |
| client-view | src/modules/client-view/client-view.service.ts |
| coding-requirements | src/modules/coding-requirements/service.ts |
| communications | src/modules/communications/communication-proposals.service.ts |
| communications | src/modules/communications/communications.service.ts |
| communications | src/modules/communications/connectors.service.ts |
| communications | src/modules/communications/impact-resolver.service.ts |
| communications | src/modules/communications/message-indexing.service.ts |
| communications | src/modules/communications/message-ingestion.service.ts |
| communications | src/modules/communications/message-insights.service.ts |
| communications | src/modules/communications/message-normalizer.service.ts |
| communications | src/modules/communications/sync.service.ts |
| communications | src/modules/communications/thread-insights.service.ts |
| communications | src/modules/communications/timeline.service.ts |
| dashboard | src/modules/dashboard/service.ts |
| diagrams | src/modules/diagrams/service.ts |
| documents | src/modules/documents/document-generation.service.ts |
| documents | src/modules/documents/service.ts |
| engineering-evidence | src/modules/engineering-evidence/service.ts |
| fde-readiness | src/modules/fde-readiness/service.ts |
| github | src/modules/github/service.ts |
| live-doc | src/modules/live-doc/service.ts |
| mcp | src/modules/mcp/service.ts |
| project-ops | src/modules/project-ops/calendar-connections.service.ts |
| project-ops | src/modules/project-ops/cost-entries.service.ts |
| project-ops | src/modules/project-ops/recurring.service.ts |
| project-ops | src/modules/project-ops/rollups.service.ts |
| project-ops | src/modules/project-ops/service.ts |
| projects | src/modules/projects/context.service.ts |
| projects | src/modules/projects/responsibilities.service.ts |
| projects | src/modules/projects/service.ts |
| socrates | src/modules/socrates/actions.service.ts |
| socrates | src/modules/socrates/service.ts |


## 8. Auth And JWT Schemas

Source files: `src/modules/auth/routes.ts`, `src/modules/auth/service.ts`, `src/app/auth.ts`, and `src/config/env.ts`.

Runtime facts:

- Signup, login, refresh, logout, and current-user routes are implemented under the auth route module.
- JWT secrets and TTLs come from `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `JWT_ACCESS_TTL`, and `JWT_REFRESH_TTL`.
- Production rejects weak/default JWT secrets in `src/config/env.ts`.
- Internal routes use `internalAuthGuard`; manager-only mutations additionally call manager/project access checks in route/service code.


## 9. Project/Member Schemas

Database models: `Organization`, `User`, `RefreshToken`, `Project`, and `ProjectMember`.

Route and validation sources: `src/modules/projects/routes.ts`.

Runtime invariants:

- Projects belong to an organization through mapped UUID foreign keys.
- Project roles are `manager`, `dev`, and `client` at the route validation layer.
- Project reads and mutations must pass project/org membership checks in service code.


## 10. Document/Viewer/Live-Doc Schemas

Database models: `Document`, `DocumentVersion`, `DocumentSection`, `DocumentChunk`, `DocumentProcessingRun`, `LiveDocSectionDraft`, `LiveDocComment`, and `LiveDocSectionRevision`.

Validation and DTO sources:

| Module/source | File |
| --- | --- |
| documents | src/modules/documents/document-generation.service.ts |
| documents | src/modules/documents/schemas.ts |
| documents | src/modules/documents/service.ts |
| live-doc | src/modules/live-doc/schemas.ts |
| live-doc | src/modules/live-doc/service.ts |

Runtime invariants:

- Uploaded source documents and parsed document versions are source evidence.
- Viewer payloads are section/anchor based.
- Live Doc drafts and comments are separate from accepted Product Brain truth.
- Accepted overlays are derived from accepted changes and do not rewrite source document sections.


## 11. Product Brain/Artifact/Graph Schemas

Database models: `ArtifactVersion`, `BrainNode`, `BrainEdge`, and `BrainSectionLink`.

Validation sources:

| File | Schema |
| --- | --- |
| src/modules/brain/schemas.ts | evidenceRefSchema |
| src/modules/brain/schemas.ts | sourcePackageSchema |
| src/modules/brain/schemas.ts | clarifiedBriefSchema |
| src/modules/brain/schemas.ts | brainGraphNodeSchema |
| src/modules/brain/schemas.ts | brainGraphEdgeSchema |
| src/modules/brain/schemas.ts | brainGraphSchema |
| src/modules/brain/schemas.ts | productBrainSchema |

Runtime invariants:

- Source Package, Clarified Brief, Brain Graph, and Product Brain are artifact versions.
- Exactly one current accepted Product Brain per project is enforced by service behavior and database indexes.
- Brain nodes and section links retain source evidence through UUID references.


## 12. Change Proposal / Decision Schemas

Database models: `SpecChangeProposal`, `SpecChangeLink`, and `DecisionRecord`.

Validation sources:

| File | Schema |
| --- | --- |
| src/modules/changes/schemas.ts | proposalParamsSchema |
| src/modules/changes/schemas.ts | createProposalSchema |

Runtime invariants:

- A needs-review proposal is not accepted truth.
- Only manager acceptance applies truth changes.
- Accepted proposals create newer Product Brain versions and populate accepted brain version linkage.
- Proposal links preserve affected document sections, affected brain nodes, source messages, and source threads when applicable.


## 13. Communication Connector/Provider Schemas

Database models: `CommunicationConnector`, `CommunicationSyncRun`, `OAuthState`, and `ProviderWebhookEvent`.

Provider type exports:

| File | Export |
| --- | --- |
| src/lib/communications/provider-normalized-types.ts | NormalizedParticipant |
| src/lib/communications/provider-normalized-types.ts | NormalizedAttachment |
| src/lib/communications/provider-normalized-types.ts | NormalizedThread |
| src/lib/communications/provider-normalized-types.ts | NormalizedMessage |
| src/lib/communications/provider-normalized-types.ts | NormalizedCommunicationBatch |
| src/lib/communications/provider-types.ts | communicationProviders |
| src/lib/communications/provider-types.ts | CommunicationProviderName |
| src/lib/communications/provider-types.ts | implementedCommunicationProviders |

Communication validation schemas:

| File | Schema |
| --- | --- |
| src/modules/communications/insight-classifier.prompt.ts | insightRefSchema |
| src/modules/communications/insight-classifier.prompt.ts | communicationInsightOutputSchema |
| src/modules/communications/schemas.ts | communicationProviderSchema |
| src/modules/communications/schemas.ts | connectorStatusSchema |
| src/modules/communications/schemas.ts | syncTypeSchema |
| src/modules/communications/schemas.ts | syncStatusSchema |
| src/modules/communications/schemas.ts | jobRunStatusSchema |
| src/modules/communications/schemas.ts | communicationMessageTypeSchema |
| src/modules/communications/schemas.ts | messageInsightTypeSchema |
| src/modules/communications/schemas.ts | messageInsightStatusSchema |
| src/modules/communications/schemas.ts | projectParamsSchema |
| src/modules/communications/schemas.ts | connectorParamsSchema |
| src/modules/communications/schemas.ts | providerConnectParamsSchema |
| src/modules/communications/schemas.ts | oauthCallbackQuerySchema |
| src/modules/communications/schemas.ts | webhookChallengeQuerySchema |
| src/modules/communications/schemas.ts | threadParamsSchema |
| src/modules/communications/schemas.ts | messageParamsSchema |
| src/modules/communications/schemas.ts | messageInsightParamsSchema |
| src/modules/communications/schemas.ts | connectorPatchBodySchema |
| src/modules/communications/schemas.ts | connectorListQuerySchema |
| src/modules/communications/schemas.ts | syncQuerySchema |
| src/modules/communications/schemas.ts | jobRunQuerySchema |
| src/modules/communications/schemas.ts | connectorSyncBodySchema |
| src/modules/communications/schemas.ts | participantSchema |
| src/modules/communications/schemas.ts | attachmentSchema |
| src/modules/communications/schemas.ts | manualImportThreadSchema |
| src/modules/communications/schemas.ts | manualImportMessageSchema |
| src/modules/communications/schemas.ts | manualImportBodySchema |
| src/modules/communications/schemas.ts | firefliesParticipantSchema |
| src/modules/communications/schemas.ts | firefliesTranscriptSegmentSchema |
| src/modules/communications/schemas.ts | firefliesTranscriptImportBodySchema |
| src/modules/communications/schemas.ts | communicationImportBodySchema |
| src/modules/communications/schemas.ts | timelineQuerySchema |
| src/modules/communications/schemas.ts | threadListQuerySchema |
| src/modules/communications/schemas.ts | messageInsightListQuerySchema |

Runtime facts:

- Providers are defined by the Prisma `CommunicationProvider` enum and module Zod schemas: `manual_import`, `slack`, `gmail`, `outlook`, `microsoft_teams`, `whatsapp_business`, `fireflies_ai`, `clickup`, and `granola`.
- Connector statuses are `pending_auth`, `connected`, `syncing`, `error`, and `revoked`.
- Provider readiness DTOs expose state, missing configuration names, and deferred capabilities only; they must not expose secret values.
- Raw OAuth tokens are credential-vault material. Prisma connector rows store internal vault references only, and API DTOs strip those references.


## 14. Message/Thread/Insight Schemas

Database models: `CommunicationThread`, `CommunicationMessage`, `CommunicationMessageRevision`, `CommunicationAttachment`, `CommunicationMessageChunk`, `MessageInsight`, and `ThreadInsight`.

Runtime invariants:

- Raw messages are source evidence, not truth.
- Provider edits create revisions before current body updates.
- Provider deletes soft-mark evidence with provider-delete fields; accepted provenance remains inspectable.
- Message chunks carry project/thread/message/provider metadata for retrieval.
- Message and thread insights are review signals only.
- Insight statuses are detected, ignored, converted_to_proposal, converted_to_decision, and superseded.


## 15. Socrates Session/Message/Answer Schemas

Database models: `SocratesSession`, `SocratesMessage`, `SocratesCitation`, `SocratesOpenTarget`, and `SocratesSuggestion`.

Validation schemas:

| File | Schema |
| --- | --- |
| src/modules/socrates/actions.schemas.ts | socratesActionTypeSchema |
| src/modules/socrates/actions.schemas.ts | socratesActionStatusSchema |
| src/modules/socrates/actions.schemas.ts | generatePrdPayloadSchema |
| src/modules/socrates/actions.schemas.ts | generateSrsPayloadSchema |
| src/modules/socrates/actions.schemas.ts | contextNotePayloadSchema |
| src/modules/socrates/actions.schemas.ts | createDiagramPayloadSchema |
| src/modules/socrates/actions.schemas.ts | embedDiagramPayloadSchema |
| src/modules/socrates/actions.schemas.ts | codingRequirementsPayloadSchema |
| src/modules/socrates/actions.schemas.ts | createResponsibilityPayloadSchema |
| src/modules/socrates/actions.schemas.ts | assignTaskPayloadSchema |
| src/modules/socrates/actions.schemas.ts | updateTeamMemberResponsibilityPayloadSchema |
| src/modules/socrates/actions.schemas.ts | createCalendarEventPayloadSchema |
| src/modules/socrates/actions.schemas.ts | actionParamsSchema |
| src/modules/socrates/actions.schemas.ts | sessionActionParamsSchema |
| src/modules/socrates/actions.schemas.ts | listActionsQuerySchema |
| src/modules/socrates/actions.schemas.ts | rejectActionBodySchema |
| src/modules/socrates/actions.schemas.ts | createActionBodySchema |
| src/modules/socrates/actions.schemas.ts | suggestedActionSchema |
| src/modules/socrates/schemas.ts | pageContextEnum |
| src/modules/socrates/schemas.ts | selectedRefTypeEnum |
| src/modules/socrates/schemas.ts | viewerStateSchema |
| src/modules/socrates/schemas.ts | createSessionBodySchema |
| src/modules/socrates/schemas.ts | patchContextBodySchema |
| src/modules/socrates/schemas.ts | sessionParamsSchema |
| src/modules/socrates/schemas.ts | projectParamsSchema |
| src/modules/socrates/schemas.ts | streamMessageBodySchema |
| src/modules/socrates/schemas.ts | citationSchema |
| src/modules/socrates/schemas.ts | openTargetRefSchema |
| src/modules/socrates/schemas.ts | answerSchema |

Runtime invariants:

- Socrates sessions and messages are project/user scoped.
- Answer generation uses strict answer, citation, and open-target schemas from `src/modules/socrates/schemas.ts`.
- Socrates explains and navigates evidence; it is not a source of truth.


## 16. Citation/Open-Target Schemas

Source: `src/modules/socrates/schemas.ts`.

Current citation types and open target unions are defined by `citationSchema` and `openTargetRefSchema`. Backend validation drops hallucinated citations and open targets that do not resolve to project-scoped evidence. Client contexts block internal communication, change, and decision targets.

Part 7 adds internal `coding_requirements` citations/open-targets for accepted engineering-requirements artifacts. Open targets resolve to `ProjectCodingRequirements` plus its accepted `engineering_requirements` `ArtifactVersion`; client contexts block them.


## 17. RAG/Retrieval/Evidence Schemas

Sources:

- `src/modules/socrates/actions.routes.ts`
- `src/modules/socrates/actions.schemas.ts`
- `src/modules/socrates/actions.service.ts`
- `src/modules/socrates/answer-finalizer.ts`
- `src/modules/socrates/evidence.ts`
- `src/modules/socrates/index.ts`
- `src/modules/socrates/prompts.ts`
- `src/modules/socrates/retrieval-confidence.ts`
- `src/modules/socrates/routes.ts`
- `src/modules/socrates/schemas.ts`
- `src/modules/socrates/service.ts`
- `src/modules/socrates/validation.ts`
- `src/lib/retrieval/brain-evidence.ts`
- `src/lib/retrieval/chunking.ts`
- `src/lib/retrieval/cohere-reranker.ts`
- `src/lib/retrieval/contextualize.ts`
- `src/lib/retrieval/domains.ts`
- `src/lib/retrieval/evidence-pack.ts`
- `src/lib/retrieval/graph-expansion.ts`
- `src/lib/retrieval/hard-query.ts`
- `src/lib/retrieval/hybrid.ts`
- `src/lib/retrieval/intent.ts`
- `src/lib/retrieval/lexical.ts`
- `src/lib/retrieval/llm-reranker.ts`
- `src/lib/retrieval/planner.ts`
- `src/lib/retrieval/rerank-provider.ts`
- `src/lib/retrieval/rerank.ts`
- `src/lib/retrieval/types.ts`
- `src/lib/retrieval/vector.ts`

Eval sources:

- `evals/helpers/case-bank.ts`
- `evals/helpers/fixture-world.ts`
- `evals/helpers/gates.ts`
- `evals/helpers/io.ts`
- `evals/helpers/report.ts`
- `evals/helpers/schemas.ts`
- `evals/helpers/scoring/messages.ts`
- `evals/helpers/scoring/socrates.ts`
- `evals/helpers/types.ts`
- `docs/evals/README.md`
- `docs/fixtures/evals/golden_projects/ai_chatbot_product/accepted_proposals.json`
- `docs/fixtures/evals/golden_projects/ai_chatbot_product/brain_graph.json`
- `docs/fixtures/evals/golden_projects/ai_chatbot_product/communications.json`
- `docs/fixtures/evals/golden_projects/ai_chatbot_product/dashboard_snapshot.json`
- `docs/fixtures/evals/golden_projects/ai_chatbot_product/decisions.json`
- `docs/fixtures/evals/golden_projects/ai_chatbot_product/expected_message_intelligence.jsonl`
- `docs/fixtures/evals/golden_projects/ai_chatbot_product/expected_socrates.jsonl`
- `docs/fixtures/evals/golden_projects/ai_chatbot_product/fixture.json`
- `docs/fixtures/evals/golden_projects/ai_chatbot_product/prd.md`
- `docs/fixtures/evals/golden_projects/ai_chatbot_product/product_brain.json`
- `docs/fixtures/evals/golden_projects/ai_chatbot_product/rejected_proposals.json`
- `docs/fixtures/evals/golden_projects/ai_chatbot_product/srs.md`
- `docs/fixtures/evals/golden_projects/ai_chatbot_product/supporting_docs.json`
- `docs/fixtures/evals/golden_projects/ai_chatbot_product/viewer_sections.json`
- `docs/fixtures/evals/golden_projects/fintech_onboarding_app/accepted_proposals.json`
- `docs/fixtures/evals/golden_projects/fintech_onboarding_app/brain_graph.json`
- `docs/fixtures/evals/golden_projects/fintech_onboarding_app/communications.json`
- `docs/fixtures/evals/golden_projects/fintech_onboarding_app/dashboard_snapshot.json`
- `docs/fixtures/evals/golden_projects/fintech_onboarding_app/decisions.json`
- `docs/fixtures/evals/golden_projects/fintech_onboarding_app/expected_message_intelligence.jsonl`
- `docs/fixtures/evals/golden_projects/fintech_onboarding_app/expected_socrates.jsonl`
- `docs/fixtures/evals/golden_projects/fintech_onboarding_app/fixture.json`
- `docs/fixtures/evals/golden_projects/fintech_onboarding_app/prd.md`
- `docs/fixtures/evals/golden_projects/fintech_onboarding_app/product_brain.json`
- `docs/fixtures/evals/golden_projects/fintech_onboarding_app/rejected_proposals.json`
- `docs/fixtures/evals/golden_projects/fintech_onboarding_app/srs.md`
- `docs/fixtures/evals/golden_projects/fintech_onboarding_app/supporting_docs.json`
- `docs/fixtures/evals/golden_projects/fintech_onboarding_app/viewer_sections.json`
- `docs/fixtures/evals/golden_projects/logistics_dispatch_app/accepted_proposals.json`
- `docs/fixtures/evals/golden_projects/logistics_dispatch_app/brain_graph.json`
- `docs/fixtures/evals/golden_projects/logistics_dispatch_app/communications.json`
- `docs/fixtures/evals/golden_projects/logistics_dispatch_app/dashboard_snapshot.json`
- `docs/fixtures/evals/golden_projects/logistics_dispatch_app/decisions.json`
- `docs/fixtures/evals/golden_projects/logistics_dispatch_app/expected_message_intelligence.jsonl`
- `docs/fixtures/evals/golden_projects/logistics_dispatch_app/expected_socrates.jsonl`
- `docs/fixtures/evals/golden_projects/logistics_dispatch_app/fixture.json`
- `docs/fixtures/evals/golden_projects/logistics_dispatch_app/prd.md`
- `docs/fixtures/evals/golden_projects/logistics_dispatch_app/product_brain.json`
- `docs/fixtures/evals/golden_projects/logistics_dispatch_app/rejected_proposals.json`
- `docs/fixtures/evals/golden_projects/logistics_dispatch_app/srs.md`
- `docs/fixtures/evals/golden_projects/logistics_dispatch_app/supporting_docs.json`
- `docs/fixtures/evals/golden_projects/logistics_dispatch_app/viewer_sections.json`
- `docs/fixtures/evals/golden_projects/marketplace_mvp/accepted_proposals.json`
- `docs/fixtures/evals/golden_projects/marketplace_mvp/brain_graph.json`
- `docs/fixtures/evals/golden_projects/marketplace_mvp/communications.json`
- `docs/fixtures/evals/golden_projects/marketplace_mvp/dashboard_snapshot.json`
- `docs/fixtures/evals/golden_projects/marketplace_mvp/decisions.json`
- `docs/fixtures/evals/golden_projects/marketplace_mvp/expected_message_intelligence.jsonl`
- `docs/fixtures/evals/golden_projects/marketplace_mvp/expected_socrates.jsonl`
- `docs/fixtures/evals/golden_projects/marketplace_mvp/fixture.json`
- `docs/fixtures/evals/golden_projects/marketplace_mvp/prd.md`
- `docs/fixtures/evals/golden_projects/marketplace_mvp/product_brain.json`
- `docs/fixtures/evals/golden_projects/marketplace_mvp/rejected_proposals.json`
- `docs/fixtures/evals/golden_projects/marketplace_mvp/srs.md`
- `docs/fixtures/evals/golden_projects/marketplace_mvp/supporting_docs.json`
- `docs/fixtures/evals/golden_projects/marketplace_mvp/viewer_sections.json`
- `docs/fixtures/evals/golden_projects/saas_admin_dashboard/accepted_proposals.json`
- `docs/fixtures/evals/golden_projects/saas_admin_dashboard/brain_graph.json`
- `docs/fixtures/evals/golden_projects/saas_admin_dashboard/communications.json`
- `docs/fixtures/evals/golden_projects/saas_admin_dashboard/dashboard_snapshot.json`
- `docs/fixtures/evals/golden_projects/saas_admin_dashboard/decisions.json`
- `docs/fixtures/evals/golden_projects/saas_admin_dashboard/expected_message_intelligence.jsonl`
- `docs/fixtures/evals/golden_projects/saas_admin_dashboard/expected_socrates.jsonl`
- `docs/fixtures/evals/golden_projects/saas_admin_dashboard/fixture.json`
- `docs/fixtures/evals/golden_projects/saas_admin_dashboard/prd.md`
- `docs/fixtures/evals/golden_projects/saas_admin_dashboard/product_brain.json`
- `docs/fixtures/evals/golden_projects/saas_admin_dashboard/rejected_proposals.json`
- `docs/fixtures/evals/golden_projects/saas_admin_dashboard/srs.md`
- `docs/fixtures/evals/golden_projects/saas_admin_dashboard/supporting_docs.json`
- `docs/fixtures/evals/golden_projects/saas_admin_dashboard/viewer_sections.json`

Exported eval schemas:

| File | Schema |
| --- | --- |
| evals/helpers/schemas.ts | projectFixtureKeySchema |
| evals/helpers/schemas.ts | socratesEvalCategorySchema |
| evals/helpers/schemas.ts | messageEvalCategorySchema |
| evals/helpers/schemas.ts | tokenBudgetExpectationSchema |
| evals/helpers/schemas.ts | socratesEvalCaseSchema |
| evals/helpers/schemas.ts | messageEvalCaseSchema |
| evals/helpers/schemas.ts | goldenProjectFixtureSchema |

Runtime invariants:

- Retrieval candidates are project/org scoped.
- Current-truth questions prioritize accepted Product Brain, accepted changes, and accepted decisions.
- Provenance/origin questions can retrieve original document sections and internal communication messages where role-safe.
- Deleted provider messages are excluded from normal retrieval unless explicitly needed for history/provenance behavior.
- Same-source citation caps and context budgets are controlled by `SOCRATES_*` env variables.


## 18. Dashboard Snapshot Schemas

Database model: `DashboardSnapshot`.

Validation schemas:

| File | Schema |
| --- | --- |
| src/modules/dashboard/schemas.ts | projectParamsSchema |
| src/modules/dashboard/schemas.ts | generalDashboardQuerySchema |
| src/modules/dashboard/schemas.ts | projectDashboardQuerySchema |
| src/modules/dashboard/schemas.ts | dashboardFileParamsSchema |
| src/modules/dashboard/schemas.ts | dashboardContextSnapshotSchema |

Runtime invariants:

- Dashboard is a snapshot-backed read model.
- General dashboard is manager-only; project dashboard is manager plus assigned dev.
- Dashboard shows freshness and review pressure; it does not mutate Product Brain, documents, proposals, decisions, or communication truth.


## 19. Client Portal/Share Schemas

Database model: `ProjectClientShare`.

Route source: `src/modules/client-view/client-view.routes.ts`.

Runtime invariants:

- Client access is tokenized and does not use internal JWT routes.
- Client-safe projections strip raw communication bodies, message IDs, thread IDs, provider references, connector metadata, job payloads, proposal internals, internal decisions, and ops internals.


## 20. Feature 7 Project-Ops Schemas

Database models include project events, deadlines, financial summaries, and subscriptions where present in the Prisma model section.

Validation and DTO sources:

| Module/source | File |
| --- | --- |
| project-ops | src/modules/project-ops/authz.ts |
| project-ops | src/modules/project-ops/calendar-connections.service.ts |
| project-ops | src/modules/project-ops/cost-entries.service.ts |
| project-ops | src/modules/project-ops/read-models.ts |
| project-ops | src/modules/project-ops/recurring.service.ts |
| project-ops | src/modules/project-ops/rollups.service.ts |
| project-ops | src/modules/project-ops/routes.ts |
| project-ops | src/modules/project-ops/schemas.ts |
| project-ops | src/modules/project-ops/service.ts |

Runtime boundary:

- Project ops is supporting context for dashboard/Socrates/client summaries.
- It must not dominate Dashboard or become finance/accounting/HR truth.


## 21. Feature 8 Automation/Calendar/Cost Schemas

Feature 8 runtime sources are under `src/modules/project-ops` and the `sync_calendar_connection` job. Active database models and enums are listed exactly in the Prisma sections above. `materialize_recurring_events` is absent from `JobNames`; do not treat it as an active runtime job unless the code adds it.


## 22. Job/Worker Payload Schemas

Job sources: `src/lib/jobs/types.ts`, `src/lib/jobs/handlers.ts`, `src/lib/jobs/keys.ts`, `src/lib/jobs/policy.ts`, `src/setup-context.ts`, and `src/worker.ts`.

Implemented jobs from `JobNames`:

| Job name | Const key |
| --- | --- |
| parse_document | parseDocument |
| chunk_document | chunkDocument |
| embed_document_chunks | embedDocumentChunks |
| generate_source_package | generateSourcePackage |
| generate_clarified_brief | generateClarifiedBrief |
| generate_brain_graph | generateBrainGraph |
| generate_product_brain | generateProductBrain |
| generate_live_doc | generateLiveDoc |
| apply_accepted_change | applyAcceptedChange |
| precompute_socrates_suggestions | precomputeSocratesSuggestions |
| refresh_dashboard_snapshot | refreshDashboardSnapshot |
| sync_communication_connector | syncCommunicationConnector |
| ingest_communication_batch | ingestCommunicationBatch |
| index_communication_message | indexCommunicationMessage |
| index_project_context_entry | indexProjectContextEntry |
| classify_message_insight | classifyMessageInsight |
| classify_thread_insight | classifyThreadInsight |
| generate_change_proposal_from_insight | generateChangeProposalFromInsight |
| sync_calendar_connection | syncCalendarConnection |

Payload schemas from `src/lib/jobs/handlers.ts`:

| Job | Payload schema | Shape |
| --- | --- | --- |
| parse_document | documentVersionPayloadSchema | { documentVersionId: uuid, parseRevision: nonnegative int } |
| chunk_document | documentVersionPayloadSchema | { documentVersionId: uuid, parseRevision: nonnegative int } |
| embed_document_chunks | documentVersionPayloadSchema | { documentVersionId: uuid, parseRevision: nonnegative int } |
| generate_source_package | projectPayloadSchema | { projectId: uuid } |
| generate_clarified_brief | projectPayloadSchema | { projectId: uuid } |
| generate_brain_graph | projectPayloadSchema | { projectId: uuid } |
| generate_product_brain | projectPayloadSchema | { projectId: uuid } |
| generate_live_doc | liveDocPayloadSchema | { projectId: uuid, actorUserId?: uuid, proposalId?: uuid, reason?: string } |
| apply_accepted_change | acceptedChangePayloadSchema | { projectId: uuid, proposalId: uuid } |
| precompute_socrates_suggestions | socratesSuggestionPayloadSchema | { projectId: uuid, sessionId: uuid } |
| refresh_dashboard_snapshot | dashboardPayloadSchema | { scope: general\|project, orgId: uuid, projectId?: uuid, reason?: string, idempotencyKey?: string } |
| sync_communication_connector | connectorSyncPayloadSchema | { connectorId: uuid, projectId: uuid, syncType, syncRunId: uuid, idempotencyKey? } |
| ingest_communication_batch | ingestBatchPayloadSchema | { projectId: uuid, connectorId: uuid, provider, syncRunId?: uuid, threads: provider refs, messages: provider refs } |
| index_communication_message | messagePayloadSchema | { messageId: uuid, idempotencyKey? } |
| index_project_context_entry | projectContextPayloadSchema | { contextId: uuid, idempotencyKey? } |
| classify_message_insight | messageClassificationPayloadSchema | { messageId: uuid, projectId: uuid, idempotencyKey? } |
| classify_thread_insight | threadClassificationPayloadSchema | { threadId: uuid, projectId: uuid, idempotencyKey? } |
| generate_change_proposal_from_insight | proposalFromInsightPayloadSchema | { projectId: uuid, insightId?: uuid xor threadInsightId?: uuid } |
| sync_calendar_connection | calendarSyncPayloadSchema | { connectionId: uuid, projectId: uuid, syncType, syncRunId: uuid, idempotencyKey? } |

Runtime invariants:

- Handlers parse payloads with Zod before side effects.
- Idempotency keys are generated in `src/lib/jobs/keys.ts`.
- Retry/backoff defaults come from `src/lib/jobs/policy.ts` and env config.
- Worker and inline paths use the shared handler factory.
- Job failures are visible through persisted `JobRun` records.


## 23. Env/Config Schema

Source: `src/config/env.ts`.

| Variable | Zod expression | Default | Required | Sensitive |
| --- | --- | --- | --- | --- |
| NODE_ENV | z.enum(["development", "test", "production"]).default("development") | "development" | no | no |
| DEPLOYMENT_ENV | z.enum(["development", "test", "staging", "production"]).optional() | - | no | no |
| PORT | z.coerce.number().int().positive().default(3000) | 3000 | no | no |
| HOST | z.string().default("0.0.0.0") | "0.0.0.0" | no | no |
| LOG_LEVEL | z.enum(["fatal", "error", "warn", "info", "debug", "trace"]).default("info") | "info" | no | no |
| APP_BASE_URL | z.string().url() | - | yes | no |
| FRONTEND_BASE_URL | optionalBlankString(z.string().url()) | - | yes | no |
| CLIENT_PORTAL_BASE_URL | optionalBlankString(z.string().url()) | - | yes | no |
| CORS_ALLOWED_ORIGINS | z.string().default("http://localhost:3001") | "http://localhost:3001" | no | no |
| SECURITY_HEADERS_ENABLED | booleanString("true") | - | yes | no |
| RATE_LIMIT_ENABLED | booleanString("true") | - | yes | no |
| RATE_LIMIT_MAX | z.coerce.number().int().min(1).max(100000).default(1000) | 1000 | no | no |
| RATE_LIMIT_WINDOW_MS | z.coerce.number().int().min(1000).max(86400000).default(60000) | 60000 | no | no |
| AUTH_RATE_LIMIT_MAX | z.coerce.number().int().min(1).max(10000).default(20) | 20 | no | no |
| AUTH_RATE_LIMIT_WINDOW_MS | z.coerce.number().int().min(1000).max(86400000).default(60000) | 60000 | no | no |
| CLIENT_RATE_LIMIT_MAX | z.coerce.number().int().min(1).max(100000).default(120) | 120 | no | no |
| CLIENT_RATE_LIMIT_WINDOW_MS | z.coerce.number().int().min(1000).max(86400000).default(60000) | 60000 | no | no |
| WEBHOOK_RATE_LIMIT_MAX | z.coerce.number().int().min(1).max(100000).default(300) | 300 | no | no |
| WEBHOOK_RATE_LIMIT_WINDOW_MS | z.coerce.number().int().min(1000).max(86400000).default(60000) | 60000 | no | no |
| UPLOAD_RATE_LIMIT_MAX | z.coerce.number().int().min(1).max(10000).default(20) | 20 | no | no |
| UPLOAD_RATE_LIMIT_WINDOW_MS | z.coerce.number().int().min(1000).max(86400000).default(60000) | 60000 | no | no |
| SOCRATES_STREAM_RATE_LIMIT_MAX | z.coerce.number().int().min(1).max(10000).default(60) | 60 | no | no |
| SOCRATES_STREAM_RATE_LIMIT_WINDOW_MS | z.coerce.number().int().min(1000).max(86400000).default(60000) | 60000 | no | no |
| TRACE_EXPORTER_OTLP_ENDPOINT | optionalBlankString(z.string().url()) | - | yes | no |
| ERROR_AGGREGATION_DSN | optionalBlankString(z.string().url()) | - | yes | no |
| UPTIME_CHECK_URLS | z.string().default("") | "" | no | no |
| MVP_MODE | booleanString("false") | - | yes | no |
| MVP_EQUAL_PROJECT_ACCESS | booleanString("false") | - | yes | no |
| MVP_ENABLED_COMMUNICATION_PROVIDERS | communicationProviderList("manual_import,fireflies_ai,slack,clickup,granola,microsoft_teams") | - | yes | no |
| MVP_ENABLE_ADVANCED_CONNECTORS | booleanString("false") | - | yes | no |
| MVP_ENABLE_CLIENT_PORTAL | booleanString("true") | - | yes | no |
| MVP_ENABLE_AUDIO_TRANSCRIPTION | booleanString("false") | - | yes | no |
| MVP_ENABLE_PROJECT_FINANCE | booleanString("false") | - | yes | no |
| MVP_ENABLE_PROJECT_SUBSCRIPTIONS | booleanString("false") | - | yes | no |
| MVP_ENABLE_CALENDAR_SYNC | booleanString("false") | - | yes | no |
| MVP_ENABLE_CALENDLY | booleanString("false") | - | yes | no |
| MVP_SIMPLE_CHANGE_APPLY | booleanString("false") | - | yes | no |
| MVP_REQUIRE_MANAGER_APPROVAL | booleanString("true") | - | yes | no |
| MVP_SHOW_VERSION_HISTORY | booleanString("true") | - | yes | no |
| MVP_ENABLE_IMAGE_CONTEXT | booleanString("true") | - | yes | no |
| MVP_ENABLE_IMAGE_VISION_SUMMARY | booleanString("false") | - | yes | no |
| MVP_IMAGE_CONTEXT_MAX_FILE_SIZE_BYTES | z.coerce | - | yes | no |
| MVP_CONTEXT_ATTACHMENT_MAX_FILE_SIZE_BYTES | z.coerce | - | yes | no |
| MVP_IMAGE_CONTEXT_ALLOWED_MIME_TYPES | csvList("image/png,image/jpeg,image/webp") | - | yes | no |
| MVP_CONTEXT_ALLOWED_FILE_MIME_TYPES | csvList( | - | yes | no |
| DATABASE_URL | z.string().min(1) | - | yes | yes |
| DIRECT_URL | z.string().optional() | - | no | yes |
| REDIS_URL | z.string().default("redis://localhost:6379") | "redis://localhost:6379" | no | yes |
| QUEUE_MODE | z.enum(["bullmq", "inline"]).default("bullmq") | "bullmq" | no | no |
| QUEUE_PREFIX | z.string().default("orchestra") | "orchestra" | no | no |
| WORKER_CONCURRENCY | z.coerce.number().int().min(1).max(50).default(5) | 5 | no | no |
| JOB_DEFAULT_ATTEMPTS | z.coerce.number().int().min(1).max(10).default(3) | 3 | no | no |
| JOB_DEFAULT_BACKOFF_MS | z.coerce.number().int().min(50).max(60_000).default(1_000) | 1_000 | no | no |
| STORAGE_DRIVER | z.enum(["local", "s3"]).default("local") | "local" | no | no |
| STORAGE_LOCAL_ROOT | z.string().default("./storage") | "./storage" | no | no |
| SIGNED_URL_TTL_SECONDS | z.coerce.number().int().positive().default(3600) | 3600 | no | no |
| MAX_FILE_SIZE_BYTES | z.coerce.number().int().min(1).max(500 * 1024 * 1024).default(100 * 1024 * 1024) | 100 * 1024 * 1024 | no | no |
| S3_BUCKET | z.string().optional() | - | no | no |
| S3_REGION | z.string().optional() | - | no | no |
| S3_ENDPOINT | z.string().optional() | - | no | no |
| S3_ACCESS_KEY_ID | z.string().optional() | - | no | yes |
| S3_SECRET_ACCESS_KEY | z.string().optional() | - | no | yes |
| JWT_ACCESS_SECRET | z.string().min(16) | - | yes | yes |
| JWT_REFRESH_SECRET | z.string().min(16) | - | yes | yes |
| JWT_ACCESS_TTL | z.string().default("15m") | "15m" | no | no |
| JWT_REFRESH_TTL | z.string().default("30d") | "30d" | no | no |
| SIGNUP_MODE | z.enum(["open", "invite_only", "disabled"]).default("open") | "open" | no | no |
| SIGNUP_ALLOWED_EMAIL_DOMAINS | z.string().default("") | "" | no | no |
| PASSWORD_HASH_COST | z.coerce.number().int().min(8).max(15).default(12) | 12 | no | yes |
| ANTHROPIC_API_KEY | z.string().optional() | - | no | yes |
| ANTHROPIC_MODEL_REASONING | z.string().default("claude-3-7-sonnet-latest") | "claude-3-7-sonnet-latest" | no | yes |
| OPENAI_API_KEY | z.string().optional() | - | no | yes |
| OPENAI_EMBEDDING_MODEL | z.string().default("text-embedding-3-small") | "text-embedding-3-small" | no | yes |
| OPENAI_TRANSCRIPTION_MODEL | z.string().default("gpt-4o-mini-transcribe") | "gpt-4o-mini-transcribe" | no | yes |
| SOCRATES_MODEL_FAST | z.string().default("claude-3-7-sonnet-latest") | "claude-3-7-sonnet-latest" | no | no |
| SOCRATES_MODEL_HIGH_QUALITY | z.string().default("claude-3-7-sonnet-latest") | "claude-3-7-sonnet-latest" | no | no |
| SOCRATES_MODEL_FALLBACK | z.string().default("claude-3-7-sonnet-latest") | "claude-3-7-sonnet-latest" | no | no |
| SOCRATES_CLASSIFIER_MODEL | z.string().default("claude-3-7-sonnet-latest") | "claude-3-7-sonnet-latest" | no | no |
| SOCRATES_SUMMARY_MODEL | z.string().default("claude-3-7-sonnet-latest") | "claude-3-7-sonnet-latest" | no | no |
| SOCRATES_MODEL_STRATEGY | z.enum(["auto", "fast", "high_quality"]).default("auto") | "auto" | no | no |
| SOCRATES_ENABLE_RERANKER | z.enum(["auto", "true", "false"]).default("auto") | "auto" | no | no |
| SOCRATES_ENABLE_MODEL_FALLBACK | z | - | yes | no |
| SOCRATES_ENABLE_EVIDENCE_ONLY_DEGRADED_MODE | z | - | yes | no |
| SOCRATES_MODEL_FAST_INPUT_COST_PER_1M | z.coerce.number().min(0).default(0) | 0 | no | no |
| SOCRATES_MODEL_FAST_OUTPUT_COST_PER_1M | z.coerce.number().min(0).default(0) | 0 | no | no |
| SOCRATES_MODEL_HIGH_QUALITY_INPUT_COST_PER_1M | z.coerce.number().min(0).default(0) | 0 | no | no |
| SOCRATES_MODEL_HIGH_QUALITY_OUTPUT_COST_PER_1M | z.coerce.number().min(0).default(0) | 0 | no | no |
| SOCRATES_MODEL_FALLBACK_INPUT_COST_PER_1M | z.coerce.number().min(0).default(0) | 0 | no | no |
| SOCRATES_MODEL_FALLBACK_OUTPUT_COST_PER_1M | z.coerce.number().min(0).default(0) | 0 | no | no |
| SOCRATES_EMBEDDING_COST_PER_1M | z.coerce.number().min(0).default(0) | 0 | no | no |
| SOCRATES_RERANK_COST_PER_1K | z.coerce.number().min(0).default(0) | 0 | no | no |
| SLACK_CLIENT_ID | z.string().optional() | - | no | no |
| SLACK_CLIENT_SECRET | z.string().optional() | - | no | yes |
| SLACK_SIGNING_SECRET | z.string().optional() | - | no | yes |
| SLACK_REDIRECT_URI | z.string().url().optional() | - | no | no |
| GOOGLE_CLIENT_ID | z.string().optional() | - | no | no |
| GOOGLE_CLIENT_SECRET | z.string().optional() | - | no | yes |
| GOOGLE_REDIRECT_URI | z.string().url().optional() | - | no | no |
| GOOGLE_PUBSUB_TOPIC | z.string().optional() | - | no | no |
| MICROSOFT_CLIENT_ID | z.string().optional() | - | no | no |
| MICROSOFT_CLIENT_SECRET | z.string().optional() | - | no | yes |
| MICROSOFT_REDIRECT_URI | z.string().url().optional() | - | no | no |
| MICROSOFT_TENANT_ID | z.string().default("common") | "common" | no | no |
| WHATSAPP_WEBHOOK_VERIFY_TOKEN | z.string().optional() | - | no | yes |
| WHATSAPP_APP_SECRET | z.string().optional() | - | no | yes |
| WHATSAPP_READINESS_MODE | z.enum(["disabled", "webhook_inbound"]).default("disabled") | "disabled" | no | no |
| FIREFLIES_READINESS_MODE | z | - | yes | no |
| FIREFLIES_API_BASE_URL | z.string().url().default("https://api.fireflies.ai/graphql") | "https://api.fireflies.ai/graphql" | no | no |
| FIREFLIES_API_KEY | z.string().optional() | - | no | yes |
| FIREFLIES_WEBHOOK_SECRET | z.string().optional() | - | no | yes |
| FIREFLIES_SYNC_BATCH_SIZE | z.coerce.number().int().min(1).max(50).default(50) | 50 | no | no |
| FIREFLIES_SYNC_MAX_BACKFILL_DAYS | z.coerce.number().int().min(1).max(365).default(30) | 30 | no | no |
| FIREFLIES_SYNC_TIMEOUT_MS | z.coerce.number().int().min(1000).max(120_000).default(30_000) | 30_000 | no | no |
| FIREFLIES_ALLOW_RECORDING_URLS | z | - | yes | no |
| FIREFLIES_ALLOW_TRANSCRIPT_PROVIDER_URLS | z | - | yes | no |
| FIREFLIES_SMOKE_BASE_URL | optionalBlankString(z.string().url()) | - | yes | no |
| FIREFLIES_SMOKE_MANAGER_EMAIL | optionalBlankString(z.string().email()) | - | yes | no |
| FIREFLIES_SMOKE_MANAGER_PASSWORD | optionalBlankString(z.string()) | - | yes | yes |
| FIREFLIES_SMOKE_PROJECT_ID | optionalBlankString(z.string().uuid()) | - | yes | no |
| FIREFLIES_SMOKE_TRANSCRIPT_ID | optionalBlankString(z.string()) | - | yes | no |
| FIREFLIES_SMOKE_EXPECT_LIVE_API | z | - | yes | no |
| FIREFLIES_SMOKE_EXPECT_WEBHOOK | z | - | yes | no |
| FIREFLIES_SMOKE_KEEP_DATA | z | - | yes | no |
| CONNECTOR_CREDENTIAL_VAULT_MODE | z.enum(["memory", "encrypted_file", "managed_reference"]).default("encrypted_file") | "encrypted_file" | no | no |
| CONNECTOR_MANAGED_SECRET_PROVIDER | z.enum(["external_reference"]).default("external_reference") | "external_reference" | no | yes |
| CONNECTOR_MANAGED_SECRET_PREFIX | z.string().min(1).default("orchestra/") | "orchestra/" | no | yes |
| CONNECTOR_OAUTH_STATE_SECRET | z.string().min(16).default("change_me_connector_state_secret") | "change_me_connector_state_secret" | no | yes |
| CONNECTOR_CREDENTIAL_ENCRYPTION_KEY | z.string().min(16).default("change_me_connector_credential_encryption_key") | "change_me_connector_credential_encryption_key" | no | yes |
| CONNECTOR_SYNC_BATCH_SIZE | z.coerce.number().int().min(1).max(500).default(100) | 100 | no | no |
| CONNECTOR_SYNC_MAX_BACKFILL_DAYS | z.coerce.number().int().min(1).max(365).default(30) | 30 | no | no |
| RETRIEVAL_TOP_K | z.coerce.number().int().positive().default(8) | 8 | no | no |
| RETRIEVAL_MIN_SCORE | z.coerce.number().default(0.2) | 0.2 | no | no |
| RETRIEVAL_USE_HYBRID | z | - | yes | no |
| RETRIEVAL_DOC_WEIGHT | z.coerce.number().default(1) | 1 | no | no |
| RETRIEVAL_COMM_WEIGHT | z.coerce.number().default(0.8) | 0.8 | no | no |
| RETRIEVAL_ACCEPTED_TRUTH_BOOST | z.coerce.number().default(1.2) | 1.2 | no | no |
| RERANK_PROVIDER | z.enum(["none", "cohere", "llm"]).default("none") | "none" | no | no |
| COHERE_API_KEY | z.string().optional() | - | no | yes |
| COHERE_RERANK_MODEL | z.string().default("rerank-v3.5") | "rerank-v3.5" | no | yes |
| RERANK_MAX_CANDIDATES | z.coerce.number().int().min(1).max(100).default(32) | 32 | no | no |
| RERANK_TOP_K | z.coerce.number().int().min(1).max(25).default(8) | 8 | no | no |
| RERANK_MIN_SCORE | z.coerce.number().min(0).max(1).default(0) | 0 | no | no |
| LLM_RERANK_MAX_CANDIDATES | z.coerce.number().int().min(1).max(50).default(12) | 12 | no | no |
| LLM_RERANK_ENABLED_FOR_INTENTS | z.string().default("no_evidence_or_ambiguous,comparison_or_diff,explain_for_role") | "no_evidence_or_ambiguous,comparison_or_diff,explain_for_role" | no | no |
| RERANK_FAIL_OPEN_TO_DETERMINISTIC | z | - | yes | no |
| SOCRATES_RERANK_PROVIDER | z.enum(["none", "cohere", "llm"]).default("cohere") | "cohere" | no | no |
| SOCRATES_RERANK_MODEL | z.string().default("rerank-v3.5") | "rerank-v3.5" | no | no |
| SOCRATES_RERANK_MIN_CANDIDATES | z.coerce.number().int().min(1).max(100).default(4) | 4 | no | no |
| SOCRATES_RERANK_MAX_CANDIDATES | z.coerce.number().int().min(1).max(100).default(32) | 32 | no | no |
| SOCRATES_RERANK_TIMEOUT_MS | z.coerce.number().int().min(100).max(120_000).default(10_000) | 10_000 | no | no |
| SOCRATES_RERANK_MAX_COST_PER_QUERY | z.coerce.number().min(0).default(0) | 0 | no | no |
| SOCRATES_MAX_CONTEXT_TOKENS | z.coerce.number().int().min(1000).max(100000).default(12000) | 12000 | no | yes |
| SOCRATES_MAX_HISTORY_TURNS | z.coerce.number().int().min(0).max(50).default(8) | 8 | no | no |
| SOCRATES_RETRIEVAL_TOP_K | z.coerce.number().int().min(1).max(100).default(32) | 32 | no | no |
| SOCRATES_RERANK_TOP_K | z.coerce.number().int().min(1).max(25).default(8) | 8 | no | no |
| SOCRATES_MAX_RETRIEVAL_CANDIDATES | z.coerce.number().int().min(1).max(250).default(64) | 64 | no | no |
| SOCRATES_MAX_RERANK_CANDIDATES | z.coerce.number().int().min(1).max(100).default(32) | 32 | no | no |
| SOCRATES_MAX_EVIDENCE_ITEMS | z.coerce.number().int().min(1).max(25).default(10) | 10 | no | no |
| SOCRATES_MAX_EVIDENCE_EXCERPT_CHARS | z.coerce.number().int().min(120).max(2000).default(900) | 900 | no | no |
| SOCRATES_MAX_SAME_SOURCE_ITEMS | z.coerce.number().int().min(1).max(10).default(2) | 2 | no | no |
| SOCRATES_DASHBOARD_EVIDENCE_LIMIT | z.coerce.number().int().min(1).max(10).default(5) | 5 | no | no |
| SOCRATES_CURRENT_TRUTH_EVIDENCE_LIMIT | z.coerce.number().int().min(1).max(12).default(8) | 8 | no | no |
| SOCRATES_PROVENANCE_EVIDENCE_LIMIT | z.coerce.number().int().min(1).max(15).default(10) | 10 | no | no |
| SOCRATES_HISTORY_EVIDENCE_LIMIT | z.coerce.number().int().min(1).max(15).default(12) | 12 | no | no |
| SOCRATES_DIFF_EVIDENCE_LIMIT | z.coerce.number().int().min(1).max(15).default(12) | 12 | no | no |
| SOCRATES_MAX_CITATIONS | z.coerce.number().int().min(1).max(20).default(6) | 6 | no | no |
| SOCRATES_MAX_OPEN_TARGETS | z.coerce.number().int().min(0).max(20).default(6) | 6 | no | no |
| SOCRATES_MAX_SAME_SOURCE_CITATIONS | z.coerce.number().int().min(1).max(10).default(2) | 2 | no | no |
| SOCRATES_MAX_REPAIR_ATTEMPTS | z.coerce.number().int().min(0).max(3).default(1) | 1 | no | no |
| SOCRATES_MAX_OUTPUT_TOKENS | z.coerce.number().int().min(256).max(8000).default(1800) | 1800 | no | yes |
| SOCRATES_MAX_ANSWER_CHARS | z.coerce.number().int().min(256).max(50000).default(8000) | 8000 | no | no |
| SOCRATES_GENERATION_TIMEOUT_MS | z.coerce.number().int().min(1000).max(300000).default(120000) | 120000 | no | no |
| SOCRATES_RETRIEVAL_TIMEOUT_MS | z.coerce.number().int().min(1000).max(120000).default(30000) | 30000 | no | no |
| SOCRATES_MAX_REQUESTS_PER_USER_PER_WINDOW | z.coerce.number().int().min(1).max(10000).default(120) | 120 | no | no |
| SOCRATES_MAX_REQUESTS_PER_PROJECT_PER_WINDOW | z.coerce.number().int().min(1).max(100000).default(1000) | 1000 | no | no |
| SOCRATES_RATE_LIMIT_WINDOW_MS | z.coerce.number().int().min(1000).max(86400000).default(60000) | 60000 | no | no |
| SOCRATES_MAX_CONCURRENT_STREAMS_PER_USER | z.coerce.number().int().min(1).max(100).default(3) | 3 | no | no |
| SOCRATES_MAX_CONCURRENT_STREAMS_PER_PROJECT | z.coerce.number().int().min(1).max(500).default(20) | 20 | no | no |
| SOCRATES_MAX_CLASSIFICATION_JOBS_PER_PROJECT | z.coerce.number().int().min(1).max(10000).default(500) | 500 | no | no |
| SOCRATES_MAX_DAILY_COST_PER_PROJECT | z.coerce.number().min(0).default(0) | 0 | no | no |
| SOCRATES_MAX_DAILY_COST_PER_USER | z.coerce.number().min(0).default(0) | 0 | no | no |
| GITHUB_APP_ID | optionalBlankString(z.string().min(1)) | - | yes | no |
| GITHUB_APP_PRIVATE_KEY | optionalBlankString(z.string().min(1)) | - | yes | yes |
| GITHUB_APP_CLIENT_ID | optionalBlankString(z.string().min(1)) | - | yes | no |
| GITHUB_APP_CLIENT_SECRET | optionalBlankString(z.string().min(1)) | - | yes | yes |
| GITHUB_APP_WEBHOOK_SECRET | optionalBlankString(z.string().min(1)) | - | yes | yes |
| GITHUB_APP_CALLBACK_URL | optionalBlankString(z.string().url()) | - | yes | no |
| GITHUB_APP_SETUP_URL | optionalBlankString(z.string().url()) | - | yes | no |
| GITHUB_INTEGRATION_ENABLED | booleanString("false") | - | yes | no |
| GITHUB_WEBHOOKS_ENABLED | booleanString("false") | - | yes | no |
| GITHUB_BACKFILL_ENABLED | booleanString("false") | - | yes | no |
| GITHUB_USER_LINKING_ENABLED | booleanString("false") | - | yes | no |
| GITHUB_CONTENT_SCAN_ENABLED | booleanString("false") | - | yes | no |
| GITHUB_READ_ONLY_MODE | booleanString("true") | - | yes | no |
| GITHUB_WRITE_ACTIONS_ENABLED | booleanString("false") | - | yes | no |
| GITHUB_SYNC_PAGE_SIZE | z.coerce.number().int().min(1).max(100).default(50) | 50 | no | no |
| GITHUB_SYNC_MAX_REPOS_PER_INSTALLATION | z.coerce.number().int().min(1).max(1000).default(100) | 100 | no | no |
| GITHUB_SYNC_MAX_PR_BACKFILL | z.coerce.number().int().min(1).max(1000).default(100) | 100 | no | no |
| GITHUB_SYNC_MAX_COMMIT_BACKFILL | z.coerce.number().int().min(1).max(5000).default(500) | 500 | no | no |
| GITHUB_WEBHOOK_MAX_PAYLOAD_BYTES | z.coerce.number().int().min(1024).max(10 * 1024 * 1024).default(1024 * 1024) | 1024 * 1024 | no | no |
| GITHUB_ALLOWED_REPO_OWNER_ALLOWLIST | z.string().default("") | "" | no | no |
| ENGINEERING_EVIDENCE_ENABLED | booleanString("true") | - | yes | no |
| ENGINEERING_EVIDENCE_CONTENT_SCAN_ENABLED | booleanString("false") | - | yes | no |
| ENGINEERING_EVIDENCE_SCAN_PATH_ALLOWLIST | z.string().default("") | "" | no | no |
| ENGINEERING_EVIDENCE_MAX_EXCERPT_CHARS | z.coerce.number().int().min(120).max(4000).default(800) | 800 | no | no |
| FDE_READINESS_INTELLIGENCE_ENABLED | booleanString("true") | - | yes | no |
| FDE_READINESS_SEMANTIC_MATCHING_ENABLED | booleanString("false") | - | yes | no |
| FDE_READINESS_MAX_EVIDENCE_ITEMS | z.coerce.number().int().min(25).max(2000).default(500) | 500 | no | no |
| MCP_ENABLED | booleanString("false") | - | yes | no |
| MCP_MODE | z.enum(["local_dev", "team_internal", "client_safe_future"]).default("local_dev") | "local_dev" | no | no |
| MCP_ALLOW_CONTROLLED_WRITES | booleanString("false") | - | yes | no |
| FEATURE_AGENT_FILES_GITHUB_SYNC_ENABLED | booleanString("false") | - | yes | no |
| FEATURE_AGENT_FILES_GITHUB_PR_SYNC_ENABLED | booleanString("false") | - | yes | no |
| FEATURE_AGENT_FILES_GITHUB_BRANCH_SYNC_ENABLED | booleanString("false") | - | yes | no |
| FEATURE_AGENT_FILES_QUALITY_ENABLED | booleanString("true") | - | yes | no |
| FEATURE_AGENT_FILES_DRIFT_ENABLED | booleanString("true") | - | yes | no |
| FEATURE_AGENT_FILES_MCP_READ_ENABLED | booleanString("true") | - | yes | no |
| FEATURE_AGENT_FILES_MCP_REFRESH_ENABLED | booleanString("false") | - | yes | no |
| MVP_ENABLE_AGENT_FILES_GITHUB_PR_SYNC | booleanString("false") | - | yes | no |
| MVP_ENABLE_AGENT_FILES_GITHUB_BRANCH_SYNC | booleanString("false") | - | yes | no |
| MVP_ENABLE_AGENT_FILES_ADVANCED_SYNC | booleanString("false") | - | yes | no |
| MVP_ENABLE_GITHUB_INTEGRATION | booleanString("true") | - | yes | no |
| MVP_GITHUB_READ_ONLY | booleanString("true") | - | yes | no |
| MVP_GITHUB_WRITE_ACTIONS_ENABLED | booleanString("false") | - | yes | no |
| MVP_GITHUB_CONTENT_SCAN_ENABLED | booleanString("false") | - | yes | no |
| MVP_GITHUB_PR_AUTOMATION_ENABLED | booleanString("false") | - | yes | no |
| MCP_RATE_LIMIT_MAX | z.coerce.number().int().min(1).max(100000).default(120) | 120 | no | no |
| MCP_RATE_LIMIT_WINDOW_MS | z.coerce.number().int().min(1000).max(86400000).default(60000) | 60000 | no | no |
| METRICS_TOKEN | z.string().optional() | - | no | yes |
| CLIENT_SHARE_TOKEN_SECRET | z.string().min(16).default("change_me_client_share_secret") | "change_me_client_share_secret" | no | yes |

Production fail-fast rules implemented in `src/config/env.ts` include:

- `QUEUE_MODE=inline` is rejected in production.
- `STORAGE_DRIVER=local` is rejected in production.
- Wildcard CORS origins are rejected in production.
- Weak/default JWT, connector OAuth state, client share token, and metrics token secrets are rejected in production.
- `CONNECTOR_CREDENTIAL_VAULT_MODE=managed_reference` is required in production so provider credentials live in managed secret storage/KMS instead of local encrypted files.
- Placeholder Socrates model names and zero-cost production AI telemetry are rejected.


## 24. Credential Vault Schema

Sources: `src/lib/communications/credential-vault.ts`, `src/modules/communications/connectors.service.ts`, and `src/config/env.ts`.

Runtime invariants:

- Provider OAuth credentials are vault data, not API DTO data.
- Prisma rows may persist an internal credential reference, but connector DTOs must strip it.
- Production requires managed-reference credential vault mode by env validation; encrypted-file vaulting remains dev/pilot-only.


## 25. OAuth State/Webhook Schemas

Sources: `src/lib/communications/oauth-state.ts`, `src/modules/communications/communications.routes.ts`, and provider webhook services.

Runtime invariants:

- OAuth state is signed, expiring, provider-bound, project-bound, actor-bound, and one-time-use.
- Slack and WhatsApp webhooks verify signatures/tokens where configured.
- Provider webhook events are deduped through `ProviderWebhookEvent`.
- Webhook route body limits are declared in route definitions.


## 26. Provider Adapter Normalized Types

Provider-normalized source files:

- `src/modules/communications/provider-readiness.ts`
- `src/modules/communications/providers/fireflies.provider.ts`
- `src/modules/communications/providers/gmail.provider.ts`
- `src/modules/communications/providers/manual.provider.ts`
- `src/modules/communications/providers/outlook.provider.ts`
- `src/modules/communications/providers/provider.interface.ts`
- `src/modules/communications/providers/slack.provider.ts`
- `src/modules/communications/providers/teams.provider.ts`
- `src/modules/communications/providers/whatsapp-business.provider.ts`
- `src/lib/communications/provider-http.ts`
- `src/lib/communications/provider-normalized-types.ts`
- `src/lib/communications/provider-types.ts`

Adapters normalize provider-specific Slack, Gmail, Outlook, Microsoft Teams, WhatsApp Business, Fireflies.ai meeting transcript, and manual import payloads into connector/thread/message/chunk/attachment evidence consumed by ingestion services.


## 27. State Machines

State machines are defined by Prisma enums and module Zod enums:

- Document processing: `ProcessingStatus` and document version status fields.
- Artifact generation: `ArtifactType` and `ArtifactStatus`.
- Change proposals: `SpecChangeStatus`.
- Decisions: `DecisionStatus`.
- Connectors: `CommunicationConnectorStatus`.
- Sync runs: `CommunicationSyncStatus`.
- Message/thread insights: `MessageInsightStatus` and `ThreadInsightStatus`.
- Socrates messages: response/status fields on `SocratesMessage`.
- Client shares: `ClientShareStatus`.
- Jobs: `JobRunStatus`.
- Calendar/project ops: Feature 8 enums listed in the Prisma enum section.


## 28. Cross-Schema Invariants

- Original source documents are immutable source evidence.
- Original communication messages are preserved through current rows plus revision history.
- Insight is not truth.
- Thread insight is not truth.
- Needs-review proposal is not truth.
- Accepted proposal is a reviewed current-truth update and creates a new Product Brain version.
- Accepted changes preserve source messages/threads, affected document sections, affected brain nodes, old/new understanding, and approval metadata where available.
- Product Brain current truth is versioned; old versions remain inspectable.
- Viewer overlays are derived from accepted changes, not source document mutation.
- Socrates citations and open targets must resolve to backend-valid evidence.
- Client-safe routes must not expose internal communication/provider/proposal/ops fields.
- Provider credentials are never returned as raw tokens.
- Dashboard is a read model, not a truth source.


## 29. Frontend Integration-Critical DTOs

Frontend teams should treat route responses and frontend contract docs as DTO sources, not physical DB columns. Critical DTO families are shaped in these files:

| Surface | Primary sources |
| --- | --- |
| Auth/session | src/modules/auth/routes.ts; src/app/auth.ts |
| Projects/members | src/modules/projects/routes.ts; src/modules/projects/service.ts |
| Documents/viewer | src/modules/documents/routes.ts; src/modules/documents/service.ts |
| Brain/graph | src/modules/brain/routes.ts; src/modules/brain/service.ts |
| Changes/decisions | src/modules/changes/routes.ts; src/modules/changes/service.ts |
| Live Doc | src/modules/live-doc/routes.ts; src/modules/live-doc/service.ts |
| Socrates | src/modules/socrates/routes.ts; src/modules/socrates/schemas.ts; src/modules/socrates/service.ts |
| Dashboard | src/modules/dashboard/routes.ts; src/modules/dashboard/service.ts |
| Communications | src/modules/communications/communications.routes.ts; src/modules/communications/schemas.ts |
| Client portal | src/modules/client-view/client-view.routes.ts; src/modules/client-view/client-view.service.ts |
| Project ops/Feature 8 | src/modules/project-ops/routes.ts; src/modules/project-ops/service.ts |


## 30. DB Handoff Checklist References

DB handoff owners should verify:

- `prisma/schema.prisma` is the primary schema.
- Migration SQL under `prisma/migrations` is applied in order.
- UUID and mapped snake_case table/column names match this document.
- pgvector/extension requirements are confirmed from migrations before provisioning.
- Credential vault files and environment secrets are not database seed data.
- API/frontend teams consume DTOs, not raw table rows.
