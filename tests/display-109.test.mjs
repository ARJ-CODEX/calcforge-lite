/* CalcForge 1.0.9 display regression by A.R.J. Identical in Pro+Lite:
   Swap lines only: expression comes DOWN into BIG main while typing;
   realtime result SMALL on top, never big before =. After =: top
   "expression =", main result big. Double-operator tap stays valid. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
globalThis.window = globalThis;
eval(fs.readFileSync(path.join(root, "core.js"), "utf8"));
const C = globalThis.CalcCore;

test("screenshot case: expression BIG main, realtime result SMALL top", () => {
  const d = C.displayState("6*6*5262255*66");
  assert.equal(d.main, "6*6*5262255*66");
  assert.equal(d.top, "= 12,503,117,880");
  assert.equal(d.preview, "= 12,503,117,880");
});
test("double-operator screenshot case", () => {
  const d = C.displayState("5*5*5*5*643642+23");
  assert.equal(d.entry, "23");
  assert.equal(d.main, "5*5*5*5*643642+23");
  assert.equal(d.top, "= 402,276,273");
});
test("live result cases", () => {
  assert.deepEqual(C.displayState("5*5"),
    { entry: "5", preview: "= 25", top: "= 25", main: "5*5", validExpr: "5*5" });
  const t = C.displayState("9*95*965*6*6*");
  assert.equal(t.main, "9*95*965*6*6*");
  assert.equal(t.top, "= 29,702,700");
  assert.equal(C.displayState("5+").main, "5+");
  assert.equal(C.displayState("5+").top, "= 5");
  assert.equal(C.displayState("5").main, "5");
  assert.equal(C.displayState("5").top, "");
  assert.equal(C.displayState("").main, "0");
  assert.equal(C.displayState("").top, "");
  assert.equal(C.displayState("-5").main, "-5");
  assert.equal(C.displayState("-5").top, "");
  assert.equal(C.displayState("200+10%").main, "200+10%");
  assert.equal(C.displayState("200+10%").top, "= 200.1");
});
test("app wires expression-big / realtime-result-small and operator replacement", () => {
  const app = fs.readFileSync(path.join(root, "app.js"), "utf8");
  assert.match(app, /setText\(exprEl, "expr", \(ds\.top \|\| " "\)\.replace/);
  assert.match(app, /setText\(resultEl, "result", ds\.main\.replace/);
  assert.match(app, /Operator hygiene/);
});
