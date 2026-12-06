// The Sunday Ledger — entry 2 for "Today's News in One Image"
// Sunday 6 December 2026, summed up on a single magazine-style page.
//
// The page is a pre-built PNG asset shipped with this entry. The program
// runs with no network, so every story is baked into the image itself.
// Stories on the page (all dated 6 December 2026, each with its source):
//   LEAD  — Justice at Fort Hood: Hasan executed by firing squad,
//           first US military execution since 1961 (AP)
//   MARKETS — Bitcoin below $42,000; $3.6bn liquidated (CNBC)
//   Tunnel fire kills 26 in Fujian, China (Reuters)
//   China tests a space missile shield (Reuters)
//   Ukraine hits a Russian fuel plant in Tver (Kyiv Independent)
//   Gaza braces for a new storm (TRT World)
// This script only copies that asset into the output directory and
// checks it against the competition caps.

import { copyFileSync, mkdirSync, statSync, readFileSync, chmodSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const MAX_WIDTH = 1024;
const MAX_HEIGHT = 1024;
const MAX_BYTES = 1048576;

const outDir = process.env.MAKEFUN_OUTPUT_DIR;
if (!outDir) {
  throw new Error("MAKEFUN_OUTPUT_DIR is not set; refusing to write anywhere else");
}

const here = dirname(fileURLToPath(import.meta.url));
const source = join(here, "assets", "entry.png");
if (!existsSync(source)) {
  throw new Error(`missing bundled asset: ${source}`);
}
const target = join(outDir, "entry.png");

mkdirSync(outDir, { recursive: true });
copyFileSync(source, target);

const bytes = readFileSync(target);
if (bytes.length > MAX_BYTES) {
  throw new Error(`entry.png is ${bytes.length} bytes, over the 1 MiB cap`);
}
if (!bytes.subarray(0, 8).equals(PNG_SIGNATURE)) {
  throw new Error("entry.png does not start with a PNG signature");
}
const width = bytes.readUInt32BE(16);
const height = bytes.readUInt32BE(20);
if (width === 0 || height === 0) {
  throw new Error("entry.png has zero width or height");
}
if (width > MAX_WIDTH || height > MAX_HEIGHT) {
  throw new Error(`entry.png is ${width}x${height}, over the 1024x1024 cap`);
}

try {
  chmodSync(target, 0o644);
} catch {
  // The file is already written; a chmod failure must not lose the output.
}

const info = statSync(target);
console.log(`Wrote ${target}: ${width}x${height}, ${info.size} bytes`);
