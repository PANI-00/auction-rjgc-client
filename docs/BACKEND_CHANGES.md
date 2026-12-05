# 后端改动记录（前端重构配套）

> 记录由前端重构过程中对后端仓库 `D:\projecthub\auction-rjgc` 做的改动。原则：**只做前端必需的最小改动，不改接口语义与状态枚举。**
> 后端仓库目前有其他成员未提交的改动（`README.md`、`AuctionController.java` 的 `step` 字段、`ReviewController`、`LoginController` 等），本记录**只列出本次新增的改动**，不覆盖或回退他人改动。

## 本次改动

### 1. `AuctionDetail` 增加 `sellerName`

- 文件：`src/main/java/com/example/propertyauction/auction/web/AuctionController.java`
- 内容：`AuctionDetail` record 末尾新增参数 `String sellerName`，`from(...)` 中传入 `row.sellerName()`。
- 数据来源：`AuctionReadMapper` 的查询已经 `SELECT s.username AS sellerName`，`AuctionSnapshot` 本身已有该字段，本次只是把它暴露到详情接口。
- 接口影响：`GET /api/auctions/{auctionId}` 响应新增字段 `sellerName`（string）。**纯新增**，不删除、不改名、不改已有字段。
- 解决的问题：任务书 §6.5——“我买到的”需显示卖方用户名，此前显示为“卖家 —”。

### 验证

- `mvnw.cmd -o -q compile` 通过（退出码 0）。
- 未运行集成测试（`src/test` 下 `*IntegrationTest`）；合入前建议跑一次。

## 未改动（待决定）

| 项 | 说明 | 原因 |
| --- | --- | --- |
| `bidCount`（列表与详情） | 解决列表 N+1 请求 | 涉及 SQL 聚合与列表 DTO，改动面大，暂不做。前端当前可对可见卡片懒加载 `/bids` |
| `GET /api/me/purchases` | 竞买人成交记录 | 新增接口，需要后端确认设计；前端暂可用 SOLD 场次详情 + 缓存替代 |
| 多图表 / `images` 字段 | 第 2–6 张图仅本机可见 | 需要图片表或对象存储，属于产品决策 |

## 前端对应

- `web/src/api/types.ts`：`AuctionDetail.sellerName` 已声明（可选，兼容旧后端）。
