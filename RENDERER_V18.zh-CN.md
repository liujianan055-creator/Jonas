# v1.8 · 整机渲染与几何复用

[固定入口](https://liujianan055-creator.github.io/Jonas/index.html) · [整机纵剖对照](https://liujianan055-creator.github.io/Jonas/compare.html#all/cut) · [斜视剖切](https://liujianan055-creator.github.io/Jonas/compare.html#all/oblique) · [实测](RENDER_EVIDENCE.md)

## 共同坐标

- 模型的 X 轴朝后。法兰基准为风扇机匣前端至涡轮后框架后端，排气锥位于基准之外。基准见 [FAA E00056EN Rev.11 Dimensions 的公开转载](https://www.scribd.com/document/986783726/E00056EN-Rev11) 和 [CFM 原厂产品资料](https://www.cfmaeroengines.com/wp-content/uploads/2017/08/FICHES_CFM56_170x260H-v8.pdf)。原厂资料支持风扇直径。技术资料适用性按构型另核。
- 保留已有站位键。dist/model.js 的 Axial.x 把源站位转换为装机位置，Axial.inv 反算，Axial.wall 读取装机流道壁。生成几何后只映射一次，注意不要把已经装机的顶点重复转换。相机中心、截面、径向传动、缩略图、GLB 和装机分册取同一空间。独立 HPT 教学分册自带局部坐标。
- 四段可调整区间为模型单位 [2.024,2.395]、[2.615,2.732]、[2.822,3.070] 和 [3.174,3.410]。按长度分摊总偏差并保持顺序，保留前部、HPT 转子和主要轴承滚道的轴向宽度。比例基准约束外廓。内部形面、站距和配合仍为教学近似。不得用于制造、维修或放行。
- 调整前模型法兰跨度约 2631.7 mm。GLB POSITION 顶点读回约 2507.5 mm、前端外径 1829.0 mm、风扇直径 1549.4 mm。geometry-checks.cjs --glb 的阈值仅验证浮点导出过程。测量基准不等于实物测量精度。
- fairCurve 使用形状保持插值。fairShell 在内外型线的联合断点上检查正壁厚。支板展向采样向端部集中，在平滑根部加宽及倾斜后重算法线。高低细节均核对 40 个支板实例的封闭性、根尖和流道。导入新模块时先跑 calibration-checks.cjs 和 geometry-checks.cjs。六对后腔剖面各取 5001 条轴向站线，用交点奇偶配对检查内外环之间的径向重叠。轮毂与集油罩、整流罩和密封垫的三处原有重叠归零。未覆盖其他部件的任意三维碰撞。

## 每帧只提交一套几何

1. dist/view.js 的 render(st,width,height,quality,custom,sink) 统一选择批次、实例、剖面封口和变换。扩展零件优先通过已有网格与 emit 接口，保留零件索引和低 12 位实例编号。交互和静止维持两档既有细节。相机和拾取使用实际画布比例。
2. dist/renderer.js 的 WebGL2 后端复用顶点、索引和实例。一次深度测试产生基础表面、法线、ID 和深度，后处理按法线、深度及多尺度邻域计算接触遮蔽及反射。透明查看另存遮罩层，点选优先读取后方实体。运动帧无需整屏回读，单击读取命中像素，静止标签共享降采样编号图。测试接口 testIds 仅供离线验证。独立 HPT 视图仍使用原渲染器。
3. 自动模式检查 WebGL2、显著性能风险和已知软件适配器。上下文丢失或附件创建失败回落 WASM 并恢复拾取。可用 ?renderer=cpu 或 ?renderer=gpu 做诊断。强制 GPU 可能在软件适配器上显著变慢。硬件 GPU 的功耗、驱动差异、内存和帧时间仍需真机验证。
4. WebGL2 拖动及静止像素上限为 240 万和 450 万。按 CSS 画幅及设备像素比超采样后缩放显示。没有使用硬件多重采样。WASM 保留静止 318 万上限，普通整机实心及分解拖动提高到最高 92 万，其余保留原交互预算。分块最小深度只能跳过所有覆盖像素已经被挡住的三角形与实例。新相机每帧重置。剖切保持原始提交顺序，防止共面处切面归属改变。

## 复测

在完整开发源仓执行 python3 verify.py --build。更新 raster.c 时重编译并重建两个独立 HTML。公开仓内可从 tests/renderer/raster.c 编译相同内核。

```sh
clang --target=wasm32 -O3 -ffast-math -nostdlib -fno-builtin -Wl,--no-entry -Wl,--export-dynamic -Wl,--export=__heap_base -Wl,--strip-all -o dist/engine.wasm raster.c
python3 verify.py --build
```

公开 Git 根目录下放置同批 index.html、compare.html 和 c01-reference.html。预装 Playwright 和 Chromium 后执行 node tests/renderer/compare.cjs。完整工作区中测试脚本同名副本为 render-browser.cjs。若目录有 preview-v18.html 则先测该候选。测试在本地文件页面运行，输出 evidence/results.json 及相同视角截图。并列保留浏览器版本与设备信息。

- CHECK 各列为视口、old/新 cpu/新 gpu、视图、交互 1 或静止 0、实际像素、同步耗时、JS 提交、WASM 光栅化、WASM 着色、绘制批次、实例三角面。单位为 ms。关闭标签，预热 1 帧，桌面实心与局部剖切各取 5 帧，其余 3 帧，取中位数。START 从文档导航至场景可用，包含初始化。MOTION 取 7 个浏览器回调间隔中位数。脚本驱动相机，未测触控事件到屏幕的端到端延时。
- 强制 GPU 使用 SwiftShader，测试添加单像素同步读回，仅供比较和正确性验证。JS 提交快不代表实际帧率。自动模式在该测试环境使用 WASM。
- REPORT 按场景列出同一新模型两个后端的可见像素数、轮廓交并比、重叠区域零件及实例命中一致率、抽查次数与 GL 错误。旧新模型的几何有意不同，用滑杆对照。C01 与 v1.8 分别装入独立 WASM，固定同一相机和比例，比较几何与软件渲染，未把不同后端的重合率当作模型真实性。

## 剖切与交互

- WASM 在变换重复几何的全部顶点前先测局部包围盒。只在八个角点均严格位于被剖掉的半空间交集内时跳过该实例。保留边界容差和全部跨平面实例。编译产物 SHA-256 为 81e1da20de49350e635d492b9fd1ffc99397c97b57acedc5ad1af30d9ae4c00a。加入此项及窄三角形提前退出后，在相同 v1.8 几何的五种视图、两档细节、五个角度共 50 组里，颜色和拾取缓冲与此前的 v1.8 内核逐字节一致。
- 在公开仓根目录运行 node tests/renderer/drag.cjs，完整开发源仓副本为 render-drag.cjs。标签保持默认开启，测试实际浏览器鼠标事件、高清恢复和连续绘制间隔。交互版与静止版分开报告。自动模式不要求软件 WebGL2 达到硬件速度。
