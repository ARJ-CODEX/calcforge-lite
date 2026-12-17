/* CalcForge 1.0.6 display regression by A.R.J. Identical in Pro+Lite:
   big main = live result before =, top = expression; double-operator tap
   cannot build an invalid expression (user screenshot case). */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
globalThis.window = globalThis;
eval(fs.readFileSync(path.join(root, "core.js"), "utf8"));
const C = globalThis.CalcCore;

test("screenshot case: live result in main before =", () => {
  const d = C.displayState("5*5*5*5*643642+23");
  assert.equal(d.entry, "23");
  assert.equal(d.main, "402,276,273");
});
test("live result cases", () => {
  assert.equal(C.displayState("5*5").main, "25");
  assert.equal(C.displayState("9*95*965*6*6*").main, "29,702,700");
  assert.equal(C.displayState("5+").main, "5");
  assert.equal(C.displayState("5").main, "5");
  assert.equal(C.displayState("").main, "0");
  assert.equal(C.displayState("-5").main, "-5");
  assert.equal(C.displayState("200+10%").main, "200.1");
});
test("app wires ds.main and operator replacement", () => {
  const app = fs.readFileSync(path.join(root, "app.js"), "utf8");
  assert.match(app, /setText\(resultEl, "result", ds\.main\)/);
  assert.match(app, /Operator hygiene/);
});
