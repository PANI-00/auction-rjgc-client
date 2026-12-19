# 最终交付检查表（v1.2.1）

> 工作目录：`D:\projecthub\auction-rjgc-client`。
> 后端基线：`wby212/auction-rjgc` `origin/main` `270df0d`（PR #1 `c338138` + PR #2 `270df0d` 已合并）。

## 1. 交付物与 SHA256

| 交付物 | 绝对路径 | SHA256 |
| --- | --- | --- |
| 安装包 | `D:\projecthub\auction-rjgc-client\release\LotAuction-Setup-1.2.1.exe` | `0F9C85753481FEA31579EFE9B3D9A4A38DB4194E33E15C013DD9CBBC1A39F06F` |
| 启动器 | `D:\projecthub\auction-rjgc-client\落槌.exe` | `2B31789495D4D0BB8644849734568736404999D0ABC79391F0A49BA5178FE388` |
| Web 产物入口 | `D:\projecthub\auction-rjgc-client\web\dist\index.html` | `E7BAB25E2665DA1B7CB4BE90F846DDFF1EE35C310FE4039F2AC5A86BC24149F8` |
| Web 产物 JS | `D:\projecthub\auction-rjgc-client\web\dist\assets\index-DZE74EQI.js` | `607E6EDE436905656EAF628CA6FF91635BBE470F741C87DA4479AD83B4A1FAC3` |
| Web 产物 CSS | `D:\projecthub\auction-rjgc-client\web\dist\assets\index-CTd90AoC.css` | `B9DB97F98CFC0893DEA377C931537CC0D6359EBA23CF9E8D6686591DBD891EF8` |
| 后端 jar | `D:\projecthub\auction-rjgc-client\release-runtime\backend.jar` | `F4DF4CE8D9487E2CE1534EF474B854F9F168A0F8477399F6C74D9FD176ACA1B1` |
| 安装包内后端 jar | `release\win-unpacked\resources\backend\backend.jar` | 同上 |

安装包内 `resources\backend\backend.commit` = `270df0d`。

## 2. 本轮修复（对照 `test\05`、`test\06`）

| 项 | 状态 | 处理 |
| --- | --- | --- |
| C1 安装包 db 与后端脱节 | 已修复 | `build-installer.ps1` 从干净后端 `db/` 复制并叠加 `demo-data.sql` 到 `release-runtime\db` 与安装包；`desktop/main.js` 每次启动执行全部 `migrate-*.sql`；`Launcher.cs` 改为自动发现并按文件名执行全部迁移，不再写死清单。 |
| C2 安装包后端不可追溯 | 已修复 | 后端 reset 到 `origin/main 270df0d`；`build-installer.ps1` 校验后端 `src/pom.xml/db` 无改动且 `HEAD == origin/main`；关于页显示后端地址与提交号；版本升级为 1.2.1。 |
| D1 `backend-integration.patch` 不一致 | 已修复 | 删除旧 patch；`docs/BACKEND_CHANGES.md` 更新为 PR #1/#2 已合入 main 的记录。 |
| D2 前后端注册校验不一致 | 后端待办 | 前端保持严格校验；后端 `RegisterRequest` 仍未加用户名/密码长度下限，需后端侧修复。 |
| D3 错误码 / 回执字段 | 已修复 | `errors.ts` 增加 `BID_CONFLICT`、`USERNAME_TAKEN`、`LOGIN_LOCKED`、`PRICE_TOO_HIGH`；`BidReceipt` 增加 `endAt`、`extended`；`ApiError` 透传 `retryAfterSeconds` / `maxNextPrice`。 |
| FR-24 出价上限 | 已预备 | `AuctionDetail.maxNextPrice` 可选读取，`lib/bidding.ts` 与 `BidPanel` 在字段存在时限制上限并处理 `PRICE_TOO_HIGH`；PR #3 合并后自动生效。 |
| UI-01/UL-02 出价历史 | 已修复 | 高亮改为最高出价（最后一条/最高金额），历史时间展示 `YYYY-MM-DD HH:mm:ss`。 |
| R1 前后端 db 重复 | 已收敛 | 前端仓库 `db/` 只保留 `demo-data.sql`；建表/迁移脚本以后端 `db/` 为准，由打包脚本和 Launcher 使用 `release-runtime\db`（回退后端同级目录）。 |
| Redis 与新增迁移脚本 | 已确认 | 后端 main 含 Redis 搜索缓存；安装包不内置 Redis，桌面端与 Launcher 默认 `AUCTION_SEARCH_CACHE_ENABLED=false`（回源 MySQL，可用环境变量 `true` 开启）。打包校验并包含 `schema.sql`、`demo-user.sql`、5 个 `migrate-*.sql` 与 `demo-data.sql`，安装版已在无 Redis 环境启动验证。 |
| FR-30 SSE 前端接入 | 已接入（后端未合并） | 新增 `web/src/api/useAuctionEvents.ts`；详情页 `live` 时轮询降为 15s，失败回退 3s；后端 main 暂无 `/events` 时首次失败即关闭连接，不持续重连。待 `feature/realtime-push` 合并后自动生效。 |
| 05 报告 `AUCTION_ENDED` | 报告有误 | 后端 main 使用 `ENDED`，前端已有；未按报告错误新增。 |

## 3. 验证结果

- `cd web && npm run typecheck`：通过
- `cd web && npm test`：34 个测试文件，**163 个测试通过**
- `cd web && npm run build`：通过
- `node --check desktop/main.js desktop/preload.js`：通过
- `build-launcher.ps1`：通过
- `build-installer.ps1`：通过，后端 `270df0d`，生成 `LotAuction-Setup-1.2.1.exe`
- 安装版 1.2.1 全新安装验证：
  - 33306 MySQL、18051 后端、Electron 启动正常
  - 数据库存在 `original_end_at`、`failed_login_attempts`、`login_locked_until`、`auction_catalog_revision`
  - 演示数据 9 条；关于页显示 `桌面版 1.2.1`、`后端 http://127.0.0.1:18051 · 270df0d`
- 旧数据目录升级验证（沿用 1.0.0 的 appdata）：
  - 启动时自动补齐新列/新表，后端正常监听 18051，页面正常打开
- 已卸载本轮临时测试安装目录；`release\verification\appdata*` 保留

## 4. 仍待处理（非本轮前端可完成）

- 后端 `RegisterRequest` 补充用户名 3–20、密码 ≥8 校验（D2）
- 后端仓库删除旧 `frontend/` 目录（R2）
- 合并 `feature/realtime-push`（当前 `0486359`）时需解决与 main 的冲突并保留 PR #1/#2 字段，再把构建基线更新到新 main 重新打包
- 合并 `feature/fr24-max-raise`（当前 `9d62334`，叠在 realtime-push 上）后，前端需补 `maxNextPrice`、`PRICE_TOO_HIGH`、10 步长上限预校验与测试
- 多图仅本机可见；`bidCount`、`/api/me/purchases` 仍由前端替代实现
- GUI 动效/真实设备拖拽手感未逐项真机验收
- 安装包未做代码签名
