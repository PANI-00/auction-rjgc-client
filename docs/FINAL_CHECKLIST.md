# 最终交付检查表

> 工作目录：`D:\projecthub\auction-rjgc-client`。未提交 git；未修改后端业务代码（仅重新构建 jar，`sellerName` 已存在）。

## 1. 交付物与 SHA256

| 交付物 | 绝对路径 | SHA256 |
| --- | --- | --- |
| 安装包 | `D:\projecthub\auction-rjgc-client\release\LotAuction-Setup-1.0.0.exe` | `95ABED3789E80C451296617C69AD75AF9A99B320447518F5FCE5F4124DECF5F1` |
| 启动器 | `D:\projecthub\auction-rjgc-client\落槌.exe` | `64FAE25F3E3B488E9E15976E118CB9ABC3BF3A734AD0FE651916C2BCAE0A36A3` |
| Web 产物入口 | `D:\projecthub\auction-rjgc-client\web\dist\index.html` | `183466834F4AAC7461A531D37D609A267989B7E4B415B5EB1E8A9FFE4800AD79` |
| Web 产物 JS | `D:\projecthub\auction-rjgc-client\web\dist\assets\index-Bjz-TN6x.js` | `1C9C3E1DB6E916648F0C39E41530A8314D20486D39354C1344775FF39E293F6B` |
| Web 产物 CSS | `D:\projecthub\auction-rjgc-client\web\dist\assets\index-CTd90AoC.css` | `B9DB97F98CFC0893DEA377C931537CC0D6359EBA23CF9E8D6686591DBD891EF8` |
| 后端 jar | `D:\projecthub\auction-rjgc-client\release-runtime\backend.jar` | `A3D6275E3D792F18C1DDCB577A82F5EF0495D84E101FEC5F329127DBE4C35149` |
| 安装包内后端 jar | `D:\projecthub\auction-rjgc-client\release\win-unpacked\resources\backend\backend.jar` | `A3D6275E3D792F18C1DDCB577A82F5EF0495D84E101FEC5F329127DBE4C35149` |

`release\SHA256.txt` 已由 `build-installer.ps1` 自动更新。

## 2. 步骤 1–7 结果

### 步骤 1 · 前端自检：通过

- `cd web && npm install`：up to date
- `npm run typecheck`：通过
- `npm test`：32 个测试文件，**149 tests passed**
- `npm run build`：通过
- `theme-parity` 本次未复现偶发失败；未删除断言

### 步骤 2 · 后端 jar 重建：通过

- 离线 `.\mvnw.cmd -o -q package -DskipTests` 失败：缺少离线 `maven-surefire-plugin:3.5.6`
- 去掉 `-o` 并使用 `.local\maven-settings.xml`（阿里云镜像）后成功
- 旧 jar 备份：`D:\projecthub\auction-rjgc\release-runtime\backend.jar.bak`
- 新 jar 已覆盖后端仓库与客户端 `release-runtime\backend.jar`
- `javap` 确认 `AuctionController$AuctionDetail` 含 `sellerName`
- 真实接口 `GET /api/auctions/103` 返回 `sellerName: "seller_demo"`

### 步骤 3 · 真实后端回归：通过

- MySQL 3306 已有数据，未重新初始化、未删除数据
- 新 jar 启动在 `127.0.0.1:8051`
- `GET /api/session` 未登录返回 401 + JSON
- 前端 preview/代理下 `GET /api/auctions` 可访问

### 步骤 4 · 八条回归场景：见第 3 节

### 步骤 5 · 启动器与安装包：通过

- `build-launcher.ps1`：生成 `D:\projecthub\auction-rjgc-client\落槌.exe`
- `build-installer.ps1`：生成安装包并写入 `release\SHA256.txt`
- `release\win-unpacked\resources\web\index.html` 存在
- `resources\backend\backend.jar` 的 SHA256 与步骤 2 产物一致
- 打包过程中 MySQL / JRE / Electron / NSIS 工具均存在；未替换工具

### 步骤 6 · 安装包验证：通过（自动断言有 1 处选择器误报）

- 静默安装到 `release\verification\install3` 成功
- 启动安装版后：33306、18051、Electron 窗口均出现
- 首次启动初始化数据库并写入演示数据
- 登录页截图：`release\verification\final-installer-login.png`
- 登录后截图：`release\verification\final-installer-catalog.png`
- 详情页截图：`release\verification\final-installer-detail-before-bid.png`
- 出价后截图：`release\verification\final-installer-detail-after-bid.png`
- 通过 UI 对 LOT 101 出价 `¥1,250,000`，API 复核 `currentPrice=1250000`、`leader.userId=1`
- 自动断言中 `8b/8d` 使用了错误的 `.detail-media` 选择器，导致 JSON 记录为 FAIL；截图与 API 人工核对实际通过
- 追加 `release\win-unpacked` 便携副本复核：`portable-final-check.json` 显示登录页、目录 5 张 `/assets/img/*` 图片均 `naturalWidth=1400`、`.theme-switch` 为 `display:none`、`.card-key-hint` 不存在
- 安装版进程已关闭，三个测试安装目录均已执行 `/S` 卸载；`release/verification/appdata*` 测试数据保留未删

### 步骤 7 · 文档：通过

- 根 `README.md` 已更新运行 / 构建 / 打包 / 账号 / 已知限制 / 最终交付
- 本文件 `docs/FINAL_CHECKLIST.md` 已生成

## 3. 八条回归场景

| # | 场景 | 结果 | 证据 |
| --- | --- | --- | --- |
| 1 | 卖方发布 → 审核通过 → 出价 → 成交 → 买卖记录一致 | 通过 | LOT 119，出价 201，phase=SOLD，winner=buyer_a，finalPrice=1,000,000；见 `release/verification/api-results.json` |
| 2 | 发布 → 审核 → 无人出价 → 流拍 → 无报价控件 | 通过 | LOT 120，phase=UNSOLD；UI 截图 `ui-2-unsold.png`，`.bid-panel` 不存在 |
| 3 | A 领先 → A 再出价被拒 → B 正常出价 | 通过 | LOT 121，A 第一次 201，第二次 409 `ALREADY_LEADING`，B 201；领先者 UI 断言见 `AuctionDetailPage.test.tsx:109` |
| 4 | 卖方/审核员访问详情不显示出价控件 | 通过 | `ui-4-seller.png`、`ui-4-reviewer.png`，`.bid-panel` 均不存在 |
| 5 | 未登录/会话过期 → 登录 → 回原页面 | 通过 | 深链接 `/auctions/121` 跳 `/login?returnUrl=%2Fauctions%2F121`；登录后回 `/auctions/121`；见 `ui-5-login-return.png`、`ui-5-after-login.png` |
| 6 | tabs / 刷新 / 前进后退标题与列表一致 | 通过 | `ui-results.json`：sold/listed 标题、激活 tab、URL 一致，reload/back/forward 均通过 |
| 7 | 两会话同时出价 → 一个 409，历史只保留有效报价 | 通过 | LOT 122：201 + 409 `PRICE_TOO_LOW`，history 长度 1 |
| 8 | 安装包首次启动 → 初始化 → 登录 → 出价 | 通过 | 安装版截图 + API `currentPrice=1250000`；详见步骤 6 |

## 4. 本轮偏离与决定

1. **`build-installer.ps1` 后端构建路径**
   - 客户端仓库根目录没有 Maven 工程，脚本原 `.\mvnw.cmd` 会失败。
   - 改为：优先使用当前根目录的 `pom.xml`，否则使用同级 `..\auction-rjgc`，再否则读取 `BACKEND_REPO`。
   - 其余打包逻辑未改；仍会把新 jar 复制到 `release-runtime\backend.jar`。

2. **`build-installer.ps1` 追加 SHA256**
   - 安装包生成后自动写入 `release\SHA256.txt`。

3. **启动器适配新桌面端**
   - `launcher/Launcher.cs` 从旧 `frontend/prototypes + mvnw + 8052` 改为：
     - 检查 `desktop/main.js` 与 `web/dist/index.html`
     - 使用 `release-runtime/mysql` 启动 MySQL
     - 使用 `release-runtime/jre` + `backend.jar` 启动 8051
     - 不再启动旧 8052 前端，直接启动 Electron 读取 `web/dist`
   - 首次数据目录为空时会初始化并导入 `db/*.sql`；已有数据不会重置。

4. **视觉/bug 修复**
   - `safeImageSrc` 允许 `/assets/` 同源内置图片，修复真实后端演示数据图片全部显示“暂无房源图片”的问题；新增 1 个测试。
   - 桌面端 preload 隐藏顶栏 A/B 主题切换，避免与设置面板重复；浏览器网页端仍保留主题切换。
   - 移除 `AuctionCard` 无实际作用的 `Enter` 提示。
   - 出价输入框只保留外层 `.input-shell` 焦点环，移除 input 自身叠加的 `:focus-visible` 描边，避免双框。

5. **测试数量**
   - 原 148 → **149**（新增 `/assets/` 白名单用例）。

## 5. 遗留问题

- 多图仅本机可见：第 2–6 张图存 `lot.images.<listingId>`，换设备或清缓存后不可见。
- 后端仍无 `bidCount` 与 `/api/me/purchases`；出价次数由前端推导，“我买到的”用 SOLD 详情并发过滤。
- GUI 动效、真实设备窗口拖拽手感未逐项在真机验收；仅完成 Electron 冒烟、安装版截图与 API/UI 回归。
- 安装版验证中的 `8b/8d` 自动断言使用了错误的 `.detail-media` 选择器，JSON 留有 FAIL 记录；截图与 API 人工核对实际通过，已在第 2 节说明。
- 安装包未做代码签名，Windows SmartScreen 可能提示。
