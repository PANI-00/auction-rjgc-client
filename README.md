# 落槌 · 商品房竞拍系统（前端 / 桌面端）

软件工程课程小组作业。后端仓库：[wby212/auction-rjgc](https://github.com/wby212/auction-rjgc)。

本仓库包含网页端、Electron 桌面端和 Windows 安装包构建脚本。安装包已内置 JRE、MySQL 与后端，Windows x64 电脑无需额外环境即可运行。

## 目录

| 目录 | 内容 |
| --- | --- |
| `frontend/` | 网页端（原生 HTML/CSS/JS），`server.mjs` 提供页面并把 `/api/*` 代理到后端 |
| `desktop/` | Electron 桌面端：无边框窗口、双主题、设置、窗口控制 |
| `installer/` | NSIS 安装包脚本 |
| `launcher/` | 本地一键启动器（C# 源码） |
| `db/` | 建库、演示数据与迁移脚本 |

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

[Releases](https://github.com/PANI-00/auction-rjgc-client/releases) 中的 `LotAuction-Setup-1.0.0.exe` 已内置运行环境，安装后直接启动。默认安装到 `%LOCALAPPDATA%\Programs\LotAuction`；安装目录请保持英文路径，首次启动会初始化数据库。

## 构建

- `build-installer.ps1`：重新打包后端 jar、JRE、便携 MySQL、Electron 和 NSIS 安装包
- `build-launcher.ps1`：编译本地一键启动器

构建时把后端仓库克隆为同级目录 `auction-rjgc`，并先应用上面的补丁。构建依赖 `release-runtime/`（JRE、MySQL、backend.jar），体积较大，未随仓库提供。

## 后端配合

联调所需的少量后端改动见 `backend-integration.patch`，在后端仓库根目录执行：

```bash
git apply ../auction-rjgc-client/backend-integration.patch
```

安装包中已经包含这些改动。
