import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { dirname, join, normalize } from "node:path";

// A small stand-in for the S3 bucket, for development and tests. It does not check signatures.
const port = Number(process.env.STORAGE_PORT ?? 3127);
const folder = process.env.STORAGE_FOLDER ?? ".data/storage";

createServer(async (request, response) => {
  const url = new URL(request.url ?? "/", "http://localhost");
  const path = join(folder, normalize(decodeURIComponent(url.pathname)));
  response.setHeader("access-control-allow-origin", "*");
  response.setHeader("access-control-allow-headers", "*");
  response.setHeader("access-control-allow-methods", "GET, PUT, HEAD, DELETE");
  if (request.method === "OPTIONS" || url.pathname === "/") return response.end();
  if (!url.searchParams.has("X-Amz-Signature") && !request.headers.authorization) return response.writeHead(403).end();
  try {
    if (request.method === "PUT") {
      const parts: Buffer[] = [];
      for await (const part of request) parts.push(part as Buffer);
      await mkdir(dirname(path), { recursive: true });
      await writeFile(path, Buffer.concat(parts));
      return response.end();
    }
    if (request.method === "DELETE") {
      await rm(path, { force: true });
      return response.writeHead(204).end();
    }
    const body = await readFile(path);
    for (const name of ["content-type", "content-disposition"]) {
      const value = url.searchParams.get(`response-${name}`);
      if (value) response.setHeader(name, value);
    }
    response.setHeader("content-length", body.length);
    response.end(request.method === "HEAD" ? undefined : body);
  } catch {
    response.writeHead(404).end();
  }
}).listen(port, "127.0.0.1");
