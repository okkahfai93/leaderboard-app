import sharp from "sharp";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import {
  findInteriorHoles,
  keyMagentaBackground,
  opaqueBounds,
  removeMagentaFringe,
  removeSpecks,
  sha256,
  validateCanvas,
} from "./process-avatar-sprites.mjs";

const ROOT = resolve(import.meta.dirname, "..");
const ART_DIR = resolve(ROOT, "art/avatar");
const ANIMATIONS_DIR = resolve(ART_DIR, "processed/animations");
const DEFAULT_MANIFEST = resolve(ART_DIR, "prompts/str-dex/costume-t0-idle-s.json");
const MANIFEST_PATH = resolve(ROOT, process.argv[2] ?? DEFAULT_MANIFEST);
const FRAME_SIZE = 1024;
const PREVIEW_SIZE = 512;
const PREVIEW_BACKGROUND = "#17151d";

function rel(path) {
  return path.replace(`${ROOT}/`, "");
}

function countEdgeBlends(data, width, height) {
  let count = 0;
  for (let index = 0; index < width * height; index += 1) {
    const offset = index * 4;
    if (data[offset + 3] === 0) continue;
    const r = data[offset];
    const g = data[offset + 1];
    const b = data[offset + 2];
    if (r === 255 && g === 0 && b === 255) continue;
    if (r > g + 40 && b > g + 30) count += 1;
  }
  return count;
}

function removeResidualMagenta(data, width, height) {
  let removed = 0;
  for (let index = 0; index < width * height; index += 1) {
    const offset = index * 4;
    if (data[offset + 3] === 0) continue;
    const r = data[offset];
    const g = data[offset + 1];
    const b = data[offset + 2];
    if (r > g + 40 && b > g + 30) {
      data[offset] = 0;
      data[offset + 1] = 0;
      data[offset + 2] = 0;
      data[offset + 3] = 0;
      removed += 1;
    }
  }
  return removed;
}

async function renderSheet(frameBuffers, outputPath) {
  const width = FRAME_SIZE * frameBuffers.length;
  await sharp({
    create: {
      width,
      height: FRAME_SIZE,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite(
      frameBuffers.map((buffer, index) => ({
        input: buffer,
        left: index * FRAME_SIZE,
        top: 0,
      })),
    )
    .png({ compressionLevel: 9, adaptiveFiltering: true })
    .toFile(outputPath);
  return width;
}

async function renderPreview(frameBuffers, outputPath) {
  const width = PREVIEW_SIZE * frameBuffers.length;
  const resized = await Promise.all(
    frameBuffers.map((buffer) =>
      sharp(buffer)
        .resize(PREVIEW_SIZE, PREVIEW_SIZE, { fit: "inside", kernel: "lanczos3" })
        .png()
        .toBuffer(),
    ),
  );
  await sharp({
    create: {
      width,
      height: PREVIEW_SIZE,
      channels: 3,
      background: PREVIEW_BACKGROUND,
    },
  })
    .composite(
      resized.map((buffer, index) => ({
        input: buffer,
        left: index * PREVIEW_SIZE,
        top: 0,
      })),
    )
    .png({ compressionLevel: 9, adaptiveFiltering: true })
    .toFile(outputPath);
  return width;
}

function renderHtmlPreview({ sheet, frameCount, fps, outputPath }) {
  const duration = frameCount / fps;
  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>${sheet}</title>
  <style>
    html, body { margin: 0; height: 100%; background: ${PREVIEW_BACKGROUND}; color: #eee; font: 14px system-ui, sans-serif; }
    body { display: grid; place-items: center; }
    .stage { display: grid; gap: 12px; justify-items: center; }
    .sprite {
      width: ${PREVIEW_SIZE}px;
      height: ${PREVIEW_SIZE}px;
      background-image: url("./${sheet}");
      background-repeat: no-repeat;
      background-size: ${PREVIEW_SIZE * frameCount}px ${PREVIEW_SIZE}px;
      animation: idle ${duration}s steps(${frameCount}) infinite;
    }
    @keyframes idle { to { background-position: -${PREVIEW_SIZE * frameCount}px 0; } }
    .meta { opacity: 0.7; }
  </style>
</head>
<body>
  <div class="stage">
    <div class="sprite" role="img" aria-label="Idle animation preview"></div>
    <div class="meta">${frameCount} frames at ${fps} FPS, loop, ${PREVIEW_SIZE}px preview</div>
  </div>
</body>
</html>
`;
  return writeFile(outputPath, html);
}

async function main() {
  const manifestBuffer = await readFile(MANIFEST_PATH);
  const manifest = JSON.parse(manifestBuffer.toString("utf8"));
  if (manifest.kind !== "animation") {
    throw new Error(`${rel(MANIFEST_PATH)} is not an animation manifest`);
  }
  if (manifest.state !== "idle" || manifest.direction !== "s") {
    throw new Error(
      `Unsupported state/direction ${manifest.state}/${manifest.direction} in ${rel(MANIFEST_PATH)}`,
    );
  }
  if (!Array.isArray(manifest.frames) || manifest.frames.length !== manifest.frame_count) {
    throw new Error(`Frame count mismatch in ${rel(MANIFEST_PATH)}`);
  }

  const playbackOrder = manifest.playback?.order ?? manifest.frames.map((frame) => frame.frame);
  const playbackFps = manifest.playback?.fps ?? manifest.playback_fps ?? manifest.fps;
  for (const frameIndex of playbackOrder) {
    if (!manifest.frames.some((frame) => frame.frame === frameIndex)) {
      throw new Error(`Playback references missing frame ${frameIndex}`);
    }
  }

  const outputDir = resolve(
    ANIMATIONS_DIR,
    manifest.path,
    manifest.costume.toLowerCase(),
    `${manifest.state}-${manifest.direction}`,
  );
  await mkdir(outputDir, { recursive: true });

  const frameBuffers = new Map();
  const frameResults = [];
  let failures = 0;

  for (const frame of manifest.frames) {
    if (frame.status !== "approved") {
      throw new Error(`Frame ${frame.frame} is ${frame.status}; approve it before processing`);
    }
    const sourcePath = resolve(ROOT, frame.file);
    const sourceBuffer = await readFile(sourcePath);
    const sourceMeta = await sharp(sourceBuffer).metadata();
    if (sourceMeta.width !== FRAME_SIZE || sourceMeta.height !== FRAME_SIZE) {
      throw new Error(
        `Frame ${frame.frame}: expected ${FRAME_SIZE}x${FRAME_SIZE}, got ${sourceMeta.width}x${sourceMeta.height}`,
      );
    }

    const { data, info } = await sharp(sourceBuffer)
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    const edgeBlendsBefore = countEdgeBlends(data, info.width, info.height);
    const keyed = keyMagentaBackground(data, info.width, info.height);
    const removedFringe = removeMagentaFringe(data, info.width, info.height);
    const removedResidualMagenta = removeResidualMagenta(data, info.width, info.height);
    const removedSpecks = removeSpecks(data, info.width, info.height);
    const remainingHoles = findInteriorHoles(data, info.width, info.height).holes.length;
    const edgeBlendsAfter = countEdgeBlends(data, info.width, info.height);
    const issues = validateCanvas(data, info.width, info.height);
    const outputBuffer = await sharp(data, {
      raw: { width: info.width, height: info.height, channels: 4 },
    })
      .png({ compressionLevel: 9, adaptiveFiltering: true })
      .toBuffer();
    const outputPath = resolve(
      outputDir,
      `${manifest.state}-${manifest.direction}-${String(frame.frame).padStart(2, "0")}.png`,
    );
    await writeFile(outputPath, outputBuffer);
    frameBuffers.set(frame.frame, outputBuffer);

    if (issues.length || edgeBlendsAfter > 0) failures += 1;
    frameResults.push({
      frame: frame.frame,
      source: frame.file,
      source_sha256: sha256(sourceBuffer),
      output: rel(outputPath),
      output_sha256: sha256(outputBuffer),
      dimensions: `${info.width}x${info.height}`,
      transparent_pixels: keyed.transparentPixels,
      despilled_pixels: keyed.despilledPixels,
      removed_fringe: removedFringe,
      removed_residual_magenta: removedResidualMagenta,
      removed_specks: removedSpecks,
      remaining_holes: remainingHoles,
      edge_blends_before: edgeBlendsBefore,
      edge_blends_after: edgeBlendsAfter,
      opaque_bbox: opaqueBounds(data, info.width, info.height),
      issues,
    });
    console.log(
      `frame ${frame.frame}: ${keyed.transparentPixels} transparent, fringe ${removedFringe}, residual magenta ${removedResidualMagenta}, specks ${removedSpecks}, edge blends ${edgeBlendsBefore}->${edgeBlendsAfter}, holes ${remainingHoles}${issues.length ? ` issues: ${issues.join("; ")}` : ""}`,
    );
  }

  const sheetPath = resolve(outputDir, `${manifest.state}-${manifest.direction}-sheet.png`);
  const previewPath = resolve(outputDir, `${manifest.state}-${manifest.direction}-preview.png`);
  const htmlPath = resolve(outputDir, `${manifest.state}-${manifest.direction}-preview.html`);
  const summaryPath = resolve(outputDir, `${manifest.state}-${manifest.direction}.json`);

  const sheetWidth = await renderSheet(
    playbackOrder.map((frameIndex) => frameBuffers.get(frameIndex)),
    sheetPath,
  );
  const previewWidth = await renderPreview(
    playbackOrder.map((frameIndex) => frameBuffers.get(frameIndex)),
    previewPath,
  );
  await renderHtmlPreview({
    sheet: `${manifest.state}-${manifest.direction}-sheet.png`,
    frameCount: playbackOrder.length,
    fps: playbackFps,
    outputPath: htmlPath,
  });

  const sheetBuffer = await readFile(sheetPath);
  const previewBuffer = await readFile(previewPath);
  const summary = {
    generated_at: new Date().toISOString(),
    path: manifest.path,
    costume: manifest.costume,
    state: manifest.state,
    direction: manifest.direction,
    frame_count: playbackOrder.length,
    source_frame_count: manifest.frame_count,
    playback_order: playbackOrder,
    playback_note: manifest.playback?.note ?? null,
    fps: playbackFps,
    authored_fps: manifest.fps,
    fps_note: manifest.fps_note ?? null,
    loop: manifest.loop,
    canvas: `${FRAME_SIZE}x${FRAME_SIZE}`,
    field: manifest.field,
    source_manifest: rel(MANIFEST_PATH),
    source_manifest_sha256: sha256(manifestBuffer),
    output_dir: rel(outputDir),
    sheet: rel(sheetPath),
    sheet_sha256: sha256(sheetBuffer),
    sheet_dimensions: `${sheetWidth}x${FRAME_SIZE}`,
    preview: rel(previewPath),
    preview_sha256: sha256(previewBuffer),
    preview_dimensions: `${previewWidth}x${PREVIEW_SIZE}`,
    html_preview: rel(htmlPath),
    frames: frameResults,
    qa: {
      all_frames_approved: true,
      all_corners_transparent: frameResults.every(
        (frame) => !frame.issues.some((issue) => issue.includes("corner")),
      ),
      residual_edge_blends: frameResults.reduce((sum, frame) => sum + frame.edge_blends_after, 0),
      failures,
    },
  };
  await writeFile(summaryPath, `${JSON.stringify(summary, null, 2)}\n`);

  console.log(`sheet: ${rel(sheetPath)} (${sheetWidth}x${FRAME_SIZE})`);
  console.log(`preview: ${rel(previewPath)} (${previewWidth}x${PREVIEW_SIZE})`);
  console.log(
    `playback: ${playbackOrder.join("->")} @ ${playbackFps} FPS (${playbackOrder.length} steps)`,
  );
  console.log(`summary: ${rel(summaryPath)}`);

  if (failures > 0) {
    console.error(`${failures} frame(s) still have keying issues`);
    process.exitCode = 1;
  }
}

await main();
