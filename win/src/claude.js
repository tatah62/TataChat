// Claude Code 돌리기 — app/Term.swift(+pty.c) · app/Chat.swift 대응. 타타뷰 윈도우판 claude.js에서 떼어 와 줄임
'use strict';
const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawn, execFile, execFileSync } = require('child_process');

const exists = p => { try { fs.accessSync(p); return true; } catch { return false; } };

// ---------- 환경 (두 모드 공통) ----------

let regPath = null;
/// 레지스트리의 지금 PATH (앱을 켠 뒤에 Claude Code를 깔아도 찾게. 맥은 로그인 셸로 같은 효과)
function registryPath() {
  if (regPath !== null) return regPath;
  const q = k => {
    try {
      const m = execFileSync('reg', ['query', k, '/v', 'Path'], { encoding: 'utf8', windowsHide: true, timeout: 3000 }).match(/Path\s+REG_(?:EXPAND_)?SZ\s+(.*)/i);
      return m ? m[1].trim().replace(/%([^%]+)%/g, (s, v) => process.env[v] ?? s) : '';
    } catch { return ''; }
  };
  return regPath = q('HKLM\\SYSTEM\\CurrentControlSet\\Control\\Session Manager\\Environment') + ';' + q('HKCU\\Environment');
}
function claudeEnv() {
  const env = { ...process.env };
  // 다른 Claude Code 안에서 켰을 때 물려받는 표시 지우기 (안 지우면 대화 기록이 안 남음). Git Bash 위치는 사용자가 정한 설정이라 남김
  for (const k of Object.keys(env)) if (k === 'CLAUDECODE' || (k.startsWith('CLAUDE_CODE_') && k !== 'CLAUDE_CODE_GIT_BASH_PATH')) delete env[k];
  delete env.ELECTRON_RUN_AS_NODE; delete env.ELECTRON_NO_ATTACH_CONSOLE;
  env.TERM_PROGRAM = 'TataChat';
  if (!(env.LANG || '').includes('UTF-8')) env.LANG = 'ko_KR.UTF-8';
  const pk = Object.keys(env).find(k => k.toLowerCase() === 'path') || 'Path';
  const seen = new Set();
  env[pk] = [...(env[pk] || '').split(';'), ...registryPath().split(';'), path.join(os.homedir(), '.local', 'bin'), path.join(env.APPDATA || '', 'npm')]
    .filter(p => { const k = p.toLowerCase().replace(/\\$/, ''); if (!k || seen.has(k)) return false; seen.add(k); return true; }).join(';');
  return env;
}
function findClaude(env) {
  const pk = Object.keys(env).find(k => k.toLowerCase() === 'path');
  for (const d of (env[pk] || '').split(';').filter(Boolean)) for (const e of ['.exe', '.cmd']) { const p = path.join(d, 'claude' + e); if (exists(p)) return p; }
  return null;
}
/// 대화 번호는 영문·숫자·- 만 (명령에 그대로 들어가므로)
const safeSid = s => /^[A-Za-z0-9-]+$/.test(s || '') ? s : '';

// ---------- 터미널 모드: 진짜 터미널(ConPTY) 안에서 claude ----------

class Term {
  start({ cwd, cols, rows, resume }) {
    this.stop();
    const env = { ...claudeEnv(), TERM: 'xterm-256color', COLORTERM: 'truecolor' };
    const sid = safeSid(resume);
    const cmd = '[Console]::OutputEncoding = [Text.Encoding]::UTF8; [Console]::InputEncoding = [Text.Encoding]::UTF8; $OutputEncoding = [Text.Encoding]::UTF8; ' +
      `& claude${sid ? ' --resume ' + sid : ''}; Write-Host; Write-Host '[Claude가 끝났어. Ctrl+R 누르면 새로 시작해]'`;
    let p;
    try {
      p = require('node-pty').spawn('powershell.exe', ['-NoLogo', '-NoExit', '-ExecutionPolicy', 'Bypass', '-Command', cmd],
        { name: 'xterm-256color', cols: Math.max(cols, 20), rows: Math.max(rows, 5), cwd, env });
    } catch (e) { console.error('pty', e); return; }
    this.proc = p;
    p.onData(d => { if (this.proc === p) this.onData(Buffer.from(d, 'utf8')); });
    p.onExit(() => { if (this.proc === p) { this.proc = null; this.onExit(); } });
  }
  get running() { return !!this.proc; }
  write(s) { try { this.proc?.write(s); } catch { } }
  resize(cols, rows) { if (cols > 0 && rows > 0) try { this.proc?.resize(cols, rows); } catch { } }
  stop() { const p = this.proc; this.proc = null; if (p) try { p.kill(); } catch { } }
}

// ---------- 말풍선 모드: 화면 없이(stream-json) ----------

class Chat {
  get running() { return !!this.proc && this.proc.exitCode === null; }
  start({ cwd, resume }) {
    this.stop();
    const env = claudeEnv(), exe = findClaude(env);
    if (!exe) return;
    const args = ['-p', '--input-format', 'stream-json', '--output-format', 'stream-json', '--verbose', '--include-partial-messages', '--permission-prompt-tool', 'stdio'];
    const sid = safeSid(resume); if (sid) args.push('--resume', sid);
    const opts = { cwd, env, windowsHide: true, stdio: ['pipe', 'pipe', 'ignore'] };
    let p;
    try {
      p = /\.exe$/i.test(exe) ? spawn(exe, args, opts)
        : spawn(env.ComSpec || 'cmd.exe', ['/d', '/s', '/c', `""${exe}" ${args.join(' ')}"`], { ...opts, windowsVerbatimArguments: true });
    } catch { return; }
    p.on('error', () => { });
    if (!p.pid) return;
    this.proc = p;
    let buf = '';
    p.stdout.setEncoding('utf8');
    p.stdout.on('data', d => {
      if (this.proc !== p) return;
      buf += d;
      const ls = buf.split('\n'); buf = ls.pop();
      for (const l of ls) if (l.startsWith('{')) this.onLine(l.replace(/\r$/, ''));
    });
    p.stdin.on('error', () => { });
    p.on('close', () => { if (this.proc === p) { this.proc = null; this.onExit(); } });
  }
  write(line) { if (this.running) this.proc.stdin.write(line + '\n'); }
  stop() {
    const p = this.proc; this.proc = null;
    if (!p) return;
    p.stdin.end();
    if (p.exitCode === null) execFile('taskkill', ['/pid', String(p.pid), '/T', '/F'], { windowsHide: true }, () => { });
  }
}

/// 이 폴더의 대화 원본(~/.claude/projects/<폴더>/<번호>.jsonl): 번호를 주면 그것, 안 주면 말이 있는 가장 최근 것
function history(cwd, sid, maxLines = 400) {
  const dir = path.join(process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude'), 'projects', cwd.normalize('NFC').replace(/[^A-Za-z0-9]/g, '-'));
  const read = f => { try { return fs.readFileSync(f, 'utf8'); } catch { return ''; } };
  const mtime = f => { try { return fs.statSync(f).mtimeMs; } catch { return 0; } };
  let file = null;
  if (sid) { const f = path.join(dir, safeSid(sid) + '.jsonl'); if (exists(f)) file = f; }
  else {
    let fs_ = []; try { fs_ = fs.readdirSync(dir).filter(f => f.endsWith('.jsonl')).map(f => path.join(dir, f)); } catch { }
    file = fs_.map(f => [mtime(f), f]).sort((a, b) => b[0] - a[0]).map(x => x[1]).find(f => /"type":"(user|assistant)"/.test(read(f)));
  }
  return file ? { sid: path.basename(file, '.jsonl'), lines: read(file).split('\n').filter(Boolean).slice(-maxLines) } : null;
}

module.exports = { Term, Chat, history };
