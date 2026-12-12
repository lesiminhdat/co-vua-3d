// KHUNG ỨNG DỤNG: các trang (Trang chủ / Ván cờ / Cài đặt), thanh điều hướng, cài đặt người dùng, tự lưu ván cờ.
// Học cờ mở hộp Hướng dẫn (js/tutorial.js). Mọi chữ lấy từ i18n (khóa nav.*, home.*, set.*).
(function () {
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
    del(k) { try { localStorage.removeItem(k); } catch (e) {} }
  };

  // ---------- Cài đặt ----------
  const DEFAULTS = {
    sound: true, volume: 0.8,
    music: true, musicVol: 0.5,   // nhạc nền ở các trang menu
    coords: true, hints: true, drag: true, autoQueen: false,
    anim: 'normal',        // normal | fast | off
    autoFlip: false,       // 2 người: tự xoay bàn theo bên tới lượt
    vibrate: true,         // rung nhẹ khi đi quân (điện thoại)
    saveGame: true         // tự lưu ván để chơi tiếp
  };
  let S = Object.assign({}, DEFAULTS);
  try { Object.assign(S, JSON.parse(store.get('covua3d-settings') || '{}')); } catch (e) {}
  const ANIM_FACTOR = { normal: 1, fast: 0.55, off: 0 };

  window.SETTINGS = {
    get volume() { return S.volume; },
    get music() { return S.music; },
    get musicVol() { return S.musicVol; },
    get animFactor() { return ANIM_FACTOR[S.anim] ?? 1; },
    get drag() { return S.drag; },
    get autoQueen() { return S.autoQueen; },
    get autoFlip() { return S.autoFlip; },
    get vibrate() { return S.vibrate; }
  };

  function applySettings() {
    const html = document.documentElement;
    html.classList.toggle('no-coords', !S.coords);
    html.classList.toggle('no-hints', !S.hints);
    if (typeof isSoundEnabled !== 'undefined') isSoundEnabled = S.sound;
  }

  window.setSetting = function (key, value) {
    S[key] = value;
    store.set('covua3d-settings', JSON.stringify(S));
    applySettings();
    if (key === 'saveGame' && !value) store.del('covua3d-saved');
    renderSettings();
    if (window.MUSIC) MUSIC.update();
  };

  // Nút loa cũ (nếu còn ở đâu đó) dùng chung cài đặt
  window.toggleSound = function () { window.setSetting('sound', !S.sound); if (S.sound && typeof playSound === 'function') playSound('move'); };

  window.resetSettings = function () {
    if (!confirm(t('set.resetConfirm'))) return;
    S = Object.assign({}, DEFAULTS);
    store.set('covua3d-settings', JSON.stringify(S));
    applySettings(); renderSettings();
  };

  // ---------- Trang ----------
  let currentView = 'home';
  window.showView = function (v) {
    currentView = v;
    ['home', 'game', 'rank', 'settings'].forEach(name => {
      const el = document.getElementById('view-' + name);
      if (el) el.classList.toggle('hidden', name !== v);
    });
    document.querySelectorAll('[data-nav]').forEach(b => {
      const on = b.dataset.nav === v;
      b.classList.toggle('nav-active', on);
      b.setAttribute('aria-current', on ? 'page' : 'false');
    });
    if (v === 'home') renderHome();
    if (v === 'settings') renderSettings();
    if (v === 'rank' && window.renderRank) renderRank();
    window.scrollTo(0, 0);
    if (window.MUSIC) MUSIC.update();
  };
  window.currentView = () => currentView;

  // Vào chơi một chế độ từ Trang chủ (giữ ván đang dở nếu cùng chế độ)
  window.startMode = function (mode) {
    showView('game');
    if (gameMode !== mode) setGameMode(mode);
    else if (game.game_over()) resetGame();
  };

  // ---------- Tự lưu ván cờ ----------
  window.saveCurrentGame = function () {
    if (!S.saveGame) return;
    if (gameMode !== 'ai' && gameMode !== 'pvp') return;
    if (window.RANKED && RANKED.active) return; // ván rank không lưu để chơi lại
    const moves = game.history();
    if (!moves.length || game.game_over()) { store.del('covua3d-saved'); return; }
    store.set('covua3d-saved', JSON.stringify({ mode: gameMode, level: aiLevel, side: playerSide, moves, t: Date.now() }));
  };

  function savedGame() {
    try { const g = JSON.parse(store.get('covua3d-saved') || 'null'); return g && g.moves && g.moves.length ? g : null; } catch (e) { return null; }
  }

  window.resumeGame = function () {
    const g = savedGame();
    if (!g) return;
    showView('game');
    setGameMode(g.mode);
    if (g.mode === 'ai') {
      setDifficulty(g.level || 3);
      playerSide = g.side === 'b' ? 'b' : 'w';
      boardOrientation = playerSide;
      updateSideLabel();
    }
    game.reset();
    moveEvaluations = [];
    for (const m of g.moves) {
      const r = game.move(m);
      if (!r) break;
      moveEvaluations.push(g.mode === 'ai' && r.color === aiColor() ? { key: 'ai', label: 'Stockfridge' } : null);
    }
    const hist = game.history({ verbose: true });
    const last = hist[hist.length - 1];
    lastMove = last ? { from: last.from, to: last.to, rating: null } : null;
    selectedSquare = null; legalMoves = [];
    updatePlayerLabels(); updateUI();
    if (g.mode === 'ai' && !game.game_over() && game.turn() === aiColor()) setTimeout(makeStockfridgeMove, 400);
    window.saveCurrentGame();
  };

  window.clearSavedGame = function () { store.del('covua3d-saved'); };

  window.discardSavedGame = function () { store.del('covua3d-saved'); renderHome(); };

  // ---------- Trang chủ ----------
  function renderHome() {
    const g = savedGame();
    const box = document.getElementById('home-continue');
    if (!box) return;
    box.classList.toggle('hidden', !g);
    if (g) {
      const modeName = g.mode === 'ai' ? `${t('mode.ai')} • ${t('ai.levelName', { n: g.level || 3 })}` : t('mode.pvp');
      document.getElementById('home-continue-info').textContent = `${modeName} • ${t('hist.count', { n: g.moves.length })}`;
    }
    const hello = document.getElementById('home-hello');
    const name = window.accountName ? accountName() : '';
    hello.textContent = name ? t('home.helloName', { name }) : t('home.hello');
  }
  window.homeRefresh = renderHome;

  // ---------- Trang cài đặt ----------
  const toggle = (key, label, desc) => `
    <label class="flex items-center justify-between gap-3 py-3 border-b border-neutral-800 last:border-0 cursor-pointer">
      <span class="min-w-0"><span class="block text-sm font-semibold text-neutral-100">${label}</span>${desc ? `<span class="block text-xs text-neutral-500">${desc}</span>` : ''}</span>
      <input type="checkbox" class="set-switch" ${S[key] ? 'checked' : ''} onchange="setSetting('${key}', this.checked)">
    </label>`;

  function renderSettings() {
    const box = document.getElementById('settings-dynamic');
    if (!box) return;
    const langInfo = (window.I18N_LANGUAGES || []).find(l => l[0] === (typeof currentLang === 'string' ? currentLang : 'vi'));
    const acc = window.ACCOUNT;
    const accountHtml = !acc || !acc.enabled
      ? `<p class="text-sm text-neutral-400">${t('set.accountOff')}</p>`
      : acc.user
        ? `<div class="flex items-center justify-between gap-3">
             <div class="min-w-0"><div class="text-sm font-bold text-white truncate">${esc(window.accountName ? accountName() : '')}</div><div class="text-xs text-neutral-500 truncate" dir="ltr">${esc(acc.user.email || '')}</div></div>
             <button onclick="openAccount()" class="set-btn">${t('set.manage')}</button>
           </div>`
        : `<div class="flex items-center justify-between gap-3"><p class="text-sm text-neutral-400">${t('set.notSignedIn')}</p><button onclick="openAuth('login')" class="set-btn set-btn-primary">${t('acct.loginBtn')}</button></div>`;

    box.innerHTML = `
      <section class="set-card">
        <h3 class="set-title"><i class="fa-solid fa-language"></i> ${t('set.language')}</h3>
        <button onclick="openLanguagePicker()" class="w-full flex items-center justify-between gap-3 py-2">
          <span class="text-sm font-semibold text-neutral-100">${langInfo ? esc(langInfo[1]) : ''}</span>
          <span class="text-xs text-amber-400 font-bold">${t('set.change')} <i class="fa-solid fa-chevron-right"></i></span>
        </button>
      </section>

      <section class="set-card">
        <h3 class="set-title"><i class="fa-solid fa-palette"></i> ${t('theme.title')}</h3>
        <div class="text-xs font-bold uppercase tracking-wider text-neutral-500 mb-2">${t('theme.board')}</div>
        <div id="theme-boards" class="grid grid-cols-5 gap-1.5 sm:gap-2 mb-3"></div>
        <div class="text-xs font-bold uppercase tracking-wider text-neutral-500 mb-2">${t('theme.pieces')}</div>
        <div id="theme-pieces" class="grid grid-cols-5 gap-1.5 sm:gap-2"></div>
      </section>

      <section class="set-card">
        <h3 class="set-title"><i class="fa-solid fa-volume-high"></i> ${t('set.sound')}</h3>
        ${toggle('sound', t('set.soundOn'))}
        <div class="py-3 ${S.sound ? '' : 'opacity-40 pointer-events-none'}">
          <div class="flex items-center justify-between text-sm font-semibold text-neutral-100 mb-2"><span>${t('set.volume')}</span><span class="text-neutral-400">${Math.round(S.volume * 100)}%</span></div>
          <input type="range" min="0" max="100" value="${Math.round(S.volume * 100)}" class="w-full accent-amber-500"
            oninput="this.previousElementSibling.lastElementChild.textContent = this.value + '%'"
            onchange="setSetting('volume', this.value / 100); if (typeof playSound === 'function') playSound('move')">
        </div>
        ${toggle('music', t('set.music'), t('set.musicDesc'))}
        <div class="py-3 ${S.music ? '' : 'opacity-40 pointer-events-none'}">
          <div class="flex items-center justify-between text-sm font-semibold text-neutral-100 mb-2"><span>${t('set.musicVol')}</span><span class="text-neutral-400">${Math.round(S.musicVol * 100)}%</span></div>
          <input type="range" min="0" max="100" value="${Math.round(S.musicVol * 100)}" class="w-full accent-amber-500"
            oninput="this.previousElementSibling.lastElementChild.textContent = this.value + '%'"
            onchange="setSetting('musicVol', this.value / 100)">
        </div>
        ${toggle('vibrate', t('set.vibrate'), t('set.vibrateDesc'))}
      </section>

      <section class="set-card">
        <h3 class="set-title"><i class="fa-solid fa-chess-board"></i> ${t('set.board')}</h3>
        ${toggle('coords', t('set.coords'), t('set.coordsDesc'))}
        ${toggle('hints', t('set.hints'), t('set.hintsDesc'))}
        ${toggle('drag', t('set.drag'), t('set.dragDesc'))}
        ${toggle('autoQueen', t('set.autoQueen'), t('set.autoQueenDesc'))}
        ${toggle('autoFlip', t('set.autoFlip'), t('set.autoFlipDesc'))}
        <div class="py-3">
          <div class="text-sm font-semibold text-neutral-100 mb-2">${t('set.anim')}</div>
          <div class="grid grid-cols-3 gap-1 bg-[#141414] p-1 rounded-lg border border-neutral-800">
            ${['normal', 'fast', 'off'].map(k => `<button onclick="setSetting('anim', '${k}')" class="py-1.5 text-xs rounded-md ${S.anim === k ? 'bg-amber-500 text-neutral-900 font-bold' : 'text-neutral-400 hover:text-white'}">${t('set.anim.' + k)}</button>`).join('')}
          </div>
        </div>
      </section>

      <section class="set-card">
        <h3 class="set-title"><i class="fa-solid fa-user"></i> ${t('acct.title')}</h3>
        ${accountHtml}
      </section>

      <section class="set-card">
        <h3 class="set-title"><i class="fa-solid fa-database"></i> ${t('set.data')}</h3>
        ${toggle('saveGame', t('set.saveGame'), t('set.saveGameDesc'))}
        <div class="flex flex-wrap gap-2 pt-3">
          <button onclick="discardSavedGame(); alert(t('set.savedCleared'))" class="set-btn">${t('set.clearSaved')}</button>
          <button onclick="resetSettings()" class="set-btn">${t('set.reset')}</button>
        </div>
      </section>

      <section class="set-card">
        <h3 class="set-title"><i class="fa-solid fa-circle-info"></i> ${t('set.about')}</h3>
        <p class="text-sm text-neutral-300">${t('app.title')} • ${t('set.version', { v: window.APP_VERSION || '' })}</p>
        <p class="text-xs text-neutral-500 mt-1">${t('set.aboutDesc')}</p>
        <div class="flex flex-wrap gap-2 pt-3">
          <a href="https://lesiminhdat.github.io/co-vua-3d/" target="_blank" rel="noopener" class="set-btn"><i class="fa-solid fa-globe"></i> ${t('set.webApp')}</a>
          <a href="https://github.com/lesiminhdat/co-vua-3d/releases/latest" target="_blank" rel="noopener" class="set-btn"><i class="fa-solid fa-download"></i> ${t('set.downloads')}</a>
        </div>
      </section>`;
    if (window.renderThemes) renderThemes();
  }
  window.settingsRefresh = function () { if (currentView === 'settings') renderSettings(); if (currentView === 'home') renderHome(); };

  function esc(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }

  applySettings();
})();
