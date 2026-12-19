# 落槌 · 桌面版（Electron）

Electron 通过 `lot://app/` 加载 `web/dist`，窗口使用自定义无边框标题栏；顶栏可拖拽，设置面板提供主题、缩放与减少动效。不再加载 `frontend/prototypes`。

## 启动

```bash
cd desktop
npm install
npm start
```

`prestart` 会先执行 `npm --prefix ../web run build`，确保 `web/dist` 是最新产物。开发模式后端地址为 `http://127.0.0.1:8051`。

如果已经拿到 `release\LotAuction-Setup-1.2.1.exe`，直接安装即可；安装版自带 JRE、MySQL 和后端，首次启动监听 `33306` / `18051`，不依赖仓库目录。

首次安装 Electron 较慢；网络受限时可使用镜像：

```powershell
$env:ELECTRON_MIRROR="https://npmmirror.com/mirrors/electron/"
npm install
```

## 设置

右上角设置按钮打开面板：

- **外观主题**：拍卖行（深色铜金）/ 市集（浅色陶土橙），切换后窗口背景与 web 主题同步
- **缩放比例**：90% / 100% / 110% / 125%
- **减少动效**：写入 web 的 `lot.prefs`，关闭过渡与入场动画
- **本地数据**：清除收藏（`lot.favorites`）、足迹（`lot.history`）、本机图片缓存（`lot.images.*`）
- **关于**：版本与后端地址

桌面设置保存在 Electron `userData/settings.json`；主题与动效会通过启动参数同步到 web 的 `localStorage`。安装版每次启动都会在 MySQL 就绪后自动执行 `resources/db/migrate-*.sql`，因此旧数据目录可以原地升级；「关于」会显示后端地址与构建提交号。

## 窗口与代理

- 无系统边框（`frame: false`），自绘设置 / 最小化 / 最大化 / 关闭
- 顶栏空白区域可拖动，按钮、搜索框与窗口控件保持可点击
- 窗口背景色随主题变化，启动时不会闪白 / 闪黑
- 主进程通过 `lot://` 协议提供 `web/dist` 静态文件，并为 BrowserRouter 深链接回退 `index.html`
- `/api/*` 与 `/api/uploads` 由主进程代理到后端，`JSESSIONID` 保存在主进程 Cookie 容器中，页面内不需要处理 CORS
- `/uploads/*` 从本机上传目录回读；开发模式为 `.local/uploads`，安装版为 `userData/uploads`

后端未启动时登录页会给出连接提示；先启动后端即可。
