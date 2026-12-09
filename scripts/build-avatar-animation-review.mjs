import sharp from "sharp";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";

const ROOT = resolve(import.meta.dirname, "..");
const DEFAULT_SUMMARY = resolve(
  ROOT,
  "art/avatar/processed/animations/str-dex/t0/idle-s/idle-s.json",
);
const summaryPath = resolve(ROOT, process.argv[2] ?? DEFAULT_SUMMARY);
const summary = JSON.parse(await readFile(summaryPath, "utf8"));
const framesDir = dirname(summaryPath);
const variantsDir = resolve(framesDir, "alternates");

const framePaths = summary.frames.map((frame) => resolve(ROOT, frame.output));
const sourceFrameCount = summary.source_frame_count ?? summary.frame_count;
if (framePaths.length !== sourceFrameCount) {
  throw new Error(`Frame count mismatch in ${summaryPath}`);
}

const frames = [];
for (const path of framePaths) {
  const { data } = await sharp(path).raw().toBuffer({ resolveWithObject: true });
  frames.push({ path, data });
}

function iou(a, b) {
  let intersection = 0;
  let union = 0;
  for (let offset = 0; offset < a.data.length; offset += 4) {
    const aOpaque = a.data[offset + 3] > 0;
    const bOpaque = b.data[offset + 3] > 0;
    if (aOpaque && bOpaque) intersection += 1;
    if (aOpaque || bOpaque) union += 1;
  }
  return union === 0 ? 1 : intersection / union;
}

const matrix = Array.from({ length: frames.length }, () => Array(frames.length).fill(1));
for (let left = 0; left < frames.length; left += 1) {
  for (let right = left + 1; right < frames.length; right += 1) {
    const score = iou(frames[left], frames[right]);
    matrix[left][right] = score;
    matrix[right][left] = score;
  }
}

function evaluate(order) {
  const edges = order.map(
    (frame, index) => matrix[frame][order[(index + 1) % order.length]],
  );
  return {
    order,
    edges,
    min: Math.min(...edges),
    avg: edges.reduce((sum, value) => sum + value, 0) / edges.length,
  };
}

function permutations(values) {
  if (values.length <= 1) return [values];
  return values.flatMap((value, index) =>
    permutations(values.slice(0, index).concat(values.slice(index + 1))).map((rest) => [
      value,
      ...rest,
    ]),
  );
}

function combinations(values, size) {
  if (size === 0) return [[]];
  if (values.length < size) return [];
  const [head, ...tail] = values;
  return [
    ...combinations(tail, size - 1).map((rest) => [head, ...rest]),
    ...combinations(tail, size),
  ];
}

function bestOrder(size) {
  let best = null;
  for (const combo of combinations(
    Array.from({ length: frames.length - 1 }, (_, index) => index + 1),
    size - 1,
  )) {
    for (const perm of permutations(combo)) {
      const result = evaluate([0, ...perm]);
      if (
        !best ||
        result.min > best.min + 1e-9 ||
        (Math.abs(result.min - best.min) < 1e-9 && result.avg > best.avg)
      ) {
        best = result;
      }
    }
  }
  return best;
}

function closestPair() {
  let best = null;
  for (let left = 0; left < frames.length; left += 1) {
    for (let right = left + 1; right < frames.length; right += 1) {
      const score = matrix[left][right];
      if (!best || score > best.score + 1e-9) {
        best = { order: [left, right], score };
      }
    }
  }
  return best;
}

function bestPingPong() {
  let best = null;
  const choices = Array.from({ length: frames.length - 1 }, (_, index) => index + 1);
  for (const combo of combinations(choices, 2)) {
    for (const perm of permutations(combo)) {
      const result = evaluate([0, ...perm, perm[0]]);
      if (
        !best ||
        result.min > best.min + 1e-9 ||
        (Math.abs(result.min - best.min) < 1e-9 && result.avg > best.avg)
      ) {
        best = result;
      }
    }
  }
  return best;
}

function toneFor(min) {
  return min >= 0.89 ? "good" : min >= 0.84 ? "warn" : "bad";
}

function orderLabel(order) {
  return order.join("→");
}

function pairLabel(a, b) {
  return `${a}↔${b}`;
}

const current = evaluate(Array.from({ length: frames.length }, (_, index) => index));
const closest = closestPair();
const pingPong = bestPingPong();
const best4 = bestOrder(Math.min(4, frames.length));
const best5 = frames.length >= 5 ? bestOrder(5) : null;
const best3 = bestOrder(Math.min(3, frames.length));
const best6 = frames.length >= 6 ? bestOrder(6) : null;
const parentPairFrame = frames
  .map((_, index) => index)
  .filter((index) => index !== 0)
  .sort((left, right) => matrix[0][right] - matrix[0][left])[0];
const parentPair = evaluate([0, parentPairFrame]);
const phaseOrder = [0, 1, 2, Math.min(4, frames.length - 1)].filter(
  (value, index, all) => all.indexOf(value) === index,
);
const phase4 = evaluate(phaseOrder);

function variant({ id, name, result, fps, note }) {
  return {
    id,
    name,
    order: result.order,
    order_label: orderLabel(result.order),
    fps,
    min: Number(result.min.toFixed(3)),
    avg: Number(result.avg.toFixed(3)),
    tone: toneFor(result.min),
    note,
  };
}

const variants = [
  variant({
    id: "V1",
    name: "Current order",
    result: current,
    fps: summary.fps,
    note: `Current ${frames.length}-frame order. Worst transition is ${orderLabel([
      current.order[current.edges.indexOf(Math.min(...current.edges))],
      current.order[
        (current.edges.indexOf(Math.min(...current.edges)) + 1) % current.order.length
      ],
    ])} (${current.min.toFixed(3)}).`,
  }),
  variant({
    id: "V2",
    name: "Smoothest 2-frame",
    result: { order: closest.order, min: closest.score, avg: closest.score },
    fps: 2,
    note: `Closest pair in the set: ${pairLabel(closest.order[0], closest.order[1])}. Small pulse; least motion.`,
  }),
  variant({
    id: "V3",
    name: "Ping-pong 4-frame",
    result: pingPong,
    fps: 4,
    note: `Ping-pong ${orderLabel(pingPong.order)}; repeats the middle pose and reads as a pulse.`,
  }),
  variant({
    id: "V4",
    name: "Best 4-frame",
    result: best4,
    fps: 4,
    note: `Best ${best4.order.length}-frame geometric loop; drops the remaining poses.`,
  }),
  variant({
    id: "V5",
    name: "Phase 4-frame",
    result: phase4,
    fps: 4,
    note: "Keeps the exhale→inhale→peak→settle reading; phase order, not pure geometry.",
  }),
  variant({
    id: "V6",
    name: "Best 5-frame",
    result: best5 ?? best4,
    fps: 5,
    note: "Best 5-frame geometric loop; drops the widest outlier.",
  }),
  variant({
    id: "V7",
    name: "Best 3-frame",
    result: best3,
    fps: 3,
    note: "Best 3-frame loop; fewer poses, more repetition.",
  }),
  variant({
    id: "V8",
    name: "Best full order",
    result: best6 ?? current,
    fps: 5,
    note: "Best geometric order using every frame.",
  }),
  variant({
    id: "V9",
    name: "Parent 2-frame",
    result: parentPair,
    fps: 2,
    note: `Reset↔${parentPairFrame} only; smooth but very little motion.`,
  }),
];

const selectedOrder = summary.playback_order?.join(",") ?? null;
for (const variant of variants) {
  variant.selected = selectedOrder !== null && variant.order.join(",") === selectedOrder;
}

const generatedAt = new Date().toISOString();
const analysis = {
  generated_at: generatedAt,
  metric: "silhouette IoU on the keyed alpha frames",
  frame_count: frames.length,
  source: summary.source_manifest,
  pairwise_iou: matrix.map((row) => row.map((value) => Number(value.toFixed(4)))),
  variants,
};

await mkdir(variantsDir, { recursive: true });
await writeFile(
  resolve(variantsDir, "frame-order-analysis.json"),
  `${JSON.stringify(analysis, null, 2)}\n`,
);

const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Idle frame order review</title>
  <style>
    :root {
      color-scheme: dark;
      --bg: #15131b;
      --panel: #1e1b26;
      --line: #383244;
      --text: #f1edf7;
      --muted: #a89fb8;
      --good: #7dd3a8;
      --warn: #e7b96b;
      --bad: #e78f8f;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      min-height: 100vh;
      background: radial-gradient(circle at top, #262033 0, var(--bg) 55%);
      color: var(--text);
      font: 14px/1.45 system-ui, -apple-system, Segoe UI, sans-serif;
    }
    header { max-width: 1400px; margin: 0 auto; padding: 32px 24px 8px; }
    h1 { margin: 0 0 8px; font-size: 24px; letter-spacing: -0.02em; }
    p { margin: 0; color: var(--muted); max-width: 900px; }
    main {
      max-width: 1400px;
      margin: 0 auto;
      padding: 24px;
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(270px, 1fr));
      gap: 18px;
    }
    .card {
      background: linear-gradient(180deg, #211d2a, var(--panel));
      border: 1px solid var(--line);
      border-radius: 16px;
      padding: 16px;
      box-shadow: 0 18px 40px rgb(0 0 0 / 0.24);
    }
    .card h2 { margin: 0 0 2px; font-size: 15px; display: flex; align-items: center; gap: 8px; }
    .card .stats { margin: 0 0 2px; color: var(--muted); font-size: 12px; }
    .card .order { margin: 0 0 12px; color: #d9cff0; font-size: 12px; font-variant-numeric: tabular-nums; }
    .stage {
      display: grid;
      place-items: center;
      aspect-ratio: 1;
      border-radius: 12px;
      background:
        linear-gradient(45deg, #211d2a 25%, transparent 25%),
        linear-gradient(-45deg, #211d2a 25%, transparent 25%),
        linear-gradient(45deg, transparent 75%, #211d2a 75%),
        linear-gradient(-45deg, transparent 75%, #211d2a 75%);
      background-color: #191621;
      background-position: 0 0, 0 8px, 8px -8px, -8px 0;
      background-size: 16px 16px;
      overflow: hidden;
    }
    img {
      width: 100%;
      height: 100%;
      object-fit: contain;
      image-rendering: pixelated;
      display: block;
    }
    .note { margin: 10px 0 0; color: var(--muted); font-size: 12px; }
    .legend { display: flex; gap: 16px; flex-wrap: wrap; margin-top: 10px; font-size: 12px; }
    .pill { display: inline-flex; align-items: center; gap: 6px; }
    .dot { width: 8px; height: 8px; border-radius: 50%; display: inline-block; }
    .dot.good { background: var(--good); }
    .dot.warn { background: var(--warn); }
    .dot.bad { background: var(--bad); }
    .badge { margin-left: auto; border: 1px solid #7dd3a8; border-radius: 999px; padding: 1px 8px; color: #7dd3a8; font-size: 10px; font-weight: 600; letter-spacing: 0.04em; text-transform: uppercase; }
    code { color: #d9cff0; }
  </style>
</head>
<body>
  <header>
    <h1>Idle frame order review</h1>
    <p>
      Nine playback variants from the ${frames.length} current keyed frames. The score is consecutive
      silhouette IoU: higher means less shape change between frames. Reordering can reduce the
      worst pops, but it cannot remove the underlying pose drift.
    </p>
    <div class="legend">
      <span class="pill"><span class="dot good"></span> min IoU ≥ 0.89</span>
      <span class="pill"><span class="dot warn"></span> min IoU ≥ 0.84</span>
      <span class="pill"><span class="dot bad"></span> min IoU &lt; 0.84</span>
    </div>
    <p style="margin-top: 8px;">Generated ${generatedAt} from ${summary.source_manifest}.</p>
  </header>
  <main id="grid"></main>
  <script>
    const variants = ${JSON.stringify(variants, null, 2)};
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const grid = document.getElementById("grid");

    for (const variant of variants) {
      const card = document.createElement("section");
      card.className = "card";

      const title = document.createElement("h2");
      const dot = document.createElement("span");
      dot.className = \`dot \${variant.tone}\`;
      title.append(dot, document.createTextNode(\`\${variant.id} · \${variant.name}\`));
      if (variant.selected) {
        const badge = document.createElement("span");
        badge.className = "badge";
        badge.textContent = "Selected";
        title.append(badge);
      }

      const stats = document.createElement("p");
      stats.className = "stats";
      stats.innerHTML = \`min IoU <strong>\${variant.min.toFixed(3)}</strong> · avg <strong>\${variant.avg.toFixed(3)}</strong> · \${variant.fps} FPS · \${variant.order.length} frames\`;

      const order = document.createElement("p");
      order.className = "order";
      order.textContent = variant.order_label;

      const stage = document.createElement("div");
      stage.className = "stage";
      const img = document.createElement("img");
      img.alt = \`\${variant.name} idle preview\`;
      img.width = 512;
      img.height = 512;
      img.src = \`../idle-s-0\${variant.order[0]}.png\`;
      stage.append(img);

      const note = document.createElement("p");
      note.className = "note";
      note.textContent = variant.note;

      card.append(title, stats, order, stage, note);
      grid.append(card);

      if (!reduceMotion) {
        let index = 0;
        window.setInterval(() => {
          index = (index + 1) % variant.order.length;
          img.src = \`../idle-s-0\${variant.order[index]}.png\`;
        }, Math.round(1000 / variant.fps));
      }
    }
  </script>
</body>
</html>
`;

await writeFile(resolve(variantsDir, "index.html"), html);
console.log(`wrote ${frames.length}-frame review to ${resolve(variantsDir, "index.html")}`);
