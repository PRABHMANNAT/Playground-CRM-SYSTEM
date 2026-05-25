export const communicationProviders = [
  "manual_import",
  "slack",
  "gmail",
  "outlook",
  "microsoft_teams",
  "whatsapp_business",
  "fireflies_ai",
  "clickup",
  "granola"
] as const;

export type CommunicationProviderName = (typeof communicationProviders)[number];
export type CommunicationEvidenceKind = "manual_evidence" | "conversation_evidence" | "meeting_evidence" | "task_work_status_evidence";

export interface CommunicationProviderMetadata {
  provider: CommunicationProviderName;
  displayName: string;
  category: "manual" | "conversation" | "meeting" | "task_work_status";
  evidenceKind: CommunicationEvidenceKind;
  description: string;
  normalizesTo: "communication_threads_messages";
  readFirst: true;
  truthGated: true;
  mutatesProductBrain: false;
  mutatesLiveDoc: false;
  writeActionsEnabled: false;
  step1Scope?: "foundation_only" | "implemented";
  deferredFeatures?: string[];
}

export const communicationProviderMetadata: Record<CommunicationProviderName, CommunicationProviderMetadata> = {
  manual_import: {
    provider: "manual_import",
    displayName: "Manual Import",
    category: "manual",
    evidenceKind: "manual_evidence",
    description: "Paste-in notes, transcripts, and exported communication evidence.",
    normalizesTo: "communication_threads_messages",
    readFirst: true,
    truthGated: true,
    mutatesProductBrain: false,
    mutatesLiveDoc: false,
    writeActionsEnabled: false
  },
  slack: {
    provider: "slack",
    displayName: "Slack",
    category: "conversation",
    evidenceKind: "conversation_evidence",
    description: "Workspace/channel/thread/message conversation evidence.",
    normalizesTo: "communication_threads_messages",
    readFirst: true,
    truthGated: true,
    mutatesProductBrain: false,
    mutatesLiveDoc: false,
    writeActionsEnabled: false
  },
  gmail: {
    provider: "gmail",
    displayName: "Gmail",
    category: "conversation",
    evidenceKind: "conversation_evidence",
    description: "Email thread and message evidence.",
    normalizesTo: "communication_threads_messages",
    readFirst: true,
    truthGated: true,
    mutatesProductBrain: false,
    mutatesLiveDoc: false,
    writeActionsEnabled: false
  },
  outlook: {
    provider: "outlook",
    displayName: "Outlook",
    category: "conversation",
    evidenceKind: "conversation_evidence",
    description: "Microsoft Outlook email thread and message evidence.",
    normalizesTo: "communication_threads_messages",
    readFirst: true,
    truthGated: true,
    mutatesProductBrain: false,
    mutatesLiveDoc: false,
    writeActionsEnabled: false
  },
  microsoft_teams: {
    provider: "microsoft_teams",
    displayName: "Microsoft Teams",
    category: "conversation",
    evidenceKind: "conversation_evidence",
    description: "Teams channel, reply, and message evidence.",
    normalizesTo: "communication_threads_messages",
    readFirst: true,
    truthGated: true,
    mutatesProductBrain: false,
    mutatesLiveDoc: false,
    writeActionsEnabled: false
  },
  whatsapp_business: {
    provider: "whatsapp_business",
    displayName: "WhatsApp Business",
    category: "conversation",
    evidenceKind: "conversation_evidence",
    description: "Inbound WhatsApp Business conversation evidence.",
    normalizesTo: "communication_threads_messages",
    readFirst: true,
    truthGated: true,
    mutatesProductBrain: false,
    mutatesLiveDoc: false,
    writeActionsEnabled: false
  },
  fireflies_ai: {
    provider: "fireflies_ai",
    displayName: "Fireflies.ai",
    category: "meeting",
    evidenceKind: "meeting_evidence",
    description: "Completed meeting transcript evidence.",
    normalizesTo: "communication_threads_messages",
    readFirst: true,
    truthGated: true,
    mutatesProductBrain: false,
    mutatesLiveDoc: false,
    writeActionsEnabled: false
  },
  clickup: {
    provider: "clickup",
    displayName: "ClickUp",
    category: "task_work_status",
    evidenceKind: "task_work_status_evidence",
    description: "Task, task comment, and work-status evidence normalized as communication evidence.",
    normalizesTo: "communication_threads_messages",
    readFirst: true,
    truthGated: true,
    mutatesProductBrain: false,
    mutatesLiveDoc: false,
    writeActionsEnabled: false,
    step1Scope: "implemented",
    deferredFeatures: ["clickup_write_actions", "clickup_attachment_ingestion", "clickup_docs_ingestion"]
  },
  granola: {
    provider: "granola",
    displayName: "Granola",
    category: "meeting",
    evidenceKind: "meeting_evidence",
    description: "Granola meeting notes, summaries, and transcript evidence.",
    normalizesTo: "communication_threads_messages",
    readFirst: true,
    truthGated: true,
    mutatesProductBrain: false,
    mutatesLiveDoc: false,
    writeActionsEnabled: false,
    step1Scope: "foundation_only",
    deferredFeatures: [
      "granola_webhooks",
      "granola_write_actions",
      "granola_note_creation",
      "granola_note_update",
      "granola_deep_sync_intelligence",
      "granola_transcript_normalization"
    ]
  }
};

export const implementedCommunicationProviders = [
  "manual_import",
  "slack",
  "gmail",
  "outlook",
  "microsoft_teams",
  "whatsapp_business",
  "fireflies_ai",
  "clickup",
  "granola"
] as const;

export function isImplementedCommunicationProvider(provider: CommunicationProviderName) {
  return implementedCommunicationProviders.includes(provider as (typeof implementedCommunicationProviders)[number]);
}

export function getCommunicationProviderMetadata(provider: CommunicationProviderName) {
  return communicationProviderMetadata[provider];
}
