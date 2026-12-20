// TRANG PHỤC GIÁNG SINH cho quân cờ: mũ ông già Noel + khăn quàng len.
// Mở khóa khi đạt 1500 Elo (đỉnh) ở Rank đấu máy. Mặc được với mọi bộ màu quân.
(function () {
  const NEED = 1500;
  const KEY = 'chessmate-outfit';
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };
  function aiPeak() {
    if (window.rankPeak) return rankPeak('ai');
    try { return (JSON.parse(store.get('chessmate-rank') || '{}').ai || {}).peak || 0; } catch (e) { return 0; }
  }
  const unlocked = () => aiPeak() >= NEED;
  let outfit = store.get(KEY) || 'none';

  // ---- Mũ Noel: thân đỏ cong rủ sang một bên, viền lông trắng, quả bông ở chóp ----
  function hat(cx, by, w, h, tilt) {
    const l = cx - w / 2, r = cx + w / 2;
    const tx = cx + w * 0.62, ty = by - h * 0.72;          // chóp mũ rủ sang phải
    const pom = Math.max(1.7, w * 0.16);
    return `<g transform="rotate(${tilt} ${cx} ${by})">
      <path d="M${l + 0.8},${by} C${l + w * 0.12},${by - h * 0.9} ${cx + w * 0.05},${by - h * 1.15} ${cx + w * 0.3},${by - h * 0.95} C${cx + w * 0.45},${by - h * 0.85} ${tx - 0.5},${ty - 0.6} ${tx},${ty} C${cx + w * 0.42},${by - h * 0.6} ${r - w * 0.1},${by - h * 0.4} ${r - 0.8},${by} Z" fill="#d6202f" stroke="#5c0a10" stroke-width="0.9" stroke-linejoin="round"/>
      <path d="M${l + w * 0.2},${by - 1} C${l + w * 0.25},${by - h * 0.7} ${cx},${by - h * 0.95} ${cx + w * 0.22},${by - h * 0.9}" stroke="#ff8a8a" stroke-width="${Math.max(0.8, w * 0.07)}" fill="none" stroke-linecap="round" opacity=".7"/>
      <path d="M${r - w * 0.18},${by - 0.8} C${r - w * 0.15},${by - h * 0.3} ${cx + w * 0.45},${by - h * 0.55} ${tx - 0.4},${ty + 0.6}" stroke="#7f0d16" stroke-width="${Math.max(0.7, w * 0.05)}" fill="none" opacity=".55"/>
      <rect x="${l - 0.6}" y="${by - 1.9}" width="${w + 1.2}" height="3.8" rx="1.9" fill="#ffffff" stroke="#b9c2cc" stroke-width="0.6"/>
      <path d="M${l + 1},${by - 0.6} q1,-0.8 2,0 q1,0.8 2,0 q1,-0.8 2,0 q1,0.8 2,0" stroke="#dfe5ea" stroke-width="0.6" fill="none" transform="translate(${(w - 8) / 2},0)"/>
      <circle cx="${tx}" cy="${ty}" r="${pom}" fill="#ffffff" stroke="#b9c2cc" stroke-width="0.6"/>
      <circle cx="${tx - pom * 0.35}" cy="${ty - pom * 0.35}" r="${pom * 0.35}" fill="#ffffff" opacity=".9"/>
    </g>`;
  }
  // ---- Khăn quàng: dải len xanh thông sọc trắng-đỏ, có đuôi khăn thả xuống ----
  function scarf(x1, x2, y, tail = 'r', tilt = 0) {
    const cx = (x1 + x2) / 2, th = 3.3;
    const stripes = [];
    for (let x = x1 + 2.5; x < x2 - 1.5; x += 3.2) stripes.push(`<path d="M${x},${y + 0.6} l0.8,${th - 0.6}" stroke="#ffffff" stroke-width="0.9"/>`);
    const tx = tail === 'r' ? x2 - 4.5 : x1 + 1;
    return `<g transform="rotate(${tilt} ${cx} ${y})">
      <path d="M${tx},${y + 1.5} l-0.6,8.5 l3.6,0.4 l0.9,-8.6 Z" fill="#1f7a43" stroke="#0b3a1f" stroke-width="0.7" stroke-linejoin="round"/>
      <path d="M${tx - 0.3},${y + 6.2} l3.7,0.3 M${tx - 0.45},${y + 8} l3.7,0.35" stroke="#c8102e" stroke-width="0.9"/>
      <path d="M${tx - 0.6},${y + 10} l0.2,1.4 M${tx + 0.6},${y + 10.1} l0.1,1.4 M${tx + 1.8},${y + 10.2} l0,1.4 M${tx + 2.9},${y + 10.3} l-0.1,1.3" stroke="#1f7a43" stroke-width="0.6"/>
      <path d="M${x1},${y} Q${cx},${y + 2.2} ${x2},${y} L${x2},${y + th} Q${cx},${y + th + 2.2} ${x1},${y + th} Z" fill="#228b4c" stroke="#0b3a1f" stroke-width="0.8" stroke-linejoin="round"/>
      ${stripes.join('')}
      <path d="M${x1 + 0.5},${y + 0.9} Q${cx},${y + 3} ${x2 - 0.5},${y + 0.9}" stroke="#7ee0a6" stroke-width="0.6" fill="none" opacity=".6"/>
    </g>`;
  }
  // Vị trí theo từng loại quân (hệ tọa độ 45x45 của hình quân)
  const WEAR = {
    P: () => scarf(17.2, 27.8, 24.2) + hat(22.5, 11, 11.5, 10, -8),
    R: () => scarf(13.6, 31.4, 16.8) + hat(22.5, 10.2, 25, 12, -4),
    N: () => scarf(21, 36.5, 19.2, 'l', 18) + hat(17, 9.2, 11.5, 10, -26),
    B: () => scarf(16.6, 28.4, 24.6) + hat(22.5, 9.8, 11.5, 10, -10),
    Q: () => scarf(9.5, 35.5, 25.4) + hat(22.5, 12, 27, 12, -4),
    K: () => scarf(11.5, 33.5, 27.6) + hat(22.5, 10.4, 11, 10, -8)
  };

  function patch() {
    if (typeof PIECE_SVGS === 'undefined') return false;
    Object.keys(PIECE_SVGS).forEach(k => {
      const s = PIECE_SVGS[k];
      if (s.includes('class="outfit-santa"')) return;
      PIECE_SVGS[k] = s.replace(/<\/svg>\s*$/, `<g class="outfit-santa">${WEAR[k[1]]()}</g></svg>`);
    });
    return true;
  }

  function apply() {
    const on = outfit === 'santa' && unlocked();
    document.documentElement.classList.toggle('outfit-santa', on);
  }

  // ---- Lựa chọn trong Cài đặt → Giao diện ----
  // Hình mẫu dùng id gradient riêng: nếu trùng id với quân trên bàn, khi trang Cài đặt bị ẩn thì quân trên bàn mất màu
  function previewSvg() {
    if (typeof PIECE_SVGS === 'undefined') return '';
    return PIECE_SVGS.wP.replace(/id="(whiteGrad|blackGrad)"/g, 'id="$1-outfit"').replace(/url\(#(whiteGrad|blackGrad)\)/g, 'url(#$1-outfit)');
  }
  function render() {
    const pieces = document.getElementById('theme-pieces');
    if (!pieces) return;
    let box = document.getElementById('theme-outfits');
    if (!box) {
      box = document.createElement('div');
      box.id = 'theme-outfits-wrap';
      box.innerHTML = `<div id="theme-outfits-label" class="text-xs font-bold uppercase tracking-wider text-neutral-500 mt-3 mb-2"></div><div id="theme-outfits" class="grid grid-cols-5 gap-1.5 sm:gap-2"></div>`;
      pieces.after(box);
      box = document.getElementById('theme-outfits');
    }
    document.getElementById('theme-outfits-label').textContent = t('outfit.title');
    const sample = (withOutfit) => `<div class="w-9 h-9 ${withOutfit ? 'outfit-preview' : 'outfit-off'}">${previewSvg()}</div>`;
    const lock = !unlocked();
    const tile = (key, label, inner, isLocked) => `
      <button onclick="setPieceOutfit('${key}')" class="relative rounded-xl p-1.5 border-2 ${outfit === key && !(isLocked) ? 'border-amber-400' : 'border-transparent hover:border-neutral-600'}" ${isLocked ? `title="${t('outfit.locked')}"` : ''}>
        ${isLocked ? '<span class="absolute inset-1.5 bottom-6 z-10 rounded-lg bg-black/60 flex items-center justify-center text-amber-300 text-lg"><i class="fa-solid fa-lock"></i></span>' : ''}
        ${key === 'santa' ? '<span class="absolute -top-1 -right-1 z-20 text-base" aria-hidden="true">🎅</span>' : ''}
        <div class="flex items-center justify-center rounded-lg bg-[#2a2a2a] py-1.5">${inner}</div>
        <div class="text-[11px] mt-1 ${outfit === key && !isLocked ? 'text-amber-400 font-bold' : 'text-neutral-400'} truncate">${label}</div>
      </button>`;
    box.innerHTML = tile('none', t('outfit.none'), sample(false), false) + tile('santa', t('outfit.santa'), sample(true), lock);
  }

  window.setPieceOutfit = function (k) {
    if (k === 'santa' && !unlocked()) { alert(t('outfit.locked')); return; }
    outfit = k; store.set(KEY, k); apply(); render();
  };
  window.outfitRefresh = function () { apply(); render(); };
  window.__santaOutfitWasUnlocked = unlocked();

  // Gói lại các hàm có sẵn để tự cập nhật
  const prevThemes = window.themesRefresh;
  window.themesRefresh = function () { if (prevThemes) prevThemes.apply(this, arguments); outfitRefresh(); };
  const prevRender = window.renderThemes;
  window.renderThemes = function () { if (prevRender) prevRender.apply(this, arguments); render(); };

  if (patch()) {
    apply();
    if (typeof renderBoard === 'function') { try { renderBoard(); } catch (e) {} }
    render();
  }
})();
