/* eslint-disable no-console */
/**
 * End-to-end demo recorder for ABC Fitness India Intern Hiring 2026.
 *
 * Drives Chromium through every user flow against http://localhost:3000
 * using the seeded mock data, and produces a single .webm clip in `demo/raw/`.
 *
 * Run with:
 *   npm run db:reset        (re-seed for a deterministic run)
 *   npm run dev             (must already be running on port 3000)
 *   npx tsx scripts/record-demo.ts
 */
import { chromium, type Page } from "playwright";
import path from "node:path";
import fs from "node:fs/promises";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const RAW_DIR = path.join(process.cwd(), "demo/raw");

const VIEWPORT = { width: 1440, height: 900 };
const PASSWORD = "Password123!";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

interface ChapterMark {
  ms: number;
  title: string;
  subtitle: string;
}
const TIMELINE: ChapterMark[] = [];
let RECORDING_START_MS = 0;

async function chapter(page: Page, title: string, subtitle = "") {
  if (RECORDING_START_MS > 0) {
    TIMELINE.push({ ms: Date.now() - RECORDING_START_MS, title, subtitle });
  }
  await page.evaluate(
    ({ title, subtitle }) => {
      const w = window as unknown as { __setCaption?: (t: string, s: string) => void };
      if (w.__setCaption) w.__setCaption(title, subtitle);
    },
    { title, subtitle }
  );
  await sleep(900);
}

async function note(page: Page, text: string) {
  await page.evaluate((t) => {
    const w = window as unknown as { __setNote?: (t: string) => void };
    if (w.__setNote) w.__setNote(t);
  }, text);
  await sleep(500);
}

async function clearNote(page: Page) {
  await page.evaluate(() => {
    const w = window as unknown as { __setNote?: (t: string) => void };
    if (w.__setNote) w.__setNote("");
  });
}

async function login(page: Page, email: string, label: string) {
  await page.goto(`${BASE}/api/auth/logout`, { waitUntil: "domcontentloaded" }).catch(() => {});
  await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
  await note(page, `Signing in as ${label} (${email})`);
  await page.fill("#email", email);
  await sleep(300);
  await page.fill("#password", PASSWORD);
  await sleep(400);
  await page.click('button[type="submit"]');
  await page.waitForLoadState("networkidle");
  await sleep(800);
  await clearNote(page);
}

async function clickByText(page: Page, role: "button" | "link", name: string | RegExp) {
  await page.getByRole(role, { name }).first().click();
  await page.waitForLoadState("networkidle");
}

/**
 * Move the currently-open candidate detail page to the requested status using
 * the Status tab dropdown. Returns true if the transition was applied.
 */
async function changeStatusTo(
  page: Page,
  label: RegExp,
  noteText?: string
) {
  await page.getByRole("button", { name: /^Status$/ }).first().click().catch(() => {});
  await sleep(500);
  const sel = page.locator("select.input").first();
  if (!(await sel.count())) return false;
  try {
    await sel.selectOption({ label });
  } catch {
    return false;
  }
  await sleep(350);
  if (noteText) {
    const ta = page.locator("textarea.input").first();
    if (await ta.count()) {
      await ta.fill(noteText);
      await sleep(300);
    }
  }
  await page.getByRole("button", { name: /^Update status$/ }).click();
  await page.waitForLoadState("networkidle");
  await sleep(900);
  return true;
}

/**
 * Click the Assign button next to evaluators with the given role in the
 * named section ("Round 2 evaluators" or "Final panel evaluators").
 */
async function assignEvaluatorsByRole(
  page: Page,
  sectionTitle: RegExp,
  roles: string[]
) {
  const section = page
    .locator("div:has(> p)", {
      has: page.locator("p", { hasText: sectionTitle }),
    })
    .first();

  for (const role of roles) {
    const row = section
      .locator("li", {
        has: page.locator("p", { hasText: new RegExp(`^${role}$`, "i") }),
      })
      .first();
    const assign = row.getByRole("button", { name: /^Assign$/ });
    if (await assign.count()) {
      await assign.click();
      await sleep(700);
      await page.waitForLoadState("networkidle");
    }
  }
}

async function assignAllRound2Evaluators(page: Page) {
  await assignEvaluatorsByRole(page, /Round 2 evaluators/i, [
    "TECHNICAL",
    "MANAGER",
  ]);
}

async function assignAllFinalPanelEvaluators(page: Page) {
  await assignEvaluatorsByRole(page, /Final panel evaluators/i, ["PANEL"]);
}

/**
 * Search the admin candidates list for a query and open the first hit.
 */
async function openCandidateByQuery(page: Page, query: string) {
  await page.getByRole("link", { name: /^Candidates$/ }).first().click();
  await page.waitForLoadState("networkidle");
  await sleep(800);
  const search = page.locator("#search").first();
  if (await search.count()) {
    await search.fill(query);
    await sleep(400);
    await page.getByRole("button", { name: /^Apply$/ }).click();
    await page.waitForLoadState("networkidle");
    await sleep(900);
  }
  await page.getByRole("link", { name: /^Open$/ }).first().click();
  await page.waitForLoadState("networkidle");
  await sleep(1100);
}

// ---------------------------------------------------------------------------
// Caption / overlay UI injected on every page
// ---------------------------------------------------------------------------

const OVERLAY_INIT_SCRIPT = `
(() => {
  function ensure() {
    if (document.getElementById('__demo_root')) return;
    const root = document.createElement('div');
    root.id = '__demo_root';
    root.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:2147483647;font-family:-apple-system,Segoe UI,Roboto,sans-serif;';

    const chip = document.createElement('div');
    chip.id = '__demo_chip';
    chip.style.cssText = 'position:absolute;top:16px;right:16px;background:rgba(15,23,42,0.92);color:#fff;padding:8px 14px;border-radius:9999px;font-size:12px;font-weight:600;letter-spacing:.04em;text-transform:uppercase;box-shadow:0 8px 18px rgba(0,0,0,0.18);';
    chip.textContent = 'ABC Fitness India Intern Hiring 2026 · Demo';

    const cap = document.createElement('div');
    cap.id = '__demo_caption';
    cap.style.cssText = 'position:absolute;left:50%;bottom:32px;transform:translateX(-50%);background:rgba(15,23,42,0.94);color:#fff;padding:14px 22px;border-radius:14px;font-size:15px;font-weight:600;line-height:1.35;text-align:center;box-shadow:0 12px 28px rgba(0,0,0,0.28);max-width:640px;opacity:0;transition:opacity .25s ease;';
    cap.innerHTML = '<div id="__demo_title"></div><div id="__demo_subtitle" style="font-size:12.5px;font-weight:500;opacity:.85;margin-top:4px;"></div>';

    const note = document.createElement('div');
    note.id = '__demo_note';
    note.style.cssText = 'position:absolute;left:50%;top:64px;transform:translateX(-50%);background:rgba(2,6,23,0.85);color:#fff;padding:8px 16px;border-radius:9999px;font-size:13px;font-weight:500;box-shadow:0 6px 14px rgba(0,0,0,0.2);opacity:0;transition:opacity .2s ease;';

    root.appendChild(chip);
    root.appendChild(cap);
    root.appendChild(note);
    (document.body || document.documentElement).appendChild(root);
  }
  function withCaption(t, s) {
    ensure();
    const el = document.getElementById('__demo_caption');
    document.getElementById('__demo_title').textContent = t || '';
    document.getElementById('__demo_subtitle').textContent = s || '';
    if (!t && !s) { el.style.opacity = '0'; return; }
    el.style.opacity = '1';
  }
  function withNote(t) {
    ensure();
    const el = document.getElementById('__demo_note');
    el.textContent = t || '';
    el.style.opacity = t ? '1' : '0';
  }
  window.__setCaption = withCaption;
  window.__setNote = withNote;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', ensure);
  } else {
    ensure();
  }
  // Re-attach on SPA route changes (Next.js).
  const obs = new MutationObserver(() => ensure());
  obs.observe(document.documentElement, { childList: true, subtree: true });
})();
`;

// ---------------------------------------------------------------------------
// Main flow
// ---------------------------------------------------------------------------

async function run() {
  await fs.mkdir(RAW_DIR, { recursive: true });

  console.log("Launching Chromium...");
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: VIEWPORT,
    recordVideo: { dir: RAW_DIR, size: VIEWPORT },
    deviceScaleFactor: 1,
  });
  await context.addInitScript({ content: OVERLAY_INIT_SCRIPT });

  const page = await context.newPage();
  page.setDefaultTimeout(20000);
  page.setDefaultNavigationTimeout(30000);
  // Mark t=0 as soon as the page is created. Playwright begins recording
  // around context creation; the first goto adds a few hundred ms which
  // we treat as natural lead-in for the voiceover.
  RECORDING_START_MS = Date.now();

  try {
    // ------------------------------------------------------------------
    // Scene 1 — Public landing
    // ------------------------------------------------------------------
    console.log("Scene 1: Landing");
    await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
    await chapter(
      page,
      "ABC Fitness India Intern Hiring 2026",
      "End-to-end demo · structured intern hiring pipeline"
    );
    await sleep(2200);
    await chapter(page, "Public landing page", "Candidates start here");
    await sleep(2200);

    // ------------------------------------------------------------------
    // Scene 2 — Candidate self-service application
    // ------------------------------------------------------------------
    console.log("Scene 2: Apply form");
    await chapter(page, "1 · Candidate applies", "Multi-section intake form");
    await page.getByRole("link", { name: /Apply now|Start your application/i }).first().click();
    await page.waitForLoadState("networkidle");
    await sleep(1000);

    const rand = Date.now().toString().slice(-6);
    const newEmail = `priya.demo.${rand}@example.com`;
    await note(page, `New applicant: ${newEmail}`);

    await page.fill("#fullName", "Priya Demo");
    await page.fill("#email", newEmail);
    await page.fill("#password", PASSWORD);
    await page.fill("#phone", "+91-90000-12345");
    await page.fill("#college", "IIT Madras");
    await page.fill("#degree", "B.Tech CSE");
    await page.fill("#graduationYear", "2027");
    await page.fill("#githubUrl", "https://github.com/priya-demo");
    await page.fill("#linkedinUrl", "https://linkedin.com/in/priya-demo");
    await page.fill("#skills", "Python, TypeScript, React, SQL, basic ML");
    await page.fill(
      "#projects",
      "Built a campus-scale lost-and-found app (Next.js + Postgres) used by 1k+ students; contributed a small bug fix to an open-source ETL tool."
    );
    await page.fill(
      "#whyInternship",
      "I want to learn how senior engineers design systems and ship product to real users, with feedback loops I do not get in academic projects."
    );
    await sleep(1200);
    await note(page, "Submitting application…");
    await page.getByRole("button", { name: /Submit application/i }).click();
    await page.waitForURL(/\/candidate/, { timeout: 30000 });
    await page.waitForLoadState("networkidle");
    await sleep(1500);
    await clearNote(page);
    await chapter(page, "Application received", "Candidate dashboard · status APPLIED");
    await sleep(2000);

    // ------------------------------------------------------------------
    // Scene 3 — Candidate takes Round 1 (Maya, already has assignment)
    // ------------------------------------------------------------------
    console.log("Scene 3: Maya takes Round 1");
    await chapter(
      page,
      "2 · Candidate takes Round 1",
      "Maya was assigned a question set by the admin"
    );
    await login(page, "maya@example.com", "Maya · candidate");
    await page.waitForURL(/\/candidate/);
    await page.waitForLoadState("networkidle");
    await sleep(1800);

    await note(page, "Round 1 test is available — opening it");
    const startLink = page.getByRole("link", { name: /Start the test/i }).first();
    if (await startLink.count()) {
      await startLink.click();
    } else {
      await page.goto(`${BASE}/candidate/test`, { waitUntil: "networkidle" });
    }
    await page.waitForLoadState("networkidle");
    await sleep(1200);
    await clearNote(page);

    await chapter(page, "Round 1 — instructions", "20-min MCQ · auto-submit when timer hits 0");
    await sleep(1800);
    // The runner shows a "Start the test" button only on first visit.
    const startBtn = page.getByRole("button", { name: /^Start the test$/ });
    if (await startBtn.count()) {
      await startBtn.first().click();
      await page.waitForLoadState("networkidle");
      await sleep(1000);
    }

    await chapter(page, "Round 1 questions", "Categorised: CSE · AI/ML · DSA · Bar Raiser");
    // Walk through every question, picking the second option each time so we
    // get a deterministic mid-range score.
    let attempts = 0;
    while (attempts < 30) {
      attempts += 1;
      const radios = page.locator("input[type=radio]");
      const count = await radios.count();
      if (count === 0) break;
      // Pick the 2nd option (index 1) when available, else the 1st.
      const idx = count >= 2 ? 1 : 0;
      await radios.nth(idx).check({ force: true });
      await sleep(450);
      const next = page.getByRole("button", { name: /^Next$/ });
      if (await next.isVisible().catch(() => false)) {
        await next.click();
        await sleep(600);
      } else {
        break;
      }
    }
    await note(page, "Submitting test for server-side scoring");
    await sleep(700);
    await page.getByRole("button", { name: /^Submit test$/ }).first().click();
    await page.waitForURL(/\/candidate/, { timeout: 30000 });
    await page.waitForLoadState("networkidle");
    await clearNote(page);
    await chapter(page, "Round 1 submitted", "Server scores answers and updates status");
    await sleep(2200);

    // ------------------------------------------------------------------
    // Scene 4 — Admin dashboard tour
    // ------------------------------------------------------------------
    console.log("Scene 4: Admin dashboard");
    await chapter(page, "3 · Admin dashboard", "KPIs · funnel · leaderboard");
    await login(page, "admin@example.com", "Hiring Admin");
    await page.waitForURL(/\/admin/);
    await page.waitForLoadState("networkidle");
    await sleep(2200);
    await page.evaluate(() => window.scrollTo({ top: 400, behavior: "smooth" }));
    await sleep(1800);
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "smooth" }));
    await sleep(800);

    // ------------------------------------------------------------------
    // Scene 5 — Candidates list + Maya's detail page (answer review)
    // ------------------------------------------------------------------
    console.log("Scene 5: Candidates list / detail");
    await chapter(page, "Candidates list", "Search · filter · status");
    await page.getByRole("link", { name: /^Candidates$/ }).first().click();
    await page.waitForLoadState("networkidle");
    await sleep(1500);

    await note(page, "Searching for 'Maya' to review her freshly-submitted Round 1");
    const search = page.locator("#search").first();
    if (await search.count()) {
      await search.fill("Maya");
      await sleep(600);
      await page.getByRole("button", { name: /^Apply$/ }).click();
      await page.waitForLoadState("networkidle");
      await sleep(1200);
    }
    await clearNote(page);

    await page.getByRole("link", { name: /^Open$/ }).first().click();
    await page.waitForLoadState("networkidle");
    await sleep(1800);
    await chapter(page, "Candidate profile", "Status timeline · Round 1 answers · evaluators");
    await page.evaluate(() => window.scrollTo({ top: 600, behavior: "smooth" }));
    await sleep(1800);
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "smooth" }));
    await sleep(800);

    // ------------------------------------------------------------------
    // Scene 6 — Rankings + shortlist Top N
    // ------------------------------------------------------------------
    console.log("Scene 6: Rankings + shortlist");
    await chapter(page, "4 · Rankings & shortlist", "Cutoff % · Top-N · one-click bulk shortlist");
    await page.getByRole("link", { name: /^Rankings$/ }).first().click();
    await page.waitForLoadState("networkidle");
    await sleep(1800);

    // Tweak cutoff and top N a touch.
    const cutoffInput = page.locator('input[type=number]').first();
    if (await cutoffInput.count()) {
      await cutoffInput.fill("60");
      await sleep(500);
    }
    const topNInput = page.locator('input[type=number]').nth(1);
    if (await topNInput.count()) {
      await topNInput.fill("5");
      await sleep(500);
    }
    await note(page, "Saving cutoff (60%) and Top-N (5)");
    await page.getByRole("button", { name: /Save settings/i }).click();
    await page.waitForLoadState("networkidle");
    await sleep(1300);
    await note(page, "Shortlisting top 5 above 60% cutoff");
    await page.getByRole("button", { name: /^Shortlist top N$/i }).click();
    await page.waitForLoadState("networkidle");
    await sleep(2000);
    await clearNote(page);

    // ------------------------------------------------------------------
    // Scene 7 — Question-set editor
    // ------------------------------------------------------------------
    console.log("Scene 7: Question sets");
    await chapter(page, "5 · Question sets", "Categorised MCQs · marks · explanations");
    await page.getByRole("link", { name: /Question Sets/i }).first().click();
    await page.waitForLoadState("networkidle");
    await sleep(1500);
    await page.getByRole("link", { name: /^Open$|^Edit$|Set A/i }).first().click();
    await page.waitForLoadState("networkidle");
    await sleep(1800);
    await page.evaluate(() => window.scrollTo({ top: 500, behavior: "smooth" }));
    await sleep(1500);
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "smooth" }));
    await sleep(700);

    // ------------------------------------------------------------------
    // Scene 8 — Users (admins/evaluators)
    // ------------------------------------------------------------------
    console.log("Scene 8: Users");
    await chapter(page, "6 · Users & evaluators", "Invite admins, technical ICs, managers, panel");
    await page.getByRole("link", { name: /^Users$/ }).first().click();
    await page.waitForLoadState("networkidle");
    await sleep(2200);

    // ------------------------------------------------------------------
    // Scene 9 — Settings + CSV exports
    // ------------------------------------------------------------------
    console.log("Scene 9: Settings");
    await chapter(page, "7 · Settings & exports", "CSV exports for candidates · rankings · final results");
    await page.getByRole("link", { name: /^Settings$/ }).first().click();
    await page.waitForLoadState("networkidle");
    await sleep(2200);

    // ------------------------------------------------------------------
    // Scene 10 — Admin advances Rohan: Round 1 Shortlisted → Round 2 Scheduled
    // ------------------------------------------------------------------
    console.log("Scene 10: Move Rohan to Round 2");
    await chapter(
      page,
      "8 · Move shortlisted candidate to Round 2",
      "Status transition is workflow-validated server-side"
    );
    await openCandidateByQuery(page, "Rohan");

    await note(page, "Status tab → Round 2 Scheduled");
    await changeStatusTo(
      page,
      /Round 2 Scheduled/i,
      "Strong R1, advancing to Round 2."
    );
    await clearNote(page);

    await note(page, "Evaluators tab → assign tech IC + manager");
    await page.getByRole("button", { name: /^Evaluators$/ }).first().click();
    await sleep(800);
    await assignAllRound2Evaluators(page);
    await page.waitForLoadState("networkidle");
    await sleep(1500);
    await clearNote(page);

    // ------------------------------------------------------------------
    // Scene 11 — Tech evaluator submits Round 2 for Rohan
    // ------------------------------------------------------------------
    console.log("Scene 11: Tech evaluator R2");
    await chapter(page, "9 · Round 2 — Technical IC", "Rubric · 8 dimensions · recommendation");
    await login(page, "tech@example.com", "Priya · Technical IC");
    await page.waitForLoadState("networkidle");
    await sleep(1500);
    await page.getByRole("link", { name: /Round 2/i }).first().click();
    await page.waitForLoadState("networkidle");
    await sleep(1500);
    await page.getByRole("link", { name: /^Evaluate$|^Review$/ }).first().click();
    await page.waitForLoadState("networkidle");
    await sleep(1800);
    await fillRubric(page, /STRONG_HIRE|Strong hire/i, "Excellent on DSA, articulate, owns trade-offs.");
    await sleep(800);
    await page.getByRole("button", { name: /^Submit evaluation$/ }).click();
    await page.waitForLoadState("networkidle");
    await sleep(1500);
    await chapter(page, "Tech IC submitted", "Round 2 evaluation persisted");
    await sleep(1500);

    // ------------------------------------------------------------------
    // Scene 12 — Manager evaluator submits Round 2 for Rohan
    // ------------------------------------------------------------------
    console.log("Scene 12: Manager R2");
    await chapter(page, "10 · Round 2 — Manager", "Same rubric · second opinion");
    await login(page, "manager@example.com", "Rahul · Manager");
    await page.waitForLoadState("networkidle");
    await page.getByRole("link", { name: /Round 2/i }).first().click();
    await page.waitForLoadState("networkidle");
    await sleep(1200);
    await page.getByRole("link", { name: /^Evaluate$|^Review$/ }).first().click();
    await page.waitForLoadState("networkidle");
    await sleep(1500);
    await fillRubric(page, /^Hire$/i, "Strong ownership, asks great questions, clear communicator.");
    await sleep(700);
    await page.getByRole("button", { name: /^Submit evaluation$/ }).click();
    await page.waitForLoadState("networkidle");
    await sleep(1500);

    // ------------------------------------------------------------------
    // Scene 13 — Admin advances Rohan to Final Panel + assigns panel
    // ------------------------------------------------------------------
    console.log("Scene 13: Schedule final panel");
    await chapter(page, "11 · Schedule final panel", "Round 2 complete → Final Panel scheduled");
    await login(page, "admin@example.com", "Hiring Admin");
    await openCandidateByQuery(page, "Rohan");

    // Round 2 evaluations auto-moved status to ROUND_2_COMPLETED, so admin
    // just advances to FINAL_PANEL_SCHEDULED.
    await changeStatusTo(
      page,
      /Final Panel Scheduled/i,
      "Both R2 evals positive. Sending to final panel."
    );

    await note(page, "Evaluators tab → assign final panel");
    await page.getByRole("button", { name: /^Evaluators$/ }).first().click();
    await sleep(800);
    await assignAllFinalPanelEvaluators(page);
    await page.waitForLoadState("networkidle");
    await sleep(1500);
    await clearNote(page);

    // ------------------------------------------------------------------
    // Scene 14 — Final panel evaluator submits
    // ------------------------------------------------------------------
    console.log("Scene 14: Final panel");
    await chapter(page, "12 · Final panel evaluation", "Company alignment · motivation · final fit");
    await login(page, "panel@example.com", "Neha · Final Panel");
    await page.waitForLoadState("networkidle");
    await page.getByRole("link", { name: /Final Panel/i }).first().click();
    await page.waitForLoadState("networkidle");
    await sleep(1300);
    await page.getByRole("link", { name: /^Evaluate$|^Review$/ }).first().click();
    await page.waitForLoadState("networkidle");
    await sleep(1500);

    await fillFinalRubric(page, /^Hire$/i, "Confident, well-prepared, strong values fit.");
    await sleep(700);
    await page.getByRole("button", { name: /^Submit evaluation$/ }).click();
    await page.waitForLoadState("networkidle");
    await sleep(1500);

    // ------------------------------------------------------------------
    // Scene 15 — Admin marks Rohan SELECTED
    // ------------------------------------------------------------------
    console.log("Scene 15: Mark selected");
    await chapter(page, "13 · Mark candidate Selected", "Hiring decision recorded with audit trail");
    await login(page, "admin@example.com", "Hiring Admin");
    await openCandidateByQuery(page, "Rohan");

    // Final panel submission auto-moved status to FINAL_PANEL_COMPLETED, so
    // we go straight to SELECTED.
    await changeStatusTo(
      page,
      /^Selected$/i,
      "Strong hire across all rounds. Offer extended."
    );

    // Show admin dashboard with updated funnel.
    await page.getByRole("link", { name: /^Dashboard$/ }).first().click();
    await page.waitForLoadState("networkidle");
    await sleep(2200);

    // ------------------------------------------------------------------
    // Scene 16 — Selected candidate view (Aarav)
    // ------------------------------------------------------------------
    console.log("Scene 16: Aarav selected view");
    await chapter(page, "14 · Selected candidate view", "Status timeline · Round 1 score · final outcome");
    await login(page, "aarav@example.com", "Aarav · candidate (selected)");
    await page.waitForURL(/\/candidate/);
    await page.waitForLoadState("networkidle");
    await sleep(2200);
    await page.evaluate(() => window.scrollTo({ top: 400, behavior: "smooth" }));
    await sleep(1800);
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "smooth" }));
    await sleep(800);

    await chapter(page, "Demo complete", "Apply → Round 1 → Rankings → Round 2 → Final → Selected");
    await sleep(2800);
  } catch (err) {
    console.error("Demo run failed:", err);
    await page.screenshot({ path: "demo/raw/error.png", fullPage: true }).catch(() => {});
    throw err;
  } finally {
    const videoPath = await page.video()?.path();
    await context.close();
    await browser.close();

    if (videoPath) {
      const finalPath = path.join(RAW_DIR, "demo.webm");
      try {
        await fs.rename(videoPath, finalPath);
      } catch {
        await fs.copyFile(videoPath, finalPath).catch(() => {});
      }
      console.log(`Video saved → ${finalPath}`);
    } else {
      console.warn("No video produced.");
    }

    const timelinePath = path.join(RAW_DIR, "timeline.json");
    await fs.writeFile(
      timelinePath,
      JSON.stringify(
        { totalMs: Date.now() - RECORDING_START_MS, chapters: TIMELINE },
        null,
        2
      )
    );
    console.log(`Timeline saved → ${timelinePath}`);
  }
}

// ---------------------------------------------------------------------------
// Rubric helpers — click rating buttons (1..5) for each row.
// ---------------------------------------------------------------------------

async function fillRubric(page: Page, recommendationLabel: RegExp, notes: string) {
  // Set the role select if present.
  // FIRST select is "Your role on this panel", SECOND is "Overall recommendation".
  const selects = page.locator('select.input');
  const recSel = selects.nth(1);
  if (await recSel.count()) {
    await recSel.selectOption({ label: recommendationLabel }).catch(() => {});
    await sleep(300);
  }

  // Click "4" on each rubric row (8 rows). Each rubric row exposes 5 numeric buttons.
  const rows = page.locator('div.rounded-md.border.border-slate-200.p-4');
  const rowCount = await rows.count();
  for (let r = 0; r < rowCount; r++) {
    const row = rows.nth(r);
    const four = row.getByRole("button", { name: "4" });
    if (await four.count()) {
      await four.click();
      await sleep(180);
    }
  }
  // Overall notes textarea is the LAST textarea on the page.
  const textareas = page.locator("textarea.input");
  const tc = await textareas.count();
  if (tc) {
    await textareas.nth(tc - 1).fill(notes);
    await sleep(400);
  }
}

async function fillFinalRubric(page: Page, decisionLabel: RegExp, notes: string) {
  const decisionSel = page.locator('select.input').first();
  if (await decisionSel.count()) {
    await decisionSel.selectOption({ label: decisionLabel }).catch(() => {});
    await sleep(300);
  }
  const rows = page.locator('div.rounded-md.border.border-slate-200.p-4');
  const rowCount = await rows.count();
  for (let r = 0; r < rowCount; r++) {
    const row = rows.nth(r);
    const four = row.getByRole("button", { name: "4" });
    if (await four.count()) {
      await four.click();
      await sleep(180);
    }
  }
  const textareas = page.locator("textarea.input");
  const tc = await textareas.count();
  if (tc) {
    await textareas.nth(tc - 1).fill(notes);
    await sleep(400);
  }
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
