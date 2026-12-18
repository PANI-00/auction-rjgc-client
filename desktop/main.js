const { app, BrowserWindow, ipcMain, protocol, dialog } = require("electron");
const path = require("node:path");
const fs = require("node:fs");
const net = require("node:net");
const { spawn, spawnSync } = require("node:child_process");

const IS_PACKAGED = app.isPackaged;
if (IS_PACKAGED) {
  app.setPath("userData", path.join(process.env.APPDATA || app.getPath("appData"), "LotAuction"));
}
const RESOURCES = process.resourcesPath;
const WEB_DIST = IS_PACKAGED
  ? path.join(RESOURCES, "web")
  : path.join(__dirname, "..", "web", "dist");
const UPLOADS = IS_PACKAGED
  ? path.join(app.getPath("userData"), "uploads")
  : path.join(__dirname, "..", ".local", "uploads");
const BACKEND = new URL(process.env.BACKEND_URL || (IS_PACKAGED ? "http://127.0.0.1:18051" : "http://127.0.0.1:8051"));
const MYSQL_PORT = 33306;
const BACKEND_PORT = 18051;
const cookieJar = new Map();
const THEMES = new Set(["a", "b"]);
const DEFAULTS = { theme: "b", zoom: 1, reduceMotion: false };

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".ico": "image/x-icon",
  ".map": "application/json; charset=utf-8",
};

let win = null;
let settings = { ...DEFAULTS };

protocol.registerSchemesAsPrivileged([
  { scheme: "lot", privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true } },
]);

function settingsFile() {
  return path.join(app.getPath("userData"), "settings.json");
}

function loadSettings() {
  try {
    return { ...DEFAULTS, ...JSON.parse(fs.readFileSync(settingsFile(), "utf8")) };
  } catch {
    return { ...DEFAULTS };
  }
}

function saveSettings() {
  try {
    const file = settingsFile();
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(settings, null, 2));
  } catch {}
}

const chromeColor = (theme) => (theme === "a" ? "#0b0a08" : "#fbf9f5");
const pageUrl = (theme) => {
  const safeTheme = THEMES.has(theme) ? theme : DEFAULTS.theme;
  const motion = settings.reduceMotion ? "on" : "system";
  return `lot://app/?theme=${safeTheme}&motion=${motion}`;
};

function cookieHeader() {
  return [...cookieJar.entries()].map(([name, value]) => `${name}=${value}`).join("; ");
}

function rememberCookies(headers) {
  const lines = typeof headers.getSetCookie === "function" ? headers.getSetCookie() : [];
  for (const line of lines) {
    const pair = line.split(";")[0];
    const index = pair.indexOf("=");
    if (index > 0) {
      cookieJar.set(pair.slice(0, index).trim(), pair.slice(index + 1).trim());
    }
  }
}

async function proxyApi(request) {
  const url = new URL(request.url);
  const headers = {};
  const contentType = request.headers.get("content-type");
  if (contentType) headers["content-type"] = contentType;
  const cookie = cookieHeader();
  if (cookie) headers.cookie = cookie;
  const method = request.method.toUpperCase();
  const body = method === "GET" || method === "HEAD" ? undefined : Buffer.from(await request.arrayBuffer());
  try {
    const upstream = await fetch(new URL(url.pathname + url.search, BACKEND), {
      method,
      headers,
      body,
      redirect: "manual",
    });
    rememberCookies(upstream.headers);
    const responseHeaders = new Headers();
    for (const name of ["content-type", "cache-control", "location"]) {
      const value = upstream.headers.get(name);
      if (value) responseHeaders.set(name, value);
    }
    return new Response(upstream.body, { status: upstream.status, headers: responseHeaders });
  } catch {
    return new Response(JSON.stringify({
      code: "BACKEND_UNAVAILABLE",
      message: "暂时无法连接后端，请确认后端服务已启动",
    }), { status: 502, headers: { "content-type": "application/json; charset=utf-8" } });
  }
}

async function handleUpload(request) {
  try {
    const body = JSON.parse(Buffer.from(await request.arrayBuffer()).toString("utf8"));
    const match = /^data:image\/(png|jpeg|jpg|webp);base64,(.+)$/i.exec(String(body.data || ""));
    if (!match) {
      return new Response(JSON.stringify({ code: "INVALID_IMAGE", message: "图片格式不支持" }),
        { status: 400, headers: { "content-type": "application/json; charset=utf-8" } });
    }
    const ext = match[1].toLowerCase() === "png" ? "png" : match[1].toLowerCase() === "webp" ? "webp" : "jpg";
    const buffer = Buffer.from(match[2], "base64");
    if (buffer.length > 8 * 1024 * 1024) {
      return new Response(JSON.stringify({ code: "IMAGE_TOO_LARGE", message: "图片超过 8MB" }),
        { status: 413, headers: { "content-type": "application/json; charset=utf-8" } });
    }
    fs.mkdirSync(UPLOADS, { recursive: true });
    const name = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}.${ext}`;
    fs.writeFileSync(path.join(UPLOADS, name), buffer);
    return new Response(JSON.stringify({ url: `/uploads/${name}` }),
      { status: 201, headers: { "content-type": "application/json; charset=utf-8" } });
  } catch {
    return new Response(JSON.stringify({ code: "INVALID_BODY", message: "上传请求格式错误" }),
      { status: 400, headers: { "content-type": "application/json; charset=utf-8" } });
  }
}

async function servePrototype(request) {
  const url = new URL(request.url);
  const pathname = decodeURIComponent(url.pathname);
  if (pathname.startsWith("/api/uploads") && request.method === "POST") {
    return handleUpload(request);
  }
  if (pathname.startsWith("/api/")) {
    return proxyApi(request);
  }

  const isUpload = pathname.startsWith("/uploads/");
  const root = isUpload ? UPLOADS : WEB_DIST;
  const relative = (isUpload ? pathname.slice("/uploads/".length) : pathname.replace(/^\/+/, "")) || "index.html";
  const base = path.resolve(root);
  let file = path.resolve(base, relative);
  if (file !== base && !file.startsWith(base + path.sep)) {
    return new Response("Forbidden", { status: 403 });
  }

  // BrowserRouter 的深链接（/auctions/1、/me/trades）回退到 index.html。
  if (!isUpload && !path.extname(relative) && !fs.existsSync(file)) {
    file = path.join(base, "index.html");
  }

  // 本机上传优先；找不到时回退到后端 /uploads 静态资源。
  if (isUpload && !fs.existsSync(file)) {
    return proxyApi(request);
  }

  try {
    const data = fs.readFileSync(file);
    const type = MIME[path.extname(file).toLowerCase()] || "application/octet-stream";
    return new Response(data, { headers: { "content-type": type } });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}

/* ---------- packaged runtime: MySQL + Spring Boot ---------- */
let splash = null;
let splashText = "正在准备本地服务…";
let mysqlProcess = null;
let backendProcess = null;

const runtime = IS_PACKAGED ? {
  mysqlDir: path.join(RESOURCES, "mysql"),
  mysqlData: path.join(app.getPath("userData"), "mysql-data"),
  java: path.join(RESOURCES, "jre", "bin", "java.exe"),
  jar: path.join(RESOURCES, "backend", "backend.jar"),
  dbDir: path.join(RESOURCES, "db"),
  logs: path.join(app.getPath("userData"), "logs"),
} : null;

function backendCommit() {
  try {
    const file = IS_PACKAGED
      ? path.join(RESOURCES, "backend", "backend.commit")
      : path.join(__dirname, "..", "release-runtime", "backend.commit");
    return fs.readFileSync(file, "utf8").trim();
  } catch {
    return "";
  }
}

function splashHtml() {
  return `<!doctype html><html><head><meta charset="utf-8"><style>
  html,body{margin:0;height:100%;background:#0b0a08;color:#f2ece1;font-family:"Microsoft YaHei UI","Microsoft YaHei",sans-serif;overflow:hidden}
  body{border:1px solid #3a3224;box-sizing:border-box;padding:34px 38px;display:flex;flex-direction:column;justify-content:center}
  .brand{font-size:30px;font-weight:700;letter-spacing:.18em;color:#c8a464}
  .latin{margin-top:7px;font-size:9px;letter-spacing:.28em;color:#8d8678}
  .line{width:48px;height:2px;background:#c8a464;margin:20px 0 18px}
  #status{font-size:13px;letter-spacing:.04em;color:#f2ece1}
  .hint{margin-top:12px;font-size:10px;color:#8d8678}
  </style></head><body>
  <div class="brand">落 槌</div><div class="latin">PROPERTY AUCTION</div>
  <div class="line"></div><div id="status">${splashText}</div>
  <div class="hint">首次启动会初始化本地数据库，请稍候</div>
  </body></html>`;
}

function showSplash() {
  splash = new BrowserWindow({
    width: 460,
    height: 252,
    frame: false,
    resizable: false,
    show: true,
    backgroundColor: "#0b0a08",
    icon: path.join(__dirname, "assets", "icon.ico"),
    webPreferences: { contextIsolation: true, nodeIntegration: false },
  });
  splash.loadURL("data:text/html;charset=utf-8," + encodeURIComponent(splashHtml()));
  splash.webContents.once("did-finish-load", () => setSplash(splashText));
}

function setSplash(text) {
  splashText = text;
  if (!splash || splash.isDestroyed()) return;
  splash.webContents
    .executeJavaScript(`document.getElementById("status").textContent=${JSON.stringify(text)}`)
    .catch(() => {});
}

function portOpen(port) {
  return new Promise((resolve) => {
    const socket = net.connect({ host: "127.0.0.1", port });
    const finish = (value) => {
      socket.removeAllListeners();
      socket.destroy();
      resolve(value);
    };
    socket.setTimeout(450);
    socket.once("connect", () => finish(true));
    socket.once("error", () => finish(false));
    socket.once("timeout", () => finish(false));
  });
}

async function waitForPort(port, timeoutMs, label) {
  const started = Date.now();
  let last = -1;
  while (Date.now() - started < timeoutMs) {
    if (await portOpen(port)) return true;
    const left = Math.ceil((timeoutMs - (Date.now() - started)) / 1000);
    if (left !== last) {
      last = left;
      setSplash(`${label}… ${left}s`);
    }
    await new Promise((resolve) => setTimeout(resolve, 400));
  }
  return portOpen(port);
}

function startMysql() {
  const mysqld = path.join(runtime.mysqlDir, "bin", "mysqld.exe");
  const mysql = path.join(runtime.mysqlDir, "bin", "mysql.exe");
  if (!fs.existsSync(mysqld) || !fs.existsSync(mysql)) {
    throw new Error("安装包缺少 MySQL 运行文件，请重新安装。");
  }
  fs.mkdirSync(runtime.mysqlData, { recursive: true });
  fs.mkdirSync(runtime.logs, { recursive: true });
  if (!fs.existsSync(path.join(runtime.mysqlData, "mysql"))) {
    setSplash("正在初始化数据库…");
    const initLog = path.join(runtime.logs, "mysql-init.log");
    const initialized = spawnSync(mysqld, [
      "--initialize-insecure",
      `--basedir=${runtime.mysqlDir}`,
      `--datadir=${runtime.mysqlData}`,
      `--log-error=${initLog}`,
    ], { windowsHide: true, stdio: "ignore" });
    if (initialized.status !== 0) {
      throw new Error(`数据库初始化失败，请查看日志：${initLog}`);
    }
  }
  const mysqlLog = fs.openSync(path.join(runtime.logs, "mysql.log"), "a");
  mysqlProcess = spawn(mysqld, [
    `--basedir=${runtime.mysqlDir}`,
    `--datadir=${runtime.mysqlData}`,
    `--port=${MYSQL_PORT}`,
    "--bind-address=127.0.0.1",
    "--mysqlx=0",
  ], { windowsHide: true, stdio: ["ignore", mysqlLog, mysqlLog] });
}

function runSql(mysql, file) {
  const sql = fs.readFileSync(file);
  const result = spawnSync(mysql, [
    `--port=${MYSQL_PORT}`,
    "-u", "root",
    "--skip-password",
    "--default-character-set=utf8mb4",
  ], { input: sql, windowsHide: true, stdio: ["pipe", "ignore", "pipe"] });
  if (result.status !== 0) {
    const detail = result.stderr ? result.stderr.toString("utf8").slice(0, 500) : "";
    throw new Error(`导入 ${path.basename(file)} 失败。\n${detail}`);
  }
}

async function ensureServices() {
  if (!(await portOpen(MYSQL_PORT))) {
    setSplash("正在启动 MySQL…");
    startMysql();
    if (!(await waitForPort(MYSQL_PORT, 60000, "正在启动 MySQL"))) {
      throw new Error(`MySQL 未能在 60 秒内启动。\n请查看日志：${path.join(runtime.logs, "mysql.log")}`);
    }
  }
  const mysql = path.join(runtime.mysqlDir, "bin", "mysql.exe");
  const marker = path.join(runtime.mysqlData, ".seeded");
  if (!fs.existsSync(marker)) {
    setSplash("正在写入演示数据…");
    runSql(mysql, path.join(runtime.dbDir, "schema.sql"));
    runSql(mysql, path.join(runtime.dbDir, "demo-user.sql"));
    runSql(mysql, path.join(runtime.dbDir, "demo-data.sql"));
    fs.writeFileSync(marker, new Date().toISOString(), "utf8");
  }
  const migrations = fs.readdirSync(runtime.dbDir)
    .filter((name) => /^migrate-.*\.sql$/.test(name))
    .sort();
  for (const name of migrations) {
    runSql(mysql, path.join(runtime.dbDir, name));
  }
  if (!(await portOpen(BACKEND_PORT))) {
    setSplash("正在启动后端…");
    const log = fs.openSync(path.join(runtime.logs, "backend.log"), "a");
    backendProcess = spawn(runtime.java, [
      "-jar", runtime.jar,
      `--server.port=${BACKEND_PORT}`,
      "--server.address=127.0.0.1",
    ], {
      windowsHide: true,
      stdio: ["ignore", log, log],
      env: {
        ...process.env,
        DB_URL: `jdbc:mysql://127.0.0.1:${MYSQL_PORT}/property_auction`,
        DB_USERNAME: "root",
        DB_PASSWORD: "",
        // 安装包不内置 Redis；默认关闭搜索缓存（回源 MySQL），需要时用环境变量显式开启。
        AUCTION_SEARCH_CACHE_ENABLED: process.env.AUCTION_SEARCH_CACHE_ENABLED || "false",
      },
    });
    if (!(await waitForPort(BACKEND_PORT, 180000, "正在启动后端"))) {
      throw new Error(`后端未能在 180 秒内启动。\n请查看日志：${path.join(runtime.logs, "backend.log")}`);
    }
  }
}

function stopServices() {
  if (backendProcess) {
    try { backendProcess.kill(); } catch {}
    backendProcess = null;
  }
  if (mysqlProcess) {
    try {
      spawnSync(path.join(runtime.mysqlDir, "bin", "mysqladmin.exe"), [
        `--port=${MYSQL_PORT}`, "-u", "root", "--skip-password", "shutdown",
      ], { windowsHide: true, timeout: 5000 });
    } catch {}
    mysqlProcess = null;
  }
}

function createWindow() {
  win = new BrowserWindow({
    width: 1380,
    height: 900,
    minWidth: 1020,
    minHeight: 700,
    frame: false,
    resizable: true,
    show: false,
    title: "落槌 · 商品房竞拍",
    icon: path.join(__dirname, "assets", "icon.ico"),
    backgroundColor: chromeColor(settings.theme),
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  win.loadURL(pageUrl(settings.theme));
  win.setTitle("落槌 · 商品房竞拍");
  win.on("page-title-updated", (event) => event.preventDefault());

  win.once("ready-to-show", () => {
    win.show();
    win.webContents.setZoomFactor(settings.zoom);
  });

  win.webContents.on("did-finish-load", () => {
    win.webContents.setZoomFactor(settings.zoom);
    win.webContents.send("win:maximized", win.isMaximized());
  });

  win.on("maximize", () => win.webContents.send("win:maximized", true));
  win.on("unmaximize", () => win.webContents.send("win:maximized", false));
}

app.setName("落槌");
app.setAppUserModelId("com.lot.auction");

const hasLock = app.requestSingleInstanceLock();
if (!hasLock) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (!win) return;
    if (win.isMinimized()) win.restore();
    win.show();
    win.focus();
  });
}

app.whenReady().then(async () => {
  settings = loadSettings();
  const argTheme = process.argv.find((arg) => arg.startsWith("--theme="))?.split("=")[1];
  if (argTheme && THEMES.has(argTheme)) settings.theme = argTheme;

  protocol.handle("lot", servePrototype);

  if (IS_PACKAGED) {
    showSplash();
    try {
      await ensureServices();
      setSplash("正在打开落槌…");
    } catch (error) {
      if (splash && !splash.isDestroyed()) splash.destroy();
      splash = null;
      dialog.showErrorBox("落槌启动失败", String(error && error.message ? error.message : error));
      app.quit();
      return;
    }
    if (splash && !splash.isDestroyed()) splash.close();
    splash = null;
  }

  createWindow();

  if (process.argv.includes("--shot")) {
    win.webContents.once("did-finish-load", () => {
      setTimeout(async () => {
        try {
          if (process.argv.includes("--shot-settings")) {
            await win.webContents.executeJavaScript("document.getElementById('dt-open')?.click()");
            await new Promise((resolve) => setTimeout(resolve, 500));
          }
          if (process.argv.includes("--switch")) {
            const targetTheme = settings.theme === "a" ? "b" : "a";
            await win.webContents.executeJavaScript(`document.querySelector('.dt-theme[data-theme="${targetTheme}"]')?.click()`);
            await new Promise((resolve) => setTimeout(resolve, 2600));
          }
          if (process.argv.includes("--shot-login")) {
            await win.webContents.executeJavaScript(`
              (function () {
                const form = document.querySelector(".auth-form");
                if (!form) return false;
                const inputs = form.querySelectorAll("input");
                const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set;
                setter.call(inputs[0], "buyer_a");
                inputs[0].dispatchEvent(new Event("input", { bubbles: true }));
                setter.call(inputs[1], "demo-password");
                inputs[1].dispatchEvent(new Event("input", { bubbles: true }));
                form.requestSubmit();
                return true;
              })()
            `);
            await new Promise((resolve) => setTimeout(resolve, 4000));
          }
          if (process.argv.includes("--shot-detail")) {
            await win.webContents.executeJavaScript("location.assign('/auctions/1')");
            await new Promise((resolve) => setTimeout(resolve, 2500));
          }
          const image = await win.webContents.capturePage();
          fs.writeFileSync(path.join(__dirname, `shot-${settings.theme}.png`), image.toPNG());
        } catch (error) {
          console.error("capture failed", error);
        }
        app.quit();
      }, 3200);
    });
  }

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

app.on("before-quit", () => {
  if (IS_PACKAGED) stopServices();
});

ipcMain.handle("app:get-state", () => ({
  ...settings,
  backendCommit: backendCommit(),
  backendUrl: BACKEND.origin,
}));

ipcMain.handle("app:set-theme", (_event, theme) => {
  if (!THEMES.has(theme) || theme === settings.theme) return settings;
  settings.theme = theme;
  saveSettings();
  if (win) {
    win.setBackgroundColor(chromeColor(theme));
    win.loadURL(pageUrl(theme));
  }
  return settings;
});

ipcMain.handle("app:set-zoom", (_event, zoom) => {
  settings.zoom = Math.min(1.5, Math.max(0.8, Number(zoom) || 1));
  saveSettings();
  if (win) win.webContents.setZoomFactor(settings.zoom);
  return settings;
});

ipcMain.handle("app:set-reduce-motion", (_event, value) => {
  settings.reduceMotion = Boolean(value);
  saveSettings();
  if (win) win.loadURL(pageUrl(settings.theme));
  return settings;
});

ipcMain.on("win:minimize", () => win?.minimize());
ipcMain.on("win:toggle-max", () => {
  if (!win) return;
  if (win.isMaximized()) win.unmaximize();
  else win.maximize();
});
ipcMain.on("win:close", () => win?.close());
