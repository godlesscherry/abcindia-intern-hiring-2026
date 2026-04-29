/* eslint-disable no-console */
/**
 * Generates a 1280x720 poster/thumbnail for the demo video.
 *
 *   1. Spins up Chromium, signs in as admin against the running dev server,
 *      and screenshots the admin dashboard cleanly (no demo overlays).
 *   2. Renders a designed HTML composition that places the screenshot inside
 *      a "browser chrome" mock with title, subtitle, and a flow strip.
 *   3. Saves PNG + JPG to demo/output/.
 *   4. Embeds the JPG as cover art into the voiceover mp4.
 *
 * Run with:
 *   npx tsx scripts/thumbnail.ts
 */
import { chromium } from "playwright";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const ROOT = process.cwd();
const RAW = path.join(ROOT, "demo/raw");
const OUT = path.join(ROOT, "demo/output");

const ADMIN_PNG = path.join(RAW, "thumb-admin.png");
const THUMB_PNG = path.join(OUT, "intern-hiring-demo-thumbnail.png");
const THUMB_JPG = path.join(OUT, "intern-hiring-demo-thumbnail.jpg");
const SOURCE_MP4 = path.join(OUT, "intern-hiring-demo-voiceover.mp4");
const FINAL_MP4 = path.join(OUT, "intern-hiring-demo-voiceover-poster.mp4");

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function captureAdminFrame() {
  console.log("Capturing live admin dashboard…");
  const browser = await chromium.launch({ headless: true });
  const ctx = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 2, // retina-quality screenshot
  });
  const page = await ctx.newPage();

  await page.goto(`${BASE}/api/auth/logout`).catch(() => {});
  await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
  await page.fill("#email", "admin@example.com");
  await page.fill("#password", "Password123!");
  await page.click('button[type="submit"]');
  await page.waitForURL(/\/admin/, { timeout: 15000 });
  await page.waitForLoadState("networkidle");
  await sleep(800);

  await page.screenshot({ path: ADMIN_PNG, fullPage: false });
  await ctx.close();
  await browser.close();
  console.log(`  saved ${ADMIN_PNG}`);
}

async function renderThumbnail() {
  console.log("Composing thumbnail…");
  const adminPng = fs.readFileSync(ADMIN_PNG).toString("base64");
  const html = buildThumbnailHtml(`data:image/png;base64,${adminPng}`);

  const browser = await chromium.launch({ headless: true });
  const ctx = await browser.newContext({
    viewport: { width: 1280, height: 720 },
    deviceScaleFactor: 2,
  });
  const page = await ctx.newPage();
  await page.setContent(html, { waitUntil: "networkidle" });
  await sleep(400);
  await page.screenshot({ path: THUMB_PNG, type: "png", fullPage: false });
  await ctx.close();
  await browser.close();
  console.log(`  saved ${THUMB_PNG}`);

  // PNG -> high-quality JPEG (smaller, broader compatibility for cover art).
  execFileSync(
    "ffmpeg",
    ["-y", "-loglevel", "error", "-i", THUMB_PNG, "-q:v", "2", THUMB_JPG],
    { stdio: ["ignore", "inherit", "inherit"] }
  );
  console.log(`  saved ${THUMB_JPG}`);
}

function embedCoverArt() {
  if (!fs.existsSync(SOURCE_MP4)) {
    console.warn(`(skip) ${SOURCE_MP4} not found, skipping cover-art embed`);
    return;
  }
  console.log("Embedding cover art into mp4…");
  execFileSync(
    "ffmpeg",
    [
      "-y",
      "-loglevel", "error",
      "-i", SOURCE_MP4,
      "-i", THUMB_JPG,
      "-map", "0",
      "-map", "1",
      "-c", "copy",
      "-c:v:1", "mjpeg",
      "-disposition:v:1", "attached_pic",
      "-metadata:s:v:1", "title=Cover",
      "-metadata:s:v:1", "comment=Cover (front)",
      FINAL_MP4,
    ],
    { stdio: ["ignore", "inherit", "inherit"] }
  );
  // Replace the original file so consumers get the version with the poster.
  fs.renameSync(FINAL_MP4, SOURCE_MP4);
  console.log(`  ${SOURCE_MP4} now has an attached cover (${THUMB_JPG})`);
}

function buildThumbnailHtml(adminDataUri: string) {
  return `<!doctype html>
<html><head><meta charset="utf-8" />
<style>
  :root {
    color-scheme: light;
    --brand-50: #eef2ff;
    --brand-600: #4f46e5;
    --brand-700: #4338ca;
    --slate-900: #0f172a;
    --slate-800: #1e293b;
    --slate-600: #475569;
    --slate-500: #64748b;
    --slate-300: #cbd5e1;
    --slate-200: #e2e8f0;
    --slate-100: #f1f5f9;
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 1280px; height: 720px;
    font-family: -apple-system, "SF Pro Display", "Segoe UI", Roboto, sans-serif;
    background: linear-gradient(135deg, #0b1220 0%, #1e293b 60%, #312e81 100%);
    color: white;
  }
  body {
    display: grid;
    grid-template-columns: 1fr 580px;
    gap: 36px;
    padding: 48px 56px;
    align-items: center;
  }
  .left { display: flex; flex-direction: column; gap: 20px; }
  .chip {
    display: inline-flex; align-items: center; gap: 10px;
    padding: 8px 14px;
    background: rgba(255,255,255,0.08);
    border: 1px solid rgba(255,255,255,0.12);
    border-radius: 9999px;
    font-size: 13px; font-weight: 600;
    letter-spacing: 0.06em; text-transform: uppercase;
    width: max-content;
    color: #e0e7ff;
  }
  .chip .badge {
    width: 22px; height: 22px;
    background: var(--brand-600); border-radius: 6px;
    display: inline-flex; align-items: center; justify-content: center;
    font-size: 11px; color: white; letter-spacing: 0;
  }
  h1 {
    font-size: 56px;
    font-weight: 700;
    line-height: 1.05;
    letter-spacing: -0.02em;
    margin-top: 4px;
    background: linear-gradient(135deg, #ffffff 0%, #c7d2fe 100%);
    -webkit-background-clip: text;
    background-clip: text;
    -webkit-text-fill-color: transparent;
  }
  h2 {
    font-size: 22px;
    font-weight: 500;
    line-height: 1.35;
    color: #cbd5e1;
    max-width: 520px;
  }
  .flow {
    display: flex; flex-wrap: wrap; gap: 8px;
    margin-top: 8px;
  }
  .flow span {
    padding: 7px 12px;
    background: rgba(255,255,255,0.06);
    border: 1px solid rgba(255,255,255,0.10);
    border-radius: 999px;
    font-size: 13px; font-weight: 500;
    color: #e2e8f0;
  }
  .flow .arrow { background: transparent; border: none; padding: 0 2px; color: #94a3b8; }
  .meta {
    display: flex; gap: 18px;
    margin-top: 14px;
    font-size: 13px; color: #94a3b8;
    align-items: center;
  }
  .meta strong { color: #e2e8f0; font-weight: 600; }
  .meta .dot { width: 4px; height: 4px; border-radius: 50%; background: #475569; }

  .right {
    position: relative;
    width: 580px;
    height: 380px;
    border-radius: 14px;
    overflow: hidden;
    box-shadow:
      0 24px 50px rgba(2, 6, 23, 0.55),
      0 4px 14px rgba(2, 6, 23, 0.45),
      inset 0 0 0 1px rgba(255,255,255,0.06);
    background: white;
    transform: rotate(-1.5deg);
  }
  .browser-bar {
    height: 28px;
    background: #f1f5f9;
    border-bottom: 1px solid #e2e8f0;
    display: flex; align-items: center;
    padding: 0 12px; gap: 6px;
  }
  .browser-bar .dot { width: 10px; height: 10px; border-radius: 50%; }
  .browser-bar .url {
    flex: 1; height: 18px;
    margin: 0 16px;
    background: white;
    border-radius: 4px;
    border: 1px solid #e2e8f0;
    font-size: 11px;
    color: #64748b;
    display: flex; align-items: center;
    padding: 0 10px;
    font-family: -apple-system, "SF Pro Text", sans-serif;
  }
  .browser-bar .red { background: #ef4444; }
  .browser-bar .yellow { background: #f59e0b; }
  .browser-bar .green { background: #10b981; }
  .screenshot {
    width: 100%;
    height: calc(100% - 28px);
    object-fit: cover;
    object-position: top center;
    display: block;
  }

  .corner {
    position: absolute;
    top: 36px;
    right: 56px;
    display: flex; align-items: center; gap: 8px;
    background: rgba(15, 23, 42, 0.6);
    backdrop-filter: blur(8px);
    padding: 8px 14px;
    border-radius: 9999px;
    border: 1px solid rgba(255,255,255,0.10);
    font-size: 12px; font-weight: 600;
    letter-spacing: 0.04em; text-transform: uppercase;
    color: #c7d2fe;
  }
  .corner .pulse {
    width: 8px; height: 8px; background: #34d399; border-radius: 50%;
    box-shadow: 0 0 0 4px rgba(52, 211, 153, 0.18);
  }
</style></head>
<body>
  <div class="left">
    <div class="chip">
      <span class="badge">IH</span>
      Intern Hiring Platform
    </div>
    <h1>End-to-end<br/>hiring demo.</h1>
    <h2>Application → Round 1 → Rankings → Round 2 → Final Panel → Selected.</h2>
    <div class="flow">
      <span>Apply</span>
      <span class="arrow">›</span>
      <span>Round 1 MCQ</span>
      <span class="arrow">›</span>
      <span>Shortlist</span>
      <span class="arrow">›</span>
      <span>Round 2 panel</span>
      <span class="arrow">›</span>
      <span>Final panel</span>
      <span class="arrow">›</span>
      <span>Selected</span>
    </div>
    <div class="meta">
      <strong>2:37</strong>
      <span class="dot"></span>
      <span>with voiceover</span>
      <span class="dot"></span>
      <span>1440 × 900 · H.264</span>
    </div>
  </div>
  <div class="right">
    <div class="browser-bar">
      <span class="dot red"></span>
      <span class="dot yellow"></span>
      <span class="dot green"></span>
      <div class="url">localhost:3000/admin</div>
    </div>
    <img class="screenshot" src="${adminDataUri}" />
  </div>
  <div class="corner"><span class="pulse"></span> Live demo</div>
</body></html>`;
}

async function main() {
  fs.mkdirSync(RAW, { recursive: true });
  fs.mkdirSync(OUT, { recursive: true });
  await captureAdminFrame();
  await renderThumbnail();
  embedCoverArt();
  console.log("\nThumbnail ready.");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
