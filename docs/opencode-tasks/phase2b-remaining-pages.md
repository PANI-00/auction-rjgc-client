# 阶段 2b · 其余页面（卖方、审核、用户中心、交易、上传）（opencode 任务单）

> 设计总监下发。前置：阶段 2a（功能）与 2c/2d（视觉与组件：`components/ui/` 的 Button / Input / Select / Chip / Kbd / Surface，`TabBar`，`Toast`，`StateView`，键位 `useKeymap`）均已通过。
> 必读：`FRONTEND_REFACTOR_BRIEF.md` §2（接口）、§5（路由）、§6.4–6.5（标题与成交记录）、§7、§8、`docs/DESIGN_DIRECTION.md`、`docs/DESIGN_POLISH.md`、`docs/BACKEND_CHANGES.md`。
> **所有新页面必须复用 2c/2d 已建组件**，不得新写原始按钮、原始下拉、原始色值。

## 0. 硬约束

- 只改 `web/`。不提交 git。不改后端、`frontend/`、`desktop/`。
- 不 mock、不伪造数据；生产代码无 mock 分支。
- 不 `innerHTML`；token 不入 localStorage（收藏与足迹可以入 localStorage，只存 auctionId 与时间戳，不存用户敏感信息）。
- 角色边界：路由守卫 + 页面内再判一次（`lib/permissions.ts`）。无权限 tab、按钮不渲染。
- 业务判断只用 `lib/phase.ts` / `lib/bidding.ts` / `lib/permissions.ts`，不在页面内重写。
- 测试数量只增不减，现有 126 个全部通过。

## 1. 交付清单

### 1.1 Vite 开发代理
- `vite.config.ts`：`/api` 与 `/uploads` 代理到 `http://localhost:8051`（含 cookie 透传）。`npm run dev` 下可直接联调后端。

### 1.2 卖方中心 `/seller`（SELLER）
- 顶部 4 个统计卡：在售 / 待审 / 驳回 / 已结束（数字用 `font-display`），数据来自 `GET /api/seller/listings` 本地聚合。
- 列表：每条房源卡片（封面、标题、起拍价、阶梯、开拍/截止、`PhaseBadge`）。驳回的卡片显示驳回原因（`rejectReason`）与「修改重提」按钮（跳 `/seller/listings/:id/edit`）。
- 「发布房源」主按钮 → `/seller/listings/new`。
- 空状态：「还没有委托房源」+ 发布按钮。
- 键盘：`n` 新建房源（仅 SELLER 页面生效）。

### 1.3 发布 `/seller/listings/new` 与重提 `/seller/listings/:id/edit`
- 左：表单（标题、小区、地址、户型、面积、起拍价、阶梯、开拍时间、截止时间、图片）。使用 `validation.ts` 的发布校验。时间输入为北京时间，显示「北京时间 UTC+8」。
- 右：**实时预览卡**，与目录卡片同款组件（`AuctionCard` 的 preview 模式），输入变化即时更新。
- 重提页：先 `GET` 该房源（从 `seller/listings` 查找），字段预填；驳回原因在页面顶部用 `Surface` 提示条显示。
- 提交：`POST` 发布或 `PUT` 重提；成功后 toast 并跳 `/seller`。
- 错误：字段级 inline；服务端 `field` 映射到对应输入。

### 1.4 图片上传（`ImageUploader`）
- 6 个槽位，第一个标「封面」。拖拽与点击上传（`<input type="file" accept="image/*">`，隐藏但可键盘触发：槽位本身是 button）。
- 读取为 `data:` URL 后 `POST /api/uploads` `{data}` → `{url}`。上传中圆形进度，失败显示重试图标。
- 只接受 jpg/png/webp，单张 ≤ 5MB（前端校验，inline 提示）。
- 删除：hover 显示删除按钮，键盘 `Delete` 删除当前焦点槽。
- 注意：后端只存封面 `imageUrl`；第 2–6 张图仅本机 localStorage（key `lot.images.<listingId>`），UI 上明确标注「其余图片仅本机可见」。

### 1.5 审核台 `/review`（REVIEWER）
- 两栏：左侧待审队列（`GET /api/reviews/pending`），右侧资料详情（房源信息、图片、卖方、起拍价、阶梯、时间）。
- 操作：通过（主按钮）、驳回（次按钮，弹出原因输入，必填）、撤销发布（危险按钮，二次确认 `Dialog`）。
- 已上架列表：同一页面下方或 tab 切换（待审 / 已上架），撤销在已上架中使用。
- 键盘：`↑ ↓` 切换队列，`a` 通过，`r` 驳回，`u` 撤销（仅在已上架 tab）。
- 操作后刷新队列；成功 toast。

### 1.6 用户中心 `/me`、收藏 `/me/favorites`、足迹 `/me/history`
- `/me`：入口页，三张大卡（收藏 / 足迹 / 交易），按角色显示：BIDDER 三张，SELLER 显示交易与卖方中心，REVIEWER 只显示审核台入口。
- 收藏：卡片网格，**左图右实时报价**（用 `PriceBlock` + `PhaseBadge`）。取消收藏：0.3s 淡出，剩余卡片 FLIP 重排（`motion/` 中封装）。收藏数据存 localStorage，刷新后保留。
- 足迹：按时间倒序列表，每条显示拍品缩略、标题、最后访问时间；「清除足迹」二次确认。
- 详情页进入时记录足迹（在 `AuctionDetail` 页 effect 中写入，去重，最多 200 条）。

### 1.7 交易 `/me/trades?tab=sold|listed|bought`（§6.4、§6.5）
- `activeTab` 单一状态源：页面大标题、激活 tab、空状态文案都读它；切换 tab 同时更新 URL query（`replace`）。
- 可见 tab 由角色决定：SELLER 显示「我卖出的 / 我发布的」；BIDDER 只显示「我买到的」；REVIEWER 无交易 tab（跳 `/403` 或 `/review`）。URL 中传入无权限 tab 时自动修正为默认 tab，不渲染无权限内容。
- 我卖出的：`seller/listings` 中 `phase` 为终态的条目（SOLD/UNSOLD）+ `result`。
- 我发布的：`seller/listings` 中未终态的条目。
- 我买到的：没有 `/api/me/purchases`，因此：从 `GET /api/auctions` 取全部场次，筛 `phase === 'SOLD'` 且 `result.winner.userId === viewer.userId`，再取详情（`sellerName` 已由后端提供）。**必须用 TanStack Query 缓存详情，列表项并发上限 4**，不重复请求。
- 每条显示：房源标题、成交价、成交时间（`endAt`）、卖方用户名（`sellerName`，为空时显示「卖方信息不可用」，**绝不显示“—”**）、「查看场次」按钮。

### 1.8 `/403` 与 `/404`
- 403：「当前账号没有访问此页面的权限」+ 返回按钮。
- 404：「这个场次不存在或已下架」+ 返回目录。

### 1.9 测试（新增，不少于 15 个）
- `tabs`：URL 与标题一致；无权限 tab 被修正；切换后 URL 更新。
- `trades bought`：只包含 winner 为自己的 SOLD 场次；卖方名为空时文案正确；列表并发上限有效（mock 计数）。
- `ImageUploader`：超过 6 张被拒；超大文件被拒；上传失败显示重试。
- `review`：驳回原因必填；撤销需二次确认。
- `favorites`：取消收藏后刷新状态保留；`history` 去重且限 200。
- `seller form`：起拍价/阶梯/时间校验；驳回原因展示。
- 路由守卫：REVIEWER 访问 `/seller` 跳 `/403`；未登录访问 `/me/trades` 跳登录并带 returnUrl。

## 2. 视觉与交互要求

- 页面结构与 A/B 同构；只换 token。
- 所有表单用 `Input` / `Select` 组件，键盘可完成全部操作。
- 所有危险操作（撤销、删除、清除足迹）有 `Dialog` 二次确认，Esc 可取消。
- 空状态、加载、错误、重试齐全（`StateView`）。
- 数字统一 `tabular-nums`；金额用 `money.ts`。

## 3. 验收（设计总监逐条核对）

- [ ] `npm run typecheck`、`npm test`、`npm run build` 全部通过，测试数 ≥ 141
- [ ] 截图（A、B 各一组）：卖方中心、发布页（含预览）、审核台、收藏、交易页（三 tab）、上传页。放 `web/screenshots/`，汇报列路径
- [ ] `grep`：业务组件内无 `<select`、无 `<button` 原生（除 ui 组件内部）、无原始色值
- [ ] 「我买到的」不出现“—”作为卖方名
- [ ] 标题、激活 tab、URL 三者一致（测试 + 截图）
- [ ] 角色边界：每个角色访问每个页面的结果有测试覆盖
- [ ] 所有危险操作有二次确认
- [ ] 汇报：文件清单、逐条结果、偏离、未完成项（明确列出“多图仅本机可见”的 UI 标注位置）

## 4. 汇报

同阶段 1 §10 格式。不要自评“已完美”。
