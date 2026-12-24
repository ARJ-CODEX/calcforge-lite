/* Force English numerals/dates even on Persian/Arabic-locale devices.
   Copyright (c) A.R.J. All rights reserved. */
(function () {
  "use strict";
  document.documentElement.lang = "en";
  document.documentElement.dir = "ltr";
  var Core = window.CalcCore;
  function fix(el) {
    if (!el || el.dataset.localeFixed) return;
    el.dataset.localeFixed = "1";
    el.setAttribute("lang", "en");
    el.setAttribute("dir", "ltr");
    if (el.type === "number" || el.inputMode === "decimal" || el.inputMode === "numeric") {
      el.addEventListener("input", function () {
        if (!Core) return;
        var v = Core.normalizeDigits(el.value);
        if (v !== el.value) el.value = v;
      });
    }
  }
  function scan(root) {
    (root || document).querySelectorAll("input,textarea").forEach(fix);
  }
  /* Only inspect added subtrees: a full-document scan on every
     keypad text change is wasted work on the tap path. */
  new MutationObserver(function (records) {
    records.forEach(function (r) {
      r.addedNodes.forEach(function (n) {
        if (n.nodeType !== 1) return;
        if (n.matches("input,textarea")) fix(n);
        else if (n.querySelectorAll) scan(n);
      });
    });
  }).observe(document.documentElement, { childList: true, subtree: true });
  scan();
})();
