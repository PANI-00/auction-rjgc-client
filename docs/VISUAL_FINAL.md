# 视觉终稿说明（设计总监）

> 视觉层由设计总监亲自完成，不再经 opencode 执行。业务逻辑未改动。

## 1. 改了什么

| 文件 | 内容 |
| --- | --- |
| `web/src/main.tsx` | 字体改为随包打包：Inter Variable、Noto Serif SC、Noto Sans SC、Cormorant Garamond（`@fontsource`），离线可用，不依赖用户本机字体。末尾加载 `design.css` |
| `web/src/styles/design.css` | **新增，视觉终稿层**。最后加载，覆盖 `app.css` 的历史规则。包含：数字 lining 化（倒计时与价格不再用 old-style 数字）、A 版纸纹、A/B 按钮、A/B 卡片、图片上的编号与徽标（A 深底金线、B 白底实心）、Chip、Kbd、出价面板、顶栏毛玻璃（B）、登录卡 |
| `web/src/components/auction/BidPanel.tsx` | 提交按钮文案：未输入金额时由 `出价 —` 改为 `出价`，不再出现孤立的破折号 |
| `web/src/styles/tokens-a.css` | A 版 `--sans` 补 Noto Sans SC 作为中文回退 |

## 2. 设计判断

- **A · 拍卖行**：夜色底 + 铜金细线 + 衬线标题；编号与价格用 Cormorant / 衬线；按钮是金底深字，hover 提亮并带金色外光；卡片 2px 圆角 + 1px 金线，hover 升起。图片上的编号是近黑半透明底 + 金细线，避免灰色玻璃块。
- **B · 市集**：暖白底 + 陶土橙主色；标题 800 字重、字距收紧；按钮为胶囊实心橙；卡片 24px 圆角、分层阴影、hover 上浮；图片上的徽标改为白底深字，保证在摄影图上可读。
- **同构**：两版 DOM 结构、文案、按钮数量不变（`theme-parity` 测试通过），只换 token 与装饰。

## 3. 验证

- `npm run typecheck`：通过
- `npm test`：32 个文件、148 个用例全部通过
- `npm run build`：通过
- 截图（A/B 各至少一组）：目录、详情（竞拍中、领先）、登录、卖方中心、审核台、交易页。

## 4. 截图工具（仅用于设计审阅）

- `web/tools/visual/serve.mjs`：本地静态服务 + 假数据 API，**不进入生产构建**。
  - 启动：`npm run build` 后 `node tools/visual/serve.mjs 5199`
  - 角色：访问 `/__as/BIDDER`、`/__as/SELLER`、`/__as/REVIEWER`
  - 主题：访问 `/__theme/a` 或 `/__theme/b`（同时关闭减少动效以便截图）
- 截图使用 Edge headless，每次使用独立 profile 目录，避免干扰用户已打开的 Edge 会话。
- 截图输出在 `web/screenshots/`。

## 5. 已知遗留（建议后续处理）

- `app.css` 有大量重复规则（如 `.card-foot`、`.phase-badge`、`.bid-panel` 各出现两次以上），当前依赖 `design.css` 覆盖。建议后续把 `design.css` 的规则合并回 `app.css` 并删除历史重复项，避免维护成本。
- 轮播、价格滚动、出价成功反馈等动效无法通过静态截图验证，需要在浏览器里实际操作确认。
- 后端图片仍只有封面，第 2–6 张图仅本机可见（见 `docs/BACKEND_CHANGES.md`）。
