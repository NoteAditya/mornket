import type { Channel } from "@/data/sources";
import type { Vertical } from "@/data/deals";
export type Category = "funding" | "deal" | "product" | "research" | "partnership" | "people" | "policy";
export interface RawItem {
  title: string; url: string; summary?: string; publishedAt?: string; source: string; sourceId: string;
  channel: Channel; weight?: number; scope?: "domain" | "broad"; points?: number; comments?: number; author?: string; discussUrl?: string; entityHint?: string;
}
export interface Signal {
  id: string; title: string; url: string; summary: string; source: string; sourceId: string; channel: Channel;
  publishedAt: string; verticals: Vertical[]; categories: Category[]; entities: string[];
  score: number; also: { source: string; url: string; channel: Channel }[];
  points?: number; comments?: number; discussUrl?: string; author?: string;
  funding?: { amountM: number; company?: string };
}
export interface ChannelStatus { channel: Channel; state: "live" | "needs-access" | "paused" | "error"; note?: string; checkedAt: string; count?: number }
export interface Archive { updatedAt: string; items: Signal[]; channels?: ChannelStatus[] }
