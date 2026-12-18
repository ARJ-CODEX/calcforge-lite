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
  assert.equal(await page.textContent("#result"), "62", "result BIG after =");
  assert.equal(await page.textContent("#preview"), "7×8+6", "expression small below after =");
  // 1.0.11: expression BIG first line; realtime result SMALL below, same after =
  for (const k of ["C", "5", "×", "5"]) await tap(k);
  assert.equal(await page.textContent("#preview"), "25", "realtime result small below before =");
  assert.equal(await page.textContent("#result"), "5×5", "expression BIG in main before =");
  await tap("=");
  assert.equal((await page.textContent("#expr")).trim(), "", "expression must NOT jump to top line");
  assert.equal(await page.textContent("#result"), "25", "result BIG after =");
  assert.equal(await page.textContent("#preview"), "5×5", "expression small below after =");
  // Annotated screenshot case
  for (const k of ["C","6","×","6","×","5","2","6","2","2","5","5","×","6","6"]) await tap(k);
  assert.equal(await page.textContent("#preview"), "12,503,117,880", "realtime result SMALL below before =");
  assert.equal(await page.textContent("#result"), "6×6×5262255×66", "expression BIG main before =");
  await tap("=");
  assert.equal(await page.textContent("#result"), "12,503,117,880", "result BIG after =");
  assert.equal(await page.textContent("#preview"), "6×6×5262255×66", "expression small below after =");
  // Screenshot case: double x tap must not break the live result
  for (const k of ["C","5","×","5","×","5","×","5","×","×","6","4","3","6","4","2","+","2","3"]) await tap(k);
  assert.equal(await page.textContent("#preview"), "402,276,273", "screenshot realtime result small below before =");
  assert.equal(await page.textContent("#result"), "5×5×5×5×643642+23", "screenshot expression BIG main before =");
  await tap("=");
  assert.equal(await page.textContent("#result"), "402,276,273"); assert.equal(await page.textContent("#preview"), "5×5×5×5×643642+23");
  // Trailing operator: expression BIG main, realtime result small below
  for (const k of ["C","9","×","9","5","×","9","6","5","×","6","×","6","×"]) await tap(k);
  assert.equal(await page.textContent("#preview"), "29,702,700");
  assert.equal(await page.textContent("#result"), "9×95×965×6×6×");
  await tap("⌫");
  assert.equal(await page.textContent("#preview"), "29,702,700");
  assert.equal(await page.textContent("#result"), "9×95×965×6×6");
  await tap("="); assert.equal(await page.textContent("#result"), "29,702,700"); assert.equal(await page.textContent("#preview"), "9×95×965×6×6");
  for (const k of ["×","2","="]) await tap(k);
  assert.equal(await page.textContent("#result"), "59,405,400", "chaining after =");
  await tap("C"); assert.equal(await page.textContent("#result"), "0");
  // Qwen 1.0.7 regressions (behavioral, real Chromium).
  for (const k of ["C", "5", "×", "−", "×"]) await tap(k);
  assert.equal(await page.textContent("#preview"), "5", "realtime result small below");
  assert.equal(await page.textContent("#result"), "5×", "5x-x must be 5x, never 5xx");
  for (const k of ["3", "="]) await tap(k);
  assert.equal(await page.textContent("#result"), "15"); assert.equal(await page.textContent("#preview"), "5×3");
  // Pointer tap blurs the key: Enter is equals, not a re-press (Lite bug).
  await tap("C");
  await page.evaluate(() => {
    const b = [...document.querySelectorAll(".key")].find(x => x.textContent === "7");
    b.focus();
    b.dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 1 }));
    window.__keyBlurred = document.activeElement !== b;
  });
  assert.equal(await page.evaluate(() => window.__keyBlurred), true, "pointer tap blurs key");
  await page.keyboard.press("Enter");
  assert.equal(await page.textContent("#result"), "7", "Enter after tap is equals, not 77");
  // Back dialog blocks keyboard behind it; Tab trapped; Escape closes.
  for (const k of ["C", "5", "+", "5"]) await tap(k);
  await page.evaluate(() => window.__arjBack());
  await page.waitForSelector(".arj-back-dialog");
  await page.keyboard.press("9");
  await page.keyboard.press("Backspace");
  assert.equal(await page.textContent("#preview"), "10", "typing must not reach keypad behind dialog");
  assert.equal(await page.textContent("#result"), "5+5");
  await page.keyboard.press("Tab");
  assert.ok(await page.evaluate(() =>
    document.querySelector(".arj-back-dialog").contains(document.activeElement)),
    "Tab trapped in dialog");
  await page.keyboard.press("Escape");
  assert.equal(await page.evaluate(() => !!document.querySelector(".arj-back-dialog")), false);
  assert.equal(await page.textContent("#preview"), "10");
  assert.equal(await page.textContent("#result"), "5+5");
  if (pro) {
    await page.click('[data-mode="sci"]');
    // MR: no concatenation; operand after operator; fresh after =.
    for (const k of ["MC", "C", "3", "M+", "C", "5", "MR"]) await tap(k);
    assert.equal(await page.textContent("#preview"), "15", "MR after value multiplies");
    assert.equal(await page.textContent("#result"), "5×(3)");
    for (const k of ["C", "5", "+", "MR"]) await tap(k);
    assert.equal(await page.textContent("#preview"), "8");
    assert.equal(await page.textContent("#result"), "5+3");
    await tap("="); await tap("MR");
    assert.equal(await page.textContent("#result"), "3", "MR after = starts fresh");
    // M+ with trailing operator adds the completed part.
    for (const k of ["MC", "C", "5", "+", "M+"]) await tap(k);
    assert.ok((await page.textContent("#toast")).includes("Memory: 5"), "M+ trailing operator");
    // Angle toggle after = drops stale expression/result state.
    for (const k of ["C", "sin", "9", "0", ")", "="]) await tap(k);
    assert.equal(await page.textContent("#result"), "1", "result BIG after =");
    assert.equal(await page.textContent("#preview"), "sin(90)", "expression small below after =");
    await tap("DEG");
    assert.equal((await page.textContent("#expr")).trim(), "", "angle toggle clears stale top line");
    assert.equal(await page.textContent("#result"), "1");
    await tap("RAD");
    // Converter empty is not zero; graph invalid/long notes honest.
    await page.click('[data-mode="convert"]');
    await page.fill("#conv-value", "");
    assert.equal(await page.textContent("#conv-out"), "—", "empty converter is not 0");
    await page.click('[data-mode="graph"]');
    await page.fill("#graph-expr", "(((");
    await page.click("#graph-draw");
    assert.ok((await page.textContent("#graph-note")).includes("Could not plot"));
    assert.ok((await page.evaluate(() =>
      document.querySelector("#graph").getAttribute("aria-label"))).includes("could not"));
    await page.evaluate(() => { document.querySelector("#graph-expr").value = "x".repeat(600); });
    await page.click("#graph-draw");
    assert.ok((await page.textContent("#graph-note")).includes("too long"), "graph length guard");
    await page.click('[data-mode="sci"]');
  }
  // Copy fallback when clipboard API is unavailable.
  await page.evaluate(() => {
    Object.defineProperty(navigator, "clipboard", { value: undefined, configurable: true });
    document.execCommand = cmd => { window.__copyCmd = cmd; return true; };
  });
  await page.click("#btn-copy");
  assert.equal(await page.evaluate(() => window.__copyCmd), "copy", "copy fallback used");
  assert.ok((await page.textContent("#toast")).includes("Result copied"));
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
    assert.equal(await page.textContent("#result"), "1"); assert.equal(await page.textContent("#preview"), "sin(90)");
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


  // Heavy-test regressions (MiniMax 1.0.5, synced Pro<->Lite).
  const storageKey = await page.evaluate(() => window.APP_CONFIG.storage);
  const histCount = () => page.evaluate(k =>
    JSON.parse(localStorage.getItem(k)).history.length, storageKey);
  for (const k of ["C", "5", "+", "5", "="]) await tap(k);
  assert.equal(await page.textContent("#result"), "10"); assert.equal(await page.textContent("#preview"), "5+5");
  for (const k of ["−", "3", "="]) await tap(k);
  assert.equal(await page.textContent("#result"), "7", "minus after = chains");
  const beforeRepeat = await histCount();
  await tap("="); await tap("=");
  assert.equal(await histCount(), beforeRepeat, "repeat equals duplicates history");
  for (const k of ["C", "1", "÷", "3", "=", "×", "3", "="]) await tap(k);
  assert.equal(await page.textContent("#result"), "1", "1/3 chain precision");
  // Closed overlays inert: no Tab stops off-screen.
  const offscreen = await page.evaluate(() =>
    [...document.querySelectorAll(".drawer, .sheet")]
      .filter(e => !e.classList.contains("on") && !e.inert).length);
  assert.equal(offscreen, 0, "closed drawer/sheets must be inert");
  assert.equal(await page.evaluate(() =>
    document.querySelector(".display").hasAttribute("aria-live")), false,
    "aria-live must not wrap whole display");
  // Glass at minimum must not fade digits.
  await page.evaluate(k => { const s = JSON.parse(localStorage.getItem(k));
    s.glass = 55; localStorage.setItem(k, JSON.stringify(s)); }, storageKey);
  await page.reload(); await page.waitForSelector(".key");
  assert.equal(await page.evaluate(() =>
    getComputedStyle(document.querySelector(".display")).opacity), "1",
    "glass must scale panel alpha, not fade display text");
  // Long expression: display capped, keys reachable, overflow zero.
  await page.evaluate(() => { for (let i = 0; i < 400; i++)
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "9", bubbles: true })); });
  for (const vp of [{ width: 390, height: 844 }, { width: 844, height: 390 },
                    { width: 280, height: 653 }]) {
    await page.setViewportSize(vp); await page.waitForTimeout(150);
    const m = await page.evaluate(() => ({
      xOver: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      dispH: document.querySelector(".display").getBoundingClientRect().height,
      padH: document.querySelector("#pad").getBoundingClientRect().height,
      keyMin: Math.min(...[...document.querySelectorAll(".key")]
        .map(k => k.getBoundingClientRect().height)) }));
    assert.ok(m.xOver <= 0, "x overflow " + JSON.stringify({ vp, m }));
    assert.ok(m.dispH < vp.height * 0.55, "display capped " + JSON.stringify({ vp, m }));
    assert.ok(m.padH > 0 && m.keyMin >= 30, "keys usable " + JSON.stringify({ vp, m }));
  }
  await page.setViewportSize({ width: 390, height: 844 });
  // Back dirty guard reachable: dirty panel/sheet input asks Discard.
  if (pro) {
    await page.click('[data-mode="graph"]');
    await page.fill("#graph-expr", "2x+1");
    await page.evaluate(() => window.__arjBack());
    await page.waitForTimeout(100);
    assert.ok((await page.textContent("body")).includes("Discard"),
      "dirty graph input must ask Discard/Keep editing");
    await page.evaluate(() => [...document.querySelectorAll("button")]
      .find(b => b.textContent === "Keep editing").click());
    await page.click('[data-mode="sci"]');
  }
  await page.evaluate(() => localStorage.clear());
  await page.reload(); await page.waitForSelector(".key");
  const overflow = await page.evaluate(() =>
    document.documentElement.scrollWidth - document.documentElement.clientWidth);
  assert.ok(overflow <= 0, "horizontal overflow " + overflow);
  await page.screenshot({ path: path.join(root, "docs/screenshot-mobile.png") });
  assert.deepEqual(errors, []);
  console.log("browser smoke OK pro=" + pro);
} finally {
  await browser.close();
}
