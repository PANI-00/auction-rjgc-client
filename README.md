# 落槌 · 商品房竞拍系统（Web / Electron）

软件工程课程小组作业。后端仓库：[wby212/auction-rjgc](https://github.com/wby212/auction-rjgc)。

## 目录

| 目录 | 内容 |
| --- | --- |
| `web/` | React + Vite 网页端（当前主前端），开发期代理 `/api` 与 `/uploads` 到后端 |
| `desktop/` | Electron 桌面客户端：无边框窗口、顶栏拖拽、缩放与主题设置、`lot://` 协议 |
| `frontend/` | 早期 HTML/CSS/JS 原型（保留作视觉参考，桌面端不再加载） |
| `launcher/` | 双击启动器（C#，编译为 exe） |
| `installer/` | NSIS 打包脚本 |
| `db/` | `demo-data.sql` 演示数据；建表与迁移脚本以后端 `wby212/auction-rjgc` 的 `db/` 为准，打包时自动同步 |
| `docs/` | 设计、接口与阶段任务文档 |

## 环境

- Node.js 20+（开发使用 Node 24）
- 后端默认监听 `http://localhost:8051`（启动方式见后端仓库 README）
- 演示账号：`buyer_a`、`seller_demo`、`reviewer_demo`，密码均为 `demo-password`

## 网页端

```bash
cd web
npm install
npm run dev        # http://localhost:5173
```

开发服务器会把 `/api` 和 `/uploads` 代理到 `http://localhost:8051`，并透传 `JSESSIONID` Cookie；前端不把 token 存入 `localStorage`。

构建与校验：

```bash
cd web
npm run typecheck
npm test
npm run build      # 产物在 web/dist
```

## 当前交付版本

- 版本：`1.3.0`（tag `v1.3.0`）
- 安装包 `LotAuction-Setup-1.3.0.exe` 对应提交：前端 `9166cea`，后端 `wby212/auction-rjgc` `b64ef29`
- 安装包 SHA256：`ACF211047061DE5FDD82BA13DB195448D08707D061E662BFAB2EEFBD207D8BBE`

## 最终交付

- 安装包：`release\LotAuction-Setup-1.3.0.exe`
- 启动器：`落槌.exe`（放在仓库根目录，双击启动 MySQL / 后端 / Electron）
- Web 产物：`web/dist/`
- 后端 jar：`release-runtime/backend.jar`

安装包校验值见 `release\SHA256.txt`，完整逐项结果见 `docs/FINAL_CHECKLIST.md`。

## 桌面端

```bash
cd desktop
npm install
npm start
```

`npm start` 会先通过 `prestart` 执行 `npm --prefix ../web run build`，再由 Electron 通过 `lot://app/` 加载 `web/dist`。开发模式后端地址为 `http://127.0.0.1:8051`；安装版使用内置运行时，后端端口为 `18051`、MySQL 端口为 `33306`。

也可以直接双击仓库根目录的 `落槌.exe`：会启动 `release-runtime` 里的 MySQL 与后端，再打开 Electron。旧 `frontend/prototypes` 不再参与桌面端启动。

保留能力：

- 无系统边框窗口与自绘最小化 / 最大化 / 关闭
- 顶栏 `drag-region` / `no-drag` 拖拽
- 缩放比例、A/B 主题、减少动效设置
- `lot://` 协议、`/api` 与 `/uploads` 主进程代理
- 本机图片缓存清理

## 安装包

```bash
cd desktop
npm run dist
```

`build-installer.ps1` 会把 `web/dist` 复制到安装包内的 `resources/web`，并打包后端 jar、精简 JRE、便携 MySQL 与 NSIS 安装器。打包依赖 `release-runtime/`（JRE / MySQL / backend.jar），体积较大，未随仓库提供。

## 已知限制

- 房源封面之外的 2–6 张图片只保存在本机 `localStorage`（key 为 `lot.images.<listingId>`），换设备或清缓存后不可见；UI 已标注「其余图片仅本机可见」。
- 后端暂未提供 `bidCount`，出价次数由前端按出价记录推导。
- 后端暂未提供 `/api/me/purchases`；“我买到的”通过场次列表取 SOLD、再并发拉取详情并按成交人过滤，详情请求并发上限为 4。
- 开发模式上传图片写入 `.local/uploads`；安装版写入 Electron `userData/uploads`。`/api/uploads` 由桌面端主进程或前端开发代理处理，不经过后端。
- 后端 main 已接入 Redis 搜索旁路缓存，但安装包不内置 Redis：桌面端默认以 `AUCTION_SEARCH_CACHE_ENABLED=false` 启动后端（回源 MySQL）；本机有 Redis 时可设置该环境变量为 `true` 开启。
- 前端最低可报价、加价步长为预校验，最终以服务端校验为准；后端调整规则时需同步前端 `lib/bidding.ts`。
- GUI 动效与真实设备上的窗口拖拽手感未逐项在真机验收；已通过 Electron 冒烟测试与安装版截图验证基本可用。

## 视觉工具

`web/tools/visual/serve.mjs` 是本地静态服 + 假数据 API，仅用于截图与设计审阅，不进入生产构建，也不被业务代码引用。

```bash
cd web
npm run build
node tools/visual/serve.mjs 5199
```
