import sharp from "sharp";
import { TIERS, avatarInner } from "./avatar.mjs";

const W = 1328;
const H = 330;
const PAD = 24;
const GAP = 16;
const AW = 200;
const AH = 240;

const cells = TIERS.map((tier, index) => {
  const x = PAD + index * (AW + GAP);
  return `
    <svg x="${x}" y="18" width="${AW}" height="${AH}" viewBox="0 0 200 240">${avatarInner(tier, `t${index}`)}</svg>
    <text x="${x + AW / 2}" y="282" text-anchor="middle" font-family="Inter, sans-serif" font-size="17" font-weight="600" fill="#e8eefc">${index}. ${tier.name}</text>
    <text x="${x + AW / 2}" y="303" text-anchor="middle" font-family="Inter, sans-serif" font-size="12" fill="#93a0bd">${tier.blurb}</text>
  `;
}).join("");

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#0d1428" />
      <stop offset="1" stop-color="#0a0f1e" />
    </linearGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#bg)" />
  ${cells}
</svg>`;

await sharp(Buffer.from(svg)).png().toFile("docs/avatar/samples/avatar-svg-preview.png");
console.log("wrote docs/avatar/samples/avatar-svg-preview.png");
