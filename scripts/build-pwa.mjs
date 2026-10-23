import { readdir, readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = new URL("../out/", import.meta.url);
async function walk(directory, prefix = "") {
  const files = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const relative = prefix + entry.name;
    // Optional notation/soundfont assets must not delay offline core tools.
    if (relative === 'vendor/alphatab') continue;
    if (entry.isDirectory()) files.push(...await walk(join(directory, entry.name), relative + "/"));
    else if (/\.(html|js|css|json|txt|png|svg|ico|woff2|webmanifest)$/.test(entry.name) && entry.name !== "sw.js") files.push(relative);
  }
  return files.sort();
}
const files = await walk(fileURLToPath(root));
const template = await readFile(new URL("../src/pwa/worker.js", import.meta.url), "utf8");
const hash = createHash("sha256").update(template);
for (const file of files) hash.update(file).update(await readFile(new URL(file, root)));
const version = hash.digest("hex").slice(0, 16);
const urls = files.map((file) => "/" + file.replace(/(^|\/)index\.html$/, "$1"));
const worker = template.replace("__CACHE_NAME__", `tuneandslam-${version}`).replace("/* __PRECACHE__ */ []", JSON.stringify(urls));
await writeFile(new URL("sw.js", root), worker);
console.log(`PWA: precached ${urls.length} files, version ${version}`);
