# 타타챗 (TataChat)

Claude Code를 터미널처럼 쓰는 가벼운 맥 앱. 왈리미 온천 배경.

- 창 하나 = 폴더 하나 = Claude 하나
- **말풍선** ↔ **터미널** (⌘T): 하던 대화를 그대로 이어서 다른 모양으로
- **밤**(노천탕) ↔ **낮**(휴게실, 다다미 초록) (⌘L)
- ⌘N 새 창(폴더 고르기) · ⌘O 이 창 폴더 바꾸기 · ⌘R 새 대화 · ⌘= / ⌘- 글자 크기
- 글은 아래 입력줄에 침 (한글 조합 때문에). 터미널 모드에서 입력줄이 비어 있으면 ↑↓ Esc Tab Enter는 Claude로 바로 감

## 설치
```
zsh tools/build.sh        # → /Applications/타타챗.app
```

## 윈도우 (`win/`)
화면(`web/`)은 맥과 같은 파일이고, `app/*.swift`가 하던 일만 Electron으로 새로 만듦. Claude Code가 먼저 깔려 있어야 함.
```
cd win
npm install
npm start          # 바로 켜 보기
npm run dist       # → win/dist/TataChat-0.1.0-win-setup.exe
```
- ⌘ 대신 **Ctrl** (Ctrl+T, Ctrl+L, Ctrl+N…). 메뉴는 왼쪽 위 ☰
- 터미널 모드에서 Claude의 Ctrl+글자가 앱 단축키와 겹치면 **Ctrl+Shift+글자** (예: Ctrl+Shift+O → Claude의 Ctrl+O)
- `npm start`에서 electron이 없다고 하면 `node node_modules/electron/install.js`

| 파일 | 하는 일 |
|---|---|
| `win/src/main.js` | 창·단축키·메뉴·웹 연결 (main.swift) |
| `win/src/claude.js` | 터미널·말풍선·지난 대화 (Term.swift, Chat.swift) |
| `win/src/preload.js` | 웹 화면을 윈도우에 맞추기: 제목 막대, 글꼴, ⌘→Ctrl |

## 파일 (기능별)
| 파일 | 하는 일 |
|---|---|
| `app/main.swift` | 창·메뉴·웹 연결 |
| `app/Term.swift` (+ `pty.c`) | 터미널 모드: claude를 진짜 터미널로 |
| `app/Chat.swift` | 말풍선 모드: claude -p stream-json, 지난 대화 읽기 |
| `web/app.js` | 모드·테마 바꾸기, 입력줄 |
| `web/term.js` | xterm 화면 |
| `web/chat.js` + `chat.css` | 말풍선 그리기, "해도 돼?" 버튼 |
| `web/theme.css` + `theme.js` | 두 테마 색 (여기만 고치면 됨) |
| `tools/make_art.swift` | 배경 그림·아이콘 (assets/onsen.png에서 방을 잘라 같은 톤으로) |

타타뷰(Tataview_Owner)의 Claude 칸 코드(Chat.swift, Terminal.swift, chat.js, pty.c, xterm)를 떼어 와서 줄임.
시험용: `TC_DEBUG=1`(오가는 명령 찍기), `TC_EVAL="JS"`(3초 뒤 실행)

만든 과정(시안·구조·헤맨 것): [docs/만든_과정.md](docs/만든_과정.md)
