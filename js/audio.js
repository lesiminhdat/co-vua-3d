// ÂM THANH: tiếng quân gỗ đặt xuống bàn + nhạc nền nhẹ nhàng ở các trang menu.
// Tất cả tạo bằng Web Audio (không cần file nhạc → không lo bản quyền, chạy cả khi offline).
(function () {
  let ctx = null, master = null, sfxBus = null, musicBus = null, reverb = null, noiseBuf = null;

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 1; master.connect(ctx.destination);
    sfxBus = ctx.createGain(); sfxBus.connect(master);
    musicBus = ctx.createGain(); musicBus.gain.value = 0; musicBus.connect(master);
    // Tiếng vang phòng nhỏ (tạo xung phản hồi từ nhiễu tắt dần)
    reverb = ctx.createConvolver();
    const len = Math.round(ctx.sampleRate * 2.6), ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
    reverb.buffer = ir;
    const wet = ctx.createGain(); wet.gain.value = 0.32; reverb.connect(wet); wet.connect(musicBus);
    // Nhiễu trắng dùng cho tiếng gõ gỗ
    noiseBuf = ctx.createBuffer(1, Math.round(ctx.sampleRate * 0.25), ctx.sampleRate);
    const nd = noiseBuf.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    return ctx;
  }
  window.getAudioContext = ensure;

  const vol = () => (window.SETTINGS ? SETTINGS.volume : 0.8);
  const rnd = (a, b) => a + Math.random() * (b - a);

  // ---------- Tiếng quân cờ gỗ ----------
  // Một cú "cạch": tiếng gõ (nhiễu qua lọc dải) + thân gỗ cộng hưởng (sóng sin trầm tắt nhanh)
  function knock(t, { pitch = 1, hard = 1, bright = 1 } = {}) {
    const g0 = 0.9 * vol() * hard;
    // tiếng gõ
    const n = ctx.createBufferSource(); n.buffer = noiseBuf;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2300 * pitch * bright; bp.Q.value = 1.1;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.0001, t); ng.gain.exponentialRampToValueAtTime(g0 * 0.8, t + 0.002); ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);
    n.connect(bp); bp.connect(ng); ng.connect(sfxBus); n.start(t); n.stop(t + 0.06);
    // thân gỗ: 2 dao động lệch nhau cho tiếng "ấm"
    [[420, 0.5, 0.07], [195, 0.75, 0.11]].forEach(([f, amp, dur]) => {
      const o = ctx.createOscillator(); o.type = 'sine';
      o.frequency.setValueAtTime(f * pitch * 1.25, t); o.frequency.exponentialRampToValueAtTime(f * pitch, t + 0.02);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(g0 * amp, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(sfxBus); o.start(t); o.stop(t + dur + 0.02);
    });
  }
  function bell(t, freqs, dur = 0.5, amp = 0.16) {
    freqs.forEach((f, i) => {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f;
      const g = ctx.createGain(), s = t + i * 0.09;
      g.gain.setValueAtTime(0.0001, s); g.gain.exponentialRampToValueAtTime(amp * vol(), s + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, s + dur);
      o.connect(g); g.connect(sfxBus); o.start(s); o.stop(s + dur + 0.05);
    });
  }

  window.playSound = function (type) {
    if (typeof isSoundEnabled !== 'undefined' && !isSoundEnabled) return;
    if (!ensure()) return;
    const t = ctx.currentTime + 0.005, p = rnd(0.94, 1.06);
    try {
      switch (type) {
        case 'move': knock(t, { pitch: p, hard: 0.85 }); break;
        case 'capture': knock(t, { pitch: p * 1.08, hard: 1.15, bright: 1.15 }); knock(t + 0.055, { pitch: p * 0.9, hard: 0.55 }); break;
        case 'castle': knock(t, { pitch: p, hard: 0.8 }); knock(t + 0.13, { pitch: p * 0.93, hard: 0.85 }); break;
        case 'check': knock(t, { pitch: p, hard: 0.95 }); bell(t + 0.04, [880, 1318.5], 0.35, 0.09); break;
        case 'gameover': knock(t, { pitch: p, hard: 0.9 }); bell(t + 0.12, [523.25, 659.25, 783.99, 1046.5], 0.9, 0.12); break;
        case 'brilliant': bell(t, [659.25, 783.99, 1046.5], 0.5, 0.12); break;
        case 'blunder': bell(t, [311.13, 233.08], 0.5, 0.12); break;
        case 'select': knock(t, { pitch: p * 1.5, hard: 0.25, bright: 1.3 }); break;
        default: knock(t, { pitch: p, hard: 0.8 });
      }
    } catch (e) {}
  };

  // ---------- Nhạc nền menu (lo-fi piano êm dịu, tự sinh, lặp vô tận) ----------
  // Vòng hợp âm: Fmaj7 – Em7 – Dm7 – Cmaj7 (72 BPM), giai điệu ngũ cung ngẫu nhiên nhẹ nhàng
  const BPM = 72, BEAT = 60 / BPM, BAR = BEAT * 4;
  const mid = (n) => 440 * Math.pow(2, (n - 69) / 12);
  const CHORDS = [
    { bass: 41, notes: [57, 60, 64, 65] },  // Fmaj7
    { bass: 40, notes: [55, 59, 62, 64] },  // Em7
    { bass: 38, notes: [53, 57, 60, 62] },  // Dm7
    { bass: 36, notes: [55, 59, 60, 64] }   // Cmaj7
  ];
  const MELODY = [72, 74, 76, 79, 81, 84]; // C D E G A C (ngũ cung)
  let musicOn = false, timer = null, nextBar = 0, barIndex = 0, lastMel = 76;

  function epiano(t, note, dur, amp, pan = 0) {
    const f = mid(note);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(amp, t + 0.012);
    g.gain.exponentialRampToValueAtTime(amp * 0.35, t + 0.35);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2200; lp.Q.value = 0.3;
    const pn = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    [[1, 'sine', 1], [2, 'sine', 0.22], [3.01, 'triangle', 0.05]].forEach(([mul, type, a]) => {
      const o = ctx.createOscillator(); o.type = type; o.frequency.value = f * mul;
      o.detune.value = rnd(-4, 4);
      const og = ctx.createGain(); og.gain.value = a;
      o.connect(og); og.connect(g); o.start(t); o.stop(t + dur + 0.05);
    });
    g.connect(lp);
    if (pn) { pn.pan.value = pan; lp.connect(pn); pn.connect(musicBus); pn.connect(reverb); }
    else { lp.connect(musicBus); lp.connect(reverb); }
  }
  function bassNote(t, note, dur) {
    const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = mid(note);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.22, t + 0.04); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(musicBus); o.start(t); o.stop(t + dur + 0.05);
  }
  function scheduleBar(t) {
    const ch = CHORDS[barIndex % CHORDS.length];
    bassNote(t, ch.bass, BAR * 0.95);
    // hợp âm rải nhẹ (strum) ở phách 1, nhắc lại khẽ ở phách 3
    ch.notes.forEach((n, i) => epiano(t + i * 0.03, n, BAR * 0.9, 0.055, (i - 1.5) * 0.25));
    ch.notes.slice(1).forEach((n, i) => epiano(t + BEAT * 2.5 + i * 0.025, n, BEAT * 1.6, 0.03, (i - 1) * 0.3));
    // giai điệu: vài nốt thưa, đi bậc liền kề cho mềm mại
    const slots = [0.5, 1.5, 2, 3, 3.5].filter(() => Math.random() < 0.45);
    slots.forEach(b => {
      let idx = MELODY.indexOf(lastMel); if (idx < 0) idx = 2;
      idx = Math.max(0, Math.min(MELODY.length - 1, idx + Math.round(rnd(-1.6, 1.6))));
      lastMel = MELODY[idx];
      epiano(t + b * BEAT + rnd(0, 0.03), lastMel, BEAT * 1.8, 0.045, rnd(-0.4, 0.4));
    });
    barIndex++;
  }
  // ---------- Nhạc Giáng sinh (bài dân gian, đã hết bản quyền): Jingle Bells & We Wish You a Merry Christmas ----------
  // Mỗi nốt: [phách bắt đầu, nốt MIDI, số phách]
  function seq(list) { let b = 0; return list.map(([n, d]) => { const ev = [b, n, d]; b += d; return ev; }); }
  const E = 76, F = 77, G = 79, C = 72, D = 74, C6 = 84;
  const JINGLE_LINE_A = [[E,1],[E,1],[E,2],[E,1],[E,1],[E,2],[E,1],[G,1],[C,1.5],[D,.5],[E,4],[F,1],[F,1],[F,1.5],[F,.5],[F,1],[E,1],[E,1],[E,.5],[E,.5]];
  const JINGLE = {
    bpm: 132, beatsPerBar: 4, sleigh: true,
    melody: seq([...JINGLE_LINE_A, [E,1],[D,1],[D,1],[E,1],[D,2],[G,2], ...JINGLE_LINE_A, [G,1],[G,1],[F,1],[D,1],[C,4]]),
    chords: [[48,[64,67,72]],[48,[64,67,72]],[48,[64,67,72]],[48,[64,67,72]],[41,[65,69,72]],[48,[64,67,72]],[50,[66,69,72]],[43,[65,67,71]],
             [48,[64,67,72]],[48,[64,67,72]],[48,[64,67,72]],[48,[64,67,72]],[41,[65,69,72]],[48,[64,67,72]],[43,[65,67,71]],[48,[64,67,72]]]
  };
  const g4 = 67, a4 = 69, b4 = 71, c5 = 72, d4 = 62, d5 = 74, e4 = 64, e5 = 76, fs4 = 66;
  const WISH = {
    bpm: 150, beatsPerBar: 3, pickup: 1,
    melody: seq([[d4+12,1],[g4+12,1],[g4+12,.5],[a4+12,.5],[g4+12,.5],[fs4+12,.5],[e4+12,1],[e4+12,1],[e4+12,1],[a4+12,1],[a4+12,.5],[b4+12,.5],[a4+12,.5],[g4+12,.5],[fs4+12,1],[d4+12,1],[d4+12,1],
                 [b4+12,1],[b4+12,.5],[c5+12,.5],[b4+12,.5],[a4+12,.5],[g4+12,1],[e4+12,1],[d4+12,.5],[d4+12,.5],[e4+12,1],[a4+12,1],[fs4+12,1],[g4+12,3]]),
    chords: [[43,[67,71,74]],[48,[64,67,72]],[45,[64,67,73]],[50,[66,69,74]],[47,[63,66,71]],[40,[64,67,71]],[48,[64,67,72]],[43,[67,71,74]]]
  };
  const SONGS = [JINGLE, WISH];
  let songIdx = 0, songStart = 0, evQueue = [];

  function bellNote(t, note, dur, amp = 0.07) {
    const f = mid(note);
    [[1, amp], [2.76, amp * 0.35], [5.4, amp * 0.12]].forEach(([mul, a]) => {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f * mul;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(a, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t + Math.min(1.6, 0.35 + dur * 0.6) / (mul > 1 ? 2 : 1));
      o.connect(g); g.connect(musicBus); g.connect(reverb); o.start(t); o.stop(t + 1.8);
    });
  }
  function sleighBell(t, amp = 0.05) {
    const n = ctx.createBufferSource(); n.buffer = noiseBuf;
    const hp = ctx.createBiquadFilter(); hp.type = 'bandpass'; hp.frequency.value = 7500; hp.Q.value = 2.5;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(amp, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
    n.connect(hp); hp.connect(g); g.connect(musicBus); n.start(t); n.stop(t + 0.15);
  }
  // Dựng danh sách sự kiện (thời gian tuyệt đối) cho cả bài, rồi phát dần từng đoạn ngắn phía trước
  function queueSong(start) {
    const S = SONGS[songIdx % SONGS.length], beat = 60 / S.bpm;
    const evs = [];
    S.melody.forEach(([b, n, d]) => evs.push([start + b * beat, () => {}, (t) => { bellNote(t, n, d * beat); epiano(t, n - 12, d * beat * 1.2, 0.025, 0.2); }]));
    const off = (S.pickup || 0) * beat;
    S.chords.forEach(([bass, notes], i) => {
      const bt = start + off + i * S.beatsPerBar * beat;
      evs.push([bt, 0, (t) => { bassNote(t, bass, S.beatsPerBar * beat * 0.9); notes.forEach((n, k) => epiano(t + k * 0.02, n, S.beatsPerBar * beat * 0.85, 0.035, (k - 1) * 0.3)); }]);
      if (S.beatsPerBar === 3) for (let k = 1; k < 3; k++) evs.push([bt + k * beat, 0, (t) => notes.forEach(n => epiano(t, n, beat * 0.8, 0.018))]);
    });
    const total = off + S.chords.length * S.beatsPerBar * beat;
    if (S.sleigh) for (let x = 0; x < total; x += beat / 2) evs.push([start + x, 0, (t) => sleighBell(t, x % beat === 0 ? 0.05 : 0.028)]);
    evs.sort((a, b) => a[0] - b[0]);
    evQueue = evs;
    songStart = start + total + beat * 2;  // nghỉ 2 phách rồi sang bài kế
    songIdx++;
  }
  const xmasOn = () => !!(window.XMAS && XMAS.active());

  function pump() {
    if (!musicOn || !ctx) return;
    const horizon = ctx.currentTime + 1.2;
    if (xmasOn()) {
      if (!evQueue.length && songStart < horizon) queueSong(Math.max(songStart, ctx.currentTime + 0.1));
      while (evQueue.length && evQueue[0][0] < horizon) { const [t, , fn] = evQueue.shift(); if (t >= ctx.currentTime - 0.05) fn(t); }
      return;
    }
    while (nextBar < horizon) { scheduleBar(nextBar); nextBar += BAR; }
  }
  const targetMusicVol = () => (window.SETTINGS ? SETTINGS.musicVol : 0.5) * 0.9;

  function startMusic() {
    if (!ensure()) return;
    if (!musicOn) {
      musicOn = true;
      nextBar = Math.max(nextBar, ctx.currentTime + 0.1);
      evQueue = []; songStart = ctx.currentTime + 0.3;
      pump(); timer = setInterval(pump, 300);
    }
    musicBus.gain.cancelScheduledValues(ctx.currentTime);
    musicBus.gain.setTargetAtTime(targetMusicVol(), ctx.currentTime, 0.6);
  }
  function stopMusic() {
    if (!ctx || !musicOn) return;
    musicBus.gain.cancelScheduledValues(ctx.currentTime);
    musicBus.gain.setTargetAtTime(0, ctx.currentTime, 0.35);
    musicOn = false; clearInterval(timer); timer = null;
  }

  // Nhạc chỉ phát ở các trang menu (Trang chủ, Xếp hạng, Cài đặt) – vào ván cờ thì tắt dần
  let unlocked = false;
  function wanted() {
    if (!window.SETTINGS || !SETTINGS.music || !unlocked || document.hidden) return false;
    const v = window.currentView ? currentView() : 'home';
    return v !== 'game' && !document.body.classList.contains('focus-mode') && !document.body.classList.contains('ceremony-on');
  }
  window.MUSIC = { update() { wanted() ? startMusic() : stopMusic(); } };
  // Trình duyệt chỉ cho phát tiếng sau lần chạm/bấm đầu tiên
  const unlock = () => { unlocked = true; ensure(); MUSIC.update(); };
  ['pointerdown', 'keydown', 'touchend'].forEach(e => window.addEventListener(e, unlock, { once: true, capture: true }));
  document.addEventListener('visibilitychange', () => MUSIC.update());
})();
