export type IntegrationKind = "vscode" | "slack" | "github" | "calendar";
export type IntegrationStatus = "connected" | "not_configured";
export type MemberRole = "admin" | "member";
export type MemberStatus = "active" | "pending";
export type WorkspacePlan = "beta" | "pro" | "enterprise";

export type Integration = {
  id: string;
  name: string;
  kind: IntegrationKind;
  description: string;
  status: IntegrationStatus;
  meta?: string;
  disclaimer?: string;
};

export type Workspace = {
  id: string;
  name: string;
  slug: string;
  createdAt: string;
  plan: WorkspacePlan;
};

export type Member = {
  id: string;
  name: string;
  email: string;
  initials: string;
  avatarColor: string;
  role: MemberRole;
  status: MemberStatus;
  isCurrentUser: boolean;
};
