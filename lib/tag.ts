import { ENTITIES } from "@/data/entities";
import type { Vertical } from "@/data/deals";
import type { Category } from "./types";

const V: Record<Vertical, RegExp> = {
  "physical-ai": /\b(physical ai|embodied|robot(ic)? foundation|foundation models? for robot|vision[- ]language[- ]action|\bVLA\b|world models?|sim[- ]to[- ]real|imitation learning|robot learning|teleoperat\w*|robot brain|spatial intelligence|generalist (robot|polic)|general[- ]purpose robot\w*|robot(s|ics)? (AI|models?|learning|intelligence)|AI (models?|brains?) for robots?|humanoid AI|autonomy (stack|software)|foundation models?|robotics models?|gr00t|gemini robotics|cosmos (world|model)|isaac (lab|sim)|lerobot|openpi|dexterous|manipulation polic)/i,
  robotics: /\b(robot\w*|humanoid\w*|quadruped\w*|drones?|uavs?|unmanned|autonomous (vehicle|truck|driving|ship|vessel|boat|tractor|forklift|system|machine)s?|self[- ]driving|robotaxis?|driverless|lidar|warehouse automation|cobots?|grippers?|exoskeleton\w*|\bAMRs?\b|\bAGVs?\b|ROS ?2|optimus|waymo|zoox|cybercab|teleop\w*|end[- ]effector)/i,
  hardware: /\b(chips?|chipmakers?|semiconductors?|semis|GPUs?|TPUs?|NPUs?|ASICs?|FPGAs?|foundr(y|ies)|wafers?|fabs?\b|TSMC|NVIDIA|AMD|Intel|Arm\b|RISC-V|HBM\d?|DRAM|NAND|memory chips?|advanced packaging|CoWoS|chiplets?|photonic\w*|co-packaged optics|interconnects?|accelerators?|data ?cent(er|re)s?|silicon|lidar|image sensors?|sensors?|batter(y|ies)|solid[- ]state|cells?\b|actuators?|servo\w*|motors?|gearbox\w*|reducers?|edge (ai|compute|computing)|jetson|SoCs?|transistors?|EUV|ASML|\d+ ?nm\b|2nm|3nm|Blackwell|Rubin|Instinct|Gaudi|Trainium|Inferentia|supercomputer\w*|exaflop\w*)/i,
};
// Strong hardware terms (used to gate broad sources so generic "cell"/"motor" don't leak in)
const HW_STRONG = /\b(chips?|chipmakers?|semiconductors?|GPUs?|TPUs?|NPUs?|ASICs?|foundr(y|ies)|wafers?|TSMC|NVIDIA|AMD\b|RISC-V|HBM\d?|DRAM|CoWoS|chiplets?|photonic\w*|accelerators?|lidar|actuators?|jetson|EUV|ASML|\d ?nm\b|Blackwell|Rubin|Instinct|Trainium|data ?cent(er|re)s?|battery cells?|solid[- ]state batter\w*)/i;
const JUNK = /\b(deals? on|\bdeal\b:|% off|discount|coupon|black friday|prime day|cyber monday|best .{0,40} (to buy|for (gaming|you|the money))|giveaway|sponsored|price drop|lowest price|on sale|horoscope|wordle|crossword|how to watch|stream(ing)? free)\b/i;
const OFF = /\b(nfl|nba|mlb|recipe|celebrity|movie review|tv show|box office|fashion week|bitcoin price|memecoin)\b/i;

const C: [Category, RegExp][] = [
  ["funding", /\b((raises?|raised|raising|secures?|closes?|lands?|bags?|nabs?)\s+(an?\s+)?(additional\s+|another\s+|fresh\s+|new\s+|nearly\s+|over\s+|more than\s+|up to\s+)?(US)?(\$|€|£|¥|rmb|\d)|funding round|raises? funding|series [a-h]\b|seed (round|funding)|pre-seed|valuation|valued at|unicorn|investment round|venture round|growth round|tender offer|in talks to raise|seeks? (US)?\$)/i],
  ["deal", /\b(acquir\w+|acquisition|merger|merges|buys|to buy|takeover|IPO|initial public offering|SPAC|goes public|go public|listing|lists on|files to go public|S-1)\b/i],
  ["product", /\b(launch\w*|unveil\w*|introduc\w*|releas\w*|debut\w*|ships?|shipping|now available|rolls? out|announc\w+ (new|its)|preorders?|pre-orders?|deliveries|production (line|ramp)|mass production|tapes? out|tape-out|samples?)\b/i],
  ["research", /\b(paper|arxiv|researchers?|study|benchmark|dataset|preprint|we propose|we present|novel|state-of-the-art|lab demonstrates)\b/i],
  ["partnership", /\b(partner\w*|collaborat\w*|teams? up|alliance|joins forces|agreement|MoU|signs? (a |an )?deal|supply deal|contract|selects|chooses|deploy\w* (with|at))\b/i],
  ["people", /\b(hires?|hired|hiring|appoint\w*|names? .{0,30}(CEO|CTO|CFO|chief|president|head)|joins as|steps down|departs|resigns|layoffs?|lays off|poach\w*|talent)\b/i],
  ["policy", /\b(regulat\w*|policy|export controls?|tariffs?|bans?|banned|law\b|legislation|bill\b|senate|congress|commission|NHTSA|FAA|DoD|Pentagon|government|subsid\w*|CHIPS Act|sanctions?|ministry|MIIT|safety (rules|standard)|investigation|probe)\b/i],
];

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const CS = new Set(["Meta", "Musk", "Etched", "Sequoia", "Accel", "Zipline", "Optimus", "Unitree", "Wayve", "Groq", "Anduril", "Skild", "Saronic", "Galbot", "Hesai", "Cerebras"]);
const ENT_RX = ENTITIES.map((e) => ({
  slug: e.slug, tier: e.tier,
  rx: e.aliases.map((a) => {
    const caseSensitive = a.length <= 4 || /^[A-Z0-9]+$/.test(a) || CS.has(a);
    return new RegExp(`(^|[^\\p{L}\\p{N}])${escape(a)}(?=$|[^\\p{L}\\p{N}])`, caseSensitive ? "u" : "iu");
  }),
}));
// Etched is also an English word: require chip/AI context
{ const et = ENT_RX.find((x) => x.slug === "etched"); if (et) et.rx = [/(^|[^\p{L}])Etched(?=[^\p{L}]|$)(?=.*\b(chip|AI|Sohu|inference|transformer|ASIC|raise|valuation|funding|startup)\b)/u, /Sohu chip/iu]; }
// add case-sensitive "Meta" for the meta entity
ENT_RX.find((x) => x.slug === "meta")?.rx.push(/(^|[^\p{L}])Meta(?=[^\p{L}]|$)(?!\s*(Quest|Ray-Ban|glasses))/u);

const GATE_OK = new Set(ENTITIES.filter((e) => e.kind === "startup" || e.kind === "investor").map((e) => e.slug));
const PAI_ENT = new Set(ENTITIES.filter((e) => e.verticals[0] === "physical-ai" && e.kind !== "investor").map((e) => e.slug));
export const isPhysicalAIEntity = (slug: string) => PAI_ENT.has(slug);
export function tagVerticals(text: string): Vertical[] {
  return (Object.keys(V) as Vertical[]).filter((k) => V[k].test(text));
}
export function tagCategories(text: string): Category[] {
  return C.filter(([, rx]) => rx.test(text)).map(([c]) => c);
}
export function tagEntities(text: string): string[] {
  const out: string[] = [];
  for (const e of ENT_RX) if (e.rx.some((r) => r.test(text))) out.push(e.slug);
  return out;
}
export function entityTier(slug: string) { return ENT_RX.find((e) => e.slug === slug)?.tier ?? 3; }

export function isRelevant(title: string, summary: string, scope: "domain" | "broad", verticals: Vertical[], entities: string[]) {
  const t = `${title} ${summary}`;
  if (JUNK.test(title) || OFF.test(title)) return false;
  if (scope === "domain") return true;
  // broad sources: needs a robotics / physical-AI hit, or a STRONG hardware hit in the title, or a tracked entity in the title
  if (verticals.includes("physical-ai") || V.robotics.test(title)) return true;
  if (HW_STRONG.test(title)) return true;
  if (tagEntities(title).some((e) => GATE_OK.has(e))) return true;
  return /\b(humanoid|robot)/i.test(summary.slice(0, 160)) && V.robotics.test(t);
}

const AMT = /\b(?:raises?|raised|secures?|closes?|lands?|nabs?|bags?|gets?|picks up|announces?)\s+(?:an?\s+)?(?:additional\s+|another\s+|fresh\s+|new\s+|nearly\s+|over\s+|more than\s+|up to\s+)?(?:US)?\$\s?(\d+(?:\.\d+)?)\s*(million|billion|mn|bn|m|b)\b/i;
const AMT2 = /\$\s?(\d+(?:\.\d+)?)\s*(million|billion|mn|bn|m|b)\b[^.]{0,40}\b(series [a-h]|seed|round|funding|raise)/i;
export function extractFunding(title: string): { amountM: number; company?: string } | undefined {
  const m = title.match(AMT) || title.match(AMT2);
  if (!m) return undefined;
  const n = parseFloat(m[1]); const unit = m[2].toLowerCase();
  const amountM = unit.startsWith("b") ? n * 1000 : n;
  if (!(amountM > 0.5 && amountM < 100000)) return undefined;
  const idx = title.search(/\b(raises?|raised|secures?|closes?|lands?|nabs?|bags?|gets?|picks up|announces?)\b/i);
  let company: string | undefined;
  if (idx > 0) {
    const words = title.slice(0, idx).replace(/^.*?:\s*/, "").replace(/['’]s$/, "").trim().split(/\s+/);
    const tail: string[] = []; for (let i = words.length - 1; i >= 0 && tail.length < 4; i--) { if (/^[A-Z0-9]/.test(words[i])) tail.unshift(words[i]); else break; }
    company = tail.join(" ");
    if (company.length > 48 || company.length < 2) company = undefined;
  }
  return { amountM, company };
}
