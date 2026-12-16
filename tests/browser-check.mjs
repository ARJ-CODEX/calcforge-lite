/* CalcForge browser smoke by A.R.J: keypad, themes, drawer, modes, overflow. */
import { createRequire } from "node:module";
import fs from "node:fs";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const require = createRequire("/home/hatch/workspace/app-audit/tools/package.json");
const { chromium } = require("playwright-core");
const exeDir = fs.readdirSync(process.env.HOME + "/.cache/ms-playwright")
  .filter(d => d.startsWith("chromium_headless_shell")).sort().pop();
const browser = await chromium.launch({
  executablePath: `${process.env.HOME}/.cache/ms-playwright/${exeDir}/chrome-headless-shell-linux64/chrome-headless-shell`,
  args: ["--no-sandbox"]
});
const errors = [];
try {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage();
  page.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
  page.on("pageerror", e => errors.push("PAGEERROR " + String(e)));
  await page.goto("file://" + path.join(root, "index.html"));
  await page.waitForSelector(".key");
  const pro = await page.evaluate(() => window.APP_CONFIG.pro);
  const tap = async label => {
    await page.evaluate(l => {
      const b = [...document.querySelectorAll(".key")].find(x => x.textContent === l);
      if (!b) throw new Error("key not found " + l);
      b.click();
    }, label);
  };
  for (const k of ["7", "×", "8", "+", "6", "="]) await tap(k);
  assert.equal(await page.textContent("#result"), "62");
  // drawer + themes
  await page.click("#btn-menu");
  await page.waitForTimeout(420);
  assert.ok(await page.evaluate(() => document.querySelector("#drawer").classList.contains("on")));
  await page.click('[data-open="sheet-themes"]');
  await page.waitForTimeout(420);
  assert.equal(await page.evaluate(() => document.querySelectorAll(".themecard").length), 10);
  await page.evaluate(() => document.querySelector('[data-theme="neon"]').click());
  assert.equal(await page.evaluate(() =>
    getComputedStyle(document.documentElement).getPropertyValue("--accent").trim()), "#00f0ff");
  await page.keyboard.press("Escape");
  await page.waitForTimeout(420);
  // history persisted
  await page.reload();
  await page.waitForSelector(".key");
  await page.click("#btn-menu"); await page.waitForTimeout(420);
  await page.click('[data-open="sheet-history"]'); await page.waitForTimeout(420);
  assert.ok((await page.textContent("#histlist")).includes("62"));
  await page.keyboard.press("Escape"); await page.waitForTimeout(420);
  if (pro) {
    await page.click('[data-mode="sci"]');
    for (const k of ["C", "sin", "9", "0", ")", "="]) await tap(k);
    assert.equal(await page.textContent("#result"), "1");
    await page.click('[data-mode="convert"]');
    await page.fill("#conv-value", "1");
    await page.selectOption("#conv-cat", "length");
    await page.selectOption("#conv-from", "in");
    await page.selectOption("#conv-to", "mm");
    assert.ok((await page.textContent("#conv-out")).includes("25.4"));
    await page.click('[data-mode="programmer"]');
    await page.fill("#prog-value", "255");
    assert.ok((await page.textContent("#prog-out")).includes("FF"));
    await page.click('[data-mode="graph"]');
    await page.waitForTimeout(300);
    assert.ok((await page.textContent("#graph-note")).includes("sin(x)"));
    await page.click('[data-mode="sci"]');
  }

  // Heavy-test regressions.
  const histCount = () => page.evaluate(() =>
    JSON.parse(localStorage.getItem("calcforge-lite.v1")).history.length);
  const beforeRepeat = await histCount();
  await tap("="); await tap("=");
  assert.equal(await histCount(), beforeRepeat, "repeat equals duplicates history");
  await page.click("#btn-menu"); await page.waitForTimeout(420);
  await page.keyboard.press("9");
  assert.ok(!(await page.textContent("#result")).includes("9") ||
    (await page.textContent("#expr")).length < 3, "keys must not type behind drawer");
  const offscreen = await page.evaluate(() =>
    [...document.querySelectorAll(".sheet button, .sheet input")]
      .filter(e => !e.closest(".sheet").classList.contains("on") && !e.closest(".sheet").inert).length);
  assert.equal(offscreen, 0, "closed sheets must be inert");
  await page.keyboard.press("Escape"); await page.waitForTimeout(420);
  // Hostile stored history: numeric/huge reusable values are dropped, no crash.
  await page.evaluate(() => localStorage.setItem("calcforge-lite.v1", JSON.stringify({
    theme: "forge", glass: 55, anim: true, history: [
      { e: "1+1", r: "2", v: 123 }, { e: "1+1", r: "9".repeat(5000), v: "2" },
      { e: "<img src=x onerror=window.__xss=1>", r: "2", v: "2" }], memory: 0 })));
  await page.reload(); await page.waitForSelector(".key");
  assert.equal(await page.evaluate(() =>
    getComputedStyle(document.querySelector(".display")).opacity), "1",
    "glass must scale panel alpha, not fade display text");
  await page.click("#btn-menu"); await page.waitForTimeout(420);
  await page.click('[data-open="sheet-history"]'); await page.waitForTimeout(420);
  assert.equal(await page.evaluate(() => document.querySelectorAll(".histitem").length), 1);
  assert.equal(await page.evaluate(() => window.__xss || 0), 0);
  await page.evaluate(() => document.querySelector(".histitem").click());
  assert.equal(await page.textContent("#result"), "2");
  // Long expression and landscape keep every key reachable.
  await page.evaluate(() => { for (let i = 0; i < 512; i++)
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "9", bubbles: true })); });
  let box = await page.evaluate(() => ({ bottom: Math.max(
    ...[...document.querySelectorAll(".key")].map(k => k.getBoundingClientRect().bottom)),
    h: innerHeight }));
  assert.ok(box.bottom <= box.h + 1, "long expression pushes keys off screen " + JSON.stringify(box));
  await page.setViewportSize({ width: 844, height: 390 });
  await page.waitForTimeout(200);
  box = await page.evaluate(() => ({ bottom: Math.max(
    ...[...document.querySelectorAll(".key")].map(k => k.getBoundingClientRect().bottom)),
    h: innerHeight }));
  assert.ok(box.bottom <= box.h + 1, "landscape keys off screen " + JSON.stringify(box));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  const motion = await page.evaluate(() =>
    getComputedStyle(document.querySelector(".aurora")).animationName);
  assert.equal(motion, "none", "reduced motion must stop aurora");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.evaluate(() => localStorage.clear());
  await page.reload(); await page.waitForSelector(".key");
  for (const k of ["7", "×", "8", "+", "6", "="]) await tap(k);
  const overflow = await page.evaluate(() =>
    document.documentElement.scrollWidth - document.documentElement.clientWidth);
  assert.ok(overflow <= 0, "horizontal overflow " + overflow);
  await page.screenshot({ path: path.join(root, "docs/screenshot-mobile.png") });
  assert.deepEqual(errors, []);
  console.log("browser smoke OK pro=" + pro);
} finally {
  await browser.close();
}
