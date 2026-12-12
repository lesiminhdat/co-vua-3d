// TÀI KHOẢN (Firebase Authentication + Firestore)
// - Lần đầu vào game: hiện màn hình Đăng nhập / Đăng ký, có nút "Chơi không cần tài khoản".
// - Đăng nhập bằng email + mật khẩu, hoặc Google (chỉ trên web, vì app/tiện ích không mở được cửa sổ đăng nhập Google).
// - Hồ sơ users/{uid}: tên hiển thị + thành tích (đấu máy / online). Có đổi tên, đăng xuất, xóa tài khoản.
// - Chưa có FIREBASE_CONFIG thì toàn bộ phần này tắt, game chạy như cũ.
(function () {
  const cfg = window.FIREBASE_CONFIG;
  const acc = { enabled: false, auth: null, db: null, user: null, profile: null, mode: 'login', busy: false, lastRecorded: null };
  window.ACCOUNT = acc;

  const $ = (id) => document.getElementById(id);
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return store.mem[k] || null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { store.mem[k] = v; } },
    mem: {}
  };
  const sandboxed = (() => { try { return self.origin === 'null'; } catch (e) { return true; } })();
  const canGoogle = !sandboxed && !window.Capacitor && !/Electron/i.test(navigator.userAgent) &&
    (location.protocol === 'https:' || location.hostname === 'localhost');

  function errText(e) {
    const code = (e && e.code) || '';
    const map = {
      'auth/invalid-email': 'acct.err.email',
      'auth/user-not-found': 'acct.err.cred', 'auth/wrong-password': 'acct.err.cred',
      'auth/invalid-credential': 'acct.err.cred', 'auth/invalid-login-credentials': 'acct.err.cred',
      'auth/email-already-in-use': 'acct.err.inUse',
      'auth/weak-password': 'acct.err.weak',
      'auth/too-many-requests': 'acct.err.many',
      'auth/network-request-failed': 'acct.err.network',
      'auth/requires-recent-login': 'acct.err.recent'
    };
    if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') return '';
    return map[code] ? t(map[code]) : t('acct.err.generic', { msg: (e && e.message) || String(e) });
  }

  function showMsg(text, ok) {
    const el = $('auth-msg');
    el.textContent = text || '';
    el.className = 'text-xs min-h-[1rem] ' + (ok ? 'text-emerald-400' : 'text-red-400');
  }

  function setBusy(b) {
    acc.busy = b;
    ['auth-submit', 'auth-google', 'auth-guest'].forEach(id => { const el = $(id); if (el) el.disabled = b; });
    $('auth-submit-text').textContent = b ? t('acct.loading') : t(acc.mode === 'login' ? 'acct.loginBtn' : 'acct.registerBtn');
  }

  // ---------- Màn hình đăng nhập / đăng ký ----------
  function renderAuth() {
    const isLogin = acc.mode === 'login';
    $('auth-name-row').classList.toggle('hidden', isLogin);
    $('auth-forgot').classList.toggle('hidden', !isLogin);
    $('auth-pass').autocomplete = isLogin ? 'current-password' : 'new-password';
    $('auth-submit-text').textContent = t(isLogin ? 'acct.loginBtn' : 'acct.registerBtn');
    ['login', 'register'].forEach(m => {
      $(`auth-tab-${m}`).className = m === acc.mode
        ? 'flex-1 py-2 rounded-lg text-sm font-extrabold bg-white text-neutral-900'
        : 'flex-1 py-2 rounded-lg text-sm font-semibold bg-[#2a2a2a] text-neutral-300 hover:bg-[#353535]';
    });
    $('auth-google-wrap').classList.toggle('hidden', !canGoogle);
  }

  window.openAuth = function (mode) {
    if (!acc.enabled) return;
    acc.mode = mode || 'login';
    showMsg('');
    renderAuth();
    $('auth-modal').classList.remove('hidden');
  };
  window.closeAuth = function () { $('auth-modal').classList.add('hidden'); };
  window.authTab = function (mode) { acc.mode = mode; showMsg(''); renderAuth(); };

  window.authGuest = function () {
    store.set('covua3d-welcome-done', '1');
    window.closeAuth();
  };

  window.authSubmit = async function (ev) {
    if (ev) ev.preventDefault();
    if (acc.busy) return;
    const email = $('auth-email').value.trim();
    const pass = $('auth-pass').value;
    const name = $('auth-name').value.trim();
    if (acc.mode === 'register' && !name) { showMsg(t('acct.needName')); return; }
    setBusy(true); showMsg('');
    try {
      if (acc.mode === 'login') {
        await acc.auth.signInWithEmailAndPassword(email, pass);
      } else {
        const cred = await acc.auth.createUserWithEmailAndPassword(email, pass);
        await cred.user.updateProfile({ displayName: name.slice(0, 30) });
        await saveProfile({ name: name.slice(0, 30), email, createdAt: firebase.firestore.FieldValue.serverTimestamp() });
      }
      store.set('covua3d-welcome-done', '1');
      window.closeAuth();
    } catch (e) {
      showMsg(errText(e));
    } finally {
      setBusy(false);
    }
  };

  window.authForgot = async function () {
    const email = $('auth-email').value.trim();
    if (!email) { showMsg(t('acct.needEmail')); return; }
    try {
      acc.auth.languageCode = typeof currentLang === 'string' ? currentLang : 'vi';
      await acc.auth.sendPasswordResetEmail(email);
      showMsg(t('acct.resetSent', { email }), true);
    } catch (e) { showMsg(errText(e)); }
  };

  window.authGoogle = async function () {
    if (!canGoogle || acc.busy) return;
    setBusy(true); showMsg('');
    try {
      const provider = new firebase.auth.GoogleAuthProvider();
      await acc.auth.signInWithPopup(provider);
      store.set('covua3d-welcome-done', '1');
      window.closeAuth();
    } catch (e) { showMsg(errText(e)); }
    finally { setBusy(false); }
  };

  // ---------- Hồ sơ & thành tích ----------
  function userDoc() { return acc.db.collection('users').doc(acc.user.uid); }

  async function saveProfile(data) {
    if (!acc.user) return;
    await userDoc().set(data, { merge: true });
    acc.profile = Object.assign({}, acc.profile || {}, data);
  }

  async function loadProfile() {
    if (!acc.user) { acc.profile = null; return; }
    try {
      const snap = await userDoc().get();
      acc.profile = snap.exists ? snap.data() : null;
      if (!acc.profile) {
        // Tài khoản mới (vd. đăng nhập Google lần đầu): tạo hồ sơ
        await saveProfile({
          name: (acc.user.displayName || (acc.user.email || '').split('@')[0] || 'Player').slice(0, 30),
          email: acc.user.email || '',
          createdAt: firebase.firestore.FieldValue.serverTimestamp()
        });
      }
    } catch (e) { console.warn('Không tải được hồ sơ', e); }
  }

  window.accountName = function () {
    if (!acc.user) return '';
    return (acc.profile && acc.profile.name) || acc.user.displayName || (acc.user.email || '').split('@')[0];
  };

  // Gọi khi ván kết thúc: result = 'win' | 'loss' | 'draw', kind = 'ai' | 'online'
  window.accountRecordGame = function (kind, result, gameKey) {
    if (!acc.user || !acc.db || !kind || !result) return;
    if (acc.lastRecorded === gameKey) return; // không đếm 2 lần cùng một ván
    acc.lastRecorded = gameKey;
    const field = `stats.${kind}${result[0].toUpperCase()}${result.slice(1)}`;
    userDoc().set({}, { merge: true })
      .then(() => userDoc().update({ [field]: firebase.firestore.FieldValue.increment(1) }))
      .then(() => {
        const s = (acc.profile.stats = acc.profile.stats || {});
        const k = `${kind}${result[0].toUpperCase()}${result.slice(1)}`;
        s[k] = (s[k] || 0) + 1;
      })
      .catch(e => console.warn('Không lưu được thành tích', e));
  };

  // ---------- Bảng tài khoản ----------
  function renderAccountPanel() {
    if (!acc.user) return;
    const name = window.accountName();
    $('acct-avatar').textContent = (name || '?').trim().charAt(0).toUpperCase();
    $('acct-name-input').value = name;
    $('acct-email').textContent = acc.user.email || '';
    const s = (acc.profile && acc.profile.stats) || {};
    const cell = (v) => String(v || 0);
    $('acct-ai-win').textContent = cell(s.aiWin); $('acct-ai-loss').textContent = cell(s.aiLoss); $('acct-ai-draw').textContent = cell(s.aiDraw);
    $('acct-on-win').textContent = cell(s.onlineWin); $('acct-on-loss').textContent = cell(s.onlineLoss); $('acct-on-draw').textContent = cell(s.onlineDraw);
    $('acct-msg').textContent = '';
  }

  window.openAccount = function () {
    if (!acc.enabled) return;
    if (!acc.user) { window.openAuth('login'); return; }
    renderAccountPanel();
    $('account-modal').classList.remove('hidden');
  };
  window.closeAccount = function () { $('account-modal').classList.add('hidden'); };

  window.accountSaveName = async function () {
    const name = $('acct-name-input').value.trim().slice(0, 30);
    if (!name) { $('acct-msg').textContent = t('acct.needName'); return; }
    try {
      await acc.user.updateProfile({ displayName: name });
      await saveProfile({ name });
      $('acct-msg').textContent = t('acct.saved');
      updateHeader();
      if (typeof updatePlayerLabels === 'function') updatePlayerLabels();
    } catch (e) { $('acct-msg').textContent = errText(e); }
  };

  window.accountLogout = async function () {
    await acc.auth.signOut();
    window.closeAccount();
  };

  window.accountDelete = async function () {
    if (!confirm(t('acct.deleteConfirm'))) return;
    try {
      await userDoc().delete();
      await acc.user.delete();
      window.closeAccount();
      alert(t('acct.deleted'));
    } catch (e) { $('acct-msg').textContent = errText(e); }
  };

  // ---------- Nút tài khoản trên đầu trang ----------
  function updateHeader() {
    const btn = $('account-btn');
    if (!btn) return;
    btn.classList.toggle('hidden', !acc.enabled);
    const label = $('account-btn-label');
    const icon = $('account-btn-icon');
    if (acc.user) {
      const name = window.accountName();
      label.textContent = name;
      icon.textContent = (name || '?').trim().charAt(0).toUpperCase();
      icon.className = 'w-6 h-6 rounded-full bg-amber-500 text-neutral-900 text-xs font-extrabold flex items-center justify-center';
    } else {
      label.textContent = t('acct.loginHeader');
      icon.innerHTML = '<i class="fa-solid fa-user"></i>';
      icon.className = 'w-6 h-6 rounded-full bg-[#333] text-neutral-300 text-xs flex items-center justify-center';
    }
  }

  // Đổi ngôn ngữ -> viết lại chữ do JS tạo
  window.accountRefresh = function () {
    if (!acc.enabled) return;
    updateHeader();
    if (!$('auth-modal').classList.contains('hidden')) renderAuth();
    if (!$('account-modal').classList.contains('hidden')) renderAccountPanel();
  };

  // ---------- Khởi động ----------
  function init() {
    if (!cfg || typeof firebase === 'undefined') { updateHeader(); return; }
    try {
      firebase.initializeApp(cfg);
      acc.auth = firebase.auth();
      acc.db = firebase.firestore();
      if (sandboxed) acc.auth.setPersistence(firebase.auth.Auth.Persistence.NONE).catch(() => {});
      acc.enabled = true;
    } catch (e) {
      console.warn('Không khởi động được Firebase', e);
      updateHeader();
      return;
    }
    renderAuth();
    let first = true;
    acc.auth.onAuthStateChanged(async (user) => {
      acc.user = user;
      if (user) await loadProfile(); else acc.profile = null;
      if (user && window.rankOnProfile) window.rankOnProfile(acc.profile);
      updateHeader();
      if (typeof updatePlayerLabels === 'function' && window.__gameReady) updatePlayerLabels();
      if (first) {
        first = false;
        // Lần đầu vào (chưa đăng nhập, chưa chọn chơi khách) -> hiện màn hình chào; mở link mời phòng thì bỏ qua
        const fromInvite = /[?&]room=/.test(location.search);
        if (!user && !store.get('covua3d-welcome-done') && !fromInvite) window.openAuth('register');
      }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
