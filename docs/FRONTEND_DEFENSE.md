# 落槌 · 商品房竞拍系统  
## 前端答辩文档

> 适用范围：课程项目答辩，只讲前端（React 网页端 + Electron 承载）。  
> 代码位置：`web/`、`desktop/`  
> 演示数据：`buyer_a` / `seller_demo` / `reviewer_demo`，密码均为 `demo-password`

---

## 1. 一分钟概述

本项目前端是一个面向商品房竞拍的 React 单页应用，覆盖竞买人、卖方、审核员三种角色。

前端不只做“页面展示”，而是把竞拍规则、角色权限、交易记录、图片上传、审核流程都拆成了可测试的模块：

- **页面层**：目录、详情、登录注册、用户中心、收藏、足迹、交易、卖方中心、发布/重提、审核台、403/404。
- **业务规则层**：`lib/phase.ts` 负责阶段推导，`lib/bidding.ts` 负责最低报价，`lib/permissions.ts` 负责角色边界，页面不重复写规则。
- **数据层**：`api/client.ts` 统一 fetch、错误映射、Cookie 会话；TanStack Query 负责缓存、并发与刷新。
- **视觉层**：A/B 两套主题只通过 CSS token 切换；组件层统一 Button / Input / Select / Dialog / TabBar 等。
- **质量层**：TypeScript 严格检查 + Vitest / Testing Library，共 **163 个测试**。

一句话：**用一套 React 代码同时支撑浏览器网页端和 Electron 桌面端，业务规则集中、角色边界清晰、视觉和交互可验收。**

---

## 2. 技术选型

| 方向 | 选型 | 原因 |
| --- | --- | --- |
| 框架 | React 18 + TypeScript | 组件化、生态成熟、类型约束强 |
| 构建 | Vite 5 | 启动快、开发代理简单、构建产物清晰 |
| 路由 | React Router 6 | 嵌套路由 + 路由守卫，适合角色权限 |
| 服务端状态 | TanStack Query 5 | 缓存、去重、并发控制、失败重试 |
| 客户端状态 | Zustand | 会话、主题、偏好、Toast，轻量且不滥用全局状态 |
| 动画 | GSAP + CSS | 页面入场、FLIP 重排、细节动效 |
| 测试 | Vitest + Testing Library | 纯函数单测 + 页面/组件集成测试 |
| 桌面承载 | Electron | 无边框窗口、`lot://` 协议、主进程代理 |

没有引入大型 UI 框架，而是自建了一套小型组件库，原因是项目有明确的 A/B 视觉规范，直接套现成组件反而会增加改造成本。

---

## 3. 前端架构

```text
web/src/
  app/          路由、路由守卫、会话恢复、Provider
  pages/        页面（目录、详情、登录、交易、卖方、审核等）
  components/
    ui/         通用组件：Button、Input、Select、Dialog、TabBar、ImageUploader...
    auction/    拍卖业务组件：AuctionCard、BidPanel、FeaturedCarousel...
    layout/     AppShell、顶部导航、页脚
  lib/          纯业务逻辑：phase、bidding、permissions、money、datetime...
  api/          client、endpoints、hooks、types
  stores/       session、theme、prefs、toast
  motion/       动画 hooks
  styles/       tokens-a、tokens-b、tokens-semantic、app.css、pages/
```

分层原则：

1. **页面不直接写规则**：阶段、最低价、权限判断都从 `lib/` 取。
2. **接口集中在 `api/`**：组件不散落 `fetch`，错误统一转成 `ApiError`。
3. **通用交互集中在 `components/ui/`**：原生按钮、下拉、弹窗不散落在业务页面。
4. **主题只改 token**：页面结构不变，A/B 两套主题通过 CSS 变量切换。

---

## 4. 页面与角色边界

### 4.1 路由

| 路由 | 页面 | 访问角色 |
| --- | --- | --- |
| `/login`、`/register` | 登录 / 注册 | 公开 |
| `/` | 场次目录 | 登录后 |
| `/auctions/:auctionId` | 场次详情 | 登录后 |
| `/me` | 用户中心 | 登录后 |
| `/me/favorites` | 收藏 | 登录后 |
| `/me/history` | 足迹 | 登录后 |
| `/me/trades` | 交易 | 登录后 |
| `/seller` | 卖方中心 | SELLER |
| `/seller/listings/new` | 发布房源 | SELLER |
| `/seller/listings/:id/edit` | 修改重提 | SELLER |
| `/review` | 审核台 | REVIEWER |
| `/403`、`/404` | 错误页 | 登录后 |

### 4.2 双层权限

- **路由守卫**：`RequireAuth` / `RequireRole`，未登录跳登录并带 `returnUrl`，角色不符跳 `/403`。
- **页面内再判一次**：`lib/permissions.ts` 控制按钮、tab、出价表单是否渲染。

这样即使路由被绕过，页面也不会渲染无权操作。

### 4.3 角色差异

- **BIDDER**：目录、详情、出价、收藏、足迹、我买到的。
- **SELLER**：卖方中心、发布、重提、我卖出的 / 我发布的。
- **REVIEWER**：审核台、通过 / 驳回 / 撤销发布；不显示出价控件。

---

## 5. 核心业务在前端怎么落地

### 5.1 阶段与拍卖视图

`lib/phase.ts` 把后端返回的 `status`、`phase`、时间、当前价、领先者、结果，统一推导成页面视图：

- 是否显示倒计时
- 是否显示“最低可报”
- 是否允许出价
- 显示“你已领先”还是“参与竞拍”
- 终态显示成交 / 流拍 / 已撤销

页面只消费推导结果，不在 JSX 里写 `if (status === ...)` 的业务判断。

### 5.2 出价

- 最低可报由 `lib/bidding.ts` 计算：无当前价取起拍价，否则当前价 + 阶梯。
- 输入金额必须是阶梯整数倍。
- 自己领先时，`BidPanel` 不挂载输入框和提交按钮。
- 终态、未开始、卖方/审核员视角都不显示出价控件。
- 409 错误统一映射成用户可读提示。

### 5.3 交易页

`/me/trades?tab=sold|listed|bought`：

- 标题、激活 tab、URL 三者由同一个 `activeTab` 驱动。
- 无权限 tab 自动修正：BIDDER 只能看“我买到的”，SELLER 默认“我卖出的”，REVIEWER 跳 `/403`。
- 切换 tab 用 `replace` 更新 URL，刷新后仍能恢复。
- “我买到的”没有专门接口：先取 SOLD 场次，再并发拉详情，按 `result.winner.userId` 过滤；详情走 TanStack Query 缓存，并发上限 4。

### 5.4 图片上传

- `ImageUploader` 支持点击、拖拽、键盘触发。
- 前端校验 jpg/png/webp、单张 ≤ 5MB、最多 6 张。
- 后端只保存封面 `imageUrl`；第 2–6 张图存本机 `localStorage`，key 为 `lot.images.<listingId>`。
- UI 明确标注“其余图片仅本机可见”。

### 5.5 收藏与足迹

- 只存 `auctionId` 和时间戳，不存用户名、token 等敏感信息。
- 足迹去重，最多 200 条。
- 收藏取消有 0.3s 淡出 + FLIP 重排。
- 服务端数据仍由接口获取，localStorage 只存“关系”。

---

## 6. 数据请求与错误处理

统一入口：`api/client.ts`

- `credentials: 'include'`，依赖 `JSESSIONID` Cookie。
- 不把 token 放进 `localStorage`。
- 非 2xx 统一转 `ApiError`，带 `status`、`code`、`message`、`field`、`currentPrice`、`minNextPrice`。
- 网络错误映射成 `NETWORK`，页面显示可重试。
- 401 由上层统一处理：会话失效时清理登录态并跳登录。

TanStack Query 负责：

- 目录 / 详情 / 出价历史 / 卖方列表 / 待审列表的缓存。
- 出价成功后失效相关查询。
- “我买到的”并发上限 4，避免详情请求打爆后端。
- 查询 key 统一在 `api/hooks.ts`，避免同一数据重复请求。

---

## 7. 视觉与交互

### 7.1 A/B 双主题

- A 拍卖行：深色、铜金、衬线标题，偏“拍卖行”。
- B 市集：浅色、陶土橙、圆角、偏“现代市集”。
- 页面结构完全一致，只切换 `data-theme` 和 token。
- 主题、缩放、减少动效由 Zustand + localStorage / Electron 设置持久化。

### 7.2 组件规范

- 通用组件：`Button`、`Input`、`Select`、`Textarea`、`Dialog`、`TabBar`、`Chip`、`Kbd`、`Toast`、`StateView`、`Surface`。
- 业务组件：`AuctionCard`、`BidPanel`、`FeaturedCarousel`、`LeadingNotice`、`PriceBlock`、`PhaseBadge`。
- 所有危险操作（撤销发布、清除足迹、删除图片）都有二次确认或明确反馈。
- 金额统一 `money.ts`，数字统一 `tabular-nums`，避免跳动。

### 7.3 可访问性与键盘

- 语义化 `role`、`aria-label`、`aria-selected`、`aria-pressed`。
- 焦点环统一由外层容器提供，避免输入框双框。
- 快捷键：`/` 搜索、`?` 快捷键面板、`n` 新建房源、审核台 `↑↓` 切换、`a` 通过、`r` 驳回、`u` 撤销。
- 减少动效选项会关闭过渡和入场动画。

### 7.4 图片与安全

- 图片 URL 白名单：只允许 `/uploads/`、`/assets/` 同源路径和 `https://`。
- 拒绝 `http`、`data:`、`javascript:`、协议相对 URL。
- 上传只接受图片 MIME，前端校验大小。

---

## 8. 测试与质量

| 类型 | 内容 |
| --- | --- |
| 纯逻辑单测 | 阶段推导、出价规则、权限、金额、时间、交易 tab、表单转换 |
| 组件测试 | Button、Dialog、ImageUploader、BidPanel、PriceBlock、Select |
| 页面测试 | 目录、详情、登录、交易、审核、卖方、400/403 路由 |
| 路由测试 | 未登录跳转 + returnUrl、角色不符跳 403 |
| 构建检查 | `tsc --noEmit` + `vite build` |

当前结果：

```text
32 个测试文件
163 个测试通过
npm run typecheck 通过
npm run build 通过
```

重点覆盖：

- 流拍/成交/领先态不显示出价控件。
- 驳回原因必填、撤销二次确认。
- 无权限 tab 自动修正。
- 并发请求上限。
- 收藏/足迹持久化、去重、200 条上限。
- 图片数量/大小校验、上传失败重试。

---

## 9. 工程难点与解决

### 难点 1：业务规则容易散落

最初如果把阶段判断写在每个页面，后面改规则会到处改。  
解决：抽出 `phase`、`bidding`、`permissions`，页面只消费结果；测试直接覆盖纯函数。

### 难点 2：角色边界

只做路由守卫不够，因为同一个详情页三种角色看到的内容不同。  
解决：路由守卫 + 页面内 `permissions` 双判；无权限按钮/表单直接不渲染，而不是禁用后仍可点。

### 难点 3：tab 与 URL 不同步

交易页有标题、tab、URL 三个状态。  
解决：`activeTab` 单一状态源；切换 tab 同步 `setSearchParams(..., { replace: true })`；无权限 tab 自动回默认。

### 难点 4：图片请求与本地图片

后端只存封面，但发布页要传 6 张。  
解决：全部上传返回 URL，提交只写封面；2–6 张存本机，UI 标注限制；详情/卡片只渲染白名单 URL。

### 难点 5：桌面端复用网页端

Electron 不再加载旧原型，而是加载 `web/dist`。  
解决：`lot://app/` 协议 + SPA 深链接回退 + 主进程 `/api`、`/uploads` 代理 + 主题/动效通过启动参数同步。

---

## 10. 演示脚本（建议 5–8 分钟）

### 演示前

```bash
# 后端 8051 已启动
cd D:\projecthub\auction-rjgc-client\web
npm run dev
```

打开 `http://localhost:5173`。

### 演示顺序

1. **目录**：搜索、户型/面积/状态筛选、排序；说明卡片阶段、倒计时、价格。
2. **详情**：LOT 101，展示当前价、最低可报、出价表单；出价成功。
3. **领先态**：再次进入，显示“你已领先”，没有输入框。
4. **角色**：用 `seller_demo` / `reviewer_demo` 打开同一详情，展示“仅可查看竞拍信息”，无出价控件。
5. **卖方**：`/seller` 统计卡、驳回原因、修改重提、`n` 新建。
6. **审核**：`/review` 待审/已上架，`a` 通过、`r` 驳回、`u` 撤销确认。
7. **交易**：`/me/trades` 三个 tab，标题、tab、URL 同步；BIDDER 只显示“我买到的”。
8. **用户中心**：收藏、足迹、清除确认。
9. **权限**：未登录访问 `/me/trades?tab=bought`，跳登录并带 `returnUrl`；REVIEWER 访问 `/seller` 跳 403。
10. **视觉**：A/B 主题、响应式、键盘 `?` 快捷键面板、减少动效。

---

## 11. 答辩问答

### Q1：为什么用 React，不用 Vue？

团队更熟悉 React 生态；TanStack Query 对缓存、并发、失效处理很成熟；自建组件库配合 token 主题更可控。

### Q2：为什么不用 Next.js / SSR？

这是登录后的业务系统，SEO 不是重点；部署形态包含 Electron 本地加载，SPA + Vite 更简单，代理和协议也更好控制。

### Q3：前端如何保证权限不被绕过？

两层：路由守卫拦截未登录/角色不符；页面内 `permissions` 再判，按钮、tab、出价表单不渲染。后端仍然有最终权限校验。

### Q4：为什么把收藏/足迹放 localStorage？

收藏和足迹是轻量本机偏好，不需要服务端同步；只存 `auctionId` 和时间戳，不含敏感信息。多图额外图片同理，只存 URL。

### Q5：出价金额如何校验？

前端用 `bidding.ts` 算最低可报，校验阶梯整数倍，服务端再次校验；409 错误映射成用户可读提示。

### Q6：为什么“我买到的”要拉详情？

后端没有 `/api/me/purchases`，摘要里也没有 winner。所以先取 SOLD 列表，再并发拉详情，按 winner 过滤；并发上限 4，详情走 Query 缓存。

### Q7：测试为什么是 163 个？

纯逻辑、组件、页面、路由四层都有覆盖；重点覆盖权限、阶段、出价、交易 tab、上传、收藏足迹。不是只测“能渲染”。

### Q8：A/B 主题怎么保证不走样？

页面结构不变，只换 token；组件全部使用语义变量，不在业务组件里写死颜色。截图按 A/B 成对验收。

### Q9：前端有哪些已知限制？

- 多图仅本机可见。
- 后端暂无 `bidCount`、`/api/me/purchases`。
- GUI 动效和真实设备拖拽手感未逐项真机验收。
- 安装包未做代码签名。

### Q10：如果继续做，优先做什么？

1. 后端补 `bidCount` / `purchases`，去掉前端推导。
2. 多图上云或后端存储。
3. 增加 Playwright E2E，覆盖真实浏览器 + 真实后端。
4. 做性能预算和图片 CDN。

---

## 12. 交付物与命令

| 内容 | 路径 / 命令 |
| --- | --- |
| 前端源码 | `web/src/` |
| 前端构建 | `cd web && npm run build` → `web/dist/` |
| 测试 | `cd web && npm test` |
| 类型检查 | `cd web && npm run typecheck` |
| 截图 | `web/screenshots/` |
| 安装包 | `release/LotAuction-Setup-1.2.1.exe` |
| 最终检查表 | `docs/FINAL_CHECKLIST.md` |
| GitHub Release | `v1.2.1` |

---

## 13. 结束语

前端部分的核心不是“做了多少个页面”，而是：

- 把竞拍规则、权限、阶段收敛到可测试的 `lib/`；
- 用统一 API 层和 Query 缓存保证数据一致；
- 用 token 化组件库支撑 A/B 两套视觉；
- 用 163 个测试把关键边界锁住；
- 同一套代码同时服务浏览器与 Electron。

谢谢老师，欢迎提问。
