import Cocoa
import WebKit

/// 제목 줄 = 탭 줄 (win/src/preload.js의 #wintitle 대응). 맥은 신호등 버튼이 왼쪽에 있어서 그만큼 비켜 줌
enum Title {
    /// 페이지가 뜨기 전: web/tabs.js가 탭 줄을 켬
    static let host = "window.TCHost = { tabs: true };"
    /// 페이지가 그려진 뒤: ☰ + 탭을 맨 위로, 폴더 이름은 모델 이름 옆으로
    static let bar = """
    (() => {
      const post = (cmd, args) => webkit.messageHandlers.tc.postMessage({ cmd, args: args || {} });
      const css = document.createElement('style');
      css.textContent = `
        #wintitle { flex: none; height: 36px; display: flex; align-items: center; gap: 6px; padding: 0 40px 0 80px; background: var(--room); color: var(--fg);
          font: 12px -apple-system, "Apple SD Gothic Neo", sans-serif; user-select: none; -webkit-user-select: none; cursor: default; }
        body.full #wintitle { padding-left: 6px; }
        #wintitle > button { flex: none; border: 0; background: none; color: var(--dim); font-size: 14px; width: 28px; height: 24px; border-radius: 5px; cursor: pointer; }
        #wintitle > button:hover { background: var(--sel); color: var(--fg); }
        #wintitle #tabs { flex: 0 1 auto; align-self: flex-end; min-width: 0; padding: 0; }
        #folder { max-width: 200px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }`;
      document.head.append(css);
      const bar = document.createElement('div'), m = document.createElement('button'), f = document.createElement('button');
      bar.id = 'wintitle'; m.textContent = '☰'; m.title = '메뉴'; f.id = 'folder'; f.title = '이 탭 폴더 바꾸기 (⌘O)';
      m.addEventListener('click', () => post('menu')); f.addEventListener('click', () => TC.pickFolder());
      bar.append(m, document.getElementById('tabs')); document.body.prepend(bar);
      document.querySelector('#pills .sw').prepend(f);
      // 빈 곳을 잡으면 창이 움직이고, 두 번 누르면 창 크기 바꾸기
      bar.addEventListener('mousedown', e => { if (e.button === 0 && !e.target.closest('.tab, button, input')) post(e.detail === 2 ? 'titleDouble' : 'titleDrag'); });
      window.TCTitle = s => { f.textContent = s; };
      post('ready');
    })();
    """

    static func scripts(_ c: WKUserContentController) {
        c.addUserScript(WKUserScript(source: host, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        c.addUserScript(WKUserScript(source: bar, injectionTime: .atDocumentEnd, forMainFrameOnly: true))
    }
    /// 화면이 창 맨 위까지 올라오게. 빈 도구 막대는 신호등 버튼을 탭 줄 높이 가운데로 내리려고 둠
    static func setup(_ w: NSWindow) {
        w.styleMask.insert(.fullSizeContentView)
        w.titlebarAppearsTransparent = true; w.titleVisibility = .hidden; w.titlebarSeparatorStyle = .none
        w.toolbar = NSToolbar(); w.toolbarStyle = .unifiedCompact
        w.tabbingMode = .disallowed   // 맥 기본 창 탭과 안 헷갈리게
    }
    /// 시스템 설정의 "제목 막대 두 번 누르기"를 따름
    static func double(_ w: NSWindow) {
        switch UserDefaults.standard.string(forKey: "AppleActionOnDoubleClick") {
        case "Minimize": w.performMiniaturize(nil)
        case "None": break
        default: w.performZoom(nil)
        }
    }
}
