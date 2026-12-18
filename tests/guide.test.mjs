/* CalcForge in-app guide by A.R.J. Identical in Pro+Lite:
   the User guide sheet must actually render GUIDE_TEXT, not stay empty. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

test("guide text exists with real sections", () => {
  globalThis.window = globalThis;
  eval(fs.readFileSync(path.join(root, "guide.js"), "utf8"));
  assert.match(globalThis.GUIDE_TEXT, /## Getting started/);
  assert.match(globalThis.GUIDE_TEXT, /## Troubleshooting/);
  assert.ok(globalThis.GUIDE_TEXT.length > 3000);
});
test("app renders the guide into the sheet at startup", () => {
  const app = fs.readFileSync(path.join(root, "app.js"), "utf8");
  assert.match(app, /function buildGuide\(\)/);
  assert.match(app, /\$\("#guide-body"\)/);
  assert.match(app, /window\.GUIDE_TEXT/);
  assert.match(app, /\n  buildGuide\(\);/);
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  assert.match(html, /data-open="sheet-guide">User guide/);
  assert.match(html, /id="guide-body"/);
  assert.ok(html.indexOf('src="guide.js"') < html.indexOf('src="app.js"'));
});
