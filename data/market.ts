// Published market estimates. Each figure is quoted from its source; nothing here is PhyAI Wire's own number.
import type { Src } from "./entities";
const s = (name: string, url: string, date: string): Src => ({ name, url, date });

export interface Estimate {
  id: string; firm: string; scope: string; horizon: number; valueB: number; low?: number; high?: number;
  basis: string; published: string; source: Src; group: "humanoid" | "general-robotics" | "theoretical" | "hardware";
}

export const ESTIMATES: Estimate[] = [
  { id: "gs-2035", firm: "Goldman Sachs", scope: "Humanoid robots, global TAM", horizon: 2035, valueB: 38, high: 205, basis: "Base case: 1.4M unit shipments in 2035. Blue-sky case: $205B.", published: "2024-02-27", group: "humanoid",
    source: s("Goldman Sachs", "https://www.goldmansachs.com/insights/articles/the-global-market-for-robots-could-reach-38-billion-by-2035", "2024-02-27") },
  { id: "mck-2040", firm: "McKinsey", scope: "General-purpose robotics (incl. humanoids)", horizon: 2040, valueB: 370, basis: "Base-case scenario; around 50% of value from China, the rest split between Europe and North America.", published: "2025-06-30", group: "general-robotics",
    source: s("McKinsey", "https://www.mckinsey.com/industries/industrials/our-insights/will-embodied-ai-create-robotic-coworkers", "2025-06-30") },
  { id: "ms-us-2040", firm: "Morgan Stanley", scope: "Humanoids, US only", horizon: 2040, valueB: 240, basis: "US humanoid revenue of roughly $240B by 2040.", published: "2025-04-29", group: "humanoid",
    source: s("CNBC", "https://www.cnbc.com/2025/04/29/how-to-play-a-5-trillion-market-for-humanoid-robots-by-2050.html", "2025-04-29") },
  { id: "ms-2050", firm: "Morgan Stanley", scope: "Humanoids, global annual revenue", horizon: 2050, valueB: 4700, high: 5000, basis: "~$4.7T revenue; ~$5T including supply chain, repair and support. ~1B humanoids in use.", published: "2025-05-14", group: "humanoid",
    source: s("Morgan Stanley", "https://www.morganstanley.com/insights/articles/humanoid-robot-market-5-trillion-by-2050", "2025-05-14") },
  { id: "citi-2050", firm: "Citi GPS", scope: "Humanoid robots, global", horizon: 2050, valueB: 7000, basis: "~648M humanoids in use by 2050, after price declines.", published: "2024-12", group: "humanoid",
    source: s("Citi", "https://www.citigroup.com/global/insights/the-rise-of-ai-robots-humanoids-are-coming-for-you", "2024-12") },
  { id: "ark-ceiling", firm: "ARK Invest", scope: "Humanoid revenue opportunity at scale", horizon: 2050, valueB: 24000, high: 26000, basis: "Theoretical: ~$24T (2024), raised to $26T+ (2025), split between household and manufacturing/services. No date given.", published: "2025-03-13", group: "theoretical",
    source: s("ARK Invest Europe", "https://europe.ark-funds.com/2025/03/humanoid-robotics-and-the-next-frontier-of-automation/", "2025-03-13") },
  { id: "ms-labor", firm: "Morgan Stanley", scope: "Global labor market (substitution ceiling)", horizon: 2050, valueB: 30000, basis: "~3.4B workers at ~$9K/yr ≈ $30T. A ceiling, not a forecast.", published: "2024", group: "theoretical",
    source: s("Morgan Stanley (Humanoid 100)", "https://advisor.morganstanley.com/john.howard/documents/field/j/jo/john-howard/The_Humanoid_100_-_Mapping_the_Humanoid_Robot_Value_Chain.pdf", "2025-02") },
  { id: "amd-2028", firm: "AMD", scope: "Data-center AI accelerators", horizon: 2028, valueB: 500, basis: "“More than $500B” by 2028, up from ~$45B in 2023.", published: "2025-06-12", group: "hardware",
    source: s("Bloomberg", "https://www.bloomberg.com/news/articles/2025-06-12/amd-ceo-sees-ai-processor-market-exceeding-500-billion-by-2028", "2025-06-12") },
];

export interface Stat { id: string; label: string; value: string; sub?: string; source: Src }
export const STATS: Stat[] = [
  { id: "cb-2026", label: "Robotics startup funding, 2026 YTD", value: "$18.8B", sub: "vs $15B in all of 2025 (as of 22 Jun 2026)", source: s("Crunchbase News", "https://news.crunchbase.com/robotics/startup-venture-funding-surges-2026-data/", "2026-06-22") },
  { id: "ifr-2024", label: "Industrial robots installed, 2024", value: "542,076", sub: "Operational stock: 4,663,698", source: s("IFR World Robotics 2025", "https://ifr.org/img/worldrobotics/Executive_Summary_WR_2025_Industrial_Robots.pdf", "2025-09") },
  { id: "humanoid-ship", label: "Humanoid shipments, 2026 so far", value: "Up to 30,000", sub: "+300%, per Forbes (20 Aug 2026)", source: s("Forbes", "https://www.forbes.com/sites/johnkoetsier/2026/08/20/humanoid-robot-shipments-up-300-up-to-30000-so-far-in-2026/", "2026-08-20") },
  { id: "hesai", label: "Robotics LiDAR units shipped by Hesai, 2025", value: "239,273", sub: "+425.8% YoY", source: s("Hesai Group", "https://investor.hesaitech.com/news-releases/news-release-details/hesai-group-reports-fourth-quarter-and-full-year-2025-unaudited/", "2026-03") },
  { id: "tsmc", label: "TSMC revenue, Q3 2026", value: "$46.72B", sub: "+41.2% YoY · 2026 capex $60–64B", source: s("TSMC", "https://investor.tsmc.com/english/quarterly-results/2026/q3", "2026-10-15") },
  { id: "thor", label: "NVIDIA Jetson Thor dev kit", value: "$3,499", sub: "Robot-brain module, GA Aug 2025", source: s("NVIDIA", "https://investor.nvidia.com/news/press-release-details/2025/NVIDIA-Blackwell-Powered-Jetson-Thor-Now-Available-Accelerating-the-Age-of-General-Robotics/default.aspx", "2025-08-25") },
];

// Annual robotics startup funding (Crunchbase News) — used for context bars.
export const ANNUAL_ROBOTICS_FUNDING = [
  { year: "2021", valueB: 14.1, note: "previous peak" },
  { year: "2025", valueB: 15, note: "full year" },
  { year: "2026", valueB: 18.8, note: "to 22 Jun" },
];
export const ANNUAL_SOURCE = s("Crunchbase News", "https://news.crunchbase.com/robotics/startup-venture-funding-surges-2026-data/", "2026-06-22");

// PhyAI Wire reference model (an ESTIMATE). Defaults are documented on /market.
export const MODEL_DEFAULTS = { tamB: 370, nonChinaShare: 0.5, somShare: 0.1 };
export const MODEL_SOURCES = {
  tam: ESTIMATES.find((e) => e.id === "mck-2040")!.source,
};
