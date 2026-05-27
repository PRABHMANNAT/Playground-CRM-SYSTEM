import type { AnchorProvenance, Doc, DocViewerPayload, IntegrationStatus, RoleOption } from "./types";

export const mockDocs: Doc[] = [
  {
    id: "1",
    name: "BloomFast PRD v2",
    type: "prd",
    size: "2.4 MB",
    pages: 24,
    status: "ready",
    uploadedBy: "SC",
    uploadedAt: "Apr 18, 2026",
    excerpt:
      "BloomFast is an on-demand flower delivery marketplace connecting buyers to local florists. The uploaded PRD describes buyer ordering, florist order management, and driver assignment."
  },
  {
    id: "2",
    name: "SRS Document",
    type: "srs",
    size: "1.8 MB",
    pages: 18,
    status: "ready",
    uploadedBy: "MT",
    uploadedAt: "Apr 17, 2026",
    excerpt:
      "System requirements for BloomFast MVP. Covers authentication, order flow, payment integration, and driver assignment module specifications."
  },
  {
    id: "3",
    name: "Tech Architecture Spec",
    type: "spec",
    size: "980 KB",
    pages: 12,
    status: "ready",
    uploadedBy: "SC",
    uploadedAt: "Apr 16, 2026",
    excerpt:
      "Working end-to-end order flow for buyers and florists. The uploaded architecture spec captures API boundaries, storage assumptions, and delivery workflow constraints."
  }
];

export const mockDocViewer: DocViewerPayload = {
  id: "1",
  title: "BloomFast PRD v2",
  version: "v2.1",
  uploadedBy: "Sarah Chen",
  uploadedAt: "Apr 18, 2026",
  totalPages: 24,
  sections: [
    {
      id: "s1",
      anchorId: "overview",
      type: "heading",
      level: 1,
      content: "BloomFast · Product Requirements Document",
      hasChange: false
    },
    {
      id: "s2",
      anchorId: "summary",
      type: "paragraph",
      content:
        "BloomFast is an on-demand flower delivery marketplace connecting buyers to local florists. The platform enables buyer-facing ordering, florist-facing order management, and driver assignment with real-time tracking.",
      hasChange: false
    },
    {
      id: "s3",
      anchorId: "scope",
      type: "heading",
      level: 2,
      content: "1. Product Scope",
      hasChange: false
    },
    {
      id: "s4",
      anchorId: "scope-detail",
      type: "paragraph",
      content:
        "The uploaded PRD covers three primary user flows: buyer ordering, florist order management, and driver assignment. Payment processing uses Stripe.",
      hasChange: false,
      citationIds: ["cite-1"]
    },
    {
      id: "s5",
      anchorId: "auth",
      type: "heading",
      level: 2,
      content: "2. Authentication",
      hasChange: false
    },
    {
      id: "s6",
      anchorId: "auth-detail",
      type: "paragraph",
      content: "The uploaded SRS describes account authentication, role-scoped sessions, and JWT-based access for beta users.",
      hasChange: false,
      citationIds: ["cite-2"]
    },
    {
      id: "s7",
      anchorId: "driver",
      type: "heading",
      level: 2,
      content: "3. Driver Assignment",
      hasChange: false
    },
    {
      id: "s8",
      anchorId: "driver-detail",
      type: "paragraph",
      content:
        "Drivers are assigned based on proximity and availability. The uploaded architecture spec captures the handoff between ordering, assignment, and operational review.",
      hasChange: false,
      citationIds: ["cite-3"]
    },
    {
      id: "s9",
      anchorId: "payments",
      type: "heading",
      level: 2,
      content: "4. Payment Integration",
      hasChange: false
    },
    {
      id: "s10",
      anchorId: "payments-detail",
      type: "paragraph",
      content: "Stripe Connect for buyer payments and florist payouts. Revenue share: 70% florist, 30% platform. Payout batching weekly.",
      hasChange: false
    },
    {
      id: "s11",
      anchorId: "notifications",
      type: "heading",
      level: 2,
      content: "5. Notifications",
      hasChange: false
    },
    {
      id: "s12",
      anchorId: "notifications-detail",
      type: "paragraph",
      content:
        "SMS notifications for order status updates. Email confirmations for buyers. Push notifications for florists and drivers via Firebase.",
      hasChange: false
    }
  ]
};

export const mockProvenance: Record<string, AnchorProvenance> = {
  "scope-detail": {
    anchorId: "scope-detail",
    sourceDoc: "BloomFast PRD v2 · Section 1",
    excerpt: "Buyer ordering, florist order management, and driver assignment.",
    linkedMessages: [],
    sourceNotes: []
  },
  "auth-detail": {
    anchorId: "auth-detail",
    sourceDoc: "BloomFast PRD v2 · Section 2",
    excerpt: "Account authentication, role-scoped sessions, and JWT-based access.",
    linkedMessages: [],
    sourceNotes: []
  },
  "driver-detail": {
    anchorId: "driver-detail",
    sourceDoc: "Tech Architecture Spec",
    excerpt: "Ordering, assignment, and operational review handoff.",
    linkedMessages: [],
    sourceNotes: []
  }
};

export const mockRoles: RoleOption[] = [
  { key: "manager", label: "Manager", icon: "briefcase" },
  { key: "dev", label: "Dev", icon: "code" }
];

export const mockSupportedConnectors: Pick<IntegrationStatus, "id" | "name" | "category">[] = [
  { id: "vscode", name: "VS Code", category: "editor" }
];

// Integration connection status — one entry per external service per project.
// connected: false = not yet authorised; lastSyncedAt only present when connected: true.
export const mockIntegrationStatuses: Record<string, IntegrationStatus[]> = {
  "1": [{ id: "vscode", name: "VS Code", category: "editor", connected: false, accountConnected: false }]
};
