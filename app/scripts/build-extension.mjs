// Tạo tiện ích Chrome / Edge (Manifest V3) từ bản web trong www/.
// Dùng: node scripts/prepare.mjs && node scripts/build-extension.mjs
// Kết quả: extension/ (thư mục để "Tải tiện ích đã giải nén") và dist/ChessMate-chrome-extension-<version>.zip
//
// Game dùng script nhúng & onclick trong HTML, điều mà trang tiện ích thường bị CSP của MV3 chặn.
// Vì vậy trang game được khai báo là "sandbox" (Chrome cho phép script nhúng ở trang sandbox),
// còn nút trên thanh công cụ chỉ mở trang đó trong một tab.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const www = path.join(root, 'www');
const out = path.join(root, 'extension');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
if (!fs.existsSync(path.join(www, 'index.html'))) throw new Error('Chưa có www/ — chạy node scripts/prepare.mjs trước');

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });

// 1. Copy bản web (bỏ phần PWA không dùng trong tiện ích)
const skip = new Set(['sw.js', 'manifest.webmanifest', 'vendor/pwa-install.js', 'index.html']);
const copyDir = (from, rel = '') => {
  for (const d of fs.readdirSync(path.join(from, rel), { withFileTypes: true })) {
    const r = rel ? `${rel}/${d.name}` : d.name;
    if (skip.has(r)) continue;
    if (d.isDirectory()) { fs.mkdirSync(path.join(out, r), { recursive: true }); copyDir(from, r); }
    else fs.copyFileSync(path.join(from, r), path.join(out, r));
  }
};
copyDir(www);

// 1b. Trang sandbox có origin rỗng ("null") nên Chrome chặn tải font bằng url() (lỗi CORS).
//     Nhúng thẳng font vào CSS dưới dạng data: URI rồi bỏ các file font rời.
const inlineFonts = (cssRel, fontDirRel) => {
  const cssPath = path.join(out, cssRel);
  let css = fs.readFileSync(cssPath, 'utf8');
  css = css.replace(/,\s*url\([^)]+\.ttf\)\s*format\("truetype"\)/g, '');
  css = css.replace(/url\(((?:webfonts|fonts)\/[^)]+\.woff2)\)/g, (_, rel) => {
    const data = fs.readFileSync(path.join(path.dirname(cssPath), rel)).toString('base64');
    return `url(data:font/woff2;base64,${data})`;
  });
  if (/url\((?!data:)/.test(css)) throw new Error('Còn font chưa nhúng trong ' + cssRel);
  fs.writeFileSync(cssPath, css);
  fs.rmSync(path.join(out, fontDirRel), { recursive: true, force: true });
};
inlineFonts('vendor/fontawesome.css', 'vendor/webfonts');
inlineFonts('vendor/fonts.css', 'vendor/fonts');

// 2. Trang game: bỏ liên kết PWA
let html = fs.readFileSync(path.join(www, 'index.html'), 'utf8');
html = html
  .replace(/\s*<link rel="manifest"[^>]*>/, '')
  .replace(/\s*<script src="vendor\/pwa-install\.js"><\/script>/, '');
fs.writeFileSync(path.join(out, 'game.html'), html);

// 3. Icon
for (const n of [16, 32, 48, 128]) {
  fs.copyFileSync(path.join(root, 'assets', 'extension', `icon-${n}.png`), path.join(out, `icon-${n}.png`));
}

// 4. Nền: bấm icon -> mở (hoặc chuyển tới) tab game
fs.writeFileSync(path.join(out, 'background.js'), `// Bấm icon tiện ích: mở tab ChessMate, nếu đã mở thì chuyển tới tab đó
const GAME_URL = chrome.runtime.getURL('game.html');
chrome.action.onClicked.addListener(async () => {
  const tabs = await chrome.tabs.query({ url: GAME_URL + '*' });
  if (tabs.length) {
    await chrome.tabs.update(tabs[0].id, { active: true });
    await chrome.windows.update(tabs[0].windowId, { focused: true });
  } else {
    await chrome.tabs.create({ url: GAME_URL });
  }
});
`);

// 5. manifest.json
const version = pkg.version.split('-')[0];
const manifest = {
  manifest_version: 3,
  name: 'ChessMate',
  short_name: 'ChessMate',
  description: 'Chơi cờ vua với máy (5 cấp độ), 2 người hoặc online qua link; chấm điểm và xem lại từng nước đi.',
  version,
  icons: { 16: 'icon-16.png', 32: 'icon-32.png', 48: 'icon-48.png', 128: 'icon-128.png' },
  action: { default_title: 'Mở ChessMate', default_icon: { 16: 'icon-16.png', 32: 'icon-32.png', 48: 'icon-48.png' } },
  background: { service_worker: 'background.js' },
  sandbox: { pages: ['game.html'] },
  content_security_policy: {
    // Trang sandbox: cho phép script nhúng của game, Web Worker từ blob (AI) và kết nối WebSocket (chơi online)
    sandbox: "sandbox allow-scripts allow-forms allow-popups allow-modals; script-src 'self' 'unsafe-inline' 'unsafe-eval' blob:; worker-src 'self' blob:; child-src 'self' blob:; connect-src 'self' wss: https:; default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:;"
  }
};
fs.writeFileSync(path.join(out, 'manifest.json'), JSON.stringify(manifest, null, 2));

// 6. Nén .zip (tự viết, không cần công cụ ngoài)
const crcTable = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc32 = (buf) => { let c = 0xFFFFFFFF; for (const b of buf) c = crcTable[(c ^ b) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
const listFiles = (dir, rel = '') => fs.readdirSync(path.join(dir, rel), { withFileTypes: true }).flatMap(d => {
  const r = rel ? `${rel}/${d.name}` : d.name;
  return d.isDirectory() ? listFiles(dir, r) : [r];
}).sort();
const locals = [], centrals = [];
let offset = 0;
for (const name of listFiles(out)) {
  const data = fs.readFileSync(path.join(out, name));
  const comp = zlib.deflateRawSync(data, { level: 9 });
  const nameBuf = Buffer.from(name, 'utf8');
  const crc = crc32(data);
  const lh = Buffer.alloc(30);
  lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt16LE(0x0800, 6); lh.writeUInt16LE(8, 8);
  lh.writeUInt32LE(0, 10); lh.writeUInt32LE(crc, 14); lh.writeUInt32LE(comp.length, 18); lh.writeUInt32LE(data.length, 22);
  lh.writeUInt16LE(nameBuf.length, 26); lh.writeUInt16LE(0, 28);
  const ch = Buffer.alloc(46);
  ch.writeUInt32LE(0x02014b50, 0); ch.writeUInt16LE(20, 4); ch.writeUInt16LE(20, 6); ch.writeUInt16LE(0x0800, 8); ch.writeUInt16LE(8, 10);
  ch.writeUInt32LE(0, 12); ch.writeUInt32LE(crc, 16); ch.writeUInt32LE(comp.length, 20); ch.writeUInt32LE(data.length, 24);
  ch.writeUInt16LE(nameBuf.length, 28); ch.writeUInt32LE(offset, 42);
  locals.push(lh, nameBuf, comp);
  centrals.push(ch, nameBuf);
  offset += lh.length + nameBuf.length + comp.length;
}
const central = Buffer.concat(centrals);
const end = Buffer.alloc(22);
end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(centrals.length / 2, 8); end.writeUInt16LE(centrals.length / 2, 10);
end.writeUInt32LE(central.length, 12); end.writeUInt32LE(offset, 16);
fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
const zipPath = path.join(root, 'dist', `ChessMate-chrome-extension-${version}.zip`);
fs.writeFileSync(zipPath, Buffer.concat([...locals, central, end]));
console.log(`extension/ ready (${centrals.length / 2} files) -> ${path.relative(root, zipPath)}`);
