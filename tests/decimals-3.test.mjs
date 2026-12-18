import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const src = readFileSync(new URL("../core.js", import.meta.url), "utf8");
const g = {}; new Function("globalThis", src)(g);
const C = g.CalcCore;
test("display max 3 decimals, rounded, trimmed", () => {
  assert.equal(C.formatNumber(45.1463414634146), "45.146");
  assert.equal(C.formatNumber(156.20000000000002), "156.2");
  assert.equal(C.formatNumber(0.1 + 0.2), "0.3");
  assert.equal(C.formatNumber(1 / 3), "0.333");
  assert.equal(C.formatNumber(2 / 3), "0.667");
  assert.equal(C.formatNumber(4686), "4,686");
  assert.equal(C.formatNumber(-1234.5678), "-1,235".replace("1,235","1,234.568"));
  assert.equal(C.formatNumber(0.0004), "4e-4");
  assert.equal(C.formatNumber(0), "0");
});
test("internal precision kept for chaining", () => {
  assert.equal(C.evaluate(C.plainNumber(C.evaluate("1/3")) + "*3"), 1);
  assert.equal(C.plainNumber(156.20000000000002), "156.20000000000002");
});
test("expression display trims chained literals only", () => {
  assert.equal(C.formatExpression("156.20000000000002*30"), "156.2*30");
  assert.equal(C.formatExpression("45.1463414634146*4"), "45.146*4");
  assert.equal(C.formatExpression("1.5+2.25"), "1.5+2.25");
});
