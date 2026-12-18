# v1.8 · Chromium 实测摘录

[完整执行记录 50204471473](https://github.com/liujianan055-creator/Jonas/actions/runs/50204471473) · 单机同一次运行 · 解释见 [渲染与几何](RENDERER_V18.zh-CN.md)。两份 HTML 的 SHA-256 取自该执行现场内嵌重编译后的内核。

```text
TEST_SHA preview-v18.html c98bd3e691b655e9280522c125c2bcfd21d1334752877f5962e802c8f42eff93
TEST_SHA compare.html c9b591cb57e7324bb33d13c715161bd4cb3566f092bee7bd4715d1acb54ffb69
START desktop old {"ms":1606,"n":249,"info":null,"css":[1280,574]}
CHECK desktop old solid 1 1062x476 115.6 115.6 99.3 9.8 984 754142
CHECK desktop old solid 0 2112x947 295.9 295.9 257.3 37.1 1135 2386072
CHECK desktop old partial 1 1062x476 90.7 90.7 80.9 9.2 1785 757694
CHECK desktop old partial 0 2112x947 240.4 240.4 199.7 39.7 1982 2389716
CHECK desktop old half 1 1062x476 74.2 74.2 64.8 9 1855 758000
CHECK desktop old half 0 2112x947 194.7 194.7 157.7 36.4 2056 2390030
CHECK desktop old cross 1 1062x476 40.7 40.7 37.6 2.7 311 368140
CHECK desktop old cross 0 2112x947 135.1 135.1 121.1 17 348 1094692
CHECK desktop old explode 1 1062x476 77.7 77.7 69.9 6.1 984 754142
CHECK desktop old explode 0 2112x947 196.3 196.3 169.7 26.8 1135 2386072
CHECK desktop old frame 1 1062x476 7.5 7.5 3.8 2.9 19 15768
CHECK desktop old frame 0 2112x947 34.5 34.5 14.3 19.4 19 15768
MOTION desktop old orbit 119.9
MOTION desktop old zoom 123
MOTION desktop old pan 121.5
MOTION desktop old section 124.9
MOTION desktop old separate 80.5
START desktop cpu {"ms":749,"n":249,"info":{"failed":"CPU selected","soft":false,"active":false},"css":[1280,574]}
CHECK desktop cpu solid 1 1280x574 59 59 50.1 7.9 982 768972
CHECK desktop cpu solid 0 2112x947 183.4 183.4 114.1 59.3 1133 2457774
CHECK desktop cpu partial 1 1062x476 81.5 81.5 71.9 9 1779 772776
CHECK desktop cpu partial 0 2112x947 211.4 211.4 166.8 43.9 1976 2461670
CHECK desktop cpu half 1 1062x476 53.4 53.4 47.6 5.4 1849 773082
CHECK desktop cpu half 0 2112x947 184.3 184.3 142.7 40.7 2050 2461984
CHECK desktop cpu cross 1 1062x476 31.9 31.9 29.7 1.8 309 381644
CHECK desktop cpu cross 0 2112x947 128.9 128.9 107.3 19 346 1137092
CHECK desktop cpu explode 1 1280x574 81.8 81.8 67.6 12.3 982 768972
CHECK desktop cpu explode 0 2112x947 135.4 135.4 103.9 30.2 1133 2457774
CHECK desktop cpu frame 1 1062x476 13.6 13.6 7.2 3.4 19 34304
CHECK desktop cpu frame 0 2112x947 37 37 13.4 22.6 19 34304
MOTION desktop cpu orbit 85.7
MOTION desktop cpu zoom 93.4
MOTION desktop cpu pan 87.6
MOTION desktop cpu section 89.7
MOTION desktop cpu separate 79.4
START desktop gpu {"ms":1580,"n":249,"info":{"resize":true,"w":2496,"h":1119,"draws":1976,"triangles":2461670,"quality":1,"frames":1,"memory":26613200,"failed":"","soft":true,"active":true},"css":[1280,574]}
CHECK desktop gpu solid 1 1728x774 362.1 8.2 0 0 982 768972
CHECK desktop gpu solid 0 2496x1119 899.9 12.8 0 0 1133 2457774
CHECK desktop gpu partial 1 1728x774 375.4 11.1 0 0 1779 772776
CHECK desktop gpu partial 0 2496x1119 924.3 11.3 0 0 1976 2461670
CHECK desktop gpu half 1 1728x774 371.8 17.4 0 0 1849 773082
CHECK desktop gpu half 0 2496x1119 913.9 11.8 0 0 2050 2461984
CHECK desktop gpu cross 1 1728x774 183.6 7.7 0 0 309 381644
CHECK desktop gpu cross 0 2496x1119 411.5 3.9 0 0 346 1137092
CHECK desktop gpu explode 1 1728x774 249.7 9.9 0 0 982 768972
CHECK desktop gpu explode 0 2496x1119 621.8 11.3 0 0 1133 2457774
CHECK desktop gpu ghost 1 1728x774 335.9 11.3 0 0 982 768972
CHECK desktop gpu ghost 0 2496x1119 854.3 11.5 0 0 1133 2457774
CHECK desktop gpu frame 1 1728x774 73.5 1.6 0 0 19 34304
CHECK desktop gpu frame 0 2496x1119 124.8 1 0 0 19 34304
MOTION desktop gpu orbit 321.3
MOTION desktop gpu zoom 366.4
MOTION desktop gpu pan 349.5
MOTION desktop gpu section 359
MOTION desktop gpu separate 257.5
REPORT [["solid","all",105724,105720,0.99987,0.99929,0.99904,8,0],["partial","all",97326,97323,0.99972,0.99732,0.99667,8,0],["half","all",89546,89546,0.99971,0.99653,0.99542,8,0],["explode","all",60678,60682,0.9996,0.99847,0.99782,8,0],["cross","all",20981,20979,0.99981,0.98179,0.98027,8,0],["solid","all",105724,105720,0.99987,0.99918,0.99892,8,0],["solid","all",97668,97667,0.99976,0.99924,0.99897,8,0],["partial","module",46775,46773,0.9997,0.99944,0.99925,8,0],["solid","blade",28829,28831,0.99965,1,1,8,0],["solid","part",30142,30130,0.99907,1,0.9998,8,0]]
DONE context loss, CPU pick restored
START phone old {"ms":550,"n":249,"info":null,"css":[390,579]}
CHECK phone old solid 1 475x706 85.6 85.6 82.8 3.9 984 754142
CHECK phone old solid 0 975x1447 174.3 174.3 157.9 15.9 1135 2386072
CHECK phone old partial 1 475x706 61 61 56.7 3.8 1785 757694
MOTION phone old orbit 49.5
MOTION phone old zoom 60.2
MOTION phone old pan 63.5
MOTION phone old section 59
MOTION phone old separate 46
START phone cpu {"ms":597,"n":249,"info":{"failed":"CPU selected","soft":false,"active":false},"css":[390,579]}
CHECK phone cpu solid 1 546x810 59.8 59.8 53.2 5.2 982 768972
CHECK phone cpu solid 0 975x1447 82 82 59.8 22.8 1133 2457774
CHECK phone cpu partial 1 475x706 61.3 61.3 56.7 4 1779 772776
MOTION phone cpu orbit 52.8
MOTION phone cpu zoom 43.9
MOTION phone cpu pan 54.9
MOTION phone cpu section 59.2
MOTION phone cpu separate 42.7
START phone gpu {"ms":1190,"n":249,"info":{"resize":true,"w":1170,"h":1737,"draws":1976,"triangles":2461670,"quality":1,"frames":1,"memory":26613200,"failed":"","soft":true,"active":true},"css":[390,579]}
CHECK phone gpu solid 1 780x1158 247.5 10.6 0 0 982 768972
CHECK phone gpu solid 0 1170x1737 636.8 8.2 0 0 1133 2457774
CHECK phone gpu partial 1 780x1158 238.3 8.4 0 0 1779 772776
MOTION phone gpu orbit 223.7
MOTION phone gpu zoom 245.6
MOTION phone gpu pan 226.4
MOTION phone gpu section 232.1
MOTION phone gpu separate 185.8
TAP [ 'fanrow', 20, 'all', true ]
START tablet old {"ms":709,"n":249,"info":null,"css":[1024,1032]}
CHECK tablet old solid 1 833x839 131.9 131.9 119.9 10.8 984 754142
CHECK tablet old solid 0 1776x1790 362.9 362.9 312.5 49.4 1135 2386072
CHECK tablet old partial 1 833x839 70.9 70.9 64.5 6.3 1785 757694
START tablet cpu {"ms":766,"n":249,"info":{"failed":"CPU selected","soft":false,"active":false},"css":[1024,1032]}
CHECK tablet cpu solid 1 955x962 83.8 83.8 67 15.2 982 768972
CHECK tablet cpu solid 0 1776x1790 172.2 172.2 108.8 61.8 1133 2457774
CHECK tablet cpu partial 1 833x839 87.8 87.8 76.3 8.6 1779 772776
START tablet gpu {"ms":1744,"n":249,"info":{"resize":true,"w":2113,"h":2129,"draws":1976,"triangles":2461670,"quality":1,"frames":1,"memory":26613200,"failed":"","soft":true,"active":true},"css":[1024,1032]}
CHECK tablet gpu solid 1 1543x1555 475.4 13.8 0 0 982 768972
CHECK tablet gpu solid 0 2113x2129 1099.6 13.5 0 0 1133 2457774
CHECK tablet gpu partial 1 1543x1555 455.2 11.6 0 0 1779 772776
START large old {"ms":1942,"n":249,"info":null,"css":[1920,734]}
CHECK large old solid 1 1353x517 111.3 111.3 104.5 6.1 984 754142
CHECK large old solid 0 2884x1102 341.7 341.7 292.4 48.1 1135 2386072
CHECK large old partial 1 1353x517 96.1 96.1 85.3 10.5 1785 757694
START large cpu {"ms":852,"n":249,"info":{"failed":"CPU selected","soft":false,"active":false},"css":[1920,734]}
CHECK large cpu solid 1 1551x593 64 64 54.4 8.8 982 768972
CHECK large cpu solid 0 2884x1102 261.4 261.4 150 107 1133 2457774
CHECK large cpu partial 1 1353x517 122.2 122.2 110.4 11.8 1779 772776
START large gpu {"ms":1908,"n":249,"info":{"resize":true,"w":3430,"h":1311,"draws":1976,"triangles":2461670,"quality":1,"frames":1,"memory":26613200,"failed":"","soft":true,"active":true},"css":[1920,734]}
CHECK large gpu solid 1 2505x957 466.1 8.5 0 0 982 768972
CHECK large gpu solid 0 3430x1311 1113.8 9.1 0 0 1133 2457774
CHECK large gpu partial 1 2505x957 473.5 13 0 0 1779 772776
AUTO {"failed":"Software adapter","soft":true,"active":false}
ROUTE envelope/section [null,"section",true]
ROUTE envelope/rim [null,"rim",true]
ROUTE envelope/gap [null,"gap",true]
ROUTE mro/frame-flow/half ["frame-flow",null,true]
ROUTE mro/aft-flange/half ["aft-flange",null,true]
DONE comparison, routes and switch [ true, true, 493219 ]
```
## 默认局部剖视图，保留标签，实际指针拖动

[运行 50205147100](https://github.com/liujianan055-creator/Jonas/actions/runs/50205147100) 在同一浏览器按旧、新、新、旧次序执行各 20 步的鼠标拖动。脚本 render-drag.cjs，公开仓为 tests/renderer/drag.cjs。每次忽略前三个运动帧，保留 34 个有效帧。两条路径使用 WASM 和相同交互画布。手机和平板为模拟视口，使用浏览器指针输入。DRAG 依次为设备、版本、视图与标签及 CSS 画幅、样本数、画布像素、paint 中位数与 P90、相邻绘制完成间隔中位数与 P90、两次最后运动帧到高清绘制完成时长。均以 ms 计。完成间隔包括输入调度与合成等待的影响，不能代表屏幕实际呈现间隔。与关闭标签、逐帧指定相机的 CHECK 视角序列不同。

```text
DRAG desktop old ["partial",true,1280,574] 34 1062x476 73.3 78 104 108.3 307.5/321.3
DRAG desktop cpu ["partial",true,1280,574] 34 1062x476 48.2 60.4 74.5 87.6 233.4/232.7
DRAG phone old ["partial",true,390,579] 34 475x706 59.6 65.2 75 79.5 261.4/262.0
DRAG phone cpu ["partial",true,390,579] 34 475x706 52.3 53.6 66.6 68.6 176.3/178.7
DRAG tablet old ["partial",true,1024,1032] 34 833x839 113.8 119.3 150.4 155.2 451.0/453.8
DRAG tablet cpu ["partial",true,1024,1032] 34 833x839 64.8 80.8 100.4 118.8 289.9/288.2
DRAG large old ["partial",true,1920,734] 34 1353x517 77.8 82.8 119.4 124.6 366.2/344.4
DRAG large cpu ["partial",true,1920,734] 34 1353x517 60.1 69.4 101.7 112 347.4/342.7
```
