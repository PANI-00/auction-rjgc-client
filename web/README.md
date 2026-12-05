# 落槌 · 网页端（React + Vite）

## 启动

```bash
npm install
npm run dev        # http://localhost:5173
```

开发服务器在 `vite.config.ts` 中把 `/api` 和 `/uploads` 代理到 `http://localhost:8051`，并重写 Cookie 域到 `localhost`，因此 `JSESSIONID` 可以直接透传。先启动后端（见后端仓库 README），再运行本命令。

## 构建与测试

```bash
npm run typecheck
npm test
npm run build      # 产物在 dist/
npm run preview    # 本地预览构建产物
```

## 页面与角色

- 公开：登录 `/login`、注册 `/register`
- 登录后：场次目录 `/`、场次详情 `/auctions/:auctionId`、用户中心 `/me`、收藏 `/me/favorites`、足迹 `/me/history`、交易 `/me/trades`
- 卖方：`/seller`、发布 `/seller/listings/new`、重提 `/seller/listings/:id/edit`
- 审核：`/review`
- 错误页：`/403`、`/404`

演示账号：`buyer_a`、`seller_demo`、`reviewer_demo`，密码均为 `demo-password`。

## 已知限制

- 后端只保存封面 `imageUrl`；第 2–6 张图片仅存本机 `localStorage`（`lot.images.<listingId>`），换设备不可见，上传区已标注「其余图片仅本机可见」。
- 后端暂未提供 `bidCount`，出价次数按出价记录推导。
- 后端暂未提供 `/api/me/purchases`；“我买到的”通过场次列表取 SOLD，再并发拉取详情并按成交人过滤，并发上限 4。
- 收藏与足迹只存 `auctionId` 和时间戳，不存用户敏感信息。

## 视觉工具

`tools/visual/serve.mjs` 是截图 / 设计审阅用的本地静态服 + 假数据 API，不进入生产构建。

```bash
npm run build
node tools/visual/serve.mjs 5199
```
