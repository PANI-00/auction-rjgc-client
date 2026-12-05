# 阶段 2a · 应用壳、认证、目录、详情与出价（opencode 任务单）

> 设计总监（Claude）下发。前置：阶段 1 已通过（`web/` 底座、`lib/phase.ts`、`lib/bidding.ts`、api 层、stores、tokens）。
> 必读：`FRONTEND_REFACTOR_BRIEF.md`（§2 接口、§5 路由、§6 状态机、§7 设计、§8 验收）、`docs/DESIGN_DIRECTION.md`（视觉与组件）、`docs/BACKEND_CHANGES.md`（后端已补 `AuctionDetail.sellerName`）。
> 视觉参考（只看结构、文案、动效节奏，**不要复制其内联 JS**）：`frontend/prototypes/a-auction-house.html`、`frontend/prototypes/b-marketplace.html`。
> 图标与动效资源：`C:/Users/huang/design-library/lucide-icons-index.md`、`C:/Users/huang/design-library/greensock/README.md`（GSAP 已在 `C:/Users/huang/design-library/node_modules/gsap`，需要时在 `web/` 里 `npm i gsap`）。

## 0. 硬约束（违反任一条即不通过）

- 只改 `web/`。不改 `frontend/`、`desktop/`、后端仓库、`docs/BACKEND_CHANGES.md` 以外的 docs。
- 不提交 git。
- 不引入 mock 分支、不伪造数据。生产代码中不允许 `if (import.meta.env.DEV) return mockData`。
- 禁止 `innerHTML` / `dangerouslySetInnerHTML`；用户输入全部走 React 文本节点。
- token 不入 localStorage；session 只存 `{userId, username, role}`。
- 组件内禁止原始色值与 `if (theme === 'a')` 业务分支；只用语义 token（`tokens-semantic.css`）。
- **终态与领先态不挂载出价组件**（不是 disabled，是不渲染）。
- 状态判断只来自 `lib/phase.ts` 的 `deriveAuctionView`；页面里禁止自己写 `phase === 'OPEN' && ...` 之类条件。

## 1. 本阶段交付

### 1.1 应用壳 `app/` + `components/layout`
- `AppShell`：顶栏（品牌“落槌”、导航、搜索框占位、用户菜单、主题切换 A/B）、内容区。
- 顶栏在 Electron 下要可拖拽：提供 `.drag-region` 类（阶段 3 才实际生效，本阶段只加 class，按钮与输入框加 `.no-drag`）。
- 主题切换：`stores/theme.ts` 写 `document.documentElement.dataset.theme`，切换只换 token，DOM 结构不变。
- 路由：使用 `app/router.tsx` 中已有的 `ROUTE_TABLE`，挂载页面。`RequireAuth` / `RequireRole` 守卫：未登录跳 `/login?returnUrl=...`；角色不符跳 `/403`。
- `/403`、`/404` 页面。

### 1.2 认证
- 启动时调用 `GET /api/session` 恢复 viewer（401 视为未登录，不报错）。
- `/login`：用户名、密码、演示账号快捷按钮（`buyer_a`、`seller_demo`、`reviewer_demo`，密码 `demo-password`，只是填充表单，不自动登录）。
- `/register`：角色只能选 BIDDER / SELLER；`validation.ts` 校验；成功后不自动登录，跳转登录页并提示。
- 登出：`POST /api/logout`，清 session store，跳 `/login`。
- **401 统一处理**：api 层抛 `ApiError(status=401)` → 全局监听器清 session 并跳 `/login?returnUrl=当前路径`，弹一次 toast「登录已过期，请重新登录」（同一时刻只弹一次）。
- 403：inline 提示“当前账号无权限”，不跳转。
- 网络错误：`StateView` 显示错误 + 重试按钮。

### 1.3 场次目录 `/`
- 数据：`GET /api/auctions`，参数 `title / community / address / layout / minArea / maxArea`。
- 搜索框（标题/小区/地址）、户型下拉、面积区间、状态筛选（按 `phase`，本地过滤即可）、排序（开拍时间倒序为默认）。
- 卡片 `AuctionCard`：封面（`safeImageSrc`，无图用占位）、标题、面积、户型、`PhaseBadge`、价格（`PriceBlock` 语义）、倒计时（`Countdown`）。**本阶段不做出价次数**（等后端 bidCount，见 `BACKEND_CHANGES.md`）。
- 状态：loading 骨架、empty 文案“暂无符合条件的场次”、error+重试。
- 轮询：列表每 15 秒刷新一次，页面隐藏时暂停（`document.visibilityState`）；刷新时不闪烁整页。
- 卡片入场：stagger，`prefers-reduced-motion` 或 prefs 关闭时直接显示。

### 1.4 场次详情 `/auctions/:auctionId`
- 数据：`GET /api/auctions/{id}` 每 3 秒轮询（`UPCOMING / OPEN / CLOSING`），终态停止轮询。页面隐藏时暂停。
- 倒计时：用 `detail.serverTime` 计算 offset（`lib/datetime.ts`），到点立即 `refetch` 一次。
- 布局：左侧图片（主图 + 缩略，本阶段只展示 `imageUrl` 单图，多图留给阶段 2b）；右侧信息区：标题、`PhaseBadge`、价格区、倒计时、出价区、成交结果区、出价历史。
- 出价区 `BidPanel`（仅当 `view.canBid` 为 true 时挂载）：
  - 输入框（inputMode numeric），提示文案：「最低可报 ¥X」（`showMinNext` 为 true 才显示）。
  - 快捷加价按钮：`quickBidOptions`。
  - 校验：`validateBidAmount` 结果就地显示（inline），不弹 toast。`INVALID_STEP` 保留用户输入。
  - 提交：`POST /api/auctions/{id}/bids` `{amount}`，提交中按钮 disabled + `aria-busy`。
  - 成功：toast「出价成功」，立即 refetch 详情与出价历史。
  - 409 `PRICE_TOO_LOW`：更新 `minNextPrice` 与输入提示（inline）。
  - 409 `ALREADY_LEADING`：不再保留提交，切换为领先态（重新拉详情即可）。
  - 409 `ENDED` / `NOT_STARTED`：toast 提示并刷新详情。
  - 401 / 403 按 §1.2 处理。
- `LeadingNotice`：「你已领先，等待其他买家出价」。BIDDER 且 leader 为本人时显示；其他买家最低可报可显示为纯文本「其他买家最低可报 ¥X」。
- `ResultPanel`：
  - SOLD：成交人（`result.winner.displayName`）、成交价、成交时间（`endAt`）。
  - UNSOLD：「无人出价，本场流拍」+ 时间。
  - CLOSING：「结算中」。
- 价格区：`PriceBlock` 只按 `view.priceLabel` 与 `detail.currentPrice ?? startPrice` 显示，不判断业务。
- 终态文案：只用「已成交 / 已流拍 / 已结束」，禁止「已落槌」。
- 出价历史：`GET /api/auctions/{id}/bids`，列表展示金额、出价人（displayName）、时间；空状态「暂无有效出价」（**绝不写“尚无人出价 领先”**）。
- 出价历史在 CLOSING/SOLD/UNSOLD 仍显示，但 UNSOLD 不显示直播红点。
- 动效：价格变化时数字高亮 0.4s（reduce-motion 时跳过）。

### 1.5 组件（按 `DESIGN_DIRECTION.md` §4 建，本阶段需要的）
`PhaseBadge`、`Countdown`、`PriceBlock`、`BidPanel`、`LeadingNotice`、`ResultPanel`、`AuctionCard`、`StateView`、`Toast`、`InlineError`、`TabBar`（本阶段先建，阶段 2b 使用）、`icons/`（lucide-react）。

## 2. 视觉要求

- A/B 两套主题：同一组件树，只通过 `data-theme` 切换 token。
- 字体：A 标题 `--font-display`（宋体）、英文编号 `--latin`；B 标题 `--sans` 加粗。
- 1380×900 为主，1024 宽不破版。
- 图标全部 lucide-react。图标按钮必须有 `aria-label`。
- 焦点环可见（`:focus-visible` 2px outline）。

## 3. 动效

- 入场用 GSAP，封装在 `src/motion/`，组件只调用 hook（如 `useEnterStagger(ref)`）。
- `useReducedMotion()` 返回 true 时，hook 直接跳到终态，不调用 gsap。
- 禁止在组件内直接 `gsap.to`。

## 4. 验收（设计总监逐条核对）

- [ ] `npm run typecheck`、`npm test`、`npm run build` 全部通过（贴输出摘要）
- [ ] 单元/组件测试新增：
  - `BidPanel` 在 `view.canBid=false` 时 DOM 中无 `input`、无提交按钮（RTL 断言）
  - UNSOLD / SOLD / CLOSING 的详情渲染快照中不含“最低可报”“提交出价”
  - 领先者视图无输入框，点击无请求（mock fetch 计数为 0——这是测试用桩，不进生产代码）
  - 401 响应触发跳转 `/login?returnUrl=`
- [ ] 路由守卫：未登录访问 `/seller` 跳登录；BIDDER 访问 `/review` 跳 `/403`
- [ ] 没有 `innerHTML` / `dangerouslySetInnerHTML`
- [ ] 组件内无原始色值、无 `theme === 'a'` 分支（`grep` 检查）
- [ ] 列表与详情不做 N+1 请求（列表不请求 `/bids`）
- [ ] 减少动效开启时无 gsap 调用（测试断言）
- [ ] 结尾汇报：新增文件、与本任务单的每条偏离、未完成项

## 5. 汇报格式

同阶段 1 的 §10：文件清单、验收逐条结果、偏离决定、未完成项。不要自评“已完美”。
