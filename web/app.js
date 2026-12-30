// 앱 연결(TC) · 모드/테마 바꾸기 · 아래 입력줄
window.TC = (function () {
  let n = 0; const wait = new Map();
  const call = (cmd, args) => new Promise(res => { const id = ++n; wait.set(id, res); webkit.messageHandlers.tc.postMessage({ id, cmd, args: args || {} }); });
  const body = document.body, input = document.getElementById('input');
  const S = { mode: 'chat', theme: localStorage.theme, fs: +localStorage.fs || 13 };
  let talked = false;   // 이 창에서 말을 했나 (했으면 모드를 바꿔도 같은 대화를 이어감)

  // ---------- 모드: 말풍선만 씀 (터미널 모드는 화면에서 뺌, 코드는 남겨 둠) ----------
  function paintMode() {
    body.classList.toggle('mode-chat', S.mode === 'chat'); body.classList.toggle('mode-term', S.mode === 'term');
    input.placeholder = S.mode === 'chat' ? 'Claude에게 말하기'
      : '여기에 입력 · Enter 보내기 · Shift+Enter 줄바꿈 · 빈 칸에서 ↑↓ Esc Tab 은 Claude로';
  }
  input.title = 'Enter 보내기 · Shift+Enter 줄바꿈 · Esc 멈추기';
  function start() { talked = false; S.mode === 'term' ? TCTerm.start('') : TCChat.start(); focus(); }

  // ---------- 테마 · 글자 크기 ----------
  const THEMES = ['bath', 'lib', 'office', 'indoor'];   // ⌘L 누르면 이 순서로 (온천 · 도서관 · 사무실 · 실내탕)
  if (!THEMES.includes(S.theme)) S.theme = { day: 'office', wall: 'indoor', woods: 'indoor' }[S.theme] || 'bath';   // 예전 이름에서 옮기기
  function setTheme(t) {
    S.theme = localStorage.theme = t;
    THEMES.forEach(k => body.classList.toggle(k, k === t));
    document.querySelectorAll('#themesw button').forEach(b => b.classList.toggle('on', b.dataset.t === t));
    Band.draw(); TCTerm.retheme();
    call('theme', { bg: Theme.v('--room'), dark: t === 'office' ? '0' : '1' });
  }
  function zoom(d) {
    S.fs = localStorage.fs = Math.max(10, Math.min(22, S.fs + d));
    body.style.setProperty('--fs', S.fs + 'px'); TCTerm.font(S.fs);
  }

  // ---------- 설정창 (⚙ 또는 ⌘,) ----------
  const dlg = document.getElementById('settings');
  const settings = () => { dlg.open ? dlg.close() : dlg.showModal(); };
  document.getElementById('setbtn').addEventListener('click', settings);
  document.getElementById('modeltag').addEventListener('click', settings);
  document.getElementById('setclose').addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });   // 바깥을 누르면 닫힘
  dlg.addEventListener('close', () => focus());
  window.addEventListener('keydown', e => { if (e.key === ',' && (e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey) { e.preventDefault(); settings(); } });

  // ---------- 입력줄 (한글 조합이 깨지지 않게 여기로만 침) ----------
  function autosize() { input.style.height = 'auto'; input.style.height = Math.min(180, input.scrollHeight + 2) + 'px'; }
  function focus() { setTimeout(() => input.focus(), 0); }
  async function submit() {
    const t = input.value;
    const chat = Tabs.cur.chat, box = Attach.box();   // 그림을 기다리는 사이 탭을 옮겨도 이 탭으로 보냄
    if (!chat.ready()) return;   // 꺼져 있으면 쓴 글을 안 지움
    input.value = ''; autosize();
    await Attach.settle();
    if (t.trim() || box.length) { chat.send(t, Attach.take(box)); talked = true; }
  }
  input.addEventListener('input', autosize);
  input.addEventListener('keydown', e => {
    if (e.isComposing || e.keyCode === 229) return;
    const t = input.value, empty = t === '';
    if (e.key === 'Enter' && !e.shiftKey && !e.altKey) {
      e.preventDefault();
      if (S.mode === 'chat') { submit(); return; }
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
  document.getElementById('themesw').addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (b) setTheme(b.dataset.t); });

  const api = {
    call, focus, fontSize: () => S.fs,
    _r(id, v) { const f = wait.get(id); if (f) { wait.delete(id); f(v); } },
    _term(b64) { TCTerm.data(b64); },
    _chat(line, tab) { Tabs.byId(tab)?.chat.event(line); },
    _exit(k, tab) { k === 'chat' ? Tabs.byId(tab)?.chat.exited() : TCTerm.exited(); },
    // 메뉴(⌘L ⌘R ⌘O ⌘= ⌘-)
    toggleMode() { },   // 맥 메뉴에 아직 남아 있어서 눌러도 아무 일 없게
    toggleTheme() { setTheme(THEMES[(THEMES.indexOf(S.theme) + 1) % THEMES.length]); },
    settings,
    restart() { start(); },
    async pickFolder() { const t = Tabs.cur, r = await call('pickFolder', { tab: t.id }); if (r && r.cwd) { t.chat.start(); focus(); } },
    zoom,
  };
  // 켜질 때
  setTimeout(() => { setTheme(S.theme); zoom(0); paintMode(); Tabs.first(); }, 0);
  return api;
})();
