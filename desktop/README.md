# 落槌 · 桌面版（Electron）

把 `frontend/prototypes` 里的两套主题套进 Electron，窗口顶部使用自定义无边框标题栏，跟随主题变色，没有系统默认的黑条。

## 启动

开发模式推荐在仓库根目录运行 `.\start-local.ps1`（会检查并启动 MySQL、后端 8051、前端 8052 和桌面端）。

如果已经拿到 `release\LotAuction-Setup-1.0.0.exe`，直接安装即可；安装版自带 JRE、MySQL 和后端，首次启动会监听 33306 / 18051，不依赖仓库目录。

只启动桌面端：

```bash
cd D:\projecthub\auction-rjgc\desktop
npm install
npm start
```

首次运行会下载 Electron，之后启动很快。如果公司网络或 GitHub 超时，用镜像：

```powershell
$env:ELECTRON_MIRROR="https://npmmirror.com/mirrors/electron/"
npm install
```

## 设置

右上角滑杆图标打开设置：

- **外观主题**：拍卖行（深色铜金）/ 市集（浅色陶土橙），切换后窗口立即换主题，标题栏和窗口控件同步换色
- **缩放比例**：90% / 100% / 110% / 125%
- **减少动效**：关闭过渡与入场动画
- **本地数据**：清除收藏、清除浏览足迹
- **关于**：版本与后端地址

设置保存在 Electron 的 `userData/settings.json`，下次启动沿用。

## 窗口

- 无系统边框（`frame: false`），自绘窗口控件：设置 / 最小化 / 最大化 / 关闭
- 整个顶栏空白区域都可以拖动窗口，按钮、搜索框和窗口控件保持可点击
- 窗口背景色随主题变化，启动时不会闪白/闪黑
- 页面右上角为窗口控件预留了空间，导航和登录按钮不会被挡住

## 联网版说明

- 桌面版加载 `frontend/prototypes` 的两套主题，并把 `/api/*` 通过主进程转发到 `http://127.0.0.1:8051`；JSESSIONID 由主进程 Cookie 容器保存，页面内不需要 CORS。
- 房源、登录、出价、审核、发布都读写真实 MySQL 数据；本机上传的图片写入 `.local/uploads`，通过 `/uploads/*` 回读。
- 收藏、浏览足迹和每套房源的附加图片列表保存在页面 `localStorage`；主题切换不会丢失。
- 后端未启动时登录页会给出连接提示；先运行仓库根目录的 `start-local.ps1` 可一次拉起 MySQL、后端、前端和桌面端。
