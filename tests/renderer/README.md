# CFM56-7B · v1.11 浏览器复核

在仓库根目录使用 Node.js 22、Playwright 与 Chromium。对照页使用 v1.10-stable.html 和 index.html。早期测试请在对应发布提交中运行。

```sh
npm install --no-save playwright
npx playwright install --with-deps chromium
for check in offline hierarchy stator rotor progress sleeve hpt lpt dock trf lens check-studies check-preview motion-browser
do
  node "tests/renderer/$check.cjs" || exit 1
done
node tests/renderer/live.cjs
```

[浏览器实测](https://github.com/liujianan055-creator/Jonas/actions/runs/51497600976) · [同机位与测试结果](https://liujianan055-creator.github.io/Jonas/progress.html)

sleeve、hpt、lpt、dock 和 trf 分别复核前分离器套筒、高低压涡轮、移动端的已隐藏列表与涡轮后框架。

offline 以断网模式对比旧版和新版的打开、旋转、单件拾取、显隐、剖切和分解。stator 验证前后静子目录、实际跨总成拾取、长按和任意顺序恢复。progress 复核下载文件与整机完全相同。live 在发布后验证固定网址和文件摘要清单。

整机拖动使用相同画布，保留标注，记录实际绘制完成的帧间隔和高清恢复时间。手机和平板为模拟视口，WebGL2 用 SwiftShader 验证功能。真机与硬件速度需另测。