// Kiểm tra bản dịch: node app/scripts/check-i18n.mjs [mã ...]
// So với en.js: đủ khóa, không thừa khóa, giữ nguyên {biến}, cùng số thẻ HTML, không để trống.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'i18n');
const ctx = { window: {} };
vm.createContext(ctx);
const load = (file) => vm.runInContext(fs.readFileSync(path.join(dir, file), 'utf8'), ctx, { filename: file });
load('languages.js');
load('en.js');
const en = ctx.window.I18N.en;
const langs = ctx.window.I18N_LANGUAGES.map(l => l[0]);
const wanted = process.argv.slice(2).length ? process.argv.slice(2) : langs;

const vars = s => [...s.matchAll(/\{(\w+)\}/g)].map(m => m[1]).sort().join(',');
const tags = s => [...s.matchAll(/<\/?[a-z]+/gi)].map(m => m[0].toLowerCase()).sort().join(',');

let bad = 0, missingFiles = [];
for (const code of wanted) {
  const file = `${code}.js`;
  if (!fs.existsSync(path.join(dir, file))) { missingFiles.push(code); continue; }
  const problems = [];
  try { load(file); } catch (e) { problems.push('Lỗi cú pháp: ' + e.message); }
  const tr = ctx.window.I18N[code];
  if (!tr) problems.push(`File không khai báo I18N['${code}']`);
  else {
    for (const k of Object.keys(en)) {
      if (!(k in tr)) { problems.push(`thiếu khóa ${k}`); continue; }
      const v = tr[k];
      if (typeof v !== 'string' || !v.trim()) problems.push(`trống: ${k}`);
      else {
        if (vars(v) !== vars(en[k])) problems.push(`${k}: biến {..} khác bản gốc (${vars(v)} ≠ ${vars(en[k])})`);
        if (tags(v) !== tags(en[k])) problems.push(`${k}: thẻ HTML khác bản gốc`);
      }
    }
    for (const k of Object.keys(tr)) if (!(k in en)) problems.push(`thừa khóa ${k}`);
  }
  if (problems.length) { bad++; console.log(`✗ ${code}:\n   ` + problems.slice(0, 12).join('\n   ')); }
  else console.log(`✓ ${code}`);
}
if (missingFiles.length) console.log(`Chưa có file: ${missingFiles.join(', ')}`);
console.log(`\n${wanted.length - missingFiles.length - bad}/${wanted.length} ngôn ngữ đạt`);
process.exitCode = bad || missingFiles.length ? 1 : 0;
