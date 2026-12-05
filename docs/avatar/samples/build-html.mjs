import { readFile, writeFile } from "node:fs/promises";

const source = await readFile(new URL("./avatar.mjs", import.meta.url), "utf8");
const inlined = source.replace(/^export /gm, "");

const renderCode = [
  'const grid = document.getElementById("grid");',
  "grid.innerHTML = TIERS.map((tier, index) => {",
  '  const uid = "t" + index;',
  "  return (",
  '    \'<figure class="card" data-tier="\' + index + \'">\' +',
  '    \'<div class="art">\' + avatarSvg(tier, uid) + \'</div>\' +',
  '    \'<figcaption><strong>\' + index + \'. \' + tier.name + \'</strong>\' +',
  '    \'<span>\' + tier.blurb + \'</span></figcaption>\' +',
  '    \'</figure>\'',
  "  );",
  '}).join("");',
].join("\n");

const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Avatar SVG — six-tier gear ladder</title>
    <style>
      :root {
        color-scheme: dark;
        --bg: #0b1020;
        --panel: #121a33;
        --panel-2: #0e1529;
        --line: #26324f;
        --ink: #e8eefc;
        --muted: #93a0bd;
        --accent: #f0cf6a;
      }

      * {
        box-sizing: border-box;
      }

      body {
        margin: 0;
        min-height: 100vh;
        font-family: "Inter", ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif;
        background:
          radial-gradient(900px 500px at 15% -10%, rgba(240, 207, 106, 0.12), transparent 60%),
          radial-gradient(700px 420px at 90% 0%, rgba(95, 208, 184, 0.1), transparent 55%),
          var(--bg);
        color: var(--ink);
        padding: 40px 24px 56px;
      }

      header {
        max-width: 1080px;
        margin: 0 auto 28px;
      }

      h1 {
        margin: 0 0 8px;
        font-size: clamp(22px, 3vw, 32px);
        letter-spacing: -0.02em;
      }

      .sub {
        margin: 0;
        max-width: 760px;
        color: var(--muted);
        line-height: 1.55;
        font-size: 14px;
      }

      .sub code {
        color: var(--accent);
        font-size: 12px;
      }

      .grid {
        max-width: 1080px;
        margin: 0 auto;
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
        gap: 14px;
      }

      .card {
        position: relative;
        margin: 0;
        padding: 14px 12px 12px;
        border: 1px solid var(--line);
        border-radius: 16px;
        background: linear-gradient(180deg, var(--panel), var(--panel-2));
        overflow: hidden;
      }

      .card::after {
        content: "";
        position: absolute;
        inset: 0;
        pointer-events: none;
        background: radial-gradient(220px 160px at 50% 22%, rgba(240, 207, 106, 0.09), transparent 70%);
      }

      .card[data-tier="5"] {
        border-color: rgba(240, 207, 106, 0.55);
        box-shadow: 0 0 0 1px rgba(240, 207, 106, 0.12), 0 18px 40px -24px rgba(240, 207, 106, 0.5);
      }

      .art {
        position: relative;
        z-index: 1;
        display: grid;
        place-items: center;
        aspect-ratio: 200 / 240;
      }

      .art svg {
        width: 100%;
        height: 100%;
        display: block;
      }

      figcaption {
        position: relative;
        z-index: 1;
        margin-top: 8px;
        text-align: center;
        display: grid;
        gap: 2px;
      }

      figcaption strong {
        font-size: 13px;
        letter-spacing: 0.01em;
      }

      figcaption span {
        font-size: 11px;
        color: var(--muted);
      }

      .note {
        max-width: 1080px;
        margin: 26px auto 0;
        padding: 14px 16px;
        border: 1px dashed var(--line);
        border-radius: 12px;
        color: var(--muted);
        font-size: 12.5px;
        line-height: 1.6;
      }

      .note b {
        color: var(--ink);
        font-weight: 600;
      }
    </style>
  </head>
  <body>
    <header>
      <h1>Avatar SVG — six-tier gear ladder</h1>
      <p class="sub">
        A 3/4 stance with a raised sword, angled shield, and flowing cape — not a straight-on
        T-pose. One locked body, head, hair, and face; only the gear changes per tier. View source
        for the tier config and the <code>avatarSvg()</code> renderer.
      </p>
    </header>

    <main id="grid" class="grid" aria-label="Six avatar tiers"></main>

    <p class="note">
      <b>Porting note:</b> this is a pure function of a tier config. The React version is the same
      SVG tree with gradient ids scoped per instance. Pose, angle, and silhouette are fixed; tiers
      swap materials, pauldrons, shield rim, crest, cape, and aura.
    </p>

    <script>
${inlined}

${renderCode}
    </script>
  </body>
</html>
`;

await writeFile(new URL("./avatar-svg.html", import.meta.url), html);
console.log("wrote docs/avatar/samples/avatar-svg.html");
