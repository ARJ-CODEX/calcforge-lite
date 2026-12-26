/* A.R.J links (GitHub / apps home / donate) by A.R.J: menu-only
   (user law), synced CalcForge Lite <-> Pro identically. No footer
   bar under the keypad in any state; keys regain the strip height. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import crypto from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const read = f => fs.readFileSync(path.join(root, f), "utf8");
const URLS = ["https://github.com/ARJ-CODEX", "https://arj-apps.pages.dev",
              "https://arj-donate.pages.dev"];
/* Exact prototype artwork hashes (copied byte-for-byte, never re-encoded). */
const HASHES = {
  "arj-home.webp": "10d523a66e8e9558cf70f1ea553c059e2a650bf9abd35ed82a201962d16a8f2e",
  "arj-donate.webp": "7a25875b615a317eb238c1649c48c572576c3bb11cdd8d6909522272afc68367"
};

test("one menu link row, exact URLs/order, copy under it, no footer bar", () => {
  const html = read("index.html");
  const navs = [...html.matchAll(/<nav class="arj-links"[^>]*>(.*?)<\/nav>/g)];
  assert.equal(navs.length, 1, "exactly one A.R.J icon set (menu-only)");
  const inner = navs[0][1];
  assert.deepEqual([...inner.matchAll(/href="([^"]+)"/g)].map(m => m[1]), URLS);
  assert.equal((inner.match(/target="_blank" rel="noopener noreferrer"/g) || []).length, 3);
  assert.match(inner, /<img src="arj-home\.webp" alt="">/);
  assert.match(inner, /<img src="arj-donate\.webp" alt="">/);
  assert.match(inner, /aria-label="A\.R\.J on GitHub"/);
  assert.match(inner, /aria-label="Support A\.R\.J"/);
  assert.match(html, /<div class="drawer-foot">\s*<nav class="arj-links"[\s\S]*?<\/nav>\s*<p class="arj-copy">© A\.R\.J<\/p>/);
  assert.doesNotMatch(html, /arj-footer/, "no footer bar under the keypad");
  assert.doesNotMatch(html, /© A\.R\.J \d/, "no year after the copyright line");
  /* CSP unchanged: local images only, no network from the page itself. */
  assert.match(html, /img-src 'self' data:;/);
  assert.match(html, /connect-src 'none'/);
});

test("46px circular icons, keypad reclaims strip, no blur/infinite anim", () => {
  const css = read("style.css");
  const html = read("index.html");
  assert.match(css, /\.arj-links a\{width:46px;height:46px;[^}]*border-radius:50%/);
  /* Shell is exactly 100dvh and overflow hidden; .app-scroll
     (header/display/modes/keypad) is the only scroller,
     flex:1/min-height:0, taking the full height so the pad
     (flex:1) regains the old footer-strip height. Identical in
     the sibling CalcForge. */
  assert.match(css, /\.app\{[^}]*height:100dvh;[^}]*overflow:hidden\}/);
  assert.match(css, /\.app-scroll\{flex:1 1 auto;min-height:0;overflow-y:auto;[^}]*padding:10px 14px calc\(10px \+ env\(safe-area-inset-bottom\)\)\}/);
  assert.doesNotMatch(css, /arj-footer/, "footer bar removed in all states");
  assert.match(html, /<div class="app-scroll">[\s\S]*id="pad"[\s\S]*<\/div>\s*<\/main>/,
    "keypad inside scroller, nothing stacked below it");
  /* Drawer: nav items scroll in .drawer-scroll, footer pinned below. */
  assert.match(css, /\.drawer\{[^}]*overflow:hidden;/);
  assert.match(css, /\.drawer-scroll\{flex:1 1 auto;min-height:0;overflow-y:auto;/);
  assert.match(css, /\.drawer-foot\{flex:0 0 auto;/);
  assert.match(html, /<div class="drawer-scroll">[\s\S]*class="navitem"[\s\S]*<\/div>\s*<div class="drawer-foot">/);
  assert.match(css, /\.arj-copy\{[^}]*text-align:center/);
  assert.match(css, /\.drawer-foot \.arj-links\{margin:14px 0 2px\}/);
  assert.match(css, /\.pad\{flex:1 0 auto;/, "keypad grows into reclaimed strip");
  assert.match(css, /\.toast\{[^}]*bottom:calc\(16px \+ max\(14px,env\(safe-area-inset-bottom\)\)\)/);
  assert.match(css, /\[role="alertdialog"\]\{padding-bottom:calc\(20px \+ max\(14px,env\(safe-area-inset-bottom\)\)\)!important\}/);
  assert.match(css, /@media\(prefers-reduced-motion:reduce\)\{\.arj-links a\{transition:none\}\}/);
  const block = css.slice(css.indexOf("/* A.R.J links: GitHub"));
  assert.doesNotMatch(block, /backdrop-filter|filter:\s*blur|animation:[^}]*infinite/);
});

test("artwork byte-exact and shipped by every packaging list", () => {
  for (const [name, hash] of Object.entries(HASHES)) {
    const data = fs.readFileSync(path.join(root, name));
    assert.equal(crypto.createHash("sha256").update(data).digest("hex"), hash, name);
    assert.equal(data.subarray(0, 4).toString(), "RIFF");
    assert.equal(data.subarray(8, 12).toString(), "WEBP");
  }
  const eb = JSON.parse(read("electron-builder.json"));
  const pkg = JSON.parse(read("package.json"));
  const buildPy = read("android/build.py");
  for (const name of Object.keys(HASHES)) {
    assert.ok(eb.files.includes(name), `electron-builder.json missing ${name}`);
    if (pkg.build && pkg.build.files)
      assert.ok(pkg.build.files.includes(name), `package.json build.files missing ${name}`);
    assert.ok(buildPy.includes(`"${name}"`), `android ASSETS missing ${name}`);
  }
});

test("only the approved links open externally (Electron + Android)", () => {
  const main = read("main.js");
  assert.match(main, /arj-apps\\\.pages\\\.dev/);
  assert.match(main, /arj-donate\\\.pages\\\.dev/);
  assert.match(main, /github\\\.com\\\/ARJ-CODEX/);
  assert.match(main, /if\(url!==indexUrl\) e\.preventDefault\(\)/,
    "in-app navigation stays locked to the bundled page");
  const javaDir = path.join(root, "android/src");
  const java = fs.readdirSync(javaDir, { recursive: true })
    .filter(f => String(f).endsWith("MainActivity.java"))
    .map(f => fs.readFileSync(path.join(javaDir, f), "utf8")).join("\n");
  for (const url of URLS) assert.ok(java.includes(`"${url}"`), `Android allowlist ${url}`);
  assert.match(java, /Intent\.ACTION_VIEW/);
  assert.doesNotMatch(java, /startsWith\("https:\/\/"\)/,
    "no blanket https external open on Android");
});
