# INDEX 42

[**Build your stack · 打开搭配器**](https://ianhuxx.github.io/index42/)　 ·　 [Seven cups · 七盒入门款](https://ianhuxx.github.io/index42/#seven)　 ·　 [Fit test · 接口试片](https://ianhuxx.github.io/index42/#fit)　 ·　 [中文使用说明](#快速上手)　 ·　 [Personal use terms](LICENSE.md)

Stackable desktop storage with a quarter-turn dial, interchangeable drawers and removable dividers. Choose a stack, open a drawer in the preview and arrange the inside before downloading the parts. The selector runs locally in English or Simplified Chinese.

<p align="center"><img alt="Assembly preview with a narrow drawer open above the deep base drawer" src="assets/stack.png" width="530"></p>

## Connect two or three cases

[**Three cases in a row**](https://ianhuxx.github.io/index42/#three) · [**Two columns with two layers**](https://ianhuxx.github.io/index42/#two) · [**Bridge fit test**](https://ianhuxx.github.io/index42/#joinfit)

Choose **Add column** to add or duplicate a tower. Change its width, modules, tops and inserts independently. Drag the model to rotate it and tap a drawer to edit it. **How it connects** shows your exact arrangement viewed from above and from behind. Download only the connectors there if you already have the cases.

| Joint | Part and placement |
|---|---|
| Two cases across the desk | At each seam set one Bridge near the front and one near the rear, pegs up. Lower both cases onto the paired pegs. |
| Outside corners | Add one EndPad at each outside corner. All four corners and bridges raise the cases 2.4 mm. |
| Two layers | Seat the underside sockets on the locating posts. Insert rear keys at the marked seams. One TwinKey replaces two individual keys where four corners meet. |
| Uncovered tops of equal height | Slip two TopTies over the adjacent post pairs. Remove them before placing another layer or tray. |

The bottom bridges locate the cases side to side. They let you lift an empty case off the desk vertically. Never carry a joined row as a unit. The [assembly notes](extension/bridges/README.md) include the original socket dimensions and print counts. The small JoinFit plate uses about 4.6 g. Begin with that sample.

## Fronts and labels

Choose a quarter-turn dial, a scalloped pull or a finger slot for each drawer. The two latch-free choices fit existing drawer dovetails. Find individual replacements in **Parts library → Fronts**. For the top, choose an uncovered rim, 16 mm tray or 34 mm open caddy. The caddy uses the shallow tray inserts.

The full build ZIP contains an illustrated **Assembly.html** and one or more SVG sticker sheets. Label positions correspond to the letters used in the assembly drawing. Numbers count up from the bottom. L and R refer to the left and right side as seen from the front. Set actual size on A4 adhesive paper, check the 50 mm reference, cut along the outlines and apply. Leave the text empty for handwritten labels. The 16 mm tray uses a sticker on a flat face.

| Label area | Narrow sticker | Wide sticker |
|---|---:|---:|
| Dial | 23 × 6 mm | 44 × 6 mm |
| Finger slot, scallop or caddy | 24 × 10 mm | 46 × 10 mm |
| Top box | 35 × 6 mm | 46 × 6 mm |
| Shallow tray | 24 × 6 mm | 46 × 6 mm |

## First build

1. Go to **Parts library → Test parts → 00_Fit**. Print this interface test first. The 11 pieces use about 31 g of PETG according to the reference slice.
2. Choose **Builder → Presets → Seven removable cups** for a shallow drawer with a pencil compartment. This combination is packed onto four A1 plates, estimated at 609 g and 21 h 37 min. For a taller stack, try **Studio desk**. Use the arrows to reorder layers. Two narrow modules can sit side by side with different interiors.
3. Pick **Choose** for a full insert, **Mix removable cups** for independent boxes, or **Design your own** to draw divisions at millimetre offsets. Click an installed cup to add a liner or interlocking dividers.
4. Select **Get print files**. Use the 3MF projects **or** the STL files. Print the quantities in `PRINT-LIST.csv`. The ZIP stores each unique file once. `START.txt` records the bottom-to-top order and cup positions, and `INDEX42-layout.json` reopens the stack from Presets.

## What fits

| Module | Nominal width | Insert heights | Removable cup grid |
|---|---:|---|---|
| S44 / S64 | 110 mm | 30 / up to 50 mm | 2 × 4 |
| W44 / W64 / W88 | 220 mm | 30 / up to 50 / up to 74 mm | 4 × 4 with optional pencil cup |
| S / W top box | 110 / 220 mm | 56 mm | Full insert |
| S / W top tray | 110 / 220 mm | 10 mm | Full insert |

There are **253** full layouts across six families and **17** dividers for nine removable cup types. Adjustable sets use three blades in seven pairs of tracks. Floorless dividers leave small edge gaps. For beads or tiny components, use a solid liner. The custom editor supports up to 64 rectangular compartments, a 10 mm minimum pitch and 1.6 mm walls and floor.

See the [insert dimensions and assembly notes](inserts/README.md). The preview is illustrative. Measurements and print geometry are in millimetres. INDEX 42 has its own interfaces and makes no claim of compatibility with other storage systems.

## Print settings and limits

Open a prepared 3MF as a project in Bambu Studio. Check the printer, plate and material before you slice. Reference configuration uses a Bambu Lab A1, 0.4 mm nozzle, generic PETG, textured PEI, 0.20 mm layers, three walls and 15% gyroid, with supports and brim off. **Custom 3MF exports contain geometry only.** Set a profile and slice them yourself. The time and weight estimates exclude custom parts and manual work. No machine G-code is included.

These are digitally checked prototypes. Physical fit, load capacity and durability remain untested. Keep heavier items low, use short stacks on a level desk, open one drawer at a time and support it by hand. Do not carry a loaded tower by the keys or dials. The editor's layer limit is not a stability rating.

## 快速上手

[三盒并排](https://ianhuxx.github.io/index42/#three) · [双列双层](https://ianhuxx.github.io/index42/#two) · [横向连接试片](https://ianhuxx.github.io/index42/#joinfit)

点「并排加一列」可独立设置每一列的宽度、层数和顶部。用鼠标或手指拖动模型旋转，点抽屉选择面板。打开「柜体怎么连接」查看当前组合的底面定位图和后视图，已打印旧柜的人可以只下载连接件。

每条底缝前后各一块双柱连板，整排最外四角各一枚等高脚垫。上下层靠定位柱和后插键连接，四角相接的层缝用一枚双键代替两枚单键。只有等高且定位柱外露的接缝使用前后两片顶扣。底部可向上拆卸，请勿提起整排搬运。

弧口和指孔两种无锁面板沿用原燕尾接口，可在「零件库 → 面板」单独下载。左右窄抽可选不同面板。34 mm 敞口盒放最上层，兼容原顶盘分隔。输入标签后下载贴纸排版，按 A4 原尺寸打印并核对 50 mm 标线。整套 ZIP 同时附带装配图和标签。

1. 打开「零件库 → 试装件 → 00_Fit」，先试打 11 个接口样件，参考切片约 31 克 PETG。
2. 在「搭配器 → 预设方案」选择「七只独立小盒」或「工作室四抽柜」。七盒款已合并排成四盘，预计约 609 克、21 小时 37 分钟。点抽屉切换层，双抽屉可以左右分别配置。
3. 选「拼独立小盒」后，先选小盒尺寸，再点网格放置左后角。点已放入的盒子，可以加带底内衬或交叉插片。宽抽屉最右侧可加笔盒。也可以直接选整盘分格，或用「自己设计」合并格子、按毫米切分。
4. 选择「下载打印文件」。按清单数量打印，STL 和 3MF 两种格式任选其一。完整套件附带装配顺序和可再次导入的配置文件。

预设 3MF 已按拓竹 A1、0.4 mm 喷嘴和 PETG 做过数字切片验证。自定义 3MF 仅含几何模型，需自行选参数。所有项目打印前均需重新切片。暂未验证实物配合与承重。建议从单层试起，逐层加高，每次只打开一只抽屉并用手托稳。

## Local copy and verification

The site is plain HTML, CSS and JavaScript. No package install or API key is required. Serve the repository root over HTTP for the multi-file version. Open the standalone HTML directly in a current browser supporting raw DEFLATE streams.

```sh
python3 -m http.server 8000
```

To create the portable edition and run the digital checks, use Python 3 and Node.js 22 or newer.

```sh
python3 tools/build.py --offline INDEX42_Studio.html
python3 inserts/audit.py
node tests/custom.cjs
node tests/preview.cjs
node tests/selector.cjs
node tests/selector.cjs INDEX42_Studio.html
```

The builder restores missing source STL and 3MF files from the download packs, preserves local inputs and rebuilds the catalog. The selector test uses a DOM stub, exercises the editor and ZIP export, and checks 1,200 arrangements and all 734 model files. New items include [connection checks](extension/bridges/fits.json), [front fit checks](extension/fronts/fit.json) and [short-span label bridges](extension/fronts/bridges.json). See the [core CAD notes](base/Source/README.txt), [drawer tests](base/Verification/), [cup fit report](tests/cup-grid.json), [custom samples](tests/custom-results.json) and [single-cup slice results](singles/stats.json). CAD regeneration and mesh tests have separate Python dependencies.

## Use

Free to download, customize and print for personal use. Commercial use and resale are not authorized. 允许免费下载、自定义和个人打印，暂不授权商用或转售。See [LICENSE.md](LICENSE.md). Figtree is provided under the [SIL Open Font License](OFL.txt).
