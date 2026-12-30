// 모델 고르기 (설정창). 목록은 Claude Code가 알려 주는 그대로. 대화 중에 바꾸면 다음 말부터 바뀜
window.Model = (function () {
  const sel = document.getElementById('model'), tag = document.getElementById('modeltag');
  let list = [], cur = localStorage.model || 'default', n = 0;
  const ctl = (call, id, request) => call('chatWrite', { line: JSON.stringify({ type: 'control_request', request_id: id, request }) });
  const nameOf = id => (list.find(m => m.value !== 'default' && (m.resolvedModel === id || m.value === id)) || {}).displayName || String(id || '').replace(/^claude-/, '');
  const label = m => m.value === 'default' ? `기본 (${nameOf(m.resolvedModel)})` : m.displayName;
  function paint() {
    sel.innerHTML = '';
    const old = document.createElement('optgroup'); old.label = '예전 모델';
    for (const m of list) { const o = new Option(label(m), m.value); (m.overflow ? old : sel).append(o); }
    if (old.children.length) sel.append(old);
    sel.value = cur; sel.disabled = !list.length;
    const m = list.find(x => x.value === cur); tag.textContent = m ? nameOf(m.value === 'default' ? m.resolvedModel : m.value) : '';
  }
  const set = call => ctl(call, 'model' + (++n), { subtype: 'set_model', model: cur });
  const apply = () => Tabs.list.forEach(t => set(t.chat.call));   // 모델은 모든 탭이 같이 씀
  sel.addEventListener('change', () => { cur = localStorage.model = sel.value; paint(); apply(); });
  return {
    begin(call) { ctl(call, 'init' + (++n), { subtype: 'initialize' }); if (cur !== 'default') set(call); },   // 새 대화가 켜질 때마다
    reply(r, note) {   // control_response
      const id = String(r.request_id || '');
      if (id.startsWith('init') && r.response && r.response.models) {
        list = r.response.models;
        if (!list.some(m => m.value === cur)) { cur = localStorage.model = 'default'; apply(); }
        paint();
      } else if (id.startsWith('model') && r.subtype === 'error') note('모델을 못 바꿨어: ' + (r.error || ''));
    },
  };
})();
