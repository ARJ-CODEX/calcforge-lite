# CalcForge Lite Rust assessment

Measured 2026-12-16 (Node, this build host):
- `7*8+6`: 3.22 us per evaluation.
- `sin(30)+2^8/4+15%`: 5.73 us per evaluation.
- `sqrt(144)+log(1000)*3^2`: 5.43 us per evaluation.
- Graph sampling, 481 points: 7.75 ms once per Draw tap.

A 60 fps frame budget is about 16,700 us. One evaluation uses roughly
0.03% of a frame, and live preview re-evaluates once per key tap.
A Rust/WASM core would add bundle size and a boundary crossing per tap
with no measurable user benefit, so Rust is deferred. Revisit only if a
future feature (for example symbolic algebra or huge matrix work) profiles
hot in JavaScript first. Rule kept: Rust only with measurements.
