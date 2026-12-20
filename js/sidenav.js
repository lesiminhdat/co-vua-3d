// MENU DỌC BÊN TRÁI (máy tính, màn ≥ 1024px). Điện thoại vẫn dùng thanh điều hướng dưới đáy.
(function () {
  const ITEMS = [
    { nav: 'home', icon: 'fa-house', color: '#f59e0b', label: 'nav.home', go: "showView('home')" },
    { nav: 'game', icon: 'fa-chess-knight', color: '#22c55e', label: 'nav.game', go: "showView('game')" },
    { nav: 'rank', icon: 'fa-trophy', color: '#eab308', label: 'home.rank', go: "showView('rank')" },
    { sep: true },
    { icon: 'fa-snowflake', color: '#06b6d4', label: 'home.ai', go: "startMode('ai')" },
    { icon: 'fa-user-group', color: '#8b5cf6', label: 'home.pvp', go: "startMode('pvp')" },
    { icon: 'fa-globe', color: '#10b981', label: 'home.online', go: "startMode('online')" },
    { icon: 'fa-graduation-cap', color: '#3b82f6', label: 'home.learn', go: 'openTutorial()' },
    { sep: true },
    { icon: 'fa-palette', color: '#ec4899', label: 'theme.btn', go: "showView('settings')" },
    { icon: 'fa-language', color: '#64748b', label: 'hdr.language', go: 'openLanguagePicker()' }
  ];

  function build() {
    let el = document.getElementById('side-nav');
    if (!el) {
      el = document.createElement('aside');
      el.id = 'side-nav';
      document.body.prepend(el);
    }
    el.innerHTML = `
      <button class="sn-logo" onclick="showView('home')">
        <img src="icon-192.png" alt=""><span data-i18n="app.title">${t('app.title')}</span>
      </button>
      <button class="sn-play" onclick="showView('rank')"><i class="fa-solid fa-chess-pawn"></i> ${t('sn.play')}</button>
      <nav class="sn-list">
        ${ITEMS.map(it => it.sep ? '<div class="sn-sep"></div>' : `
          <button class="sn-item" ${it.nav ? `data-nav="${it.nav}"` : ''} onclick="${it.go}">
            <span class="sn-ic" style="--c:${it.color}"><i class="fa-solid ${it.icon}"></i></span>
            <span class="sn-tx">${t(it.label)}</span>
          </button>`).join('')}
      </nav>
      <div class="sn-bottom">
        <button id="sn-account" class="sn-account" onclick="openAccount()">
          <span id="sn-account-icon" class="sn-av"><i class="fa-solid fa-user"></i></span>
          <span id="sn-account-label" class="sn-tx"></span>
        </button>
        <button class="sn-gear" data-nav="settings" onclick="showView('settings')" title="${t('nav.settings')}"><i class="fa-solid fa-gear"></i></button>
      </div>`;
    syncAccount();
    if (window.currentView) {
      const v = currentView();
      el.querySelectorAll('[data-nav]').forEach(b => b.classList.toggle('nav-active', b.dataset.nav === v));
    }
  }

  // Ô tài khoản ở cuối menu lấy theo nút tài khoản trên đầu trang (account.js cập nhật nút đó)
  function syncAccount() {
    const lab = document.getElementById('account-btn-label');
    const ic = document.getElementById('account-btn-icon');
    const a = document.getElementById('sn-account-label');
    const b = document.getElementById('sn-account-icon');
    if (lab && a) a.textContent = lab.textContent.trim() || t('acct.tabLogin');
    if (ic && b) b.innerHTML = ic.innerHTML;
  }
  const src = document.getElementById('account-btn');
  if (src && window.MutationObserver) new MutationObserver(syncAccount).observe(src, { subtree: true, childList: true, characterData: true, attributes: true });

  build();
  window.sideNavRefresh = build;
})();
