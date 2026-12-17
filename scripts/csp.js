const { createReadStream, existsSync, readFileSync, statSync, writeFileSync } = require("fs");
const http = require("http");
const path = require("path");
const { chromium } = require("playwright");

const PATHS = ["/", "/help", "/privacy", "/nowhere"];
const REPO_ROOT = path.resolve(__dirname, "..");
const DOCS_DIR = path.join(REPO_ROOT, "docs");
const SERVE_CONFIG_PATH = path.join(REPO_ROOT, "public", "serve.base.json");
const WORKER_OUTPUT_PATH = path.join(REPO_ROOT, "cf-worker", "src", "index.js");

const MIME_TYPES = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".woff2": "font/woff2",
  ".xml": "application/xml; charset=utf-8",
};

const loadBaseHeaders = () => {
  const config = JSON.parse(readFileSync(SERVE_CONFIG_PATH, "utf8"));
  const headers = {};
  for (const rule of config.headers ?? []) {
    if (rule.source === "**/*") {
      for (const { key, value } of rule.headers ?? []) {
        headers[key] = value;
      }
    }
  }
  return headers;
};

const startDocsServer = async () => {
  if (!existsSync(path.join(DOCS_DIR, "index.html"))) {
    throw new Error(`Missing built site at ${DOCS_DIR}/index.html`);
  }

  const baseHeaders = loadBaseHeaders();
  const server = http.createServer((req, res) => {
    const reqPath = new URL(req.url, "http://127.0.0.1").pathname;
    const relativePath = reqPath === "/" ? "index.html" : reqPath.replace(/^\/+/, "");
    let filePath = path.resolve(DOCS_DIR, relativePath);

    if (!filePath.startsWith(`${DOCS_DIR}${path.sep}`) && filePath !== DOCS_DIR) {
      res.writeHead(403, baseHeaders);
      res.end();
      return;
    }

    if (!existsSync(filePath) && existsSync(`${filePath}.html`)) {
      filePath = `${filePath}.html`;
    }

    let statusCode = 200;
    if (!existsSync(filePath) || statSync(filePath).isDirectory()) {
      filePath = path.join(DOCS_DIR, "404.html");
      statusCode = 404;
    }

    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(statusCode, {
      ...baseHeaders,
      "Content-Type": MIME_TYPES[ext] || "application/octet-stream",
    });
    createReadStream(filePath).pipe(res);
  });

  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });

  const { port } = server.address();
  return {
    baseUrl: `http://127.0.0.1:${port}`,
    close: () => new Promise((resolve) => server.close(resolve)),
  };
};

let pathRef;
const handleConsoleMsg = (consoleMsg) => {
  const SRC_PATTERN = /Note (also )?that '(.+?)' was not explicitly set/;
  const INLINE_STYLE_PATTERN = /(?:Refused to apply|Applying) inline style/;
  const SCRIPT_URL_PATTERN = /(?:Refused to load|Loading) the script '(.+?)'/;
  const SCRIPT_HASH_PATTERN = /a hash \(('.+?')\)/;

  const text = consoleMsg.text();

  const srcMatch = text.match(SRC_PATTERN);
  const inlineStyleMatch = INLINE_STYLE_PATTERN.test(text);
  if (!srcMatch && !inlineStyleMatch) return;
  // const src = srcMatch[2];
  const src = "default-src"; // Always use default-src for simplicity
  if (!(src in pathRef)) pathRef[src] = [];

  const urlMatch = text.match(SCRIPT_URL_PATTERN);
  if (urlMatch) {
    const url = urlMatch[1];
    pathRef[src].push(url);
    return;
  }

  const hashMatch = text.match(SCRIPT_HASH_PATTERN);
  if (hashMatch) {
    const hash = hashMatch[1];
    pathRef[src].push(hash);
    return;
  }
};

const buildCloudflareWorker = (hashes) => {
  const HEADERS = [
    {
      key: "Access-Control-Allow-Origin",
      value: "https://gfilter.app",
    },
    {
      key: "Cross-Origin-Opener-Policy",
      value: "same-origin-allow-popups",
    },
    {
      key: "X-Content-Type-Options",
      value: "nosniff",
    },
    {
      key: "Permissions-Policy",
      value:
        "accelerometer=(), camera=(), geolocation=(), gyroscope=(), magnetometer=(), microphone=(), payment=(), usb=(), fullscreen=(), display-capture=(), midi=(), picture-in-picture=(), publickey-credentials-get=(), screen-wake-lock=(), sync-xhr=(), xr-spatial-tracking=(), autoplay=(), clipboard-read=(), clipboard-write=(), gamepad=()",
    },
  ];
  const SELF_WITH_QUOTE = "'self'";

  const headers = PATHS.map((routePath) => {
    const source =
      routePath === "/nowhere" ? "      default:" : `      case '${routePath}':`;
    const headers = structuredClone(HEADERS);
    const csp = {
      "default-src": SELF_WITH_QUOTE,
      // "connect-src": SELF_WITH_QUOTE,
      // "form-action": SELF_WITH_QUOTE,
      // "frame-ancestors": SELF_WITH_QUOTE,
      // "frame-src": SELF_WITH_QUOTE,
    };
    for (const src in hashes[routePath]) {
      if (!(src in csp)) {
        csp[src] = SELF_WITH_QUOTE;
      }
      csp[src] = [csp[src], ...hashes[routePath][src]].join(" ");
    }
    headers.push({
      key: "Content-Security-Policy",
      value: Object.entries(csp)
        .map(([key, value]) => `${key} ${value};`)
        .join(" "),
    });
    const statements = headers.map((header) => {
      return `        newResponse.headers.set("${header.key}", "${header.value}");`;
    });
    if (source !== "default:") statements.push("        break;");
    return [source, statements.join("\n")].join("\n");
  }).join("\n");

  const worker = `
export default {
  async fetch(request) {
    const response = await fetch(request);
    const newResponse = new Response(response.body, response);
    const url = new URL(request.url);
    const pathname = url.pathname.toLocaleLowerCase();
    switch (pathname) {
${headers}
    }
    return newResponse;
  }
}
`;
  writeFileSync(WORKER_OUTPUT_PATH, worker);
};

async function main() {
  const externalBaseUrl = process.argv[2]?.replace(/\/+$/, "");
  const localServer = externalBaseUrl ? null : await startDocsServer();
  const baseUrl = externalBaseUrl || localServer.baseUrl;

  let browser;
  try {
    const launchOptions = process.env.PLAYWRIGHT_CHANNEL
      ? { channel: process.env.PLAYWRIGHT_CHANNEL }
      : {};
    browser = await chromium.launch(launchOptions);
    const context = await browser.newContext();
    const page = await context.newPage();

    const hashes = {};
    page.on("console", handleConsoleMsg);

    for (const routePath of PATHS) {
      hashes[routePath] = {};
      pathRef = hashes[routePath];
      if (routePath === "/") {
        pathRef["default-src"] = [
          "https://apis.google.com",
          "https://accounts.google.com",
          "https://content.googleapis.com",
          "https://gmail.googleapis.com",
          "https://content-gmail.googleapis.com",
        ];
      }
      const response = await page.goto(`${baseUrl}${routePath}`);
      if (routePath !== "/nowhere" && (!response || response.status() !== 200)) {
        throw new Error(
          `Unexpected HTTP status ${response ? response.status() : "none"} for ${baseUrl}${routePath}`,
        );
      }
      for (const key in pathRef) {
        pathRef[key] = Array.from(new Set(pathRef[key]));
      }
    }

    await page.close();
    await context.close();

    const rootHashes = hashes["/"]?.["default-src"] ?? [];
    if (!rootHashes.some((item) => item.startsWith("'sha256-"))) {
      throw new Error(
        `No inline CSP hashes collected for ${baseUrl}/; refusing to overwrite cf-worker/src/index.js`,
      );
    }

    buildCloudflareWorker(hashes);
  } finally {
    if (browser) {
      await browser.close();
    }
    if (localServer) {
      await localServer.close();
    }
  }
}

main();
