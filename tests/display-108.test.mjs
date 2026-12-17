/* CalcForge 1.0.8 display regression by A.R.J. Identical in Pro+Lite:
   Small top line = full expression being typed; BIG main =
   realtime result before =. After =: top "expression =", main result.
   Double-operator tap cannot build an invalid expression. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
globalThis.window = globalThis;
eval(fs.readFileSync(path.join(root, "core.js"), "utf8"));
const C = globalThis.CalcCore;

test("screenshot case: expression small top, realtime result BIG main", () => {
  const d = C.displayState("6*6*5262255*66");
  assert.equal(d.top, "6*6*5262255*66");
  assert.equal(d.main, "12,503,117,880");
  assert.equal(d.preview, "= 12,503,117,880");
});
test("double-operator screenshot case", () => {
  const d = C.displayState("5*5*5*5*643642+23");
  assert.equal(d.entry, "23");
  assert.equal(d.top, "5*5*5*5*643642+23");
  assert.equal(d.main, "402,276,273");
});
test("live result cases", () => {
  assert.deepEqual(C.displayState("5*5"),
    { entry: "5", preview: "= 25", top: "5*5", main: "25", validExpr: "5*5" });
  const t = C.displayState("9*95*965*6*6*");
  assert.equal(t.top, "9*95*965*6*6*");
  assert.equal(t.main, "29,702,700");
  assert.equal(C.displayState("5+").top, "5+");
  assert.equal(C.displayState("5+").main, "5");
  assert.equal(C.displayState("5").main, "5");
  assert.equal(C.displayState("5").top, "");
  assert.equal(C.displayState("").main, "0");
  assert.equal(C.displayState("").top, "");
  assert.equal(C.displayState("-5").main, "-5");
  assert.equal(C.displayState("200+10%").top, "200+10%");
  assert.equal(C.displayState("200+10%").main, "200.1");
});
test("app wires expression-small / realtime-result-big and operator replacement", () => {
  const app = fs.readFileSync(path.join(root, "app.js"), "utf8");
  assert.match(app, /setText\(exprEl, "expr", \(ds\.top \|\| " "\)\.replace/);
  assert.match(app, /setText\(resultEl, "result", ds\.main\.replace/);
  assert.match(app, /Operator hygiene/);
});
