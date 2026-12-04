# 落槌 · 前端风格原型

两版高保真界面方向，共用同一套页面与后端契约。打开 `index.html` 可以并排预览，或直接打开单个文件全屏体验。

| 文件 | 方向 | 适合谁 |
| --- | --- | --- |
| `index.html` | 风格选择页（两版缩放预览） | 第一次看，先比较 |
| `a-auction-house.html` | A · 拍卖行：近黑 + 铜金 + 宋体大字，博物馆式拍品目录 | 强调稀缺、仪式感；卖方与高净值竞买人 |
| `b-marketplace.html` | B · 市集：暖白 + 陶土橙 + 大圆角摄影卡片 | 竞买人日常浏览，亲和、决策快 |

启动静态预览（在本目录）：

```bash
python -m http.server 8099
# 打开 http://127.0.0.1:8099/index.html
```

## 两种运行方式

- **联网体验（推荐）**：在仓库根目录运行 `.\start-local.ps1`，或分别启动 MySQL、后端 8051 和 `frontend` 的 `npm start`，然后打开 `http://127.0.0.1:8052/`。此时两版界面都会通过同源 `/api` 代理读写真实后端，支持登录、出价、审核、发布与图片上传。
- **纯视觉预览**：直接双击 HTML，或在 `?static=1` 下打开。该模式使用本地样例数据、不请求后端，并关闭入场动画，方便截图与快速对比。

演示账号：`buyer_a` / `seller_demo` / `reviewer_demo`，密码均为 `demo-password`。

## 一、后端理解（据接口文档与源码核对）

- **技术栈**：Java 21 / Spring Boot 4 / MySQL 8，默认 `http://localhost:8051`，会话 `JSESSIONID`，时间统一北京时间 `+08:00`。
- **三个角色**：`SELLER` 卖方、`REVIEWER` 审核员、`BIDDER` 竞买人；审核员不能自助注册。
- **12 个接口**：

| # | 方法与路径 | 角色 | 前端页面 |
| --- | --- | --- | --- |
| 01 | `POST /api/login` | 全部 | 登录 |
| 02 | `POST /api/seller/listings` | SELLER | 委托房源 |
| 03 | `GET /api/seller/listings` | SELLER | 我的房源（含驳回原因 / 结果） |
| 04 | `PUT /api/seller/listings/{listingId}` | SELLER | 驳回后修改重提 |
| 05 | `GET /api/reviews/pending` | REVIEWER | 审核队列 |
| 06 | `POST /api/reviews/{auctionId}` | REVIEWER | 通过 / 驳回 |
| 07 | `GET /api/auctions` | 全部 | 场次目录 |
| 08 | `GET /api/auctions/{auctionId}` | 全部 | 场次详情 + 行情（轮询） |
| 09 | `POST /api/auctions/{auctionId}/bids` | BIDDER | 出价 |
| 10 | `GET /api/auctions/{auctionId}/bids` | 全部 | 有效出价历史 |
| 11 | `POST /api/register` | 无需登录 | 注册竞买人 / 卖方 |
| 12 | `POST /api/reviews/{auctionId}/unpublish` | REVIEWER | 撤销发布 |

- **状态机**：`PENDING → APPROVED → SOLD / UNSOLD`，旁支 `REJECTED`（可重提）与 `WITHDRAWN`（撤回）。
  `phase` 是查询时刻的展示阶段：`UPCOMING / OPEN / CLOSING / SOLD / UNSOLD`。
- **出价校验顺序**（服务端判价，前端只需提示）：`AUCTION_NOT_FOUND` → `ENDED` → `NOT_STARTED` → `ALREADY_LEADING` → `PRICE_TOO_LOW`（带 `currentPrice` / `minNextPrice`）→ `INVALID_STEP`。
- **价格语义**：出价是绝对总价，首笔 ≥ 起拍价，此后 ≥ 当前价 + 一个阶梯，且 `(amount - startPrice) % step === 0`；领先者不能连续加价。
- **落槌**：截止后由后端定时任务落槌，前端通过详情接口读取 `result.outcome / winner / finalPrice`；无人出价即 `UNSOLD`。
- **筛选参数**：`title / community / address / layout / minArea / maxArea`，多条件同时生效。
- **错误约定**：`{code, message, field?}`，401 会话失效、403 角色不符、409 业务冲突、404 不可见场次。

## 二、两版共同的页面与信息架构

1. **场次目录**：开拍时间倒序；状态徽标（竞拍中 / 未开拍 / 已成交 / 已流拍）；当前价或起拍价；剩余倒计时；出价次数。
2. **场次详情**：房源信息 + 当前价 + 领先者 + 最低可报价 + 倒计时 + 出价表单 + 有效出价历史（详情每 3 秒轮询）。
3. **卖方中心**（B 版）：我的房源 / 在售、待审、驳回、已结束统计 / 驳回原因 / 修改重提 / 发布新房源。
4. **卖方委托**：标题、小区、地址、户型、面积、图片、起拍价、阶梯、开拍 / 截止（北京时间），右侧卡片实时预览。
5. **审核台**：待审资料、通过 / 驳回、已上架场次与撤销发布。
6. **登录 / 注册**：四组演示账号一键填入，注册可选竞买人 / 卖方。
7. **用户中心**：「我的」默认只保留两个入口 **我的收藏 / 历史浏览**，点击进入独立页面；下方是 **我的交易** 板块，包含 **我卖出的 / 我发布的 / 我买到的** 三个子页。收藏在卡片、列表或详情页点爱心，刷新后保留（localStorage）。
8. **收藏 / 历史页**：左侧图片与基础信息（标题、小区、户型、面积、张数），右侧实时报价（当前价、最低可报、倒计时、出价次数与领先者），可直接查看场次或取消收藏。
9. **图片上传**：委托页图片区支持 **拖拽文件** 和 **点击打开文件选择器**（`accept="image/*" multiple`），最多 6 张，第一张自动标为封面，可逐张删除。

> 收藏与足迹目前存在浏览器本地。后端还没有对应接口，落地时需要新增
> `GET/POST /api/me/favorites`、`GET /api/me/history`（或先继续用 localStorage）。

## 三、设计语言对照

| | A 拍卖行 | B 市集 |
| --- | --- | --- |
| 画布 | `#0B0A08` 暖黑 | `#FBF9F5` 暖白 |
| 强调色 | `#C8A464` 铜金 | `#D8482A` 陶土橙 |
| 语义色 | 金 = 领先 / 进行中 | 珊瑚 = 竞价，绿 = 成交 |
| 标题字体 | Noto Serif SC 300 | Noto Sans SC 700 |
| 数字字体 | Cormorant Garamond | Inter tabular |
| 圆角 | 0（直角 + 细线） | 22px（胶囊按钮） |
| 版式 | 编号式列表，行高 128px | 三列图片卡，16:11 |
| 视觉密度 | 低，留白大 | 中，摄影优先 |
| 动效 | 遮帘入场、标题逐行上移、缩略图切换、报价插入 | 卡片错峰上浮、图片缓推、收藏弹跳、滚动视差 |

动效一律基于 GSAP（`assets/gsap.min.js` + `ScrollTrigger.min.js`），并遵循三条规则：

- **入场**只做一次，不阻塞阅读；
- **状态变化**（新报价、成交）必须有明确的方向感：涨绿 / 跌红 / 金色确认；
- 悬停与点击反馈控制在 200–400ms，避免拖慢出价操作。

## 四、落地到真实前端的建议

1. **保留现有零构建结构**（`server.mjs` + 原生 HTML/CSS/JS）即可，无需引入框架；两版都是单文件，可直接拆分。
2. **接口层**：统一 `api()` 封装，按 HTTP 状态 + `code` 分支；`401` 清空本地会话回登录，`403` 隐藏对应角色入口。
3. **轮询**：详情页 3 秒刷新，标签页隐藏时暂停；倒计时用本地时钟 + `serverTime` 校正，避免客户端时间偏差。
4. **出价冲突**：409 时同屏展示 `currentPrice / minNextPrice`，自动刷新详情，保留用户输入便于重试。
5. **审核撤销**：列表与详情都要处理 `WITHDRAWN` 后的 404，避免竞买人停留在已撤销场次。
6. **可访问性**：按钮与表单保持键盘可达；`prefers-reduced-motion` 下禁用入场动画（原型已有静态模式可参考）。

## 五、原型与真实实现的差异

- 数据为写死的样例；出价、审核、发布仅演示交互反馈，不写后端。
- 目录筛选、分页、注册流程只做了视觉，未接接口。
- 图片来自 Unsplash，仅用于风格演示，不随仓库分发到生产。
- **图片上传**目前只在前端预览（`URL.createObjectURL`），刷新后不保留。真实上传需要后端提供 multipart 上传接口或对象存储签名地址，例如 `POST /api/uploads` 返回 `{ url }`，再把 URL 写入房源。
- **多图**：详情页已按「主图 + 缩略图 + 左右切换 + 张数」设计，列表卡片显示图片张数，委托页支持 3–6 张图（第一张封面）。后端目前只有单个 `imageUrl`，落地时二选一：
  1. 把 `imageUrl` 改成 `images: string[]`（推荐，路径与 `listing` 一起返回）；
  2. 过渡期让 `imageUrl` 存逗号分隔或 JSON 数组，前端解析后取第一张作封面。

## 六、参考来源（design-library）

| 方向 | 参考文件 | 取用的东西 |
| --- | --- | --- |
| A 拍卖行 | `awesome-design-md/design-md/bugatti`、`ferrari`、`apple` | 摄影优先、极大留白、细字重标题、单一强调色 |
| B 市集 | `awesome-design-md/design-md/airbnb` | 暖白画布、胶囊搜索、14–22px 卡片圆角、柔和阴影、hover 抬升 |
| 动效 | `greensock/`（GSAP 3.15） | timeline 入场、stagger、ScrollTrigger、quickTo 指针跟随、数字滚动 |
| 图标 | `lucide-icons/` | 房子、时钟、盾牌、定位、心形、箭头等线性图标（内联 SVG，按需取用） |

字体全部走 Google Fonts + 系统回退：Noto Serif SC / Noto Sans SC / Inter / JetBrains Mono / Cormorant Garamond。

## 七、本轮修订记录

1. **信息字号整体上调**：详情页规格区（面积 / 户型 / 起拍价 / 阶梯）标签 12.5px、数值 18px；列表标题、价格、出价历史、表单标签与输入值同步加大，优先保证「看得清」。
2. **输入框去黑框**：所有 `input` 聚焦时移除浏览器默认 outline，只保留组件自身的陶土橙边框 + 柔光环；避免焦点框压住左侧 `¥`。
3. **去掉数字增减箭头**：`input[type=number]` 隐藏 WebKit 内/外 spin button，并关闭 Firefox 的 `appearance:textfield`。
4. **品牌字色统一**：B 版「落槌」不再一黑一橙，统一为墨色。
5. **移除 A 版指针跟随图**：目录行不再弹出浮动照片，改为纯文字目录 + 详情画廊。
6. **多图画廊**：
   - 列表卡片右下角显示图片张数（如「6 张」）；
   - 详情页支持主图 + 缩略图切换 + 左右箭头 + `1 / 6` 计数 + 键盘 ← →；
   - A 版详情竖向胶片条改为底部横条，不再遮挡主图；
   - B 版委托表单支持 3–6 张图，第一张标「封面」，可增删；
   - 后端落地时把 `imageUrl` 扩为 `images: string[]`，或过渡期用逗号分隔。

