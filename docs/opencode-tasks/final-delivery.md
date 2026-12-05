# 最终交付（opencode 任务单）· 落槌

> 设计总监下发，这是本项目交给你的最后一份任务。完成标准：**可安装的 `LotAuction-Setup-1.0.0.exe` 与可直接双击的启动器 exe 都已生成，并且经过真实后端的回归验证**。
> 请按顺序做，每一步都要有可检查的产出；做不到的步骤如实写进汇报，不要跳过也不要假装通过。

## 0. 硬约束

- 不提交 git、不 push、不创建分支。所有改动留在工作区。
- 不删除任何用户数据（`.local/mysql-data`、`.local/uploads`、`db/` 等）。
- 不修改业务逻辑（`web/src/lib/`、状态机、出价规则、路由）。视觉与 bug 修复可以做，但要在汇报里列出。
- 后端仓库 `D:\projecthub\auction-rjgc` 只允许两类改动：重新构建 jar；`AuctionController.AuctionDetail` 已加的 `sellerName`（见 `docs/BACKEND_CHANGES.md`）。其他未提交改动是组员的，不要回退、不要提交。
- 不要关闭任何 Edge / Chrome 窗口或进程（用户的浏览器会话在用）。需要无头截图时用独立 `--user-data-dir`。
- 运行 Python 用 `python`（不要 `python3`）。
- 所有 PowerShell 脚本优先用 `powershell -NoProfile -ExecutionPolicy Bypass -File <脚本>` 运行。

## 1. 现状（设计总监已核对）

- 前端 `web/`（Vite + React + TS）：typecheck 通过，148 个测试通过，`npm run build` 通过，产物 `web/dist/`。
- 桌面端 `desktop/`：`main.js` 已改为加载 `web/dist`，`prestart` / `predist` 会先构建 web。`node --check` 通过。
- 安装包脚本 `build-installer.ps1`：已改为复制 `web\dist` 到 `resources\web`。
- 启动器 `launcher/Launcher.cs` + `build-launcher.ps1`：已存在，用 .NET Framework 4.0 的 `csc.exe`。
- **已知问题 A（必须修）**：`build-installer.ps1` 第 5 行 `$runtime = Join-Path $root "release-runtime"`，而 `release-runtime/`（含 `backend.jar`、`jre/`、`mysql/`）**只存在于后端仓库** `D:\projecthub\auction-rjgc\release-runtime`，客户端仓库根目录没有。请把它同步到客户端根目录（如果 `.gitignore` 已忽略该目录则 OK），或在脚本中改为可配置的路径并在汇报中说明。
- **已知问题 B（必须修）**：`release-runtime/backend.jar` 与 `target/auction-rjgc-0.0.1-SNAPSHOT.jar` 都是旧构建（大小相同、时间戳 1980），**不包含 `AuctionDetail.sellerName`**。必须在后端仓库重新构建：`cd D:\projecthub\auction-rjgc` 然后 `.\mvnw.cmd -o -q package -DskipTests`（离线失败再去掉 `-o`），把新 jar 覆盖到 `release-runtime/backend.jar`。构建后用 `jar tf` 或启动后调用接口确认 `GET /api/auctions/{id}` 响应含 `sellerName`。
- **已知问题 C**：`build-installer.ps1` 依赖的工具路径：`electron-builder` 缓存中的 `makensis.exe`、Electron zip、`rcedit.exe`（`desktop/node_modules/electron-winstaller/vendor`）、`C:\Program Files\7-Zip\7z.exe`、`D:\academy\java\bin\jlink.exe`。逐个检查是否存在；缺失的，优先用已安装的等价工具替代并在汇报中列出（例如 jlink 可用 `release-runtime/jre` 现成文件，无需重打 JRE）。
- 旧的 `release/LotAuction-Setup-1.0.0.exe` 是用旧前端构建的，**必须重新生成覆盖**，不要保留旧版。

## 2. 步骤

### 步骤 1 · 前端自检
1. `cd web && npm install`（若需要）
2. `npm run typecheck`、`npm test`、`npm run build` 全部通过。记录测试数量。
3. 处理 flaky 测试：如果 `src/pages/theme-parity.test.tsx` 偶发失败，修正其时序（等待渲染完成、必要时加 `waitFor`），不要删断言。

### 步骤 2 · 后端 jar 重建（问题 B）
1. 在 `D:\projecthub\auction-rjgc` 执行 `.\mvnw.cmd -o -q package -DskipTests`（失败则去掉 `-o` 重试）。
2. 复制 `target/auction-rjgc-0.0.1-SNAPSHOT.jar` 到 `release-runtime/backend.jar`（先备份旧 jar 为 `backend.jar.bak`）。
3. 同步到客户端根目录的 `release-runtime/`（问题 A）。

### 步骤 3 · 启动真实后端做回归
1. 启动 MySQL 与后端：参考 `start-local.ps1`（客户端与后端仓库均有）。MySQL 数据在客户端 `.local/mysql-full` 与 `.local/mysql-data`，**不要重新初始化已有数据目录**。若后端无法连库，先查 `application-local.yml` 再处理，不要删数据。
2. 确认 `http://localhost:8051/api/session` 返回 401（未登录）。
3. 启动前端开发服务或使用 `web/dist` + 代理，确认 `/api/auctions` 可访问。

### 步骤 4 · 八条回归场景（任务书 §8）
用 API 脚本（`curl`，cookie jar 分角色）或浏览器（独立 headless profile）完成，并输出结果表：
1. 卖方发布 → 审核通过 → 竞买人出价 → 截止成交 → 卖方/买方记录一致
2. 卖方发布 → 审核通过 → 无人出价 → 流拍 → 页面无报价控件（API 层：`phase=UNSOLD`；UI 层：`web` 组件测试或截图）
3. 买方 A 领先 → 再提交被前端阻止（UI 层或测试）→ 买方 B 可正常出价
4. 卖方/审核员直接访问详情 → 不显示出价控件
5. 未登录/会话过期 → 登录 → 回到原页面
6. 切换 tabs / 刷新 / 前进后退 → 标题与列表一致
7. 两个会话同时出价 → 409 处理正确，历史只保留有效报价
8. 安装包首次启动 → 初始化数据库 → 登录 → 完成一笔出价（见步骤 6）

每条给出：通过 / 未通过 / 未能验证 + 证据（命令输出、截图路径）。

### 步骤 5 · 生成启动器与安装包
1. `powershell -NoProfile -ExecutionPolicy Bypass -File build-launcher.ps1` → 确认启动器 exe 生成（位置以脚本为准，汇报中给出绝对路径）。
2. `powershell -NoProfile -ExecutionPolicy Bypass -File build-installer.ps1` → 生成 `release/LotAuction-Setup-1.0.0.exe`，并更新 `release/SHA256.txt`。
3. 检查 `release/win-unpacked/resources/web/index.html` 存在，且 `resources/backend/backend.jar` 为新 jar（SHA256 与步骤 2 产物一致）。

### 步骤 6 · 安装包验证
1. 静默安装到临时目录：`LotAuction-Setup-1.0.0.exe /S /D=<临时目录>`（若 NSIS 脚本不支持 `/D`，安装到默认位置后再验证）。
2. 运行安装后的程序，确认：启动器能启动后端与 MySQL；Electron 窗口出现；登录页可见。
3. 若 `desktop/package.json` 的 `shot` 脚本可用，用 `electron . --shot` 或安装版等价方式截图，保存到 `release/verification/`。
4. 完成一笔出价（可以用 API 代替界面）。
5. 验证结束后关闭安装版进程（只关闭本次启动的进程，不要动其他程序），卸载或保留由你选择并说明。

### 步骤 7 · 文档
1. 根 `README.md`：一页式“运行 / 构建 / 打包 / 账号 / 已知限制”，去掉过时描述（旧 frontend/prototypes 的说明可保留在 frontend/README.md）。
2. `docs/FINAL_CHECKLIST.md`：列出每个交付物的绝对路径、SHA256、验证结果（步骤 1–6 的逐项表）。

## 3. 汇报格式（必须）

1. 交付物清单（绝对路径 + SHA256）：安装包、启动器 exe、web 产物、后端 jar
2. 步骤 1–7 逐项：通过 / 未通过 / 未能验证 + 原因
3. 八条回归场景结果表
4. 你做过的所有偏离与决定（替代工具、路径改动、测试修正）
5. 遗留问题（必须诚实列出；至少包含：多图仅本机可见；`bidCount` 与 `/api/me/purchases` 未做；GUI 动效未在真机验证）

不要写“已完美”。没有跑过的东西就写没有跑过。
