// 터미널 모드: xterm 화면. 글자 입력은 아래 입력줄로만 (한글 조합 때문에), 마우스 휠·클릭 신호만 Claude로
window.TCTerm = (function () {
  let t = null, fit = null;
  const el = document.getElementById('term');
  const send = d => TC.call('termWrite', { data: d });

  function make() {
    t = new Terminal({
      fontFamily: 'Menlo, "Apple SD Gothic Neo", monospace', fontSize: TC.fontSize(), lineHeight: 1.15, cursorBlink: true,
      allowProposedApi: true, allowTransparency: true, scrollback: 8000, macOptionIsMeta: true, theme: Theme.xterm(),
    });
    fit = new FitAddon.FitAddon(); t.loadAddon(fit);
    try { const u = new Unicode11Addon.Unicode11Addon(); t.loadAddon(u); t.unicode.activeVersion = '11'; } catch (e) { }
    t.open(el);
    t.attachCustomKeyEventHandler(() => false);
    const MOUSE = /^(?:\x1b\[<\d+;\d+;\d+[Mm]|\x1b\[M[\s\S]{3}|\x1b[\[O][AB])+$/;
    t.onData(d => { if (MOUSE.test(d)) send(d); });
    t.onBinary(d => { if (/^\x1b\[M/.test(d)) send(d); });
    t.onResize(({ cols, rows }) => TC.call('termResize', { cols, rows }));
    el.addEventListener('mouseup', () => setTimeout(() => { if (!t.hasSelection()) TC.focus(); }, 0));
    new ResizeObserver(() => layout()).observe(el);
  }
  function layout() { if (t && document.body.classList.contains('mode-term')) try { fit.fit(); } catch (e) { } }

  async function start(resume) {
    if (!t) make();
    t.reset(); layout();
    await TC.call('termStart', { cols: t.cols, rows: t.rows, resume: resume || '' });
  }
  function data(b64) {
    const s = atob(b64), u = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
    t && t.write(u);
  }
  // 입력줄에서 보낸 글: 붙여넣기로 넣고 Enter
  function deliver(text) { send('\x1b[200~' + text + '\x1b[201~'); setTimeout(() => send('\r'), 60); }
  function retheme() { if (t) t.options.theme = Theme.xterm(); }
  function font(px) { if (t) { t.options.fontSize = px; layout(); } }
  return { start, data, deliver, send, layout, retheme, font, exited() { } };
})();
