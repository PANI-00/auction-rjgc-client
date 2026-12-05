# 阶段 2c · 视觉与交互打磨（opencode 任务单）

> 设计总监下发。前置：阶段 2a 已通过（应用壳、认证、目录、详情、出价）。
> 必读：`docs/DESIGN_DIRECTION.md`（基础规范）、**`docs/DESIGN_POLISH.md`（本轮的主依据，冲突时以它为准）**、`FRONTEND_REFACTOR_BRIEF.md` §6 §7 §8（业务与验收不可违背）。
> 图标：`C:/Users/huang/design-library/lucide-icons-index.md`。动效：GSAP 已在 `C:/Users/huang/design-library/node_modules/gsap`（若 `web/` 未安装则 `npm i gsap`）。

## 0. 硬约束

- 只改 `web/`。不提交 git。不改后端、`frontend/`、`desktop/`。
- **业务行为不改**：状态机、出价规则、路由、接口调用、测试断言的语义全部保持。本轮只动视觉、布局、交互细节、动效、键盘。
- 不引入 UI 组件库。
- 组件内不写原始色值，只用语义 token；不写 `theme === 'a'` 分支。
- 禁止 `innerHTML`；禁止把 token 放 localStorage。
- 所有动效走 `src/motion/`；`prefers-reduced-motion` 或 prefs 关闭时必须完整可用。

## 1. 必须交付

### 1.1 视觉系统（先做，后面页面复用）
- `styles/tokens-semantic.css` 补齐 DESIGN_POLISH §3 的色值映射，A/B 各一套。
- 新增 `styles/elevation.css`：卡片的 A（1px 金线 + hover 亮线）与 B（阴影分层）规则。
- 新增 `components/ui/`：`Button`（primary / secondary / ghost / danger，含 loading、键位提示 `kbd` 插槽）、`Kbd`、`Chip`、`Input`（含左侧前缀插槽、inline error）、`Surface`（A 金线卡 / B 阴影卡，由主题 token 决定）。
- 焦点环全局样式：`:focus-visible` 2px 外描边 + 2px 偏移；禁止 `outline: none` 无替代。

### 1.2 键盘（DESIGN_POLISH §4）
- `lib/keymap.ts`：键位定义表（集中一处，不散落）。
- `hooks/useKeymap.ts`：全局监听；输入框/textarea/contenteditable 聚焦时除 `Esc` 外全部忽略。
- 实现：`/` 搜索、`j/k` 卡片焦点、`Enter` 打开、`b` 聚焦出价、`1/2/3` 快捷加价、`Esc`、`g h`、`g m`、`?` 快捷键面板、`t` 切换主题。
- `ShortcutsDialog`：`?` 打开，按分组展示，`Esc` 关闭，焦点陷阱。
- 按钮/卡片上可见 `kbd` 提示（仅在桌面宽度显示，移动端隐藏）。

### 1.3 页面打磨（按 DESIGN_POLISH §5）
- **目录页**：A 图录网格（4:5 卡，左上 `LOT 07`）；B 摄影卡（16:10）；hero；粘性筛选栏；"共 N 件"；空状态。
- **详情页**：DESIGN_POLISH §5.2 的布局。主价格衬线/粗体大字，价格变化滚动过渡；倒计时最后 60 秒变色脉冲（reduce-motion 关闭脉冲）；出价区 56px 输入框、三个快捷按钮带键位；领先态卡；终态结果横幅；出价历史时间线。
- **登录页**：A 左右分栏（左侧大图 + 宋体标题 + slogan）；B 居中卡。演示账号为角色卡（A）/chip（B），点击填充。按钮按下 scale 0.98。
- **AppShell**：顶栏视觉升级，主题切换为分段控件（A/B），品牌标识用文字 + 细线装饰，不做 emoji。

### 1.4 动效（DESIGN_POLISH §6）
- 页面切换淡入 + 上移 4px，0.4s。
- 目录卡片 stagger 0.06s。
- 详情入场：左图 1.04→1，右侧依次入场，总时长 ≤ 1s。
- 阶段切换：徽标交叉淡化 + 价格区一次高亮。
- 出价成功：按钮变成功色 + 勾选，0.6s 恢复。
- 不做循环装饰（直播红点与结算三点除外，且 reduce-motion 下关闭）。

## 2. 验收（设计总监会截图逐条看）

- [ ] `npm run typecheck`、`npm test`、`npm run build` 通过，**现有 111 个测试全部仍然通过**，不得删除或放宽断言
- [ ] 新增测试：keymap（输入框聚焦时快捷键被忽略）、ShortcutsDialog（`?` 打开、`Esc` 关闭）、Kbd 渲染
- [ ] 截图（A、B 各一组）：目录、详情（OPEN 竞买人表单态、领先态、SOLD、UNSOLD）、登录。**截图文件放 `web/screenshots/`，并在汇报中列出路径**。截图方法：`npm run dev` 后用 Edge/Chrome headless 或 playwright 截取；若都不可用，说明原因并改为提供截图脚本
- [ ] A/B 同一页面的 DOM 结构、按钮数量、文案完全一致（写一个测试或脚本比对）
- [ ] UNSOLD 页面 DOM 中无 input、无“提交”按钮、无“最低可报”、无直播红点
- [ ] 每个可聚焦元素按 Tab 可见焦点环
- [ ] `grep` 检查：组件内无 `#xxxxxx` 或 `rgba(` 原始色值（token 文件除外）
- [ ] 减少动效开启时无 gsap 调用（测试断言）
- [ ] 1024 宽截图不破版
- [ ] 没有 emoji 作为图标

## 3. 汇报

同阶段 1 的 §10：文件清单、验收逐条结果（附截图路径）、与本任务单的偏离、未完成项。不要自评“已完美”。
