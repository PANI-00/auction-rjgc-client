# 阶段 3+4 · Electron 接入与 README（opencode 任务单）

工作目录：D:\projecthub\auction-rjgc-client。不提交 git。不改后端仓库，不改 frontend/ 与 web/src 的业务代码。

## 目标
1. desktop/ 加载 web/dist（`npm run build` 产物），而不是 frontend/prototypes。
2. desktop/main.js 保留：无边框窗口、顶栏 drag-region/no-drag、缩放与主题设置、lot:// 协议、/api 与 /uploads 代理到后端（端口沿用现有配置）。
3. 若 desktop 需要构建 web，在 desktop/package.json 增加脚本（如 `prebuild` 调用 `npm --prefix ../web run build`），不改 build-installer.ps1 的其他逻辑；如需改其路径，仅改路径引用并在汇报中列出。
4. 更新根 README.md 与 web/README.md：启动方式（`npm run dev` 与代理）、构建、演示账号、已知限制（多图仅本机可见、后端待补 bidCount 与 /api/me/purchases）、视觉工具 tools/visual（仅审阅用）。
5. 跑通验证：`cd web && npm run typecheck && npm test && npm run build` 全部通过；`cd desktop && npm install`（若需要）后 `node --check main.js preload.js`。

## 汇报
文件清单、每项结果（通过/未通过+原因）、与本单的偏离。不要自评完美。
