// 그림·파일 붙이기: 붙여넣기(⌘V)·끌어다 놓기 → 입력줄 위에 작은 그림으로 모아 두고, 보낼 때 같이 보냄
//   그림 = 그림 그대로 Claude에게 · 다른 파일 = 경로만 적어 보냄 (Claude가 직접 열어 봄)
window.Attach = (function () {
  const row = document.getElementById('atts');
  const MAX = 2000;   // 긴 쪽 픽셀. 이보다 크면 줄임
  let items = [], work = Promise.resolve();
  const base = p => String(p || '').split(/[\\/]/).pop();

  function paint() {
    row.innerHTML = '';
    items.forEach((it, i) => {
      const d = document.createElement('div'); d.className = 'att' + (it.url ? ' im' : ''); d.title = it.path || it.name;
      if (it.url) { const im = document.createElement('img'); im.src = it.url; im.alt = it.name; d.append(im); }
      else { const s = document.createElement('span'); s.textContent = it.name; d.append(s); }
      const x = document.createElement('button'); x.textContent = '✕'; x.setAttribute('aria-label', it.name + ' 빼기');
      x.addEventListener('click', () => { items.splice(i, 1); paint(); TC.focus(); });
      d.append(x); row.append(d);
    });
  }
  // 어떤 그림이든 PNG로 (너무 무거우면 JPEG)
  const shrink = src => new Promise((ok, no) => {
    const im = new Image();
    im.onerror = () => no(new Error('그림을 못 읽음'));
    im.onload = () => {
      const k = Math.min(1, MAX / Math.max(im.naturalWidth, im.naturalHeight));
      const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.naturalWidth * k)); c.height = Math.max(1, Math.round(im.naturalHeight * k));
      const g = c.getContext('2d'); g.drawImage(im, 0, 0, c.width, c.height);
      let u = c.toDataURL('image/png');
      if (u.length > 4e6) { g.globalCompositeOperation = 'destination-over'; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); u = c.toDataURL('image/jpeg', .85); }
      ok(u);
    };
    im.src = src;
  });
  const read = f => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(r.error); r.readAsDataURL(f); });

  async function addPath(p) {
    const it = { name: base(p), path: p }, src = await TC.call('readImage', { path: p });
    if (src) { try { it.url = await shrink(src); } catch (e) { } }   // 못 읽는 그림은 경로만
    items.push(it);
  }
  async function addFile(f) {   // 경로를 모르는 것 (스크린샷, 웹에서 복사한 그림)
    if (!/^image\//.test(f.type)) { TCChat.note(`${f.name || '이 파일'}은 여기선 못 붙여. 그림만 돼.`); return; }
    try { items.push({ name: '그림', url: await shrink(await read(f)) }); } catch (e) { TCChat.note('그림을 못 읽었어.'); }
  }
  const queue = f => { work = work.then(f).catch(() => { }).then(paint); return work; };
  const addPaths = ps => queue(async () => { for (const p of ps) await addPath(p); });
  const addFiles = fs => queue(async () => { for (const f of fs) await addFile(f); });

  window.addEventListener('paste', e => {
    const cd = e.clipboardData, fs = [...(cd ? cd.files : [])];
    if (!fs.length || cd.getData('text/plain')) return;   // 글이 같이 있으면(워드·엑셀) 글로 붙임
    e.preventDefault();
    queue(async () => {
      const ps = await TC.call('clip');   // Finder에서 복사한 파일이면 경로가 옴
      if (ps && ps.length) for (const p of ps) await addPath(p); else for (const f of fs) await addFile(f);
    });
  });
  const drag = on => document.body.classList.toggle('dragging', !!on);
  const has = e => e.dataTransfer && [...e.dataTransfer.types].includes('Files');
  window.addEventListener('dragover', e => { if (has(e)) { e.preventDefault(); drag(true); } });
  window.addEventListener('dragleave', e => { if (!e.relatedTarget) drag(false); });
  window.addEventListener('drop', e => { drag(false); if (has(e)) { e.preventDefault(); addFiles([...e.dataTransfer.files]); } });

  return {
    addPaths, addFiles, drag,
    any: () => items.length > 0,
    settle: () => work,   // 아직 읽는 중인 그림 기다리기
    take() { const r = items; items = []; paint(); return r; },
    // Claude에게 보낼 모양
    content(text, list) {
      const ps = list.filter(x => x.path).map(x => '- ' + x.path);
      const t = [text.trim() ? text : '', ps.length ? '첨부한 파일:\n' + ps.join('\n') : ''].filter(Boolean).join('\n\n');
      const im = list.filter(x => x.url).map(x => { const m = /^data:([^;]+);base64,(.*)$/.exec(x.url); return { type: 'image', source: { type: 'base64', media_type: m[1], data: m[2] } }; });
      return im.length ? [...im, ...(t ? [{ type: 'text', text: t }] : [])] : t;
    },
  };
})();
