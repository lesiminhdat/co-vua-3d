// NỀN SAU: ô cờ chéo xanh than + vài quân cờ đen bóng thật to, mờ theo chiều sâu, mặc đồ Noel (mũ + khăn).
// Nạp sau outfit.js (để quân đã có sẵn mũ/khăn trong hình).
(function () {
  if (typeof PIECE_SVGS === 'undefined') return;
  // Hình quân riêng cho nền: bỏ <defs> gốc (tránh trùng id gradient với quân trên bàn) và dùng gradient đen bóng riêng
  const prep = (k) => PIECE_SVGS[k]
    .replace(/<defs>[\s\S]*?<\/defs>/, '')
    .replace(/url\(#blackGrad\)/g, 'url(#abg-black)')
    .replace(/url\(#whiteGrad\)/g, 'url(#abg-white)')
    .replace('class="piece-svg"', 'class="abg-svg" preserveAspectRatio="xMidYMax meet"');

  // vị trí theo % khung nhìn; d = độ mờ (chiều sâu)
  const PIECES = [
    { k: 'bP', cls: 'abg-p1' },
    { k: 'bK', cls: 'abg-p2' },
    { k: 'bN', cls: 'abg-p3' },
    { k: 'bQ', cls: 'abg-p4' },
    { k: 'bR', cls: 'abg-p5' }
  ];
  const el = document.createElement('div');
  el.id = 'app-bg';
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `
    <svg width="0" height="0" style="position:absolute">
      <defs>
        <linearGradient id="abg-black" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#b4bdd0"/><stop offset=".2" stop-color="#4d576c"/><stop offset=".55" stop-color="#1f2532"/><stop offset="1" stop-color="#090c12"/>
        </linearGradient>
        <linearGradient id="abg-white" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="#d9dde6"/><stop offset="1" stop-color="#9aa3b5"/>
        </linearGradient>
      </defs>
    </svg>
    <div class="abg-checks"></div>
    ${PIECES.map(p => `<div class="abg-piece ${p.cls}">${prep(p.k)}</div>`).join('')}
    <div class="abg-shade"></div>`;
  document.body.prepend(el);
})();
