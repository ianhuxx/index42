# Joining cases side by side · 横向拼接

A pair of small bridge feet locates two neighbouring cases on the desk. The original shells stay unchanged. The weight of the cases holds the parts together. Lift an empty case upward to separate it.

## Check the fit first

Print **JoinFit** with the same material and settings you plan to use for the case. Stand the bridge on its broad flat face. Lower the two short sections of the S44 frame onto the pegs, with the tall outer walls facing each other at the centre seam. Both sections should settle flat and leave a small gap between them. Check the socket roofs for sagging strands and the lower edges for first-layer bulges. Stop if a piece binds.

## Single-plate kits

Choose one kit for the entire bottom row. Count individual cases, so two narrow cases placed together count as two. Use a **Top** kit only if all adjacent tops are level and have exposed posts. Vertical stacking keys are separate.

| Kit | Cases | Bridges | End pads | Top ties |
|---|---:|---:|---:|---:|
| Link2 | 2 | 2 | 4 | 0 |
| Link2Top | 2 | 2 | 4 | 2 |
| Link3 | 3 | 4 | 4 | 0 |
| Link3Top | 3 | 4 | 4 | 4 |

## Separate plates and assembly

Use individual plates for a longer row or replacement parts. Skip the parts already included in your kit.

| Plate | Contents | How many plates to print |
|---|---|---|
| BridgePair | 2 × Bridge | One per joint between neighbours at desk level |
| EndPads | 4 × EndPad | One per continuous row |
| TopTies | 2 × TopTie | Optional, one per joint between exposed tops at equal height |
| TwinJoin | 1 × TwinKey | One per four-way rear junction if needed |
| RearJoin | 1 × Key | One per ordinary rear seam if needed |
| JoinFit | Bridge, JoinLeft and JoinRight | One trial plate |

1. Align the rear edges. The narrow and wide bodies use pitches of 110 and 220 mm. A nominal 0.6 mm gap separates the side walls.
2. Rest two bridges flat on the desk across each joint. Point the pegs upward and the long axes from front to rear. The front peg pair sits 38 mm back from the nominal front plane, the rear pair 145 mm back. Lower the cases onto the bridges. Fit two matching single-peg pads at each far end so that all cases stand 2.4 mm above the desk. Leave the central underside sockets of a wide case empty.
3. Stack more layers using their existing posts and matching sockets. Slide a Key forward from the rear at each matching seam. Where four half-sockets meet at the same height between adjacent towers, replace the two neighbouring Keys with one TwinKey. Existing case plates may already include the needed keys.
4. Two TopTies can slide over adjacent pairs of exposed posts at the same top elevation. Each tie rises 3.2 mm above the flat rim. A top tray has no posts. Remove ties before adding any layer or tray.

For example, a single **Link3Top** plate replaces two **BridgePair** plates, one **EndPads** plate and two **TopTies** plates. These desk fittings allow upward separation. Move the cases individually and support an extended drawer.

## 安装方法

先打 **JoinFit**。桥板平面朝下，两个试样外侧的高壁在中缝相对，分别落在两个定位柱上。检查两边能否平稳落到底，若卡住先检查孔顶垂丝和底边溢料。

按最底层独立柜体计数，两柜并排选 **Link2**，三柜并排选 **Link3**。若全部柜顶同高且有裸露定位柱，可选配顶扣的 **Link2Top** 或 **Link3Top**。整套只需一盘，无需重复打印下方的散件。层间插键另计。

如需单独配件，每道底缝配一盘 **BridgePair**，每排最外两端合计配一盘 **EndPads**。双柱朝上，长边沿前后方向。对齐各柜背面，底部统一抬高 2.4 mm。宽柜底面中央的孔位留空。三柜并排需要两盘桥板和一盘端垫。

上下叠放时从背面推入单键。左右两柜层间接缝同高、四个半槽对齐时，可用一个双联键替代相邻两个单键。若顶部同高且两边都有裸露的定位柱，可在前后各套一个顶扣。加层或装顶盘前先取下顶扣。托盘顶面没有定位柱。底桥靠自重定位，搬动时按单柜分开取下。

## Verification

The geometry uses 4.6 × 14.4 mm pegs in 5.4 × 15.2 mm sockets and 5.2 × 14.8 mm tie slots around 4.4 × 14 mm posts. The nominal peg engagement is 2.55 mm. The bearing plane contacts the base directly. The pairs and triples in [fits.json](fits.json) cover the listed body styles. [stats.json](stats.json) records the A1 PETG project checks. All checks are digital. Friction, flatness and strength require a printed trial.

Run `python3 extension/bridges/generate.py OUTPUT` from the project root with the CAD dependencies listed in [the base notes](../../base/Source/README.txt). This produces geometry-only plates, five new STL files, placements and fit checks. The original Key and TwinKey remain in the base parts library.
