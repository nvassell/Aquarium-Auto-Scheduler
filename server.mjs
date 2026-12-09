import { createReadStream, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize, relative, isAbsolute } from "node:path";

const host = "127.0.0.1";
const requestedPort = Number(process.env.PORT ?? 3000);
let port = requestedPort;
const root = process.cwd();
const contentTypes = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
};

const server = createServer((request, response) => {
  const pathname = decodeURIComponent(new URL(request.url, `http://${host}`).pathname);
  const requestedPath = normalize(pathname).replace(/^(\.\.[/\\])+/, "");
  const filePath = join(root, requestedPath === "/" ? "index.html" : requestedPath);

  const relativePath = relative(root, filePath);
  if (relativePath.startsWith("..") || isAbsolute(relativePath)) {
    response.writeHead(403).end("Forbidden");
    return;
  }

  try {
    if (!statSync(filePath).isFile()) {
      response.writeHead(404).end("Not found");
      return;
    }

    response.writeHead(200, {
      "Content-Type": contentTypes[extname(filePath).toLowerCase()] ?? "application/octet-stream",
    });
    createReadStream(filePath).pipe(response);
  } catch (error) {
    if (error.code !== "ENOENT") {
      console.error(error);
    }
    response.writeHead(404).end("Not found");
  }
});

server.on("listening", () => {
  console.log(`Aquarium Scheduler running at http://${host}:${port}`);
});

server.on("error", (error) => {
  if (error.code === "EADDRINUSE" && !process.env.PORT && port < requestedPort + 10) {
    port += 1;
    console.warn(`Port ${port - 1} is busy; trying ${port}.`);
    server.listen(port, host);
    return;
  }

  throw error;
});

server.listen(port, host);
