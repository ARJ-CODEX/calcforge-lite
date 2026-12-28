/* CalcForge 1.0.10 display regression by A.R.J. Identical in Pro+Lite:
   expression BIG first line, realtime result SMALL below it (64*4 / 256).
   After =: result big, "expression =" small above. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
globalThis.window = globalThis;
eval(fs.readFileSync(path.join(root, "core.js"), "utf8"));
const C = globalThis.CalcCore;

test("user screenshot: 64*4 big, 256 small below", () => {
  const d = C.displayState("64*4");
  assert.equal(d.main, "64*4");
  assert.equal(d.top, "= 256");
});
test("screenshot case", () => {
  const d = C.displayState("6*6*5262255*66");
  assert.equal(d.main, "6*6*5262255*66");
  assert.equal(d.top, "= 12,503,117,880");
});
test("app wires preview below, expr only after =", () => {
  const app = fs.readFileSync(path.join(root, "app.js"), "utf8");
  assert.match(app, /setText\(previewEl, "preview", \(ds\.top \|\| ""\)\.replace\(\/\^= \/, ""\)\)/);
  assert.match(app, /setText\(resultEl, "result", C\.formatExpression\(ds\.main\)\.replace/);
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  assert.ok(html.indexOf('id="result"') < html.indexOf('id="preview"'), "preview below result");
});
