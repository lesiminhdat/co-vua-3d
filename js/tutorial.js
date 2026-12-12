// HƯỚNG DẪN CHƠI CHO NGƯỜI MỚI
// - Tab "Cách đi quân": mỗi bài có bàn cờ minh họa, bấm chấm xanh để thử đi quân.
// - Tab "Khai cuộc": các khai cuộc phổ biến, tua từng nước ⏮ ◀ ▶ ⏭.
// Chữ lấy từ i18n (khóa tut.*), nên đổi ngôn ngữ là bài học đổi theo.
(function () {
  // Bài học cách đi quân: fen = thế cờ minh họa, focus = ô của quân chính (tự hiện nước đi)
  const LESSONS = [
    { key: 'goal', fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1' },
    { key: 'king', fen: '8/8/8/8/3K4/8/8/7k w - - 0 1', focus: 'd4' },
    { key: 'queen', fen: '8/8/8/8/3Q4/8/8/k6K w - - 0 1', focus: 'd4' },
    { key: 'rook', fen: '8/8/8/8/3R4/8/8/k6K w - - 0 1', focus: 'd4' },
    { key: 'bishop', fen: '8/8/8/8/3B4/8/8/k6K w - - 0 1', focus: 'd4' },
    { key: 'knight', fen: '8/8/8/8/3N4/8/8/k6K w - - 0 1', focus: 'd4' },
    { key: 'pawn', fen: '7k/8/8/8/2p1p3/8/3P4/7K w - - 0 1', focus: 'd2' },
    { key: 'castling', fen: 'r3k2r/pppppppp/8/8/8/8/PPPPPPPP/R3K2R w KQkq - 0 1', focus: 'e1' },
    { key: 'enpassant', fen: 'k7/8/8/3pP3/8/8/8/7K w - d6 0 1', focus: 'e5' },
    { key: 'promotion', fen: 'k7/4P3/8/8/8/8/8/7K w - - 0 1', focus: 'e7' },
    { key: 'check', fen: '3R2k1/5ppp/8/8/8/8/5PPP/6K1 b - - 0 1' },
    { key: 'value', fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1' }
  ];

  // Khai cuộc: nước đi theo ký hiệu chuẩn (giống nhau ở mọi ngôn ngữ)
  const OPENINGS = [
    { key: 'italian', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5'] },
    { key: 'ruy', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Ba4', 'Nf6'] },
    { key: 'sicilian', moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3'] },
    { key: 'french', moves: ['e4', 'e6', 'd4', 'd5', 'Nc3', 'Nf6'] },
    { key: 'caro', moves: ['e4', 'c6', 'd4', 'd5', 'Nc3', 'dxe4', 'Nxe4', 'Bf5'] },
    { key: 'alien', moves: ['e4', 'c6', 'd4', 'd5', 'Nc3', 'dxe4', 'Nxe4', 'Nf6', 'Ng5', 'h6', 'Nxf7', 'Kxf7'] },
    { key: 'scandinavian', moves: ['e4', 'd5', 'exd5', 'Qxd5', 'Nc3', 'Qa5'] },
    { key: 'qgd', moves: ['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6', 'Bg5', 'Be7'] },
    { key: 'kid', moves: ['d4', 'Nf6', 'c4', 'g6', 'Nc3', 'Bg7', 'e4', 'd6', 'Nf3', 'O-O'] },
    { key: 'london', moves: ['d4', 'd5', 'Bf4', 'Nf6', 'e3', 'e6', 'Nf3', 'c5', 'c3'] },
    { key: 'english', moves: ['c4', 'e5', 'Nc3', 'Nf6', 'g3', 'd5', 'cxd5', 'Nxd5', 'Bg2'] }
  ];

  const state = { tab: 'moves', lesson: 0, opening: 0, ply: 0, board: null, selected: null, last: null };

  function esc(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }

  // Vẽ bàn cờ nhỏ (dùng lại kiểu ô & quân 3D của bàn chính)
  function drawBoard(game, opts) {
    const el = document.getElementById('tut-board');
    const files = 'abcdefgh', ranks = '87654321';
    const dots = new Set((opts.moves || []).map(m => m.to));
    let checkSq = null;
    if (game.in_check()) {
      game.board().forEach((row, r) => row.forEach((p, c) => { if (p && p.type === 'k' && p.color === game.turn()) checkSq = files[c] + ranks[r]; }));
    }
    let html = '';
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const sq = files[c] + ranks[r];
        const light = (r + c) % 2 === 0;
        const p = game.get(sq);
        const cls = ['square', light ? 'light' : 'dark'];
        if (opts.selected === sq) cls.push('selected');
        if (opts.last && (opts.last.from === sq || opts.last.to === sq)) cls.push(light ? 'last-move-light' : 'last-move-dark');
        if (checkSq === sq) cls.push('in-check');
        html += `<div class="${cls.join(' ')}" data-tut-sq="${sq}">`;
        if (c === 0) html += `<span class="coord-rank">${ranks[r]}</span>`;
        if (r === 7) html += `<span class="coord-file">${files[c]}</span>`;
        if (p) html += `<div class="piece-wrapper">${PIECE_SVGS[p.color + p.type.toUpperCase()]}</div>`;
        if (dots.has(sq)) html += `<div class="${p ? 'capture-ring' : 'move-dot'}"></div>`;
        html += '</div>';
      }
    }
    el.innerHTML = html;
  }

  // ---- Tab "Cách đi quân" ----
  function lessonGame() {
    const L = LESSONS[state.lesson];
    if (!state.board) {
      state.board = new Chess(L.fen);
      state.selected = L.focus || null;
      state.last = null;
    }
    return state.board;
  }

  function renderLesson() {
    const L = LESSONS[state.lesson];
    const g = lessonGame();
    const moves = state.selected ? g.moves({ square: state.selected, verbose: true }) : [];
    drawBoard(g, { moves, selected: state.selected, last: state.last });
    document.getElementById('tut-lesson-title').textContent = `${state.lesson + 1}. ${t(`tut.${L.key}.title`)}`;
    document.getElementById('tut-lesson-desc').innerHTML = t(`tut.${L.key}.desc`);
    document.getElementById('tut-hint').textContent = L.focus ? t('tut.tryIt') : '';
    document.getElementById('tut-lesson-count').textContent = `${state.lesson + 1}/${LESSONS.length}`;
    document.getElementById('tut-lesson-prev').disabled = state.lesson === 0;
    document.getElementById('tut-lesson-next').disabled = state.lesson === LESSONS.length - 1;
    document.getElementById('tut-lesson-list').innerHTML = LESSONS.map((l, i) =>
      `<button onclick="tutorialGotoLesson(${i})" class="px-2.5 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap ${i === state.lesson ? 'bg-amber-500 text-neutral-900' : 'bg-[#2a2a2a] text-neutral-300 hover:bg-[#383838]'}">${esc(t(`tut.${l.key}.title`))}</button>`).join('');
  }

  // Bấm ô trên bàn minh họa: chọn quân / đi thử. Sau mỗi nước, trả lượt về bên vừa đi để thử tiếp.
  function onLessonClick(sq) {
    const g = lessonGame();
    if (state.selected) {
      const mv = g.moves({ square: state.selected, verbose: true }).find(m => m.to === sq);
      if (mv) {
        const res = g.move({ from: mv.from, to: mv.to, promotion: 'q' });
        state.last = { from: res.from, to: res.to };
        // Giữ lượt cho bên đang học để bấm tiếp quân đó
        const parts = g.fen().split(' ');
        parts[1] = res.color; parts[3] = '-';
        const next = new Chess(parts.join(' '));
        state.board = next.fen() ? next : g;
        state.selected = res.to;
        if (typeof playSound === 'function') playSound(res.captured ? 'capture' : res.flags.includes('k') || res.flags.includes('q') ? 'castle' : 'move');
        renderLesson();
        return;
      }
    }
    const p = g.get(sq);
    state.selected = p && p.color === g.turn() ? sq : null;
    renderLesson();
  }

  // ---- Tab "Khai cuộc" ----
  function renderOpening() {
    const O = OPENINGS[state.opening];
    const g = new Chess();
    let last = null;
    for (let i = 0; i < state.ply; i++) { const r = g.move(O.moves[i]); last = { from: r.from, to: r.to }; }
    drawBoard(g, { last });
    document.getElementById('tut-op-name').textContent = t(`tut.op.${O.key}.name`);
    document.getElementById('tut-op-desc').textContent = t(`tut.op.${O.key}.desc`);
    document.getElementById('tut-op-ideas').textContent = t(`tut.op.${O.key}.ideas`);
    document.getElementById('tut-op-count').textContent = t('tut.moveOf', { n: state.ply, total: O.moves.length });
    // Danh sách nước: 1. e4 e5 2. Nf3 ...
    let moves = '';
    O.moves.forEach((m, i) => {
      if (i % 2 === 0) moves += `<span class="text-neutral-500 ml-1">${i / 2 + 1}.</span>`;
      moves += `<button onclick="tutorialGotoPly(${i + 1})" class="px-1 rounded ${i + 1 === state.ply ? 'bg-amber-500 text-neutral-900 font-bold' : 'hover:bg-white/10 text-neutral-200'}">${m}</button>`;
    });
    document.getElementById('tut-op-moves').innerHTML = moves;
    document.getElementById('tut-op-list').innerHTML = OPENINGS.map((o, i) =>
      `<button onclick="tutorialGotoOpening(${i})" class="px-2.5 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap ${i === state.opening ? 'bg-amber-500 text-neutral-900' : 'bg-[#2a2a2a] text-neutral-300 hover:bg-[#383838]'}">${esc(t(`tut.op.${o.key}.name`))}</button>`).join('');
  }

  function render() {
    document.getElementById('tut-pane-moves').classList.toggle('hidden', state.tab !== 'moves');
    document.getElementById('tut-pane-openings').classList.toggle('hidden', state.tab !== 'openings');
    ['moves', 'openings'].forEach(tab => {
      document.getElementById(`tut-tab-${tab}`).className = tab === state.tab
        ? 'flex-1 py-2 rounded-lg text-sm font-extrabold bg-white text-neutral-900'
        : 'flex-1 py-2 rounded-lg text-sm font-semibold bg-[#2a2a2a] text-neutral-300 hover:bg-[#353535]';
    });
    if (state.tab === 'moves') renderLesson(); else renderOpening();
  }

  // ---- Hàm gọi từ HTML ----
  window.openTutorial = function (tab) {
    if (tab) state.tab = tab;
    document.getElementById('tutorial-modal').classList.remove('hidden');
    render();
  };
  window.closeTutorial = function () { document.getElementById('tutorial-modal').classList.add('hidden'); };
  window.tutorialTab = function (tab) { state.tab = tab; render(); };
  window.tutorialGotoLesson = function (i) {
    state.lesson = Math.max(0, Math.min(LESSONS.length - 1, i));
    state.board = null;
    render();
    const btn = document.querySelectorAll('#tut-lesson-list button')[state.lesson];
    if (btn) btn.scrollIntoView({ block: 'nearest', inline: 'center' });
  };
  window.tutorialStepLesson = function (d) { window.tutorialGotoLesson(state.lesson + d); };
  window.tutorialResetLesson = function () { state.board = null; render(); };
  window.tutorialGotoOpening = function (i) { state.opening = i; state.ply = OPENINGS[i].moves.length; render(); };
  window.tutorialGotoPly = function (p) { state.ply = Math.max(0, Math.min(OPENINGS[state.opening].moves.length, p)); render(); };
  window.tutorialStep = function (d) { window.tutorialGotoPly(d === Infinity ? 99 : state.ply + d); };
  // Đổi ngôn ngữ khi đang mở hướng dẫn -> vẽ lại chữ
  window.tutorialRefresh = function () { if (!document.getElementById('tutorial-modal').classList.contains('hidden')) render(); };

  document.addEventListener('click', (e) => {
    const sqEl = e.target.closest && e.target.closest('[data-tut-sq]');
    if (!sqEl) return;
    if (state.tab === 'moves') onLessonClick(sqEl.dataset.tutSq);
  });
  document.addEventListener('keydown', (e) => {
    if (document.getElementById('tutorial-modal').classList.contains('hidden')) return;
    if (e.key === 'Escape') window.closeTutorial();
    if (state.tab === 'openings') {
      if (e.key === 'ArrowRight') window.tutorialStep(1);
      if (e.key === 'ArrowLeft') window.tutorialStep(-1);
    } else {
      if (e.key === 'ArrowRight') window.tutorialGotoLesson(state.lesson + 1);
      if (e.key === 'ArrowLeft') window.tutorialGotoLesson(state.lesson - 1);
    }
  });

  state.ply = OPENINGS[0].moves.length;
})();
