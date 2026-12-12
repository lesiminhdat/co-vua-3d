// Tạo icon mọi nền tảng từ assets/icon.svg: node scripts/make-icons.mjs
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1')), '..');
const svg = fs.readFileSync(path.join(root, 'assets', 'icon.svg'), 'utf8');
const full = Buffer.from(svg);
// Tách lớp nền / lớp quân để làm icon thích ứng (adaptive) Android
const cut = svg.indexOf('<!-- bóng đổ -->');
const defsEnd = svg.indexOf('</defs>') + 7;
const head = svg.slice(0, defsEnd);
const bg = Buffer.from(svg.slice(0, cut) + '</svg>');
const fg = Buffer.from(head + '<g transform="translate(174 174) scale(0.66)">' + svg.slice(cut, svg.lastIndexOf('</svg>')) + '</g></svg>');
const out = async (buf, size, file, round = false) => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  let img = sharp(buf, { density: 300 }).resize(size, size);
  if (round) {
    const mask = Buffer.from(`<svg width="${size}" height="${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${size / 2}"/></svg>`);
    img = sharp(await img.png().toBuffer()).composite([{ input: mask, blend: 'dest-in' }]);
  }
  await img.png().toFile(file);
};
const A = (...p) => path.join(root, ...p);
await out(full, 1024, A('build', 'icon.png'));
await out(full, 1024, A('assets', 'icon-only.png'));
await out(full, 512, A('assets', 'pwa', 'icon-512.png'));
await out(full, 192, A('assets', 'pwa', 'icon-192.png'));
await out(full, 180, A('assets', 'pwa', 'apple-touch-icon.png'));
await out(full, 64, A('assets', 'pwa', 'favicon.png'));
for (const s of [16, 32, 48, 128]) await out(full, s, A('assets', 'extension', `icon-${s}.png`));
const res = A('android', 'app', 'src', 'main', 'res');
const dens = { ldpi: 0.75, mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
for (const [d, k] of Object.entries(dens)) {
  const dir = path.join(res, `mipmap-${d}`);
  await out(full, Math.round(48 * k), path.join(dir, 'ic_launcher.png'));
  await out(full, Math.round(48 * k), path.join(dir, 'ic_launcher_round.png'), true);
  await out(fg, Math.round(108 * k), path.join(dir, 'ic_launcher_foreground.png'));
  await out(bg, Math.round(108 * k), path.join(dir, 'ic_launcher_background.png'));
}
const adaptive = `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@mipmap/ic_launcher_background" />
    <foreground android:drawable="@mipmap/ic_launcher_foreground" />
</adaptive-icon>
`;
for (const f of ['ic_launcher.xml', 'ic_launcher_round.xml']) fs.writeFileSync(path.join(res, 'mipmap-anydpi-v26', f), adaptive);
console.log('icons ready');
