// SỰ KIỆN GIÁNG SINH (1/12 – 6/1): tuyết rơi ở các trang menu, thẻ chúc mừng, thắng đấu Rank x2 Elo, nhạc Giáng sinh.
(function () {
  // Sự kiện chạy từ 1/12 tới hết 6/1 năm sau (theo giờ máy người chơi)
  function active(d = new Date()) {
    const m = d.getMonth(), day = d.getDate();
    return m === 11 || (m === 0 && day <= 6);
  }
  window.XMAS = { active: () => active(), eloMultiplier: () => (active() ? 2 : 1) };
  if (!active()) return;
  document.documentElement.classList.add('xmas');

  // ---------- Tuyết rơi (chỉ ở trang menu, nhẹ, tự tắt khi tắt hoạt ảnh) ----------
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  let canvas = null, ctx = null, flakes = [], running = false, last = 0;
  function makeFlake(w, h, top) {
    return { x: Math.random() * w, y: top ? -10 : Math.random() * h, r: 1 + Math.random() * 2.6, s: 18 + Math.random() * 40, drift: Math.random() * Math.PI * 2, a: 0.35 + Math.random() * 0.5 };
  }
  function resize() {
    if (!canvas) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.round(Math.min(90, innerWidth * innerHeight / 9000));
    while (flakes.length < n) flakes.push(makeFlake(innerWidth, innerHeight));
    flakes.length = n;
  }
  function frame(now) {
    if (!running) return;
    const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    for (const f of flakes) {
      f.y += f.s * dt; f.drift += dt * 0.8; f.x += Math.sin(f.drift) * 12 * dt;
      if (f.y > innerHeight + 6) Object.assign(f, makeFlake(innerWidth, innerHeight, true));
      ctx.globalAlpha = f.a; ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.283); ctx.fill();
    }
    requestAnimationFrame(frame);
  }
  function wantSnow() {
    const v = window.currentView ? currentView() : 'home';
    const animOff = window.SETTINGS && SETTINGS.animFactor === 0;
    return !reduce && !animOff && v !== 'game' && !document.hidden && !document.body.classList.contains('focus-mode');
  }
  function updateSnow() {
    const want = wantSnow();
    if (want && !canvas) {
      canvas = document.createElement('canvas');
      canvas.id = 'xmas-snow';
      canvas.setAttribute('aria-hidden', 'true');
      document.body.appendChild(canvas);
      ctx = canvas.getContext('2d'); ctx.fillStyle = '#fff';
      resize(); ctx.fillStyle = '#fff';
    }
    if (!canvas) return;
    canvas.style.display = want ? 'block' : 'none';
    if (want && !running) { running = true; last = 0; requestAnimationFrame(frame); }
    if (!want) running = false;
  }
  window.addEventListener('resize', () => { resize(); if (ctx) ctx.fillStyle = '#fff'; });
  document.addEventListener('visibilitychange', updateSnow);

  // ---------- Thẻ chúc mừng ở Trang chủ ----------
  function renderCard() {
    const home = document.getElementById('view-home');
    if (!home) return;
    let card = document.getElementById('xmas-card');
    if (!card) {
      card = document.createElement('div');
      card.id = 'xmas-card';
      const hello = home.firstElementChild;
      hello.insertAdjacentElement('afterend', card);
    }
    card.className = 'xmas-card mb-4';
    card.innerHTML = `
      <div class="xmas-lights" aria-hidden="true">${'<i></i>'.repeat(14)}</div>
      <div class="flex items-center gap-3 relative">
        <div class="text-4xl flex-none" aria-hidden="true">🎄</div>
        <div class="min-w-0 flex-1">
          <div class="font-extrabold text-lg text-white leading-tight">${t('xmas.title')}</div>
          <div class="text-sm text-red-100/90 font-semibold">${t('xmas.desc')}</div>
        </div>
      </div>
      <button onclick="showView('rank')" class="relative mt-3 w-full py-2.5 rounded-xl bg-white text-red-700 font-extrabold shadow flex items-center justify-center gap-2 hover:bg-red-50">
        <i class="fa-solid fa-gift"></i> ${t('xmas.cta')}
      </button>`;
  }
  window.xmasRefresh = () => { renderCard(); updateSnow(); };

  // Theo dõi đổi trang để bật/tắt tuyết
  const wrapView = () => {
    const orig = window.showView;
    if (!orig || orig.__xmas) return;
    const w = function () { const r = orig.apply(this, arguments); updateSnow(); return r; };
    w.__xmas = true; window.showView = w;
  };
  function init() { wrapView(); renderCard(); updateSnow(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  window.addEventListener('load', () => { wrapView(); updateSnow(); });
})();
