// LỄ TRAO GIẢI VUA CỜ: nhân vật bước lên sân khấu, được đeo huy chương, bắt tay, nhận cúp; khán giả vỗ tay.
// Vẽ hoàn toàn bằng SVG + Web Audio (không cần ảnh/nhạc ngoài). Gọi: playKingCeremony({ name, elo }).
// Xem thử: mở trang với ?ceremony=demo
(function () {
  const FLOOR = 720;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, u) => a + (b - a) * u;
  const ease = (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
  const k = (t, a, b) => ease(clamp((t - a) / (b - a)));
  const rot = (x, y, deg) => { const r = deg * Math.PI / 180, c = Math.cos(r), s = Math.sin(r); return [x * c - y * s, x * s + y * c]; };
  const rnd = (a, b) => a + Math.random() * (b - a);

  // ---------- Bảng màu & hiệu ứng ----------
  const DEFS = `
  <defs>
    <radialGradient id="cm-skin" cx=".42" cy=".38" r=".72"><stop offset="0" stop-color="#f8d7bd"/><stop offset=".55" stop-color="#ebb692"/><stop offset="1" stop-color="#c88763"/></radialGradient>
    <linearGradient id="cm-skinL" x1="0" x2="1"><stop offset="0" stop-color="#b9785a"/><stop offset=".4" stop-color="#f0c3a1"/><stop offset=".7" stop-color="#e2a985"/><stop offset="1" stop-color="#ad6f50"/></linearGradient>
    <linearGradient id="cm-faceShade" x1="0" x2="1"><stop offset="0" stop-color="#7a3d20" stop-opacity=".18"/><stop offset=".35" stop-color="#7a3d20" stop-opacity="0"/><stop offset=".7" stop-color="#7a3d20" stop-opacity="0"/><stop offset="1" stop-color="#7a3d20" stop-opacity=".28"/></linearGradient>
    <linearGradient id="cm-hair" x1="0" y1="0" x2=".3" y2="1"><stop offset="0" stop-color="#5a3d2b"/><stop offset=".45" stop-color="#2e1d14"/><stop offset="1" stop-color="#140c07"/></linearGradient>
    <linearGradient id="cm-hair2" x1="0" y1="0" x2=".4" y2="1"><stop offset="0" stop-color="#9a4a26"/><stop offset=".5" stop-color="#5c2412"/><stop offset="1" stop-color="#2c0f06"/></linearGradient>
    <linearGradient id="cm-hairShine" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".35"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <linearGradient id="cm-suit" x1="0" x2="1"><stop offset="0" stop-color="#0d1430"/><stop offset=".3" stop-color="#25376a"/><stop offset=".5" stop-color="#30467f"/><stop offset=".7" stop-color="#25376a"/><stop offset="1" stop-color="#0d1430"/></linearGradient>
    <linearGradient id="cm-sleeve" x1="0" x2="1"><stop offset="0" stop-color="#101935"/><stop offset=".45" stop-color="#2f4478"/><stop offset="1" stop-color="#0f1733"/></linearGradient>
    <linearGradient id="cm-lapel" x1="0" x2="1"><stop offset="0" stop-color="#0a1128"/><stop offset="1" stop-color="#1b2850"/></linearGradient>
    <linearGradient id="cm-trouser" x1="0" x2="1"><stop offset="0" stop-color="#0b1128"/><stop offset=".5" stop-color="#202d55"/><stop offset="1" stop-color="#0b1128"/></linearGradient>
    <linearGradient id="cm-shoe" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a4a4a"/><stop offset=".35" stop-color="#151515"/><stop offset="1" stop-color="#000"/></linearGradient>
    <linearGradient id="cm-shirt" x1="0" x2="1"><stop offset="0" stop-color="#d5dde8"/><stop offset=".5" stop-color="#ffffff"/><stop offset="1" stop-color="#d5dde8"/></linearGradient>
    <linearGradient id="cm-tie" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e11d48"/><stop offset="1" stop-color="#7f1230"/></linearGradient>
    <linearGradient id="cm-gown" x1="0" x2="1"><stop offset="0" stop-color="#3f0410"/><stop offset=".16" stop-color="#9f1239"/><stop offset=".27" stop-color="#f43f5e"/><stop offset=".38" stop-color="#9f1239"/><stop offset=".52" stop-color="#6b0a1e"/><stop offset=".66" stop-color="#be123c"/><stop offset=".76" stop-color="#fb7185"/><stop offset=".86" stop-color="#881337"/><stop offset="1" stop-color="#3f0410"/></linearGradient>
    <linearGradient id="cm-bodice" x1="0" x2="1"><stop offset="0" stop-color="#5c0717"/><stop offset=".4" stop-color="#be123c"/><stop offset=".55" stop-color="#e11d48"/><stop offset="1" stop-color="#5c0717"/></linearGradient>
    <linearGradient id="cm-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fffbe0"/><stop offset=".22" stop-color="#fcd34d"/><stop offset=".48" stop-color="#b7791f"/><stop offset=".7" stop-color="#fde68a"/><stop offset="1" stop-color="#92400e"/></linearGradient>
    <linearGradient id="cm-goldV" x1="0" x2="1"><stop offset="0" stop-color="#8a5a0b"/><stop offset=".3" stop-color="#fde68a"/><stop offset=".5" stop-color="#fffbe6"/><stop offset=".65" stop-color="#f59e0b"/><stop offset="1" stop-color="#78350f"/></linearGradient>
    <linearGradient id="cm-ribbon" x1="0" x2="1"><stop offset="0" stop-color="#7f1d1d"/><stop offset=".5" stop-color="#ef4444"/><stop offset="1" stop-color="#7f1d1d"/></linearGradient>
    <linearGradient id="cm-floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a2416"/><stop offset=".25" stop-color="#1d120b"/><stop offset="1" stop-color="#0a0604"/></linearGradient>
    <linearGradient id="cm-floorSheen" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#ffe9c4" stop-opacity=".16"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <radialGradient id="cm-wall" cx=".5" cy=".45" r=".7"><stop offset="0" stop-color="#3b1d6e"/><stop offset=".6" stop-color="#170c3a"/><stop offset="1" stop-color="#07061a"/></radialGradient>
    <linearGradient id="cm-backdrop" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#05040f"/><stop offset="1" stop-color="#1a0b2e"/></linearGradient>
    <linearGradient id="cm-curtain" x1="0" x2=".07" spreadMethod="reflect"><stop offset="0" stop-color="#3b030b"/><stop offset=".55" stop-color="#b91c1c"/><stop offset="1" stop-color="#6b0712"/></linearGradient>
    <linearGradient id="cm-curtainShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".55"/><stop offset=".3" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></linearGradient>
    <linearGradient id="cm-beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffbe8" stop-opacity=".55"/><stop offset="1" stop-color="#fffbe8" stop-opacity="0"/></linearGradient>
    <radialGradient id="cm-spot"><stop offset="0" stop-color="#fff8e1" stop-opacity=".8"/><stop offset=".6" stop-color="#fff1c2" stop-opacity=".25"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
    <radialGradient id="cm-flash"><stop offset="0" stop-color="#fff" stop-opacity="1"/><stop offset=".3" stop-color="#eaf4ff" stop-opacity=".7"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
    <radialGradient id="cm-lamp"><stop offset="0" stop-color="#fffbe8"/><stop offset=".4" stop-color="#fde68a"/><stop offset="1" stop-color="#fde68a" stop-opacity="0"/></radialGradient>
    <pattern id="cm-led" width="9" height="9" patternUnits="userSpaceOnUse"><circle cx="4.5" cy="4.5" r="1.4" fill="#7c3aed" opacity=".35"/></pattern>
    <filter id="cm-glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="7" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    <filter id="cm-blur2"><feGaussianBlur stdDeviation="2"/></filter>
  </defs>`;

  // ---------- Nhân vật chính (vest xanh than, cà vạt đỏ) ----------
  function winnerSVG(name) {
    return `
    <g id="cm-w">
      <ellipse cx="0" cy="3" rx="62" ry="10" fill="#000" opacity=".5" filter="url(#cm-blur2)"/>
      <g id="cm-w-legL">
        <path d="M-29,-160 Q-13,-166 3,-160 L1,-82 Q-12,-77 -25,-82 Z" fill="url(#cm-trouser)"/>
        <path d="M-25,-84 L1,-84 L0,-12 L-22,-12 Z" fill="url(#cm-trouser)"/>
        <path d="M-12,-150 L-12,-14" stroke="#060a18" stroke-width="1.2" opacity=".7"/>
        <path d="M-27,-14 Q-31,3 -14,5 L6,5 Q15,3 9,-9 Q0,-16 -25,-14 Z" fill="url(#cm-shoe)"/>
        <ellipse cx="-12" cy="-7" rx="7" ry="2.2" fill="#fff" opacity=".35"/>
      </g>
      <g id="cm-w-legR">
        <path d="M-3,-160 Q13,-166 29,-160 L25,-82 Q12,-77 -1,-82 Z" fill="url(#cm-trouser)"/>
        <path d="M-1,-84 L25,-84 L22,-12 L0,-12 Z" fill="url(#cm-trouser)"/>
        <path d="M12,-150 L12,-14" stroke="#060a18" stroke-width="1.2" opacity=".7"/>
        <path d="M27,-14 Q31,3 14,5 L-6,5 Q-15,3 -9,-9 Q0,-16 25,-14 Z" fill="url(#cm-shoe)"/>
        <ellipse cx="12" cy="-7" rx="7" ry="2.2" fill="#fff" opacity=".35"/>
      </g>
      <g id="cm-w-body">
        <path d="M-11,-292 L11,-292 L12,-264 L-12,-264 Z" fill="url(#cm-skinL)"/>
        <path d="M-11,-282 Q0,-274 11,-282 L11,-276 Q0,-270 -11,-276 Z" fill="#a8664a" opacity=".55"/>
        <path d="M-47,-262 Q-52,-200 -41,-140 L-31,-127 L31,-127 L41,-140 Q52,-200 47,-262 Q24,-273 0,-271 Q-24,-273 -47,-262 Z" fill="url(#cm-suit)"/>
        <path d="M-15,-269 L15,-269 L4,-200 L0,-195 L-4,-200 Z" fill="url(#cm-shirt)"/>
        <path d="M-15,-269 L-5,-251 L-2,-266 Z M15,-269 L5,-251 L2,-266 Z" fill="#fff" stroke="#c9d2de" stroke-width=".8"/>
        <path d="M-5,-263 L5,-263 L4,-252 L-4,-252 Z" fill="#9f1239"/>
        <path d="M-4,-252 L4,-252 L7,-213 L0,-202 L-7,-213 Z" fill="url(#cm-tie)"/>
        <path d="M-3,-245 L5,-236 M-5,-232 L6,-222 M-6,-219 L5,-210" stroke="#fda4af" stroke-width="1.3" opacity=".45"/>
        <path d="M-16,-269 Q-29,-263 -33,-240 L-23,-236 L-31,-226 L-4,-192 L-13,-250 Z" fill="url(#cm-lapel)"/>
        <path d="M16,-269 Q29,-263 33,-240 L23,-236 L31,-226 L4,-192 L13,-250 Z" fill="url(#cm-lapel)"/>
        <path d="M-33,-240 L-23,-236 M33,-240 L23,-236" stroke="#3b4f86" stroke-width="1"/>
        <path d="M0,-194 L-2,-128" stroke="#070c1e" stroke-width="1.6"/>
        <circle cx="-4" cy="-178" r="2.6" fill="#05091a"/><circle cx="-4" cy="-158" r="2.6" fill="#05091a"/>
        <path d="M-38,-230 L-24,-230" stroke="#0a1128" stroke-width="2"/>
        <path d="M-37,-231 L-34,-238 L-31,-232 L-28,-239 L-25,-231 Z" fill="#fff"/>
        <path d="M-40,-165 L-22,-165 M22,-165 L40,-165" stroke="#0a1128" stroke-width="2"/>
        <g id="cm-w-medal" style="display:none">
          <path d="M-15,-270 L-8,-270 L3,-224 L-3,-222 Z" fill="url(#cm-ribbon)"/>
          <path d="M15,-270 L8,-270 L-3,-224 L3,-222 Z" fill="url(#cm-ribbon)"/>
          ${medalDisc(0, -208, 14)}
        </g>
        <g id="cm-w-head">
          <ellipse cx="-31" cy="-316" rx="6.5" ry="10.5" fill="url(#cm-skin)"/><path d="M-32,-322 Q-35,-316 -31,-309" stroke="#b47456" stroke-width="1.6" fill="none"/>
          <ellipse cx="31" cy="-316" rx="6.5" ry="10.5" fill="url(#cm-skin)"/><path d="M32,-322 Q35,-316 31,-309" stroke="#b47456" stroke-width="1.6" fill="none"/>
          <path d="M-30,-330 Q-31,-297 -18,-287 Q-8,-279 0,-279 Q8,-279 18,-287 Q31,-297 30,-330 Q28,-363 0,-365 Q-28,-363 -30,-330 Z" fill="url(#cm-skin)"/>
          <path d="M-30,-330 Q-31,-297 -18,-287 Q-8,-279 0,-279 Q8,-279 18,-287 Q31,-297 30,-330 Q28,-363 0,-365 Q-28,-363 -30,-330 Z" fill="url(#cm-faceShade)"/>
          <path d="M-18,-287 Q0,-276 18,-287 Q10,-283 0,-282 Q-10,-283 -18,-287 Z" fill="#a8664a" opacity=".35"/>
          <ellipse cx="-17" cy="-305" rx="7" ry="4" fill="#ef8b7b" opacity=".22"/><ellipse cx="17" cy="-305" rx="7" ry="4" fill="#ef8b7b" opacity=".22"/>
          <path d="M-34,-322 Q-37,-357 -12,-369 Q10,-378 29,-363 Q38,-350 34,-322 Q31,-341 25,-345 Q8,-353 -10,-351 Q-24,-349 -28,-335 Q-30,-328 -34,-322 Z" fill="url(#cm-hair)"/>
          <path d="M-14,-367 Q4,-384 28,-364 Q12,-372 -1,-363 Z" fill="url(#cm-hair)"/>
          <path d="M-20,-362 Q0,-374 22,-362" stroke="url(#cm-hairShine)" stroke-width="5" fill="none"/>
          <path d="M-31,-327 L-30,-310 L-27,-312 L-27,-330 Z M31,-327 L30,-310 L27,-312 L27,-330 Z" fill="#2e1d14"/>
          <path d="M-22,-335 Q-14,-340 -5,-336" stroke="#2a1a10" stroke-width="3.2" stroke-linecap="round" fill="none"/>
          <path d="M22,-335 Q14,-340 5,-336" stroke="#2a1a10" stroke-width="3.2" stroke-linecap="round" fill="none"/>
          <g id="cm-w-eyes">
            <ellipse cx="-13" cy="-324" rx="6.6" ry="3.9" fill="#fff"/><circle cx="-12.5" cy="-324" r="3" fill="#6b4226"/><circle cx="-12.5" cy="-324" r="1.5" fill="#0d0705"/><circle cx="-11.5" cy="-325.3" r=".9" fill="#fff"/>
            <ellipse cx="13" cy="-324" rx="6.6" ry="3.9" fill="#fff"/><circle cx="12.5" cy="-324" r="3" fill="#6b4226"/><circle cx="12.5" cy="-324" r="1.5" fill="#0d0705"/><circle cx="13.5" cy="-325.3" r=".9" fill="#fff"/>
          </g>
          <path d="M-20,-325 Q-13,-330.5 -6,-325.5 M20,-325 Q13,-330.5 6,-325.5" stroke="#2a170d" stroke-width="1.7" fill="none" stroke-linecap="round"/>
          <path d="M-19,-320.5 Q-13,-318 -7,-320.5 M19,-320.5 Q13,-318 7,-320.5" stroke="#c48a6a" stroke-width=".9" fill="none" opacity=".8"/>
          <path d="M-1,-321 Q-3,-308 -6,-304 Q0,-300 6,-304" stroke="#b37352" stroke-width="1.6" fill="none" stroke-linecap="round"/>
          <path d="M3,-320 Q5,-310 6,-305" stroke="#fff" stroke-width="1.2" opacity=".35" fill="none"/>
          <path id="cm-w-mouth" d="M-11,-293 Q0,-285 11,-293 Q0,-288 -11,-293 Z" fill="#fff" stroke="#8c3b2e" stroke-width="1.8" stroke-linejoin="round"/>
        </g>
        <g id="cm-w-armL">
          <path d="M-56,-263 Q-46,-273 -35,-262 L-37,-199 L-55,-199 Z" fill="url(#cm-sleeve)"/>
          <g id="cm-w-foreL">
            <path d="M-55,-202 L-37,-202 L-38,-146 L-54,-146 Z" fill="url(#cm-sleeve)"/>
            <path d="M-54,-149 L-38,-149 L-38,-142 L-54,-142 Z" fill="url(#cm-shirt)"/>
            <path d="M-53,-143 Q-57,-127 -49,-118 Q-41,-115 -38,-125 L-38,-143 Z" fill="url(#cm-skinL)"/>
            <path d="M-39,-138 Q-33,-133 -36,-126" stroke="#e7ad88" stroke-width="5" stroke-linecap="round" fill="none"/>
          </g>
        </g>
        <g id="cm-w-armR">
          <path d="M56,-263 Q46,-273 35,-262 L37,-199 L55,-199 Z" fill="url(#cm-sleeve)"/>
          <g id="cm-w-foreR">
            <path d="M55,-202 L37,-202 L38,-146 L54,-146 Z" fill="url(#cm-sleeve)"/>
            <path d="M54,-149 L38,-149 L38,-142 L54,-142 Z" fill="url(#cm-shirt)"/>
            <path d="M53,-143 Q57,-127 49,-118 Q41,-115 38,-125 L38,-143 Z" fill="url(#cm-skinL)"/>
            <path d="M39,-138 Q33,-133 36,-126" stroke="#e7ad88" stroke-width="5" stroke-linecap="round" fill="none"/>
          </g>
        </g>
      </g>
      <g id="cm-w-tag">
        <rect x="-70" y="-420" width="140" height="30" rx="15" fill="#000" opacity=".55"/>
        <text x="0" y="-399" text-anchor="middle" fill="#fde68a" font-size="16" font-weight="800">${esc(name)}</text>
      </g>
    </g>`;
  }

  // ---------- Người trao giải (váy dạ hội đỏ satin, tóc búi) ----------
  function hostSVG() {
    return `
    <g id="cm-h">
      <ellipse cx="0" cy="4" rx="84" ry="11" fill="#000" opacity=".5" filter="url(#cm-blur2)"/>
      <g id="cm-h-body">
        <g id="cm-h-skirt">
          <path d="M-27,-184 Q-42,-110 -71,-22 Q-82,2 -60,7 Q0,13 60,7 Q86,2 75,-22 Q45,-110 27,-184 Z" fill="url(#cm-gown)"/>
          <path d="M-8,-178 Q-18,-92 -32,5 M10,-178 Q24,-92 36,5 M-20,-150 Q-46,-70 -58,2 M22,-150 Q48,-70 62,3" stroke="#3f0410" stroke-width="2.2" fill="none" opacity=".45"/>
          <path d="M-14,-168 Q-28,-90 -44,2 M17,-168 Q32,-90 48,2" stroke="#fecdd3" stroke-width="2" fill="none" opacity=".35"/>
          <path d="M-60,7 Q0,15 60,7" stroke="#2a020a" stroke-width="3" fill="none" opacity=".6"/>
        </g>
        <path d="M-9,-298 L9,-298 L10,-276 L-10,-276 Z" fill="url(#cm-skinL)"/>
        <path d="M-41,-269 Q-21,-283 0,-281 Q21,-283 41,-269 L33,-262 Q17,-248 0,-251 Q-17,-248 -33,-262 Z" fill="url(#cm-skin)"/>
        <path d="M-33,-262 Q-35,-220 -27,-183 L27,-183 Q35,-220 33,-262 Q20,-240 6,-252 Q0,-246 -6,-252 Q-20,-240 -33,-262 Z" fill="url(#cm-bodice)"/>
        <path d="M-33,-262 Q-20,-240 -6,-252 Q0,-246 6,-252 Q20,-240 33,-262" stroke="#fda4af" stroke-width="1.4" fill="none" opacity=".6"/>
        <path d="M-28,-188 L28,-188 L27,-178 L-27,-178 Z" fill="url(#cm-gold)"/>
        <circle cx="0" cy="-183" r="6" fill="url(#cm-gold)" stroke="#92400e" stroke-width="1"/>
        <path d="M-17,-279 Q0,-260 17,-279" stroke="url(#cm-gold)" stroke-width="2.2" fill="none"/>
        <path d="M0,-266 L-4,-260 L0,-252 L4,-260 Z" fill="#e0f2fe" stroke="#fde68a" stroke-width="1"/>
        <g id="cm-h-head">
          <circle cx="0" cy="-366" r="16" fill="url(#cm-hair2)"/>
          <path d="M-9,-376 Q0,-382 9,-376" stroke="#c2643a" stroke-width="2.5" fill="none" opacity=".6"/>
          <ellipse cx="-27" cy="-318" rx="5.5" ry="9" fill="url(#cm-skin)"/><ellipse cx="27" cy="-318" rx="5.5" ry="9" fill="url(#cm-skin)"/>
          <path d="M-27,-306 L-27,-296" stroke="#fcd34d" stroke-width="1.5"/><circle cx="-27" cy="-293" r="3.4" fill="url(#cm-gold)"/>
          <path d="M27,-306 L27,-296" stroke="#fcd34d" stroke-width="1.5"/><circle cx="27" cy="-293" r="3.4" fill="url(#cm-gold)"/>
          <path d="M-26,-330 Q-27,-300 -15,-291 Q-7,-284 0,-284 Q7,-284 15,-291 Q27,-300 26,-330 Q24,-359 0,-361 Q-24,-359 -26,-330 Z" fill="url(#cm-skin)"/>
          <path d="M-26,-330 Q-27,-300 -15,-291 Q-7,-284 0,-284 Q7,-284 15,-291 Q27,-300 26,-330 Q24,-359 0,-361 Q-24,-359 -26,-330 Z" fill="url(#cm-faceShade)"/>
          <ellipse cx="-14" cy="-306" rx="6.5" ry="3.8" fill="#f08a8a" opacity=".3"/><ellipse cx="14" cy="-306" rx="6.5" ry="3.8" fill="#f08a8a" opacity=".3"/>
          <path d="M-30,-318 Q-35,-358 0,-364 Q33,-360 30,-316 Q25,-345 8,-348 Q-6,-347 -16,-337 Q-24,-330 -30,-318 Z" fill="url(#cm-hair2)"/>
          <path d="M-29,-322 Q-33,-300 -28,-290 Q-26,-306 -25,-318 Z" fill="url(#cm-hair2)"/>
          <path d="M-18,-355 Q2,-366 22,-350" stroke="url(#cm-hairShine)" stroke-width="5" fill="none"/>
          <path d="M-19,-336 Q-12,-341 -4,-337 M19,-336 Q12,-341 4,-337" stroke="#4a1f10" stroke-width="2.2" stroke-linecap="round" fill="none"/>
          <g id="cm-h-eyes">
            <ellipse cx="-11" cy="-325" rx="5.8" ry="3.6" fill="#fff"/><circle cx="-10.6" cy="-325" r="2.7" fill="#3f6212"/><circle cx="-10.6" cy="-325" r="1.3" fill="#0d0705"/><circle cx="-9.7" cy="-326.2" r=".8" fill="#fff"/>
            <ellipse cx="11" cy="-325" rx="5.8" ry="3.6" fill="#fff"/><circle cx="10.6" cy="-325" r="2.7" fill="#3f6212"/><circle cx="10.6" cy="-325" r="1.3" fill="#0d0705"/><circle cx="11.5" cy="-326.2" r=".8" fill="#fff"/>
          </g>
          <path d="M-18,-325.5 Q-11,-331.5 -4,-326 L-3,-328 M18,-325.5 Q11,-331.5 4,-326 L3,-328" stroke="#1a0b05" stroke-width="2.3" fill="none" stroke-linecap="round"/>
          <path d="M-18,-326 L-21,-328 M18,-326 L21,-328" stroke="#1a0b05" stroke-width="1.4" stroke-linecap="round"/>
          <path d="M-17,-328 Q-11,-333 -5,-329 M17,-328 Q11,-333 5,-329" stroke="#a78bfa" stroke-width="1.6" opacity=".35" fill="none"/>
          <path d="M-1,-321 Q-2,-310 -5,-307 Q0,-304 5,-307" stroke="#b37352" stroke-width="1.4" fill="none" stroke-linecap="round"/>
          <path d="M-9,-296 Q0,-301 9,-296 Q0,-288 -9,-296 Z" fill="#be123c"/>
          <path d="M-8,-296 Q0,-293 8,-296" stroke="#fff" stroke-width="1.6" fill="none" opacity=".85"/>
          <path d="M-4,-299 Q0,-300 4,-299" stroke="#fda4af" stroke-width="1" fill="none"/>
        </g>
        <g id="cm-h-armL">
          <path d="M-46,-265 Q-38,-273 -30,-262 L-33,-203 L-45,-203 Z" fill="url(#cm-skinL)"/>
          <g id="cm-h-foreL">
            <path d="M-45,-206 L-33,-206 L-34,-150 L-44,-150 Z" fill="url(#cm-skinL)"/>
            <path d="M-45,-160 L-33,-160 L-33,-154 L-45,-154 Z" fill="url(#cm-gold)"/>
            <path d="M-45,-152 Q-48,-136 -40,-129 Q-33,-129 -33,-140 L-33,-152 Z" fill="url(#cm-skinL)"/>
          </g>
        </g>
        <g id="cm-h-armR">
          <path d="M46,-265 Q38,-273 30,-262 L33,-203 L45,-203 Z" fill="url(#cm-skinL)"/>
          <g id="cm-h-foreR">
            <path d="M45,-206 L33,-206 L34,-150 L44,-150 Z" fill="url(#cm-skinL)"/>
            <path d="M45,-160 L33,-160 L33,-154 L45,-154 Z" fill="url(#cm-gold)"/>
            <path d="M45,-152 Q48,-136 40,-129 Q33,-129 33,-140 L33,-152 Z" fill="url(#cm-skinL)"/>
          </g>
        </g>
      </g>
    </g>`;
  }

  function medalDisc(cx, cy, r) {
    return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#cm-gold)" stroke="#92400e" stroke-width="1.4"/>
      <circle cx="${cx}" cy="${cy}" r="${r * 0.72}" fill="none" stroke="#fef3c7" stroke-width="1.1" opacity=".8"/>
      <path d="M${cx - r * .45},${cy + r * .25} L${cx - r * .5},${cy - r * .3} L${cx - r * .2},${cy - r * .05} L${cx},${cy - r * .45} L${cx + r * .2},${cy - r * .05} L${cx + r * .5},${cy - r * .3} L${cx + r * .45},${cy + r * .25} Z" fill="#b45309" opacity=".85"/>
      <ellipse cx="${cx - r * .35}" cy="${cy - r * .4}" rx="${r * .25}" ry="${r * .12}" fill="#fff" opacity=".7" transform="rotate(-35 ${cx - r * .35} ${cy - r * .4})"/>`;
  }
  const MEDAL_HELD = `<g id="cm-medal">
      <path d="M-9,0 L-3,44 L3,44 L9,0 L4,0 L0,36 L-4,0 Z" fill="url(#cm-ribbon)"/>
      ${medalDisc(0, 57, 14)}
    </g>`;
  const TROPHY = `<g id="cm-trophy">
      <path d="M-27,46 L27,46 L23,24 L-23,24 Z" fill="#111" stroke="#3f3f46" stroke-width="1"/>
      <rect x="-15" y="29" width="30" height="10" rx="2" fill="url(#cm-gold)"/>
      <path d="M-8,24 L8,24 L4,-3 L-4,-3 Z" fill="url(#cm-goldV)"/>
      <ellipse cx="0" cy="8" rx="10" ry="4" fill="url(#cm-gold)"/>
      <path d="M-31,-50 Q-52,-46 -46,-25 Q-42,-14 -24,-17" stroke="url(#cm-goldV)" stroke-width="6" fill="none" stroke-linecap="round"/>
      <path d="M31,-50 Q52,-46 46,-25 Q42,-14 24,-17" stroke="url(#cm-goldV)" stroke-width="6" fill="none" stroke-linecap="round"/>
      <path d="M-33,-58 Q-33,-13 0,-3 Q33,-13 33,-58 Z" fill="url(#cm-goldV)"/>
      <ellipse cx="0" cy="-58" rx="33" ry="6.5" fill="#fde68a" stroke="#b45309" stroke-width="1.2"/>
      <path d="M-17,-61 Q0,-77 17,-61 Z" fill="url(#cm-gold)"/>
      <path d="M-7,-73 L7,-73 L9,-88 L4,-83 L0,-92 L-4,-83 L-9,-88 Z" fill="url(#cm-gold)" stroke="#92400e" stroke-width=".8"/>
      <path d="M-1.6,-100 h3.2 v4 h4 v3.2 h-4 v4 h-3.2 v-4 h-4 v-3.2 h4 z" fill="#fde68a"/>
      <path d="M-22,-52 Q-24,-27 -10,-13" stroke="#fff" stroke-width="4" fill="none" opacity=".6" stroke-linecap="round"/>
      <g id="cm-sparkle" opacity="0">${[[-40, -70], [42, -84], [-12, -112], [30, -30], [-46, -20]].map(([x, y], i) => `<path class="cm-spk" data-i="${i}" d="M${x},${y - 8} L${x + 2},${y - 2} L${x + 8},${y} L${x + 2},${y + 2} L${x},${y + 8} L${x - 2},${y + 2} L${x - 8},${y} L${x - 2},${y - 2} Z" fill="#fffbe6"/>`).join('')}</g>
    </g>`;

  // ---------- Khán giả (nhìn từ phía sau) ----------
  const SHIRTS = ['#1e3a8a', '#991b1b', '#065f46', '#4c1d95', '#334155', '#9a3412', '#0f766e', '#be185d', '#1f2937', '#a16207', '#4338ca', '#e5e7eb'];
  const HAIRS = ['#1c1917', '#3f2a1d', '#0c0a09', '#6b4423', '#a16207', '#27272a', '#78350f', '#57534e'];
  function crowdSVG(i, x, y, s) {
    const shirt = SHIRTS[i % SHIRTS.length], hair = HAIRS[(i * 7) % HAIRS.length];
    const style = i % 5; // 0,1 tóc ngắn, 2 tóc dài, 3 mũ lưỡi trai, 4 tóc buộc
    const skin = ['#e8b48f', '#c98d68', '#f1c9a8', '#a86f4c'][i % 4];
    // Nhìn từ phía sau: tóc phủ kín sau đầu, chỉ lộ gáy và vành tai
    const cover = `<path d="M-24,-88 Q-26,-121 0,-123 Q26,-121 24,-88 Q23,-72 14,-67 Q0,-63 -14,-67 Q-23,-72 -24,-88 Z" fill="${hair}"/>`;
    const shine = `<path d="M-12,-114 Q0,-119 12,-114" stroke="#fff" stroke-opacity=".14" stroke-width="4" fill="none"/>`;
    const hairPath = style === 2
      ? `<path d="M-25,-92 Q-27,-123 0,-124 Q27,-123 25,-92 Q29,-50 22,-28 Q0,-22 -22,-28 Q-29,-50 -25,-92 Z" fill="${hair}"/>${shine}`
      : style === 3
        ? `${cover}<path d="M-25,-96 Q-25,-126 0,-127 Q25,-126 25,-96 Q0,-102 -25,-96 Z" fill="${SHIRTS[(i + 3) % SHIRTS.length]}"/><path d="M-9,-99 Q0,-92 9,-99 L8,-94 Q0,-88 -8,-94 Z" fill="#000" opacity=".35"/>`
        : style === 4
          ? `${cover}<path d="M-6,-74 Q-10,-50 -4,-30 Q0,-26 4,-30 Q10,-50 6,-74 Z" fill="${hair}"/><rect x="-6" y="-78" width="12" height="5" rx="2" fill="${SHIRTS[(i + 5) % SHIRTS.length]}"/>${shine}`
          : `${cover}${shine}`;
    return `<g id="cm-c${i}" transform="translate(${x},${y}) scale(${s})">
      <g id="cm-c${i}-l"><path d="M-38,-48 Q-44,-90 -34,-120 L-24,-118 Q-30,-88 -26,-52 Z" fill="${shirt}"/><ellipse cx="-30" cy="-126" rx="7.5" ry="9" fill="${skin}"/></g>
      <g id="cm-c${i}-r"><path d="M38,-48 Q44,-90 34,-120 L24,-118 Q30,-88 26,-52 Z" fill="${shirt}"/><ellipse cx="30" cy="-126" rx="7.5" ry="9" fill="${skin}"/></g>
      <path d="M-56,20 Q-58,-34 -36,-50 Q0,-62 36,-50 Q58,-34 56,20 Z" fill="${shirt}"/>
      <path d="M-56,20 Q-58,-34 -36,-50 Q0,-62 36,-50 Q58,-34 56,20 Z" fill="#000" opacity=".28"/>
      <path d="M-9,-66 L9,-66 L10,-50 L-10,-50 Z" fill="${skin}"/>
      <ellipse cx="0" cy="-92" rx="23" ry="27" fill="${skin}"/>
      <ellipse cx="-23" cy="-92" rx="4" ry="7" fill="${skin}"/><ellipse cx="23" cy="-92" rx="4" ry="7" fill="${skin}"/>
      ${hairPath}
      <ellipse cx="-8" cy="-112" rx="9" ry="4" fill="#fff" opacity=".12"/>
    </g>`;
  }

  // ---------- Sân khấu ----------
  function stageSVG(name) {
    const lamps = [80, 230, 380, 620, 770, 920];
    const crowd = [];
    let n = 0;
    for (let x = -560; x <= 1560; x += 92) crowd.push(crowdSVG(n++, x + (n % 2) * 10, 950, 0.78 + (n % 3) * 0.04));
    const back = crowd.join('');
    const front = [];
    for (let x = -520; x <= 1520; x += 112) front.push(crowdSVG(n++, x, 1040, 1.02 + (n % 2) * 0.05));
    return `
    <rect x="-1200" y="-200" width="3400" height="1400" fill="url(#cm-backdrop)"/>
    <rect x="170" y="84" width="660" height="370" rx="14" fill="url(#cm-wall)" stroke="#4c1d95" stroke-width="3"/>
    <rect x="170" y="84" width="660" height="370" rx="14" fill="url(#cm-led)"/>
    <g transform="translate(0,-18)"><g id="cm-wallGlow" opacity=".6" filter="url(#cm-glow)">
      <path d="M440,250 L428,178 L466,212 L500,160 L534,212 L572,178 L560,250 Z" fill="url(#cm-gold)"/>
    </g>
    <path d="M440,250 L428,178 L466,212 L500,160 L534,212 L572,178 L560,250 Z" fill="url(#cm-gold)" stroke="#fef3c7" stroke-width="2"/>
    <rect x="438" y="252" width="124" height="14" rx="4" fill="url(#cm-gold)"/>
    <circle cx="428" cy="176" r="7" fill="#fde68a"/><circle cx="500" cy="157" r="8" fill="#fde68a"/><circle cx="572" cy="176" r="7" fill="#fde68a"/></g>
    <text id="cm-wallText" x="500" y="300" transform="translate(0,-24)" text-anchor="middle" font-size="74" font-weight="900" fill="url(#cm-goldV)" stroke="#78350f" stroke-width="1.5" letter-spacing="6" opacity="0">${esc(t('rank.tier.king').toUpperCase())}</text>
    <text x="500" y="122" text-anchor="middle" font-size="18" font-weight="800" fill="#c4b5fd" letter-spacing="8">CHESSMATE CHAMPIONSHIP</text>
    <g id="cm-beams" style="mix-blend-mode:screen">${lamps.map((x, i) => `<polygon id="cm-beam${i}" points="${x - 10},58 ${x + 10},58 ${x + 120},${FLOOR} ${x - 120},${FLOOR}" fill="url(#cm-beam)" opacity=".22"/>`).join('')}</g>
    <polygon id="cm-follow" points="490,0 510,0 560,${FLOOR} 440,${FLOOR}" fill="url(#cm-beam)" opacity="0" style="mix-blend-mode:screen"/>
    <rect x="-1200" y="34" width="3400" height="22" fill="#27272a"/>
    <path d="M-1200,38 L2200,38 M-1200,52 L2200,52" stroke="#52525b" stroke-width="2"/>
    ${lamps.map(x => `<g><rect x="${x - 14}" y="50" width="28" height="16" rx="4" fill="#18181b"/><circle cx="${x}" cy="66" r="16" fill="url(#cm-lamp)"/></g>`).join('')}
    <polygon points="-1200,${FLOOR} 2200,${FLOOR} 2200,820 -1200,820" fill="url(#cm-floor)"/>
    <rect x="-1200" y="${FLOOR}" width="3400" height="40" fill="url(#cm-floorSheen)"/>
    <rect x="-1200" y="818" width="3400" height="8" fill="url(#cm-goldV)"/>
    <rect x="-1200" y="826" width="3400" height="60" fill="#0a0604"/>
    <ellipse id="cm-spot" cx="300" cy="${FLOOR + 2}" rx="130" ry="26" fill="url(#cm-spot)" opacity="0" style="mix-blend-mode:screen"/>
    <g id="cm-pedestal" transform="translate(700,${FLOOR})">
      <ellipse cx="0" cy="3" rx="44" ry="8" fill="#000" opacity=".5"/>
      <path d="M-38,0 L38,0 L31,-110 L-31,-110 Z" fill="#111"/>
      <path d="M-38,0 L38,0 L31,-110 L-31,-110 Z" fill="url(#cm-floorSheen)"/>
      <rect x="-40" y="-116" width="80" height="8" rx="2" fill="url(#cm-goldV)"/>
      <rect x="-38" y="-6" width="76" height="6" fill="url(#cm-goldV)"/>
      <text x="0" y="-52" text-anchor="middle" font-size="13" font-weight="900" fill="#fde68a" letter-spacing="2">2026</text>
    </g>
    <g id="cm-hWrap">${hostSVG()}</g>
    <g id="cm-wWrap">${winnerSVG(name)}</g>
    <g id="cm-props">${TROPHY}${MEDAL_HELD}</g>
    <g id="cm-curtainL"><rect x="-1400" y="-20" width="1900" height="860" fill="url(#cm-curtain)"/><rect x="-1400" y="-20" width="1900" height="860" fill="url(#cm-curtainShade)"/><path d="M500,-20 L500,840" stroke="#2a0207" stroke-width="6"/></g>
    <g id="cm-curtainR"><rect x="500" y="-20" width="1900" height="860" fill="url(#cm-curtain)"/><rect x="500" y="-20" width="1900" height="860" fill="url(#cm-curtainShade)"/><path d="M500,-20 L500,840" stroke="#2a0207" stroke-width="6"/></g>
    <g>
      <rect x="-1200" y="-20" width="3400" height="58" fill="url(#cm-curtain)"/>
      <path d="${Array.from({ length: 70 }, (_, i) => { const x = -1200 + i * 50; return `M${x},38 Q${x + 25},78 ${x + 50},38`; }).join(' ')}" fill="#991b1b" stroke="#5c0a10" stroke-width="2"/>
      <path d="${Array.from({ length: 70 }, (_, i) => { const x = -1200 + i * 50; return `M${x},40 Q${x + 25},80 ${x + 50},40`; }).join(' ')}" fill="none" stroke="url(#cm-goldV)" stroke-width="3"/>
    </g>
    <g id="cm-crowdBack">${back}</g>
    <g id="cm-flashes"></g>
    <g id="cm-crowdFront">${front}</g>
    <rect id="cm-whiteout" x="-1200" y="-200" width="3400" height="1400" fill="#fff" opacity="0" pointer-events="none"/>`;
  }

  // ---------- Âm thanh ----------
  function makeAudio() {
    const ctx = window.getAudioContext && getAudioContext();
    const enabled = !(typeof isSoundEnabled !== 'undefined' && !isSoundEnabled);
    if (!ctx || !enabled) return null;
    const vol = window.SETTINGS ? SETTINGS.volume : 0.8;
    const out = ctx.createGain(); out.gain.value = 0.9 * vol; out.connect(ctx.destination);
    const nb = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const noise = (t, dur, type, freq, q, amp, attack = 0.002) => {
      const src = ctx.createBufferSource(); src.buffer = nb; src.loop = true;
      const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(amp, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(f); f.connect(g); g.connect(out); src.start(t, Math.random()); src.stop(t + dur + 0.05);
      return { f, g };
    };
    const A = {
      ctx, out,
      drumroll(t0, dur) {
        for (let x = 0; x < dur; x += 0.045) noise(t0 + x, 0.09, 'lowpass', 220, 0.8, 0.08 + 0.32 * (x / dur));
        const o = ctx.createOscillator(); o.frequency.value = 68; const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.25, t0 + dur); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur + 0.6);
        o.connect(g); g.connect(out); o.start(t0); o.stop(t0 + dur + 0.7);
      },
      crash(t) { noise(t, 2.4, 'highpass', 5000, 0.5, 0.35, 0.003); noise(t, 0.5, 'bandpass', 900, 1, 0.2); },
      brass(t, midi, dur, amp = 0.12) {
        const f = 440 * Math.pow(2, (midi - 69) / 12);
        const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 2;
        lp.frequency.setValueAtTime(600, t); lp.frequency.linearRampToValueAtTime(2800, t + 0.06); lp.frequency.exponentialRampToValueAtTime(1500, t + dur);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(amp, t + 0.035); g.gain.setValueAtTime(amp * 0.8, t + Math.max(0.05, dur - 0.08)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.12);
        [-6, 0, 7].forEach(dt => {
          const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = dt;
          const vib = ctx.createOscillator(); vib.frequency.value = 5.5; const vg = ctx.createGain(); vg.gain.value = 6; vib.connect(vg); vg.connect(o.detune);
          o.connect(lp); o.start(t); o.stop(t + dur + 0.15); vib.start(t); vib.stop(t + dur + 0.15);
        });
        lp.connect(g); g.connect(out);
      },
      // Kèn hiệu (giai điệu tự sáng tác)
      fanfare(t0, big = false) {
        const b = 0.2;
        const notes = big
          ? [[67, 0, .5], [72, .5, .5], [76, 1, .5], [79, 1.5, 3]]
          : [[67, 0, .33], [67, .33, .33], [67, .66, .33], [72, 1, 1.5], [76, 2.5, .5], [79, 3, .5], [76, 3.5, .5], [79, 4, 3]];
        notes.forEach(([m, s, du]) => { this.brass(t0 + s * b * 2, m, du * b * 2, 0.11); this.brass(t0 + s * b * 2, m - 12, du * b * 2, 0.06); });
        const end = t0 + notes[notes.length - 1][1] * b * 2;
        [60, 64, 67].forEach(m => this.brass(end, m, 1.6, 0.05));
      },
      clap(t, amp) { noise(t, 0.05 + Math.random() * 0.04, 'bandpass', 900 + Math.random() * 1600, 1.2, amp, 0.001); },
      cheer(t, dur, amp = 0.16) {
        for (let v = 0; v < 6; v++) {
          const s = t + rnd(0, 0.3);
          const { f } = noise(s, dur, 'bandpass', rnd(500, 900), 6, amp * rnd(0.5, 1), 0.25);
          f.frequency.setValueAtTime(rnd(450, 700), s); f.frequency.linearRampToValueAtTime(rnd(900, 1400), s + dur * 0.4); f.frequency.linearRampToValueAtTime(rnd(600, 900), s + dur);
        }
        noise(t, dur, 'lowpass', 700, 0.7, amp * 0.8, 0.3);
      },
      bell(t, midi, amp = 0.12, dur = 1.6) {
        const f = 440 * Math.pow(2, (midi - 69) / 12);
        [[1, 1], [2.76, 0.4], [5.4, 0.15]].forEach(([mul, a]) => {
          const o = ctx.createOscillator(); o.frequency.value = f * mul; const g = ctx.createGain();
          g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(amp * a, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + dur / mul);
          o.connect(g); g.connect(out); o.start(t); o.stop(t + dur);
        });
      },
      shutter(t) { noise(t, 0.03, 'highpass', 3000, 0.7, 0.12); noise(t + 0.06, 0.04, 'highpass', 2500, 0.7, 0.1); },
      stop() { const n = ctx.currentTime; out.gain.cancelScheduledValues(n); out.gain.setTargetAtTime(0, n, 0.15); setTimeout(() => { try { out.disconnect(); } catch (e) {} }, 1500); }
    };
    return A;
  }

  // ---------- Pháo giấy ----------
  function confettiLayer(canvas) {
    const c = canvas.getContext('2d'); const P = [];
    const COLORS = ['#fde047', '#f59e0b', '#ef4444', '#22c55e', '#3b82f6', '#a855f7', '#ec4899', '#ffffff'];
    const resize = () => { const dpr = Math.min(2, devicePixelRatio || 1); canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr; c.setTransform(dpr, 0, 0, dpr, 0, 0); };
    resize();
    return {
      resize,
      burst(x, y, n, angle, spread, speed) {
        for (let i = 0; i < n; i++) {
          const a = angle + rnd(-spread, spread), v = speed * rnd(0.55, 1.1);
          P.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: rnd(0, 6.28), vr: rnd(-12, 12), w: rnd(6, 11), h: rnd(3, 6), c: COLORS[(Math.random() * COLORS.length) | 0], f: rnd(0, 6.28), life: rnd(3.5, 6) });
        }
      },
      rain(n) { for (let i = 0; i < n; i++) P.push({ x: rnd(0, innerWidth), y: rnd(-innerHeight * 0.6, -10), vx: rnd(-30, 30), vy: rnd(60, 160), r: rnd(0, 6.28), vr: rnd(-10, 10), w: rnd(6, 11), h: rnd(3, 6), c: COLORS[(Math.random() * COLORS.length) | 0], f: rnd(0, 6.28), life: 7 }); },
      step(dt) {
        c.clearRect(0, 0, innerWidth, innerHeight);
        for (let i = P.length - 1; i >= 0; i--) {
          const p = P[i];
          p.vy += 260 * dt; p.vx *= (1 - 1.6 * dt); p.vy *= (1 - 1.2 * dt);
          p.x += p.vx * dt + Math.sin(p.f) * 18 * dt; p.y += p.vy * dt; p.r += p.vr * dt; p.f += dt * 5; p.life -= dt;
          if (p.life <= 0 || p.y > innerHeight + 30) { P.splice(i, 1); continue; }
          c.save(); c.translate(p.x, p.y); c.rotate(p.r); c.scale(1, Math.cos(p.f));
          c.globalAlpha = Math.min(1, p.life); c.fillStyle = p.c; c.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); c.restore();
        }
      }
    };
  }

  // ---------- Diễn hoạt ----------
  let running = null;
  window.playKingCeremony = function (opts = {}) {
    if (running && document.getElementById('ceremony')) return running.promise;
    running = null;
    const name = opts.name || (window.accountName && accountName()) || t('ceremony.you');
    const elo = opts.elo || '';
    const root = document.createElement('div');
    root.id = 'ceremony';
    root.innerHTML = `
      <svg id="cm-svg" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet">${DEFS}${stageSVG(name)}</svg>
      <canvas id="cm-fx"></canvas>
      <button id="cm-skip" class="cm-skip">${esc(t('ceremony.skip'))} <i class="fa-solid fa-forward"></i></button>
      <div id="cm-card" class="cm-card">
        <div class="cm-crown">👑</div>
        <div class="cm-title">${esc(t('ceremony.title'))}</div>
        <div class="cm-sub">${esc(t('ceremony.reached'))}</div>
        <div class="cm-rank">${esc(t('rank.tier.king'))}${elo ? ` <span>• Elo ${esc(elo)}</span>` : ''}</div>
        <div class="cm-desc">${esc(t('ceremony.desc'))}</div>
        <button id="cm-close" class="cm-btn">${esc(t('ceremony.close'))}</button>
      </div>`;
    document.body.appendChild(root);
    document.body.classList.add('ceremony-on');
    if (window.MUSIC) MUSIC.update();
    const svg = root.querySelector('#cm-svg');
    const $ = (id) => svg.getElementById ? svg.getElementById(id) : svg.querySelector('#' + id);
    const setT = (id, v) => { const e = typeof id === 'string' ? $(id) : id; if (e) e.setAttribute('transform', v); };

    // Khung nhìn: màn dọc (điện thoại) thu hẹp vào giữa sân khấu
    function fitView() {
      const a = innerWidth / innerHeight;
      if (a < 0.8) { const w = Math.max(440, 1000 * a * 1.02); svg.setAttribute('viewBox', `${525 - w / 2} 60 ${w} 960`); }
      else svg.setAttribute('viewBox', '0 0 1000 1000');
      fx.resize();
    }
    const fx = confettiLayer(root.querySelector('#cm-fx'));
    fitView();
    window.addEventListener('resize', fitView);

    const audio = opts.freezeAt != null ? null : makeAudio(); // freezeAt: dừng hình tại giây đó (dùng để kiểm tra)
    const T0 = audio ? audio.ctx.currentTime + 0.15 : 0;
    const crowd = [...svg.querySelectorAll('[id^="cm-c"]')].filter(e => /^cm-c\d+$/.test(e.id)).map((g, i) => ({
      g, l: $(g.id + '-l'), r: $(g.id + '-r'), base: g.getAttribute('transform'), ph: rnd(0, 6.28), sp: rnd(3.2, 4.6), up: Math.random() < 0.18, i
    }));
    const flashes = $('cm-flashes');

    // Lên lịch âm thanh
    if (audio) {
      audio.drumroll(T0 + 0.1, 1.3);
      audio.crash(T0 + 1.4);
      audio.fanfare(T0 + 1.45);
      audio.bell(T0 + 6.25, 88, 0.14); audio.bell(T0 + 6.35, 93, 0.1);
      audio.cheer(T0 + 6.2, 2.2, 0.14);
      [10.9, 11.0, 11.1, 11.2].forEach((s, i) => audio.bell(T0 + s, [84, 88, 91, 96][i], 0.1));
      audio.fanfare(T0 + 10.85, true);
      audio.crash(T0 + 10.85);
      audio.cheer(T0 + 10.8, 3.5, 0.2);
    }
    const crowdLevel = (t) => t < 1.4 ? 0.15 : t < 4.6 ? 0.75 : t < 6.1 ? 0.35 : t < 7.2 ? 1 : t < 10.7 ? 0.55 : t < 14 ? 1 : 0.7;
    let clapClock = 0;

    // Tư thế
    const W = { x: 150 }, H = { x: 590 };
    const armFK = (ox, oy, S, E0, H0, s, e) => {
      const [ex, ey] = rot(E0[0] - S[0], E0[1] - S[1], s);
      const [hx, hy] = rot(H0[0] - E0[0], H0[1] - E0[1], s + e);
      return [ox + S[0] + ex + hx, oy + S[1] + ey + hy];
    };
    const WL = { S: [-44, -262], E: [-46, -200], H: [-46, -128] }, WR = { S: [44, -262], E: [46, -200], H: [46, -128] };
    const HL = { S: [-38, -262], E: [-39, -204], H: [-39, -137] }, HR = { S: [38, -262], E: [39, -204], H: [39, -137] };
    const TROPHY_HOME = [700, FLOOR - 162];
    let blinkW = 2.2, blinkH = 3.1, flashT = 0.9;
    const start = performance.now();
    let last = start, stopped = false, cardShown = false;

    function frame(now) {
      if (stopped) return;
      // Đồng hồ hình: theo âm thanh khi đang phát (khớp tiếng), nếu không thì theo thời gian thực
      const t = opts.freezeAt != null ? opts.freezeAt : audio && audio.ctx.state === 'running' ? audio.ctx.currentTime - T0 : (now - start) / 1000;
      const dt = Math.min(0.05, (now - last) / 1000); last = now;

      // Rèm mở
      const cu = k(t, 0.3, 1.7);
      setT('cm-curtainL', `translate(${-340 * cu - 700 * k(t, 1.7, 2.6) * 0},0)`);
      setT('cm-curtainR', `translate(${340 * cu},0)`);
      $('cm-wallText').setAttribute('opacity', String(k(t, 1.4, 2.2)));
      $('cm-wallGlow').setAttribute('opacity', String(0.45 + 0.25 * Math.sin(t * 3) + (t > 10.8 ? 0.4 * Math.max(0, 1 - (t - 10.8) / 2) : 0)));
      for (let i = 0; i < 6; i++) {
        const b = $('cm-beam' + i);
        const ang = Math.sin(t * 0.9 + i * 1.3) * 16;
        const x = [80, 230, 380, 620, 770, 920][i];
        b.setAttribute('transform', `rotate(${ang} ${x} 58)`);
        b.setAttribute('opacity', String(0.12 + 0.12 * k(t, 1.2, 2) + (t > 10.8 && t < 12 ? 0.15 : 0)));
      }

      // ---- Nhân vật chính ----
      const walkU = clamp((t - 1.4) / 3.2);
      W.x = lerp(150, 420, walkU < 1 ? (walkU * walkU * (3 - 2 * walkU) * 0.25 + walkU * 0.75) : 1);
      const walking = t > 1.4 && t < 4.7;
      const amp = walking ? Math.min(1, (t - 1.4) * 3, (4.7 - t) * 3) : 0;
      const ph = (t - 1.4) * Math.PI * 2 * 1.55;
      let liftL = Math.max(0, Math.sin(ph)) * 12 * amp, liftR = Math.max(0, -Math.sin(ph)) * 12 * amp;
      let bob = Math.abs(Math.sin(ph)) * 4 * amp;
      let wL = { s: 6 - Math.sin(ph) * 9 * amp, e: -4 }, wR = { s: -6 - Math.sin(ph) * 9 * amp, e: 4 };
      let headDy = 0, headTilt = Math.sin(ph) * 1.5 * amp;
      // vẫy tay chào khán giả khi đi
      const wave = k(t, 2.4, 2.8) * (1 - k(t, 3.9, 4.3));
      if (wave > 0) { wL = { s: lerp(wL.s, 145, wave), e: lerp(wL.e, -25 + Math.sin(t * 11) * 18, wave) }; }
      // cúi đầu nhận huy chương
      const bow = Math.sin(Math.PI * clamp((t - 5.7) / 0.9));
      headDy += bow * 7; bob -= bow * 4;
      // bắt tay
      const shake = (t > 7.0 && t < 7.8) ? Math.sin((t - 7.0) * Math.PI * 2 * 3.5) * 7 : 0;
      const hs = k(t, 6.6, 7.0) * (1 - k(t, 7.8, 8.15));
      wR = { s: lerp(wR.s, 0, hs), e: lerp(wR.e, -42 + shake, hs) };
      // nhận cúp bằng 2 tay rồi giơ cao
      const recv = k(t, 9.5, 9.95);
      const raise = k(t, 10.35, 11.0);
      const pump = t > 11.2 ? Math.sin((t - 11.2) * 3.2) * 9 : 0;
      if (recv > 0) {
        const rl = { s: lerp(-15, -162 + pump, raise), e: lerp(-22, -14, raise) };
        const rr = { s: lerp(15, 162 - pump, raise), e: lerp(22, 14, raise) };
        wL = { s: lerp(wL.s, rl.s, recv), e: lerp(wL.e, rl.e, recv) };
        wR = { s: lerp(wR.s, rr.s, recv), e: lerp(wR.e, rr.e, recv) };
      }
      if (t > 11.2) bob += Math.max(0, Math.sin((t - 11.2) * 4.2)) * 9;
      setT('cm-w', `translate(${W.x},${FLOOR})`);
      setT('cm-w-legL', `translate(0,${-liftL}) rotate(${Math.sin(ph) * 4 * amp} -13 -150)`);
      setT('cm-w-legR', `translate(0,${-liftR}) rotate(${Math.sin(ph) * 4 * amp} 13 -150)`);
      setT('cm-w-body', `translate(0,${-bob})`);
      setT('cm-w-head', `translate(0,${headDy}) rotate(${headTilt} 0 -282)`);
      setT('cm-w-armL', `rotate(${wL.s} -44 -262)`); setT('cm-w-foreL', `rotate(${wL.e} -46 -200)`);
      setT('cm-w-armR', `rotate(${wR.s} 44 -262)`); setT('cm-w-foreR', `rotate(${wR.e} 46 -200)`);
      $('cm-w-tag').setAttribute('opacity', String(k(t, 1.6, 2.2) * (1 - k(t, 4.4, 4.9))));
      if (t > 10.4 && !$('cm-w-mouth').__open) { $('cm-w-mouth').__open = 1; $('cm-w-mouth').setAttribute('d', 'M-12,-294 Q0,-279 12,-294 Q0,-290 -12,-294 Z'); }
      blinkW -= dt; if (blinkW < -0.12) blinkW = rnd(2, 4.5);
      setT('cm-w-eyes', blinkW < 0 ? 'translate(0,-324) scale(1,.12) translate(0,324)' : '');

      // ---- Người trao giải ----
      H.x = 590 + (545 - 590) * k(t, 4.6, 5.3) + (578 - 545) * k(t, 6.3, 6.8) + (622 - 578) * k(t, 7.95, 8.55) + (580 - 622) * k(t, 8.95, 9.55);
      const moving = (t > 4.6 && t < 5.3) || (t > 6.3 && t < 6.8) || (t > 7.95 && t < 8.55) || (t > 8.95 && t < 9.55);
      const sway = moving ? Math.sin(t * 9) * 2 : Math.sin(t * 1.3) * 0.6;
      let hL = { s: 10, e: -8 }, hR = { s: -8, e: 6 };
      const welcome = k(t, 1.8, 2.3) * (1 - k(t, 3.6, 4.1));
      hR = { s: lerp(hR.s, -62, welcome), e: lerp(hR.e, -22, welcome) };
      const lift = k(t, 4.6, 5.55) * (1 - k(t, 5.75, 6.35));
      hL = { s: lerp(10, 126, lift), e: lerp(-8, -14, lift) };
      const hsh = k(t, 6.6, 7.0) * (1 - k(t, 7.8, 8.15));
      hL = { s: lerp(hL.s, 0, hsh), e: lerp(hL.e, 42 + shake, hsh) };
      const reach = k(t, 8.05, 8.7);
      const carry = k(t, 8.95, 9.55);
      const giveBack = k(t, 10.1, 10.6);
      hR = { s: lerp(lerp(hR.s, -21, reach), 36, carry), e: lerp(lerp(hR.e, -6, reach), 22, carry) };
      hR = { s: lerp(hR.s, -8, giveBack), e: lerp(hR.e, 6, giveBack) };
      // vỗ tay khi trao xong
      if (t > 10.8) {
        const c = k(t, 10.8, 11.2), cl = Math.abs(Math.sin((t - 10.8) * Math.PI * 3.6)) * 10;
        hL = { s: lerp(hL.s, 0, c), e: lerp(hL.e, -45 + cl, c) };
        hR = { s: lerp(hR.s, 0, c), e: lerp(hR.e, 45 - cl, c) };
      }
      setT('cm-h', `translate(${H.x},${FLOOR})`);
      setT('cm-h-skirt', `rotate(${sway} 0 -184)`);
      setT('cm-h-body', `translate(0,${moving ? -Math.abs(Math.sin(t * 9)) * 2 : 0})`);
      setT('cm-h-head', `rotate(${(t > 4.6 && t < 10.6 ? -4 : 0) + Math.sin(t * 1.1) * 1.2} 0 -290)`);
      setT('cm-h-armL', `rotate(${hL.s} -38 -262)`); setT('cm-h-foreL', `rotate(${hL.e} -39 -204)`);
      setT('cm-h-armR', `rotate(${hR.s} 38 -262)`); setT('cm-h-foreR', `rotate(${hR.e} 39 -204)`);
      blinkH -= dt; if (blinkH < -0.12) blinkH = rnd(2.5, 5);
      setT('cm-h-eyes', blinkH < 0 ? 'translate(0,-325) scale(1,.12) translate(0,325)' : '');

      // ---- Huy chương ----
      const hostBob = moving ? -Math.abs(Math.sin(t * 9)) * 2 : 0;
      const hLhand = armFK(H.x, FLOOR + hostBob, HL.S, HL.E, HL.H, hL.s, hL.e);
      const neck = [W.x, FLOOR - bob - 272];
      const medal = $('cm-medal');
      if (t < 6.3) {
        const mv = k(t, 5.65, 6.3);
        const mx = lerp(hLhand[0], neck[0], mv), my = lerp(hLhand[1] - 4, neck[1], mv);
        setT(medal, `translate(${mx},${my}) rotate(${Math.sin(t * 2.4) * 6 * (1 - mv)})`);
        medal.style.display = '';
      } else if (medal.style.display !== 'none') {
        medal.style.display = 'none'; $('cm-w-medal').style.display = '';
        flashT = 0;
      }

      // ---- Cúp ----
      const hRhand = armFK(H.x, FLOOR + hostBob, HR.S, HR.E, HR.H, hR.s, hR.e);
      const wlh = armFK(W.x, FLOOR - bob, WL.S, WL.E, WL.H, wL.s, wL.e);
      const wrh = armFK(W.x, FLOOR - bob, WR.S, WR.E, WR.H, wR.s, wR.e);
      const wMid = [(wlh[0] + wrh[0]) / 2, (wlh[1] + wrh[1]) / 2];
      let tp;
      if (t < 8.6) tp = TROPHY_HOME;
      else if (t < 9.75) { const g = k(t, 8.6, 8.85); tp = [lerp(TROPHY_HOME[0], hRhand[0], g), lerp(TROPHY_HOME[1], hRhand[1] + 4, g)]; }
      else { const g = k(t, 9.75, 10.25); tp = [lerp(hRhand[0], wMid[0], g), lerp(hRhand[1] + 4, wMid[1] - (raise > 0 ? 10 * raise : 0), g)]; }
      setT('cm-trophy', `translate(${tp[0]},${tp[1]}) rotate(${t > 11.2 ? Math.sin((t - 11.2) * 3.2) * 3 : 0})`);
      const spk = $('cm-sparkle');
      spk.setAttribute('opacity', t > 10.7 ? '1' : String(0.35 * k(t, 1.5, 2.5)));
      spk.querySelectorAll('.cm-spk').forEach((p, i) => { const s = 0.4 + 0.6 * Math.abs(Math.sin(t * 3 + i * 1.7)); p.setAttribute('opacity', String(s)); });

      // ---- Đèn spotlight bám theo ----
      const fol = $('cm-follow');
      fol.setAttribute('points', `${W.x - 12},0 ${W.x + 12},0 ${W.x + 95},${FLOOR} ${W.x - 95},${FLOOR}`);
      fol.setAttribute('opacity', String(0.35 * k(t, 1.3, 1.9)));
      const spot = $('cm-spot'); spot.setAttribute('cx', String(W.x)); spot.setAttribute('opacity', String(k(t, 1.3, 1.9)));

      // ---- Khán giả ----
      const lv = crowdLevel(t);
      crowd.forEach(c => {
        const clap = Math.abs(Math.sin(t * c.sp * Math.PI / 2 + c.ph));
        const hi = c.up && lv > 0.8;
        const sL = hi ? -8 + Math.sin(t * 5 + c.ph) * 10 : 14 - clap * 16 * lv;
        const sR = hi ? 8 - Math.sin(t * 5 + c.ph) * 10 : -14 + clap * 16 * lv;
        c.l.setAttribute('transform', `rotate(${sL} -32 -50)`);
        c.r.setAttribute('transform', `rotate(${sR} 32 -50)`);
        const jump = lv > 0.9 ? Math.max(0, Math.sin(t * 6 + c.ph)) * 6 : 0;
        c.g.setAttribute('transform', c.base + ` translate(0,${-jump})`);
      });
      if (audio) {
        clapClock -= dt;
        while (clapClock < 0) { clapClock += 0.03; const n = Math.round(lv * 5 * Math.random()); for (let i = 0; i < n; i++) audio.clap(audio.ctx.currentTime + rnd(0.02, 0.06), 0.05 + 0.07 * lv); }
      }

      // ---- Đèn flash máy ảnh ----
      flashT -= dt;
      const flashy = (t > 6.2 && t < 8) || (t > 10.7);
      if (flashy && flashT < 0) {
        flashT = rnd(0.12, 0.45);
        const fxp = rnd(-200, 1200), fyp = rnd(850, 1000);
        const f = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        f.setAttribute('cx', fxp); f.setAttribute('cy', fyp); f.setAttribute('r', rnd(18, 34)); f.setAttribute('fill', 'url(#cm-flash)');
        flashes.appendChild(f);
        setTimeout(() => f.remove(), 140);
        if (audio && Math.random() < 0.5) audio.shutter(audio.ctx.currentTime + 0.01);
      }
      const wo = $('cm-whiteout');
      const whiteout = Math.max(t > 6.25 && t < 6.6 ? 0.35 * (1 - (t - 6.25) / 0.35) : 0, t > 10.85 && t < 11.35 ? 0.55 * (1 - (t - 10.85) / 0.5) : 0, t > 1.4 && t < 1.7 ? 0.25 * (1 - (t - 1.4) / 0.3) : 0);
      wo.setAttribute('opacity', String(whiteout));

      // ---- Pháo giấy ----
      if (t > 6.25 && !frame.b1) { frame.b1 = 1; fx.burst(innerWidth * 0.1, innerHeight * 0.75, 60, -Math.PI / 3, 0.35, 900); fx.burst(innerWidth * 0.9, innerHeight * 0.75, 60, -Math.PI * 2 / 3, 0.35, 900); }
      if (t > 10.9 && !frame.b2) { frame.b2 = 1; fx.rain(180); fx.burst(innerWidth * 0.05, innerHeight * 0.85, 90, -Math.PI / 2.6, 0.4, 1200); fx.burst(innerWidth * 0.95, innerHeight * 0.85, 90, -Math.PI + Math.PI / 2.6, 0.4, 1200); }
      if (t > 13 && !frame.b3) { frame.b3 = 1; fx.rain(80); }
      fx.step(dt);

      if (t > 11.6 && !cardShown) { cardShown = true; root.querySelector('#cm-card').classList.add('show'); }
      requestAnimationFrame(frame);
    }
    frame.b1 = frame.b2 = frame.b3 = 0;
    requestAnimationFrame(frame);
    requestAnimationFrame(() => root.classList.add('show'));

    let resolve;
    const promise = new Promise(r => resolve = r);
    function close() {
      if (stopped) return;
      stopped = true;
      if (audio) audio.stop();
      root.classList.remove('show');
      window.removeEventListener('resize', fitView);
      setTimeout(() => { root.remove(); document.body.classList.remove('ceremony-on'); if (window.MUSIC) MUSIC.update(); running = null; resolve(); }, 450);
    }
    root.querySelector('#cm-skip').onclick = close;
    root.querySelector('#cm-close').onclick = close;
    running = { promise, close };
    return promise;
  };

  // Xem thử: ?ceremony=demo (cần một lần chạm để trình duyệt cho phát tiếng)
  if (/[?&]ceremony=/.test(location.search)) {
    const go = () => setTimeout(() => window.playKingCeremony({ elo: 2024 }), 400);
    if (document.readyState === 'complete') go(); else window.addEventListener('load', go);
  }
})();
