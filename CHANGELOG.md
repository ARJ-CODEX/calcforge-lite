# Changelog

## 1.0.17 - 2026-12-27

- Removed the standalone credit text from the app interface; the © A.R.J line under the A.R.J link icons remains.
- No Pro checkout is configured in this release, and no payment is taken in the app. To support A.R.J, use the coffee icon in the app, which opens the official donate page: https://arj-donate.pages.dev. The free version is complete.

## 1.0.16 - 2026-12-26

- A.R.J link icons update: the three circular icons (GitHub, apps home, and coffee donate) now use the updated padded apps-home artwork so the whole A/J mark stays inside the circle, with © A.R.J and no year.
- No Pro checkout is configured in this release, and no payment is taken in the app. To support A.R.J, use the coffee icon in the app, which opens the official donate page: https://arj-donate.pages.dev. The free version is complete.

## 1.0.15 — 2026-12-24

- Hardening release: multi-tab history merge with clear-wins (a clear in
  either tab is never resurrected), storage-full progressive trimming
  reported instead of silent loss, and corrupt/over-limit stored data
  capped and validated.
- Full-precision copy (the display still shows at most 3 decimal
  places), two-tap history clear, history reuse that no longer
  concatenates digits, and honest domain errors.
- Paste an expression on desktop and Persian/Arabic hardware-keyboard
  digits, both validated and capped; input hygiene for %, !, ),
  second decimal point and operators after parentheses.
- Modal panels inert the background, long expressions and history
  results wrap instead of overflowing, and the landscape preview
  stays visible.
- Electron: single-instance lock, navigation locked to the bundled
  page, and an unanswered close request quits instead of hanging.
- CI runs with least-privilege permissions; .gitignore covers build
  outputs and secrets.

## 1.0.14 — 2026-12-19

- Results display at most 3 decimal places (rounded, trailing zeros trimmed); full internal precision is kept for chaining.

## 1.0.13 — 2026-12-18

- In-app guide fix: the User guide sheet now actually renders the guide text. Previously the sheet opened empty because nothing populated `#guide-body`; `buildGuide()` now renders the guide at startup using text nodes only.
- Scroll fix: the guide/history sheet now opens at the top instead of the bottom. Opening a sheet resets its scroll position and focuses Close with `preventScroll`.

## 1.0.12 — 2026-12-18

- After =, the result shows BIG on the first line with the expression
  SMALL on the line below it (for example 30 over 6×5). Before =, the
  expression stays big with the realtime result small below, unchanged.
- Taller display box. Nothing else changed.

## 1.0.11 — 2026-12-17

- After = nothing moves: the expression stays BIG on the first line
  (with = added) and the result stays SMALL below it, exactly where
  the realtime result was. The expression no longer jumps to the
  small top line.
- Louder key click and stronger vibration (18ms key / 28ms = /
  55ms error), both still toggleable in Settings.
- Smoother: equals reuses the realtime evaluation, history saving is
  deferred off the tap path (flushed on hide), no forced reflow for
  the pop animation, cheaper display/background paint.

## 1.0.10 — 2026-12-17

- Display order per user screenshot: expression big on the first line, realtime result small on the line below it. After =, result big with expression above.

Official downloads: https://github.com/ARJ-CODEX/calcforge-lite/releases

## 1.0.9

- Display final clarification (user, swap lines only, supersedes 1.0.8):
  the expression line comes DOWN into the BIG main display while typing
  ("6x6x5262255x66" big below); the realtime result is shown SMALL on
  the top line ("= 12,503,117,880"), never big before =. After =, the
  top line shows "expression =" and the big display shows the result.
  All 1.0.7 Qwen4-Max review fixes are kept.

## 1.0.8

- Display correction (user-directed, supersedes 1.0.7): the realtime
  result comes down in the BIG main display before = is pressed
  ("6x6x5262255x66" small gray on top, "12,503,117,880" big below).
  After =, the top line shows "expression =" and the big display keeps
  the result. All 1.0.7 Qwen4-Max review fixes are kept.

## 1.0.7

- Display correction (user annotated screenshot, supersedes 1.0.6): the
  BIG main display shows the full expression being typed first; the small
  gray top line shows the live result preview (for example
  "6x6x5262255x66" big with "= 12,503,117,880" small on top), never the
  result big before =. After =, the top line shows "expression =" and
  the big display shows the result. Copy still copies the live/final
  result, not the expression.

- Qwen4-Max supplementary review (7/10) fixes, each verified first:
  operator hygiene ("5x-x" can no longer become "5xx"), MR never
  concatenates onto a number, Back dialog blocks keyboard input and
  traps Tab, pointer taps blur keys so Enter is equals (Lite), Back
  from a Pro panel returns to Scientific (mode shadow bug), empty
  converter is not zero, graph note/aria report unplottable or
  over-long expressions, x-heavy graph expressions plot, live preview
  covers unclosed parentheses/functions, M+ accepts a trailing
  operator, angle toggle drops stale after-= state, and copy falls
  back when the clipboard API is unavailable. The reported P0
  literal-newline string in core was a review-dump artifact (syntax
  verified); whitespace handling is now identical in both cores.

## 1.0.6

- Display change (user-directed): the big main display now shows the live
  result as you type, before = is pressed; the small gray top line shows
  the expression. After =, the top line shows "expression =" and the big
  display keeps the result.
- Pressing a second operator replaces the first instead of building an
  invalid expression (for example tapping x twice no longer makes "5xx3"
  with no live result); "-" after x, / or ^ still starts a negative number.

## 1.0.5

- MiniMax supplementary review fixes (Pro 6.0/10, Lite 7.5/10), every
  finding verified locally first, heavy tests synced Pro<->Lite:
  Back Discard/Keep-editing was unreachable (exclude:"body" matched every
  input) — dirty detection fixed, converter/programmer/graph panels are
  internal layers, only instantly-saved Settings are excluded.
- VIBRATE permission added (vibration toggle was dead without it);
  still no network permission.
- Long expressions no longer break the layout (display capped with
  scroll); overflow checked at 390x844, 844x390 and 280x653.
- Panel transparency scales panel/key alpha only; digits never fade.
- Minus after = chains from the result (5+5= -3= is 7); repeat = no
  longer duplicates history; 1/x and sign toggle respect the length cap;
  memory can never become Infinity and MR never inserts "Error".
- Closed drawer/sheets are inert and hidden from focus/assistive tech;
  only the result is a live region.
- Percent applies to the whole term (100/(2+3)% = 0.2, 7%-3 = -2.93);
  between two values % is still modulo (10%3 = 1). tan(pi/2) in radians
  is reported undefined. Chaining keeps full precision (1/3 = *3 = 1).
- Menu swipe starts 48px from the edge so it never fights the Android
  Back gesture. WebView renderer death recreates the activity instead
  of killing the app. Safe Browsing is set exactly once (off, bundled
  assets only). Graph fixes (2x plots, oversized input fails fast)
  synced to both calculators.

## 1.0.4

- Display model fixed (real-phone report): the top line shows the full
  expression, the main display shows only the current entry number, and
  the small line below shows the live result so far — including with a
  trailing operator (9×95×965×6×6× shows entry 6 and the result below,
  never the expression duplicated). Equals also tolerates a trailing
  operator.
- Calculator engine reviewed against mathjs (Apache-2.0, ~174 kB
  minified+gzipped full bundle), expr-eval (MIT but unmaintained with
  known code-execution advisories) and decimal.js (MIT, arithmetic only,
  no expression parser). The built-in safe recursive-descent parser
  (about 16 kB, no eval, offline) stays: it evaluates a typical
  expression in roughly 8 microseconds and adding a library would grow
  the app without a user-visible gain. Parser hardening synced between
  Pro and Lite (nesting depth cap, tangent-undefined check, no implicit
  multiplication between plain numbers).

## 1.0.3

- Display fix (real-phone report): typing 5×5 no longer turns the main
  display into 25 before = is pressed. The main display keeps showing the
  current entry; the live result appears only in the small preview line
  below, and the main display becomes the result after =.
- Key click is noticeably louder (peak gain 0.05 → 0.22 with a short
  attack, still below clipping); sound and vibration Settings toggles
  unchanged.

## 1.0.2

- Key sound and vibration on every key press, each with its own Settings
  toggle (persisted). The click uses one lazily created WebAudio context,
  suspended when the app is hidden, so it adds no background process.

- Smoothness fix (real-phone report: very slow, not smooth): removed all
  backdrop-filter blur (57 elements in Pro / 30 in Lite), the infinite
  blurred-aurora and floating-orb animations, key shadows, result glow
  text-shadow and filter transitions. Motion is transform/opacity only;
  display updates write text only when it changes; the DEG/RAD toggle no
  longer rebuilds the keypad; the transparency slider no longer saves on
  every tick. No extra processes: no services, workers or intervals; the
  single one-shot toast timer pauses with the app in the background, safe
  browsing/geolocation/WebSQL/cache are off, and the WebView renderer is
  bound to the activity and waived when hidden.

## 1.0.1

- Back law: pressing Back on the main screen now asks Stay/Exit before closing; unsaved form edits (and running work where applicable) ask Discard/Keep editing instead of being lost silently. Ordinary internal Back stays immediate.

## 1.0.0
- First Android release of CalcForge Lite by A.R.J.
- 10 animated glass themes, hamburger menu, history, settings, in-app guide.
- Everyday calculator with live preview.
- Heavy-test fixes: parser prototype-name and nesting hardening, hostile
  history validation, reduced-motion stop, landscape/long-expression layout,
  panel-alpha transparency, accessible panels, Android Back closes panels.

- 1.0.11: Linux desktop builds added (Electron AppImage + deb, unsigned); Android unchanged.
