/* eslint-disable no-console */
/**
 * Adds a voiceover to demo/raw/demo.webm using the chapter timeline that
 * record-demo.ts emits at demo/raw/timeline.json.
 *
 * Pipeline:
 *   1. Map each chapter title -> narration text (NARRATION below).
 *   2. Synthesize each line with macOS `say` (no API key required) into AIFF.
 *   3. Convert AIFF -> WAV (mono, 22.05 kHz) with ffmpeg for predictable mixing.
 *   4. Build one filter graph that delays each clip to its chapter start and
 *      mixes everything onto the source video.
 *   5. Encode H.264 + AAC into demo/output/intern-hiring-demo-voiceover.mp4.
 *
 * Run with:
 *   npx tsx scripts/voiceover.ts
 */
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const RAW = path.join(ROOT, "demo/raw");
const OUT = path.join(ROOT, "demo/output");
const TMP = path.join(RAW, "voiceover");

const SOURCE_VIDEO = path.join(RAW, "demo.webm");
const TIMELINE_PATH = path.join(RAW, "timeline.json");
const FINAL_OUTPUT = path.join(OUT, "intern-hiring-demo-voiceover.mp4");

const VOICE = process.env.SAY_VOICE ?? "Samantha";
const RATE = Number(process.env.SAY_RATE ?? "180");

// ---------------------------------------------------------------------------
// Narration script — keys MUST match the chapter `title` strings emitted in
// demo/raw/timeline.json. Lines are sized to fit between consecutive chapter
// starts so they don't run past their visible overlay.
// ---------------------------------------------------------------------------

const NARRATION: Record<string, string> = {};

NARRATION["Intern Hiring Platform"] =
  "Welcome to the Intern Hiring Platform demo.";
NARRATION["Public landing page"] =
  "Public landing — visitors can apply, or sign in.";
NARRATION["1 · Candidate applies"] =
  "A candidate fills out a multi-section application form, with an optional resume upload.";
NARRATION["Application received"] =
  "Submitted — they land on their dashboard.";
NARRATION["2 · Candidate takes Round 1"] =
  "Now Maya, who's been assigned a Round 1 test, signs in to take it.";
NARRATION["Round 1 — instructions"] =
  "Round 1 is a twenty-minute multiple-choice screening.";
NARRATION["Round 1 questions"] =
  "She works through each question. Categories cover CSE fundamentals, AI ML, DSA, and bar raiser, with a live timer on the right.";
NARRATION["Round 1 submitted"] =
  "Submitted. The server scores her answers.";
NARRATION["3 · Admin dashboard"] =
  "Switching to admin: KPIs, hiring funnel, status breakdown, and the round-one leaderboard, all in one place.";
NARRATION["Candidates list"] =
  "The candidates page is searchable and filterable. We open Maya to review her round-one.";
NARRATION["Candidate profile"] =
  "Her profile, score breakdown, and a per-question answer review.";
NARRATION["4 · Rankings & shortlist"] =
  "On the rankings page, we set a sixty-percent cutoff and a top-N of five, then run a one-click shortlist.";
NARRATION["5 · Question sets"] =
  "Question sets are fully editable — categories, difficulty, marks, options and explanations.";
NARRATION["6 · Users & evaluators"] =
  "Users — admins, ICs, managers, and panel.";
NARRATION["7 · Settings & exports"] =
  "Settings, with CSV exports.";
NARRATION["8 · Move shortlisted candidate to Round 2"] =
  "We promote a shortlisted candidate, Rohan, to Round Two — and assign a tech IC and a manager.";
NARRATION["9 · Round 2 — Technical IC"] =
  "The technical IC signs in. Round Two uses an eight-dimension rubric, plus an overall recommendation: strong hire, hire, hold, or no hire.";
NARRATION["Tech IC submitted"] = "Submitted.";
NARRATION["10 · Round 2 — Manager"] =
  "The manager signs in next. Same rubric — independent assessment, a second opinion before the final panel.";
NARRATION["11 · Schedule final panel"] =
  "Round Two complete. Admin advances Rohan to the final panel and assigns a panel evaluator.";
NARRATION["12 · Final panel evaluation"] =
  "The panel scores company alignment, motivation, brand fit, professionalism, and final suitability — and renders a hire, hold, or reject decision.";
NARRATION["13 · Mark candidate Selected"] =
  "Finally, admin marks Rohan Selected. The status workflow is enforced server-side, and every transition is logged.";
NARRATION["14 · Selected candidate view"] =
  "And from Rohan's side: the full status timeline, round-one score, and the Selected outcome.";
NARRATION["Demo complete"] =
  "That's the end-to-end intern hiring flow.";

// ---------------------------------------------------------------------------

interface ChapterMark { ms: number; title: string; subtitle: string }
interface Timeline { totalMs: number; chapters: ChapterMark[] }

function ensureCmd(cmd: string) {
  const r = spawnSync("which", [cmd]);
  if (r.status !== 0) throw new Error(`${cmd} not found in PATH`);
}

function run(bin: string, args: string[]) {
  execFileSync(bin, args, { stdio: ["ignore", "inherit", "inherit"] });
}

function main() {
  ensureCmd("say");
  ensureCmd("ffmpeg");
  ensureCmd("ffprobe");

  if (!fs.existsSync(SOURCE_VIDEO)) {
    throw new Error(
      `Source video missing: ${SOURCE_VIDEO}. Run \`npm run demo:record\` first.`
    );
  }
  if (!fs.existsSync(TIMELINE_PATH)) {
    throw new Error(
      `Timeline missing: ${TIMELINE_PATH}. Run \`npm run demo:record\` first.`
    );
  }

  const timeline = JSON.parse(
    fs.readFileSync(TIMELINE_PATH, "utf8")
  ) as Timeline;
  fs.mkdirSync(TMP, { recursive: true });
  fs.mkdirSync(OUT, { recursive: true });

  const probe = execFileSync("ffprobe", [
    "-v", "error",
    "-show_entries", "format=duration",
    "-of", "default=noprint_wrappers=1:nokey=1",
    SOURCE_VIDEO,
  ]).toString().trim();
  const videoDurationSec = Number(probe);
  console.log(
    `Video duration: ${videoDurationSec.toFixed(2)}s · chapters: ${timeline.chapters.length}`
  );

  const clips: { wav: string; startMs: number }[] = [];
  for (let i = 0; i < timeline.chapters.length; i++) {
    const ch = timeline.chapters[i];
    const text = NARRATION[ch.title];
    if (!text) {
      console.warn(`(skip) no narration mapped for chapter "${ch.title}"`);
      continue;
    }
    const aiff = path.join(TMP, `seg_${String(i).padStart(2, "0")}.aiff`);
    const wav = path.join(TMP, `seg_${String(i).padStart(2, "0")}.wav`);
    console.log(`  ${msToTimecode(ch.ms)}  ${ch.title}`);
    run("say", ["-v", VOICE, "-r", String(RATE), "-o", aiff, text]);
    run("ffmpeg", [
      "-y",
      "-loglevel", "error",
      "-i", aiff,
      "-ac", "1",
      "-ar", "22050",
      wav,
    ]);
    clips.push({ wav, startMs: ch.ms });
  }
  if (clips.length === 0) {
    throw new Error(
      "No clips generated — check NARRATION keys vs timeline.json titles"
    );
  }

  const inputs: string[] = ["-i", SOURCE_VIDEO];
  for (const c of clips) inputs.push("-i", c.wav);

  const filter: string[] = [];
  clips.forEach((c, i) => {
    const inputIdx = i + 1; // 0 is video
    filter.push(
      `[${inputIdx}:a]adelay=${c.startMs}|${c.startMs},volume=1.6[a${i}]`
    );
  });
  const voiceInputs = clips.map((_, i) => `[a${i}]`).join("");
  filter.push(
    `${voiceInputs}amix=inputs=${clips.length}:dropout_transition=0:normalize=0[voice]`
  );
  // Pad voice with silence so the audio track always covers the full video.
  filter.push(
    `[voice]apad=whole_dur=${videoDurationSec},atrim=duration=${videoDurationSec},asetpts=PTS-STARTPTS[voicea]`
  );

  const ffArgs: string[] = [
    "-y",
    "-loglevel", "error",
    ...inputs,
    "-filter_complex", filter.join(";"),
    "-map", "0:v:0",
    "-map", "[voicea]",
    "-c:v", "libx264",
    "-preset", "slow",
    "-crf", "22",
    "-pix_fmt", "yuv420p",
    "-c:a", "aac",
    "-b:a", "160k",
    "-movflags", "+faststart",
    FINAL_OUTPUT,
  ];

  console.log(`\nMuxing → ${FINAL_OUTPUT}`);
  run("ffmpeg", ffArgs);
  console.log("Done.");
}

function msToTimecode(ms: number) {
  const total = Math.round(ms / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

main();
