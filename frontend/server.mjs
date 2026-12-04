import { createReadStream, mkdirSync, writeFileSync } from "node:fs";
import { stat } from "node:fs/promises";
import { createServer, request as httpRequest } from "node:http";
import { request as httpsRequest } from "node:https";
import { extname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const port = Number(process.env.PORT ?? 8052);
const host = process.env.HOST ?? "127.0.0.1";
const backend = new URL(process.env.BACKEND_URL ?? "http://127.0.0.1:8051");
const staticDirectory = fileURLToPath(new URL("./prototypes", import.meta.url));
const legacyDirectory = fileURLToPath(new URL("./dist", import.meta.url));
const uploadDirectory = fileURLToPath(new URL("../.local/uploads", import.meta.url));

if (!["http:", "https:"].includes(backend.protocol) || backend.pathname !== "/" ||
    backend.username || backend.password || backend.search || backend.hash) {
  throw new Error("BACKEND_URL must be an HTTP or HTTPS origin");
}

const contentTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
};

function saveUpload(request, response) {
  const chunks = [];
  let size = 0;
  request.on("data", (chunk) => {
    size += chunk.length;
    if (size > 12 * 1024 * 1024) {
      request.destroy();
      if (!response.headersSent) response.writeHead(413).end();
      return;
    }
    chunks.push(chunk);
  });
  request.on("end", () => {
    if (response.writableEnded) return;
    try {
      const body = JSON.parse(Buffer.concat(chunks).toString("utf8"));
      const match = /^data:image\/(png|jpeg|jpg|webp);base64,(.+)$/i.exec(String(body.data ?? ""));
      if (!match) {
        response.writeHead(400, { "Content-Type": "application/json; charset=utf-8" });
        response.end(JSON.stringify({ code: "INVALID_IMAGE", message: "图片格式不支持" }));
        return;
      }
      const ext = match[1].toLowerCase() === "png" ? "png" : match[1].toLowerCase() === "webp" ? "webp" : "jpg";
      const buffer = Buffer.from(match[2], "base64");
      if (buffer.length > 8 * 1024 * 1024) {
        response.writeHead(413, { "Content-Type": "application/json; charset=utf-8" });
        response.end(JSON.stringify({ code: "IMAGE_TOO_LARGE", message: "图片超过 8MB" }));
        return;
      }
      mkdirSync(uploadDirectory, { recursive: true });
      const name = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}.${ext}`;
      writeFileSync(join(uploadDirectory, name), buffer);
      response.writeHead(201, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
      response.end(JSON.stringify({ url: `/uploads/${name}` }));
    } catch {
      response.writeHead(400, { "Content-Type": "application/json; charset=utf-8" });
      response.end(JSON.stringify({ code: "INVALID_BODY", message: "上传请求格式错误" }));
    }
  });
}

function headersForProxy(headers) {
  const forwarded = { ...headers };
  for (const name of [
    "connection", "keep-alive", "proxy-authenticate", "proxy-authorization",
    "proxy-connection", "te", "trailer", "transfer-encoding", "upgrade",
  ]) {
    delete forwarded[name];
  }
  return forwarded;
}

function proxy(request, response, url) {
  const headers = headersForProxy(request.headers);
  delete headers.host;
  const send = backend.protocol === "https:" ? httpsRequest : httpRequest;
  const upstream = send(backend, {
    method: request.method,
    path: url.pathname + url.search,
    headers,
  }, (reply) => {
    response.writeHead(reply.statusCode, headersForProxy(reply.headers));
    reply.on("error", () => response.destroy());
    reply.pipe(response);
  });

  upstream.setTimeout(15_000, () => upstream.destroy(new Error("Backend timeout")));
  upstream.on("error", () => {
    if (response.headersSent) {
      response.destroy();
      return;
    }
    response.writeHead(502, { "Content-Type": "application/json; charset=utf-8" });
    response.end(JSON.stringify({
      code: "BACKEND_UNAVAILABLE",
      message: "暂时无法连接后端，请确认后端服务已启动。",
    }));
  });
  request.on("aborted", () => upstream.destroy());
  request.pipe(upstream);
}

const server = createServer(async (request, response) => {
  let url;
  try {
    url = new URL(request.url, "http://localhost");
  } catch {
    response.writeHead(400).end();
    return;
  }

  if (request.method === "POST" && url.pathname === "/api/uploads") {
    saveUpload(request, response);
    return;
  }

  if (url.pathname.startsWith("/api/")) {
    proxy(request, response, url);
    return;
  }

  if (request.method === "POST" && url.pathname === "/session/clear") {
    response.writeHead(204, {
      "Set-Cookie": "JSESSIONID=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax",
      "Cache-Control": "no-store",
    }).end();
    return;
  }

  if (request.method !== "GET" && request.method !== "HEAD") {
    response.writeHead(405, { Allow: "GET, HEAD" }).end();
    return;
  }

  try {
    const pathname = decodeURIComponent(url.pathname);
    let root = staticDirectory;
    let relative = pathname === "/" ? "index.html" : "." + pathname;
    if (pathname === "/legacy" || pathname.startsWith("/legacy/")) {
      root = legacyDirectory;
      relative = "." + pathname.slice("/legacy".length);
      if (relative === "." || relative === "./") relative = "index.html";
    } else if (pathname.startsWith("/uploads/")) {
      root = uploadDirectory;
      relative = "." + pathname.slice("/uploads".length);
    }
    const file = resolve(root, relative);
    const type = contentTypes[extname(file)];
    if (!file.startsWith(root + sep) || !type || !(await stat(file)).isFile()) {
      response.writeHead(404).end();
      return;
    }
    response.writeHead(200, {
      "Content-Type": type,
      "Cache-Control": pathname.startsWith("/assets/") ? "public, max-age=3600" : "no-cache",
      "X-Content-Type-Options": "nosniff",
    });
    if (request.method === "HEAD") {
      response.end();
    } else {
      const content = createReadStream(file);
      content.on("error", () => response.destroy());
      content.pipe(response);
    }
  } catch {
    response.writeHead(404).end();
  }
});

server.listen(port, host, () => {
  console.log(`前端 http://${host}:${port}  →  后端 ${backend.origin}`);
});
