// Writes collector/sources.json from the site's source registry (box + reddit feeds).
import { writeFileSync } from "node:fs";
import { SOURCES, BOX_SOURCES } from "../data/sources";
const list = [...BOX_SOURCES, ...SOURCES.filter((s) => s.channel === "reddit")].map(({ id, name, url, channel, scope }) => ({ id, name, url, channel, scope }));
writeFileSync(new URL("../collector/sources.json", import.meta.url), JSON.stringify(list, null, 1) + "\n");
console.log(`wrote ${list.length} sources`);
