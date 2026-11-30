import type { WorkspaceRecord } from "./workspace.js";

/** Calendar days after today through 31 December, independent of DST. */
export function yearEndProgress(date: string) {
  const year = Number(date.slice(0, 4));
  const start = Date.UTC(year, 0, 1);
  const current = Date.parse(`${date}T00:00:00Z`);
  const end = Date.UTC(year + 1, 0, 1);
  return {
    year,
    daysLeft: Math.max(0, Math.round((end - current) / 86_400_000) - 1),
    percentage: Math.min(
      100,
      Math.max(0, ((current - start) / (end - start)) * 100),
    ),
  };
}

export function upcomingTasks(tasks: WorkspaceRecord[], owner: string) {
  const priority: Record<string, number> = {
    Urgent: 0,
    High: 1,
    Medium: 2,
    Low: 3,
  };
  return tasks
    .filter(
      (task) =>
        task.status !== "Done" && (owner === "all" || task.owner === owner),
    )
    .sort(
      (a, b) =>
        (a.deadline || "9999").localeCompare(b.deadline || "9999") ||
        (priority[a.priority ?? "Medium"] ?? 2) -
          (priority[b.priority ?? "Medium"] ?? 2) ||
        b.createdAt.localeCompare(a.createdAt),
    );
}

// Original Playground prompts; one per local calendar day in a 40-day cycle.
export const STARTUP_QUOTES = [
  "Build one thing today that makes tomorrow easier.",
  "A useful product starts with a problem worth listening to.",
  "Small promises, kept every day, become a trusted company.",
  "Talk to a customer before you add another feature.",
  "Progress is a finished next step, not a longer plan.",
  "Make the first version useful. Make the next one better.",
  "Your strongest advantage can be how quickly you learn.",
  "A clear decision gives the whole team room to move.",
  "Give good ideas a small test before a big budget.",
  "Keep the ambition big and the next step clear.",
  "A hard conversation today can save a month of wrong work.",
  "Build the habit of finishing what matters.",
  "Listen closely enough to hear the problem behind the request.",
  "A better question can unlock a better product.",
  "Make room for experiments and take the results seriously.",
  "Clarity is work. Give it time on the calendar.",
  "A reliable teammate is a competitive advantage.",
  "Let evidence change the plan without shrinking the ambition.",
  "Build something people will miss when it is gone.",
  "Consistency makes the small team stronger.",
  "The next customer conversation might change the next release.",
  "Choose the work you can explain to a customer.",
  "Good systems give good people more time to think.",
  "Close one loop before opening five more.",
  "A launch is a chance to learn in public.",
  "Protect the trust you earn with every small interaction.",
  "Write the decision down so everyone can move forward.",
  "Make the difficult part simpler for the person using it.",
  "A team gets faster when asking for help gets easier.",
  "Find the smallest version that proves the idea.",
  "Give the work focus and give the people respect.",
  "The best roadmap leaves space for what customers teach you.",
  "Keep improving the part people use every day.",
  "Take a breath, choose a priority, finish a step.",
  "A useful insight deserves an action and an owner.",
  "Celebrate the progress you can point to.",
  "Build trust before you ask for scale.",
  "When the path is unclear, run a small honest experiment.",
  "Do the work that makes the team proud to put its name on it.",
  "Tomorrow benefits from the care you put into today.",
] as const;

export function dailyStartupQuote(date: string) {
  const day = Math.floor(Date.parse(`${date}T00:00:00Z`) / 86_400_000);
  return STARTUP_QUOTES[
    ((day % STARTUP_QUOTES.length) + STARTUP_QUOTES.length) %
      STARTUP_QUOTES.length
  ];
}
