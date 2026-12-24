// 창턱 위에서 노는 애들 (글자랑 안 겹치게 채팅 아래 띠). 손님 그림 = 왈리미 sprites.js 그대로, 한 도트 = 3px (tools: Wooflert/web/sprites.js 복사본이라 거기서 바뀌면 다시 복사)
//   온천 = 탕에 둥둥 · 도서관 = 긴 책상에서 공부 · 사무실 = 자리에서 일하고 돌아다니기 · 숲속 탕 = 노천탕 뒤로 루돌프가 지나감.  t = 1초에 8번, 움직임은 96번마다 되풀이, 루돌프는 480번(1분)에 한 번
window.Band = (function () {
  const PX = 3, HIGH = { woods: 46 }, LOOP = 480; let H = 30;   // 띠 높이(도트). frame.css --band와 맞출 것
  const cv = document.createElement('canvas'); cv.id = 'band'; cv.setAttribute('aria-hidden', 'true'); document.getElementById('stage').append(cv);
  const main = cv.getContext('2d'); let g = main, W = 0, t = 0;
  const R = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
  const at = u => Math.round(W * u);
  const INK = '#2A1A12', hat = (x, y) => { R(x + 1, y - 1, 12, 2, '#FFFFFF'); R(x + 3, y - 4, 8, 3, '#C8423A'); R(x + 6, y - 6, 5, 2, '#C8423A'); R(x + 11, y - 6, 2, 2, '#FFFFFF'); };
  const wave = (n, per, off = 0) => Math.floor(((t + off) % per) / per * n);
  const blink = off => (t + off) % 32 < 2;
  const steam = (x, y, c, off) => { const k = wave(8, 16, off); R(x + (k >> 1) % 2, y - k, 1, 2, c); if (k % 3) R(x + 3, y + 2 - k, 1, 1, c); };

  // ---------- 온천 ----------
  function pool(Y, w, fog, who, yuzu) {
    R(0, Y, W, H - Y, w[0]); R(0, Y + 7, W, H - Y - 7, w[1]); R(0, Y, W, 1, w[2]);
    for (let i = 0; i < W / 22; i++) { const s = (i * 37 + 11) % 22; R(i * 22 + s * .6 + [0, 1, 2, 1][wave(4, 32, i * 5)], Y + 3 + (i * 7) % 9, 4 + i % 4, 1, w[2]); }
    const soak = (draw, x, off) => { const b = wave(2, 24, off), wl = Y + 3;
      g.save(); g.beginPath(); g.rect(0, 0, W, wl + 1); g.clip(); draw(x, wl - 8 + b); g.restore();
      R(x - 3, wl + 1, 19, 1, w[3]); R(x + 1, wl + 2, 11, 1, w[2]); };
    for (const [id, u, off, towel] of who) soak((x, y) => guest(g, SPECIES[id], x, y, { towel, body: false, head: (off % 3 === 0) || blink(off) ? HEAD_HAPPY : HEAD_RED }), at(u), off);
    soak((x, y) => { spr(g, blink(5) ? PK_BLINK : PK_HEAD, x, y, PK_PAL); hat(x, y); }, at(.85), 5);
    for (const [u, o] of yuzu) { const x = at(u) + [0, 1, 2, 2, 1, 0][wave(6, 48, o)], y = Y + 5 + (o % 3) + wave(2, 24, o); R(x, y, 4, 3, '#F2C230'); R(x + 1, y - 1, 2, 1, '#3E8E4E'); R(x, y, 1, 1, '#FBE7A1'); R(x - 1, y + 3, 6, 1, w[2]); }
    for (const [u, o] of [[.3, 0], [.62, 7]]) steam(at(u), Y - 5, fog, o);
  }
  const bath = () => pool(17, ['#5FB0B4', '#4C9A9F', '#8FCCCB', '#D3EEEA'], '#9CC0C2', [[0, .14, 3, '#FFFFFF'], [2, .48, 14, '#F7C6D0']], [[.32, 0], [.68, 4]]);

  // ---------- 숲속 탕 ----------
  let trees = null, treesW = 0;
  function fir(q, x, y, h, c) { q.fillStyle = c; for (let j = 0; j < h; j++) { const w = Math.floor(j * .3) + (j % 4 === 3 ? 1 : 0); q.fillRect(x - w, y - h + j, w * 2 + 1, 1); } }
  function row(y, gap, h, c, seed) { let s = seed; const r = () => (s = s * 16807 % 2147483647) / 2147483647; const out = []; for (let x = -4; x < W + 8; x += gap * (.7 + r() * .6)) out.push([Math.round(x), y, Math.round(h * (.7 + r() * .5)), c]); return out; }
  // 루돌프: Wooflert mockup/forest_desk_v6 scene.js deer() 낮 그대로 (왼쪽을 봄)
  function deer(x, y, mv) { const h = mv ? (t >> 1) & 1 : 0, w = h, O = '#5A3A26', B = '#B07C4E', L = '#EBD2AE', D = (i, j, a, b, c) => R(x + i, y + j - h, a, b, c);
    for (const [i, k] of [[10, w], [14, 1 - w], [22, w], [26, 1 - w]]) { D(i, 27, 3, 10 - k + h, O); D(i + 1, 27, 1, 8 - k + h, B); }
    D(9, 14, 20, 14, O); D(10, 15, 18, 12, B); D(28, 13, 3, 5, L); D(6, 6, 7, 16, O); D(7, 7, 5, 15, B); D(7, 16, 3, 7, L); D(0, 3, 12, 9, O); D(1, 4, 10, 7, B); D(1, 8, 4, 3, L);
    D(-1, 6, 3, 3, '#D83A30'); D(-1, 6, 1, 1, '#FFB0A0'); D(4, 5, 2, 2, INK); D(4, 5, 1, 1, '#FFFFFF'); D(10, 1, 5, 4, O); D(11, 2, 3, 2, L);
    for (const [i, j] of [[15, 17], [19, 16], [23, 18], [17, 21], [25, 21]]) D(i, j, 2, 1, L);
    for (const k of [5, 9]) { D(k, -6, 1, 9, O); D(k - 2, -7, 1, 4, O); D(k - 2, -4, 3, 1, O); D(k + 2, -8, 1, 4, O); D(k, -5, 3, 1, O); } }
  function woods() {
    const Y = 33;
    if (treesW !== W) { treesW = W; trees = [row(Y, 10, 23, '#BCCDB9', 23), row(Y, 26, 11, '#8FAE94', 7)]; }
    for (const [x, y, h, c] of trees[0]) fir(g, x, y, h, c);
    // 오른쪽에서 나와서 가운데쯤 멈춰 안을 보고 다시 감
    const k = t - 200, stop = at(.6);
    if (k >= 0 && k < 160) { const go = k < 60 || k >= 90, x = k < 60 ? W + 6 + (stop - W - 6) * k / 60 : k < 90 ? stop : stop + (-40 - stop) * (k - 90) / 70; deer(Math.round(x), 9, go); }
    for (const [x, y, h, c] of trees[1]) fir(g, x, y, h, c);
    R(0, Y - 2, W, 4, '#C8925E'); R(0, Y - 2, W, 1, '#E6BE88'); R(0, Y + 1, W, 1, '#7E5434');
    pool(Y + 2, ['#7FC0AD', '#6BB09D', '#A9DCCB', '#E4F6EE'], '#F6FAF4', [[3, .14, 6, '#FFFFFF'], [1, .46, 8, '#BFE3D0']], [[.32, 0], [.68, 4]]);
  }

  // ---------- 도서관 ----------
  function lib() {
    const D = 21;   // 책상 윗면
    const lamp = x => { R(x + 4, D - 8, 1, 7, '#C9A24E'); R(x + 2, D - 1, 5, 1, '#C9A24E'); R(x, D - 11, 9, 3, '#3F8A5E'); R(x + 1, D - 12, 7, 1, '#5FAE7E'); R(x + 1, D - 8, 7, 1, '#FFE9A8'); };
    const sit = (id, x, y, o) => guest(g, SPECIES[id], x, y, o);
    const book = (x, f, c) => { R(x - 1, D - 3, 14, 3, INK); R(x, D - 3, 6, 2, '#F6EEDC'); R(x + 6, D - 3, 6, 2, '#E9DEC4'); R(x, D - 1, 12, 1, c); if (f) R(x + 4 + f, D - 5, 2, 3, '#FFFFFF'); };
    const spot = [[1, .13, 0], [3, .47, 1]];
    for (const [id, u, k] of spot) { const x = at(u);
      if (k === 1) { const b = wave(2, 24); sit(id, x, D - 8 + b, { head: HEAD_HAPPY }); }   // 엎드려 자는 애
      else sit(id, x, D - 12, { head: blink(k * 9) ? HEAD_HAPPY : HEAD }); }
    { const x = at(.87); spr(g, PK_BODY[0], x, D - 5, PK_PAL); spr(g, blink(11) ? PK_BLINK : wave(3, 96) === 1 ? PK_LOOKL : PK_HEAD, x, D - 13, PK_PAL); hat(x, D - 13); }
    R(0, D, W, 2, '#A9713F'); R(0, D, W, 1, '#C98F57'); R(0, D + 2, W, 1, '#4A2C1E'); R(0, D + 3, W, H - D - 3, '#6E4632'); for (let x = 18; x < W; x += 36) { R(x, D + 5, 28, 3, '#5D3929'); }
    const page = wave(48, 48); book(at(.13), page === 20 ? 1 : page === 21 ? 2 : 0, '#B84A3C');
    { const x = at(.47) + 14; { const z = wave(3, 24); ['z', 'z', 'z'].slice(0, z + 1).forEach((_, i) => { const a = x + i * 4, b = D - 9 - i * 3; R(a, b, 3, 1, '#DCE8DC'); R(a + 1, b + 1, 1, 1, '#DCE8DC'); R(a, b + 2, 3, 1, '#DCE8DC'); }); } }
    { const x = at(.87) + 20; ['#B84A3C', '#E0B04A', '#3F7A5A'].forEach((c, i) => { R(x, D - 3 - i * 3, 13, 3, INK); R(x + 1, D - 2 - i * 3, 11, 2, c); R(x + 9, D - 2 - i * 3, 2, 2, '#F4EAD2'); }); }
    lamp(at(.27)); lamp(at(.7));
  }

  // ---------- 사무실 ----------
  function office() {
    const F = 28;   // 바닥
    R(0, F, W, 1, '#9FB0B8'); R(0, F + 1, W, H - F - 1, '#C3CFD4');
    const legs = [['..oo....oo..'], ['...oo..oo...']];
    // 걷기: 갔다가(36) 잠깐(12) 돌아오기(36) 잠깐(12)
    const walk = (u, len, off) => { const k = (t + off) % 96; return k < 36 ? { x: at(u) + Math.round(len * k / 36), go: 1 } : k < 48 ? { x: at(u) + len, go: 0 } : k < 84 ? { x: at(u) + Math.round(len * (84 - k) / 36), go: -1 } : { x: at(u), go: 0 }; };
    const man = (id, x, go, off, hold) => { const s = go ? (t >> 1) & 1 : 0, y = F - 13 - s;
      guest(g, SPECIES[id], x, y, { head: blink(off) ? HEAD_HAPPY : HEAD }); if (s) { g.clearRect(x, y + 12, 12, 1); spr(g, legs[1], x, y + 13, SPECIES[id].p); spr(g, ['..oo....oo..'], x, y + 12, SPECIES[id].p); }
      R(x + 5, y + 8, 2, 3, '#C8423A'); hold(x, y, go); };
    const cup = (x, y) => { R(x + 10, y + 7, 5, 5, INK); R(x + 11, y + 8, 3, 3, '#FFFFFF'); R(x + 11, y + 9, 3, 1, '#4E8A6A'); steam(x + 12, y + 5, '#A9B8BE', 0); };
    const desk = (x, id, off) => { const y = F - 9;
      guest(g, SPECIES[id], x + 4, y - 7 + ((t + off) % 48 < 3 ? 1 : 0), { head: blink(off) ? HEAD_HAPPY : HEAD });
      R(x + 4, y + 2, 12, 5, '#4F6470'); R(x + 5, y + 2, 10, 1, '#6B838F'); R(x + 9, y + 7, 2, 1, '#3A4650'); R(x + 5, y + 8, 10, 1, '#3A4650');   // 의자
      R(x - 3, y, 38, 2, '#A97B52'); R(x - 3, y, 38, 1, '#C89A6C'); R(x - 3, y + 2, 38, 1, '#5A3E2A'); R(x - 1, y + 3, 2, 6, '#5A3E2A'); R(x + 31, y + 3, 2, 6, '#5A3E2A');
      R(x + 17, y - 9, 13, 8, '#3A4650'); R(x + 18, y - 8, 11, 6, '#BFE0E8'); for (let i = 0; i < 3; i++) R(x + 19, y - 7 + i * 2, 3 + (wave(6, 24, off + i * 5)), 1, '#5E8FA0'); R(x + 22, y - 1, 3, 1, '#3A4650');
      R(x + 5, y - 1 - (t % 4 < 2 ? 1 : 0), 3, 2, SPECIES[id].p.o); R(x + 11, y - 1 - (t % 4 < 2 ? 0 : 1), 3, 2, SPECIES[id].p.o); };
    const plant = x => { R(x + 2, F - 5, 7, 5, '#5A3E2A'); R(x + 3, F - 5, 5, 4, '#D9D3C4'); for (const [a, b, h] of [[5, 13, 8], [2, 11, 3], [8, 12, 4], [1, 14, 3], [9, 15, 3]]) R(x + a, F - b, 2, h, a % 2 ? '#4E8A6A' : '#3B6E54'); };
    plant(at(.03)); desk(at(.12), 9, 4);
    { const w = walk(.4, at(.22), 0); man(4, w.x, w.go, 7, cup); }
    { const x = at(.87); spr(g, PK_BODY[0], x, F - 5, PK_PAL); spr(g, blink(11) ? PK_BLINK : wave(3, 96) === 1 ? PK_LOOKL : PK_HEAD, x, F - 13, PK_PAL); hat(x, F - 13); }
    plant(at(.955));
  }

  const SCENE = { bath, lib, office, woods };
  function draw() {
    const box = cv.parentElement.clientWidth, w = Math.ceil(box / PX);
    const k = Object.keys(SCENE).find(x => document.body.classList.contains(x)) || 'bath', h = HIGH[k] || 30;
    if (w !== W || h !== H) { H = h; W = cv.width = w; cv.height = H; cv.style.width = w * PX + 'px'; cv.style.height = H * PX + 'px'; }
    g.clearRect(0, 0, W, H); SCENE[k]();
  }
  // 설정창 작은 그림: 실제 장면의 오른쪽 끝(깜찍이 쪽)
  function thumb(c, k) { const w0 = W, t0 = t, h0 = H; H = HIGH[k] || 30; c.width = 74; c.height = H; g = c.getContext('2d'); W = 200; t = 20; g.translate(74 - W, 0); SCENE[k](); g = main; W = w0; t = t0; H = h0; }
  document.querySelectorAll('#themesw canvas').forEach(c => thumb(c, c.parentElement.dataset.t));
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  setInterval(() => { if (!document.hidden && !still.matches) { t = (t + 1) % LOOP; draw(); } }, 125);
  window.addEventListener('resize', draw);
  return { draw, seek(n) { t = n; draw(); } };
})();
