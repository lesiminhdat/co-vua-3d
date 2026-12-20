// XẾP HẠNG (RANK): 2 bảng Elo riêng – Đấu Rank với máy và Đấu Rank với người (ghép trận online theo Elo).
// Elo lưu trên máy; đăng nhập thì đồng bộ lên tài khoản (Firestore users/{uid}.rank).
(function () {
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
    del(k) { try { localStorage.removeItem(k); } catch (e) {} }
  };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const $ = (id) => document.getElementById(id);

  // ---------- Bậc rank ----------
  const TIERS = [
    { key: 'amateur', min: 0, color: '#a8a29e', icon: 'fa-chess-pawn' },
    { key: 'semipro', min: 1000, color: '#d08b4f', icon: 'fa-chess-knight' },
    { key: 'pro', min: 1200, color: '#cbd5e1', icon: 'fa-chess-bishop' },
    { key: 'master', min: 1400, color: '#2dd4bf', icon: 'fa-chess-rook' },
    { key: 'gm', min: 1600, color: '#60a5fa', icon: 'fa-chess-queen' },
    { key: 'sgm', min: 1800, color: '#c084fc', icon: 'fa-crown' },
    { key: 'king', min: 2000, color: '#facc15', icon: 'fa-chess-king' }
  ];
  const DIVS = ['III', 'II', 'I'];
  function rankInfo(elo) {
    let i = TIERS.length - 1;
    while (i > 0 && elo < TIERS[i].min) i--;
    const tier = TIERS[i], next = TIERS[i + 1];
    const name = t('rank.tier.' + tier.key);
    if (!next || i === 0) {
      const nextAt = next ? next.min : null;
      return { tier, name, label: name, nextAt, nextLabel: next ? t('rank.tier.' + next.key) + ' III' : null,
        progress: next ? Math.max(0, Math.min(1, elo / next.min)) : 1 };
    }
    const span = (next.min - tier.min) / 3;
    const d = Math.min(2, Math.floor((elo - tier.min) / span));
    const lo = tier.min + d * span, hi = lo + span;
    const nextLabel = d < 2 ? `${name} ${DIVS[d + 1]}` : `${t('rank.tier.' + next.key)}${i + 1 === TIERS.length - 1 ? '' : ' III'}`;
    return { tier, name, label: `${name} ${DIVS[d]}`, nextAt: Math.round(hi), nextLabel, progress: (elo - lo) / span };
  }
  function badge(elo, size = 44) {
    const r = rankInfo(elo), c = r.tier.color;
    return `<span class="rank-badge" style="width:${size}px;height:${size}px;font-size:${Math.round(size * 0.46)}px;color:${c};background:radial-gradient(circle at 35% 30%, ${c}55, ${c}14 70%);border-color:${c}99"><i class="fa-solid ${r.tier.icon}"></i></span>`;
  }

  // ---------- Điểm Elo ----------
  const START = 900;
  const fresh = () => ({ elo: START, games: 0, w: 0, l: 0, d: 0, peak: START });
  let R = { ai: fresh(), pvp: fresh() };
  try { const s = JSON.parse(store.get('chessmate-rank') || '{}'); if (s.ai) R.ai = Object.assign(fresh(), s.ai); if (s.pvp) R.pvp = Object.assign(fresh(), s.pvp); } catch (e) {}

  window.__xmasSkinWasUnlocked = R.ai.peak >= 1400;
  window.__kingWas_ai = R.ai.peak >= 2000; window.__kingWas_pvp = R.pvp.peak >= 2000;
  window.rankPeak = (kind) => R[kind].peak;
  function userDoc() { const a = window.ACCOUNT; return a && a.user && a.db ? a.db.collection('users').doc(a.user.uid) : null; }
  function save() {
    store.set('chessmate-rank', JSON.stringify(R));
    const d = userDoc();
    if (d) d.set({ rank: R }, { merge: true }).catch(e => console.warn('Không lưu được rank', e));
  }
  // Đăng nhập: lấy bản có nhiều ván hơn (giữa máy này và tài khoản)
  window.rankOnProfile = function (profile) {
    const remote = profile && profile.rank;
    let changed = false;
    if (remote) ['ai', 'pvp'].forEach(k => {
      const r = remote[k];
      if (r && (r.games > R[k].games || (r.games === R[k].games && r.elo > R[k].elo))) { R[k] = Object.assign(fresh(), r); changed = true; }
    });
    store.set('chessmate-rank', JSON.stringify(R));
    if (!remote || !changed) { const d = userDoc(); if (d && (R.ai.games || R.pvp.games)) d.set({ rank: R }, { merge: true }).catch(() => {}); }
    refresh();
  };

  const kFactor = (r) => r.games < 15 ? 40 : r.elo < 2000 ? 24 : 16;
  const expected = (a, b) => 1 / (1 + Math.pow(10, (b - a) / 400));
  // Sự kiện Giáng sinh: thắng được x2 Elo (thua/hòa tính như thường)
  const winMult = () => (window.XMAS ? XMAS.eloMultiplier() : 1);
  const deltaFor = (r, opp, score) => { const d = Math.round(kFactor(r) * (score - expected(r.elo, opp))); return score === 1 ? d * winMult() : d; };
  function applyResult(kind, oppElo, score) {
    const r = R[kind];
    const before = r.elo, rankBefore = rankInfo(before).label;
    const d = deltaFor(r, oppElo, score);
    r.elo = Math.max(100, r.elo + d);
    r.games++; if (score === 1) r.w++; else if (score === 0) r.l++; else r.d++;
    r.peak = Math.max(r.peak, r.elo);
    const unlockXmas = kind === 'ai' && r.peak >= 1400 && !window.__xmasSkinWasUnlocked;
    const king = r.peak >= 2000 && !window['__kingWas_' + kind];
    if (r.peak >= 2000) window['__kingWas_' + kind] = true;
    if (r.peak >= 1400) window.__xmasSkinWasUnlocked = true;
    const unlockSanta = kind === 'ai' && r.peak >= 1500 && !window.__santaOutfitWasUnlocked;
    if (r.peak >= 1500) window.__santaOutfitWasUnlocked = true;
    save();
    const rankAfter = rankInfo(r.elo).label;
    return { king, unlockXmas, unlockSanta, before, after: r.elo, d: r.elo - before, rankBefore, rankAfter, up: rankAfter !== rankBefore && r.elo > before, down: rankAfter !== rankBefore && r.elo < before };
  }
  const sign = (n) => (n > 0 ? '+' : n < 0 ? '−' : '±') + Math.abs(n);

  // ---------- Ván rank đang chơi ----------
  let RG = null;        // { kind: 'ai'|'pvp', level, oppElo, oppName, oppId, room, recorded, result }
  let starting = false; // đang dựng ván rank (không chặn các lệnh reset nội bộ)
  window.RANKED = { get active() { return RG; } };

  // Thoát app giữa ván rank = thua (chống tắt app để né thua)
  function markLive() { if (RG && !RG.recorded) store.set('chessmate-rank-live', JSON.stringify({ kind: RG.kind, oppElo: RG.oppElo })); }
  function clearLive() { store.del('chessmate-rank-live'); }
  (function settleAbandoned() {
    let live = null; try { live = JSON.parse(store.get('chessmate-rank-live') || 'null'); } catch (e) {}
    if (live && R[live.kind]) { applyResult(live.kind, live.oppElo, 0); clearLive(); window.__rankAbandonNote = true; }
  })();

  const myColor = () => (RG && RG.kind === 'pvp' ? online.myColor : playerSide);
  // Ván rank tính là đã bắt đầu khi mình đã đi ít nhất 1 nước (online: ngay khi ghép trận)
  const inProgress = () => RG && !RG.recorded && !game.game_over() && (RG.kind === 'pvp' || game.history().length >= (playerSide === 'w' ? 1 : 2));

  function record(score, reasonKey) {
    if (!RG || RG.recorded) return null;
    RG.recorded = true;
    clearLive();
    RG.result = applyResult(RG.kind, RG.oppElo, score);
    RG.result.score = score; RG.result.reason = reasonKey;
    if ((RG.result.unlockXmas || RG.result.unlockSanta) && window.themesRefresh) themesRefresh();
    // Lần đầu đạt Vua cờ: lễ trao giải
    if (RG.result.king && window.playKingCeremony) { const elo = RG.result.after; setTimeout(() => playKingCeremony({ elo }), 1500); }
    renderBanner();
    return RG.result;
  }

  function resultHtml(res) {
    if (!res) return '';
    const col = res.d > 0 ? 'text-emerald-400' : res.d < 0 ? 'text-red-400' : 'text-neutral-300';
    const kindLabel = RG && RG.kind === 'pvp' ? t('rank.vsPlayers') : t('rank.vsAi');
    let html = `<div class="text-[11px] font-bold uppercase tracking-wider text-neutral-500 mb-1">${t('rank.title')} • ${esc(kindLabel)}</div>
      <div class="flex items-center justify-center gap-3">${badge(res.after, 40)}
        <div class="text-start"><div class="text-sm font-extrabold text-white">${esc(res.rankAfter)}</div>
        <div class="text-sm font-bold"><span class="text-neutral-400">Elo ${res.before} → ${res.after}</span> <span class="${col}">(${sign(res.d)})</span></div></div></div>`;
    if (res.score === 1 && winMult() > 1) html += `<div class="mt-2 text-xs font-extrabold text-red-300">🎄 ${t('xmas.bonusApplied')}</div>`;
    if (res.up) html += `<div class="mt-2 text-sm font-extrabold text-amber-300"><i class="fa-solid fa-arrow-trend-up"></i> ${t('rank.promoted', { rank: res.rankAfter })}</div>`;
    if (res.unlockXmas) html += `<div class="mt-2 text-sm font-extrabold text-emerald-300">🎁 ${t('xmas.skinUnlocked')}</div>`;
    if (res.unlockSanta) html += `<div class="mt-2 text-sm font-extrabold text-rose-300">🎅 ${t('outfit.unlocked')}</div>`;
    if (res.down) html += `<div class="mt-2 text-xs font-bold text-red-300">${t('rank.demoted', { rank: res.rankAfter })}</div>`;
    return html;
  }

  function showOverModal(titleKey, descKey, icon) {
    const m = $('gameover-modal'); if (!m) return;
    $('gameover-title').textContent = t(titleKey);
    $('gameover-desc').textContent = t(descKey);
    $('gameover-icon').innerHTML = icon;
    m.classList.remove('hidden');
    fillOverModal();
  }
  function fillOverModal() {
    const box = $('gameover-rank'); if (!box) return;
    if (!RG || !RG.result) { box.classList.add('hidden'); box.innerHTML = ''; return; }
    box.innerHTML = resultHtml(RG.result) + `<button onclick="rankAgain()" class="mt-3 w-full py-2.5 bg-gradient-to-r from-amber-500 to-orange-500 text-neutral-900 font-extrabold rounded-lg shadow flex items-center justify-center gap-2"><i class="fa-solid fa-trophy"></i> ${t('rank.again')}</button>`;
    box.classList.remove('hidden');
  }

  // Rời ván rank (hỏi trước nếu đang dở → tính thua)
  function leaveRanked() {
    if (!RG) return true;
    if (inProgress()) {
      if (!confirm(t('rank.abandonConfirm'))) return false;
      record(0, 'abandon');
      if (RG.kind === 'pvp') publishRoom('resign', {});
    }
    const wasPvp = RG.kind === 'pvp';
    RG = null; clearLive();
    renderBanner();
    if (wasPvp && online.room) onlineLeaveRoom(true);
    return true;
  }

  window.rankResign = function () {
    if (!RG || RG.recorded) return;
    if (!confirm(t('rank.resignConfirm'))) return;
    record(0, 'resign');
    if (RG.kind === 'pvp') publishRoom('resign', {});
    showOverModal('rank.resigned', 'rank.resignedDesc', '<i class="fa-solid fa-flag text-red-400"></i>');
  };
  window.rankClaimWin = function () {
    if (!RG || RG.recorded || RG.kind !== 'pvp') return;
    record(1, 'left');
    showOverModal('rank.oppLeft', 'rank.oppLeftDesc', '<i class="fa-solid fa-trophy text-yellow-400"></i>');
  };
  window.rankAgain = function () {
    const prev = RG;
    if (prev && prev.kind === 'ai') { RG = null; startAI(prev.level); return; }
    RG = null; if (online.room) onlineLeaveRoom(true);
    showView('rank'); findMatch();
  };

  // ---------- Bọc các hàm của trò chơi ----------
  const orig = {};
  ['resetGame', 'setGameMode', 'setDifficulty', 'setSide', 'undoMove', 'updatePlayerLabels', 'updateUI'].forEach(n => orig[n] = window[n]);

  window.resetGame = function () {
    if (RG && !starting) {
      if (RG.recorded) { const wasPvp = RG.kind === 'pvp'; RG = null; renderBanner(); if (wasPvp && online.room) onlineLeaveRoom(true); return orig.resetGame(true); }
      if (!leaveRanked()) return;
    }
    return orig.resetGame.apply(this, arguments);
  };
  window.setGameMode = function (mode) {
    if (RG && !starting && !leaveRanked()) return;
    return orig.setGameMode.apply(this, arguments);
  };
  const locked = () => { if (RG && !starting && RG.kind === 'ai' && !RG.recorded) { flash(t('rank.locked')); return true; } return false; };
  window.setDifficulty = function () { if (locked()) return; return orig.setDifficulty.apply(this, arguments); };
  window.setSide = function () { if (locked()) return; return orig.setSide.apply(this, arguments); };
  window.undoMove = function () { if (RG && !RG.recorded) { flash(t('rank.noUndo')); return; } return orig.undoMove.apply(this, arguments); };

  window.updatePlayerLabels = function () {
    const r = orig.updatePlayerLabels.apply(this, arguments);
    if (RG) {
      const me = myColor();
      const bottomIsMe = boardOrientation === (me || 'w');
      const mine = R[RG.kind].elo;
      const set = (el, elo) => { if (!el) return; const c = rankInfo(elo).tier.color; el.textContent = 'Elo ' + elo; el.className = 'flex-none text-[11px] font-bold px-2 py-0.5 rounded border'; el.style.color = c; el.style.borderColor = c + '88'; el.style.background = c + '1a'; };
      set(bottomIsMe ? $('bottom-elo') : $('top-elo'), mine);
      if (RG.kind === 'pvp') set(bottomIsMe ? $('top-elo') : $('bottom-elo'), RG.oppElo);
    } else ['top-elo', 'bottom-elo'].forEach(id => { const el = $(id); if (el) { el.style.color = el.style.borderColor = el.style.background = ''; } });
    return r;
  };

  window.updateUI = function () {
    const r = orig.updateUI.apply(this, arguments);
    if (RG && !RG.recorded) {
      ['btn-undo', 'focus-undo'].forEach(id => { const b = $(id); if (b) b.disabled = true; });
      if (inProgress()) markLive();
      if (game.game_over() && !reviewGame) {
        const me = myColor();
        const score = game.in_checkmate() ? (game.turn() === me ? 0 : 1) : 0.5;
        record(score, 'board');
        fillOverModal();
      }
    } else if (!RG || !RG.result) { const box = $('gameover-rank'); if (box) box.classList.add('hidden'); }
    return r;
  };

  // ---------- Đấu Rank với máy ----------
  function startAI(level) {
    if (RG && !leaveRanked()) return;
    stopSearch();
    const cfg = STOCKFRIDGE_LEVELS[level];
    starting = true;
    try {
      showView('game');
      if (gameMode !== 'ai') orig.setGameMode('ai');
      orig.setDifficulty(level);
      RG = { kind: 'ai', level, oppElo: cfg.elo, recorded: false };
      const keep = sideChoice;
      sideChoice = 'random';                 // rank: màu quân ngẫu nhiên cho công bằng
      orig.resetGame(true);
      sideChoice = keep;
      if (typeof updateSideButtons === 'function') updateSideButtons();
    } finally { starting = false; }
    renderBanner(); updatePlayerLabels(); updateUI();
  }
  window.rankStartAI = startAI;

  // ---------- Đấu Rank với người: ghép trận qua MQTT ----------
  const LOBBY = 'chessmate/v1/rank/lobby';
  const INBOX = (id) => 'chessmate/v1/rank/to/' + id;
  let mm = null;
  const searchWindow = (startedAt) => Math.min(800, 100 + Math.floor((Date.now() - startedAt) / 1000) * 15);

  function findMatch() {
    if (typeof mqtt === 'undefined') { alert(t('online.errLib')); return; }
    if (RG && !leaveRanked()) return;
    if (mm) return;
    mm = { startedAt: Date.now(), seen: new Map(), pending: null, client: null, status: 'connecting' };
    const brokers = (typeof ONLINE_BROKERS !== 'undefined' && ONLINE_BROKERS) || ['wss://broker.emqx.io:8084/mqtt'];
    let idx = 0;
    const tryBroker = () => {
      if (!mm) return;
      if (idx >= brokers.length) { mm.status = 'error'; renderRank(); return; }
      const client = mqtt.connect(brokers[idx++], { clientId: 'cmr_' + online.myId + '_' + Math.random().toString(36).slice(2, 6), clean: true, keepalive: 30, reconnectPeriod: 3000, connectTimeout: 7000 });
      let opened = false;
      const fail = setTimeout(() => { if (!opened) { client.end(true); tryBroker(); } }, 8000);
      client.on('connect', () => {
        if (!mm) { client.end(true); return; }
        if (!opened) { opened = true; clearTimeout(fail); mm.client = client; }
        mm.status = 'searching';
        client.subscribe(LOBBY, { qos: 0 });
        client.subscribe(INBOX(online.myId), { qos: 1 });
        renderRank();
      });
      client.on('message', onLobbyMsg);
    };
    tryBroker();
    mm.timer = setInterval(searchTick, 1000);
    renderRank();
  }
  function stopSearch() {
    if (!mm) return;
    clearInterval(mm.timer);
    if (mm.client) { try { mm.client.end(true); } catch (e) {} }
    mm = null;
    renderRank();
  }
  window.rankFindMatch = findMatch;
  window.rankCancelSearch = stopSearch;

  function onLobbyMsg(topic, payload) {
    if (!mm) return;
    let msg; try { msg = JSON.parse(payload.toString()); } catch (e) { return; }
    if (!msg || msg.id === online.myId) return;
    if (topic === LOBBY) { mm.seen.set(msg.id, Object.assign(msg, { at: Date.now() })); return; }
    if (topic !== INBOX(online.myId)) return;
    if (msg.type === 'invite' && !mm.pending && mm.status === 'searching') {
      mm.client.publish(INBOX(msg.id), JSON.stringify({ type: 'accept', id: online.myId, room: msg.room }), { qos: 1 });
      begin(msg.room, msg.color === 'w' ? 'b' : 'w', { id: msg.id, elo: msg.elo, name: msg.name });
    } else if (msg.type === 'accept' && mm.pending && msg.room === mm.pending.room) {
      const p = mm.pending;
      begin(p.room, p.color, { id: p.to, elo: p.elo, name: p.name });
    }
  }
  function searchTick() {
    if (!mm) return;
    if (mm.status === 'searching' && mm.client && mm.client.connected) {
      const myName = (window.accountName && accountName()) || '';
      mm.client.publish(LOBBY, JSON.stringify({ id: online.myId, elo: R.pvp.elo, name: myName, win: searchWindow(mm.startedAt), t: Date.now() }));
      const now = Date.now();
      for (const [id, s] of mm.seen) if (now - s.at > 4500) mm.seen.delete(id);
      if (mm.pending && now - mm.pending.at > 4000) mm.pending = null;
      if (!mm.pending) {
        // Người có mã nhỏ hơn mời; khoảng Elo chấp nhận nới dần theo thời gian chờ
        let best = null;
        const myWin = searchWindow(mm.startedAt);
        for (const s of mm.seen.values()) {
          if (!(online.myId < s.id)) continue;
          const diff = Math.abs(s.elo - R.pvp.elo);
          if (diff > Math.min(myWin, s.win || 100)) continue;
          if (!best || diff < best.diff) best = { s, diff };
        }
        if (best) {
          const room = onlineRandomCode();
          const color = Math.random() < 0.5 ? 'w' : 'b';
          mm.pending = { to: best.s.id, room, color, elo: best.s.elo, name: best.s.name, at: now };
          mm.client.publish(INBOX(best.s.id), JSON.stringify({ type: 'invite', id: online.myId, room, color, elo: R.pvp.elo, name: myName }), { qos: 1 });
        }
      }
    }
    const st = $('rank-search-status');
    if (st) st.innerHTML = searchStatusHtml();
  }
  function searchStatusHtml() {
    if (!mm) return '';
    if (mm.status === 'error') return `<span class="text-red-300">${t('online.errServer')}</span>`;
    if (mm.status === 'connecting') return `<i class="fa-solid fa-circle-notch fa-spin"></i> ${t('rank.connecting')}`;
    const sec = Math.floor((Date.now() - mm.startedAt) / 1000);
    const time = `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
    return `<i class="fa-solid fa-circle-notch fa-spin"></i> ${t('rank.searching', { time, range: searchWindow(mm.startedAt), n: mm.seen.size })}`;
  }

  function begin(room, color, opp) {
    stopSearch();
    playMatchFound();
    starting = true;
    try {
      showView('game');
      if (gameMode !== 'online') orig.setGameMode('online');
      else if (online.room) onlineLeaveRoom(true);
      RG = { kind: 'pvp', oppElo: Number(opp.elo) || START, oppName: String(opp.name || '').slice(0, 30), oppId: opp.id, room, recorded: false };
      online.myColor = color;
      online.players = color === 'w' ? { w: online.myId, b: opp.id } : { w: opp.id, b: online.myId };
      online.seq = 0;
      online.oppName = RG.oppName || null;
      online.opponentSeen = Date.now();
      orig.resetGame(true);
      boardOrientation = color;
    } finally { starting = false; }
    markLive();
    onlineConnect(() => {
      onlineSubscribe(room);
      online.client.on('message', onRoomMsg);
      if (color === 'w') onlinePublishState([]);
      updatePlayerLabels(); updateUI();
    });
    renderBanner(); updatePlayerLabels(); updateUI();
  }
  function publishRoom(kind, data) {
    if (!online.client || !online.room) return;
    try { online.client.publish(ONLINE_TOPIC(online.room) + '/' + kind, JSON.stringify(Object.assign({ id: online.myId, t: Date.now() }, data))); } catch (e) {}
  }
  function onRoomMsg(topic, payload) {
    if (!RG || RG.kind !== 'pvp' || !online.room || topic !== ONLINE_TOPIC(online.room) + '/resign') return;
    let msg; try { msg = JSON.parse(payload.toString()); } catch (e) { return; }
    if (!msg || msg.id === online.myId || msg.id !== RG.oppId || RG.recorded) return;
    record(1, 'oppResign');
    showOverModal('rank.oppResigned', 'rank.oppResignedDesc', '<i class="fa-solid fa-trophy text-yellow-400"></i>');
  }
  // Đối thủ mất kết nối lâu → cho phép nhận thắng
  setInterval(() => { if (RG && RG.kind === 'pvp' && !RG.recorded) renderBanner(); }, 5000);

  function playMatchFound() {
    try {
      const ctx = window.getAudioContext && getAudioContext(); if (!ctx) return;
      [659.25, 880].forEach((f, i) => { const o = ctx.createOscillator(), g = ctx.createGain(), s = ctx.currentTime + i * 0.12; o.frequency.value = f; g.gain.setValueAtTime(0.0001, s); g.gain.exponentialRampToValueAtTime(0.15, s + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, s + 0.4); o.connect(g); g.connect(ctx.destination); o.start(s); o.stop(s + 0.45); });
    } catch (e) {}
  }
  function flash(text) {
    let el = $('rank-toast');
    if (!el) { el = document.createElement('div'); el.id = 'rank-toast'; el.className = 'fixed left-1/2 -translate-x-1/2 bottom-24 z-[99999] bg-neutral-900 border border-amber-500/50 text-amber-200 text-sm font-bold px-4 py-2 rounded-xl shadow-2xl pointer-events-none transition-opacity'; document.body.appendChild(el); }
    el.textContent = text; el.style.opacity = '1';
    clearTimeout(flash.t); flash.t = setTimeout(() => { el.style.opacity = '0'; }, 2200);
  }

  // ---------- Thanh "Đấu Rank" trên bàn cờ ----------
  function renderBanner() {
    const el = $('rank-banner'); if (!el) return;
    if (!RG) { el.classList.add('hidden'); el.innerHTML = ''; return; }
    const mine = R[RG.kind];
    const title = RG.kind === 'ai' ? `${t('rank.vsAi')} • ${t('ai.levelName', { n: RG.level })}` : `${t('rank.vsPlayers')}${RG.oppName ? ' • ' + esc(RG.oppName) : ''}`;
    let right;
    if (RG.recorded) {
      const res = RG.result, col = res.d > 0 ? 'text-emerald-400' : res.d < 0 ? 'text-red-400' : 'text-neutral-300';
      right = `<span class="text-sm font-extrabold ${col}">${sign(res.d)}</span><button onclick="rankAgain()" class="rank-btn rank-btn-gold"><i class="fa-solid fa-rotate-right"></i> ${t('rank.againShort')}</button>`;
    } else {
      const away = RG.kind === 'pvp' && online.opponentSeen && Date.now() - online.opponentSeen > 45000;
      right = (away ? `<button onclick="rankClaimWin()" class="rank-btn rank-btn-gold">${t('rank.claimWin')}</button>` : '')
        + `<button onclick="rankResign()" class="rank-btn"><i class="fa-solid fa-flag"></i> ${t('rank.resign')}</button>`;
    }
    const stakes = RG.recorded ? '' : `<span class="text-emerald-400">${t('rank.winShort')} ${sign(deltaFor(mine, RG.oppElo, 1))}</span> · <span class="text-neutral-300">${t('rank.drawShort')} ${sign(deltaFor(mine, RG.oppElo, 0.5))}</span> · <span class="text-red-400">${t('rank.lossShort')} ${sign(deltaFor(mine, RG.oppElo, 0))}</span>`;
    el.innerHTML = `${badge(mine.elo, 34)}
      <div class="min-w-0 flex-1"><div class="text-[11px] font-extrabold uppercase tracking-wider text-amber-300 truncate"><i class="fa-solid fa-trophy"></i> ${t('rank.title')} • ${title}</div>
      <div class="text-[11px] font-bold truncate">${stakes || esc(rankInfo(mine.elo).label + ' • Elo ' + mine.elo)}</div></div>
      <div class="flex items-center gap-2 flex-none">${right}</div>`;
    el.classList.remove('hidden');
  }

  // ---------- Trang Xếp hạng ----------
  function rankBlock(r) {
    const info = rankInfo(r.elo), c = info.tier.color;
    const toNext = info.nextAt ? t('rank.toNext', { n: Math.max(1, info.nextAt - r.elo), rank: info.nextLabel }) : t('rank.top');
    return `<div class="flex items-center gap-4">
        ${badge(r.elo, 64)}
        <div class="min-w-0 flex-1">
          <div class="text-lg font-extrabold truncate" style="color:${c}">${esc(info.label)}</div>
          <div class="text-2xl font-black text-white leading-tight">${r.elo} <span class="text-xs font-bold text-neutral-500">ELO</span></div>
          <div class="h-1.5 rounded-full bg-neutral-800 mt-1.5 overflow-hidden"><div class="h-full rounded-full" style="width:${Math.round(info.progress * 100)}%;background:${c}"></div></div>
          <div class="text-[11px] text-neutral-400 mt-1 truncate">${esc(toNext)}</div>
        </div>
      </div>
      <div class="grid grid-cols-4 gap-2 mt-3 text-center">
        ${[['rank.wins', r.w, 'text-emerald-400'], ['rank.losses', r.l, 'text-red-400'], ['rank.draws', r.d, 'text-neutral-300'], ['rank.peak', r.peak, 'text-amber-300']]
          .map(([k, v, cls]) => `<div class="bg-[#161616] rounded-lg py-1.5"><div class="text-base font-extrabold ${cls}">${v}</div><div class="text-[10px] font-bold uppercase text-neutral-500">${t(k)}</div></div>`).join('')}
      </div>`;
  }

  function renderRank() {
    const box = $('rank-dynamic'); if (!box) return;
    const levels = [1, 2, 3, 4, 5].map(n => {
      const cfg = STOCKFRIDGE_LEVELS[n];
      const win = deltaFor(R.ai, cfg.elo, 1), loss = deltaFor(R.ai, cfg.elo, 0);
      return `<button onclick="rankStartAI(${n})" class="rank-level">
          <span class="w-9 h-9 rounded-lg bg-cyan-700/30 text-cyan-300 font-extrabold flex items-center justify-center flex-none">${n}</span>
          <span class="min-w-0 flex-1 text-start"><span class="block text-sm font-bold text-white">${t('ai.levelName', { n })} <span class="text-neutral-500 font-semibold">• Elo ${cfg.elo}</span></span>
          <span class="block text-xs font-bold"><span class="text-emerald-400">${t('rank.winShort')} ${sign(win)}</span> <span class="text-neutral-600">/</span> <span class="text-red-400">${t('rank.lossShort')} ${sign(loss)}</span></span></span>
          <span class="rank-btn rank-btn-gold flex-none"><i class="fa-solid fa-play"></i> ${t('rank.play')}</span>
        </button>`;
    }).join('');
    const acc = window.ACCOUNT;
    const loginTip = acc && acc.enabled && !acc.user ? `<button onclick="openAuth('login')" class="w-full mt-3 text-xs text-sky-300 font-semibold bg-sky-950/40 border border-sky-800/50 rounded-lg py-2 px-3"><i class="fa-solid fa-cloud-arrow-up"></i> ${t('rank.loginTip')}</button>` : '';
    const search = mm
      ? `<div class="mt-3 bg-[#161616] rounded-xl p-3 flex items-center gap-3"><div id="rank-search-status" class="flex-1 text-sm font-semibold text-emerald-300">${searchStatusHtml()}</div><button onclick="rankCancelSearch()" class="rank-btn">${t('rank.cancel')}</button></div>`
      : `<button onclick="rankFindMatch()" class="mt-3 w-full py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 text-neutral-900 font-extrabold text-base shadow-lg flex items-center justify-center gap-2 hover:brightness-110"><i class="fa-solid fa-magnifying-glass"></i> ${t('rank.find')}</button>`;
    const xmasNote = winMult() > 1 ? `<div class="xmas-card"><div class="xmas-lights" aria-hidden="true">${'<i></i>'.repeat(14)}</div><div class="relative flex items-center gap-3"><span class="text-3xl">🎄</span><div><div class="font-extrabold text-white">${t('xmas.rankTitle')}</div><div class="text-sm text-red-100/90 font-semibold">${t('xmas.rankDesc')}</div></div></div></div>` : '';
    const note = window.__rankAbandonNote ? `<div class="set-card !border-red-800/60 text-sm text-red-200"><i class="fa-solid fa-triangle-exclamation"></i> ${t('rank.abandonNote')}</div>` : '';
    box.innerHTML = `${xmasNote}${note}
      <section class="set-card">
        <h3 class="set-title"><i class="fa-solid fa-robot"></i> ${t('rank.vsAiTitle')}</h3>
        ${rankBlock(R.ai)}
        ${R.ai.peak >= 2000 ? `<button onclick="playKingCeremony({ elo: ${R.ai.peak} })" class="mt-3 w-full py-2.5 rounded-xl bg-gradient-to-r from-yellow-400 to-amber-600 text-neutral-900 font-extrabold shadow flex items-center justify-center gap-2"><i class="fa-solid fa-trophy"></i> ${t('ceremony.replay')}</button>` : ''}
        <p class="text-xs text-neutral-400 mt-3 mb-2">${t('rank.aiHint')}</p>
        <div class="space-y-2">${levels}</div>
        <p class="text-[11px] text-neutral-500 mt-2"><i class="fa-solid fa-circle-info"></i> ${t('rank.rules')}</p>
      </section>
      <section class="set-card">
        <h3 class="set-title"><i class="fa-solid fa-ranking-star"></i> ${t('rank.ladder')}</h3>
        <div class="grid grid-cols-3 sm:grid-cols-7 gap-2">
          ${TIERS.map((tr, i) => `<div class="bg-[#161616] rounded-xl p-2 flex flex-col items-center gap-1${i === TIERS.length - 1 ? ' col-span-3 sm:col-span-1' : ''}">${badge(Math.max(tr.min, 1), 36)}<div class="text-xs font-extrabold text-center" style="color:${tr.color}">${t('rank.tier.' + tr.key)}</div><div class="text-[10px] font-bold text-neutral-500">${tr.min ? tr.min + '+' : '< 1000'}</div></div>`).join('')}
        </div>
      </section>`;
  }
  window.renderRank = renderRank;
  function refresh() { renderRank(); renderBanner(); if (RG) updatePlayerLabels(); }
  window.rankRefresh = refresh;
  window.rankBadgeFor = (kind) => ({ html: badge(R[kind].elo, 22), label: rankInfo(R[kind].elo).label, elo: R[kind].elo });

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', refresh); else refresh();
})();
