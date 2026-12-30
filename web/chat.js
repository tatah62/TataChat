// 말풍선 모드: Claude Code를 화면 없이(stream-json) 돌리고 메신저처럼 그림 (모양은 chat.css)
//   내 말 = 오른쪽 말풍선 · Claude 답 = 왼쪽 말풍선(깜찍이) · 파일 읽기/명령 = 한 줄로 접힘 · "이거 해도 돼?" = 버튼
// 타타뷰 web/chat.js에서 가져와 줄임
// 탭마다 하나씩 만듦 (tabs.js). log = 그 탭의 말풍선 칸
window.makeChat = function (log, { tab, from, title, onTitle, onState, onSid }) {
  const call = (cmd, a) => TC.call(cmd, { ...a, tab });
  const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const base = p => String(p || '').split(/[\\/]/).pop();
  const clip = (s, n) => { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n) + '…' : s; };
  const md = s => { try { return marked.parse(s || ''); } catch (e) { return `<p>${esc(s)}</p>`; } };
  let typing = null, running = false, busy = false, stopped = false, asked = false, pend = 0, sid = null, turn = null, curMsg = null;
  const streamed = new Set(), tools = new Map(), always = new Set(), edits = new Map();

  const nearBottom = () => log.scrollHeight - log.scrollTop - log.clientHeight < 80;
  function stick(f) { const b = nearBottom(); f(); if (b) log.scrollTop = log.scrollHeight; }
  function add(html) { const d = document.createElement('div'); d.innerHTML = html; const el = d.firstElementChild; stick(() => log.insertBefore(el, typing && typing.isConnected ? typing : null)); return el; }
  function setTyping(text) {
    if (!text) { typing?.remove(); typing = null; return; }
    if (!typing) { typing = document.createElement('div'); typing.className = 'c-typing'; stick(() => log.appendChild(typing)); }
    typing.innerHTML = `<span class="dots"><span></span><span></span><span></span></span>${esc(text)}`;
  }
  const state = () => onState(!busy ? '' : pend ? 'wait' : 'busy');
  const note = t => add(`<div class="c-note">${esc(t)}</div>`);

  // ---------- 시작 · 보내기 · 멈추기 ----------
  async function start({ resume, replayIt } = {}) {
    busy = false; asked = !!replayIt; pend = 0; turn = null; sid = replayIt && resume || null; if (!replayIt) onTitle('', true); onState(''); [streamed, tools, always, edits].forEach(x => x.clear());
    log.innerHTML = ''; typing = null;
    if (replayIt) {   // 터미널에서 넘어올 때: 그 대화를 다시 그리고 같은 번호로 이어감
      const h = await call('history', { sid: resume || '' });
      if (h && h.sid) { resume = h.sid; sid = h.sid; replay(h.lines || []); note('여기까지 지난 대화'); } else { resume = ''; sid = null; asked = false; note('지난 대화를 못 찾아서 새로 시작해'); }
    }
    const r = await call('chatStart', { resume: resume || '', from });
    running = !!(r && r.ok);
    if (!running) note('Claude를 시작할 수 없어. 터미널에서 claude가 되는지 확인해줘.'); else Model.begin(call);
  }
  function ready() { if (!running) note('Claude가 꺼져 있어. ⌘R 누르면 새로 시작해.'); return running; }
  function send(text, atts = []) {
    if (!text.trim() && !atts.length) return;
    if (!ready()) return;
    const pics = atts.map(x => x.url ? `<img src="${x.url}" alt="${esc(x.name)}">` : `<span>${esc(x.name)}</span>`).join('');
    add(`<div class="c-me">${pics ? `<div class="pics">${pics}</div>` : ''}${text.trim() ? md(text) : ''}</div>`);
    log.scrollTop = log.scrollHeight;
    call('chatWrite', { line: JSON.stringify({ type: 'user', message: { role: 'user', content: Attach.content(text, atts) } }) });
    busy = true; stopped = false; turn = null; setTyping('생각 중…'); state();
    if (!asked) {   // 첫 말: 우선 그 말을 제목으로, 곧 Claude가 지은 제목이 오면 바꿈
      asked = true; onTitle(clip(text, 24) || atts[0].name);
      if (text.trim()) call('chatWrite', { line: JSON.stringify({ type: 'control_request', request_id: 'title', request: { subtype: 'generate_session_title', description: text.slice(0, 2000), persist: false } }) });
    }
  }
  function interrupt() {
    if (!busy) return false;
    call('chatWrite', { line: JSON.stringify({ type: 'control_request', request_id: 'int' + Date.now(), request: { subtype: 'interrupt' } }) });
    stopped = true; setTyping('멈추는 중…'); return true;
  }

  // ---------- Claude 답 말풍선 ----------
  function ensureTurn() {
    if (turn && turn.el.isConnected) return turn;
    const el = add(`<div class="c-ai"><img class="av" src="themes/dog.png" alt=""><div class="bub"></div></div>`);
    turn = { el, box: el.querySelector('.bub'), blk: null, steps: null, t0: Date.now(), n: 0 };
    return turn;
  }
  function textBlock() {
    const t = ensureTurn();
    if (!t.blk) { const d = document.createElement('div'); d.className = 'c-text'; stick(() => t.box.appendChild(d)); t.blk = { el: d, text: '' }; t.steps = null; }
    return t.blk;
  }
  let rT = null;
  function paintText(b, now) {
    clearTimeout(rT);
    const go = () => stick(() => { b.el.innerHTML = md(b.text); });
    if (now) go(); else rT = setTimeout(go, 60);
  }
  function stepLine(u) {
    const t = ensureTurn();
    if (!t.steps) {
      const d = document.createElement('details'); d.className = 'c-steps';
      d.innerHTML = '<summary></summary><div class="ls"></div>';
      stick(() => t.box.appendChild(d)); t.steps = { el: d, n: 0 }; t.blk = null;
    }
    const s = t.steps; s.n++; t.n++;
    s.el.querySelector('summary').textContent = `작업 ${s.n}개`;
    const line = document.createElement('div'); line.className = 's run';
    line.innerHTML = describe(u.name, u.input || {});
    s.el.querySelector('.ls').appendChild(line);
    tools.set(u.id, line);
    setTyping('작업 중…');
    if (/^(Edit|MultiEdit|Write)$/.test(u.name)) edits.set(u.id, u);
  }
  function describe(name, i) {
    const b = s => `<b>${esc(s)}</b>`;
    switch (name) {
      case 'Read': return '읽음 ' + b(base(i.file_path));
      case 'Grep': return '찾음 ' + b('"' + clip(i.pattern, 40) + '"');
      case 'Glob': return '파일 찾음 ' + b(clip(i.pattern, 40));
      case 'Bash': case 'PowerShell': return '명령 ' + b(clip(i.description || i.command, 60));
      case 'Edit': case 'MultiEdit': return '고침 ' + b(base(i.file_path));
      case 'Write': return '씀 ' + b(base(i.file_path));
      case 'WebSearch': return '웹 검색 ' + b('"' + clip(i.query, 40) + '"');
      case 'WebFetch': return '웹 읽음 ' + b(clip(i.url, 50));
      case 'Task': case 'Agent': return '도우미 ' + b(clip(i.description, 50));
      case 'TodoWrite': return '할 일 정리';
      default: return b(name);
    }
  }
  function diffBody(u) {
    const i = u.input || {};
    const es = u.name === 'MultiEdit' ? (i.edits || []) : u.name === 'Edit' ? [i] : [];
    const L = (s, cls, sign) => String(s || '').split('\n').slice(0, 12).map(x => `<div class="${cls}">${sign} ${esc(x)}</div>`).join('');
    return { n: es.length, html: u.name === 'Write' ? L(i.content, 'add', '+') : es.map(e => L(e.old_string, 'del', '-') + L(e.new_string, 'add', '+')).join('<div class="gap"></div>') };
  }
  function diffCard(u) {
    const i = u.input || {}, t = ensureTurn(), { n, html } = diffBody(u);
    const d = document.createElement('div'); d.className = 'c-diff';
    d.innerHTML = `<div class="hd"><span><b>${esc(base(i.file_path))}</b> · ${u.name === 'Write' ? '새로 씀' : n + '곳 고침'}</span><button data-open="${esc(i.file_path || '')}">열기</button></div><div class="bd">${html}</div>`;
    stick(() => t.box.appendChild(d)); t.steps = null; t.blk = null;
  }
  function toolDone(id, err) {
    const u = edits.get(id); if (u) { edits.delete(id); if (!err) diffCard(u); }
    const l = tools.get(id); if (!l) return;
    l.classList.remove('run'); l.classList.add(err ? 'err' : 'ok');
  }

  // ---------- 알림 (창을 보고 있으면 앱이 안 띄움) ----------
  const notify = (head, body) => call('notify', { title: head, chat: title(), body: clip(String(body || '').replace(/[*_`#>]+/g, ''), 140) });

  // ---------- 질문 카드: 하나/여러 개 고르기 + 직접 쓰기 ----------
  //   하나만 고르는 질문뿐이면 누르자마자 보내고, 여러 개 고르기나 직접 쓴 글이 있으면 "보내기"로
  function askCard(d, i, done) {
    const qs = i.questions, picked = qs.map(() => new Set()), quick = qs.every(q => !q.multiSelect);
    d.classList.add('ask');
    d.innerHTML = qs.map((q, k) => `<div class="q">${esc(q.question)}${q.multiSelect ? ' <small>여러 개 돼</small>' : ''}</div>
      <div class="opts" data-k="${k}">${(q.options || []).map((o, j) => `<button data-j="${j}" aria-pressed="false"><b>${esc(o.label)}</b>${o.description ? `<small>${esc(o.description)}</small>` : ''}</button>`).join('')}
      <input data-k="${k}" placeholder="직접 쓰기"></div>`).join('') + '<div class="b"><button class="pri" data-send disabled>보내기</button></div>';
    const ins = [...d.querySelectorAll('input')], go = d.querySelector('[data-send]');
    const answer = k => [...[...picked[k]].sort((a, b) => a - b).map(j => qs[k].options[j].label), ins[k].value.trim()].filter(Boolean).join(', ');
    const full = () => qs.every((q, k) => answer(k));
    function paint() {
      d.querySelectorAll('[data-j]').forEach(b => { const on = picked[+b.parentElement.dataset.k].has(+b.dataset.j); b.classList.toggle('pri', on); b.setAttribute('aria-pressed', on); });
      go.disabled = !full();
    }
    function send() {
      if (d.classList.contains('done') || !full()) return;
      d.classList.add('done'); d.querySelectorAll('button, input').forEach(x => { x.disabled = true; });
      ins.forEach(x => { if (!x.value.trim()) x.remove(); }); go.parentElement.remove();
      done(Object.fromEntries(qs.map((q, k) => [q.question, answer(k)]))); TC.focus();
    }
    d.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b || b.disabled) return;
      if (b === go) { send(); return; }
      const k = +b.parentElement.dataset.k, j = +b.dataset.j, p = picked[k], had = p.has(j);
      if (!qs[k].multiSelect) { p.clear(); ins[k].value = ''; }
      had ? p.delete(j) : p.add(j);
      paint(); if (quick && !had) send();
    });
    ins.forEach((x, k) => {
      x.addEventListener('input', () => { if (!qs[k].multiSelect && x.value.trim()) picked[k].clear(); paint(); });
      x.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing && e.keyCode !== 229) { e.preventDefault(); send(); } });
    });
  }

  // ---------- "이거 해도 돼?" ----------
  function permCard(req) {
    const r = req.request, name = r.tool_name, i = r.input || {};
    const answer = (allow, extra) => call('chatWrite', { line: JSON.stringify({ type: 'control_response', response: { subtype: 'success', request_id: req.request_id,
      response: allow ? { behavior: 'allow', updatedInput: extra || i } : { behavior: 'deny', message: '사용자가 안 된다고 했어' } } }) });
    if (always.has(name)) { answer(true); return; }
    const reply = (allow, extra) => { answer(allow, extra); pend = Math.max(0, pend - 1); state(); };
    pend++; state(); setTyping('');
    const t = ensureTurn();
    const d = document.createElement('div'); d.className = 'c-perm';
    if (name === 'AskUserQuestion' && Array.isArray(i.questions)) {
      askCard(d, i, answers => { reply(true, { ...i, answers }); setTyping('작업 중…'); });
      notify('물어볼 게 있대', i.questions.map(q => q.question).join(' / '));
    } else {
      const isCmd = name === 'Bash' || name === 'PowerShell';   // PowerShell = 윈도우에서 명령 실행
      const what = /^(Edit|MultiEdit|Write|NotebookEdit)$/.test(name) ? `${base(i.file_path || i.notebook_path)} 고쳐도 돼?`
        : isCmd ? '이 명령 실행해도 돼?' : `${name} 써도 돼?`;
      const detail = isCmd ? (i.command || '') : i.file_path || i.url || i.query || i.pattern || '';
      const u = edits.get(r.tool_use_id); if (u) edits.delete(r.tool_use_id);
      notify('허용을 기다려', what + (isCmd ? ' ' + (i.description || i.command || '') : ''));
      d.innerHTML = `<div class="q">${esc(what)}</div>${u ? `<div class="c-diff in"><div class="bd">${diffBody(u).html}</div></div>` : detail ? `<div class="d">${esc(clip(detail, 300))}</div>` : ''}` +
        `<div class="b"><button class="pri" data-a="y">허용</button><button data-a="all">이번 대화 동안 계속 허용</button><button data-a="n">안 돼</button></div>`;
      d.addEventListener('click', e => {
        const btn = e.target.closest('button[data-a]'); if (!btn || d.classList.contains('done')) return;
        const a = btn.dataset.a; d.classList.add('done');
        if (a === 'all') always.add(name);
        reply(a !== 'n');
        d.querySelector('.b').innerHTML = `<span class="ans">${a === 'n' ? '안 된다고 했어' : a === 'all' ? '이번 대화 동안 계속 허용' : '허용했어'}</span>`;
        setTyping(a === 'n' ? '생각 중…' : '작업 중…');
      });
    }
    stick(() => t.box.appendChild(d)); t.steps = null; t.blk = null;
    log.scrollTop = log.scrollHeight;
  }

  // ---------- Claude Code에서 오는 줄 ----------
  function event(o) {
    if (typeof o === 'string') { try { o = JSON.parse(o); } catch (e) { return; } }
    const ty = o.type;
    if (ty === 'control_response') {
      const r = o.response || {};
      if (r.request_id === 'title') { const s = r.response && r.response.title; if (s) onTitle(clip(s, 60)); } else Model.reply(r, note);
      return;
    }
    if (ty === 'system') { if (o.subtype === 'init' && sid !== o.session_id) { sid = o.session_id; onSid(); } return; }
    if (ty === 'stream_event') {
      const ev = o.event || {};
      if (ev.type === 'message_start') curMsg = ev.message && ev.message.id;
      else if (ev.type === 'content_block_start') {
        const cb = ev.content_block || {};
        if (cb.type === 'text') { if (turn) turn.blk = null; textBlock(); setTyping(''); }
        else if (cb.type === 'thinking') setTyping('생각 중…');
      } else if (ev.type === 'content_block_delta' && ev.delta && ev.delta.type === 'text_delta') {
        if (curMsg) streamed.add(curMsg);
        const b = textBlock(); b.text += ev.delta.text; paintText(b);
      } else if (ev.type === 'content_block_stop' && turn && turn.blk) paintText(turn.blk, true);
      return;
    }
    if (ty === 'assistant') {
      if (o.parent_tool_use_id) return;
      const m = o.message || {};
      for (const c of m.content || []) {
        if (c.type === 'text' && !streamed.has(m.id) && c.text) { const b = textBlock(); b.text += c.text; paintText(b, true); }
        else if (c.type === 'tool_use') stepLine(c);
      }
      return;
    }
    if (ty === 'user') {
      const content = (o.message || {}).content;
      if (Array.isArray(content)) for (const c of content) if (c.type === 'tool_result') toolDone(c.tool_use_id, c.is_error);
      return;
    }
    if (ty === 'control_request' && o.request && o.request.subtype === 'can_use_tool') { permCard(o); return; }
    if (ty === 'result') {
      busy = false; pend = 0; setTyping(''); state();
      if (turn && turn.n) { const sec = Math.round((Date.now() - turn.t0) / 1000); turn.el.querySelectorAll('.c-steps summary').forEach(x => { if (!/·/.test(x.textContent)) x.textContent += ` · ${sec}초`; }); }
      if (o.is_error || (o.subtype && o.subtype !== 'success')) note('중간에 멈췄어' + (o.result ? ': ' + clip(o.result, 200) : ''));
      if (!stopped) notify(o.is_error ? '중간에 멈췄어' : '답 왔어', o.result);
      stopped = false; turn = null;
    }
  }
  function replay(lines) {
    for (const l of lines) {
      let o; try { o = JSON.parse(l); } catch (e) { continue; }
      if (o.isSidechain || o.isMeta) continue;
      if (o.type === 'user') {
        const c = o.message && o.message.content;
        const text = typeof c === 'string' ? c : Array.isArray(c) ? c.filter(x => x.type === 'text').map(x => x.text).join('\n') : '';
        if (text && !/^\s*</.test(text)) { add(`<div class="c-me">${md(text)}</div>`); turn = null; }
        if (Array.isArray(c)) for (const x of c) if (x.type === 'tool_result') toolDone(x.tool_use_id, x.is_error);
      } else if (o.type === 'assistant' && o.message) {
        for (const x of o.message.content || []) {
          if (x.type === 'text' && x.text) { if (turn) turn.blk = null; const b = textBlock(); b.text = x.text; paintText(b, true); turn.blk = null; }
          else if (x.type === 'tool_use') stepLine(x);
        }
      }
    }
    edits.clear(); turn = null; setTyping('');
    log.scrollTop = log.scrollHeight;
  }
  function exited() { if (running) { running = false; busy = false; pend = 0; setTyping(''); state(); note('Claude가 끝났어. ⌘R 누르면 새로 시작해.'); } }
  log.addEventListener('click', e => { const o = e.target.closest('[data-open]'); if (o && o.dataset.open) call('openPath', { path: o.dataset.open }); });

  return { call, start, ready, note, send, interrupt, event, exited, isBusy: () => busy, sessionId: () => sid };
};
