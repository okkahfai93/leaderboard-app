import sharp from "sharp";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";

const MASTER = resolve("art/brand/app-icon-master.jpg");
const PUBLIC = resolve("public");

const FAVICON = { left: 232, top: 206, width: 560, height: 560 };

const roundedMask = (size, radius) =>
  Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}">` +
      `<rect width="${size}" height="${size}" rx="${radius}" ry="${radius}" fill="#fff"/></svg>`,
  );

async function fullBleed(size) {
  return sharp(MASTER)
    .resize(size, size, { fit: "cover" })
    .png({ compressionLevel: 9, adaptiveFiltering: true })
    .toBuffer();
}

async function tileIcon(size) {
  const radius = Math.max(2, Math.round(size * 0.2));
  const base = await sharp(MASTER)
    .extract(FAVICON)
    .resize(size, size, { fit: "cover" })
    .toBuffer();
  return sharp(base)
    .composite([{ input: roundedMask(size, radius), blend: "dest-in" }])
    .png({ compressionLevel: 9, adaptiveFiltering: true })
    .toBuffer();
}

function buildIco(images) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);

  const entries = [];
  let offset = 6 + images.length * 16;
  for (const { size, data } of images) {
    const entry = Buffer.alloc(16);
    entry.writeUInt8(size >= 256 ? 0 : size, 0);
    entry.writeUInt8(size >= 256 ? 0 : size, 1);
    entry.writeUInt8(0, 2);
    entry.writeUInt8(0, 3);
    entry.writeUInt16LE(1, 4);
    entry.writeUInt16LE(32, 6);
    entry.writeUInt32LE(data.length, 8);
    entry.writeUInt32LE(offset, 12);
    entries.push(entry);
    offset += data.length;
  }

  return Buffer.concat([header, ...entries, ...images.map((i) => i.data)]);
}

async function write(path, data) {
  const abs = resolve(PUBLIC, path);
  await mkdir(dirname(abs), { recursive: true });
  await writeFile(abs, data);
}

const sizes = [16, 32, 48];
const favicons = [];
for (const size of sizes) {
  const data = await tileIcon(size);
  favicons.push({ size, data });
  if (size === 32) await write("favicon-32.png", data);
}

await write("favicon.ico", buildIco(favicons));
await write("apple-touch-icon.png", await fullBleed(180));
await write("icons/icon-192.png", await fullBleed(192));
await write("icons/icon-512.png", await fullBleed(512));
await write("icons/icon-maskable-512.png", await fullBleed(512));

console.log("Generated favicon.ico, favicon-32.png, apple-touch-icon.png, icons/192, icons/512, icons/maskable-512");
