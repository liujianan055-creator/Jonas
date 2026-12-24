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

[浏览器实测](https://github.com/liujianan055-creator/Jonas/actions/runs/51550791501) · [六个入口与下载校验](https://github.com/liujianan055-creator/Jonas/actions/runs/51552007626) · [Windows 离线复验](https://github.com/liujianan055-creator/Jonas/actions/runs/51553087268) · [同机位与测试结果](https://liujianan055-creator.github.io/Jonas/progress.html)

sleeve、hpt、lpt、dock 和 trf 分别复核前分离器套筒、高低压涡轮、移动端的已隐藏列表与涡轮后框架。

offline 以断网模式对比旧版和新版的打开、旋转、单件拾取、显隐、剖切和分解。stator 验证前后静子目录、实际跨总成拾取、长按和任意顺序恢复。progress 复核下载文件与整机完全相同。live 在发布后验证固定网址和文件摘要清单。

整机拖动使用相同画布，保留标注，记录实际绘制完成的帧间隔和高清恢复时间。手机和平板为模拟视口，WebGL2 用 SwiftShader 验证功能。真机与硬件速度需另测。

## Windows 本地文件

在 Windows 测试机上分别指定已安装的 Edge 和 Chrome，断网浏览器上下文下实测中文路径、单文件及四页解压包。用 PowerShell 在发布提交的仓库根目录运行以下命令。先将 CHROMIUM_EXECUTABLE 设为浏览器程序的完整路径。windows.cjs 取自同一提交的原始文件，避免 Git 自动转换换行符改变摘要。

```powershell
Expand-Archive -LiteralPath CFM56-7B-v1.11-offline.zip -DestinationPath '发动机 离线测试/整套' -Force
node tests/renderer/windows.cjs
node tests/renderer/offline.cjs v1.10-stable.html '发动机 离线测试/整机 v1.11.html'
node tests/renderer/offline.cjs v1.10-stable.html '发动机 离线测试/整套/index.html'
```
