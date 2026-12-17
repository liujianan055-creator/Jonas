# Fan frame palette candidate — 2026-12-17

Base e8a2ba60e9f2bb61fb72b384e96c7b06812a2c71; public mirror only. Candidate model commit bdc4ebde83dc7db4454cb8d342356507347fcf7a. No changes to main, original Sites source, or other candidates. Four tagged outer-shell batches (old/new shell, forward lip, rear flange base; old/new mutually exclusive) use exact existing primary Fan Case classic packed material 0xe9b0b379; three strut batches with 12 instances use RGB #DCE1E4, retain alpha. Fasteners, inner hub, OGV, AGB mounts, alternate palettes, teaching modes and section cap colors unchanged. No mesh vertex/triangle changes; embedded WASM unchanged.

Test: compile every inline script using JS Function; execute actual first two scripts and model construction with a draw-call recorder replacing WASM rasterizer. Compare every argument except material color to baseline across views. 249 indices; 12 struts. This is a JS draw-command regression, not real browser, WASM pixel or device acceptance. 320x240 simulated draw viewport.

| Case | Draw calls | Changed | Shell | Strut | Unexpected |
|---|---:|---:|---:|---:|---:|
| solid | 1135 | 6 | 3 | 3 | 0 |
| partial | 1982 | 6 | 3 | 3 | 0 |
| half | 2056 | 6 | 3 | 3 | 0 |
| cross | 988 | 6 | 3 | 3 | 0 |
| isolated | 19 | 6 | 3 | 3 | 0 |
| isolated-half | 27 | 6 | 3 | 3 | 0 |
| explode | 1135 | 6 | 3 | 3 | 0 |
| legacy | 30 | 6 | 3 | 3 | 0 |
| low-lod | 984 | 6 | 3 | 3 | 0 |
| selected | 1135 | 6 | 3 | 3 | 0 |
| power | 355 | 0 | 0 | 0 | 0 |
| air | 1742 | 0 | 0 | 0 | 0 |
| oil | 1135 | 0 | 0 | 0 | 0 |
| natural | 1135 | 0 | 0 | 0 | 0 |
| gray | 2056 | 0 | 0 | 0 | 0 |

Pending: migrate equivalent targeted changes into private dist/model.js and dist/view.js; original verify.py and actual browser render (whole/section/single, phone) required before release. Do not replace stable public HTML from this branch without those checks and fresh baseline comparison.

## Actual Chromium / embedded WASM acceptance — 2026-12-17

CI run [50060795218](https://github.com/liujianan055-creator/Jonas/actions/runs/50060795218), test commit b07b947ffea76f2ec6640f6d4825603bad7ab369: completed **success**. Test harness executes exact first two inline scripts and unchanged embedded WASM in Chromium, then separately loads actual baseline and candidate HTML over HTTP. Baseline pinned e8a2ba60; candidate model blob f524dd40; 390×844 and 1280×920 viewport, test raster capped to 640×420. 30/30 pixel comparisons: zero picking-ID mismatches and zero changed pixels outside Fan Frame; 20 classic comparisons changed only expected Frame pixels, 10 power/air/oil/natural/gray comparisons unchanged. 4/4 full-page startup smoke checks, no page errors. Desktop UI canvas 2112×947; phone viewport canvas 643×955. Physical iPhone/iPad interaction and screenshot human visual review not performed. [JSON artifact](https://github.com/liujianan055-creator/Jonas/actions/runs/50060795218/artifacts/17120591093).

First run 50060311914 failed with evaluate context destroyed; no pixel result. Revised compact per-view base64 transport and isolated actual WASM with separate UI smoke passed. Exact cause of context destruction not independently proven. This pattern is reusable for CPU/WASM regressions. No GPU or performance claim.

Private v1.7 Space snapshot model.js/view.js independently replayed before/after five guarded anchors, 15/15 draw-command comparisons, 249 indices, zero unexpected differences. Source-specific patch and SHA guards saved in Space. Private full verify.py/build and actual write to private source still outstanding. Do not present as formal release or replace main before those gates.