// Checks every approved YouTube video in src/lib/content.ts through YouTube's public oEmbed endpoint.
// 200 = public and embeddable. 401 or 403 = embedding disabled or private. 404 = removed.
// Usage: node scripts/check-embeds.mjs   (exits 1 if any approved video has a problem)
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

export function readApprovedIds(source) {
  const ids = [];
  for (const match of source.matchAll(/videoId:\s*"([\w-]{11})"[^}]*?status:\s*"approved"/g)) ids.push(match[1]);
  return ids;
}

export async function checkVideo(id, fetchImpl = fetch) {
  const url = `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${id}`)}`;
  try {
    const response = await fetchImpl(url, { signal: AbortSignal.timeout(10000) });
    if (response.ok) return { id, ok: true, note: "ok" };
    const reason = response.status === 404 ? "removed or private" : response.status === 401 || response.status === 403 ? "embedding disabled" : `HTTP ${response.status}`;
    return { id, ok: false, note: reason };
  } catch (error) {
    return { id, ok: false, note: `network error: ${error.message}` };
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const ids = readApprovedIds(readFileSync(new URL("../src/lib/content.ts", import.meta.url), "utf8"));
  const results = await Promise.all(ids.map((id) => checkVideo(id)));
  for (const result of results) console.log(`${result.ok ? "PASS" : "FAIL"}  ${result.id}  ${result.note}`);
  const failed = results.filter((result) => !result.ok);
  console.log(`\n${results.length - failed.length} of ${results.length} videos OK`);
  if (failed.length > 0) process.exit(1);
}
