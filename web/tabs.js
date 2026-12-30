// 탭: 탭 하나 = 대화 하나 = Claude 하나 (폴더도 탭마다). 제목은 첫 말을 보고 Claude가 지어 줌. 두 번 누르면(F2) 직접 고침
//   앱이 탭을 모르면(TCHost.tabs 없음 = 아직 맥) 탭 줄을 숨기고 대화 하나로만 씀
window.Tabs = (function () {
  const nav = document.getElementById('tabs'), row = nav.querySelector('.ts'), logs = document.getElementById('chatlog'), input = document.getElementById('input');
  const can = !!(window.TCHost && TCHost.tabs), list = [];
  let cur = null, seq = 0;
  const NEW = '새 대화', STATE = { busy: '일하는 중', wait: '대답을 기다려', done: '답 왔어' };
  document.body.classList.toggle('has-tabs', can);

  function paint(t) {
    const name = t.title || NEW;
    if (!t.el.querySelector('input')) t.el.querySelector('.nm').textContent = name;
    t.el.title = name + (t.state ? ` (${STATE[t.state]})` : '');
    t.el.dataset.s = t.state; t.el.classList.toggle('on', t === cur); t.el.setAttribute('aria-selected', t === cur);
  }
  // 껐다 켜도 돌아오게: 말을 한 탭만 적어 둠 (폴더는 앱이 붙임)
  let sT = null;
  function save() {
    if (!can) return;
    clearTimeout(sT);
    sT = setTimeout(() => TC.call('tabsSave', { cur: cur.id, tabs: list.map(t => ({ id: t.id, title: t.title, named: t.named, sid: t.resume || t.chat.sessionId() })).filter(t => t.sid) }), 200);
  }
  function add(from, old = {}) {
    const t = { id: ++seq, title: old.title || '', named: !!old.named, resume: old.sid || '', state: '', draft: '', atts: [] };
    t.log = document.createElement('div'); t.log.className = 'log'; logs.append(t.log);
    t.el = document.createElement('div'); t.el.className = 'tab'; t.el.dataset.c = (t.id - 1) % 5; t.el.setAttribute('role', 'tab');
    t.el.innerHTML = '<i class="st"></i><span class="nm"></span><button class="x" aria-label="탭 닫기">✕</button>';
    t.el.addEventListener('mousedown', e => { if (e.button === 1) e.preventDefault(); else if (e.button === 0 && !e.target.closest('.x, input')) select(t); });
    t.el.addEventListener('auxclick', e => { if (e.button === 1) close(t); });
    t.el.addEventListener('dblclick', e => { if (!e.target.closest('.x, input')) rename(t); });
    t.el.querySelector('.x').addEventListener('click', () => close(t));
    t.chat = makeChat(t.log, {
      tab: t.id, from: from ? from.id : 0, title: () => t.title,
      onTitle(s, fresh) { if (fresh) t.named = false; if (!t.named) { t.title = s; paint(t); } save(); },
      onSid: save,
      onState(s) { t.state = s || (t.state && t !== cur ? 'done' : ''); paint(t); },
    });
    list.push(t); row.append(t.el); paint(t);
    return t;
  }
  const see = () => cur && cur.el.scrollIntoView({ block: 'nearest', inline: 'nearest' });   // 탭이 많아 밀려나도 지금 탭은 보이게
  window.addEventListener('resize', see);
  function select(t) {
    if (!t || t === cur) { if (t) TC.focus(); return; }
    input.blur();   // 조합 중이던 한글을 먼저 끝냄
    if (cur) { cur.draft = input.value; cur.log.classList.remove('on'); }
    const old = cur; cur = t;
    t.log.classList.add('on'); if (t.state === 'done') t.state = '';
    input.value = t.draft; input.dispatchEvent(new Event('input')); Attach.swap(t.atts);
    if (old) paint(old); paint(t); see();
    if (can) TC.call('tabSelect', { tab: t.id });
    if (t.resume) { const resume = t.resume; t.resume = ''; t.chat.start({ resume, replayIt: true }); }   // 돌아온 탭은 처음 볼 때 켬 (한꺼번에 다 켜면 무거움)
    save(); TC.focus();
  }
  async function open() {
    if (!can) return;
    const from = cur, t = add(from);
    const go = t.chat.start();   // 앱이 폴더를 먼저 알게 시작부터
    select(t); await go;
  }
  async function close(t = cur) {
    if (t.chat.isBusy() && !await TC.call('confirm', { text: `"${t.title || NEW}" 탭에서 Claude가 아직 일하는 중이야. 닫을까?`, ok: '닫기' })) return;
    const i = list.indexOf(t); if (i < 0) return;
    if (list.length === 1) { TC.call('closeWindow'); return; }
    if (t === cur) select(list[i + 1] || list[i - 1]);
    list.splice(i, 1); t.el.remove(); t.log.remove();
    TC.call('tabClose', { tab: t.id }); save();
  }
  function rename(t = cur) {
    const nm = t.el.querySelector('.nm'); if (!can || nm.querySelector('input')) return;
    const x = document.createElement('input'); x.value = t.title; x.placeholder = NEW; x.maxLength = 60; x.setAttribute('aria-label', '탭 이름');
    let over = false;
    const end = keep => {
      if (over) return; over = true;
      const s = x.value.trim(); if (keep && s && s !== t.title) { t.title = s; t.named = true; save(); }
      x.remove(); paint(t); TC.focus();
    };
    x.addEventListener('keydown', e => {
      if (e.isComposing || e.keyCode === 229) return;
      if (e.key === 'Enter') { e.preventDefault(); end(true); } else if (e.key === 'Escape') { e.preventDefault(); end(false); }
    });
    x.addEventListener('blur', () => end(true));
    nm.textContent = ''; nm.append(x); setTimeout(() => { x.focus(); x.select(); }, 0);   // select()가 예약한 입력줄 포커스보다 뒤에
  }
  nav.querySelector('.new').addEventListener('click', open);
  row.addEventListener('wheel', e => { if (!e.deltaX) row.scrollLeft += e.deltaY; }, { passive: true });

  // 다른 파일은 TCChat만 부름 = 지금 보는 탭
  window.TCChat = {}; for (const k of ['start', 'ready', 'note', 'send', 'interrupt', 'isBusy', 'sessionId']) TCChat[k] = (...a) => cur.chat[k](...a);
  return {
    list, open, close, rename, select,
    async first() {   // 켜질 때: 지난번 탭이 있으면 그대로
      const s = can && await TC.call('tabsLoad');
      if (s && s.tabs.length) { const ts = s.tabs.map(o => add(null, o)); select(ts[s.cur] || ts[ts.length - 1]); return; }
      const t = add(null); select(t); t.chat.start();
    },
    get cur() { return cur; },
    byId: id => id == null ? list[0] : list.find(t => t.id === id),   // 맥은 번호를 안 줌
    step(d) { select(list[(list.indexOf(cur) + d + list.length) % list.length]); },
    nth(n) { select(n === 9 ? list[list.length - 1] : list[n - 1]); },
  };
})();
