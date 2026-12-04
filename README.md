# 落槌 · 商品房竞拍系统（前端 / 桌面端）

软件工程课程小组作业。后端仓库：[wby212/auction-rjgc](https://github.com/wby212/auction-rjgc)。

## 目录

| 目录 | 内容 |
| --- | --- |
| `frontend/` | 网页端：纯 HTML/CSS/JS，`server.mjs` 提供静态文件并把 `/api/*` 代理到后端 |
| `desktop/` | Electron 桌面客户端：无边框窗口、双主题、缩放设置 |
| `launcher/` | 双击启动器（C#，编译为 exe） |
| `installer/` | NSIS 打包脚本 |
| `db/` | 建库脚本、演示数据与迁移脚本 |

## 运行

先启动后端（默认 `http://localhost:8051`，见后端仓库 README）。

网页端：

```bash
cd frontend
npm start          # http://localhost:8052
```

桌面端：

```bash
cd desktop
npm install
npm start
```

演示账号：`buyer_a`、`seller_demo`、`reviewer_demo`，密码均为 `demo-password`。

## 安装包

[Releases](https://github.com/PANI-00/auction-rjgc-client/releases) 中的 `LotAuction-Setup-1.0.0.exe` 已内置 JRE、MySQL 和后端，安装后无需额外环境即可运行。

## 打包

- `build-launcher.ps1`：用 .NET Framework 的 `csc.exe` 编译启动器
- `build-installer.ps1`：打包后端 jar、精简 JRE、便携 MySQL、Electron 与 NSIS 安装包

打包依赖 `release-runtime/`（JRE / MySQL / backend.jar），体积较大，未随仓库提供。
