// 타타챗 윈도우판 — app/main.swift 대응 (창·단축키·웹 연결)
// 탭 하나 = 폴더 하나 = Claude 하나 (탭 줄은 web/tabs.js). 화면(web/)은 맥과 같은 파일
'use strict';
const { app, BrowserWindow, Menu, Notification, dialog, ipcMain, protocol, shell } = require('electron');
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { spawn } = require('child_process');
const { Term, Chat, history } = require('./claude');

const WEB = app.isPackaged ? path.join(process.resourcesPath, 'web') : path.join(__dirname, '../../web');
const ICON = path.join(__dirname, '../res/icon.ico');
const BAR = 36;   // 제목 막대 높이 (preload의 #wintitle과 같음)
if (process.env.TC_DATA) app.setPath('userData', process.env.TC_DATA);   // 시험용: 설정을 따로

// 화면은 tc://app/ 로 내줌 (file:// 대신): Claude 답에 섞인 HTML이 스크립트로 돌지 않게 CSP를 붙이려고
protocol.registerSchemesAsPrivileged([{ scheme: 'tc', privileges: { standard: true, secure: true } }]);
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg' };
function serveWeb() {
  const inline = [...fs.readFileSync(path.join(WEB, 'index.html'), 'utf8').replace(/\r\n/g, '\n').matchAll(/<script>([\s\S]*?)<\/script>/g)]
    .map(m => `'sha256-${crypto.createHash('sha256').update(m[1]).digest('base64')}'`).join(' ');
  const csp = `default-src 'none'; script-src 'self' ${inline}; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:`;
  protocol.handle('tc', req => {
    const f = path.normalize(path.join(WEB, decodeURIComponent(new URL(req.url).pathname)));
    if (!f.startsWith(WEB + path.sep)) return new Response('', { status: 403 });
    try { return new Response(fs.readFileSync(f), { headers: { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream', 'content-security-policy': csp } }); }
    catch { return new Response('', { status: 404 }); }
  });
}

// ---------- 마지막 폴더 기억 ----------
const prefs = () => path.join(app.getPath('userData'), 'prefs.json');
const isDir = p => { try { return fs.statSync(p).isDirectory(); } catch { return false; } };
function lastDir() { try { const d = JSON.parse(fs.readFileSync(prefs(), 'utf8')).lastDir; if (isDir(d)) return d; } catch { } return os.homedir(); }
// ---------- 열린 탭 기억 (창마다 하나씩) ----------
const session = () => path.join(app.getPath('userData'), 'session.json');
let quitting = false;
function loadSession() {
  try {
    return JSON.parse(fs.readFileSync(session(), 'utf8')).map(s => ({ cur: s.cur, tabs: s.tabs.filter(t => isDir(t.cwd)) })).filter(s => s.tabs.length);
  } catch { return []; }
}
function saveSession() { try { fs.writeFileSync(session(), JSON.stringify(wins.map(w => w.saved).filter(Boolean))); } catch { } }

async function pick(near, parent) {
  const o = { title: 'Claude를 켤 폴더를 골라줘', buttonLabel: '이 폴더에서 열기', defaultPath: near, properties: ['openDirectory', 'createDirectory'] };
  const r = parent ? await dialog.showOpenDialog(parent, o) : await dialog.showOpenDialog(o);
  if (r.canceled || !r.filePaths[0]) return null;
  try { fs.writeFileSync(prefs(), JSON.stringify({ lastDir: r.filePaths[0] })); } catch { }
  return r.filePaths[0];
}

/// 그냥 열면 실행돼 버리는 파일은 메모장으로 (맥의 "열기"는 편집기로 열림)
const RUNS = /\.(exe|com|scr|pif|bat|cmd|ps1|psm1|vbs|vbe|js|jse|wsf|wsh|hta|msi|reg|lnk|url|py|pyw|jar|cpl|msc)$/i;
function openPath(p) {
  if (!exists(p)) return;
  if (RUNS.test(p)) spawn('notepad.exe', [p], { detached: true, stdio: 'ignore' }).unref(); else shell.openPath(p);
}
const exists = p => { try { return fs.statSync(p).isFile(); } catch { return false; } };

/// 그림이면 data URL, 아니면(또는 40MB 넘으면) null → 웹은 경로만 붙임 (app/Attach.swift 대응. heic·tiff는 크롬이 못 읽어서 경로만)
const IMAGES = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp', '.bmp': 'image/bmp' };
function readImage(p) {
  const t = IMAGES[path.extname(p).toLowerCase()];
  try { return t && fs.statSync(p).size < 40_000_000 ? `data:${t};base64,` + fs.readFileSync(p).toString('base64') : null; } catch { return null; }
}

// ---------- 창 ----------
const wins = [];
class Win {
  constructor(cwd, saved = null) {
    this.saved = saved;
    this.home = cwd; this.tabs = new Map(); this.active = null; this.pasted = [];
    this.term = new Term();
    const near = BrowserWindow.getFocusedWindow();
    const b = near && !near.isMaximized() ? near.getBounds() : null;
    this.window = new BrowserWindow({
      width: b ? b.width : 860, height: b ? b.height : 560, ...(b ? { x: b.x + 26, y: b.y + 26 } : {}),
      minWidth: 420, minHeight: 260, icon: ICON, backgroundColor: '#24474F', title: this.name,
      titleBarStyle: 'hidden', titleBarOverlay: { color: '#24474F', symbolColor: '#F6EEDC', height: BAR },
      webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true, spellcheck: false },
    });
    const w = this.window, wc = this.wc = w.webContents;
    w.on('page-title-updated', e => e.preventDefault());
    this.term.onData = d => this.js(`TC._term('${d.toString('base64')}')`);
    this.term.onExit = () => this.js(`TC._exit('term')`);
    // 링크는 브라우저로
    const out = url => { if (/^(https?|mailto):/i.test(url)) shell.openExternal(url); };
    wc.on('will-navigate', (e, url) => { e.preventDefault(); out(url); });
    wc.setWindowOpenHandler(({ url }) => { out(url); return { action: 'deny' }; });
    wc.on('before-input-event', (e, i) => this.key(e, i));
    wc.on('context-menu', (_e, p) => {
      const t = [];
      if (p.isEditable) t.push({ role: 'cut', label: '잘라내기' });
      if (p.isEditable || p.selectionText) t.push({ role: 'copy', label: '복사' });
      if (p.isEditable) t.push({ role: 'paste', label: '붙여넣기' }, { role: 'selectAll', label: '전체 선택' });
      if (t.length) Menu.buildFromTemplate(t).popup({ window: w });
    });
    w.on('focus', () => this.clearNote());
    w.on('closed', () => { this.clearNote(); this.term.stop(); this.stopChats(); wins.splice(wins.indexOf(this), 1); if (wins.length && !quitting) saveSession(); });   // 마지막 창이나 끝내기면 남겨 둠
    wins.push(this);
    wc.loadURL('tc://app/index.html');
    if (process.env.TC_EVAL) setTimeout(() => this.wc.executeJavaScript(process.env.TC_EVAL).catch(console.error), 3000);   // 시험용 (맥과 같음)
  }
  // 탭: 처음 보는 번호면 만듦. 폴더는 from 탭 것을 물려받음
  tab(id, from) {
    id = Number(id) || 1;
    let t = this.tabs.get(id);
    if (!t) {
      t = { id, cwd: this.tabs.get(Number(from))?.cwd || this.home, chat: new Chat() };
      t.chat.onLine = s => this.js(`TC._chat(${JSON.stringify(s)}, ${id})`);
      t.chat.onExit = () => this.js(`TC._exit('chat', ${id})`);
      this.tabs.set(id, t); this.active ||= t;
    }
    return t;
  }
  stopChats() { for (const t of this.tabs.values()) t.chat.stop(); }
  get cwd() { return this.active?.cwd || this.home; }
  get name() { return path.basename(this.cwd) || this.cwd; }
  js(s) { if (!this.window.isDestroyed()) this.wc.executeJavaScript(`void (${s})`).catch(() => { }); }
  title() { this.window.setTitle(this.name); this.wc.send('title', this.name); }

  // 알림 (app/Notify.swift 대응): 그 창을 보고 있으면 안 띄움. 창마다 하나만, 누르면 그 창이 앞으로 옴
  notify(title, body, chat, tab) {
    const w = this.window;
    if (w.isDestroyed() || w.isFocused()) return;
    this.clearNote();
    w.flashFrame(true);   // 알림을 꺼 놨어도 작업 표시줄은 깜빡임
    if (!Notification.isSupported()) return;
    const n = this.note = new Notification({ title, body: [chat || path.basename(tab.cwd) || tab.cwd, body].filter(Boolean).join('\n'), icon: ICON });
    n.on('click', () => { if (w.isDestroyed()) return; if (w.isMinimized()) w.restore(); w.show(); w.focus(); this.js(`Tabs.select(Tabs.byId(${tab.id}))`); });
    n.show();
  }
  clearNote() { this.note?.close(); this.note = null; if (!this.window.isDestroyed()) this.window.flashFrame(false); }

  // 맥의 ⌘ = Ctrl. 터미널 모드에서 Claude의 Ctrl+글자를 쓰려면 Ctrl+Shift+글자 (web/app.js가 그대로 보냄)
  key(e, i) {
    if (i.type !== 'keyDown') return;
    if (i.key === 'F12') { this.wc.toggleDevTools(); return; }
    if (i.key === 'F2' && !i.control && !i.alt) { e.preventDefault(); this.act('rename'); return; }
    if (!i.control || i.alt || i.meta) return;
    if (i.key === 'Tab') { e.preventDefault(); this.js(`Tabs.step(${i.shift ? -1 : 1})`); return; }
    if (i.shift) return;
    if (/^Digit[1-9]$/.test(i.code)) { e.preventDefault(); this.js(`Tabs.nth(${i.code[5]})`); return; }
    const f = { KeyT: 'tab', KeyN: 'new', KeyO: 'open', KeyR: 'restart', KeyW: 'close', KeyL: 'theme', Equal: 'bigger', NumpadAdd: 'bigger', Minus: 'smaller', NumpadSubtract: 'smaller' }[i.code];
    if (!f) return;
    e.preventDefault();
    if (!i.isAutoRepeat || f === 'bigger' || f === 'smaller') this.act(f);
  }
  async act(f) {
    switch (f) {
      case 'new': new Win(await pick(lastDir(), null) || os.homedir()); break;
      case 'open': this.js('TC.pickFolder()'); break;
      case 'restart': this.js('TC.restart()'); break;
      case 'tab': this.js('Tabs.open()'); break;
      case 'rename': this.js('Tabs.rename()'); break;
      case 'close': this.js('Tabs.close()'); break;   // 마지막 탭이면 창이 닫힘
      case 'theme': this.js('TC.toggleTheme()'); break;
      case 'settings': this.js('TC.settings()'); break;
      case 'bigger': this.js('TC.zoom(1)'); break;
      case 'smaller': this.js('TC.zoom(-1)'); break;
    }
  }
  menu() {
    const it = (label, key, f) => ({ label, accelerator: key, registerAccelerator: false, click: () => this.act(f) }), sep = { type: 'separator' };
    Menu.buildFromTemplate([
      it('새 탭', 'Ctrl+T', 'tab'), it('탭 이름 바꾸기', 'F2', 'rename'), it('새 창…', 'Ctrl+N', 'new'), it('이 탭 폴더 바꾸기…', 'Ctrl+O', 'open'), it('새 대화', 'Ctrl+R', 'restart'), sep,
      it('테마 바꾸기', 'Ctrl+L', 'theme'), it('글자 크게', 'Ctrl+=', 'bigger'), it('글자 작게', 'Ctrl+-', 'smaller'), it('설정…', 'Ctrl+,', 'settings'), sep,
      it('탭 닫기', 'Ctrl+W', 'close'), { label: '창 닫기', click: () => this.window.close() }, { label: '타타챗 끝내기', click: () => app.quit() },
    ]).popup({ window: this.window, x: 6, y: BAR });
  }

  async handle({ id = 0, cmd, args: a = {} }) {
    if (process.env.TC_DEBUG) console.log('cmd', cmd, Object.keys(a).sort().join(','));
    const reply = v => this.js(`TC._r(${Number(id)}, ${JSON.stringify(v ?? null)})`);
    const tab = this.tab(a.tab || this.active?.id, a.from), { cwd } = tab;
    switch (cmd) {
      case 'log': console.log('js:', a.m); return;
      case 'menu': this.menu(); return;
      case 'folder': this.act('open'); return;
      case 'ready': this.title(); return;
      case 'info': return reply({ cwd, name: this.name, home: os.homedir() });
      case 'termStart': this.stopChats(); this.term.start({ cwd, cols: a.cols | 0, rows: a.rows | 0, resume: a.resume }); return reply({ ok: this.term.running });
      case 'termWrite': this.term.write(String(a.data)); return reply(true);
      case 'termResize': this.term.resize(a.cols | 0, a.rows | 0); return reply(true);
      case 'chatStart': this.term.stop(); tab.chat.start({ cwd, resume: a.resume }); return reply({ ok: tab.chat.running });
      case 'chatWrite': tab.chat.write(String(a.line)); return reply(true);
      case 'tabSelect': this.active = tab; this.title(); return reply(true);
      case 'tabClose': tab.chat.stop(); this.tabs.delete(tab.id); return reply(true);
      case 'tabsLoad': {   // 갓 켜진 창: 번호는 1부터 차례로 (web/tabs.js와 같음)
        if (!this.saved) return reply(null);
        const { tabs, cur } = this.saved;
        this.tabs.clear(); this.active = null;
        tabs.forEach((t, i) => { this.tab(i + 1).cwd = t.cwd; });
        return reply({ cur: tabs.findIndex(t => t.id === cur), tabs: tabs.map(t => ({ title: t.title, named: t.named, sid: t.sid })) });
      }
      case 'tabsSave':
        this.saved = { cur: a.cur, tabs: a.tabs.map(t => ({ id: t.id, title: String(t.title), named: !!t.named, sid: String(t.sid), cwd: this.tab(t.id).cwd })) };
        saveSession(); return reply(true);
      case 'closeWindow': this.window.close(); return;
      case 'confirm': {
        const r = await dialog.showMessageBox(this.window, { type: 'question', message: String(a.text), buttons: [String(a.ok), '취소'], defaultId: 1, cancelId: 1, noLink: true });
        return reply(r.response === 0);
      }
      case 'stop': this.term.stop(); this.stopChats(); return reply(true);
      case 'history': return reply(history(cwd, a.sid) || {});
      case 'pickFolder': {
        const p = await pick(cwd, this.window);
        if (!p) return reply(null);
        tab.cwd = p; this.title(); return reply({ cwd: p, name: path.basename(p) || p });
      }
      case 'theme': {
        const dark = a.dark === '1';
        this.window.setBackgroundColor(a.bg);
        this.window.setTitleBarOverlay({ color: a.bg, symbolColor: dark ? '#F6EEDC' : '#2E3524', height: BAR });
        return reply(true);
      }
      case 'pasted': this.pasted = Array.isArray(a.paths) ? a.paths.map(String) : []; return;   // preload가 붙여넣기 직전에 알려 줌
      case 'clip': return reply(this.pasted);
      case 'dropped': this.js(`Attach.drag(false), Attach.addPaths(${JSON.stringify((a.paths || []).map(String))}), TC.focus()`); this.window.focus(); return;
      case 'readImage': return reply(readImage(String(a.path)));
      case 'notify': this.notify(String(a.title || ''), String(a.body || ''), String(a.chat || ''), tab); return reply(true);
      case 'openPath': openPath(path.resolve(cwd, String(a.path))); return reply(true);
      default: return reply(null);
    }
  }
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.setAppUserModelId('app.tata.chat');
  app.on('second-instance', () => { const w = wins[wins.length - 1]?.window; if (w) { if (w.isMinimized()) w.restore(); w.focus(); } });
  ipcMain.on('tc', (e, m) => { const w = wins.find(x => x.wc === e.sender); if (w && m && typeof m.cmd === 'string') w.handle(m); });
  app.whenReady().then(() => { Menu.setApplicationMenu(null); serveWeb(); const old = loadSession(); old.length ? old.forEach(s => new Win(s.tabs[0].cwd, s)) : new Win(lastDir()); });
  app.on('before-quit', () => { quitting = true; });
  app.on('window-all-closed', () => app.quit());
}
