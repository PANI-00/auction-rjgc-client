const { contextBridge, ipcRenderer } = require("electron");

const api = {
  getState: () => ipcRenderer.invoke("app:get-state"),
  setTheme: (theme) => ipcRenderer.invoke("app:set-theme", theme),
  setZoom: (zoom) => ipcRenderer.invoke("app:set-zoom", zoom),
  setReduceMotion: (value) => ipcRenderer.invoke("app:set-reduce-motion", value),
  minimize: () => ipcRenderer.send("win:minimize"),
  toggleMax: () => ipcRenderer.send("win:toggle-max"),
  close: () => ipcRenderer.send("win:close"),
  onMaximized: (callback) => ipcRenderer.on("win:maximized", (_event, value) => callback(Boolean(value))),
};

contextBridge.exposeInMainWorld("lotDesktop", api);

const FAV_KEY = "lot.favorites";
const HIST_KEY = "lot.history";
const IMAGE_PREFIX = "lot.images.";

// 在页面脚本启动前把 Electron 侧主题/动效偏好写入 web 的 localStorage。
try {
  const params = new URLSearchParams(location.search);
  const theme = params.get("theme");
  if (theme === "a" || theme === "b") {
    localStorage.setItem("lot.theme", theme);
  }
  const motion = params.get("motion");
  if (motion === "on" || motion === "system") {
    let prefs = {};
    try {
      const raw = localStorage.getItem("lot.prefs");
      prefs = raw ? JSON.parse(raw) : {};
      if (!prefs || typeof prefs !== "object") prefs = {};
    } catch {
      prefs = {};
    }
    prefs.reduceMotion = motion;
    localStorage.setItem("lot.prefs", JSON.stringify(prefs));
  }
} catch {}

const icons = {
  settings: '<svg viewBox="0 0 24 24"><path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.2"/><circle cx="7" cy="17" r="2.2"/></svg>',
  min: '<svg viewBox="0 0 24 24"><path d="M6 12h12"/></svg>',
  max: '<svg viewBox="0 0 24 24"><rect x="6" y="6" width="12" height="12" rx="1.6"/></svg>',
  close: '<svg viewBox="0 0 24 24"><path d="M7 7l10 10M17 7 7 17"/></svg>',
};

function styleText(theme) {
  return `
#dt-drag{position:fixed;top:0;left:0;right:0;height:10px;z-index:99998;-webkit-app-region:drag}
#dt-chrome{position:fixed;top:9px;right:14px;z-index:100000;display:flex;align-items:center;gap:1px;height:36px;padding:0 3px 0 4px;border-radius:11px;background:var(--dt-chrome-bg);border:1px solid var(--dt-chrome-border);box-shadow:0 10px 26px -18px rgba(0,0,0,.5);color:var(--dt-chrome-fg);-webkit-app-region:drag;font-family:"Inter","Noto Sans SC",system-ui,sans-serif}
#dt-chrome button{width:30px;height:30px;border:0;background:transparent;color:inherit;border-radius:8px;display:grid;place-items:center;cursor:pointer;-webkit-app-region:no-drag;transition:background .18s,color .18s}
#dt-chrome button:hover{background:var(--dt-hover)}
#dt-chrome svg{width:14px;height:14px;stroke:currentColor;fill:none;stroke-width:1.7;stroke-linecap:round}
#dt-chrome .dt-sep{width:1px;height:16px;background:var(--dt-chrome-border);margin:0 3px}
#dt-chrome .dt-close:hover{background:#b83a2c;color:#fff}
#dt-scrim{position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.3);opacity:0;pointer-events:none;transition:opacity .25s}
#dt-scrim.open{opacity:1;pointer-events:auto}
#dt-panel{position:fixed;top:56px;right:14px;bottom:14px;width:min(360px,calc(100vw - 28px));z-index:100001;display:flex;flex-direction:column;background:var(--dt-panel-bg);color:var(--dt-panel-fg);border:1px solid var(--dt-chrome-border);border-radius:16px;box-shadow:0 32px 80px -32px rgba(0,0,0,.6);font-family:"Inter","Noto Sans SC",system-ui,sans-serif;opacity:0;transform:translateY(-8px);pointer-events:none;transition:opacity .22s,transform .22s;overflow:hidden}
#dt-panel.open{opacity:1;transform:none;pointer-events:auto}
#dt-panel .dt-head{display:flex;align-items:center;justify-content:space-between;padding:16px 18px;border-bottom:1px solid var(--dt-panel-line)}
#dt-panel .dt-head strong{display:block;font-size:17px;font-weight:600;margin-top:3px}
#dt-panel .dt-kicker{font-size:9px;letter-spacing:.22em;color:var(--dt-panel-muted);text-transform:uppercase}
#dt-panel .dt-x{width:28px;height:28px;border:0;background:transparent;color:var(--dt-panel-muted);border-radius:8px;display:grid;place-items:center;cursor:pointer}
#dt-panel .dt-x:hover{background:var(--dt-hover);color:var(--dt-panel-fg)}
#dt-panel .dt-x svg{width:14px;height:14px;stroke:currentColor;fill:none;stroke-width:1.7}
#dt-panel .dt-body{padding:4px 18px 18px;overflow:auto;scrollbar-width:thin;scrollbar-color:var(--dt-panel-line) transparent}
#dt-panel .dt-body::-webkit-scrollbar{width:6px}
#dt-panel .dt-body::-webkit-scrollbar-track{background:transparent}
#dt-panel .dt-body::-webkit-scrollbar-thumb{background:var(--dt-chrome-border);border-radius:99px;border:2px solid transparent;background-clip:padding-box}
#dt-panel .dt-body::-webkit-scrollbar-thumb:hover{background:var(--dt-accent);background-clip:padding-box}
#dt-panel section{padding:15px 0;border-bottom:1px solid var(--dt-panel-line)}
#dt-panel section:last-child{border-bottom:0}
#dt-panel h4{margin:0 0 11px;font-size:10.5px;font-weight:600;letter-spacing:.14em;text-transform:uppercase;color:var(--dt-panel-muted)}
.dt-themes{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.dt-theme{border:1px solid var(--dt-panel-line);background:var(--dt-card);border-radius:12px;padding:12px;text-align:left;color:inherit;cursor:pointer;display:flex;flex-direction:column;gap:3px;transition:border-color .2s,transform .2s}
.dt-theme:hover{border-color:var(--dt-accent);transform:translateY(-1px)}
.dt-theme.on{border-color:var(--dt-accent);box-shadow:0 0 0 1px var(--dt-accent) inset}
.dt-theme .sw{width:26px;height:26px;border-radius:50%;display:block;margin-bottom:5px}
.dt-theme .sw.a{background:linear-gradient(135deg,#0b0a08 55%,#c8a464 55%)}
.dt-theme .sw.b{background:linear-gradient(135deg,#fbf9f5 55%,#d8482a 55%);border:1px solid #e9e2d6}
.dt-theme b{font-size:13px;font-weight:600}
.dt-theme em{font-style:normal;font-size:10.5px;color:var(--dt-panel-muted)}
.dt-row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:9px 0;font-size:13px}
.dt-row + .dt-row{border-top:1px dashed var(--dt-panel-line)}
.dt-seg{display:flex;gap:4px}
.dt-seg button{border:1px solid var(--dt-panel-line);background:transparent;color:inherit;font-size:11px;padding:4px 7px;border-radius:7px;cursor:pointer}
.dt-seg button.on{background:var(--dt-accent);border-color:var(--dt-accent);color:#fff}
html[data-dt-theme="a"] .dt-seg button.on{color:#161208}
.dt-switch{width:40px;height:22px;border-radius:99px;border:1px solid var(--dt-panel-line);background:var(--dt-hover);position:relative;cursor:pointer;transition:background .2s,border-color .2s}
.dt-switch::after{content:"";position:absolute;top:2px;left:2px;width:16px;height:16px;border-radius:50%;background:var(--dt-panel-muted);transition:left .2s,background .2s}
.dt-switch.on{background:var(--dt-accent);border-color:var(--dt-accent)}
.dt-switch.on::after{left:20px;background:#fff}
.dt-clear{width:100%;display:flex;justify-content:space-between;align-items:center;padding:10px 12px;margin-top:7px;border:1px solid var(--dt-panel-line);background:transparent;color:inherit;border-radius:9px;font-size:12.5px;cursor:pointer;transition:border-color .2s,color .2s}
.dt-clear:hover{border-color:var(--dt-accent);color:var(--dt-accent)}
.dt-clear b{font-weight:600;color:var(--dt-panel-muted)}
.dt-about{margin:0;font-size:12px;line-height:1.95;color:var(--dt-panel-muted)}
html.dt-reduce *{animation:none!important;transition:none!important}
html[data-dt-theme="a"]{--dt-chrome-bg:rgba(18,16,12,.94);--dt-chrome-border:rgba(200,164,100,.24);--dt-chrome-fg:#f2ece1;--dt-hover:rgba(200,164,100,.12);--dt-accent:#c8a464;--dt-panel-bg:#12100c;--dt-panel-fg:#f2ece1;--dt-panel-muted:#8d8678;--dt-panel-line:rgba(200,164,100,.16);--dt-card:#181510}
html[data-dt-theme="b"]{--dt-chrome-bg:rgba(255,255,255,.96);--dt-chrome-border:#e9e2d6;--dt-chrome-fg:#1b1916;--dt-hover:#f4f1ea;--dt-accent:#d8482a;--dt-panel-bg:#ffffff;--dt-panel-fg:#1b1916;--dt-panel-muted:#8b8377;--dt-panel-line:#ece5d9;--dt-card:#fbf9f5}
html[data-dt-theme] .app-topbar .topbar-inner{padding-right:154px}
html[data-dt-theme] .theme-switch{display:none!important}
html[data-dt-theme] .app-topbar{-webkit-app-region:drag}
html[data-dt-theme] .app-topbar button,
html[data-dt-theme] .app-topbar a,
html[data-dt-theme] .app-topbar input,
html[data-dt-theme] .app-topbar form,
html[data-dt-theme] .app-topbar .no-drag{-webkit-app-region:no-drag}
#dt-drag{height:14px}
`;
}

function countOf(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key) || "[]");
    if (Array.isArray(value)) return value.length;
    return value && typeof value === "object" ? Object.keys(value).length : 0;
  } catch {
    return 0;
  }
}

function imageCount() {
  let total = 0;
  try {
    for (let index = 0; index < localStorage.length; index += 1) {
      const key = localStorage.key(index);
      if (!key || !key.startsWith(IMAGE_PREFIX)) continue;
      total += countOf(key);
    }
  } catch {
    return 0;
  }
  return total;
}

function inject(state) {
  if (document.getElementById("dt-chrome")) return;

  document.documentElement.dataset.dtTheme = state.theme;
  document.documentElement.classList.toggle("dt-reduce", Boolean(state.reduceMotion));

  const style = document.createElement("style");
  style.id = "dt-style";
  style.textContent = styleText(state.theme);
  document.head.append(style);

  const root = document.createElement("div");
  root.id = "dt-root";
  root.innerHTML = `
    <div id="dt-scrim"></div>
    <div id="dt-drag"></div>
    <div id="dt-chrome">
      <button id="dt-open" type="button" title="设置" aria-label="设置">${icons.settings}</button>
      <span class="dt-sep"></span>
      <button data-win="min" type="button" title="最小化" aria-label="最小化">${icons.min}</button>
      <button data-win="max" type="button" title="最大化" aria-label="最大化">${icons.max}</button>
      <button data-win="close" class="dt-close" type="button" title="关闭" aria-label="关闭">${icons.close}</button>
    </div>
    <aside id="dt-panel" aria-hidden="true">
      <div class="dt-head">
        <div><span class="dt-kicker">Preferences</span><strong>设置</strong></div>
        <button id="dt-close-panel" class="dt-x" type="button" aria-label="关闭设置">${icons.close}</button>
      </div>
      <div class="dt-body">
        <section>
          <h4>外观主题</h4>
          <div class="dt-themes">
            <button class="dt-theme ${state.theme === "a" ? "on" : ""}" data-theme="a" type="button"><i class="sw a"></i><b>拍卖行</b><em>深色 · 铜金</em></button>
            <button class="dt-theme ${state.theme === "b" ? "on" : ""}" data-theme="b" type="button"><i class="sw b"></i><b>市集</b><em>浅色 · 陶土橙</em></button>
          </div>
        </section>
        <section>
          <h4>界面</h4>
          <div class="dt-row"><span>缩放比例</span>
            <div class="dt-seg" id="dt-zoom">
              ${[0.9, 1, 1.1, 1.25].map((z) => `<button type="button" data-zoom="${z}" class="${Math.abs(state.zoom - z) < 0.01 ? "on" : ""}">${Math.round(z * 100)}%</button>`).join("")}
            </div>
          </div>
          <div class="dt-row"><span>减少动效</span>
            <button id="dt-motion" class="dt-switch ${state.reduceMotion ? "on" : ""}" type="button" role="switch" aria-checked="${state.reduceMotion}"></button>
          </div>
        </section>
        <section>
          <h4>本地数据</h4>
          <button class="dt-clear" data-clear="favs" type="button">清除我的收藏 <b>${countOf(FAV_KEY)}</b></button>
          <button class="dt-clear" data-clear="history" type="button">清除浏览足迹 <b>${countOf(HIST_KEY)}</b></button>
          <button class="dt-clear" data-clear="images" type="button">清除本机图片缓存 <b>${imageCount()}</b></button>
        </section>
        <section>
          <h4>关于</h4>
          <p class="dt-about">落槌 · 商品房竞拍<br>桌面版 1.3.0<br>后端 ${state.backendUrl || "http://localhost:8051"}${state.backendCommit ? " · " + state.backendCommit : ""}</p>
        </section>
      </div>
    </aside>`;
  document.body.append(root);

  const chrome = document.getElementById("dt-chrome");
  const panel = document.getElementById("dt-panel");
  const scrim = document.getElementById("dt-scrim");
  const openPanel = () => {
    panel.classList.add("open");
    scrim.classList.add("open");
    panel.setAttribute("aria-hidden", "false");
  };
  const closePanel = () => {
    panel.classList.remove("open");
    scrim.classList.remove("open");
    panel.setAttribute("aria-hidden", "true");
  };

  document.getElementById("dt-open").addEventListener("click", () => {
    if (panel.classList.contains("open")) closePanel();
    else openPanel();
  });
  document.getElementById("dt-close-panel").addEventListener("click", closePanel);
  scrim.addEventListener("click", closePanel);
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closePanel();
  });

  chrome.querySelectorAll("[data-win]").forEach((button) => {
    button.addEventListener("click", () => {
      const action = button.dataset.win;
      if (action === "min") api.minimize();
      if (action === "max") api.toggleMax();
      if (action === "close") api.close();
    });
  });

  panel.querySelectorAll("[data-theme]").forEach((button) => {
    button.addEventListener("click", () => {
      if (button.dataset.theme === state.theme) return;
      api.setTheme(button.dataset.theme);
    });
  });

  const zoomButtons = [...panel.querySelectorAll("[data-zoom]")];
  zoomButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const zoom = Number(button.dataset.zoom);
      zoomButtons.forEach((item) => item.classList.toggle("on", item === button));
      api.setZoom(zoom);
    });
  });

  const motion = document.getElementById("dt-motion");
  motion.addEventListener("click", () => {
    const next = !motion.classList.contains("on");
    motion.classList.toggle("on", next);
    motion.setAttribute("aria-checked", String(next));
    document.documentElement.classList.toggle("dt-reduce", next);
    api.setReduceMotion(next);
  });

  panel.querySelectorAll("[data-clear]").forEach((button) => {
    button.addEventListener("click", () => {
      if (button.dataset.clear === "favs") {
        localStorage.removeItem(FAV_KEY);
      } else if (button.dataset.clear === "history") {
        localStorage.removeItem(HIST_KEY);
      } else {
        const keys = [];
        for (let index = 0; index < localStorage.length; index += 1) {
          const key = localStorage.key(index);
          if (key && key.startsWith(IMAGE_PREFIX)) keys.push(key);
        }
        keys.forEach((key) => localStorage.removeItem(key));
      }
      const count = button.querySelector("b");
      if (count) count.textContent = "已清除";
      setTimeout(() => location.reload(), 450);
    });
  });

  api.onMaximized(() => {});
  window.addEventListener("dragover", (event) => event.preventDefault());
  window.addEventListener("drop", (event) => event.preventDefault());
}

document.addEventListener("DOMContentLoaded", async () => {
  try {
    const state = await api.getState();
    inject(state);
  } catch {
    inject({ theme: "b", zoom: 1, reduceMotion: false, backendUrl: "http://localhost:8051", backendCommit: "" });
  }
});
