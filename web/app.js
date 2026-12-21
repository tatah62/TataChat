// 앱 연결(TC) · 모드/테마 바꾸기 · 아래 입력줄
window.TC = (function () {
  let n = 0; const wait = new Map();
  const call = (cmd, args) => new Promise(res => { const id = ++n; wait.set(id, res); webkit.messageHandlers.tc.postMessage({ id, cmd, args: args || {} }); });
  const body = document.body, input = document.getElementById('input');
  const S = { mode: localStorage.mode || 'chat', theme: localStorage.theme || 'night', fs: +localStorage.fs || 13 };
  let talked = false;   // 이 창에서 말을 했나 (했으면 모드를 바꿔도 같은 대화를 이어감)

  // ---------- 모드 ----------
  function paintMode() {
    body.classList.toggle('mode-chat', S.mode === 'chat'); body.classList.toggle('mode-term', S.mode === 'term');
    document.querySelectorAll('#modesw button').forEach(b => b.classList.toggle('on', b.dataset.m === S.mode));
    input.placeholder = S.mode === 'chat' ? 'Claude에게 말하기 · Enter 보내기 · Shift+Enter 줄바꿈 · Esc 멈추기'
      : '여기에 입력 · Enter 보내기 · Shift+Enter 줄바꿈 · 빈 칸에서 ↑↓ Esc Tab 은 Claude로';
  }
  function setMode(m) {
    if (m === S.mode) return;
    const sid = S.mode === 'chat' ? TCChat.sessionId() : '';
    S.mode = localStorage.mode = m; paintMode();
    if (m === 'term') { requestAnimationFrame(() => TCTerm.start(talked ? sid : '')); }
    else TCChat.start(talked ? { replayIt: true } : {});
    focus();
  }
  function start() { talked = false; S.mode === 'term' ? TCTerm.start('') : TCChat.start(); focus(); }

  // ---------- 테마 · 글자 크기 ----------
  function setTheme(t) {
    S.theme = localStorage.theme = t;
    body.classList.toggle('night', t === 'night'); body.classList.toggle('day', t === 'day');
    document.querySelectorAll('#themesw button').forEach(b => b.classList.toggle('on', b.dataset.t === t));
    TCTerm.retheme();
    call('theme', { bg: Theme.v('--bg'), dark: t === 'night' ? '1' : '0' });
  }
  function zoom(d) {
    S.fs = localStorage.fs = Math.max(10, Math.min(22, S.fs + d));
    body.style.setProperty('--fs', S.fs + 'px'); TCTerm.font(S.fs);
  }

  // ---------- 입력줄 (한글 조합이 깨지지 않게 여기로만 침) ----------
  function autosize() { input.style.height = 'auto'; input.style.height = Math.min(180, input.scrollHeight + 2) + 'px'; }
  function focus() { setTimeout(() => input.focus(), 0); }
  input.addEventListener('input', autosize);
  input.addEventListener('keydown', e => {
    if (e.isComposing || e.keyCode === 229) return;
    const t = input.value, empty = t === '';
    if (e.key === 'Enter' && !e.shiftKey && !e.altKey) {
      e.preventDefault();
      if (S.mode === 'chat') { if (t.trim()) { TCChat.send(t); talked = true; input.value = ''; autosize(); } return; }
      if (empty) { TCTerm.send('\r'); return; }
      TCTerm.deliver(t); talked = true; input.value = ''; autosize(); return;
    }
    if (S.mode === 'chat') { if (e.key === 'Escape' && TCChat.interrupt()) e.preventDefault(); return; }
    if (e.ctrlKey && !e.metaKey && e.key.length === 1 && /[a-z]/i.test(e.key)) {
      if ((e.key.toLowerCase() === 'c' && !empty) || e.key.toLowerCase() === 'v') return;
      e.preventDefault(); TCTerm.send(String.fromCharCode(e.key.toLowerCase().charCodeAt(0) - 96)); return;
    }
    if (!empty) return;
    const keys = { ArrowUp: '\x1b[A', ArrowDown: '\x1b[B', ArrowRight: '\x1b[C', ArrowLeft: '\x1b[D', Escape: '\x1b', Backspace: '\x7f', Delete: '\x1b[3~' };
    if (e.key === 'Tab') { e.preventDefault(); TCTerm.send(e.shiftKey ? '\x1b[Z' : '\t'); return; }
    if (keys[e.key]) { e.preventDefault(); TCTerm.send(keys[e.key]); }
  });
  document.getElementById('modesw').addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (b) setMode(b.dataset.m); });
  document.getElementById('themesw').addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (b) setTheme(b.dataset.t); });

  const api = {
    call, focus, fontSize: () => S.fs,
    _r(id, v) { const f = wait.get(id); if (f) { wait.delete(id); f(v); } },
    _term(b64) { TCTerm.data(b64); },
    _chat(line) { TCChat.event(line); },
    _exit(k) { k === 'chat' ? TCChat.exited() : TCTerm.exited(); },
    // 메뉴(⌘T ⌘L ⌘R ⌘O ⌘= ⌘-)
    toggleMode() { setMode(S.mode === 'chat' ? 'term' : 'chat'); },
    toggleTheme() { setTheme(S.theme === 'night' ? 'day' : 'night'); },
    restart() { start(); },
    async pickFolder() { const r = await call('pickFolder'); if (r && r.cwd) start(); },
    zoom,
  };
  // 켜질 때
  setTimeout(() => { setTheme(S.theme); zoom(0); paintMode(); start(); }, 0);
  return api;
})();
