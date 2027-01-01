import { AwsClient } from "aws4fetch";

// Files live in a private S3 bucket. Browsers upload and download with short-lived signed
// links, because Vercel does not accept request bodies over 4.5 MB.
const LINK_SECONDS = 300;

function storage() {
  const { STORAGE_ENDPOINT, STORAGE_REGION, STORAGE_BUCKET, STORAGE_ACCESS_KEY_ID, STORAGE_SECRET_ACCESS_KEY } = process.env;
  // `make dev` starts this stand-in, see scripts/local-storage.ts.
  const local = import.meta.dev && !STORAGE_ENDPOINT;
  const endpoint = local ? "http://127.0.0.1:3127" : STORAGE_ENDPOINT;
  const accessKeyId = local ? "local" : STORAGE_ACCESS_KEY_ID;
  const secretAccessKey = local ? "local" : STORAGE_SECRET_ACCESS_KEY;
  const bucket = STORAGE_BUCKET || "vendor-files";
  if (!endpoint || !accessKeyId || !secretAccessKey) throw unavailable();
  return {
    client: new AwsClient({ accessKeyId, secretAccessKey, service: "s3", region: STORAGE_REGION || "ap-southeast-1", retries: 2 }),
    url: (key: string) => new URL(`${endpoint.replace(/\/$/, "")}/${bucket}/${key}`),
  };
}

const unavailable = () => createError({ statusCode: 503, message: "Penyimpanan file sedang tidak bisa dipakai. Coba lagi nanti." });

export const fileKey = (file: { weddingId: string; id: string }) => `${file.weddingId}/${file.id}`;

async function signedLink(method: "GET" | "PUT", url: URL, headers?: Record<string, string>) {
  url.searchParams.set("X-Amz-Expires", String(LINK_SECONDS));
  const request = await storage().client.sign(url, { method, headers, aws: { signQuery: true, allHeaders: true } });
  return request.url;
}

/** Accepts only a file of exactly this type and size. */
export const uploadLink = (key: string, type: string, size: number) =>
  signedLink("PUT", storage().url(key), { "content-type": type, "content-length": String(size) });

export function downloadLink(key: string, name: string, type: string, inline: boolean) {
  const url = storage().url(key);
  const encoded = encodeURIComponent(name).replace(/['()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
  url.searchParams.set("response-content-type", type);
  url.searchParams.set("response-content-disposition", `${inline ? "inline" : "attachment"}; filename*=UTF-8''${encoded}`);
  return signedLink("GET", url);
}

async function send(method: "HEAD" | "DELETE", key: string) {
  const { client, url } = storage();
  const response = await client.fetch(url(key).href, { method, signal: AbortSignal.timeout(10_000) }).catch(() => null);
  if (!response || (!response.ok && response.status !== 404)) {
    console.error(`File storage: ${method} failed with ${response?.status ?? "no answer"}`);
    throw unavailable();
  }
  return response;
}

/** Size in bytes, or null when nothing was uploaded. */
export async function storedSize(key: string) {
  const response = await send("HEAD", key);
  return response.ok ? Number(response.headers.get("content-length")) : null;
}

/** Call before deleting the rows, so a failure can be tried again. */
export async function deleteStored(files: { weddingId: string; id: string }[]) {
  await Promise.all(files.map((file) => send("DELETE", fileKey(file))));
}
