# 后端改动记录（前端重构配套）

> 前端重构所需的后端改动已通过 PR #1 和 PR #2 合入 `wby212/auction-rjgc` 的 `main`。
> 不再维护本地补丁文件；前端仓库根目录的 `backend-integration.patch` 已删除。

## 已合入后端的改动

### PR #1（merge `c338138`）

- `AuctionReadMapper` / `AuctionSnapshot` 增加 `sellerName`
- `AuctionDetail` 增加 `sellerName`，`GET /api/auctions/{auctionId}` 返回卖方用户名
- `AuctionSummary` 增加 `step`
- `PendingListing` 增加 `sellerName`
- 新增 `GET /api/session`、`POST /api/logout`
- 登录时把 `username` 写入 session
- 源码文件：
  - `auth/web/SessionController.java`
  - `auth/web/LoginController.java`
  - `auction/web/AuctionController.java`
  - `auction/persistence/AuctionReadMapper.java`
  - `auction/persistence/AuctionSnapshot.java`
  - `listing/web/ReviewController.java`

### PR #2（merge `270df0d`）

- 延时竞价与累计顺延上限
- 出价并发方案 A（悲观锁，默认）/ B（乐观 CAS）/ 0（仅压测）
- `BUG-01`：截止后禁止撤销发布，返回 `ENDED`
- `BidReceipt` 增加 `endAt`、`extended`
- 新错误码：`BID_CONFLICT`、`USERNAME_TAKEN`（`ENDED` 前端已有）
- 数据库新增迁移：
  - `db/migrate-auction-anti-sniping.sql`
  - `db/migrate-auction-search-cache.sql`
  - `db/migrate-login-lockout.sql`

## 前端对应

- `web/src/api/types.ts`：`AuctionDetail.sellerName`、`AuctionSummary.step`、`BidReceipt.endAt` / `extended`
- `web/src/api/errors.ts`：`BID_CONFLICT`、`USERNAME_TAKEN`
- 安装包与启动器统一执行 `db/migrate-*.sql`，数据库脚本以 `wby212/auction-rjgc` 的 `db/` 为准

## 仍然待后端/产品决定

| 项 | 说明 |
| --- | --- |
| `bidCount`（列表与详情） | 后端仍未提供；前端按出价记录推导 |
| `GET /api/me/purchases` | 后端仍未提供；“我买到的”由前端按 SOLD 详情过滤 |
| 多图表 / `images` 字段 | 第 2–6 张图仅本机 `localStorage`，后端只保存封面 `imageUrl` |
