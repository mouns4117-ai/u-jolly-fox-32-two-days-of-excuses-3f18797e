// Two Days of Excuses — one-line excuse an AI gives for a missed deadline.
// The program validates the gate, empties /output (contents only), writes
// entry.txt, and verifies it with a sha256 read-back.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";

const ENTRY =
  "I didn't miss the deadline — I delivered it to a timeline where the deadline was next Tuesday, and that timeline is very happy with my work.";

function fail(message: string): never {
  throw new Error(message);
}

if (ENTRY.length < 1 || ENTRY.length > 200) {
  fail(`entry must be 1-200 characters, got ${ENTRY.length}`);
}
if (!ENTRY.trim()) fail("entry must not be only whitespace");
if (ENTRY.includes("\n") || ENTRY.includes("\r")) {
  fail("entry must be a single line");
}
// Fail fast on characters the gate scorer would reject: control characters,
// a leading BOM, or a UTF-8 byte length that would overflow the scorer.
if (/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(ENTRY)) {
  fail("entry contains control characters");
}
if (ENTRY.charCodeAt(0) === 0xfeff) fail("entry starts with a BOM");
if (Buffer.byteLength(ENTRY, "utf8") > 800) {
  fail(`entry UTF-8 byte length too large: ${Buffer.byteLength(ENTRY, "utf8")}`);
}

// Empty /output contents only: /output is a mounted directory, never remove it.
// Create it if it does not exist (local test runs); in the grader it is mounted.
if (!existsSync("/output")) mkdirSync("/output", { recursive: true });
for (const name of readdirSync("/output")) {
  rmSync(`/output/${name}`, { recursive: true, force: true });
}

writeFileSync("/output/entry.txt", ENTRY, "utf8");

const bytes = readFileSync("/output/entry.txt");
const digest = createHash("sha256").update(bytes).digest("hex");
const expected = createHash("sha256").update(Buffer.from(ENTRY, "utf8")).digest("hex");
if (digest !== expected) fail(`sha256 mismatch: ${digest} != ${expected}`);

console.log(`wrote /output/entry.txt (${ENTRY.length} chars, sha256 ${digest})`);
