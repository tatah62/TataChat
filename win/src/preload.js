// 웹 화면(맥과 같은 파일)이 윈도우에서도 돌게 이어 주는 곳
//  · webkit.messageHandlers.tc 흉내 · 제목 막대 · 맥 글꼴 → 윈도우 글꼴 · ⌘ 표시 → Ctrl
'use strict';
const { contextBridge, ipcRenderer, webFrame, webUtils } = require('electron');

contextBridge.exposeInMainWorld('TCHost', { tabs: true });   // web/tabs.js가 탭 줄을 켬
contextBridge.exposeInMainWorld('webkit', { messageHandlers: { tc: { postMessage: m => ipcRenderer.send('tc', m) } } });

webFrame.insertCSS(`
@font-face { font-family: Menlo; src: local("Cascadia Mono"), local("Consolas"); }
@font-face { font-family: Menlo; font-weight: bold; src: local("Cascadia Mono Bold"), local("Consolas Bold"); }
@font-face { font-family: "Apple SD Gothic Neo"; src: local("Malgun Gothic"), local("맑은 고딕"); }
@font-face { font-family: "Apple SD Gothic Neo"; font-weight: bold; src: local("Malgun Gothic Bold"), local("맑은 고딕 Bold"); }
.sw button, .c-diff .hd { font-family: "Segoe UI", "Malgun Gothic", sans-serif !important; }
#wintitle { flex: none; height: 36px; display: flex; align-items: center; gap: 6px; padding: 0 172px 0 6px; background: var(--room); color: var(--fg);
  font: 12px "Segoe UI", "Malgun Gothic", sans-serif; user-select: none; -webkit-app-region: drag; }
#wintitle > button { -webkit-app-region: no-drag; flex: none; border: 0; background: none; color: var(--dim); font-size: 14px; width: 28px; height: 24px; border-radius: 5px; cursor: pointer; }
#wintitle > button:hover { background: var(--sel); color: var(--fg); }
#wintitle #tabs { flex: 0 1 auto; align-self: flex-end; min-width: 0; padding: 0; } #tabs .tab, #tabs .new { -webkit-app-region: no-drag; }
#folder { max-width: 200px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
`);

const ctrl = s => s.replace(/⌘/g, 'Ctrl+');
let name = '';
ipcRenderer.on('title', (_e, s) => { name = s; const t = document.getElementById('folder'); if (t) t.textContent = s; });

window.addEventListener('DOMContentLoaded', () => {
  const bar = document.createElement('div'); bar.id = 'wintitle';
  const b = document.createElement('button'), t = document.createElement('button');
  b.textContent = '☰'; b.title = '메뉴'; t.id = 'folder'; t.title = '이 탭 폴더 바꾸기 (Ctrl+O)'; t.textContent = name;
  b.addEventListener('click', () => ipcRenderer.send('tc', { cmd: 'menu' }));
  t.addEventListener('click', () => ipcRenderer.send('tc', { cmd: 'folder' }));
  bar.append(b, document.getElementById('tabs')); document.body.prepend(bar);   // 탭이 곧 제목 줄. 폴더 이름은 모델 이름 옆으로
  document.querySelector('#pills .sw').prepend(t);

  document.querySelectorAll('[title*="⌘"]').forEach(e => { e.title = ctrl(e.title); });
  // 안내 한 줄(.c-note)만 바꿈: Claude가 쓴 글 속 ⌘는 그대로
  new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) if (n.classList?.contains('c-note') && n.textContent.includes('⌘')) n.textContent = ctrl(n.textContent); })
    .observe(document.getElementById('chatlog'), { childList: true, subtree: true });
  ipcRenderer.send('tc', { cmd: 'ready' });
});

// 붙이기: 웹은 파일 경로를 모르니 여기서 알아내 넘김 (web/attach.js가 이어 받음). 경로 없는 것(스크린샷, 웹 그림)은 웹이 알아서
const paths = dt => [...(dt?.files || [])].map(f => webUtils.getPathForFile(f)).filter(Boolean);
window.addEventListener('paste', e => ipcRenderer.send('tc', { cmd: 'pasted', args: { paths: paths(e.clipboardData) } }), true);
window.addEventListener('drop', e => {
  const ps = paths(e.dataTransfer); if (!ps.length) return;
  e.preventDefault(); e.stopImmediatePropagation();
  ipcRenderer.send('tc', { cmd: 'dropped', args: { paths: ps } });
}, true);

// 맥은 편집이 ⌘, Claude 신호가 Ctrl이라 안 겹치는데 윈도우는 둘 다 Ctrl → 입력줄에 글이 있으면 편집 쪽으로.
// Ctrl+Z는 비어 있어도 Claude로 안 보냄 (지운 글 되살리기)
window.addEventListener('keydown', e => {
  if (!e.ctrlKey || e.shiftKey || e.altKey || e.target.id !== 'input') return;
  if (e.code === 'KeyZ' || (e.target.value && /^Key[AXY]$/.test(e.code))) e.stopImmediatePropagation();
}, true);
