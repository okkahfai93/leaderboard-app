import sharp from "sharp";
import { createHash } from "node:crypto";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const ROOT = resolve(import.meta.dirname, "..");
const OUT_DIR = resolve(ROOT, "public/sprites/avatars/t0");
const SUMMARY = resolve(ROOT, "docs/avatar/assets/generated/processed/t0.json");
const APP_MAP = resolve(ROOT, "src/features/profile/t0-avatars.json");
const PROMPTS_DIR = resolve(ROOT, "docs/avatar/assets/generated/prompts");
const BACKGROUND_TOLERANCE = 72;

async function discoverApprovedPaths() {
  const files = await readdir(PROMPTS_DIR);
  const paths = [];

  for (const file of files) {
    if (!file.endsWith("-costume-t0.json")) continue;
    const manifest = JSON.parse(await readFile(resolve(PROMPTS_DIR, file), "utf8"));
    if (manifest.status !== "approved" || !manifest.source_image || !manifest.path) continue;
    paths.push(manifest.path);
  }

  return [...new Set(paths)].sort();
}

function sha256(buffer) {
  return createHash("sha256").update(buffer).digest("hex");
}

function colorDistance(a, b) {
  const dr = a[0] - b[0];
  const dg = a[1] - b[1];
  const db = a[2] - b[2];
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}

function sampleBackground(data, width, height) {
  const samples = [[], [], []];
  const blocks = [
    [0, 0],
    [width - 16, 0],
    [0, height - 16],
    [width - 16, height - 16],
    [Math.floor(width / 2) - 8, 0],
    [Math.floor(width / 2) - 8, height - 16],
  ];

  for (const [startX, startY] of blocks) {
    for (let y = startY; y < startY + 16; y += 1) {
      for (let x = startX; x < startX + 16; x += 1) {
        const offset = (y * width + x) * 4;
        samples[0].push(data[offset]);
        samples[1].push(data[offset + 1]);
        samples[2].push(data[offset + 2]);
      }
    }
  }

  return [median(samples[0]), median(samples[1]), median(samples[2])];
}

function keyBackground(data, width, height, background) {
  const visited = new Uint8Array(width * height);
  const queue = new Int32Array(width * height);
  let head = 0;
  let tail = 0;
  let transparentPixels = 0;

  const enqueue = (index) => {
    if (visited[index]) return;
    const offset = index * 4;
    if (colorDistance([data[offset], data[offset + 1], data[offset + 2]], background) > BACKGROUND_TOLERANCE) {
      return;
    }
    visited[index] = 1;
    queue[tail++] = index;
  };

  for (let x = 0; x < width; x += 1) {
    enqueue(x);
    enqueue((height - 1) * width + x);
  }
  for (let y = 0; y < height; y += 1) {
    enqueue(y * width);
    enqueue(y * width + width - 1);
  }

  while (head < tail) {
    const index = queue[head++];
    const x = index % width;
    const y = Math.floor(index / width);
    const offset = index * 4;
    data[offset] = 0;
    data[offset + 1] = 0;
    data[offset + 2] = 0;
    data[offset + 3] = 0;
    transparentPixels += 1;

    if (x > 0) enqueue(index - 1);
    if (x < width - 1) enqueue(index + 1);
    if (y > 0) enqueue(index - width);
    if (y < height - 1) enqueue(index + width);
    if (x > 0 && y > 0) enqueue(index - width - 1);
    if (x < width - 1 && y > 0) enqueue(index - width + 1);
    if (x > 0 && y < height - 1) enqueue(index + width - 1);
    if (x < width - 1 && y < height - 1) enqueue(index + width + 1);
  }

  for (let index = 0; index < width * height; index += 1) {
    const offset = index * 4;
    if (data[offset + 3] === 0) continue;
    const distance = colorDistance([data[offset], data[offset + 1], data[offset + 2]], background);
    if (distance <= 8) {
      data[offset] = 0;
      data[offset + 1] = 0;
      data[offset + 2] = 0;
      data[offset + 3] = 0;
      transparentPixels += 1;
    }
  }

  return transparentPixels;
}

function removeSpecks(data, width, height) {
  const labels = new Int32Array(width * height);
  const queue = new Int32Array(width * height);
  const sizes = [0];
  const maxYs = [0];
  let label = 0;

  for (let start = 0; start < width * height; start += 1) {
    if (labels[start] !== 0 || data[start * 4 + 3] === 0) continue;
    label += 1;
    let head = 0;
    let tail = 0;
    let size = 0;
    let maxY = 0;
    queue[tail++] = start;
    labels[start] = label;

    while (head < tail) {
      const index = queue[head++];
      const x = index % width;
      const y = Math.floor(index / width);
      size += 1;
      if (y > maxY) maxY = y;

      for (let offsetY = -1; offsetY <= 1; offsetY += 1) {
        for (let offsetX = -1; offsetX <= 1; offsetX += 1) {
          if (offsetX === 0 && offsetY === 0) continue;
          const nextX = x + offsetX;
          const nextY = y + offsetY;
          if (nextX < 0 || nextX >= width || nextY < 0 || nextY >= height) continue;
          const next = nextY * width + nextX;
          if (labels[next] !== 0 || data[next * 4 + 3] === 0) continue;
          labels[next] = label;
          queue[tail++] = next;
        }
      }
    }

    sizes[label] = size;
    maxYs[label] = maxY;
  }

  let mainLabel = 0;
  for (let index = 1; index < sizes.length; index += 1) {
    if (sizes[index] > (sizes[mainLabel] ?? 0)) mainLabel = index;
  }

  let removed = 0;
  for (let index = 0; index < width * height; index += 1) {
    const component = labels[index];
    if (component === 0 || component === mainLabel) continue;
    const isBottomShadow = maxYs[component] >= height * 0.85 && sizes[component] < 5000;
    if (sizes[component] > 20 && !isBottomShadow) continue;
    const offset = index * 4;
    data[offset] = 0;
    data[offset + 1] = 0;
    data[offset + 2] = 0;
    data[offset + 3] = 0;
    removed += 1;
  }

  return removed;
}

function findInteriorHoles(data, width, height) {
  const labels = new Int32Array(width * height);
  const queue = new Int32Array(width * height);
  const holes = [];
  let label = 0;

  for (let start = 0; start < width * height; start += 1) {
    if (labels[start] !== 0 || data[start * 4 + 3] !== 0) continue;
    label += 1;
    let head = 0;
    let tail = 0;
    queue[tail++] = start;
    labels[start] = label;
    const pixels = [];
    let touchesBorder = false;

    while (head < tail) {
      const index = queue[head++];
      const x = index % width;
      const y = Math.floor(index / width);
      pixels.push(index);
      if (x === 0 || y === 0 || x === width - 1 || y === height - 1) touchesBorder = true;

      for (let offsetY = -1; offsetY <= 1; offsetY += 1) {
        for (let offsetX = -1; offsetX <= 1; offsetX += 1) {
          if (offsetX === 0 && offsetY === 0) continue;
          const nextX = x + offsetX;
          const nextY = y + offsetY;
          if (nextX < 0 || nextX >= width || nextY < 0 || nextY >= height) continue;
          const next = nextY * width + nextX;
          if (labels[next] !== 0 || data[next * 4 + 3] !== 0) continue;
          labels[next] = label;
          queue[tail++] = next;
        }
      }
    }

    if (!touchesBorder) holes.push({ label, pixels });
  }

  return { holes, labels, label };
}

function fillInteriorHoles(data, width, height, background) {
  const { holes, labels, label } = findInteriorHoles(data, width, height);
  const isHole = new Uint8Array(label + 1);
  for (const hole of holes) isHole[hole.label] = 1;

  const fillColors = new Map();
  const fillQueue = [];

  for (const hole of holes) {
    for (const index of hole.pixels) {
      const x = index % width;
      const y = Math.floor(index / width);
      for (let offsetY = -1; offsetY <= 1; offsetY += 1) {
        for (let offsetX = -1; offsetX <= 1; offsetX += 1) {
          if (offsetX === 0 && offsetY === 0) continue;
          const nextX = x + offsetX;
          const nextY = y + offsetY;
          if (nextX < 0 || nextX >= width || nextY < 0 || nextY >= height) continue;
          const next = nextY * width + nextX;
          if (data[next * 4 + 3] === 0) continue;
          const offset = next * 4;
          const color = [data[offset], data[offset + 1], data[offset + 2]];
          if (Math.max(...color) < 60) continue;
          if (colorDistance(color, background) < 40) continue;
          if (!fillColors.has(index)) {
            fillColors.set(index, color);
            fillQueue.push(index);
          }
        }
      }
    }
  }

  let head = 0;
  while (head < fillQueue.length) {
    const index = fillQueue[head++];
    const color = fillColors.get(index);
    const x = index % width;
    const y = Math.floor(index / width);

    for (let offsetY = -1; offsetY <= 1; offsetY += 1) {
      for (let offsetX = -1; offsetX <= 1; offsetX += 1) {
        if (offsetX === 0 && offsetY === 0) continue;
        const nextX = x + offsetX;
        const nextY = y + offsetY;
        if (nextX < 0 || nextX >= width || nextY < 0 || nextY >= height) continue;
        const next = nextY * width + nextX;
        if (!isHole[labels[next]] || fillColors.has(next)) continue;
        fillColors.set(next, color);
        fillQueue.push(next);
      }
    }
  }

  const fallback = [63, 85, 111];
  let filledPixels = 0;
  for (const hole of holes) {
    for (const index of hole.pixels) {
      const offset = index * 4;
      const color = fillColors.get(index) ?? fallback;
      data[offset] = color[0];
      data[offset + 1] = color[1];
      data[offset + 2] = color[2];
      data[offset + 3] = 255;
      filledPixels += 1;
    }
  }

  return { filledHoles: holes.length, filledPixels };
}

function opaqueBounds(data, width, height) {
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (data[(y * width + x) * 4 + 3] === 0) continue;
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
    }
  }

  return maxX < 0 ? null : { minX, minY, maxX, maxY };
}

function validateCanvas(data, width, height) {
  const issues = [];

  for (const [x, y] of [[0, 0], [width - 1, 0], [0, height - 1], [width - 1, height - 1]]) {
    if (data[(y * width + x) * 4 + 3] !== 0) issues.push(`corner (${x},${y}) is not transparent`);
  }

  for (let y = 0; y < height; y += 1) {
    let opaqueInRow = 0;
    for (let x = 0; x < width; x += 1) {
      if (data[(y * width + x) * 4 + 3] !== 0) opaqueInRow += 1;
    }
    if (opaqueInRow === width) issues.push(`full-width opaque row at y=${y}`);
  }

  return issues;
}

async function processPath(path) {
  const promptPath = resolve(ROOT, `docs/avatar/assets/generated/prompts/${path}-costume-t0.json`);
  const manifest = JSON.parse(await readFile(promptPath, "utf8"));
  const sourcePath = resolve(ROOT, manifest.source_image);
  const sourceBuffer = await readFile(sourcePath);
  const sourceMeta = await sharp(sourceBuffer).metadata();

  if (sourceMeta.width !== 1024 || sourceMeta.height !== 1024) {
    throw new Error(`${path}: expected 1024x1024 source, got ${sourceMeta.width}x${sourceMeta.height}`);
  }

  const { data, info } = await sharp(sourceBuffer).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const background = sampleBackground(data, info.width, info.height);
  const transparentPixels = keyBackground(data, info.width, info.height, background);
  const removedSpecks = removeSpecks(data, info.width, info.height);
  const holeFill = fillInteriorHoles(data, info.width, info.height, background);
  const remainingHoles = findInteriorHoles(data, info.width, info.height).holes.length;
  const issues = validateCanvas(data, info.width, info.height);
  if (remainingHoles > 0) issues.push(`${remainingHoles} interior hole(s) remain after fill`);

  const outputBuffer = await sharp(data, {
    raw: { width: info.width, height: info.height, channels: 4 },
  })
    .png({ compressionLevel: 9, adaptiveFiltering: true })
    .toBuffer();

  await mkdir(OUT_DIR, { recursive: true });
  await writeFile(resolve(OUT_DIR, `${path}.png`), outputBuffer);

  return {
    path,
    source: manifest.source_image,
    source_sha256: sha256(sourceBuffer),
    output: `public/sprites/avatars/t0/${path}.png`,
    output_sha256: sha256(outputBuffer),
    dimensions: `${info.width}x${info.height}`,
    strategy: "background-key",
    background_sample: `#${background.map((value) => value.toString(16).padStart(2, "0")).join("").toUpperCase()}`,
    transparent_pixels: transparentPixels,
    removed_specks: removedSpecks,
    filled_holes: holeFill.filledHoles,
    filled_pixels: holeFill.filledPixels,
    remaining_holes: remainingHoles,
    opaque_bbox: opaqueBounds(data, info.width, info.height),
    issues,
  };
}

const PATHS = await discoverApprovedPaths();
if (PATHS.length === 0) throw new Error(`No approved T0 manifests found in ${PROMPTS_DIR}`);

const results = [];
for (const path of PATHS) {
  const result = await processPath(path);
  results.push(result);
  const suffix = result.issues.length ? ` issues: ${result.issues.join("; ")}` : " ok";
  console.log(
    `${path}: ${result.dimensions}, bg ${result.background_sample}, ${Math.round(result.transparent_pixels / (1024 * 1024) * 100)}% transparent, filled ${result.filled_holes} holes (${result.filled_pixels}px), remaining ${result.remaining_holes}${suffix}`,
  );
}

await mkdir(resolve(ROOT, "docs/avatar/assets/generated/processed"), { recursive: true });
await writeFile(SUMMARY, `${JSON.stringify({ generated_at: new Date().toISOString(), items: results }, null, 2)}\n`);
await writeFile(
  APP_MAP,
  `${JSON.stringify(
    Object.fromEntries(
      results.map((result) => [result.path, `/${result.output.replace(/^public\//, "")}`]),
    ),
    null,
    2,
  )}\n`,
);

const failures = results.filter((result) => result.issues.length > 0);
if (failures.length > 0) {
  console.error(`Validation issues in ${failures.length} sprite(s); see ${SUMMARY}`);
  process.exitCode = 1;
}
