#!/usr/bin/env node
/**
 * Generate static Practice-mode Fun Voices MP3s into public/audio/sim/<id>.mp3
 * with SHA-1 manifest skipping, strict free-model allowlist, MP3 validation,
 * sequential rate-limit pacing, and optional --character / --line filtering.
 *
 *   node --env-file=.env.local scripts/gen-fun-voices.mjs [--model s3-pro-free] [--character <role>] [--line <id>]
 *
 * NEVER prints or logs FISH_AUDIO_API_KEY. Browser never receives the key.
 */
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";
import { FUN_VOICE_LINES } from "../src/sim/voices/lines.ts";

const config = JSON.parse(readFileSync(path.resolve("src/sim/voices/cast.config.json"), "utf8"));
const allowedModels = new Set(config.allowedModels);

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : fallback;
};

const KEY = process.env.FISH_AUDIO_API_KEY;
if (!KEY) throw new Error("Missing FISH_AUDIO_API_KEY in environment (load via --env-file=.env.local).");

const MODEL = arg("model", config.defaultModel);
if (!allowedModels.has(MODEL)) {
  throw new Error(`Refusing non-allowlisted model "${MODEL}". Allowed: ${[...allowedModels].join(", ")}`);
}

const FILTER_CHAR = arg("character", null);
const FILTER_LINE = arg("line", null);
const OUT = path.resolve("public/audio/sim");
const MANIFEST_PATH = path.join(OUT, "manifest.json");
const MAX_LINE_BYTES = 5 * 1024 * 1024;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const hasFfmpeg = spawnSync("ffmpeg", ["-version"], { stdio: "ignore" }).status === 0;

mkdirSync(OUT, { recursive: true });
const manifest = (() => {
  try {
    return JSON.parse(readFileSync(MANIFEST_PATH, "utf8"));
  } catch (err) {
    if (err.code === "ENOENT") return {};
    throw err;
  }
})();

function isValidMp3(buf) {
  return (
    buf.length > 512 &&
    buf.length < MAX_LINE_BYTES &&
    (buf.subarray(0, 3).toString("latin1") === "ID3" ||
      (buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0))
  );
}

async function synth({ reference_id, text, language }) {
  // Free-tier models (s3-pro-free / s2.1-pro-free) reject custom prosody.speed with HTTP 400.
  const body = {
    text,
    format: "mp3",
    reference_id,
    ...(language ? { language } : {}),
  };
  for (let attempt = 0; attempt < 4; attempt++) {
    const res = await fetch("https://api.fish.audio/v1/tts", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${KEY}`,
        "Content-Type": "application/json",
        model: MODEL,
      },
      body: JSON.stringify(body),
    });
    if (res.ok) {
      const buf = Buffer.from(await res.arrayBuffer());
      const contentType = res.headers.get("content-type") ?? "";
      if (!isValidMp3(buf)) {
        throw new Error(`Invalid MP3 (${buf.length} B, content-type: ${contentType})`);
      }
      return buf;
    }
    if ((res.status === 429 || res.status >= 500) && attempt < 3) {
      const retryAfter = Number(res.headers.get("retry-after"));
      const delayMs = Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : 2000 * 2 ** attempt;
      await sleep(delayMs);
      continue;
    }
    throw new Error(`Fish Audio ${res.status}: ${(await res.text()).slice(0, 180)}`);
  }
  throw new Error("Fish Audio exhausted retries");
}

const targets = FUN_VOICE_LINES.filter((line) => {
  if (FILTER_CHAR && line.character !== FILTER_CHAR) return false;
  if (FILTER_LINE && line.id !== FILTER_LINE) return false;
  return true;
});

if (targets.length === 0) {
  console.log("No matching lines for filters.");
  process.exit(0);
}

let generated = 0;
let skipped = 0;
for (const line of targets) {
  if (!/^[a-z0-9_-]+$/i.test(line.id)) throw new Error(`Unsafe line id: ${line.id}`);
  const role = config.characters[line.character];
  if (!role) throw new Error(`Unknown character: ${line.character}`);
  const outFile = path.join(OUT, `${line.id}.mp3`);
  if (path.relative(OUT, outFile).startsWith("..")) throw new Error(`Path escapes output dir: ${outFile}`);

  const hash = createHash("sha1")
    .update(`${MODEL}\n${role.reference_id}\n${role.language ?? "auto"}\n${line.performanceText}`)
    .digest("hex")
    .slice(0, 12);

  if (manifest[line.id]?.hash === hash && existsSync(outFile)) {
    skipped++;
    continue;
  }

  const audio = await synth({
    reference_id: role.reference_id,
    text: line.performanceText,
    language: role.language ?? undefined,
  });
  writeFileSync(outFile, audio);

  if (hasFfmpeg) {
    const tmp = `${outFile}.tmp.mp3`;
    if (spawnSync("ffmpeg", ["-y", "-v", "error", "-i", outFile, "-ac", "1", "-b:a", "48k", tmp]).status === 0) {
      renameSync(tmp, outFile);
    }
  }

  const finalBytes = readFileSync(outFile).length;
  manifest[line.id] = {
    hash,
    character: line.character,
    trigger: line.trigger,
    model: MODEL,
    bytes: finalBytes,
  };
  writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2) + "\n");
  generated++;
  console.log(`[${generated + skipped}/${targets.length}] ${line.id}: ${(finalBytes / 1024).toFixed(1)} KB`);
  await sleep(600);
}

console.log(`Done. Generated: ${generated}, skipped (unchanged): ${skipped}, total in manifest: ${Object.keys(manifest).length}`);
