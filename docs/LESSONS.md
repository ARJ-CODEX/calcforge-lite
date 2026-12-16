# CalcForge Lite lessons

- Safe parser, never eval: a recursive-descent evaluator rejects hostile
  input (names, separators, oversized expressions) instead of executing it.
- Percent is ambiguous: `50%` is postfix (0.5) while `10%3` is modulo.
  The parser decides from the following token; the guide must state the
  exact behavior (`200+10%` = 200.1, use `200*1.1` for plus ten percent).
  Guide text was corrected after checking parser behavior.
- Icon geometry must be computed inside the body box: the first icon draft
  let the last key row overflow the calculator body and clip at the frame.
  Contact-sheet inspection at circle/squircle/rounded masks caught it;
  key height and row pitch were reduced until every row sits inside.
- Scientific keypad order: flowing the 4-column basic grid into 5 columns
  scrambled digit order. Scientific mode uses an explicit 5-column layout.
- Inline `style=` attributes violate `style-src 'self'` CSP (ChatForge
  lesson): theme cards set colors through CSSOM, panels use `hidden`.
- Persian/Arabic digit glyphs exist in core.js only as normalization input;
  display is always English. The language test allows those glyphs only.
- No network permission at all: a calculator needs none, so the manifest
  omits INTERNET and cleartext, and CSP sets `connect-src 'none'`.
- Rust deferred with measurements (docs/RUST_ASSESSMENT.md): about
  3-6 us per evaluation is far below frame budget.

- Heavy test 2026-12-16 (CalcForge Lite): `FUNCS[word]` inherited
  `Object.prototype`, so `constructor(1)*2` evaluated. All name/unit lookups
  must use own-property checks; the same applied to converter units.
- Stored history is hostile input: validate every field's type and length
  (`e`, `r`, and the reusable value `v`) before render or reuse; a numeric
  `v` crashed render and a huge `v`/`r` pushed the keypad kilometres away.
- `prefers-reduced-motion` must stop animations (`animation:none`), not
  shorten them: 0.001s on infinite aurora/orb loops is rapid flashing.
- Panel transparency must scale panel/key background alpha, never element
  opacity, which also fades the text and destroys contrast.
- A full-screen `blur(46px)` animated aurora plus per-key backdrop blur is
  a frame-budget trap in software rendering (about 7 fps headless with the
  aurora animated vs about 36-40 fps with animations off or aurora/orbs
  hidden, same harness, before host load saturated). Soft radial gradients
  need no blur filter; key/display backdrop blur was also reduced. Re-measure
  FPS on a real device; headless numbers under parallel load are not proof.
- Off-screen drawer/sheets stayed keyboard-focusable: pair `visibility`
  transitions with `inert`/`aria-hidden`, move focus in on open and restore
  it on close. Android Back must close panels first via one-way
  `evaluateJavascript`, still with no JavaScript bridge.
- Long expressions and landscape heights need explicit caps/compact rules;
  otherwise the display grows and bottom key rows become unreachable.
- Copy-paste audit: `locale-en.js` referenced `ChatForgeCore` and the
  contributing docs named ChatForge; grep sibling-app names before release.

- Icon framing lesson (2026-12-16): legacy launcher icons that fill 84-95% of the canvas get their frame cropped by circle/squircle launcher masks, and a missing roundIcon leaves round launchers to guess. Fix: inset launcher artwork to 75% of the 192px canvas with transparent padding, ship ic_launcher_round, declare android:roundIcon, and verify with a mask/size contact sheet (circle/squircle/rounded, 96/64/48/32) before release. Maskable icons must also be inset, not identical to the unmasked icon.
