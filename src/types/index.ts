import type { PrismaClient } from "@prisma/client";
import type { Logger } from "pino";
import type { AppEnv } from "../config/env.js";
import type { EmbeddingProvider, GenerationProvider } from "../lib/ai/provider.js";
import type { AiLimiter } from "../lib/ai-ops/ai-limits.js";
import type { TranscriptionProvider } from "../lib/ai/provider.js";
import type { JobDispatcher } from "../lib/jobs/types.js";
import type { TelemetryService } from "../lib/observability/telemetry.js";
import type { StorageDriver } from "../lib/storage/types.js";
import type { AuditService } from "../modules/audit/service.js";
import type { AuthService } from "../modules/auth/service.js";
import type { BrainService } from "../modules/brain/service.js";
import type { ChangeProposalService } from "../modules/changes/service.js";
import type { ProjectDocumentGenerationService } from "../modules/documents/document-generation.service.js";
import type { DocumentService } from "../modules/documents/service.js";
import type { DashboardService } from "../modules/dashboard/service.js";
import type { LiveDocService } from "../modules/live-doc/service.js";
import type { ProjectService } from "../modules/projects/service.js";
import type { ProjectResponsibilitiesService } from "../modules/projects/responsibilities.service.js";
import type { ProjectContextService } from "../modules/projects/context.service.js";
import type { ProjectDiagramService } from "../modules/diagrams/service.js";
import type { CommunicationsService } from "../modules/communications/communications.service.js";
import type { SocratesService } from "../modules/socrates/service.js";
import type { ClientSharesService } from "../modules/client-view/client-shares.service.js";
import type { ClientViewService } from "../modules/client-view/client-view.service.js";
import type { ProjectOpsService } from "../modules/project-ops/service.js";
import type { RecurringService } from "../modules/project-ops/recurring.service.js";
import type { CalendarConnectionsService } from "../modules/project-ops/calendar-connections.service.js";
import type { CostEntriesService } from "../modules/project-ops/cost-entries.service.js";
import type { RollupsService } from "../modules/project-ops/rollups.service.js";

export interface AppServices {
  authService: AuthService;
  projectService: ProjectService;
  projectResponsibilitiesService: ProjectResponsibilitiesService;
  projectContextService: ProjectContextService;
  projectDiagramService: ProjectDiagramService;
  documentService: DocumentService;
  documentGenerationService: ProjectDocumentGenerationService;
  brainService: BrainService;
  changeProposalService: ChangeProposalService;
  auditService: AuditService;
  socratesService: SocratesService;
  dashboardService: DashboardService;
  liveDocService: LiveDocService;
  communicationsService: CommunicationsService;
  projectOpsService: ProjectOpsService;
  recurringService: RecurringService;
  calendarConnectionsService: CalendarConnectionsService;
  costEntriesService: CostEntriesService;
  rollupsService: RollupsService;
  clientSharesService: ClientSharesService;
  clientViewService: ClientViewService;
}

export interface AppContext {
  env: AppEnv;
  logger: Logger;
  prisma: PrismaClient;
  storage: StorageDriver;
  generationProvider: GenerationProvider;
  embeddingProvider: EmbeddingProvider;
  transcriptionProvider: TranscriptionProvider;
  jobs: JobDispatcher;
  telemetry: TelemetryService;
  aiLimiter: AiLimiter;
  services: AppServices;
}
