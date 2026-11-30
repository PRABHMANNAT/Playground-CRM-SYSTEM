export type PipelineCategory = { key: string; label: string; archived: boolean };
export const DEFAULT_PIPELINE_CATEGORIES: readonly PipelineCategory[] = [
  { key: "Customer", label: "Customers", archived: false },
  { key: "Investor", label: "Investors", archived: false },
  { key: "Partner", label: "Partners", archived: false },
  { key: "Expert", label: "Experts", archived: false },
  { key: "Tester", label: "Testers", archived: false },
];
export const ACCELERATOR_TAB = "Accelerators";
export const PIPELINE_REGIONS = ["Australia", "United States", "International"] as const;
export const APPLICATION_STAGES = ["Researching", "Preparing", "Submitted", "Interview", "Accepted", "Passed"] as const;
export const APPLICATION_CHECKLIST = [
  { key: "eligibility", label: "Check eligibility" },
  { key: "deck", label: "Prepare pitch deck" },
  { key: "demo", label: "Prepare demo or founder video" },
  { key: "answers", label: "Draft application answers" },
] as const;
export type PipelineApplicationDraft = {
  programId?: string;
  name: string;
  region: typeof PIPELINE_REGIONS[number];
  url: string;
  deadline: string;
  owner: string;
  stage: typeof APPLICATION_STAGES[number];
  notes: string;
  checklist: Array<typeof APPLICATION_CHECKLIST[number]["key"]>;
};
export type PipelineApplication = PipelineApplicationDraft & { id: string };
export type PipelineSettings = { revision: number; categories: PipelineCategory[]; applications: PipelineApplication[] };
export const emptyPipelineSettings = (): PipelineSettings => ({ revision: 0, categories: [...DEFAULT_PIPELINE_CATEGORIES], applications: [] });
export type PipelineChange =
  | { action: "addCategory"; label: string }
  | { action: "renameCategory"; key: string; label: string }
  | { action: "archiveCategory" | "restoreCategory"; key: string }
  | { action: "saveApplication"; id?: string; application: PipelineApplicationDraft }
  | { action: "removeApplication"; id: string };

export function isPipelineApplicationUrl(value: string) {
  if (!value) return true;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password;
  } catch { return false; }
}

export function applyPipelineChange(state: PipelineSettings, change: PipelineChange, id: string): PipelineSettings {
  const next = { ...state, revision: state.revision + 1 };
  if (change.action === "saveApplication") {
    if (!isPipelineApplicationUrl(change.application.url)) throw new Error("Use an HTTPS application link.");
    if (change.id && !state.applications.some((application) => application.id === change.id)) throw new Error("Application was removed. Refresh and try again.");
    if (!change.id && state.applications.length >= 200) throw new Error("The tracker supports up to 200 applications.");
    if (change.application.programId && state.applications.some((application) => application.id !== change.id && application.programId === change.application.programId)) throw new Error("This program is already tracked.");
    const application = { ...change.application, id: change.id ?? id };
    next.applications = change.id ? state.applications.map((row) => row.id === change.id ? application : row) : [application, ...state.applications];
    return next;
  }
  if (change.action === "removeApplication") {
    next.applications = state.applications.filter((row) => row.id !== change.id);
    return next;
  }
  if (change.action === "addCategory" || change.action === "renameCategory") {
    const name = change.label.trim().replace(/\s+/g, " ");
    const key = change.action === "renameCategory" ? change.key : undefined;
    if (!name || name.length > 45) throw new Error("Use a category name between 1 and 45 characters.");
    const nameKey = name.toLowerCase();
    if (["all", "accelerators"].includes(nameKey) || state.categories.some((category) => category.key !== key && [category.key.toLowerCase(), category.label.toLowerCase()].includes(nameKey))) throw new Error("That category name is already in use.");
    if (change.action === "addCategory") {
      if (state.categories.length >= 50) throw new Error("The Pipeline supports up to 50 categories.");
      next.categories = [...state.categories, { key: `custom-${id}`, label: name, archived: false }];
      return next;
    }
    if (!state.categories.some((category) => category.key === change.key)) throw new Error("Category was removed. Refresh and try again.");
    next.categories = state.categories.map((category) => category.key === change.key ? { ...category, label: name } : category);
    return next;
  }
  if (!state.categories.some((category) => category.key === change.key)) throw new Error("Category was removed. Refresh and try again.");
  next.categories = state.categories.map((category) => category.key === change.key ? { ...category, archived: change.action === "archiveCategory" } : category);
  if (!next.categories.some((category) => !category.archived)) throw new Error("Keep at least one active relationship category.");
  return next;
}
