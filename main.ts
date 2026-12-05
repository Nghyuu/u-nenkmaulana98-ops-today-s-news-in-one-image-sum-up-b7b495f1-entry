// The Sunday Edition — 6 December 2026 front page.
//
// This program ships one pre-rendered newspaper page (assets/page.png)
// and copies it, after validation, to $MAKEFUN_OUTPUT_DIR/entry.png.
// The page sums up Sunday 6 December 2026: the Bitcoin crash as the
// lead story, plus the Reko Diq mine attack, the F-16 downing near the
// Strait of Hormuz, the Waltz press-secretary appointment, and the
// World Chess Championship. Every story on the page names its source
// and the date 6 December 2026. No network is used at run time.

import { chmodSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const MAX_BYTES = 1_048_576;
const MAX_WIDTH = 1024;
const MAX_HEIGHT = 1024;
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function fail(message: string): never {
  throw new Error(`entry failed: ${message}`);
}

function here(): string {
  return dirname(fileURLToPath(import.meta.url));
}

function checkPng(bytes: Buffer): { width: number; height: number } {
  if (bytes.length < 33) fail("asset is too short to be a PNG");
  if (!bytes.subarray(0, 8).equals(PNG_SIGNATURE)) {
    fail("asset does not start with the PNG signature");
  }
  if (bytes.toString("ascii", 12, 16) !== "IHDR") {
    fail("asset has no IHDR chunk where one is expected");
  }
  const width = bytes.readUInt32BE(16);
  const height = bytes.readUInt32BE(20);
  if (width === 0 || height === 0) fail("asset has a zero dimension");
  if (width > MAX_WIDTH || height > MAX_HEIGHT) {
    fail(`asset is ${width}x${height}, over the ${MAX_WIDTH}x${MAX_HEIGHT} cap`);
  }
  return { width, height };
}

function main(): void {
  const outDir = process.env.MAKEFUN_OUTPUT_DIR;
  if (!outDir) fail("MAKEFUN_OUTPUT_DIR is not set");

  const assetPath = join(here(), "assets", "page.png");
  const bytes = readFileSync(assetPath);
  if (bytes.length > MAX_BYTES) {
    fail(`asset is ${bytes.length} bytes, over the ${MAX_BYTES} byte cap`);
  }
  const { width, height } = checkPng(bytes);

  mkdirSync(outDir, { recursive: true });
  const target = join(outDir, "entry.png");
  writeFileSync(target, bytes);
  try {
    chmodSync(target, 0o644);
  } catch {
    // The file is already written; a chmod failure must not lose it.
    console.error("warning: could not chmod entry.png to 0644");
  }
  console.log(`wrote ${target} (${width}x${height}, ${bytes.length} bytes)`);
}

main();
