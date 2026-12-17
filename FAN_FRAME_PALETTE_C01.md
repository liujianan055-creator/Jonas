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