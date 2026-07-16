import { createHash, randomUUID } from "node:crypto";
import { createReadStream, existsSync } from "node:fs";
import { readFile, stat } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
const distDirectory = resolve(root, "dist");
const clientLimits = new Map();
const contentTypes = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
};

async function loadEnvironment() {
  try {
    const source = await readFile(resolve(root, ".env"), "utf8");
    for (const line of source.split(/\r?\n/)) {
      const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
      if (!match || process.env[match[1]]) continue;
      process.env[match[1]] = match[2].replace(/^["']|["']$/g, "");
    }
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
}

function sendJson(response, status, body) {
  response.writeHead(status, {
    "Cache-Control": "no-store",
    "Content-Type": "application/json; charset=utf-8",
    "X-Content-Type-Options": "nosniff",
  });
  response.end(JSON.stringify(body));
}

function sendError(response, status, message) {
  sendJson(response, status, { error: message });
}

function allowRequest(request) {
  const address = request.socket.remoteAddress || "unknown";
  const now = Date.now();
  const current = clientLimits.get(address);
  if (!current || current.resetAt <= now) {
    clientLimits.set(address, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  current.count += 1;
  return current.count <= 30;
}

async function readJsonBody(request) {
  let body = "";
  for await (const chunk of request) {
    body += chunk;
    if (body.length > 4096) throw new Error("Request body is too large.");
  }
  try {
    return JSON.parse(body);
  } catch {
    throw new Error("Request body must be valid JSON.");
  }
}

async function translateWithBaidu(text) {
  const appId = process.env.BAIDU_TRANSLATE_APP_ID;
  const secret = process.env.BAIDU_TRANSLATE_SECRET;
  if (!appId || !secret) {
    const error = new Error("Translation service is not configured.");
    error.status = 503;
    throw error;
  }
  const salt = randomUUID().replaceAll("-", "");
  const signature = createHash("md5")
    .update(appId + text + salt + secret)
    .digest("hex");
  const endpoint = new URL("https://fanyi-api.baidu.com/api/trans/vip/translate");
  endpoint.searchParams.set("q", text);
  endpoint.searchParams.set("from", "en");
  endpoint.searchParams.set("to", "zh");
  endpoint.searchParams.set("appid", appId);
  endpoint.searchParams.set("salt", salt);
  endpoint.searchParams.set("sign", signature);
  const upstream = await fetch(endpoint, { signal: AbortSignal.timeout(12_000) });
  if (!upstream.ok) throw new Error("Translation provider request failed.");
  const result = await upstream.json();
  const translation = result.trans_result?.map((item) => item.dst).join("").trim();
  if (!translation) throw new Error(result.error_msg || "Translation provider returned no result.");
  return translation;
}

async function handleTranslation(request, response) {
  if (request.method !== "POST") {
    sendError(response, 405, "Use POST for translation requests.");
    return;
  }
  if (!allowRequest(request)) {
    sendError(response, 429, "Too many translation requests. Please try again shortly.");
    return;
  }
  try {
    const { text } = await readJsonBody(request);
    const normalized = typeof text === "string" ? text.trim() : "";
    if (!/^[A-Za-z][A-Za-z'-]{0,79}$/.test(normalized)) {
      sendError(response, 400, "Only a single English word can be translated.");
      return;
    }
    sendJson(response, 200, { translation: await translateWithBaidu(normalized) });
  } catch (error) {
    sendError(response, error.status || 502, error.message || "Translation failed.");
  }
}

function applySecurityHeaders(response) {
  response.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; connect-src 'self'; img-src 'self' https: data:; media-src 'self' https:; script-src 'self'; style-src 'self' 'unsafe-inline'; base-uri 'self'; frame-ancestors 'none'",
  );
  response.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  response.setHeader("X-Content-Type-Options", "nosniff");
}

async function serveStatic(request, response) {
  const requestPath = new URL(request.url, "http://localhost").pathname;
  const normalizedPath = decodeURIComponent(requestPath === "/" ? "/index.html" : requestPath);
  const candidate = resolve(distDirectory, "." + normalizedPath);
  const isInsideDist =
    candidate === distDirectory || candidate.startsWith(distDirectory + sep);
  let file = isInsideDist ? candidate : resolve(distDirectory, "index.html");
  try {
    if (!existsSync(file) || (await stat(file)).isDirectory()) {
      file = resolve(distDirectory, "index.html");
    }
    const extension = extname(file).toLowerCase();
    applySecurityHeaders(response);
    response.writeHead(200, {
      "Cache-Control": extension === ".html" ? "no-cache" : "public, max-age=31536000, immutable",
      "Content-Type": contentTypes[extension] || "application/octet-stream",
    });
    createReadStream(file).pipe(response);
  } catch {
    sendError(response, 404, "The application build was not found.");
  }
}

await loadEnvironment();
const port = Number(process.env.PORT || 8080);
createServer((request, response) => {
  if (new URL(request.url, "http://localhost").pathname === "/api/translate") {
    void handleTranslation(request, response);
    return;
  }
  void serveStatic(request, response);
}).listen(port, "0.0.0.0", () => {
  console.log("EnglishPulse production server listening on port " + port);
});
