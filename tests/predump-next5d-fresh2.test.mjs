/* CalcForge Lite deep hardening (next5d-fresh2, 2026-12-24) by A.R.J.
   Regression guards for bugs verified in real Chromium (behavioral
   cases live in tests/browser-check.mjs): stale-tab clear
   resurrection, history-tap digit concatenation, Persian/Arabic
   keyboard digits dead despite the guide claim, paste dead, modal
   background Tab-reachable, corrupt history overflow, long after-=
   expression ellipsis-truncated, ± on trailing operator, glass
   slider unsaved until change, Electron second-instance window and
   swallowed close. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const read = f => fs.readFileSync(path.join(root, f), "utf8");

test("stored data caps: raw size, v length/finite, timestamps clamped", () => {
  const app = read("app.js");
  assert.match(app, /raw\.length > 524288/);
  assert.match(app, /h\.v\.length <= 32/);
  assert.match(app, /Number\.isFinite\(Number\(h\.v\)\)/);
  assert.match(app, /Math\.min\(p\.historyClearedAt, Date\.now\(\)\)/);
  assert.match(app, /\.slice\(0, 1000\)/);
});

test("clear in either tab wins; merged state persisted, no ping-pong", () => {
  const app = read("app.js");
  assert.match(app, /if \(clearedAt === 0 \|\| h\.t > clearedAt\) merged\.push\(h\)/);
  assert.doesNotMatch(app, /ext\.history\.includes\(h\)/);
  assert.match(app, /if \(mergeDiffers\) saveSoon\(\)/);
});

test("history reuse is justEval; toggle-sign strips trailing operator", () => {
  const app = read("app.js");
  assert.match(app, /closeSheets\(\); render\(false\);\n(?:.*\n)*?\s+justEval = true;/);
  assert.match(app, /const base = expr\.replace\(\/\[\+\\-\*\/\^\(\]\+\$\/, ""\)/);
});

test("keyboard digits normalized; paste capped, validated, honest", () => {
  const app = read("app.js");
  assert.match(app, /const key = e\.key\.length === 1 \? C\.normalizeDigits\(e\.key\) : e\.key/);
  assert.match(app, /addEventListener\("paste"/);
  assert.match(app, /next\.length > C\.MAX_EXPR/);
  assert.match(app, /Pasted text is not a valid expression/);
  assert.match(read("GUIDE.md"), /paste an\nexpression/);
});

test("modal overlays inert the background app; exit fallback honest", () => {
  const app = read("app.js");
  assert.match(app, /appEl\.inert = anyOpen/);
  assert.match(app, /Exit is unavailable in this preview/);
  assert.match(app, /saveSoon\(\); \/\/ persist even if Back\/kill lands before "change"/);
});

test("overflow: preview wraps capped, history result breaks, toast capped", () => {
  const css = read("style.css");
  assert.match(css, /\.preview\{min-height:34px;max-height:58px;overflow-y:auto/);
  assert.doesNotMatch(css, /\.preview\{[^}]*text-overflow:ellipsis/);
  assert.match(css, /\.histitem \.r\{[^}]*word-break:break-all\}/);
  assert.match(css, /\.toast\{[^}]*max-width:calc\(100vw - 24px\)/);
  assert.doesNotMatch(css, /backdrop-filter/);
});

test("Electron: lock holder only creates; unanswered close quits", () => {
  const main = read("main.js");
  assert.match(main, /const gotLock=app\.requestSingleInstanceLock\(\)/);
  assert.match(main, /if\(!gotLock\) app\.quit\(\);\nelse \{/);
  assert.match(main, /if\(shown!=="handled"\)\{ confirmedExit=true; app\.quit\(\); \}/);
});

test("CI least-privilege; gitignore covers root binaries", () => {
  assert.match(read(".github/workflows/ci.yml"), /permissions:\n  contents: read/);
  const gi = read(".gitignore").split("\n");
  for (const line of ["*.apk", "*.aab", "*.deb", "*.AppImage", "*.keystore", ".env"])
    assert.ok(gi.includes(line), line);
  // package-lock.json must stay tracked for npm ci reproducibility
  assert.ok(!gi.includes("package-lock.json"));
  const lock = JSON.parse(read("package-lock.json"));
  const pkg = JSON.parse(read("package.json"));
  assert.equal(lock.version, pkg.version);
  assert.equal(lock.packages[""].version, pkg.version);
});

test("locale observer inspects added subtrees only", () => {
  const loc = read("locale-en.js");
  assert.match(loc, /r\.addedNodes\.forEach/);
  assert.doesNotMatch(loc, /new MutationObserver\(scan\)/);
});
