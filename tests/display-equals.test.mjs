/* CalcForge equals display by A.R.J. Identical in Pro+Lite:
   before = expression BIG first line, realtime result SMALL below;
   after = result BIG first line, expression SMALL below (30 over 6x5). */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
globalThis.window = globalThis;
eval(fs.readFileSync(path.join(root, "core.js"), "utf8"));
const C = globalThis.CalcCore;

test("before =: 5*6+3 big, 33 small below", () => {
  const d = C.displayState("5*6+3");
  assert.equal(d.main, "5*6+3");
  assert.equal(d.top, "= 33");
});
test("equals wires result big, expression small below", () => {
  const app = fs.readFileSync(path.join(root, "app.js"), "utf8");
  assert.match(app, /setText\(resultEl, "result", formatted\)/);
  assert.match(app, /setText\(previewEl, "preview", doneExpr\)/);
  assert.match(app, /const text = C\.plainNumber\(value\)/,
    "copy is full precision, not the 3-decimal display text");
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  assert.ok(html.indexOf('id="result"') < html.indexOf('id="preview"'), "small line below big line");
});
test("taller display box", () => {
  const css = fs.readFileSync(path.join(root, "style.css"), "utf8");
  assert.match(css, /\.display\{[^}]*padding:24px 18px 18px/);
  assert.match(css, /\.result\{min-height:78px/);
  assert.match(css, /\.preview\{min-height:34px/);
});
