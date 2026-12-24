/* CalcForge Lite pre-dump hardening (next5d, 2026-12-23) by A.R.J.
   Regression tests for bugs verified against real source/Chromium:
   input hygiene, multi-tab clobber, silent storage-full, landscape
   preview hidden, stale release-notes version, missing .gitignore,
   Electron package missing referenced assets, guide platform claims. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const read = f => fs.readFileSync(path.join(root, f), "utf8");

test("input hygiene guards present (%, !, ), second dot, operator after paren)", () => {
  const app = read("app.js");
  assert.match(app, /token === "%" \|\| token === "!"/);
  assert.match(app, /token === "\)"/);
  assert.match(app, /num\[0\]\.includes\("\."\)/);
  assert.match(app, /expr\.endsWith\("\("\) && token !== "-"/);
  assert.match(app, /\/\[\)!\]\$\/\.test\(expr\)\) expr \+= "\*"/);
});

test("multi-tab storage event merges instead of clobbering", () => {
  const app = read("app.js");
  assert.match(app, /addEventListener\("storage"/);
  assert.match(app, /function parseStored\(raw\)/);
  assert.match(app, /const ext = parseStored\(e\.newValue\)/);
  assert.match(app, /historyClearedAt/, "clear in either tab wins");
});

test("storage-full is never silent", () => {
  const app = read("app.js");
  assert.match(app, /Storage is full: oldest history was trimmed/);
  assert.match(app, /Storage is full: changes could not be saved/);
});

test("landscape/short-height preview stays visible (display law)", () => {
  const css = read("style.css");
  assert.doesNotMatch(css, /\.preview\{display:none\}/);
  assert.match(css, /@media \(max-height:500px\)[\s\S]*\.preview\{min-height:20px;max-height:40px;font-size:15px\}/);
});

test("android build notes use VERSION, sums keep Linux assets", () => {
  const build = read("android/build.py");
  assert.match(build, /f"# CalcForge Lite \{VERSION\} for Android and Linux/);
  assert.doesNotMatch(build, /Android only/);
  assert.doesNotMatch(build, /CalcForge Lite 1\.0\.13 for Android/);
  assert.match(build, /CalcForge-Lite-\{VERSION\}-linux/);
});

test(".gitignore covers build outputs and secrets", () => {
  const gi = read(".gitignore");
  for (const line of ["node_modules/", "dist/", "android/build/", "*.keystore", ".env"])
    assert.ok(gi.split("\n").includes(line), line);
});

test("electron package ships every asset index.html references", () => {
  const html = read("index.html");
  const refs = [...html.matchAll(/(?:src|href)="([^"]+)"/g)]
    .map(m => m[1]).filter(r => !r.startsWith("http"));
  for (const cfgName of ["package.json", "electron-builder.json"]) {
    const cfg = JSON.parse(read(cfgName));
    const files = cfgName === "package.json" ? cfg.build.files : cfg.files;
    for (const ref of refs)
      assert.ok(files.includes(ref), `${cfgName} missing ${ref}`);
  }
  const eb = JSON.parse(read("electron-builder.json"));
  assert.ok(Array.isArray(eb.deb.depends) && eb.deb.depends.length > 0,
    "effective builder config carries deb depends");
});

test("guide/README platform claims match Android+Linux, no phantom fields", () => {
  for (const doc of ["GUIDE.md", "README.md"]) {
    const text = read(doc);
    assert.match(text, /Android and Linux/, doc);
    assert.doesNotMatch(text, /Android only/, doc);
  }
  assert.doesNotMatch(read("GUIDE.md"), /converter, programmer or graph field/);
  // guide.js is generated from GUIDE.md and must stay in sync
  globalThis.window = globalThis;
  eval(read("guide.js"));
  assert.equal(globalThis.GUIDE_TEXT, read("GUIDE.md"));
});
