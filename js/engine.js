// ENGINE CỜ VUA "STOCKFRIDGE" (viết riêng, không cần thư viện)
// - Bàn cờ 0x88, sinh nước đi nhanh, kiểm tra hợp lệ bằng "vua có bị chiếu sau khi đi không".
// - Tìm kiếm: negamax alpha-beta + đào sâu dần theo thời gian, quiescence (xét hết chuỗi ăn quân),
//   bảng ghi nhớ thế cờ (Zobrist + transposition table), killer/history, null-move, giảm sâu nước muộn.
// - Đánh giá: vật chất + bảng vị trí (trung cuộc/tàn cuộc), cặp Tượng, Tốt thông, Tốt chồng.
// ENGINE_MODULE(self) chạy được trong Web Worker (self = worker) hoặc trên luồng chính (self giả).
function ENGINE_MODULE(self) {
  'use strict';
  const EMPTY = 0, PAWN = 1, KNIGHT = 2, BISHOP = 3, ROOK = 4, QUEEN = 5, KING = 6;
  const WHITE = 0, BLACK = 8; // màu = bit 8 của mã quân
  const F_CAPTURE = 1, F_EP = 2, F_CASTLE = 4, F_DOUBLE = 8, F_PROMO = 16;
  const MATE = 100000, INF = 1000000;

  const N_DIRS = [-33, -31, -18, -14, 14, 18, 31, 33];
  const B_DIRS = [-17, -15, 15, 17];
  const R_DIRS = [-16, -1, 1, 16];
  const K_DIRS = [-17, -16, -15, -1, 1, 15, 16, 17];

  // ---------- Bảng vị trí (nhìn từ phía Trắng; hàng 0 = hàng 8) ----------
  const PST_MG = {
    1: [[0,0,0,0,0,0,0,0],[50,50,50,50,50,50,50,50],[10,10,20,30,30,20,10,10],[5,5,10,25,25,10,5,5],[0,0,0,20,20,0,0,0],[5,-5,-10,0,0,-10,-5,5],[5,10,10,-20,-20,10,10,5],[0,0,0,0,0,0,0,0]],
    2: [[-50,-40,-30,-30,-30,-30,-40,-50],[-40,-20,0,0,0,0,-20,-40],[-30,0,10,15,15,10,0,-30],[-30,5,15,20,20,15,5,-30],[-30,0,15,20,20,15,0,-30],[-30,5,10,15,15,10,5,-30],[-40,-20,0,5,5,0,-20,-40],[-50,-40,-30,-30,-30,-30,-40,-50]],
    3: [[-20,-10,-10,-10,-10,-10,-10,-20],[-10,0,0,0,0,0,0,-10],[-10,0,5,10,10,5,0,-10],[-10,5,5,10,10,5,5,-10],[-10,0,10,10,10,10,0,-10],[-10,10,10,10,10,10,10,-10],[-10,5,0,0,0,0,5,-10],[-20,-10,-10,-10,-10,-10,-10,-20]],
    4: [[0,0,0,0,0,0,0,0],[5,10,10,10,10,10,10,5],[-5,0,0,0,0,0,0,-5],[-5,0,0,0,0,0,0,-5],[-5,0,0,0,0,0,0,-5],[-5,0,0,0,0,0,0,-5],[-5,0,0,0,0,0,0,-5],[0,0,0,5,5,0,0,0]],
    5: [[-20,-10,-10,-5,-5,-10,-10,-20],[-10,0,0,0,0,0,0,-10],[-10,0,5,5,5,5,0,-10],[-5,0,5,5,5,5,0,-5],[0,0,5,5,5,5,0,-5],[-10,5,5,5,5,5,0,-10],[-10,0,5,0,0,0,0,-10],[-20,-10,-10,-5,-5,-10,-10,-20]],
    6: [[-30,-40,-40,-50,-50,-40,-40,-30],[-30,-40,-40,-50,-50,-40,-40,-30],[-30,-40,-40,-50,-50,-40,-40,-30],[-30,-40,-40,-50,-50,-40,-40,-30],[-20,-30,-30,-40,-40,-30,-30,-20],[-10,-20,-20,-20,-20,-20,-20,-10],[20,20,0,0,0,0,20,20],[20,30,10,0,0,10,30,20]]
  };
  const KING_EG = [[-50,-40,-30,-20,-20,-30,-40,-50],[-30,-20,-10,0,0,-10,-20,-30],[-30,-10,20,30,30,20,-10,-30],[-30,-10,30,40,40,30,-10,-30],[-30,-10,30,40,40,30,-10,-30],[-30,-10,20,30,30,20,-10,-30],[-30,-30,0,0,0,0,-30,-30],[-50,-30,-30,-30,-30,-30,-30,-50]];
  const PAWN_EG = [[0,0,0,0,0,0,0,0],[80,80,80,80,80,80,80,80],[50,50,50,50,50,50,50,50],[30,30,30,30,30,30,30,30],[15,15,15,15,15,15,15,15],[5,5,5,5,5,5,5,5],[0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0]];
  const VALUE = [0, 100, 320, 330, 500, 900, 0];
  const PHASE = [0, 0, 1, 1, 2, 4, 0];
  const PASSED_BONUS = [0, 120, 80, 50, 30, 15, 10, 0]; // theo hàng (0 = hàng 8) cho Tốt trắng

  // Bảng 0x88 -> giá trị PST (tính sẵn cho nhanh): [loại][màu 0/1][ô]
  const pstMg = [], pstEg = [];
  for (let p = 1; p <= 6; p++) {
    pstMg[p] = [new Int16Array(128), new Int16Array(128)];
    pstEg[p] = [new Int16Array(128), new Int16Array(128)];
    for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) {
      const sq = r * 16 + f;
      const mgW = PST_MG[p][r][f], mgB = PST_MG[p][7 - r][f];
      const egTab = p === KING ? KING_EG : p === PAWN ? null : PST_MG[p];
      const egW = p === PAWN ? PST_MG[p][r][f] + PAWN_EG[r][f] : egTab[r][f];
      const egB = p === PAWN ? PST_MG[p][7 - r][f] + PAWN_EG[7 - r][f] : egTab[7 - r][f];
      pstMg[p][0][sq] = mgW; pstMg[p][1][sq] = mgB;
      pstEg[p][0][sq] = egW; pstEg[p][1][sq] = egB;
    }
  }

  // ---------- Zobrist (2 số 32 bit) ----------
  let seed = 1234567;
  const rnd = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return seed >>> 0; };
  const ZP1 = [], ZP2 = [];
  for (let i = 0; i < 16; i++) { ZP1[i] = new Uint32Array(128); ZP2[i] = new Uint32Array(128); for (let s = 0; s < 128; s++) { ZP1[i][s] = rnd(); ZP2[i][s] = rnd(); } }
  const ZC1 = new Uint32Array(16).map(rnd), ZC2 = new Uint32Array(16).map(rnd);
  const ZE1 = new Uint32Array(128).map(rnd), ZE2 = new Uint32Array(128).map(rnd);
  const ZS1 = rnd(), ZS2 = rnd();

  // Quyền nhập thành bị mất khi quân rời/đến các ô này
  const CASTLE_MASK = new Uint8Array(128).fill(15);
  CASTLE_MASK[0x74] = 15 & ~3; CASTLE_MASK[0x77] = 15 & ~1; CASTLE_MASK[0x70] = 15 & ~2;
  CASTLE_MASK[0x04] = 15 & ~12; CASTLE_MASK[0x07] = 15 & ~4; CASTLE_MASK[0x00] = 15 & ~8;

  // ---------- Trạng thái bàn cờ ----------
  const board = new Uint8Array(128);
  let side = WHITE, castling = 0, ep = -1, halfmove = 0, h1 = 0, h2 = 0;
  const kingSq = [0, 0];
  const stack = []; // lịch sử để đi lại
  const hashHistory = [];

  const colorOf = p => p & 8;
  const typeOf = p => p & 7;
  const sqName = s => 'abcdefgh'[s & 7] + (8 - (s >> 4));
  const nameSq = n => (8 - parseInt(n[1], 10)) * 16 + 'abcdefgh'.indexOf(n[0]);

  function computeHash() {
    h1 = 0; h2 = 0;
    for (let s = 0; s < 128; s++) { if (s & 0x88) { s += 7; continue; } const p = board[s]; if (p) { h1 ^= ZP1[p][s]; h2 ^= ZP2[p][s]; } }
    h1 ^= ZC1[castling]; h2 ^= ZC2[castling];
    if (ep >= 0) { h1 ^= ZE1[ep]; h2 ^= ZE2[ep]; }
    if (side === BLACK) { h1 ^= ZS1; h2 ^= ZS2; }
    h1 >>>= 0; h2 >>>= 0;
  }

  function loadFen(fen) {
    board.fill(0);
    const parts = fen.trim().split(/\s+/);
    let r = 0, f = 0;
    for (const ch of parts[0]) {
      if (ch === '/') { r++; f = 0; continue; }
      if (/\d/.test(ch)) { f += +ch; continue; }
      const t = 'pnbrqk'.indexOf(ch.toLowerCase()) + 1;
      const c = ch === ch.toLowerCase() ? BLACK : WHITE;
      board[r * 16 + f] = t | c;
      if (t === KING) kingSq[c ? 1 : 0] = r * 16 + f;
      f++;
    }
    side = parts[1] === 'b' ? BLACK : WHITE;
    castling = 0;
    const c = parts[2] || '-';
    if (c.includes('K')) castling |= 1; if (c.includes('Q')) castling |= 2;
    if (c.includes('k')) castling |= 4; if (c.includes('q')) castling |= 8;
    ep = parts[3] && parts[3] !== '-' ? nameSq(parts[3]) : -1;
    halfmove = parseInt(parts[4] || '0', 10) || 0;
    stack.length = 0; hashHistory.length = 0;
    computeHash();
  }

  // Ô sq có bị bên "by" tấn công không
  function attacked(sq, by) {
    // Tốt
    if (by === WHITE) {
      const a = sq + 15, b = sq + 17;
      if (!(a & 0x88) && board[a] === (PAWN | WHITE)) return true;
      if (!(b & 0x88) && board[b] === (PAWN | WHITE)) return true;
    } else {
      const a = sq - 15, b = sq - 17;
      if (!(a & 0x88) && board[a] === (PAWN | BLACK)) return true;
      if (!(b & 0x88) && board[b] === (PAWN | BLACK)) return true;
    }
    for (let i = 0; i < 8; i++) { const t = sq + N_DIRS[i]; if (!(t & 0x88) && board[t] === (KNIGHT | by)) return true; }
    for (let i = 0; i < 8; i++) { const t = sq + K_DIRS[i]; if (!(t & 0x88) && board[t] === (KING | by)) return true; }
    for (let i = 0; i < 4; i++) {
      const d = B_DIRS[i]; let t = sq + d;
      while (!(t & 0x88)) { const p = board[t]; if (p) { if (colorOf(p) === by && (typeOf(p) === BISHOP || typeOf(p) === QUEEN)) return true; break; } t += d; }
    }
    for (let i = 0; i < 4; i++) {
      const d = R_DIRS[i]; let t = sq + d;
      while (!(t & 0x88)) { const p = board[t]; if (p) { if (colorOf(p) === by && (typeOf(p) === ROOK || typeOf(p) === QUEEN)) return true; break; } t += d; }
    }
    return false;
  }

  const inCheck = () => attacked(kingSq[side ? 1 : 0], side ^ 8);

  // Mã nước đi: from | to<<7 | promo<<14 | flags<<17
  const mk = (from, to, promo, flags) => from | (to << 7) | (promo << 14) | (flags << 17);
  const mFrom = m => m & 127, mTo = m => (m >> 7) & 127, mPromo = m => (m >> 14) & 7, mFlags = m => (m >> 17) & 31;

  function genMoves(out, capturesOnly) {
    const us = side, them = side ^ 8;
    for (let s = 0; s < 128; s++) {
      if (s & 0x88) { s += 7; continue; }
      const p = board[s];
      if (!p || colorOf(p) !== us) continue;
      const t = typeOf(p);
      if (t === PAWN) {
        const dir = us === WHITE ? -16 : 16;
        const startRow = us === WHITE ? 6 : 1, promoRow = us === WHITE ? 0 : 7;
        const one = s + dir;
        if (!(one & 0x88) && !board[one]) {
          if ((one >> 4) === promoRow) {
            for (const pr of [QUEEN, ROOK, BISHOP, KNIGHT]) out.push(mk(s, one, pr, F_PROMO));
          } else if (!capturesOnly) {
            out.push(mk(s, one, 0, 0));
            const two = one + dir;
            if ((s >> 4) === startRow && !board[two]) out.push(mk(s, two, 0, F_DOUBLE));
          }
        }
        for (const cd of [dir - 1, dir + 1]) {
          const c = s + cd;
          if (c & 0x88) continue;
          if (board[c] && colorOf(board[c]) === them) {
            if ((c >> 4) === promoRow) for (const pr of [QUEEN, ROOK, BISHOP, KNIGHT]) out.push(mk(s, c, pr, F_CAPTURE | F_PROMO));
            else out.push(mk(s, c, 0, F_CAPTURE));
          } else if (c === ep) out.push(mk(s, c, 0, F_CAPTURE | F_EP));
        }
      } else if (t === KNIGHT || t === KING) {
        const dirs = t === KNIGHT ? N_DIRS : K_DIRS;
        for (let i = 0; i < 8; i++) {
          const to = s + dirs[i];
          if (to & 0x88) continue;
          const q = board[to];
          if (!q) { if (!capturesOnly) out.push(mk(s, to, 0, 0)); }
          else if (colorOf(q) === them) out.push(mk(s, to, 0, F_CAPTURE));
        }
        if (t === KING && !capturesOnly) {
          // Nhập thành
          if (us === WHITE && s === 0x74) {
            if ((castling & 1) && !board[0x75] && !board[0x76] && board[0x77] === (ROOK | WHITE) && !attacked(0x74, them) && !attacked(0x75, them) && !attacked(0x76, them)) out.push(mk(0x74, 0x76, 0, F_CASTLE));
            if ((castling & 2) && !board[0x73] && !board[0x72] && !board[0x71] && board[0x70] === (ROOK | WHITE) && !attacked(0x74, them) && !attacked(0x73, them) && !attacked(0x72, them)) out.push(mk(0x74, 0x72, 0, F_CASTLE));
          } else if (us === BLACK && s === 0x04) {
            if ((castling & 4) && !board[0x05] && !board[0x06] && board[0x07] === (ROOK | BLACK) && !attacked(0x04, them) && !attacked(0x05, them) && !attacked(0x06, them)) out.push(mk(0x04, 0x06, 0, F_CASTLE));
            if ((castling & 8) && !board[0x03] && !board[0x02] && !board[0x01] && board[0x00] === (ROOK | BLACK) && !attacked(0x04, them) && !attacked(0x03, them) && !attacked(0x02, them)) out.push(mk(0x04, 0x02, 0, F_CASTLE));
          }
        }
      } else {
        const dirs = t === BISHOP ? B_DIRS : t === ROOK ? R_DIRS : K_DIRS;
        for (let i = 0; i < dirs.length; i++) {
          const d = dirs[i]; let to = s + d;
          while (!(to & 0x88)) {
            const q = board[to];
            if (!q) { if (!capturesOnly) out.push(mk(s, to, 0, 0)); }
            else { if (colorOf(q) === them) out.push(mk(s, to, 0, F_CAPTURE)); break; }
            to += d;
          }
        }
      }
    }
    return out;
  }

  // Đi một nước; trả về false (và tự đi lại) nếu nước đó để vua bị chiếu
  function makeMove(m) {
    const from = mFrom(m), to = mTo(m), flags = mFlags(m), promo = mPromo(m);
    const piece = board[from];
    let captured = board[to], capSq = to;
    if (flags & F_EP) { capSq = side === WHITE ? to + 16 : to - 16; captured = board[capSq]; }
    stack.push({ m, captured, capSq, castling, ep, halfmove, h1, h2 });
    hashHistory.push(h1);

    // cập nhật hash: bỏ quyền nhập thành / ep cũ
    h1 ^= ZC1[castling]; h2 ^= ZC2[castling];
    if (ep >= 0) { h1 ^= ZE1[ep]; h2 ^= ZE2[ep]; }

    if (captured) { board[capSq] = 0; h1 ^= ZP1[captured][capSq]; h2 ^= ZP2[captured][capSq]; }
    board[from] = 0; h1 ^= ZP1[piece][from]; h2 ^= ZP2[piece][from];
    const placed = promo ? (promo | side) : piece;
    board[to] = placed; h1 ^= ZP1[placed][to]; h2 ^= ZP2[placed][to];

    if (flags & F_CASTLE) {
      let rf, rt;
      if (to === 0x76) { rf = 0x77; rt = 0x75; } else if (to === 0x72) { rf = 0x70; rt = 0x73; }
      else if (to === 0x06) { rf = 0x07; rt = 0x05; } else { rf = 0x00; rt = 0x03; }
      const rook = board[rf];
      board[rf] = 0; board[rt] = rook;
      h1 ^= ZP1[rook][rf] ^ ZP1[rook][rt]; h2 ^= ZP2[rook][rf] ^ ZP2[rook][rt];
    }
    if (typeOf(piece) === KING) kingSq[side ? 1 : 0] = to;

    castling &= CASTLE_MASK[from] & CASTLE_MASK[to];
    ep = (flags & F_DOUBLE) ? (side === WHITE ? to + 16 : to - 16) : -1;
    halfmove = (typeOf(piece) === PAWN || captured) ? 0 : halfmove + 1;

    h1 ^= ZC1[castling]; h2 ^= ZC2[castling];
    if (ep >= 0) { h1 ^= ZE1[ep]; h2 ^= ZE2[ep]; }
    side ^= 8; h1 ^= ZS1; h2 ^= ZS2;
    h1 >>>= 0; h2 >>>= 0;

    if (attacked(kingSq[side ? 0 : 1], side)) { unmakeMove(); return false; }
    return true;
  }

  function unmakeMove() {
    const st = stack.pop();
    hashHistory.pop();
    side ^= 8;
    const m = st.m, from = mFrom(m), to = mTo(m), flags = mFlags(m);
    let piece = board[to];
    if (flags & F_PROMO) piece = PAWN | side;
    board[from] = piece;
    board[to] = 0;
    if (st.captured) board[st.capSq] = st.captured;
    if (flags & F_CASTLE) {
      let rf, rt;
      if (to === 0x76) { rf = 0x77; rt = 0x75; } else if (to === 0x72) { rf = 0x70; rt = 0x73; }
      else if (to === 0x06) { rf = 0x07; rt = 0x05; } else { rf = 0x00; rt = 0x03; }
      board[rf] = board[rt]; board[rt] = 0;
    }
    if (typeOf(piece) === KING) kingSq[side ? 1 : 0] = from;
    castling = st.castling; ep = st.ep; halfmove = st.halfmove; h1 = st.h1; h2 = st.h2;
  }

  // Nước "bỏ lượt" cho null-move pruning
  function makeNull() {
    stack.push({ m: 0, captured: 0, capSq: 0, castling, ep, halfmove, h1, h2, isNull: true });
    hashHistory.push(h1);
    if (ep >= 0) { h1 ^= ZE1[ep]; h2 ^= ZE2[ep]; }
    ep = -1; side ^= 8; h1 ^= ZS1; h2 ^= ZS2; h1 >>>= 0; h2 >>>= 0;
  }
  function unmakeNull() {
    const st = stack.pop(); hashHistory.pop();
    side ^= 8; ep = st.ep; h1 = st.h1; h2 = st.h2; halfmove = st.halfmove; castling = st.castling;
  }

  // ---------- Đánh giá thế cờ (điểm theo phía đang đi) ----------
  function evaluate() {
    let mg = 0, eg = 0, phase = 0;
    let wB = 0, bB = 0;
    const wPawnFiles = new Int8Array(8), bPawnFiles = new Int8Array(8);
    const wPawnMinRow = new Int8Array(8).fill(8), bPawnMaxRow = new Int8Array(8).fill(-1);
    for (let s = 0; s < 128; s++) {
      if (s & 0x88) { s += 7; continue; }
      const p = board[s];
      if (!p) continue;
      const t = typeOf(p), c = colorOf(p) ? 1 : 0, sign = c ? -1 : 1;
      mg += sign * (VALUE[t] + pstMg[t][c][s]);
      eg += sign * (VALUE[t] + pstEg[t][c][s]);
      phase += PHASE[t];
      if (t === BISHOP) { if (c) bB++; else wB++; }
      if (t === PAWN) {
        const f = s & 7, r = s >> 4;
        if (c) { bPawnFiles[f]++; if (r > bPawnMaxRow[f]) bPawnMaxRow[f] = r; }
        else { wPawnFiles[f]++; if (r < wPawnMinRow[f]) wPawnMinRow[f] = r; }
      }
    }
    // Cặp Tượng
    if (wB >= 2) { mg += 30; eg += 45; }
    if (bB >= 2) { mg -= 30; eg -= 45; }
    // Tốt chồng & Tốt thông
    for (let f = 0; f < 8; f++) {
      if (wPawnFiles[f] > 1) { mg -= 12 * (wPawnFiles[f] - 1); eg -= 20 * (wPawnFiles[f] - 1); }
      if (bPawnFiles[f] > 1) { mg += 12 * (bPawnFiles[f] - 1); eg += 20 * (bPawnFiles[f] - 1); }
    }
    for (let s = 0; s < 128; s++) {
      if (s & 0x88) { s += 7; continue; }
      const p = board[s];
      if (typeOf(p) !== PAWN) continue;
      const f = s & 7, r = s >> 4;
      if (colorOf(p) === WHITE) {
        let passed = true;
        for (let ff = Math.max(0, f - 1); ff <= Math.min(7, f + 1); ff++) if (bPawnMaxRow[ff] >= 0 && bPawnMaxRow[ff] < r) { passed = false; break; }
        if (passed) { mg += PASSED_BONUS[r] >> 1; eg += PASSED_BONUS[r]; }
      } else {
        let passed = true;
        for (let ff = Math.max(0, f - 1); ff <= Math.min(7, f + 1); ff++) if (wPawnMinRow[ff] < 8 && wPawnMinRow[ff] > r) { passed = false; break; }
        if (passed) { mg -= PASSED_BONUS[7 - r] >> 1; eg -= PASSED_BONUS[7 - r]; }
      }
    }
    if (phase > 24) phase = 24;
    const score = ((mg * phase) + (eg * (24 - phase))) / 24;
    return (side === WHITE ? score : -score) + 10; // +10: lợi thế được đi
  }

  // ---------- Tìm kiếm ----------
  const TT_SIZE = 1 << 18, TT_MASK = TT_SIZE - 1; // ~3,5 MB: đủ nhẹ cho điện thoại yếu
  const ttKey = new Uint32Array(TT_SIZE), ttMove = new Int32Array(TT_SIZE), ttScore = new Int32Array(TT_SIZE);
  const ttDepth = new Int8Array(TT_SIZE), ttFlag = new Uint8Array(TT_SIZE); // 1 exact, 2 lower, 3 upper
  let killers = [], historyTab = new Int32Array(16 * 128);
  let nodes = 0, deadline = 0, stopped = false;
  const STOP = {};

  function scoreMove(m, ttm, ply) {
    if (m === ttm) return 2000000;
    const flags = mFlags(m);
    if (flags & F_CAPTURE) {
      const victim = (flags & F_EP) ? PAWN : typeOf(board[mTo(m)]);
      return 1000000 + VALUE[victim] * 10 - VALUE[typeOf(board[mFrom(m)])] / 10 + (mPromo(m) === QUEEN ? 5000 : 0);
    }
    if (flags & F_PROMO) return 900000 + (mPromo(m) === QUEEN ? 1000 : 0);
    const k = killers[ply];
    if (k && (k[0] === m)) return 800000;
    if (k && (k[1] === m)) return 700000;
    return historyTab[board[mFrom(m)] * 128 + mTo(m)];
  }

  function sortMoves(moves, ttm, ply) {
    const scores = moves.map(m => scoreMove(m, ttm, ply));
    const idx = moves.map((_, i) => i).sort((a, b) => scores[b] - scores[a]);
    return idx.map(i => moves[i]);
  }

  function isRepetition() {
    // so sánh với các thế cờ trước đó trong phạm vi halfmove (không có nước không thể quay lại)
    const n = hashHistory.length;
    for (let i = n - 2, k = 0; i >= 0 && k < halfmove; i -= 2, k += 2) if (hashHistory[i] === h1) return true;
    return false;
  }

  function hasNonPawn(c) {
    for (let s = 0; s < 128; s++) { if (s & 0x88) { s += 7; continue; } const p = board[s]; if (p && colorOf(p) === c && typeOf(p) !== PAWN && typeOf(p) !== KING) return true; }
    return false;
  }

  function quiesce(alpha, beta, ply) {
    if ((++nodes & 2047) === 0 && Date.now() > deadline) throw STOP;
    const stand = evaluate();
    if (stand >= beta) return beta;
    if (stand > alpha) alpha = stand;
    if (ply > 60) return stand;
    const moves = sortMoves(genMoves([], true), 0, ply);
    for (const m of moves) {
      // bỏ qua nước ăn không thể cứu vãn (delta pruning)
      const flags = mFlags(m);
      const gain = (flags & F_EP) ? 100 : VALUE[typeOf(board[mTo(m)])] + (mPromo(m) ? 800 : 0);
      if (stand + gain + 200 < alpha && !mPromo(m)) continue;
      if (!makeMove(m)) continue;
      const sc = -quiesce(-beta, -alpha, ply + 1);
      unmakeMove();
      if (sc >= beta) return beta;
      if (sc > alpha) alpha = sc;
    }
    return alpha;
  }

  function negamax(depth, alpha, beta, ply, allowNull) {
    if ((++nodes & 2047) === 0 && Date.now() > deadline) throw STOP;
    if (ply > 0 && (halfmove >= 100 || isRepetition())) return 0;

    const check = inCheck();
    if (check) depth++;
    if (depth <= 0) return useQuiesce ? quiesce(alpha, beta, ply) : evaluate();

    const idx = h1 & TT_MASK;
    let ttm = 0;
    if (ttKey[idx] === h2) {
      ttm = ttMove[idx];
      if (ply > 0 && ttDepth[idx] >= depth) {
        let s = ttScore[idx];
        if (s > MATE - 1000) s -= ply; else if (s < -MATE + 1000) s += ply;
        const fl = ttFlag[idx];
        if (fl === 1) return s;
        if (fl === 2 && s >= beta) return s;
        if (fl === 3 && s <= alpha) return s;
      }
    }

    // Null-move: nếu bỏ lượt mà vẫn quá tốt thì cắt nhánh
    if (allowNull && !check && depth >= 3 && ply > 0 && hasNonPawn(side)) {
      makeNull();
      const sc = -negamax(depth - 3, -beta, -beta + 1, ply + 1, false);
      unmakeNull();
      if (sc >= beta) return beta;
    }

    const moves = sortMoves(genMoves([], false), ttm, ply);
    let best = -INF, bestMove = 0, legal = 0;
    const alphaOrig = alpha;
    for (let i = 0; i < moves.length; i++) {
      const m = moves[i];
      if (!makeMove(m)) continue;
      legal++;
      let sc;
      const quiet = !(mFlags(m) & (F_CAPTURE | F_PROMO));
      if (legal === 1) {
        sc = -negamax(depth - 1, -beta, -alpha, ply + 1, true);
      } else {
        // Giảm độ sâu cho nước yên lặng xếp sau (LMR), rồi tìm lại nếu hóa ra tốt
        let r = (quiet && !check && depth >= 3 && legal > 4) ? 1 : 0;
        sc = -negamax(depth - 1 - r, -alpha - 1, -alpha, ply + 1, true);
        if (sc > alpha && (r || sc < beta)) sc = -negamax(depth - 1, -beta, -alpha, ply + 1, true);
      }
      unmakeMove();
      if (sc > best) { best = sc; bestMove = m; }
      if (sc > alpha) alpha = sc;
      if (alpha >= beta) {
        if (quiet) {
          const k = killers[ply] || (killers[ply] = [0, 0]);
          if (k[0] !== m) { k[1] = k[0]; k[0] = m; }
          historyTab[board[mFrom(m)] * 128 + mTo(m)] += depth * depth;
        }
        break;
      }
    }
    if (!legal) return check ? -MATE + ply : 0;

    let store = best;
    if (store > MATE - 1000) store += ply; else if (store < -MATE + 1000) store -= ply;
    ttKey[idx] = h2; ttMove[idx] = bestMove; ttScore[idx] = store; ttDepth[idx] = depth;
    ttFlag[idx] = best <= alphaOrig ? 3 : best >= beta ? 2 : 1;
    return best;
  }

  let useQuiesce = true;

  function legalMoves() {
    const out = [];
    for (const m of genMoves([], false)) { if (makeMove(m)) { unmakeMove(); out.push(m); } }
    return out;
  }

  // Tìm nước cho máy. cfg: { depth, time, noise, blunder, qs }
  function think(fen, cfg) {
    loadFen(fen);
    const moves = legalMoves();
    if (!moves.length) return { move: null, evalScore: 0, depth: 0, nodes: 0 };
    const rootSide = side; // khi hết giờ giữa chừng, bàn cờ nội bộ có thể đang dở một nước
    useQuiesce = cfg.qs !== false;
    killers = []; historyTab.fill(0); nodes = 0;
    const timeLimit = cfg.time || 0;
    deadline = timeLimit ? Date.now() + timeLimit : Date.now() + 60000;
    const maxDepth = cfg.depth || 4;

    // Cấp thấp: đôi khi đi một nước ngẫu nhiên (giống người mới)
    if (cfg.blunder && Math.random() < cfg.blunder) {
      const m = moves[Math.floor(Math.random() * moves.length)];
      return { move: toObj(m), evalScore: 0, depth: 0, nodes: 0 };
    }

    let bestMove = moves[0], bestScore = -INF, completed = 0;
    let rootScores = null;
    let ordered = moves.slice();
    try {
      for (let d = 1; d <= maxDepth; d++) {
        let alpha = -INF, beta = INF, iterBest = 0, iterScore = -INF;
        const scores = new Map();
        for (const m of ordered) {
          makeMove(m);
          let sc;
          if (cfg.noise) {
            // cần điểm chính xác của mọi nước để thêm "nhiễu" -> cửa sổ đầy đủ
            sc = -negamax(d - 1, -INF, INF, 1, true);
          } else {
            sc = -negamax(d - 1, -beta, -alpha, 1, true);
          }
          unmakeMove();
          scores.set(m, sc);
          if (sc > iterScore) { iterScore = sc; iterBest = m; }
          if (!cfg.noise && sc > alpha) alpha = sc;
        }
        bestMove = iterBest; bestScore = iterScore; completed = d; rootScores = scores;
        // nước tốt nhất xếp đầu cho vòng sau
        ordered = ordered.slice().sort((a, b) => (scores.get(b) ?? -INF) - (scores.get(a) ?? -INF));
        if (bestScore > MATE - 1000) break; // đã thấy chiếu hết
        if (timeLimit && Date.now() > deadline - timeLimit * 0.45) break; // không đủ thời gian cho vòng sau
      }
    } catch (e) {
      if (e !== STOP) throw e;
    }

    if (cfg.noise && rootScores) {
      // Thêm nhiễu ngẫu nhiên để máy cấp thấp không luôn đi nước tốt nhất
      let pick = bestMove, pickScore = -INF;
      for (const [m, sc] of rootScores) {
        const g = (Math.random() + Math.random() + Math.random() - 1.5) * 2 * cfg.noise;
        const v = (sc > MATE - 1000 ? sc : sc + g);
        if (v > pickScore) { pickScore = v; pick = m; }
      }
      bestMove = pick;
    }
    const whiteScore = rootSide === WHITE ? bestScore : -bestScore;
    return { move: toObj(bestMove), evalScore: whiteScore, depth: completed, nodes };
  }

  function toObj(m) {
    const promo = mPromo(m);
    return { from: sqName(mFrom(m)), to: sqName(mTo(m)), promotion: promo ? ' pnbrqk'[promo] : undefined };
  }

  // Đếm số thế cờ (để kiểm tra bộ sinh nước đi)
  function perft(depth) {
    if (depth === 0) return 1;
    let n = 0;
    for (const m of genMoves([], false)) { if (makeMove(m)) { n += perft(depth - 1); unmakeMove(); } }
    return n;
  }

  const api = { think, perft: (fen, d) => { loadFen(fen); return perft(d); }, legalCount: (fen) => { loadFen(fen); return legalMoves().length; } };

  if (self) {
    self.onmessage = function (e) {
      const { id, type, payload } = e.data || {};
      if (type === 'AI_MOVE') {
        let result;
        try { result = think(payload.fen, payload.cfg || {}); } catch (err) { result = null; }
        self.postMessage({ id, type: 'AI_MOVE_DONE', result });
      } else if (type === 'PING') {
        self.postMessage({ id, type: 'PONG', result: true });
      }
    };
  }
  return api;
}
if (typeof module !== 'undefined' && module.exports) module.exports = ENGINE_MODULE;
