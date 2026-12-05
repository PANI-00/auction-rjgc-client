# 落槌 · 设计方向（设计总监稿）

> 由设计总监（Claude）维护。opencode 实现前必读。与 `FRONTEND_REFACTOR_BRIEF.md` 冲突时以任务书的业务/状态规则为准，以本文件的视觉规则为准。

## 1. 设计原则

1. **状态先于装饰**：终态、领先、结算中必须让用户一眼看懂“现在能不能出价”。宁可少一个动效，也不留一个假的可操作控件。
2. **一套结构，两套皮肤**：A「拍卖行」与 B「市集」共用同一组件树与业务逻辑，只换 CSS token（颜色、字体、圆角、阴影）。组件里不允许出现 `if (theme === 'a')` 式的业务分支；视觉差异只能通过 token 或 `data-theme` 下的样式表达。
3. **克制的仪式感**：A 版的铜金、宋体大字是卖点，但只用在标题、拍品编号、成交结果上；正文与表单保持无衬线、高对比。
4. **数字可读**：金额、倒计时使用等宽数字或 `font-variant-numeric: tabular-nums`，避免跳动。
5. **动效服务于状态变化**：入场、阶段切换、价格变动才动；轮询刷新不做闪烁。尊重“减少动效”设置（`prefers-reduced-motion` 与 Electron 设置都要关掉非必要动效）。

## 2. 视觉 token

### 2.1 A · 拍卖行（深色）—— 取自 `frontend/prototypes/a-auction-house.html`

| token | 值 | 用途 |
| --- | --- | --- |
| `--ink` | `#0b0a08` | 页面底 |
| `--ink-2` | `#12100c` | 次级面板 |
| `--ink-3` | `#181510` | 卡片/输入底 |
| `--paper` | `#f2ece1` | 主文字 |
| `--paper-dim` | `#c8c1b4` | 次要文字 |
| `--muted` | `#8d8678` | 辅助说明 |
| `--gold` | `#c8a464` | 强调、主按钮描边、价格 |
| `--gold-bright` | `#e2c88f` | hover、高亮价格 |
| `--line` | `rgba(200,164,100,.18)` | 金色分隔线 |
| `--line-soft` | `rgba(242,236,225,.09)` | 普通分隔线 |
| `--serif` | `"Noto Serif SC","Songti SC","SimSun",serif` | 中文标题 |
| `--latin` | `"Cormorant Garamond",Georgia,serif` | 拍品编号、英文装饰 |
| `--sans` | `"Inter","PingFang SC","Microsoft YaHei",system-ui,sans-serif` | 正文 |
| `--ease` | `cubic-bezier(.22,.61,.36,1)` | 默认缓动 |

### 2.2 B · 市集（浅色）—— 取自 `frontend/prototypes/b-marketplace.html`

| token | 值 | 用途 |
| --- | --- | --- |
| `--canvas` | `#fbf9f5` | 页面底 |
| `--surface` | `#ffffff` | 卡片 |
| `--ink` | `#1b1916` | 主文字 |
| `--body` | `#46413a` | 正文 |
| `--muted` | `#8b8377` | 辅助说明 |
| `--line` / `--line-strong` | `#e9e2d6` / `#d8cfc0` | 分隔线 |
| `--accent` / `--accent-dark` | `#d8482a` / `#b6371b` | 主色（陶土橙）、主按钮 |
| `--accent-soft` | `#fceee9` | 强调底 |
| `--green` / `--green-soft` | `#2f7d5d` / `#e8f3ed` | 领先、成交 |
| `--radius` | `22px` | 卡片圆角 |
| `--shadow` / `--shadow-hover` | 见原型 | 卡片阴影 |
| `--sans` | `"Inter","Noto Sans SC","PingFang SC","Microsoft YaHei",system-ui,sans-serif` | 全部文字 |

### 2.3 统一语义 token（组件只用这一层）

实现时每个主题都要映射到同一组语义名，组件不直接引用原始色值：

```
--surface-page, --surface-card, --surface-input
--text-primary, --text-secondary, --text-muted
--border-default, --border-strong
--accent, --accent-hover, --accent-contrast
--state-live (竞拍中), --state-upcoming (未开拍), --state-sold (已成交), --state-unsold (已流拍), --state-leading (你已领先), --state-danger
--radius-card, --shadow-card, --shadow-card-hover
--font-display, --font-body, --font-number
```

A 版映射：`--accent` = `--gold`，`--state-live` = `--gold-bright`，`--state-unsold` 用 `--muted`（流拍是“安静的终态”，不要红色）。
B 版映射：`--accent` = `--accent`，`--state-sold` = `--green`，`--state-live` = `--accent`。

**状态色规则**：`UNSOLD` 不用红色、不用红点；红色只用于真正的错误（`danger`）。流拍与结束用中性灰。

## 3. 字体与排版

- 中文标题 A 版用 `--serif`，B 版用 `--sans` 加粗；英文/编号 A 版用 `--latin`。
- 金额：`Intl.NumberFormat("zh-CN")`，数字用 `--font-number`（tabular-nums），`¥` 只在 UI 层加。
- 字号阶梯（桌面）：正文 15px / 行高 1.6–1.7；卡片标题 18–20px；详情页大标题 36–44px（A）/ 28–32px（B）；价格主数字 32–40px。
- 1024 宽时标题缩小一级，不换行到破版。

## 4. 组件清单（先建这些，页面只组合它们）

| 组件 | 说明 |
| --- | --- |
| `PhaseBadge` | 阶段徽标：竞拍中 / 未开拍 / 结算中 / 已成交 / 已流拍 / 已结束。只读 `phase`，不自己推断 |
| `Countdown` | 基于 `serverTime` 校准；`label` 由外部传入（“距离开拍” / “距离结束”） |
| `PriceBlock` | 价格区：按 phase 显示 起拍价 / 当前价 / 成交价，不做业务判断 |
| `BidPanel` | 仅在状态机返回 `canBid` 时渲染；内部包含输入、快捷加价、提交。终态与领先态**不挂载**此组件 |
| `LeadingNotice` | “你已领先，等待其他买家出价” |
| `ResultPanel` | 成交人 / 成交价 / 成交时间；流拍文案“无人出价，本场流拍” |
| `AuctionCard` | 目录卡片，封面 + 标题 + 价格 + 徽标 + 倒计时；A/B 共用，靠 token 换皮 |
| `ImageUploader` | 1–6 张，第一张封面，拖拽/点击，失败可重试 |
| `StateView` | 统一 loading / empty / error(+retry) 容器 |
| `Toast` / `InlineError` | 统一错误出口（401 跳转、403 提示、网络错误重试） |
| `TabBar` | 交易页/用户中心 tab，激活态与标题、URL 由同一 `activeTab` 驱动 |

## 5. 交互规则（设计侧约束，与任务书 §6 对齐）

- **终态页面**：没有任何输入框、快捷加价、提交按钮、“最低可报”文案，也不留可聚焦的隐藏元素。
- **领先态**：不显示输入与提交；可显示“其他买家最低可报 ¥X”但纯文本、不可操作。
- **表单**：输入错误就地提示（inline），不弹 toast；提交中按钮 `aria-busy`，禁用重复提交；`INVALID_STEP` 保留用户输入。
- **文案**：终态用「已成交 / 已流拍 / 已结束」，禁止「已落槌」；禁止“尚无人出价 领先”这类病句。流拍的说法是“无人出价，本场流拍”。
- **会话过期**：统一跳 `/login?returnUrl=...`，并给一句“登录已过期，请重新登录”。
- **轮询**：详情 3–5 秒；页面隐藏时暂停；刷新时不清空表单、不闪烁整页（用骨架只在首次加载出现）。

## 6. 动效（GSAP 可选，见 `greensock/README.md`）

- 页面入场：hero 与卡片列表 stagger 入场，时长 0.5–0.7s，缓动 `power2.out` 或项目 `--ease`。
- 阶段切换（UPCOMING→OPEN 等）：徽标与价格区做 0.25s 淡入+轻微位移；不做整页重排动画。
- 价格变化：当前价数字做一次 0.4s 的高亮闪一下（颜色到 `--gold-bright` / `--accent`，再回落）。
- 倒计时不做动效，只做数字更新。
- **减少动效**：`prefers-reduced-motion: reduce` 或 Electron 设置开启时，所有 GSAP 动画直接跳到终态，不播放。
- 动效代码集中在 `src/motion/` 一处，组件只调用 hook（如 `useEnterStagger`），不在组件内散落 `gsap.to`。

## 7. 图标

- 统一使用 lucide（SVG）。先查 `C:/Users/huang/design-library/lucide-icons-index.md` 选图标，再取 `lucide-icons/icons/<slug>.svg`。
- 实现方式：安装 `lucide-react`，或把所需 SVG 内联进 `src/components/icons/`。**二选一，全项目统一**（推荐 `lucide-react`，tree-shaking 友好）。
- 图标默认 stroke-width 1.75；尺寸 16 / 20 / 24 三档。
- 图标旁的文字始终存在；纯图标按钮必须有 `aria-label`。

## 8. 无障碍与响应式

- 所有可点击元素可 Tab 聚焦，聚焦环用 `--accent`（A 版用 `--gold-bright`），2px outline，不要 `outline: none`。
- 状态不只靠颜色：徽标同时有文字。
- 图片有 `alt`（封面用拍品标题）。
- 断点：≥1280 桌面主布局；1024–1279 收窄侧栏；<1024 单列。Electron 默认窗口 1380×900。

## 9. 安全与渲染

- 所有用户输入（标题、地址、小区、图片 URL）由 React 文本节点渲染。**禁止** `dangerouslySetInnerHTML`。
- 图片 URL 只允许 `/uploads/...` 或 `https://` 开头，其他丢弃并显示占位图。

## 10. 设计审核清单（设计总监验收用）

- [ ] A/B 切换后，页面结构、文案、按钮数量、交互完全一致（只有颜色/字体/圆角/阴影不同）
- [ ] 终态页面 DOM 中搜不到输入框、提交按钮
- [ ] 所有状态徽标都有文字
- [ ] 减少动效开启后无 GSAP 动画残留
- [ ] 组件内无原始色值（只用语义 token）
- [ ] 图标全部来自 lucide，无手绘混用
