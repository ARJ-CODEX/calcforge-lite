"use strict";
/* CalcForge app shell by A.R.J. */
(function () {
  const CFG = window.APP_CONFIG || { pro: false, name: "CalcForge Lite", storage: "calcforge-lite.v1" };
  const C = window.CalcCore;
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  let state = { theme: "forge", glass: 100, anim: true, sound: true, vibrate: true, angle: "deg", history: [], memory: 0 };
  try {
    const raw = localStorage.getItem(CFG.storage);
    if (raw) {
      const p = JSON.parse(raw);
      if (p && typeof p === "object") {
        if (C.THEMES.some(t => t.id === p.theme)) state.theme = p.theme;
        if (Number.isFinite(p.glass)) state.glass = Math.min(100, Math.max(55, p.glass));
        if (typeof p.anim === "boolean") state.anim = p.anim;
        if (typeof p.sound === "boolean") state.sound = p.sound;
        if (typeof p.vibrate === "boolean") state.vibrate = p.vibrate;
        if (p.angle === "rad" || p.angle === "deg") state.angle = p.angle;
        if (Number.isFinite(p.memory)) state.memory = p.memory;
        if (Array.isArray(p.history)) state.history = p.history
          .filter(h => h && typeof h.e === "string" && h.e.length >= 1 && h.e.length <= C.MAX_EXPR &&
            typeof h.r === "string" && h.r.length >= 1 && h.r.length <= 64 &&
            typeof h.v === "string" && /^-?\d+(\.\d+)?([eE][+-]?\d+)?$/.test(h.v))
          .map(h => ({ e: h.e, r: h.r, v: h.v, t: Number.isFinite(h.t) ? h.t : 0 }))
          .slice(0, 200);
      }
    }
  } catch (e) { /* corrupted storage: start clean */ }
  let saveTimer = null;
  function saveSoon() { // keep = off the storage path; flush on hide
    clearTimeout(saveTimer); saveTimer = setTimeout(save, 250);
  }
  function save() {
    clearTimeout(saveTimer); saveTimer = null;
    try { localStorage.setItem(CFG.storage, JSON.stringify(state)); }
    catch (e) {
      state.history = state.history.slice(0, 40);
      try { localStorage.setItem(CFG.storage, JSON.stringify(state)); } catch (e2) {}
    }
  }

  let expr = "", justEval = false, mode = CFG.pro ? "sci" : "basic";
  const exprEl = $("#expr"), resultEl = $("#result"), previewEl = $("#preview");

  function applyTheme() {
    const t = C.THEMES.find(x => x.id === state.theme) || C.THEMES[0];
    const r = document.documentElement.style;
    const scaleAlpha = rgba => rgba.replace(/([\d.]+)\)$/,
      m => String(Math.min(1, Math.max(0, parseFloat(m) * state.glass / 100))) + ")");
    r.setProperty("--bg", t.bg); r.setProperty("--panel", scaleAlpha(t.panel));
    r.setProperty("--key", scaleAlpha(t.key)); r.setProperty("--text", t.text);
    r.setProperty("--accent", t.accent); r.setProperty("--accent2", t.accent2);
    r.setProperty("--glow", t.glow);
    r.setProperty("--glass", String(state.glass / 100));
    document.body.classList.toggle("noanim", !state.anim);
    document.querySelectorAll(".themecard").forEach(el => {
      el.classList.toggle("active", el.dataset.theme === state.theme);
      el.setAttribute("aria-pressed", String(el.dataset.theme === state.theme));
    });
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", t.bg);
  }

  const shown = { expr: null, preview: null, result: null };
  function setText(el, key, value) {
    if (shown[key] !== value) { shown[key] = value; el.textContent = value; }
  }
  function render(pop) {
    if (justEval) return; // after =: positions unchanged (set by equals)
    const ds = C.displayState(expr, { angle: state.angle });
    /* Expression BIG on first line; realtime result SMALL below it.
       After = result BIG on first line, expression SMALL below it. */
    setText(exprEl, "expr", " ");
    setText(previewEl, "preview", (ds.top || "").replace(/^= /, ""));
    if (resultEl.classList.contains("error")) resultEl.classList.remove("error");
    setText(resultEl, "result", C.formatExpression(ds.main).replace(/\*/g, "×").replace(/\//g, "÷"));
    if (pop && state.anim && resultEl.animate)
      resultEl.animate([{transform:"scale(.97)"},{transform:"scale(1)"}],{duration:160,easing:"ease-out"});
  }

  /* Key feedback: optional vibration + a short WebAudio click.
     The AudioContext is created lazily on the first tap (never at
     startup, so no extra audio process), reused for every key, and
     suspended when the app is hidden. Both can be turned off in
     Settings and the choice is persisted. */
  let audioCtx = null;
  function clickSound(ms) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === "suspended") audioCtx.resume();
      const t = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(ms >= 40 ? 240 : ms >= 14 ? 1180 : 880, t);
      /* Audible click (1.0.11, louder per user): peak 0.38 with a
         fast decay stays clean for a single triangle tone. */
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.38, t + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
      osc.connect(gain); gain.connect(audioCtx.destination);
      osc.start(t); osc.stop(t + 0.095);
    } catch (e) {}
  }
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) { if (saveTimer) save(); if (audioCtx && audioCtx.state === "running") audioCtx.suspend(); }
  });
  window.addEventListener("pagehide", () => { if (saveTimer) save(); });
  function buzz(ms) {
    // 8ms was imperceptible on many phones: key 18ms, = 28ms, error 55ms.
    const vib = !ms || ms <= 8 ? 18 : ms >= 40 ? 55 : 28;
    if (state.vibrate) { try { if (navigator.vibrate) navigator.vibrate(vib); } catch (e) {} }
    if (state.sound) clickSound(ms || 8);
  }
  let toastTimer = null;
  function toast(msg) {
    const el = $("#toast"); el.textContent = msg; el.classList.add("on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("on"), 1900);
  }

  function input(token) {
    buzz();
    if (justEval && /^[0-9.(]$/.test(token)) expr = "";
    if (justEval && /^(sin|cos|tan|asin|acos|atan|sinh|cosh|tanh|log|ln|sqrt|abs|exp|floor|ceil|round|pi|tau|e)\(?$/.test(token)) expr = "";
    // Operators (+ - * / ^ % !) after = chain from the result: 5+5= -3= is 7.
    justEval = false;
    // Operator hygiene: a second operator replaces the first instead of
    // building an invalid "5**3" (screenshot case); "-" after * / ^ is a
    // negative operand and stays. Leading operators (except -) are ignored.
    if (/^[+\-*/^]$/.test(token)) {
      if (!expr && token !== "-") { render(false); return; }
      if (token === "-" && /[*\/^]-$/.test(expr)) { render(false); return; }
      if (!(token === "-" && /[*\/^]$/.test(expr))) {
        /* Strip ALL trailing operators: "5*-" then "x" must become "5*",
           never "5**" (Qwen review). A lone leading "-" is kept only
           when the new token is itself "-". */
        expr = expr.replace(/[+\-*/^]+$/, "");
        if (!expr && token !== "-") { render(false); return; }
      }
    }
    if (expr.length + token.length > C.MAX_EXPR) { toast("Expression is too long"); return; }
    expr += token;
    render(false);
  }
  function clearAll() { buzz(); expr = ""; justEval = false; render(false); }
  function backspace() {
    buzz();
    justEval = false;
    const m = expr.match(/(sin|cos|tan|asin|acos|atan|sinh|cosh|tanh|log|ln|sqrt|abs|exp|floor|ceil|round|pi|tau)\(?$/);
    expr = m ? expr.slice(0, -m[0].length) : expr.slice(0, -1);
    render(false);
  }
  function equals() {
    if (!expr || justEval) return;
    buzz(14);
    try {
      const ds = C.displayState(expr, { angle: state.angle });
      const value = Number.isFinite(ds.value) ? ds.value
        : C.evaluate(ds.validExpr || expr, { angle: state.angle });
      const formatted = C.formatNumber(value);
      state.history.unshift({ e: expr, r: formatted, v: C.plainNumber(value), t: Date.now() });
      state.history = state.history.slice(0, 200);
      saveSoon();
      const doneExpr = C.formatExpression(expr).replace(/\*/g, "×").replace(/\//g, "÷");
      expr = C.plainNumber(value);
      justEval = true;
      resultEl.classList.remove("error");
      /* After = result BIG on the first line, expression SMALL
         below it (user screenshot model, 2026-12-18). */
      setText(resultEl, "result", formatted);
      setText(exprEl, "expr", " ");
      setText(previewEl, "preview", doneExpr);
      if (state.anim && previewEl.animate)
        previewEl.animate([{transform:"scale(.96)",opacity:.6},{transform:"scale(1)",opacity:1}],{duration:180,easing:"ease-out"});
    } catch (e) {
      resultEl.classList.add("error");
      setText(resultEl, "result", e.message || "Error");
      setText(previewEl, "preview", "");
      buzz(40);
    }
  }
  function copyResult() {
    if (resultEl.classList.contains("error")) { toast("Nothing to copy yet"); return; }
    const ds = C.displayState(expr, { angle: state.angle });
    const text = (justEval ? resultEl.textContent
      : ds.preview ? ds.preview.slice(2) : expr || "0").replace(/,/g, "");
    const fallback = () => {
      try {
        const ta = document.createElement("textarea");
        ta.value = text; ta.setAttribute("readonly", "");
        ta.style.position = "fixed"; ta.style.opacity = "0";
        document.body.appendChild(ta); ta.select();
        const ok = document.execCommand && document.execCommand("copy");
        ta.remove();
        toast(ok ? "Result copied" : "Copy failed");
      } catch (e) { toast("Copy failed"); }
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => toast("Result copied"), fallback);
    } else fallback();
  }

  const BASIC = [
    ["C", "fn", clearAll], ["⌫", "fn", backspace], ["%", "fn", () => input("%")], ["÷", "op", () => input("/")],
    ["7", "", () => input("7")], ["8", "", () => input("8")], ["9", "", () => input("9")], ["×", "op", () => input("*")],
    ["4", "", () => input("4")], ["5", "", () => input("5")], ["6", "", () => input("6")], ["−", "op", () => input("-")],
    ["1", "", () => input("1")], ["2", "", () => input("2")], ["3", "", () => input("3")], ["+", "op", () => input("+")],
    ["±", "fn", toggleSign], ["0", "", () => input("0")], [".", "", () => input(".")], ["=", "eq", equals]
  ];
  function toggleSign() {
    buzz();
    const next = expr === "-" ? ""
      : expr.startsWith("-(") && expr.endsWith(")") ? expr.slice(2, -1)
      : expr ? "-(" + expr + ")" : "-";
    if (next.length > C.MAX_EXPR) { toast("Expression is too long"); return; }
    justEval = false; expr = next;
    render(false);
  }
  const SCI = [
    ["DEG", "fn", toggleAngle], ["sin", "fn", () => input("sin(")], ["cos", "fn", () => input("cos(")], ["tan", "fn", () => input("tan(")], ["π", "fn", () => input("pi")],
    ["ln", "fn", () => input("ln(")], ["log", "fn", () => input("log(")], ["√", "fn", () => input("sqrt(")], ["x²", "fn", () => input("^2")], ["e", "fn", () => input("e")],
    ["xʸ", "fn", () => input("^")], ["(", "fn", () => input("(")], [")", "fn", () => input(")")], ["n!", "fn", () => input("!")], ["1/x", "fn", () => { const n = expr ? "1/(" + expr + ")" : "1/";
      if (n.length > C.MAX_EXPR) { toast("Expression is too long"); return; }
      expr = n; justEval = false; render(false); }],
    ["MC", "fn", () => { state.memory = 0; save(); toast("Memory cleared"); }],
    ["MR", "fn", () => { if (!Number.isFinite(state.memory)) { toast("Memory is empty"); return; }
      const v = C.plainNumber(state.memory);
      /* Never concatenate onto a number ("5" MR 3 is not 53): after a
         value, recall multiplies; after an operator it is the operand;
         after = it starts fresh. */
      if (justEval || !expr || /[+\-*/^(]$/.test(expr)) {
        if (justEval) { expr = ""; justEval = false; }
        input(v.startsWith("-") && expr ? "(" + v + ")" : v);
      } else input("*(" + v + ")");
    }],
    ["M+", "fn", () => memAdd(1)], ["M−", "fn", () => memAdd(-1)],
    ["|x|", "fn", () => input("abs(")]
  ];
  function memAdd(sign) {
    try {
      const validExpr = expr
        ? C.displayState(expr, { angle: state.angle }).validExpr : "";
      if (expr && !validExpr) { toast("Nothing to add yet"); return; }
      const v = validExpr ? C.evaluate(validExpr, { angle: state.angle }) : 0;
      const next = state.memory + sign * v;
      if (!Number.isFinite(next)) { toast("Memory is too large"); return; }
      state.memory = next; save(); toast("Memory: " + C.formatNumber(state.memory));
    } catch (e) { toast(e.message); }
  }
  function toggleAngle() {
    state.angle = state.angle === "deg" ? "rad" : "deg"; save();
    const degBtn = document.querySelector('[data-angle-btn="1"]');
    if (degBtn) {
      degBtn.textContent = state.angle.toUpperCase();
      degBtn.setAttribute("aria-label", "Angle unit, currently " +
        (state.angle === "deg" ? "degrees" : "radians"));
    }
    /* After =, the shown result was computed in the old angle unit:
       drop the stale "expression =" state and re-render honestly. */
    if (justEval) justEval = false;
    render(false); toast(state.angle === "deg" ? "Degrees" : "Radians");
  }

  function buildPad() {
    const pad = $("#pad");
    pad.innerHTML = "";
    pad.className = "pad " + (mode === "sci" ? "sci" : "basic");
    pad.style.display = (mode === "basic" || mode === "sci") ? "grid" : "none";
    const byLabel = {};
    BASIC.forEach(k => { byLabel[k[0]] = k; });
    const sciBasic = ["C","⌫","%","÷","×","7","8","9","−","+","4","5","6","±",".","1","2","3","0","="]
      .map(l => byLabel[l]).filter(Boolean);
    const keys = mode === "sci" ? SCI.concat(sciBasic) : BASIC;
    // In scientific mode the basic grid flows in 5 columns; keep order readable.
    for (const [label, cls, fn] of keys) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "key " + cls;
      b.textContent = label === "DEG" ? state.angle.toUpperCase() : label;
      if (label === "DEG") b.dataset.angleBtn = "1";
      const LABELS = { "C": "Clear", "⌫": "Backspace", "%": "Percent", "÷": "Divide",
        "×": "Multiply", "−": "Subtract", "+": "Add", "±": "Toggle sign",
        ".": "Decimal point", "=": "Equals", "π": "Pi", "√": "Square root",
        "x²": "Square", "xʸ": "Power", "n!": "Factorial", "1/x": "Reciprocal",
        "MC": "Memory clear", "MR": "Memory recall", "M+": "Memory add",
        "M−": "Memory subtract", "|x|": "Absolute value",
        "DEG": "Angle mode: " + (state.angle === "deg" ? "degrees" : "radians") };
      b.setAttribute("aria-label", LABELS[label] || label);
      b.addEventListener("click", e => {
        fn();
        // Pointer taps must not leave focus on the key: a later hardware
        // Enter would re-press it instead of acting as equals.
        if (e.detail > 0) b.blur();
      });
      pad.appendChild(b);
    }
    document.querySelectorAll(".modebtn").forEach(el => {
      el.classList.toggle("active", el.dataset.mode === mode);
      el.setAttribute("aria-pressed", String(el.dataset.mode === mode));
    });
    ["convert", "programmer", "graph"].forEach(m => {
      const el = $("#panel-" + m);
      if (el) el.style.display = mode === m ? "block" : "none";
    });
  }

  /* Sheets and drawer: timers own their element (ChatForge lesson). */
  let lastFocus = null;
  function syncOverlays() {
    document.querySelectorAll(".drawer, .sheet").forEach(el => {
      const on = el.classList.contains("on");
      el.inert = !on;
      el.setAttribute("aria-hidden", String(!on));
    });
    $("#scrim").setAttribute("aria-hidden", "true");
  }
  function rememberFocus() {
    if (!document.querySelector(".sheet.on, #drawer.on") &&
        document.activeElement && document.activeElement !== document.body)
      lastFocus = document.activeElement;
  }
  function restoreFocus() {
    if (lastFocus && document.contains(lastFocus)) lastFocus.focus();
    lastFocus = null;
  }
  function openSheet(id) {
    rememberFocus();
    document.querySelectorAll(".sheet").forEach(s => s.classList.toggle("on", s.id === id));
    $("#scrim").classList.add("on");
    $("#drawer").classList.remove("on");
    syncOverlays();
    const sheet = document.querySelector("#" + id);
    if (sheet) sheet.scrollTop = 0;
    const target = document.querySelector("#" + id + " [data-close], #" + id + " button");
    if (target) target.focus({ preventScroll: true });
  }
  function closeSheets() {
    const wasOpen = !!document.querySelector(".sheet.on");
    document.querySelectorAll(".sheet.on").forEach(s => s.classList.remove("on"));
    if (!$("#drawer").classList.contains("on")) $("#scrim").classList.remove("on");
    syncOverlays();
    if (wasOpen && !$("#drawer").classList.contains("on")) restoreFocus();
  }
  function openDrawer() {
    rememberFocus();
    $("#drawer").classList.add("on"); $("#scrim").classList.add("on");
    syncOverlays();
    const target = document.querySelector("#drawer .navitem");
    if (target) target.focus();
  }
  function closeDrawer() {
    const wasOpen = $("#drawer").classList.contains("on");
    $("#drawer").classList.remove("on");
    if (!document.querySelector(".sheet.on")) $("#scrim").classList.remove("on");
    syncOverlays();
    if (wasOpen && !document.querySelector(".sheet.on")) restoreFocus();
  }
  /* Android Back closes an open panel before leaving the app (no JS bridge:
     the shell calls this one-way through evaluateJavascript). */
  window.__arjCloseOverlays = function () {
    const open = !!document.querySelector(".sheet.on, #drawer.on");
    if (open) { closeSheets(); closeDrawer(); }
    return open;
  };

  /* In-app user guide: render GUIDE_TEXT (guide.js) into the guide sheet.
     Text nodes only, so guide text is never parsed as HTML. */
  function buildGuide() {
    const body = $("#guide-body");
    if (!body || body.childElementCount) return;
    const clean = s => s.replace(/\[([^\]]+)\]\(([^)]+)\)/g, "$1 ($2)")
      .replace(/\*\*([^*]+)\*\*/g, "$1").replace(/`([^`]+)`/g, "$1");
    let list = null;
    for (const raw of String(window.GUIDE_TEXT || "").split("\n")) {
      const line = raw.trim();
      if (!line) { list = null; continue; }
      if (line.startsWith("# ")) continue; // sheet already has the title
      let el;
      if (line.startsWith("## ")) {
        list = null; el = document.createElement("h3");
        el.textContent = clean(line.slice(3));
      } else if (line.startsWith("- ")) {
        if (!list) { list = document.createElement("ul"); body.appendChild(list); }
        el = document.createElement("li"); el.textContent = clean(line.slice(2));
        list.appendChild(el); continue;
      } else {
        list = null; el = document.createElement("p");
        el.textContent = clean(line);
      }
      body.appendChild(el);
    }
    if (!body.childElementCount) body.textContent = "Guide is unavailable in this build.";
  }

  function buildThemes() {
    const grid = $("#themegrid");
    grid.innerHTML = "";
    for (const t of C.THEMES) {
      const b = document.createElement("button");
      b.type = "button"; b.className = "themecard"; b.dataset.theme = t.id;
      b.style.background = "linear-gradient(145deg," + t.bg + "," + t.accent2 + ")";
      const dots = document.createElement("span"); dots.className = "dots";
      [t.accent, t.accent2, t.text].forEach(col => {
        const i = document.createElement("i"); i.style.background = col; dots.appendChild(i);
      });
      b.appendChild(dots);
      b.appendChild(document.createTextNode(t.name));
      grid.appendChild(b);
    }
    grid.querySelectorAll(".themecard").forEach(el => el.addEventListener("click", () => {
      state.theme = el.dataset.theme; save(); applyTheme(); buzz(12);
      toast(C.THEMES.find(t => t.id === state.theme).name);
    }));
  }
  function buildHistory() {
    const list = $("#histlist");
    if (!state.history.length) {
      list.innerHTML = '<p class="muted">No calculations yet. Your history stays on this device only.</p>';
      return;
    }
    list.innerHTML = state.history.map((h, i) =>
      `<button type="button" class="histitem" data-i="${i}"><div class="e">${esc(C.formatExpression(h.e).replace(/\*/g, "×").replace(/\//g, "÷"))}</div><div class="r">${esc(h.r)}</div></button>`).join("");
    list.querySelectorAll(".histitem").forEach(el => el.addEventListener("click", () => {
      const h = state.history[Number(el.dataset.i)];
      expr = typeof h.v === "string" ? h.v : "0"; justEval = false;
      closeSheets(); render(false);
    }));
  }

  /* Converter */
  function buildConverter() {
    const cat = $("#conv-cat"); if (!cat) return;
    const cats = Object.keys(C.UNITS).concat(["temperature"]);
    cat.innerHTML = cats.map(c => `<option value="${esc(c)}">${esc(c[0].toUpperCase() + c.slice(1))}</option>`).join("");
    const fillUnits = () => {
      const units = cat.value === "temperature" ? ["C", "F", "K"] : Object.keys(C.UNITS[cat.value].units);
      $("#conv-from").innerHTML = units.map(u => `<option>${esc(u)}</option>`).join("");
      $("#conv-to").innerHTML = units.map(u => `<option>${esc(u)}</option>`).join("");
      if (units[1]) $("#conv-to").value = units[1];
      runConvert();
    };
    const runConvert = () => {
      const raw = C.normalizeDigits($("#conv-value").value).trim();
      const v = raw === "" ? NaN : Number(raw);
      const out = $("#conv-out");
      if (!Number.isFinite(v)) { out.textContent = "—"; return; }
      try {
        out.textContent = C.formatNumber(C.convert(v, cat.value, $("#conv-from").value, $("#conv-to").value)) + " " + $("#conv-to").value;
      } catch (e) { out.textContent = e.message; }
    };
    cat.addEventListener("change", fillUnits);
    ["conv-from", "conv-to"].forEach(id => $("#" + id).addEventListener("change", runConvert));
    $("#conv-value").addEventListener("input", runConvert);
    $("#conv-swap").addEventListener("click", () => {
      const a = $("#conv-from").value;
      $("#conv-from").value = $("#conv-to").value; $("#conv-to").value = a; runConvert();
    });
    fillUnits();
  }

  /* Programmer */
  function buildProgrammer() {
    const inputEl = $("#prog-value"); if (!inputEl) return;
    const run = () => {
      const base = Number($("#prog-base").value);
      const out = $("#prog-out");
      try {
        const v = C.fromBase(C.normalizeDigits(inputEl.value || "0"), base);
        out.innerHTML = [10, 16, 8, 2].map(b =>
          `<div class="row"><strong>${{ 10: "DEC", 16: "HEX", 8: "OCT", 2: "BIN" }[b]}</strong><span class="bigout">${esc(C.toBase(v, b))}</span></div>`).join("");
      } catch (e) { out.innerHTML = `<p class="muted">${esc(e.message)}</p>`; }
    };
    inputEl.addEventListener("input", run);
    $("#prog-base").addEventListener("change", run);
    run();
  }

  /* Graph */
  function drawGraph() {
    const canvas = $("#graph"); if (!canvas) return;
    const exprText = $("#graph-expr").value.trim() || "sin(x)";
    if (exprText.length > C.MAX_EXPR) {
      $("#graph-note").textContent =
        "Expression is too long (max " + C.MAX_EXPR + " characters).";
      canvas.setAttribute("aria-label", "Graph expression is too long");
      return;
    }
    const range = Math.max(1, Math.min(100, Number($("#graph-range").value) || 10));
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = canvas.clientWidth, h = 300;
    canvas.width = w * dpr; canvas.height = h * dpr;
    const ctx = canvas.getContext("2d");
    ctx.scale(dpr, dpr);
    const t = C.THEMES.find(x => x.id === state.theme) || C.THEMES[0];
    ctx.clearRect(0, 0, w, h);
    const pts = C.graphPoints(exprText, -range, range, 480, { angle: state.angle });
    let yMax = 1;
    pts.forEach(p => { if (p.y !== null) yMax = Math.max(yMax, Math.min(Math.abs(p.y), range * 2)); });
    const X = x => (x + range) / (2 * range) * w;
    const Y = y => h / 2 - y / yMax * (h / 2 - 14);
    ctx.strokeStyle = "rgba(255,255,255,.22)"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2);
    ctx.moveTo(w / 2, 0); ctx.lineTo(w / 2, h); ctx.stroke();
    ctx.strokeStyle = t.accent; ctx.lineWidth = 2.6;
    ctx.beginPath();
    let pen = false;
    pts.forEach(p => {
      if (p.y === null || Math.abs(p.y) > yMax * 1.6) { pen = false; return; }
      const px = X(p.x), py = Y(Math.max(-yMax, Math.min(yMax, p.y)));
      if (!pen) { ctx.moveTo(px, py); pen = true; } else ctx.lineTo(px, py);
    });
    ctx.stroke();
const plotted = pts.some(p => p.y !== null);
    $("#graph-note").textContent = plotted
      ? "y = " + exprText + "   ·   x from " + (-range) + " to " + range
      : "Could not plot y = " + exprText + ". Check the expression, for example sin(x) or 2x + 1.";
    canvas.setAttribute("aria-label", plotted
      ? "Graph of y equals " + exprText + ", x from " + (-range) + " to " + range
      : "Graph could not be plotted for y equals " + exprText);
  }

  function wire() {
    $("#btn-menu").addEventListener("click", openDrawer);
    $("#scrim").addEventListener("click", () => { closeSheets(); closeDrawer(); });
    document.querySelectorAll("[data-open]").forEach(el =>
      el.addEventListener("click", () => {
        if (el.dataset.open === "sheet-history") buildHistory();
        openSheet(el.dataset.open);
      }));
    document.querySelectorAll("[data-close]").forEach(el =>
      el.addEventListener("click", closeSheets));
    document.querySelectorAll(".modebtn").forEach(el =>
      el.addEventListener("click", () => {
        mode = el.dataset.mode; buildPad(); buzz();
        if (mode === "graph") requestAnimationFrame(drawGraph);
      }));
    $("#btn-copy").addEventListener("click", copyResult);
    $("#btn-clear-history").addEventListener("click", () => {
      state.history = []; save(); buildHistory(); toast("History cleared");
    });
    const glass = $("#glass-range");
    glass.value = state.glass;
    glass.addEventListener("input", () => {
      state.glass = Number(glass.value);
      applyTheme(); // scales panel/key alpha only; digits never fade
    });
    glass.addEventListener("change", () => { applyTheme(); save(); });
    const anim = $("#anim-toggle");
    anim.checked = state.anim;
    anim.addEventListener("change", () => { state.anim = anim.checked; applyTheme(); save(); });
    const soundT = $("#sound-toggle");
    soundT.checked = state.sound;
    soundT.addEventListener("change", () => { state.sound = soundT.checked; save(); if (state.sound) buzz(); });
    const vibrateT = $("#vibrate-toggle");
    vibrateT.checked = state.vibrate;
    vibrateT.addEventListener("change", () => { state.vibrate = vibrateT.checked; save(); if (state.vibrate) buzz(); });
    const graphBtn = $("#graph-draw");
    if (graphBtn) graphBtn.addEventListener("click", drawGraph);
    document.addEventListener("keydown", e => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === "Escape") { closeSheets(); closeDrawer(); return; }
      if (document.querySelector(".sheet.on, #drawer.on, .arj-back-dialog")) return;
      const tag = document.activeElement && document.activeElement.tagName;
      if (/INPUT|SELECT|TEXTAREA/.test(tag || "")) return;
      if (/^[0-9.+\-*/()^%!]$/.test(e.key)) { e.preventDefault(); input(e.key); }
      else if (e.key === "Enter" || e.key === "=") {
        if (tag === "BUTTON" || tag === "A") return; // native button activation
        e.preventDefault(); equals();
      }
      else if (e.key === "Backspace") { e.preventDefault(); backspace(); }
    });
    let startX = null;
    document.addEventListener("touchstart", e => { startX = e.touches[0].clientX; }, { passive: true });
    document.addEventListener("touchend", e => {
      if (startX === null) return;
      const dx = e.changedTouches[0].clientX - startX;
      if (startX >= 48 && dx > 70) openDrawer(); // 48px+ only: the screen edge belongs to the Android Back gesture
      if (dx < -70 && $("#drawer").classList.contains("on")) closeDrawer();
      startX = null;
    }, { passive: true });
  }

  buildGuide();
  buildThemes();
  syncOverlays();
  buildConverter();
  buildProgrammer();
  wire();
  applyTheme();
  buildPad();
  render(false);

  /* ---- Back law (2026-12-17) ----
     Root Back asks Stay/Exit; internal Back is immediate unless a form
     has unsaved edits or an operation is running, then it asks
     Discard/Keep editing. The Android shell calls window.__arjBack()
     before any WebView history step and only falls back to history when
     this returns "back". Exit goes through the native bridge so the
     activity finishes cleanly (no orphaned workers). */
  (function (appPro) {
    var CFG = { pro: appPro, app: "CalcForge Lite", exclude: "#sheet-settings",
      layerSel: ".sheet, .panel",
      layerOpen: function () { return !!document.querySelector(".sheet.on, #drawer.on") ||
        (mode !== "basic" && mode !== "sci"); },
      closeLayer: function () { closeSheets(); closeDrawer();
        if (mode !== "basic" && mode !== "sci") { mode = CFG.pro ? "sci" : "basic"; buildPad(); } } };
    var initial = new WeakMap(), dirty = new Set(), dialog = null;
    function excluded(el) {
      if (!el || !el.matches || !el.matches("input,textarea,select")) return true;
      var t = (el.type || "").toLowerCase();
      if (["search","file","hidden","range","color","button","submit","reset"].indexOf(t) >= 0) return true;
      if (/search/i.test(el.id || "") || /search/i.test(el.className || "")) return true;
      if (CFG.exclude && el.closest(CFG.exclude)) return true;
      return false;
    }
    function val(el) {
      return (el.type === "checkbox" || el.type === "radio") ? String(el.checked) : String(el.value);
    }
    document.addEventListener("focusin", function (e) {
      if (!excluded(e.target) && !initial.has(e.target)) initial.set(e.target, val(e.target));
    }, true);
    function track(e) {
      var el = e.target;
      if (excluded(el)) return;
      if (!initial.has(el)) initial.set(el, el.defaultValue !== undefined && el.type !== "checkbox" && el.type !== "radio" && el.tagName !== "SELECT" ? String(el.defaultValue) : val(el));
      if (val(el) !== initial.get(el)) dirty.add(el); else dirty.delete(el);
    }
    document.addEventListener("input", track, true);
    document.addEventListener("change", track, true);
    function dirtyEls() {
      var out = [];
      dirty.forEach(function (el) {
        if (el.isConnected && val(el) !== initial.get(el) && el.getClientRects().length) out.push(el);
      });
      return out;
    }
    function inLayer(el) { return !!(CFG.layerSel && el.closest(CFG.layerSel)); }
    function closeDialog() { if (dialog) { dialog.remove(); dialog = null; } }
    function showDialog(title, message, stayLabel, actLabel, onAct) {
      closeDialog();
      var wrap = document.createElement("div");
      wrap.className = "arj-back-dialog";
      wrap.setAttribute("role", "alertdialog");
      wrap.setAttribute("aria-modal", "true");
      wrap.setAttribute("aria-label", title);
      wrap.style.cssText = "position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(5,5,8,.72);box-sizing:border-box";
      var card = document.createElement("div");
      card.style.cssText = "max-width:420px;width:100%;box-sizing:border-box;background:linear-gradient(160deg,#17171d,#0b0b0f);border:1px solid rgba(212,175,55,.55);border-radius:18px;padding:22px;color:#f5f0e6;box-shadow:0 24px 60px rgba(0,0,0,.6);font:inherit";
      var h = document.createElement("h2");
      h.textContent = title;
      h.style.cssText = "margin:0 0 10px;font-size:1.25rem;color:#e8c766";
      var p = document.createElement("p");
      p.textContent = message;
      p.style.cssText = "margin:0 0 20px;line-height:1.5;color:#e9e4d8";
      var row = document.createElement("div");
      row.style.cssText = "display:flex;gap:12px;flex-wrap:wrap";
      var stay = document.createElement("button");
      stay.type = "button"; stay.textContent = stayLabel;
      stay.style.cssText = "flex:1;min-height:48px;border-radius:12px;border:1px solid rgba(212,175,55,.7);background:#101014;color:#e8c766;font:inherit;font-weight:700;cursor:pointer;padding:10px 14px";
      var act = document.createElement("button");
      act.type = "button"; act.textContent = actLabel;
      act.style.cssText = "flex:1;min-height:48px;border-radius:12px;border:0;background:linear-gradient(145deg,#e0202e,#8f0f1a);color:#fff;font:inherit;font-weight:700;cursor:pointer;padding:10px 14px";
      stay.addEventListener("click", closeDialog);
      act.addEventListener("click", function () { closeDialog(); onAct(); });
      wrap.addEventListener("click", function (e) { if (e.target === wrap) closeDialog(); });
      /* Keyboard must not reach the keypad behind the modal dialog:
         only Tab (trapped between Stay/act), Enter/Space on its own
         buttons and Escape (handled by the Back-law capture) act. */
      wrap.addEventListener("keydown", function (e) {
        e.stopPropagation();
        if (e.key === "Tab") {
          e.preventDefault();
          (document.activeElement === stay ? act : stay).focus();
        } else if (e.key !== "Enter" && e.key !== " " && e.key !== "Escape") {
          e.preventDefault();
        }
      });
      row.append(stay, act); card.append(h, p, row); wrap.append(card);
      document.body.append(wrap); dialog = wrap;
      stay.focus();
    }
    function exitApp() {
      var names = ["ChatForgeNative","NoteForgeNative","TaskForgeNative","HealthForgeNative","ArjoNativeSave","ArjNative"];
      for (var i = 0; i < names.length; i++) {
        var b = window[names[i]];
        if (b && typeof b.exitApp === "function") { b.exitApp(); return; }
      }
    }
    function rootExit() {
      var warn = CFG.rootWarn ? CFG.rootWarn() : null;
      var outside = dirtyEls().filter(function (el) { return !inLayer(el); });
      var msg = warn || (outside.length
        ? "You have unsaved text on this screen. Exit " + CFG.app + " and lose it, or stay?"
        : "Exit " + CFG.app + "?");
      showDialog("Exit " + CFG.app + "?", msg, "Stay", "Exit", exitApp);
      return "handled";
    }
    function discardPrompt() {
      showDialog("Discard unsaved changes?",
        "This form has unsaved changes. Discard them and go back, or keep editing?",
        "Keep editing", "Discard", function () {
          dirtyEls().forEach(function (el) { dirty.delete(el); });
          CFG.closeLayer();
        });
      return "handled";
    }
    window.__arjRootExit = rootExit;
    window.__arjBack = function () {
      if (dialog) { closeDialog(); return "handled"; }
      var layerDirty = dirtyEls().filter(inLayer);
      if (CFG.layerOpen() && layerDirty.length) return discardPrompt();
      if (CFG.layerOpen()) {
        if (CFG.viaHistory && CFG.viaHistory()) return "back";
        CFG.closeLayer(); return "handled";
      }
      if (CFG.nonRoot && CFG.nonRoot()) {
        if (CFG.nonRootViaHistory) return "back";
        CFG.goRoot(); return "handled";
      }
      return rootExit();
    };
    /* Same guard for the sheet/modal close controls and Escape: closing
       a dirty form must not silently discard it either. */
    document.addEventListener("click", function (e) {
      if (dialog || !CFG.layerOpen()) return;
      var t = e.target.closest("[data-close],[data-close-sheet],#sheetClose,#modalClose,.sheet-scrim,#modalScrim,#sheetScrim,[aria-label='Close'],[aria-label='Close dialog']");
      if (t && dirtyEls().filter(inLayer).length) {
        e.preventDefault(); e.stopPropagation(); discardPrompt();
      }
    }, true);
    document.addEventListener("keydown", function (e) {
      if (e.key !== "Escape") return;
      if (dialog) { e.preventDefault(); e.stopPropagation(); closeDialog(); return; }
      if (CFG.layerOpen() && dirtyEls().filter(inLayer).length) {
        e.preventDefault(); e.stopPropagation(); discardPrompt();
      }
    }, true);
  })(CFG.pro);
})();
