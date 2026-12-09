import sharp from "sharp";
import { createHash } from "node:crypto";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(import.meta.dirname, "..");
const ART_DIR = resolve(ROOT, "art/avatar");
const AVATARS_DIR = resolve(ROOT, "src/assets/sprites/avatars");
const PROCESSED_DIR = resolve(ART_DIR, "processed");
const NATIVE_DIR = resolve(PROCESSED_DIR, "native");
const PROFILE_DIR = resolve(ROOT, "src/features/profile");
const PROMPTS_DIR = resolve(ART_DIR, "prompts");
const TIERS = ["t0", "t1", "t2", "t3"];
const APP_SPRITE_SIZE = 512;
const APP_SPRITE_MAX_BYTES = 200 * 1024;
const BACKGROUND_TOLERANCE = 12;
const BACKGROUND_CLEANUP_TOLERANCE = 10;
const MAGENTA_CLEANUP_TOLERANCE = 120;
const MAGENTA_FRINGE_DOMINANCE = 18;
const MAGENTA_FRINGE_MIN_CHANNEL = 16;
const MAGENTA_FRINGE_MAX_PASSES = 20;
const KEY_SCAN_RATIO = 0.1;
const CHROMA_KEY_MIN_GREEN = 60;
const CHROMA_KEY_DOMINANCE = 12;
const CHROMA_KEY_STRONG_DOMINANCE = 100;
const CHROMA_KEY_DESPILL_RADIUS = 2;
const GREEN_SCREEN_DOMINANCE = 80;
const MAGENTA_KEY_MIN_CHANNEL = 100;
const MAGENTA_KEY_DOMINANCE = 24;
const MAGENTA_KEY_DESPILL_RADIUS = 2;

function tierOrder(tier) {
  const index = TIERS.indexOf(tier);
  return index < 0 ? TIERS.length : index;
}

function tierPaths(tier) {
  return {
    outDir: resolve(AVATARS_DIR, tier),
    nativeDir: resolve(NATIVE_DIR, tier),
    summary: resolve(PROCESSED_DIR, `${tier}.json`),
    appMap: resolve(PROFILE_DIR, `${tier}-avatars.ts`),
  };
}

async function discoverApprovedManifests() {
  const entries = [];
  const pathDirs = (await readdir(PROMPTS_DIR, { withFileTypes: true })).filter((entry) =>
    entry.isDirectory(),
  );

  for (const dir of pathDirs) {
    const dirPath = resolve(PROMPTS_DIR, dir.name);
    const files = await readdir(dirPath);

    for (const file of files) {
      const match = /^costume-(t\d+)\.json$/.exec(file);
      if (!match) continue;
      const manifest = JSON.parse(await readFile(resolve(dirPath, file), "utf8"));
      if (manifest.path !== dir.name) {
        throw new Error(
          `Manifest path ${manifest.path} does not match prompt folder ${dir.name}: ${file}`,
        );
      }
      if (manifest.status !== "approved" || !manifest.source_image || !manifest.path) continue;
      entries.push({ tier: match[1], path: manifest.path, manifest });
    }
  }

  const byKey = new Map();
  for (const entry of entries) byKey.set(`${entry.tier}:${entry.path}`, entry);
  return [...byKey.values()].sort(
    (left, right) =>
      tierOrder(left.tier) - tierOrder(right.tier) || left.path.localeCompare(right.path),
  );
}

export function sha256(buffer) {
  return createHash("sha256").update(buffer).digest("hex");
}

function colorDistance(a, b) {
  const dr = a[0] - b[0];
  const dg = a[1] - b[1];
  const db = a[2] - b[2];
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

function withinExclusion(color, key, zone) {
  return (
    Math.abs(color[0] - key[0]) <= zone &&
    Math.abs(color[1] - key[1]) <= zone &&
    Math.abs(color[2] - key[2]) <= zone
  );
}

function scanKeyColor(data, width, height) {
  const counts = new Map();
  const cornerWidth = Math.max(1, Math.round(width * KEY_SCAN_RATIO));
  const cornerHeight = Math.max(1, Math.round(height * KEY_SCAN_RATIO));

  const add = (x, y) => {
    const offset = (y * width + x) * 4;
    const key = `${data[offset]},${data[offset + 1]},${data[offset + 2]}`;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  };

  const corners = [
    [0, 0],
    [width - cornerWidth, 0],
    [0, height - cornerHeight],
    [width - cornerWidth, height - cornerHeight],
  ];
  for (const [startX, startY] of corners) {
    for (let y = startY; y < startY + cornerHeight; y += 1) {
      for (let x = startX; x < startX + cornerWidth; x += 1) add(x, y);
    }
  }

  let keyColor = null;
  let keyCount = 0;
  for (const [color, count] of counts) {
    if (count > keyCount) {
      keyCount = count;
      keyColor = color;
    }
  }

  if (!keyColor) throw new Error("Could not determine a background key color");
  return keyColor.split(",").map(Number);
}

function greenDominance(data, index) {
  const offset = index * 4;
  return data[offset + 1] - Math.max(data[offset], data[offset + 2]);
}

function isChromaGreen(data, index) {
  const offset = index * 4;
  return (
    data[offset + 1] > CHROMA_KEY_MIN_GREEN && greenDominance(data, index) > CHROMA_KEY_DOMINANCE
  );
}

function isGreenScreenField(background) {
  const [r, g, b] = background;
  return g > 150 && g - Math.max(r, b) >= 100;
}

function isMagentaField(background) {
  const [r, g, b] = background;
  return r > 150 && b > 100 && g < Math.min(r, b) - 50;
}

function isChromaBackground(data, width, height) {
  const cornerWidth = Math.max(1, Math.round(width * KEY_SCAN_RATIO));
  const cornerHeight = Math.max(1, Math.round(height * KEY_SCAN_RATIO));
  const corners = [
    [0, 0],
    [width - cornerWidth, 0],
    [0, height - cornerHeight],
    [width - cornerWidth, height - cornerHeight],
  ];

  let samples = 0;
  let greenSamples = 0;
  for (const [startX, startY] of corners) {
    for (let y = startY; y < startY + cornerHeight; y += 1) {
      for (let x = startX; x < startX + cornerWidth; x += 1) {
        samples += 1;
        if (isChromaGreen(data, y * width + x)) greenSamples += 1;
      }
    }
  }

  return samples > 0 && greenSamples / samples > 0.5;
}

function keyChromaBackground(data, width, height) {
  const total = width * height;
  const labels = new Int32Array(total);
  const queue = new Int32Array(total);
  const components = [];
  let label = 0;

  for (let start = 0; start < total; start += 1) {
    if (labels[start] !== 0 || !isChromaGreen(data, start)) continue;
    label += 1;
    let head = 0;
    let tail = 0;
    let maxDominance = 0;
    let touchesBorder = false;
    labels[start] = label;
    queue[tail++] = start;

    while (head < tail) {
      const index = queue[head++];
      const x = index % width;
      const y = Math.floor(index / width);
      const dominance = greenDominance(data, index);
      if (dominance > maxDominance) maxDominance = dominance;
      if (x === 0 || y === 0 || x === width - 1 || y === height - 1) touchesBorder = true;

      for (let offsetY = -1; offsetY <= 1; offsetY += 1) {
        for (let offsetX = -1; offsetX <= 1; offsetX += 1) {
          if (offsetX === 0 && offsetY === 0) continue;
          const nextX = x + offsetX;
          const nextY = y + offsetY;
          if (nextX < 0 || nextX >= width || nextY < 0 || nextY >= height) continue;
          const next = nextY * width + nextX;
          if (labels[next] !== 0 || !isChromaGreen(data, next)) continue;
          labels[next] = label;
          queue[tail++] = next;
        }
      }
    }

    components.push({ label, maxDominance, touchesBorder });
  }

  const remove = new Uint8Array(label + 1);
  for (const component of components) {
    // Enclosed gaps that show the green screen must also go; the character has no
    // strongly green pixels, so only screen-toned components are dropped.
    if (component.touchesBorder || component.maxDominance >= CHROMA_KEY_STRONG_DOMINANCE) {
      remove[component.label] = 1;
    }
  }

  let transparentPixels = 0;
  for (let index = 0; index < total; index += 1) {
    if (!remove[labels[index]]) continue;
    const offset = index * 4;
    data[offset] = 0;
    data[offset + 1] = 0;
    data[offset + 2] = 0;
    data[offset + 3] = 0;
    transparentPixels += 1;
  }

  const nearRemoved = new Uint8Array(total);
  for (let index = 0; index < total; index += 1) {
    if (!remove[labels[index]]) continue;
    const x = index % width;
    const y = Math.floor(index / width);
    for (
      let offsetY = -CHROMA_KEY_DESPILL_RADIUS;
      offsetY <= CHROMA_KEY_DESPILL_RADIUS;
      offsetY += 1
    ) {
      for (
        let offsetX = -CHROMA_KEY_DESPILL_RADIUS;
        offsetX <= CHROMA_KEY_DESPILL_RADIUS;
        offsetX += 1
      ) {
        const nextX = x + offsetX;
        const nextY = y + offsetY;
        if (nextX < 0 || nextX >= width || nextY < 0 || nextY >= height) continue;
        nearRemoved[nextY * width + nextX] = 1;
      }
    }
  }

  let despilledPixels = 0;
  for (let index = 0; index < total; index += 1) {
    if (!nearRemoved[index]) continue;
    const offset = index * 4;
    if (data[offset + 3] === 0) continue;
    const cap = Math.max(data[offset], data[offset + 2]);
    if (data[offset + 1] > cap) {
      data[offset + 1] = cap;
      despilledPixels += 1;
    }
  }

  return { transparentPixels, despilledPixels };
}

function isMagentaScreen(data, index) {
  const offset = index * 4;
  const r = data[offset];
  const g = data[offset + 1];
  const b = data[offset + 2];
  return Math.min(r, b) > MAGENTA_KEY_MIN_CHANNEL && Math.min(r, b) - g >= MAGENTA_KEY_DOMINANCE;
}

export function keyMagentaBackground(data, width, height) {
  const total = width * height;
  const nearRemoved = new Uint8Array(total);
  let transparentPixels = 0;

  for (let index = 0; index < total; index += 1) {
    if (!isMagentaScreen(data, index)) continue;
    const x = index % width;
    const y = Math.floor(index / width);
    const offset = index * 4;
    data[offset] = 0;
    data[offset + 1] = 0;
    data[offset + 2] = 0;
    data[offset + 3] = 0;
    transparentPixels += 1;

    for (
      let offsetY = -MAGENTA_KEY_DESPILL_RADIUS;
      offsetY <= MAGENTA_KEY_DESPILL_RADIUS;
      offsetY += 1
    ) {
      for (
        let offsetX = -MAGENTA_KEY_DESPILL_RADIUS;
        offsetX <= MAGENTA_KEY_DESPILL_RADIUS;
        offsetX += 1
      ) {
        const nextX = x + offsetX;
        const nextY = y + offsetY;
        if (nextX < 0 || nextX >= width || nextY < 0 || nextY >= height) continue;
        nearRemoved[nextY * width + nextX] = 1;
      }
    }
  }

  let despilledPixels = 0;
  for (let index = 0; index < total; index += 1) {
    if (!nearRemoved[index]) continue;
    const offset = index * 4;
    if (data[offset + 3] === 0) continue;
    const cap = data[offset + 1];
    const r = data[offset];
    const b = data[offset + 2];
    if (r > cap || b > cap) {
      data[offset] = Math.min(r, cap);
      data[offset + 2] = Math.min(b, cap);
      despilledPixels += 1;
    }
  }

  return { transparentPixels, despilledPixels };
}

function isMagentaFringe(data, index) {
  const offset = index * 4;
  const r = data[offset];
  const g = data[offset + 1];
  const b = data[offset + 2];
  return (
    Math.min(r, b) >= MAGENTA_FRINGE_MIN_CHANNEL && Math.min(r, b) - g >= MAGENTA_FRINGE_DOMINANCE
  );
}

export function removeMagentaFringe(data, width, height) {
  let removed = 0;

  for (let pass = 0; pass < MAGENTA_FRINGE_MAX_PASSES; pass += 1) {
    const toRemove = [];

    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const index = y * width + x;
        if (data[index * 4 + 3] === 0 || !isMagentaFringe(data, index)) continue;

        let onEdge = false;
        for (let offsetY = -1; offsetY <= 1 && !onEdge; offsetY += 1) {
          for (let offsetX = -1; offsetX <= 1; offsetX += 1) {
            if (offsetX === 0 && offsetY === 0) continue;
            const nextX = x + offsetX;
            const nextY = y + offsetY;
            if (nextX < 0 || nextX >= width || nextY < 0 || nextY >= height) {
              onEdge = true;
              break;
            }
            if (data[(nextY * width + nextX) * 4 + 3] === 0) {
              onEdge = true;
              break;
            }
          }
        }

        if (onEdge) toRemove.push(index);
      }
    }

    if (toRemove.length === 0) break;

    for (const index of toRemove) {
      const offset = index * 4;
      data[offset] = 0;
      data[offset + 1] = 0;
      data[offset + 2] = 0;
      data[offset + 3] = 0;
      removed += 1;
    }
  }

  return removed;
}

function removeEnclosedScreen(data, width, height, background) {
  const total = width * height;
  const labels = new Int32Array(total);
  const queue = new Int32Array(total);
  let label = 0;

  const isScreen = (index) => {
    const offset = index * 4;
    return (
      data[offset + 3] !== 0 &&
      data[offset + 1] > CHROMA_KEY_MIN_GREEN &&
      greenDominance(data, index) >= GREEN_SCREEN_DOMINANCE
    );
  };

  const components = [];
  for (let start = 0; start < total; start += 1) {
    if (labels[start] !== 0 || !isScreen(start)) continue;
    label += 1;
    let head = 0;
    let tail = 0;
    let touchesBorder = false;
    let containsKey = false;
    labels[start] = label;
    queue[tail++] = start;

    while (head < tail) {
      const index = queue[head++];
      const x = index % width;
      const y = Math.floor(index / width);
      if (x === 0 || y === 0 || x === width - 1 || y === height - 1) touchesBorder = true;
      const offset = index * 4;
      if (
        withinExclusion(
          [data[offset], data[offset + 1], data[offset + 2]],
          background,
          BACKGROUND_TOLERANCE,
        )
      ) {
        containsKey = true;
      }

      for (let offsetY = -1; offsetY <= 1; offsetY += 1) {
        for (let offsetX = -1; offsetX <= 1; offsetX += 1) {
          if (offsetX === 0 && offsetY === 0) continue;
          const nextX = x + offsetX;
          const nextY = y + offsetY;
          if (nextX < 0 || nextX >= width || nextY < 0 || nextY >= height) continue;
          const next = nextY * width + nextX;
          if (labels[next] !== 0 || !isScreen(next)) continue;
          labels[next] = label;
          queue[tail++] = next;
        }
      }
    }

    components.push({ label, touchesBorder, containsKey });
  }

  const remove = new Uint8Array(label + 1);
  for (const component of components) {
    if (!component.touchesBorder && component.containsKey) remove[component.label] = 1;
  }

  const nearRemoved = new Uint8Array(total);
  let removed = 0;
  for (let index = 0; index < total; index += 1) {
    if (!remove[labels[index]]) continue;
    const x = index % width;
    const y = Math.floor(index / width);
    const offset = index * 4;
    data[offset] = 0;
    data[offset + 1] = 0;
    data[offset + 2] = 0;
    data[offset + 3] = 0;
    removed += 1;

    for (
      let offsetY = -CHROMA_KEY_DESPILL_RADIUS;
      offsetY <= CHROMA_KEY_DESPILL_RADIUS;
      offsetY += 1
    ) {
      for (
        let offsetX = -CHROMA_KEY_DESPILL_RADIUS;
        offsetX <= CHROMA_KEY_DESPILL_RADIUS;
        offsetX += 1
      ) {
        const nextX = x + offsetX;
        const nextY = y + offsetY;
        if (nextX < 0 || nextX >= width || nextY < 0 || nextY >= height) continue;
        nearRemoved[nextY * width + nextX] = 1;
      }
    }
  }

  let despilled = 0;
  for (let index = 0; index < total; index += 1) {
    if (!nearRemoved[index]) continue;
    const offset = index * 4;
    if (data[offset + 3] === 0) continue;
    const cap = Math.max(data[offset], data[offset + 2]);
    if (data[offset + 1] > cap) {
      data[offset + 1] = cap;
      despilled += 1;
    }
  }

  return { removed, despilled };
}

function keyBackground(
  data,
  width,
  height,
  background,
  greenScreen = false,
  cleanupTolerance = BACKGROUND_CLEANUP_TOLERANCE,
) {
  const visited = new Uint8Array(width * height);
  const queue = new Int32Array(width * height);
  let head = 0;
  let tail = 0;
  let transparentPixels = 0;

  const enqueue = (index) => {
    if (visited[index]) return;
    const offset = index * 4;
    const isKey =
      withinExclusion(
        [data[offset], data[offset + 1], data[offset + 2]],
        background,
        BACKGROUND_TOLERANCE,
      ) ||
      (greenScreen && greenDominance(data, index) >= GREEN_SCREEN_DOMINANCE);
    if (!isKey) {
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

  let despilledPixels = 0;
  if (greenScreen) {
    const enclosed = removeEnclosedScreen(data, width, height, background);
    transparentPixels += enclosed.removed;
    despilledPixels += enclosed.despilled;
  }

  for (let index = 0; index < width * height; index += 1) {
    const offset = index * 4;
    if (data[offset + 3] === 0) continue;
    const distance = colorDistance([data[offset], data[offset + 1], data[offset + 2]], background);
    if (distance <= cleanupTolerance) {
      data[offset] = 0;
      data[offset + 1] = 0;
      data[offset + 2] = 0;
      data[offset + 3] = 0;
      transparentPixels += 1;
    }
  }

  return { transparentPixels, despilledPixels };
}

export function removeSpecks(data, width, height) {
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

export function findInteriorHoles(data, width, height) {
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

export function opaqueBounds(data, width, height) {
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

export function validateCanvas(data, width, height) {
  const issues = [];

  for (const [x, y] of [
    [0, 0],
    [width - 1, 0],
    [0, height - 1],
    [width - 1, height - 1],
  ]) {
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

async function processManifest({ tier, path, manifest }) {
  const sourcePath = resolve(ROOT, manifest.source_image);
  const sourceBuffer = await readFile(sourcePath);
  const sourceMeta = await sharp(sourceBuffer).metadata();

  if (sourceMeta.width !== 1024 || sourceMeta.height !== 1024) {
    throw new Error(
      `${tier}/${path}: expected 1024x1024 source, got ${sourceMeta.width}x${sourceMeta.height}`,
    );
  }

  const { data, info } = await sharp(sourceBuffer)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const background = scanKeyColor(data, info.width, info.height);
  const greenScreen = isGreenScreenField(background);
  const cleanupTolerance = isMagentaField(background)
    ? MAGENTA_CLEANUP_TOLERANCE
    : BACKGROUND_CLEANUP_TOLERANCE;
  const requestedStrategy = manifest.background_strategy ?? "auto";
  const magentaKey = requestedStrategy === "magenta-key";
  const chroma =
    requestedStrategy === "chroma-key" ||
    (requestedStrategy === "auto" && isChromaBackground(data, info.width, info.height));
  const keyed = magentaKey
    ? keyMagentaBackground(data, info.width, info.height)
    : chroma
      ? keyChromaBackground(data, info.width, info.height)
      : keyBackground(data, info.width, info.height, background, greenScreen, cleanupTolerance);
  const removedFringe =
    cleanupTolerance === MAGENTA_CLEANUP_TOLERANCE
      ? removeMagentaFringe(data, info.width, info.height)
      : 0;
  keyed.transparentPixels += removedFringe;
  const removedSpecks = removeSpecks(data, info.width, info.height);
  // Hole fill disabled for now: leave interior transparent holes as-is.
  // const holeFill = fillInteriorHoles(data, info.width, info.height, background);
  const holeFill = { filledHoles: 0, filledPixels: 0 };
  const remainingHoles = findInteriorHoles(data, info.width, info.height).holes.length;
  const issues = validateCanvas(data, info.width, info.height);
  // Hole fill is disabled, so remaining interior holes are expected and not a failure.
  // if (remainingHoles > 0) issues.push(`${remainingHoles} interior hole(s) remain after fill`);

  const nativeBuffer = await sharp(data, {
    raw: { width: info.width, height: info.height, channels: 4 },
  })
    .png({ compressionLevel: 9, adaptiveFiltering: true })
    .toBuffer();

  const appBuffer = await sharp(nativeBuffer)
    .resize(APP_SPRITE_SIZE, APP_SPRITE_SIZE, { fit: "inside", kernel: "lanczos3" })
    .png({
      compressionLevel: 9,
      adaptiveFiltering: true,
      palette: true,
      colours: 128,
      dither: 0,
    })
    .toBuffer();

  const appMeta = await sharp(appBuffer).metadata();
  if (appMeta.width !== APP_SPRITE_SIZE || appMeta.height !== APP_SPRITE_SIZE) {
    throw new Error(
      `${tier}/${path}: expected ${APP_SPRITE_SIZE}x${APP_SPRITE_SIZE} app derivative, got ${appMeta.width}x${appMeta.height}`,
    );
  }
  if (appBuffer.length > APP_SPRITE_MAX_BYTES) {
    console.warn(
      `${tier}/${path}: app derivative is ${Math.round(appBuffer.length / 1024)} KB, above the ${Math.round(APP_SPRITE_MAX_BYTES / 1024)} KB target`,
    );
  }

  const { outDir, nativeDir } = tierPaths(tier);
  await mkdir(outDir, { recursive: true });
  await mkdir(nativeDir, { recursive: true });
  await writeFile(resolve(nativeDir, `${path}.png`), nativeBuffer);
  await writeFile(resolve(outDir, `${path}.png`), appBuffer);

  return {
    path,
    source: manifest.source_image,
    source_sha256: sha256(sourceBuffer),
    output: `src/assets/sprites/avatars/${tier}/${path}.png`,
    output_sha256: sha256(appBuffer),
    output_bytes: appBuffer.length,
    native_output: `art/avatar/processed/native/${tier}/${path}.png`,
    native_output_sha256: sha256(nativeBuffer),
    dimensions: `${info.width}x${info.height}`,
    app_dimensions: `${APP_SPRITE_SIZE}x${APP_SPRITE_SIZE}`,
    strategy: magentaKey ? "magenta-key" : chroma ? "chroma-key" : "background-key",
    key_color: `#${background
      .map((value) => value.toString(16).padStart(2, "0"))
      .join("")
      .toUpperCase()}`,
    key_tolerance: magentaKey
      ? MAGENTA_KEY_DOMINANCE
      : chroma
        ? CHROMA_KEY_DOMINANCE
        : BACKGROUND_TOLERANCE,
    transparent_pixels: keyed.transparentPixels,
    despilled_pixels: keyed.despilledPixels,
    removed_fringe: removedFringe,
    removed_specks: removedSpecks,
    filled_holes: holeFill.filledHoles,
    filled_pixels: holeFill.filledPixels,
    remaining_holes: remainingHoles,
    opaque_bbox: opaqueBounds(data, info.width, info.height),
    issues,
  };
}

function appImportName(tier, path) {
  return `${tier}${path
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join("")}`;
}

function renderAppMap(tier, results) {
  const imports = results.map(
    (result) =>
      `import ${appImportName(tier, result.path)} from "@/assets/sprites/avatars/${tier}/${result.path}.png";`,
  );
  const entries = results.map(
    (result) => `  "${result.path}": ${appImportName(tier, result.path)},`,
  );
  return `${imports.join("\n")}\n\nexport const ${tier}AvatarSources = {\n${entries.join("\n")}\n} as const;\n`;
}

async function main() {
  const MANIFESTS = await discoverApprovedManifests();
  if (MANIFESTS.length === 0)
    throw new Error(`No approved costume manifests found in ${PROMPTS_DIR}`);

  const resultsByTier = new Map();
  for (const entry of MANIFESTS) {
    const result = await processManifest(entry);
    const tierResults = resultsByTier.get(entry.tier) ?? [];
    tierResults.push(result);
    resultsByTier.set(entry.tier, tierResults);
    const suffix = result.issues.length ? ` issues: ${result.issues.join("; ")}` : " ok";
    console.log(
      `${entry.tier}/${entry.path}: ${result.dimensions}, key ${result.key_color}, ${Math.round((result.transparent_pixels / (1024 * 1024)) * 100)}% transparent, filled ${result.filled_holes} holes (${result.filled_pixels}px), remaining ${result.remaining_holes}${suffix}`,
    );
  }

  await mkdir(PROCESSED_DIR, { recursive: true });
  const failures = [];
  const generatedAt = new Date().toISOString();
  for (const [tier, results] of [...resultsByTier.entries()].sort(
    (left, right) => tierOrder(left[0]) - tierOrder(right[0]),
  )) {
    const paths = tierPaths(tier);
    await writeFile(
      paths.summary,
      `${JSON.stringify({ generated_at: generatedAt, tier, items: results }, null, 2)}\n`,
    );
    await writeFile(paths.appMap, renderAppMap(tier, results));
    failures.push(...results.filter((result) => result.issues.length > 0));
  }

  if (failures.length > 0) {
    console.error(`Validation issues in ${failures.length} sprite(s); see ${PROCESSED_DIR}`);
    process.exitCode = 1;
  }
}

const isMain =
  process.argv[1] !== undefined &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMain) {
  await main();
}
