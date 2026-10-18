import { revalidatePath, revalidateTag } from "next/cache";
import { sweep, mergeArchive, normalize } from "./pipeline";
import { readArchive, writeArchive } from "./store";
import type { RawItem, ChannelStatus, Signal } from "./types";
import { dedupe } from "./pipeline";

export async function refreshArchive(ingested: RawItem[] = [], channels: ChannelStatus[] = []) {
  const [live, prev] = await Promise.all([sweep(), readArchive()]);
  const now = Date.now();
  const extra = dedupe(ingested.map((r) => normalize({ ...r, scope: r.scope ?? (r.channel === "x" || r.channel === "reddit" ? "broad" : "domain") }, now)).filter(Boolean) as any) as Signal[];
  const items = mergeArchive(prev?.items ?? [], [...extra, ...live.items]);
  const chMap = new Map<string, ChannelStatus>();
  for (const c of prev?.channels ?? []) chMap.set(c.channel, c);
  for (const c of live.channels) chMap.set(c.channel, c);
  for (const c of channels) chMap.set(c.channel, c);
  const before = new Set((prev?.items ?? []).map((i) => i.id));
  const added = items.filter((i) => !before.has(i.id)).length;
  // Blob writes are metered: skip the write when nothing new arrived and the archive is fresh (<3h).
  const fresh = prev?.updatedAt && Date.now() - Date.parse(prev.updatedAt) < 3 * 3600e3;
  if (added === 0 && fresh && !channels.length) { revalidatePath("/", "layout"); return { total: items.length, added, ingested: extra.length, liveOk: live.ok.length, liveFailed: live.failed, wrote: false }; }
  await writeArchive({ updatedAt: new Date().toISOString(), items, channels: [...chMap.values()] });
  revalidateTag("archive", { expire: 0 });
  revalidatePath("/", "layout");
  return { total: items.length, added, ingested: extra.length, liveOk: live.ok.length, liveFailed: live.failed, wrote: true };
}
