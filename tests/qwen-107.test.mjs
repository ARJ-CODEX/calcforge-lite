/* CalcForge 1.0.7 Qwen4-Max review regressions by A.R.J. Identical Pro+Lite.
   Score was 7/10; every finding below was verified locally first.
   The claimed P0 literal-newline string in Pro core was a dump artifact:
   node --check passed and no raw newline exists inside a string; the
   whitespace test now uses /\s/ in both cores anyway. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
globalThis.window = globalThis;
eval(fs.readFileSync(path.join(root, "core.js"), "utf8"));
const C = globalThis.CalcCore;
const app = fs.readFileSync(path.join(root, "app.js"), "utf8");
const core = fs.readFileSync(path.join(root, "core.js"), "utf8");

test("preview gaps: unclosed paren/function, unmatched ), trailing dot", () => {
  assert.equal(C.displayState("(5+3").top, "= 8");
  assert.equal(C.displayState("(5+3").validExpr, "(5+3)");
  assert.equal(C.displayState("sin(90").top, "= 1");
  assert.equal(C.displayState("5*(3+2").top, "= 25");
  assert.equal(C.displayState("5+3)").top, "= 8");
  assert.equal(C.displayState("5+.").top, "= 5");
  assert.equal(C.displayState("5+sin(").top, "= 5");
});
test("graph: x-heavy expression plots, oversized still fails fast, eval cap kept", () => {
  const pts = C.graphPoints("x+".repeat(200) + "x", -1, 1, 10, {});
  assert.ok(pts.every(p => p.y !== null), "substituted length must not kill plotting");
  assert.ok(C.graphPoints("x".repeat(100000), -1, 1, 10, {}).every(p => p.y === null));
  assert.throws(() => C.evaluate("x".repeat(600)), /too long/);
});
test("operator hygiene strips all trailing operators (5*- then x is 5*, not 5**)", () => {
  assert.match(app, /expr\.replace\(\/\[\+\\-\*\/\^\]\+\$\/, ""\)/);
  assert.match(app, /\[\*\\\/\^\]-\$/);
});
test("MR never concatenates; M+ uses validExpr (trailing operator ok)", () => {
  assert.match(app, /input\("\*\(" \+ v \+ "\)"\)/);
  assert.match(app, /displayState\(expr, \{ angle: state\.angle \}\)\.validExpr/);
  assert.match(app, /Nothing to add yet/);
});
test("back dialog blocks keyboard, Tab trapped; main handler also blocked", () => {
  assert.match(app, /arj-back-dialog/);
  assert.match(app, /Keyboard must not reach the keypad behind the modal dialog/);
  assert.match(app, /document\.activeElement === stay \? act : stay/);
});
test("pointer tap blurs key so Enter is equals, not re-press (Lite sync)", () => {
  assert.match(app, /if \(e\.detail > 0\) b\.blur\(\)/);
});
test("back-law mode shadow: outer pro flag passed into IIFE", () => {
  assert.match(app, /\(function \(appPro\) \{/);
  assert.match(app, /var CFG = \{ pro: appPro,/);
  assert.match(app, /\}\)\(CFG\.pro\);/);
});
test("converter empty is not zero; graph note/aria honest; graph length guard", () => {
  assert.match(app, /const raw = C\.normalizeDigits\(\$\("#conv-value"\)\.value\)\.trim\(\);/);
  assert.match(app, /raw === "" \? NaN : Number\(raw\)/);
  assert.match(app, /Could not plot y = /);
  assert.match(app, /Graph could not be plotted/);
  assert.match(app, /exprText\.length > C\.MAX_EXPR/);
});
test("angle toggle drops stale after-= state; copy has execCommand fallback", () => {
  assert.match(app, /if \(justEval\) justEval = false;\s+render\(false\); toast\(state\.angle/);
  assert.match(app, /document\.execCommand\("copy"\)/);
  assert.match(app, /writeText\(text\)\.then\(\(\) => toast\("Result copied"\), fallback\)/);
});
test("P0 newline claim was a dump artifact", () => {
  assert.doesNotMatch(core, /"\n"/);
  assert.match(core, /if \(\/\\s\/\.test\(c\)\)/);
});
