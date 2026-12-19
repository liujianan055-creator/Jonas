# CFM56-7B · v1.9 运行复核

在仓库根目录使用 Node.js 22、Playwright 和 Chromium。测试以 v1.8 稳定页为基准，自动浏览器使用独立页面。

```sh
cp v1.8-stable.html v18-reference.html
cp index.html preview-v19.html
npm install --no-save playwright
npx playwright install --with-deps chromium
node tests/renderer/drag.cjs
node tests/renderer/check-preview.cjs
node tests/renderer/check-studies.cjs
node tests/renderer/compare.cjs
node tests/renderer/live.cjs
```

[未采用的内核试验](https://github.com/liujianan055-creator/Jonas/actions/runs/50435095779) · [正式版完整浏览器测试](https://github.com/liujianan055-creator/Jonas/actions/runs/50433999769) · [像素边界候选与编译](https://github.com/liujianan055-creator/Jonas/actions/runs/50434777732)

使用旧版与新版本各自的 WASM。强制 CPU 的真实拖动测量包含标注，快速和高清画面分开计时。强制 WebGL2 的 SwiftShader 负责验证功能，不能代表硬件流畅度。检查发布页使用清单中的原始 SHA-256。测量结果和已知局限见 [验证记录](../../progress.html)。
