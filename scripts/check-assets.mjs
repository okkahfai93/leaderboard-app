import { existsSync } from "node:fs";
import { readdir, readFile, stat } from "node:fs/promises";
import { extname, relative, resolve, sep } from "node:path";

const ROOT = resolve(import.meta.dirname, "..");
const PUBLIC_DIR = resolve(ROOT, "public");
const ASSETS_DIR = resolve(ROOT, "src/assets");
const PROFILE_DIR = resolve(ROOT, "src/features/profile");
const DIST_DIR = resolve(ROOT, "dist");
const MAX_AVATAR_BYTES = 200 * 1024;
const MAX_EMITTED_MEDIA_BYTES = 250 * 1024;
const MEDIA_EXTENSIONS = new Set([".png", ".jpg", ".jpeg", ".webp", ".avif", ".mp3", ".ogg", ".wav"]);

const PUBLIC_ALLOW = new Set([
  "_headers",
  "OneSignalSDKWorker.js",
  "apple-touch-icon.png",
  "favicon-32.png",
  "favicon.ico",
  "favicon.svg",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/icon-maskable-512.png",
  "site.webmanifest",
]);

const STAT_ICONS = ["str", "dex", "int", "cha"].map((stat) => `sprites/stat-icons/${stat}.png`);
const STATIC_ASSETS = new Set([...STAT_ICONS, "sfx/tier-up.mp3"]);

function toPosixPath(value) {
  return value.split(sep).join("/");
}

async function walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const full = resolve(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await walk(full)));
    } else if (entry.isFile()) {
      files.push(full);
    }
  }
  return files;
}

function fail(messages) {
  for (const message of messages) console.error(`- ${message}`);
  process.exitCode = 1;
}

async function checkPublicLane() {
  if (!existsSync(PUBLIC_DIR)) return [];
  const files = await walk(PUBLIC_DIR);
  const found = new Set(files.map((file) => toPosixPath(relative(PUBLIC_DIR, file))));
  const messages = [];

  for (const path of found) {
    if (!PUBLIC_ALLOW.has(path)) {
      messages.push(
        `public/${path} is not allowlisted; source art belongs in art/ and shipped assets belong in src/assets/`,
      );
    }
  }
  for (const path of PUBLIC_ALLOW) {
    if (!found.has(path)) messages.push(`public/${path} is missing from the fixed public lane`);
  }
  if (existsSync(resolve(ROOT, "public/sprites"))) {
    messages.push("public/sprites must not exist; import sprites from src/assets instead");
  }
  if (existsSync(resolve(ROOT, "assets"))) {
    messages.push("top-level assets/ must not exist; source art belongs in art/");
  }

  return messages;
}

async function importedAvatarPaths() {
  const files = (await readdir(PROFILE_DIR))
    .filter((file) => /^t\d-avatars\.ts$/.test(file))
    .map((file) => resolve(PROFILE_DIR, file));
  const imported = new Set();
  const pattern = /["']@\/assets\/(sprites\/avatars\/t\d\/[^"']+\.png)["']/g;

  for (const file of files) {
    const text = await readFile(file, "utf8");
    for (const match of text.matchAll(pattern)) imported.add(match[1]);
  }

  return imported;
}

async function pngSize(file) {
  const buffer = await readFile(file);
  if (buffer.length < 24 || buffer.toString("ascii", 1, 4) !== "PNG") return null;
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
}

async function checkShippedLane() {
  if (!existsSync(ASSETS_DIR)) return ["src/assets is missing"];
  const files = await walk(ASSETS_DIR);
  const found = new Set(files.map((file) => toPosixPath(relative(ASSETS_DIR, file))));
  const imported = await importedAvatarPaths();
  const allowed = new Set([...imported, ...STATIC_ASSETS]);
  const messages = [];

  for (const path of found) {
    if (!allowed.has(path)) {
      messages.push(
        `src/assets/${path} is not imported by the app; remove it or add it to the published asset set`,
      );
    }
  }
  for (const path of allowed) {
    if (!found.has(path)) messages.push(`src/assets/${path} is imported or expected but missing`);
  }

  for (const path of found) {
    if (!path.startsWith("sprites/avatars/")) continue;
    const file = resolve(ASSETS_DIR, path);
    const size = await stat(file);
    const dimensions = await pngSize(file);
    if (!dimensions || dimensions.width !== 512 || dimensions.height !== 512) {
      messages.push(`src/assets/${path} must be a 512x512 PNG`);
    }
    if (size.size > MAX_AVATAR_BYTES) {
      messages.push(
        `src/assets/${path} is ${Math.round(size.size / 1024)} KB; keep avatar derivatives under ${Math.round(MAX_AVATAR_BYTES / 1024)} KB`,
      );
    }
  }

  return messages;
}

async function checkDistLane() {
  if (!existsSync(DIST_DIR)) return ["dist is missing; run vite build first"];
  if (existsSync(resolve(DIST_DIR, "sprites"))) {
    return ["dist/sprites must not exist; sprites are emitted from src/assets imports"];
  }

  const files = await walk(DIST_DIR);
  const messages = [];
  let total = 0;
  const media = [];

  for (const file of files) {
    const size = (await stat(file)).size;
    total += size;
    const extension = extname(file).toLowerCase();
    if (MEDIA_EXTENSIONS.has(extension)) media.push({ file, size });
  }

  for (const { file, size } of media) {
    const path = toPosixPath(relative(DIST_DIR, file));
    if (path.startsWith("assets/") && size > MAX_EMITTED_MEDIA_BYTES) {
      messages.push(
        `dist/${path} is ${Math.round(size / 1024)} KB; emitted media should stay under ${Math.round(MAX_EMITTED_MEDIA_BYTES / 1024)} KB`,
      );
    }
  }

  console.log(`dist total: ${(total / 1024 / 1024).toFixed(2)} MB`);
  const sizes = await Promise.all(
    files.map(async (file) => ({
      path: toPosixPath(relative(DIST_DIR, file)),
      size: (await stat(file)).size,
    })),
  );
  for (const item of sizes.sort((left, right) => right.size - left.size).slice(0, 5)) {
    console.log(`  ${(item.size / 1024).toFixed(1)} KB  ${item.path}`);
  }

  return messages;
}

const mode = process.argv.includes("--dist") ? "dist" : "source";
const messages = mode === "dist" ? await checkDistLane() : [
  ...(await checkPublicLane()),
  ...(await checkShippedLane()),
];

if (messages.length > 0) {
  console.error(`Asset check failed (${mode}):`);
  fail(messages);
} else {
  console.log(`Asset check passed (${mode})`);
}
