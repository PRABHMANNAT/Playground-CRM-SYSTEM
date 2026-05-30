export type UserRole = "admin" | "member";
export type DeviceType = "laptop" | "phone" | "tablet" | "browser";

export type User = {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  avatarUrl?: string;
  initials: string;
  avatarColor: string;
  role: UserRole;
  title?: string;
  timezone: string;
  bio?: string;
  updatedAt: string;
  joinedAt: string;
};

export type NotificationPref = {
  key: string;
  label: string;
  description: string;
  enabled: boolean;
};

export type Session = {
  id: string;
  device: string;
  deviceType: DeviceType;
  location: string;
  lastActiveAt: string;
  isCurrent: boolean;
};

export type Workspace = {
  id: string;
  name: string;
  role: UserRole;
  isCurrent: boolean;
  color: string;
};

export type LinkedAccount = {
  id: string;
  service: "google" | "github" | "microsoft";
  connected: boolean;
  accountIdentifier?: string;
};

export type AppearancePrefs = {
  theme: "light" | "dark" | "auto";
  reduceMotion: boolean;
};
