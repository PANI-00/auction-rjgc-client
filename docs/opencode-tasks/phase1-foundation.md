# 阶段 1 · 工程底座与业务内核（opencode 任务单）

> 任务来源：设计总监（Claude）。你是实现者（opencode）。完成后由设计总监审核。
> 必读：`FRONTEND_REFACTOR_BRIEF.md`（仓库上一级 `D:\projecthub\auction-rjgc\FRONTEND_REFACTOR_BRIEF.md`，也可读 `docs/` 下本仓库副本说明）、`docs/DESIGN_DIRECTION.md`。

## 0. 硬约束

- 只在 `web/` 目录内新建工程。**不改动** `frontend/`、`desktop/`、`launcher/`、`installer/`、`db/`、打包脚本。
- 后端仓库 `D:\projecthub\auction-rjgc` **只读**，不改后端任何文件。
- 不引入 mock 分支。不伪造数据。
- token 不得写入 localStorage / sessionStorage。
- 不要使用 `innerHTML` / `dangerouslySetInnerHTML`。
- 不要在本阶段做页面 UI（不做路由页面、不做视觉），只做底座与内核。页面留给阶段 2。
- 不要提交 git（设计总监统一审核后再提交）。

## 1. 技术栈

- Vite + React 18+ + TypeScript（strict）
- React Router（仅安装，本阶段只建路由表常量与守卫函数，不挂页面）
- TanStack Query（建 `QueryClient` provider 与 `api` 层 hooks 骨架）
- Zustand（session / theme / prefs 三个小 store）
- Vitest + @testing-library/react（本阶段只要求纯函数测试）
- 代理：开发期 Vite `server.proxy` 把 `/api` 转到 `http://localhost:8051`（注意：安装版由 Electron 主进程代理，`web/` 不负责生产代理）

脚本要求：`npm run dev`、`npm run build`、`npm test`、`npm run typecheck` 均可运行且通过。

## 2. 目录（严格按此建）

```
web/
  package.json
  vite.config.ts
  tsconfig.json
  index.html
  src/
    main.tsx
    app/
      router.tsx            # 路由表常量 + RequireAuth/RequireRole 守卫（纯函数判定 + 组件）
      providers.tsx         # QueryClientProvider 等
    api/
      client.ts             # fetch 封装：credentials:'include'，统一解析错误
      errors.ts             # ApiError 类 + 错误码映射
      types.ts              # 与后端 DTO 对齐的类型（见 §3）
      endpoints.ts          # 每个接口一个函数，返回 types.ts 中的类型
    lib/
      phase.ts              # 状态机（见 §4）
      permissions.ts        # 角色权限判定
      bidding.ts            # 出价校验 + 最低可报计算 + 阶梯校验
      money.ts              # 金额格式化（zh-CN），数据层保持 number
      datetime.ts           # 服务器时间偏移、倒计时剩余量计算
      validation.ts         # 注册/发布表单的纯校验函数
      safeUrl.ts            # 图片 URL 白名单
    stores/
      session.ts            # 当前用户 {userId, username, role}，无 token
      theme.ts              # 'a' | 'b'，localStorage 只存主题名
      prefs.ts              # reduceMotion 等本地偏好
    styles/
      tokens-a.css          # 见 docs/DESIGN_DIRECTION.md §2.1 原值
      tokens-b.css          # 见 §2.2 原值
      tokens-semantic.css   # §2.3 语义 token 映射（用 [data-theme] 切换）
      base.css
    motion/
      useReducedMotion.ts   # 读取系统 + prefs 设置
    tests/                  # Vitest 用例（或与源文件同目录 *.test.ts）
```

## 3. API 类型（先读后端，再写类型）

**必须先读**后端源码以确认字段，不要凭任务书猜：

- `D:\projecthub\auction-rjgc\src\main\java\com\example\propertyauction\auction\web\AuctionController.java`（`AuctionSummary`、`AuctionDetail`、`BidForm`、`BidReceipt`）
- `...\auction\persistence\AuctionSnapshot.java`（`Leader`、`Result`）
- `...\auction\AuctionStatus.java`（`Phase` 与 `Status` 枚举）
- `...\listing\web\ReviewController.java`（`PendingListing`）
- `...\listing\web\SellerListingController.java`（`SellerListing`）
- `...\auth\web\SessionController.java`、`LoginController.java`

已确认事实（设计总监核对过）：

- `AuctionDetail` **目前没有 `sellerName`**。类型里先按 `sellerName?: string | null` 声明并在注释里标注“后端待补”，不要臆造。
- `AuctionDetail.area` 为 BigDecimal，JSON 为 number。
- `minNextPrice` 仅在 OPEN 返回（可能为 null）。
- `AuctionSummary` 有 `step`，`currentPrice` 可空。
- `Result.outcome` 为 `SOLD | UNSOLD`。

`types.ts` 要求：

- 所有枚举用字符串联合类型（不用 TS enum）。
- 时间字段为 `string`（ISO with offset），不要转 Date 存进类型里。
- 错误模型：`ApiErrorBody = { code: string; message: string; field?: string; currentPrice?: number; minNextPrice?: number }`。

## 4. 状态机 `lib/phase.ts`（核心，必须有完整单测）

输入：`AuctionDetail`（或其子集）、`now`（服务器时间，由 `datetime.ts` 校准）、`viewer`（`{role, userId} | null`）。

输出 `AuctionView`：

```ts
{
  phase: Phase;
  countdown: { label: '距离开拍' | '距离结束' | '结算中' | null; targetIso: string | null };
  showPriceBlock: boolean;
  priceLabel: '起拍价' | '当前价' | '成交价';
  canBid: boolean;              // 唯一出价开关
  bidState: 'hidden' | 'form' | 'leading' | 'closed';
  showMinNext: boolean;         // 仅 form 态为 true
  showLiveDot: boolean;         // 仅 OPEN 且有人出价时 true；UNSOLD 永远 false
  resultKind: 'none' | 'sold' | 'unsold' | 'waiting';
}
```

规则（来自任务书 §6.1、§6.2，逐条实现并单测）：

1. `UPCOMING` → countdown 距离开拍（targetIso=startAt），bidState='hidden'，priceLabel='起拍价'。
2. `OPEN`：
   - viewer 非 BIDDER（含未登录、SELLER、REVIEWER）→ bidState='hidden'
   - BIDDER 且 `leader?.userId === viewer.userId` → bidState='leading'，showMinNext=false
   - BIDDER 其他 → bidState='form'，showMinNext=true
   - countdown 距离结束（targetIso=endAt）
3. `CLOSING` → countdown.label='结算中'，bidState='closed'，resultKind='waiting'，canBid=false，showLiveDot=false，不显示最低可报。
4. `SOLD` → bidState='closed'，resultKind='sold'，priceLabel='成交价'，showLiveDot=false，showMinNext=false。
5. `UNSOLD` → bidState='closed'，resultKind='unsold'，priceLabel='起拍价'，showLiveDot=false，showMinNext=false。
6. `PENDING | REJECTED | WITHDRAWN` → 公开页不应出现；此函数返回 bidState='hidden'，phase 原样返回，不抛错。
7. `canBid` 为 true **当且仅当** bidState === 'form'。

单测必须覆盖：每个 phase × 每种 viewer 角色（null / BIDDER 领先 / BIDDER 非领先 / SELLER / REVIEWER）的组合至少一条断言；UNSOLD 时 showLiveDot 必为 false。

## 5. 出价校验 `lib/bidding.ts`

- `minimumNextPrice(detail)`：与后端 `AuctionPricing.minimumNextPrice` 语义一致——无 currentPrice 时返回 startPrice，否则 currentPrice + step。**先读后端 `AuctionPricing` 源码再实现**，并在注释里引用文件名。
- `validateBidAmount(amount, detail)` 返回 `{ ok: true } | { ok: false; code: 'EMPTY' | 'NOT_INTEGER' | 'TOO_LOW' | 'INVALID_STEP'; minNext?: number }`。
  - 非整数 / 非正 → NOT_INTEGER / EMPTY
  - `< minimumNextPrice` → TOO_LOW
  - `(amount - startPrice) % step !== 0` → INVALID_STEP
  - 顺序：EMPTY → NOT_INTEGER → TOO_LOW → INVALID_STEP
- `quickBidOptions(detail)`：返回 [minNext, minNext+step, minNext+2*step]（用于快捷加价，纯数据）。

## 6. 其他 lib

- `money.ts`：`formatYuan(n: number): string` → `¥` + `Intl.NumberFormat('zh-CN')`。null → '—'（仅此处允许 '—'，且只用于金额为空）。
- `datetime.ts`：
  - `computeServerOffset(serverTimeIso, localNowMs)` → offsetMs
  - `serverNow(offsetMs)` → 校准后的 ms
  - `remainingMs(targetIso, offsetMs)` → 不小于 0
  - `formatCountdown(ms)` → `HH:MM:SS`（超过 24h 显示 `D天 HH:MM:SS`）
  - 时区固定按 `+08:00` 解析，不依赖本机时区。
- `permissions.ts`：`canAccessRoute(route, viewer)`、`canSeeBidForm(viewer)`、`canViewTradeTab(tab, role)`（SELLER: sold/listed；BIDDER: bought；REVIEWER: 无交易 tab）。
- `validation.ts`：注册（用户名 3–20，密码 ≥ 8，role ∈ BIDDER|SELLER，禁止 REVIEWER）、发布（起拍价正整数、step 正整数、开拍 < 截止、图片 1–6 张）。
- `safeUrl.ts`：`safeImageSrc(url)`，只允许 `/uploads/` 相对路径或 `https://`，否则返回 null。

## 7. api 层

- `client.ts`：`request<T>(method, path, body?)`，`credentials: 'include'`，JSON；非 2xx 解析 body 为 `ApiError`（含 status、code、message、field、currentPrice、minNextPrice）。网络错误映射为 `code: 'NETWORK'`。
- 不在 client 里做跳转。401 由上层（router/stores）统一处理：client 只抛错。
- `endpoints.ts`：覆盖任务书 §2.3 全部接口。`POST /api/uploads` 也要有函数（请求 `{data}`，返回 `{url}`）。

## 8. store

- `session.ts`：`{ viewer: {userId, username, role} | null, status: 'unknown'|'authed'|'anon', setViewer, clear }`。无持久化 token。
- `theme.ts`：`'a' | 'b'`，持久化 key `lot.theme`，只存字符串。`applyTheme` 设置 `document.documentElement.dataset.theme`。
- `prefs.ts`：`reduceMotion: 'system' | 'on' | 'off'`，持久化 key `lot.prefs`。

## 9. 验收（设计总监会逐条核对）

- [ ] `web/` 下 `npm install && npm run typecheck && npm test && npm run build` 全部通过，贴出命令输出摘要
- [ ] `phase.ts` 单测覆盖 §4 的 7 条规则与角色组合
- [ ] `bidding.ts` 单测覆盖 §5 的校验顺序、阶梯整除、首价=起拍价
- [ ] `datetime.ts` 单测覆盖 offset 计算与负值钳制
- [ ] `types.ts` 字段与后端 Java record 逐一对应（在文件顶部注释列出对应的 Java 文件）
- [ ] 没有任何 `innerHTML`、`dangerouslySetInnerHTML`、`localStorage.setItem('token'...)`
- [ ] 没有修改 `frontend/`、`desktop/`、以及后端仓库
- [ ] `src/styles/tokens-*.css` 的值与 `docs/DESIGN_DIRECTION.md` §2 完全一致（逐项）
- [ ] 结尾输出：文件清单、未完成项、对后端的待补字段清单（至少包含 `AuctionDetail.sellerName`、`bidCount`、`/api/me/purchases`）

## 10. 完成后汇报格式

1. 新增/修改文件列表
2. 每条验收的通过/未通过（未通过要写原因）
3. 你做的任何与本任务单不一致的决定，逐条列出
4. 不要自评“已完美”，设计总监会审
