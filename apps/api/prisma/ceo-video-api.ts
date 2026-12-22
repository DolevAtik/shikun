/**
 * Attaches the Director-General's video to the published CEO message of a
 * running deployment, through the console's own content endpoint. Databases
 * seeded before the video existed have the message without it.
 *
 *   npx tsx prisma/ceo-video-api.ts https://shikun-api.vercel.app
 *
 * Does nothing when the newest CEO message already has a video.
 */
const BASE = (process.argv[2] ?? "http://localhost:4000").replace(/\/$/, "");
const PASSWORD = process.env.DEMO_PASSWORD ?? "Moch2026!";
/** Served by the web app from apps/web/public/videos. */
const VIDEO_URL = "/videos/ceo-message.mp4";

async function call<T>(token: string | null, method: string, path: string, body?: unknown): Promise<T> {
  const response = await fetch(`${BASE}/api${path}`, {
    method,
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(60_000),
  });
  const text = await response.text();
  if (!response.ok) throw new Error(`${method} ${path} → ${response.status}: ${text.slice(0, 300)}`);
  return (text ? JSON.parse(text) : null) as T;
}

async function main() {
  const { tokens } = await call<{ tokens: { accessToken: string } }>(null, "POST", "/auth/login", {
    email: "admin@moch.gov.il",
    password: PASSWORD,
  });
  const token = tokens.accessToken;

  const page = await call<{ items: { id: string; title: string }[] }>(
    token, "GET", "/admin/content?kind=CEO_MESSAGE&status=PUBLISHED&sort=publishedAt&pageSize=5",
  );
  const newest = page.items[0];
  if (!newest) {
    console.log("No published CEO message. Nothing changed.");
    return;
  }
  const detail = await call<{ id: string; title: string; videoUrl: string | null }>(token, "GET", `/admin/content/${newest.id}`);
  if (detail.videoUrl) {
    console.log(`"${detail.title}" already has a video (${detail.videoUrl}). Nothing changed.`);
    return;
  }
  const saved = await call<{ videoUrl: string | null }>(token, "PATCH", `/admin/content/${detail.id}`, { videoUrl: VIDEO_URL });
  console.log(`"${detail.title}": video set to ${saved.videoUrl}.`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
