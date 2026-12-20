// HIỆU ỨNG MỞ ĐẦU: con Mã vàng (avatar ChessMate) lao tới đá bay con Vua đen (đội mũ Noel),
// rồi nhảy vọt lên, phóng to về phía màn hình và mở ra vào app (chuyển cảnh vòng tròn).
// Chạy ngay khi trang mở; chạm/bấm để bỏ qua. Không chạy khi người dùng bật "giảm chuyển động" hoặc có ?nointro.
(function () {
  const root = document.getElementById('intro');
  if (!root) return;
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  if ((reduce && !/[?&]intro=/.test(location.search)) || /[?&]nointro/.test(location.search)) { root.remove(); return; }

  const FLOOR = 640, TOTAL = 3.05;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, u) => a + (b - a) * u;
  const easeOut = (u) => 1 - Math.pow(1 - u, 3);
  const easeIn = (u) => u * u * u;
  const easeInOut = (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
  const seg = (t, a, b) => clamp((t - a) / (b - a));

  // Vua đen (hình chuẩn 45x45) – đội mũ Noel riêng (để mũ bay ra khi bị đá)
  const KING = `
    <g fill="none" fill-rule="evenodd" stroke="#000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
      <path d="M22.5 11.63V6" stroke-linejoin="miter"/>
      <path d="M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5" fill="url(#it-black)" stroke-linecap="butt" stroke-linejoin="miter"/>
      <path d="M11.5 37c5.5 3.5 15.5 3.5 21 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V27v-3.5c-3.5-7.5-13-10.5-16-4-3 6 5 10 5 10V37z" fill="url(#it-black)"/>
      <path d="M20 8h5" stroke-linejoin="miter"/>
      <path d="M32 29.5s8.5-4 6.03-9.65C34.15 14 25 18 22.5 24.5l.01 2.1-.01-2.1C20 18 9.906 14 6.997 19.85c-2.497 5.65 4.853 9 4.853 9M11.5 30c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0" stroke="#d4d8e2"/>
    </g>`;
  const HAT = `
    <path d="M16.6,12 C17.5,4 22,1 25.5,2.5 C28.5,3.6 31.5,6.2 33.5,9.2 C30,7.2 28.4,8 28.2,12 Z" fill="#d6202f" stroke="#5c0a10" stroke-width=".9" stroke-linejoin="round"/>
    <path d="M19,10.6 C19.6,6 22,3.6 24.6,3.6" stroke="#ff8a8a" stroke-width="1" fill="none" stroke-linecap="round" opacity=".7"/>
    <rect x="15.4" y="10.2" width="14.2" height="3.8" rx="1.9" fill="#fff" stroke="#b9c2cc" stroke-width=".6"/>
    <circle cx="33.6" cy="9.4" r="2.2" fill="#fff" stroke="#b9c2cc" stroke-width=".6"/>`;
  // Mã vàng (giống icon app) + đế
  const KNIGHT = `
    <g fill-rule="evenodd" stroke="#3b1d04" stroke-width="1.15" stroke-linecap="round" stroke-linejoin="round">
      <path d="M 22,10 C 32.5,11 38.5,18 38,39 L 15,39 C 15,30 25,32.5 23,18" fill="url(#it-gold)"/>
      <path d="M 24,18 C 24.38,20.91 18.45,25.37 16,27 C 13,29 13.18,31.34 11,31 C 9.958,30.06 12.41,27.96 11,28 C 10,28 11.19,29.23 10,30 C 9,30 5.997,31 6,26 C 6,24 12,14 12,14 C 12,14 13.89,12.1 14,10.5 C 13.27,9.506 13.5,8.5 13.5,7.5 C 14.5,6.5 16.5,10 16.5,10 L 18.5,10 C 18.5,10 19.28,8.008 21,7 C 22,7 22,10 22,10" fill="url(#it-gold)"/>
      <path d="M 9.5 25.5 A 0.5 0.5 0 1 1 8.5,25.5 A 0.5 0.5 0 1 1 9.5 25.5 z" fill="#3b1d04"/>
      <path d="M 15 15.5 A 0.5 1.5 0 1 1 14,15.5 A 0.5 1.5 0 1 1 15 15.5 z" transform="matrix(0.866,0.5,-0.5,0.866,9.693,-5.173)" fill="#3b1d04"/>
      <path d="M 24.55,10.4 L 24.1,11.85 L 24.6,12 C 27.75,13 30.25,14.49 32.5,18.75 C 34.75,23.01 35.75,29.06 35.25,39 L 35.2,39.5 L 37.45,39.5 L 37.5,39 C 38,28.94 36.62,22.15 34.25,17.66 C 31.88,13.17 28.46,11.02 25.06,10.5 L 24.55,10.4 z" fill="#fff7d6" stroke="none" opacity=".85"/>
      <rect x="12.2" y="38.6" width="20.6" height="4.1" rx="1.3" fill="url(#it-gold)"/>
    </g>`;

  root.innerHTML = `
    <svg id="it-svg" viewBox="0 0 1000 1000" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id="it-bg" cx=".5" cy=".42" r=".75"><stop offset="0" stop-color="#3b3592"/><stop offset=".55" stop-color="#1e1b4b"/><stop offset="1" stop-color="#0b1220"/></radialGradient>
        <radialGradient id="it-glow"><stop offset="0" stop-color="#fbbf24" stop-opacity=".55"/><stop offset="1" stop-color="#fbbf24" stop-opacity="0"/></radialGradient>
        <linearGradient id="it-gold" x1="0" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="#fff3c4"/><stop offset=".45" stop-color="#fbbf24"/><stop offset="1" stop-color="#b45309"/></linearGradient>
        <linearGradient id="it-black" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6b7280"/><stop offset=".45" stop-color="#1f2430"/><stop offset="1" stop-color="#05070b"/></linearGradient>
        <linearGradient id="it-floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0f766e" stop-opacity=".35"/><stop offset="1" stop-color="#0b1220" stop-opacity="0"/></linearGradient>
        <pattern id="it-checks" width="80" height="80" patternUnits="userSpaceOnUse"><rect width="40" height="40" fill="#fff" opacity=".05"/><rect x="40" y="40" width="40" height="40" fill="#fff" opacity=".05"/></pattern>
        <filter id="it-soft"><feGaussianBlur stdDeviation="6"/></filter>
      </defs>
      <rect x="-1000" y="-1000" width="3000" height="3000" fill="url(#it-bg)"/>
      <rect x="-1000" y="-1000" width="3000" height="3000" fill="url(#it-checks)"/>
      <g id="it-cam">
        <rect x="-1000" y="${FLOOR}" width="3000" height="400" fill="url(#it-floor)"/>
        <path d="M-1000,${FLOOR} H2000" stroke="#5eead4" stroke-opacity=".35" stroke-width="2"/>
        <ellipse id="it-kshadow" cx="330" cy="${FLOOR + 4}" rx="120" ry="16" fill="#000" opacity=".45" filter="url(#it-soft)"/>
        <ellipse id="it-nshadow" cx="700" cy="${FLOOR + 4}" rx="130" ry="16" fill="#000" opacity=".45" filter="url(#it-soft)"/>
        <circle id="it-halo" cx="500" cy="380" r="260" fill="url(#it-glow)" opacity="0"/>
        <g id="it-trail"></g>
        <g id="it-king"><g transform="scale(7) translate(-22.5,-43)">${KING}</g></g>
        <g id="it-hat"><g transform="scale(7) translate(-24.5,-11)">${HAT}</g></g>
        <g id="it-knight"><g transform="scale(7.5) translate(-22.5,-42.7)">${KNIGHT}</g></g>
        <g id="it-hit" opacity="0">
          <path d="M0,-70 L16,-18 L70,-22 L26,10 L46,62 L0,30 L-46,62 L-26,10 L-70,-22 L-16,-18 Z" fill="#fffbe6" stroke="#fbbf24" stroke-width="6" stroke-linejoin="round"/>
          <text x="0" y="12" text-anchor="middle" font-size="34" font-weight="900" fill="#b45309" font-family="'Be Vietnam Pro',sans-serif">BỤP!</text>
        </g>
        <g id="it-title" opacity="0">
          <text x="500" y="${FLOOR + 110}" text-anchor="middle" font-size="84" font-weight="900" fill="url(#it-gold)" stroke="#3b1d04" stroke-width="2" font-family="'Be Vietnam Pro',sans-serif" letter-spacing="1">ChessMate</text>
        </g>
        <g id="it-sparks"></g>
      </g>
      <rect id="it-flash" x="-1000" y="-1000" width="3000" height="3000" fill="#fff7d6" opacity="0"/>
    </svg>
    <button id="it-skip" type="button">${/^vi/i.test(navigator.language || "") ? "Bỏ qua" : "Skip"} ›</button>`;

  const $ = (id) => document.getElementById(id);
  const set = (id, v) => $(id).setAttribute('transform', v);
  // tia lấp lánh quanh con Mã khi nhảy lên
  const sparks = Array.from({ length: 14 }, (_, i) => {
    const a = (i / 14) * Math.PI * 2, r = 170 + (i % 3) * 40;
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    g.setAttribute('d', 'M0,-12 L3,-3 L12,0 L3,3 L0,12 L-3,3 L-12,0 L-3,-3 Z');
    g.setAttribute('fill', i % 2 ? '#fde68a' : '#ffffff');
    $('it-sparks').appendChild(g);
    return { g, a, r, d: (i % 5) * 0.05 };
  });
  // vệt mờ khi vua bay
  const trail = Array.from({ length: 5 }, () => {
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    g.innerHTML = `<g transform="scale(7) translate(-22.5,-43)">${KING}</g>`;
    g.setAttribute('opacity', '0');
    $('it-trail').appendChild(g);
    return g;
  });

  function kingPose(t) {
    const fly = seg(t, 1.0, 1.95);
    if (fly <= 0) {
      const breathe = Math.sin(t * 5) * 2;
      return { x: 330, y: FLOOR + breathe * 0.2, r: 0, s: 1 + breathe * 0.002, fly };
    }
    return { x: 330 - 1050 * fly, y: FLOOR - (1250 * fly - 700 * fly * fly), r: -760 * fly, s: 1 - 0.35 * fly, fly };
  }

  function render(t) {
    // ---- con Mã ----
    let nx, ny = FLOOR, nr = 0, sx = 1, sy = 1;
    const enter = seg(t, 0.1, 0.6);
    nx = lerp(1200, 700, easeOut(enter));
    ny -= Math.abs(Math.sin(enter * Math.PI * 2)) * 55 * (1 - enter);              // 2 nhịp nhảy khi chạy vào
    const wind = easeInOut(seg(t, 0.6, 0.84));
    nx += 40 * wind; nr += 16 * wind; sx *= 1 + 0.04 * wind; sy *= 1 - 0.06 * wind;  // lấy đà (ngả ra sau)
    const lunge = easeIn(seg(t, 0.84, 1.0));
    nx -= 300 * lunge; nr -= 36 * lunge; sy *= 1 + 0.06 * lunge;                       // lao tới húc
    const rec = easeOut(seg(t, 1.0, 1.4));
    nx += 70 * rec; nr += 20 * rec;
    const crouch = Math.sin(Math.PI * seg(t, 1.45, 1.65));
    sy *= 1 - 0.14 * crouch; sx *= 1 + 0.08 * crouch;                                  // nhún chuẩn bị nhảy
    const jump = seg(t, 1.62, 2.15);
    nx = lerp(nx, 500, easeOut(jump));
    ny -= 300 * easeOut(jump) - (jump >= 1 ? 0 : 0);
    nr = lerp(nr, 0, jump) + Math.sin(jump * Math.PI) * -8;
    const hover = t > 2.15 ? Math.sin((t - 2.15) * 6) * 6 : 0;
    ny += hover;
    // phóng to lao về phía màn hình
    const zoom = easeIn(seg(t, 2.4, 2.95));
    const zs = 1 + 9 * zoom;
    ny = lerp(ny, 470 + 157 * zs, zoom);   // giữ thân con Mã ở giữa màn hình khi phóng to
    set('it-knight', `translate(${nx},${ny}) rotate(${nr}) scale(${sx * zs},${sy * zs})`);
    const airborne = clamp((FLOOR - ny) / 300);
    $('it-nshadow').setAttribute('cx', nx);
    $('it-nshadow').setAttribute('rx', 130 * (1 - 0.55 * airborne));
    $('it-nshadow').setAttribute('opacity', String(0.45 * (1 - 0.6 * airborne) * (1 - zoom)));

    // ---- con Vua ----
    const k = kingPose(t);
    set('it-king', `translate(${k.x},${k.y}) rotate(${k.r}) scale(${k.s})`);
    $('it-kshadow').setAttribute('opacity', String(0.45 * (1 - k.fly * 3)));
    // mũ Noel bay khỏi đầu vua lúc bị đá
    const hf = seg(t, 1.0, 2.2);
    if (hf <= 0) set('it-hat', `translate(${k.x - 14},${k.y - 214}) rotate(-8)`);
    else { const hy = Math.min(FLOOR - 30, FLOOR - 214 - (900 * hf - 1100 * hf * hf)); set('it-hat', `translate(${330 - 14 - 260 * Math.min(hf, 0.9)},${hy}) rotate(${-8 + 540 * Math.min(hf, 0.9)})`); }
    // vệt mờ
    trail.forEach((g, i) => {
      const tt = t - (i + 1) * 0.035;
      const p = kingPose(tt);
      g.setAttribute('opacity', p.fly > 0 && k.fly < 1 ? String(0.22 - i * 0.04) : '0');
      g.setAttribute('transform', `translate(${p.x},${p.y}) rotate(${p.r}) scale(${p.s})`);
    });

    // ---- va chạm ----
    const hit = seg(t, 0.98, 1.3);
    $('it-hit').setAttribute('opacity', hit > 0 && hit < 1 ? String(1 - hit) : '0');
    set('it-hit', `translate(400,${FLOOR - 300}) scale(${0.5 + hit * 0.9}) rotate(${hit * 20})`);
    const shake = t > 1.0 && t < 1.3 ? (1 - seg(t, 1.0, 1.3)) * 16 : 0;
    set('it-cam', `translate(${Math.sin(t * 90) * shake},${Math.cos(t * 77) * shake * 0.6})`);

    // ---- hào quang, chữ, lấp lánh ----
    const glow = seg(t, 1.9, 2.25);
    $('it-halo').setAttribute('opacity', String(glow * (1 - zoom)));
    $('it-halo').setAttribute('cy', String(ny - 160));
    $('it-title').setAttribute('opacity', String(seg(t, 2.0, 2.3) * (1 - seg(t, 2.4, 2.6))));
    sparks.forEach((s, i) => {
      const u = seg(t, 1.95 + s.d, 2.6 + s.d);
      const r = s.r * (0.6 + 0.6 * easeOut(u));
      s.g.setAttribute('transform', `translate(${500 + Math.cos(s.a) * r},${ny - 160 + Math.sin(s.a) * r * 0.8}) rotate(${t * 200 + i * 30}) scale(${Math.sin(Math.PI * u) * 1.3})`);
    });
    $('it-flash').setAttribute('opacity', String(Math.max(t > 1.0 && t < 1.12 ? 0.35 * (1 - seg(t, 1.0, 1.12)) : 0, 0.85 * Math.sin(Math.PI * seg(t, 2.62, 3.0)))));
    // ---- mở vòng tròn vào app ----
    const open = easeIn(seg(t, 2.7, TOTAL));
    const R = open * 150;
    const mask = open > 0 ? `radial-gradient(circle at 50% 50%, transparent ${R}vmax, #000 ${R + 0.5}vmax)` : 'none';
    root.style.webkitMaskImage = mask; root.style.maskImage = mask;
  }

  let start = null, raf = 0, done = false, skipAt = null;
  function finish() {
    if (done) return; done = true;
    cancelAnimationFrame(raf);
    root.remove();
    document.documentElement.classList.remove('intro-on');
  }
  function frame(now) {
    if (start === null) start = now;
    let t = (now - start) / 1000;
    if (skipAt !== null) t = Math.max(t, 2.65 + (now - skipAt) / 1000 * 1.6);
    render(Math.min(t, TOTAL));
    if (t >= TOTAL) return finish();
    raf = requestAnimationFrame(frame);
  }
  const skip = () => { if (skipAt === null) skipAt = performance.now(); };
  root.addEventListener('pointerdown', skip);
  document.addEventListener('keydown', skip, { once: true });
  render(0);
  // ?intro=hold: đứng yên để quay video demo (điều khiển bằng __introRender)
  if (!/[?&]intro=hold/.test(location.search)) {
    raf = requestAnimationFrame(frame);
    // an toàn: nếu tab bị ẩn/treo thì vẫn gỡ màn mở đầu
    setTimeout(finish, 6000);
  }
  // dùng khi quay video demo
  window.__introRender = (t) => { cancelAnimationFrame(raf); render(t); };
})();
