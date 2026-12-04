# 落槌前端

这是独立的商品房竞拍前端工程。需要 Node.js 20 或更新版本。

先启动后端的 `http://localhost:8051`，然后在前端工程根目录运行下面的命令。

```bash
npm run dev
```

打开 `http://localhost:8052`。前端使用纯 HTML、CSS 和 JavaScript，由 `server.mjs` 提供静态文件，并将同源的 `/api/` 请求转发到后端。需要切换后端时，在启动前设置 `BACKEND_URL`。

默认打开的是新版 `prototypes` 目录（A 拍卖行 / B 市集）。旧版界面仍保留在 `/legacy/`。

登录页填入演示账号即可进入：`buyer_a`（竞买人）、`seller_demo`（卖方）、`reviewer_demo`（审核员），密码均为 `demo-password`。卖方可以发布、重提房源，审核员可以通过/驳回/撤销，竞买人可以查看场次、出价和读取历史。

本机图片上传会写入仓库的 `.local/uploads`，由 `/uploads/*` 回读；房源图片的首图地址同时写入数据库。

模拟两名竞买人同时出价时，用两个独立的浏览器窗口会话，例如普通窗口和隐私窗口，各自登录一个账号（不要把 JSESSIONID 互相覆盖）。

## 检查源码

```bash
npm run check
```
