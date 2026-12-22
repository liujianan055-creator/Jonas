# CFM56-7B · v1.10 运行复核

在仓库根目录使用 Node.js 22、Playwright 和 Chromium。直接使用 v1.9-stable.html 与 index.html。历史测试的入口采用原发布提交。

```sh
npm install --no-save playwright
npx playwright install --with-deps chromium
node tests/renderer/motion-browser.cjs
node tests/renderer/check-preview.cjs
node tests/renderer/check-studies.cjs
node tests/renderer/live.cjs
```

[候选实测](https://github.com/liujianan055-creator/Jonas/actions/runs/50941863778) · [内核编译](https://github.com/liujianan055-creator/Jonas/actions/runs/50940533824) · [同机位与测试结果](https://liujianan055-creator.github.io/Jonas/progress.html)

拖动时保留标注，按绘制完的帧测量间隔。软件并行、单线程、松手恢复分别统计。SwiftShader 用于验证 WebGL2 功能。手机和平板采用模拟视口。live.cjs 验证固定网址和 SHA-256 清单。
