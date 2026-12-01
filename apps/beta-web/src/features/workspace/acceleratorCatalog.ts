import type { PipelineApplicationDraft } from "../../../../../shared/pipeline";

type Program = {
  id: string;
  name: string;
  region: PipelineApplicationDraft["region"];
  location: string;
  focus: string;
  eligibility: string;
  fundingSummary: string;
  funding: string;
  timing: string;
  deadline?: string;
  starts?: string;
  status: "Open" | "Rolling" | "Late applications" | "Upcoming" | "Watchlist";
  source: string;
  terms?: string;
};

export const CATALOG_CHECKED = "2026-11-30";
export const acceleratorCatalog: readonly Program[] = [
  {
    id: "antler-au-feb-2027", name: "Antler Australia", region: "Australia", location: "Sydney, Melbourne, Brisbane",
    focus: "Eight-week residency for founders validating a company and raising a first pre-seed round.",
    eligibility: "Full-time in person. Individuals and teams can apply. Best fit before a significant pre-seed raise.",
    fundingSummary: "Selective pre-seed investment",
    funding: "Selective pre-seed investment. Current residency page does not publish a standard cheque.",
    timing: "Applications run into early February. No exact cutoff published. Starts 8 Feb 2027.",
    starts: "2027-02-08", status: "Open", source: "https://www.antler.co/location/australia",
    terms: "https://www.antler.co/blog/from-first-customers-to-global-markets",
  },
  {
    id: "fi-au-summer-2027", name: "Founder Institute Australia", region: "Australia", location: "Sydney / hybrid",
    focus: "Idea and pre-seed accelerator covering customer validation, growth, pitching, and fundraising.",
    eligibility: "Early-stage founders. Check entry fees, hybrid attendance, and the 2.5% Equity Collective pledge.",
    fundingSummary: "No guaranteed funding",
    funding: "Investor access and Funding Day. No guaranteed cash investment.",
    timing: "Early deadline 8 Dec 2026. Final deadline 2 Feb 2027. Starts 14 Feb 2027.",
    deadline: "2027-02-02", status: "Open", source: "https://fi.co/program/sydney",
  },
  {
    id: "unsw-10x-2027", name: "UNSW Founders 10x", region: "Australia", location: "Sydney",
    focus: "Ten-week accelerator for tech-enabled startups. All Industries is the closest match for Playground.",
    eligibility: "All Industries requires at least one UNSW-affiliated founder. Health and Climate have separate criteria.",
    fundingSummary: "Seed funding, terms to verify",
    funding: "Seed funding. Confirm the amount and terms for the 2027 stream.",
    timing: "2027 applications open in April. Interest form available. Closing date not published.",
    status: "Upcoming", source: "https://unswfounders.com/accelerators",
  },
  {
    id: "startmate-summer-2027", name: "Startmate Accelerator", region: "Australia", location: "Australia / New Zealand",
    focus: "Generalist accelerator for ambitious early-stage companies. Strong fit for an ANZ-connected SaaS team.",
    eligibility: "Strong Australia or New Zealand connection, at least one full-time founder, and in-person attendance at key weeks.",
    fundingSummary: "A$120k at A$1.5M post-money",
    funding: "A$120,000 at a A$1.5M post-money valuation for the published cohort.",
    timing: "Summer 2027 closed 8 Nov 2026 at 11:59 pm AEDT. Watch for the next intake.",
    status: "Watchlist", source: "https://www.startmate.com/accelerator",
  },
  {
    id: "melbourne-map", name: "Melbourne Accelerator Program", region: "Australia", location: "Melbourne",
    focus: "University of Melbourne accelerator for scalable startups, with workspace and founder mentoring.",
    eligibility: "Prepare to be in Melbourne during the program. Check affiliation and other entry rules for the next cohort.",
    fundingSummary: "A$20k equity-free",
    funding: "A$20,000 equity-free per team in the published program.",
    timing: "No 2027 closing date confirmed on the program page.",
    status: "Watchlist", source: "https://www.themap.co/accelerator",
  },
  {
    id: "google-anz-ai", name: "Google for Startups AI Accelerator", region: "Australia", location: "Australia / New Zealand, hybrid",
    focus: "Ten weeks of technical AI and ML support, workshops and mentors.",
    eligibility: "ANZ-based AI or ML startups around Seed to Series A. Best once Playground has traction and a technical project to bring.",
    fundingSummary: "Equity-free support",
    funding: "Equity-free support. Google Cloud credits subject to separate eligibility.",
    timing: "No 2027 intake date confirmed.",
    status: "Watchlist", source: "https://startup.google.com/programs/accelerator/australia-new-zealand/",
  },
  {
    id: "yc-winter-2027", name: "Y Combinator", region: "United States", location: "San Francisco",
    focus: "Generalist seed accelerator. Show a working product, customer traction, and how the platform scales.",
    eligibility: "Founders can apply internationally. The Winter 2027 batch runs in person in San Francisco.",
    fundingSummary: "US$500k",
    funding: "US$500,000. US$125,000 for 7%, plus US$375,000 via an uncapped MFN SAFE.",
    timing: "On-time deadline was 2 Nov 2026, 8 pm Pacific. Late and future-batch applications are available.",
    status: "Late applications", source: "https://www.ycombinator.com/apply", terms: "https://www.ycombinator.com/deal",
  },
  {
    id: "techstars-anywhere-2027", name: "Techstars Anywhere", region: "United States", location: "North American time zones",
    focus: "Remote-first pre-seed accelerator for domain experts. Applied AI is one area of interest.",
    eligibility: "Operate in North American time zones and attend three in-person offsites. Check incorporation eligibility.",
    fundingSummary: "US$220k standard US deal",
    funding: "US$220,000 standard US deal. US$20,000 for 5% common plus a US$200,000 uncapped MFN SAFE.",
    timing: "Latest round closed 18 Nov 2026. Cohort starts 8 Mar 2027. Watch for the next round.",
    status: "Watchlist", source: "https://www.techstars.com/accelerators/anywhere", terms: "https://www.techstars.com/investment-terms",
  },
  {
    id: "500-fellowship", name: "500 Global Fellowship", region: "United States", location: "San Francisco",
    focus: "Early-stage founders building for the US and global markets. Pilot or customer evidence helps.",
    eligibility: "The program is in San Francisco. The program page looks for founders already in the US or able to move within six months.",
    fundingSummary: "Up to US$50k initially",
    funding: "Up to US$50,000 initially and up to US$1M in possible follow-on funding.",
    timing: "The published cohort has started. Application form is available for future consideration. No next deadline confirmed.",
    status: "Watchlist", source: "https://500.co/founders/flagship",
  },
  {
    id: "alchemist-enterprise", name: "Alchemist Enterprise", region: "United States", location: "San Francisco / global",
    focus: "Pre-seed or seed investment and commercialization support for deeply technical B2B founders.",
    eligibility: "Best fit if Playground can demonstrate a technical advantage and a clear enterprise sales motion.",
    fundingSummary: "US$60k–US$1M, terms vary",
    funding: "US$60,000–US$1M by company and program. Terms vary.",
    timing: "Pitch form available. No general closing date published.",
    status: "Rolling", source: "https://www.alchemist.vc/pitch", terms: "https://www.alchemist.vc/faq",
  },
  {
    id: "ef-bangalore-winter-2027", name: "Entrepreneurs First Bangalore", region: "International", location: "Bangalore, then San Francisco",
    focus: "Talent-first program for individuals at ideation or company formation.",
    eligibility: "Full-time in person. Each founder applies individually. Prioritize this only if the team is still forming.",
    fundingSummary: "Up to US$250k if selected",
    funding: "Up to US$250,000 if selected for investment, plus a separate talent grant.",
    timing: "Second selection round closes 4 Dec 2026. February 2027 start. Check later selection rounds.",
    deadline: "2026-12-04", status: "Open", source: "https://apply.joinef.com/", terms: "https://www.joinef.com/faqs/bangalore/",
  },
  {
    id: "startup-chile-ignite", name: "Start-Up Chile", region: "International", location: "Santiago, Chile",
    focus: "Government-backed acceleration. Ignite is the route for startups with an operating MVP.",
    eligibility: "Check the next call's requirements for time in Chile, ownership, full-time commitment, and eligible expenses.",
    fundingSummary: "Equity-free co-funding",
    funding: "Stage-based equity-free co-funding. Verify the next call's amount and matching rules.",
    timing: "BIG 13 closed 24 Nov 2026, 1 pm Chile time (GMT−3). Next deadline not published.",
    status: "Watchlist", source: "https://startupchile.org/postula/",
  },
];

export function programStatus(program: Program, today: string) {
  if (program.deadline && program.deadline < today || program.starts && program.starts <= today) return "Watchlist";
  if (today > "2027-01-29" && ["Open", "Rolling", "Late applications"].includes(program.status) && !program.deadline) return "Verify dates";
  return program.status;
}
