// GIAO DIỆN: đổi màu bàn cờ và màu quân. Lưu lựa chọn trên máy, áp dụng cho cả bàn chính lẫn bàn hướng dẫn.
// Bàn cờ: đặt <html data-board="..."> (CSS trong index.html). Quân: đặt biến màu --w0..2 / --b0..2 cho dải màu của quân.
(function () {
  const BOARDS = [
    { key: 'wood', light: '#ecd3ac', dark: '#a36841' },
    { key: 'classic', light: '#f0d9b5', dark: '#b58863' },
    { key: 'green', light: '#eeeed2', dark: '#769656' },
    { key: 'blue', light: '#dee3e6', dark: '#8ca2ad' },
    { key: 'purple', light: '#efeaf6', dark: '#8f7bb5' },
    { key: 'gray', light: '#e6e6e6', dark: '#9a9a9a' },
    { key: 'coral', light: '#f6e5d3', dark: '#d77b62' },
    { key: 'ice', light: '#e8f2f8', dark: '#7fa7c4' },
    { key: 'night', light: '#7a8796', dark: '#3d4a5a' }
  ];
  const PIECES = [
    { key: 'classic', w: ['#ffffff', '#e5e5e5', '#b8b8b8'], b: ['#525252', '#262626', '#0a0a0a'] },
    { key: 'wood', w: ['#fbe8c8', '#e8c38f', '#c99a5c'], b: ['#7a4a26', '#4a2812', '#2a1406'] },
    { key: 'royal', w: ['#fff6d6', '#f3d36b', '#c79a1c'], b: ['#8aa4c8', '#3b5a8a', '#1a2c4f'] },
    { key: 'ruby', w: ['#ffffff', '#f0f0f0', '#c9c9c9'], b: ['#e2595b', '#a51d24', '#5c0a10'] },
    { key: 'emerald', w: ['#f5fff8', '#d4f2de', '#9fd3b0'], b: ['#3fa66a', '#1f6b41', '#0c3a21'] },
    // Giáng sinh: Trắng = kẹo gậy đỏ-trắng, Đen = xanh thông ánh vàng. Mở khóa khi đạt Kiện tướng (Elo 1400) ở Rank đấu máy
    { key: 'xmas', w: ['#ffffff', '#ff9a9a', '#c8102e'], b: ['#ffe08a', '#1f7a43', '#0b3a1f'], needPeak: 1400 }
  ];
  // Đỉnh Elo Rank đấu máy (đọc thẳng từ bộ nhớ vì rank.js nạp sau)
  function aiPeak() {
    if (window.rankPeak) return rankPeak('ai');
    try { return (JSON.parse(store.get('chessmate-rank') || '{}').ai || {}).peak || 0; } catch (e) { return 0; }
  }
  const locked = (p) => !!p.needPeak && aiPeak() < p.needPeak;
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };
  let board = store.get('covua3d-board') || 'wood';
  let pieces = store.get('covua3d-pieces') || 'classic';

  function pieceVars(p, el) {
    const s = (el || document.documentElement).style;
    p.w.forEach((c, i) => s.setProperty(`--w${i}`, c));
    p.b.forEach((c, i) => s.setProperty(`--b${i}`, c));
  }

  function apply() {
    const B = BOARDS.find(b => b.key === board) || BOARDS[0];
    let P = PIECES.find(p => p.key === pieces) || PIECES[0];
    if (locked(P)) P = PIECES[0];
    document.documentElement.classList.toggle('pieces-xmas', P.key === 'xmas');
    if (B.key === 'wood') document.documentElement.removeAttribute('data-board');
    else document.documentElement.setAttribute('data-board', B.key);
    pieceVars(P);
  }
  apply(); // áp dụng ngay khi tải, trước khi vẽ bàn cờ

  function render() {
    if (!document.getElementById('theme-boards')) return;
    document.getElementById('theme-boards').innerHTML = BOARDS.map(b => `
      <button onclick="setBoardTheme('${b.key}')" class="rounded-xl p-1.5 border-2 ${b.key === board ? 'border-amber-400' : 'border-transparent hover:border-neutral-600'}" title="${t('theme.b.' + b.key)}">
        <div class="grid grid-cols-2 rounded-lg overflow-hidden aspect-square">
          <div style="background:${b.light}"></div><div style="background:${b.dark}"></div>
          <div style="background:${b.dark}"></div><div style="background:${b.light}"></div>
        </div>
        <div class="text-[11px] mt-1 ${b.key === board ? 'text-amber-400 font-bold' : 'text-neutral-400'} truncate">${t('theme.b.' + b.key)}</div>
      </button>`).join('');
    document.getElementById('theme-pieces').innerHTML = PIECES.map(p => `
      <button onclick="setPieceTheme('${p.key}')" data-piece-theme="${p.key}" class="relative rounded-xl p-1.5 border-2 ${p.key === pieces ? 'border-amber-400' : 'border-transparent hover:border-neutral-600'}" ${locked(p) ? `title="${t('xmas.skinLocked')}"` : ''}>
        ${locked(p) ? '<span class="absolute inset-1.5 bottom-6 z-10 rounded-lg bg-black/60 flex items-center justify-center text-amber-300 text-lg"><i class="fa-solid fa-lock"></i></span>' : ''}
        ${p.key === 'xmas' ? '<span class="absolute -top-1 -right-1 z-20 text-base" aria-hidden="true">🎄</span>' : ''}
        <div class="flex items-center justify-center gap-2 rounded-lg bg-[#2a2a2a] py-2.5">
          <span class="w-8 h-8 rounded-full border border-black/60 shadow" style="background: linear-gradient(135deg, ${p.w[0]}, ${p.w[1]} 65%, ${p.w[2]})"></span>
          <span class="w-8 h-8 rounded-full border border-black/60 shadow" style="background: linear-gradient(135deg, ${p.b[0]}, ${p.b[1]} 50%, ${p.b[2]})"></span>
        </div>
        <div class="text-[11px] mt-1 ${p.key === pieces ? 'text-amber-400 font-bold' : 'text-neutral-400'} truncate">${t('theme.p.' + p.key)}</div>
      </button>`).join('');
  }

  window.setBoardTheme = function (k) { board = k; store.set('covua3d-board', k); apply(); render(); };
  window.setPieceTheme = function (k) {
    const P = PIECES.find(p => p.key === k);
    if (P && locked(P)) { alert(t('xmas.skinLocked')); return; }
    pieces = k; store.set('covua3d-pieces', k); apply(); render();
  };
  // Bảng chọn màu nằm trong trang Cài đặt
  window.renderThemes = render;
  window.openThemes = function () { if (window.showView) showView('settings'); };
  window.closeThemes = function () {};
  window.themesRefresh = function () { apply(); render(); };
})();
