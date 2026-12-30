import Cocoa
import WebKit

// 타타챗 — Claude Code를 터미널처럼 쓰는 가벼운 창. 말풍선, 온천·숲 배경
// 탭 하나 = 폴더 하나 = Claude 하나 (Tabs.swift). ⌘T 새 탭, ⌘N 새 창(폴더 고르기), ⌘O 이 탭 폴더 바꾸기, ⌘R 새 대화

/// 웹 → 앱 메시지를 창에 넘기는 얇은 연결 (WKUserContentController가 창을 꽉 붙잡지 않게)
final class Relay: NSObject, WKScriptMessageHandler {
    weak var win: Win?
    func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) { win?.handle(m.body) }
}

final class Win: NSObject, NSWindowDelegate {
    let window: NSWindow
    let web: DropWeb
    let id = UUID().uuidString   // 알림을 누르면 이 창을 찾는 번호
    let home: String   // 창을 연 폴더 (첫 탭이 물려받음)
    var tabs: [Int: Tab] = [:], active: Tab?
    var saved: [String: Any]?   // 다음에 켤 때 돌아올 탭들
    let term = Term()
    var cwd: String { active?.cwd ?? home }
    private let relay = Relay()
    private let links: Links

    init(cwd: String, saved: [String: Any]? = nil) {
        home = cwd; self.saved = saved
        let cfg = WKWebViewConfiguration()
        cfg.userContentController.add(relay, name: "tc")
        Title.scripts(cfg.userContentController)
        cfg.preferences.setValue(true, forKey: "developerExtrasEnabled")
        let dir = Bundle.main.resourceURL!.appendingPathComponent("web")
        links = Links(home: dir.appendingPathComponent("index.html"))
        web = DropWeb(frame: .zero, configuration: cfg)
        web.setValue(false, forKey: "drawsBackground")
        window = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 860, height: 560),
                          styleMask: [.titled, .closable, .miniaturizable, .resizable], backing: .buffered, defer: false)
        super.init()
        relay.win = self
        Title.setup(window)
        window.contentView = web
        window.delegate = self
        window.minSize = NSSize(width: 420, height: 260)
        window.isReleasedWhenClosed = false
        term.onData = { [weak self] d in self?.js("TC._term('\(d.base64EncodedString())')") }
        term.onExit = { [weak self] in self?.js("TC._exit('term')") }
        web.onDrag = { [weak self] on in self?.js("Attach.drag(\(on))") }
        web.onFiles = { [weak self] p in self?.js("Attach.addPaths(\(Win.json(p)));TC.focus()"); self?.window.makeKeyAndOrderFront(nil); NSApp.activate(ignoringOtherApps: true) }
        web.navigationDelegate = links; web.uiDelegate = links
        web.loadFileURL(links.home, allowingReadAccessTo: dir)
        retitle()
        if let k = NSApp.keyWindow { window.setFrame(k.frame.offsetBy(dx: 26, dy: -26), display: false) } else { window.center() }
        window.makeKeyAndOrderFront(nil)
        // 시험용: TC_EVAL에 적은 JS를 3초 뒤 실행 (평소엔 안 씀)
        if let e = ProcessInfo.processInfo.environment["TC_EVAL"] { DispatchQueue.main.asyncAfter(deadline: .now() + 3) { [weak self] in self?.js(e) } }
    }

    /// 처음 보는 번호면 만듦. 폴더는 from 탭 것을 물려받음
    func tab(_ id: Int, from: Int = 0) -> Tab {
        if let t = tabs[id] { return t }
        let t = Tab(id: id, cwd: tabs[from]?.cwd ?? home)
        t.chat.onLine = { [weak self] s in self?.js("TC._chat(\(Win.json([s]))[0], \(id))") }
        t.chat.onExit = { [weak self] in self?.js("TC._exit('chat', \(id))") }
        tabs[id] = t; if active == nil { active = t }
        return t
    }
    func stopAll() { term.stop(); tabs.values.forEach { $0.chat.stop() } }

    func retitle() {
        window.title = (cwd as NSString).lastPathComponent
        js("window.TCTitle && TCTitle(\(Win.json([window.title]))[0])")
    }
    func js(_ s: String) { web.evaluateJavaScript(s, completionHandler: nil) }
    static func json(_ o: Any) -> String {
        guard let d = try? JSONSerialization.data(withJSONObject: o), let s = String(data: d, encoding: .utf8) else { return "null" }
        return s
    }

    func handle(_ body: Any) {
        guard let b = body as? [String: Any], let cmd = b["cmd"] as? String else { return }
        let id = b["id"] as? Int ?? 0, a = b["args"] as? [String: Any] ?? [:]
        if ProcessInfo.processInfo.environment["TC_DEBUG"] != nil { print("cmd", cmd, a.keys.sorted()) }
        if cmd == "log" { print("js:", a["m"] ?? ""); return }
        let reply = { (v: Any) in self.js("TC._r(\(id), \(Win.json([v]))[0])") }
        let str = { (k: String) in a[k] as? String ?? "" }
        let int = { (k: String) in (a[k] as? NSNumber)?.intValue ?? 0 }
        let tab = self.tab(int("tab") > 0 ? int("tab") : active?.id ?? 1, from: int("from")), cwd = tab.cwd
        switch cmd {
        case "ready": retitle()
        case "menu": App.popMenu(web)
        case "titleDrag": if let e = web.lastDown, NSEvent.pressedMouseButtons & 1 == 1 { window.performDrag(with: e) }
        case "titleDouble": Title.double(window)
        case "info":
            reply(["cwd": cwd, "name": (cwd as NSString).lastPathComponent, "home": NSHomeDirectory()])
        case "termStart":
            tabs.values.forEach { $0.chat.stop() }; term.start(cwd: cwd, cols: int("cols"), rows: int("rows"), resume: str("resume")); reply(["ok": term.fd >= 0])
        case "termWrite": term.write(str("data")); reply(true)
        case "termResize": term.resize(cols: int("cols"), rows: int("rows")); reply(true)
        case "chatStart":
            term.stop(); tab.chat.start(cwd: cwd, resume: str("resume")); reply(["ok": tab.chat.running])
        case "chatWrite": tab.chat.write(str("line")); reply(true)
        case "stop": stopAll(); reply(true)
        case "tabSelect": active = tab; retitle(); reply(true)
        case "tabClose": tab.chat.stop(); tabs[tab.id] = nil; if active === tab { active = nil }; reply(true)
        case "tabsLoad":   // 갓 켜진 창: 번호는 1부터 차례로 (web/tabs.js와 같음). cur는 몇 번째인지로 바꿔 줌
            guard let s = saved else { reply(NSNull()); return }
            let old = Session.tabs(s)
            tabs = [:]; active = nil
            for (i, t) in old.enumerated() { self.tab(i + 1).cwd = t["cwd"] as? String ?? home }
            reply(["cur": old.firstIndex { $0["id"] as? Int == s["cur"] as? Int } ?? -1, "tabs": old])
        case "tabsSave":
            saved = ["cur": int("cur"), "tabs": (a["tabs"] as? [[String: Any]] ?? []).map { t -> [String: Any] in
                let id = (t["id"] as? NSNumber)?.intValue ?? 1
                return ["id": id, "title": t["title"] as? String ?? "", "named": t["named"] as? Bool ?? false, "sid": t["sid"] as? String ?? "", "cwd": self.tab(id).cwd]
            }]
            App.saveSession(); reply(true)
        case "closeWindow": window.close()
        case "confirm":
            let q = NSAlert(); q.messageText = str("text")
            q.addButton(withTitle: str("ok")).keyEquivalent = ""   // Enter로 실수로 닫지 않게
            q.addButton(withTitle: "취소").keyEquivalent = "\u{1b}"
            q.beginSheetModal(for: window) { reply($0 == .alertFirstButtonReturn) }
        case "history": reply(Chat.history(cwd: cwd, sid: str("sid")) ?? [:])
        case "pickFolder":
            App.pick(near: cwd, sheet: window) { [weak self] p in
                guard let self = self else { return }
                if let p = p { tab.cwd = p; self.retitle(); reply(["cwd": p, "name": (p as NSString).lastPathComponent]) } else { reply(NSNull()) }
            }
        case "theme":   // 제목 막대도 테마 색으로
            let h = str("bg").dropFirst(); var v: UInt64 = 0; Scanner(string: String(h)).scanHexInt64(&v)
            window.backgroundColor = NSColor(srgbRed: CGFloat((v >> 16) & 255) / 255, green: CGFloat((v >> 8) & 255) / 255, blue: CGFloat(v & 255) / 255, alpha: 1)
            window.appearance = NSAppearance(named: str("dark") == "1" ? .darkAqua : .aqua); reply(true)
        case "clip": reply(Attach.paths(.general))
        case "readImage": reply(Attach.image(str("path")) ?? NSNull())
        case "notify": Notify.shared.post(self, title: str("title"), body: str("body"), chat: str("chat"), tab: tab); reply(true)
        case "openPath": NSWorkspace.shared.open(URL(fileURLWithPath: str("path"), relativeTo: URL(fileURLWithPath: cwd, isDirectory: true))); reply(true)
        default: reply(NSNull())
        }
    }

    func windowDidBecomeKey(_ n: Notification) { Notify.shared.clear(self) }
    func windowWillClose(_ n: Notification) {
        Notify.shared.clear(self)
        stopAll()
        web.configuration.userContentController.removeScriptMessageHandler(forName: "tc")
        App.wins.removeAll { $0 === self }
        if !App.wins.isEmpty { App.saveSession() }   // 마지막 창이면 남겨 둠 (다음에 켤 때 돌아오게)
    }
    // 전체 화면에선 신호등 버튼이 없으니 탭을 왼쪽 끝으로. 빈 도구 막대도 숨김
    func windowWillEnterFullScreen(_ n: Notification) { window.toolbar?.isVisible = false; js("document.body.classList.add('full')") }
    func windowWillExitFullScreen(_ n: Notification) { window.toolbar?.isVisible = true; js("document.body.classList.remove('full')") }
}

final class App: NSObject, NSApplicationDelegate {
    static var wins: [Win] = []
    static var lastDir: String {
        get { Session.prefs.string(forKey: "lastDir") ?? NSHomeDirectory() }
        set { Session.prefs.set(newValue, forKey: "lastDir") }
    }
    static func saveSession() { Session.save(wins.compactMap { $0.saved }) }

    /// 폴더 고르기. 취소하면 nil
    static func pick(near: String, sheet: NSWindow?, done: @escaping (String?) -> Void) {
        let p = NSOpenPanel()
        p.canChooseDirectories = true; p.canChooseFiles = false; p.canCreateDirectories = true
        p.prompt = "이 폴더에서 열기"; p.message = "Claude를 켤 폴더를 골라줘"
        p.directoryURL = URL(fileURLWithPath: near)
        let fin = { (r: NSApplication.ModalResponse) in
            if r == .OK, let u = p.url { App.lastDir = u.path; done(u.path) } else { done(nil) }
        }
        if let w = sheet { p.beginSheetModal(for: w, completionHandler: fin) } else { fin(p.runModal()) }
    }

    @objc func newWindow(_ s: Any?) {
        App.pick(near: App.lastDir, sheet: nil) { p in App.wins.append(Win(cwd: p ?? NSHomeDirectory())) }
    }
    @objc func openFolder(_ s: Any?) { key()?.js("TC.pickFolder()") }
    @objc func restart(_ s: Any?) { key()?.js("TC.restart()") }
    @objc func newTab(_ s: Any?) { key()?.js("Tabs.open()") }
    @objc func closeTab(_ s: Any?) { key()?.js("Tabs.close()") }   // 마지막 탭이면 창이 닫힘
    @objc func renameTab(_ s: Any?) { key()?.js("Tabs.rename()") }
    @objc func nextTab(_ s: Any?) { key()?.js("Tabs.step(1)") }
    @objc func prevTab(_ s: Any?) { key()?.js("Tabs.step(-1)") }
    @objc func nthTab(_ s: NSMenuItem) { key()?.js("Tabs.nth(\(s.tag))") }
    @objc func settings(_ s: Any?) { key()?.js("TC.settings()") }
    @objc func toggleTheme(_ s: Any?) { key()?.js("TC.toggleTheme()") }
    @objc func bigger(_ s: Any?) { key()?.js("TC.zoom(1)") }
    @objc func smaller(_ s: Any?) { key()?.js("TC.zoom(-1)") }
    func key() -> Win? { App.wins.first { $0.window.isKeyWindow } ?? App.wins.last }

    func applicationDidFinishLaunching(_ n: Notification) {
        menu(); Notify.shared.setup()
        let old = Session.load()
        if old.isEmpty { App.wins.append(Win(cwd: App.lastDir)) }
        for s in old { App.wins.append(Win(cwd: Session.tabs(s)[0]["cwd"] as? String ?? App.lastDir, saved: s)) }
        NSApp.activate(ignoringOtherApps: true)
    }
    func applicationShouldTerminateAfterLastWindowClosed(_ s: NSApplication) -> Bool { true }
    func applicationWillTerminate(_ n: Notification) { App.wins.forEach { $0.stopAll() } }

    private func it(_ t: String, _ a: Selector?, _ k: String, _ mods: NSEvent.ModifierFlags = .command, target: AnyObject? = nil) -> NSMenuItem {
        let i = NSMenuItem(title: t, action: a, keyEquivalent: k); i.keyEquivalentModifierMask = mods; if let tg = target { i.target = tg }; return i
    }
    private static let f2 = String(UnicodeScalar(NSF2FunctionKey)!)
    /// 왼쪽 위 ☰ (윈도우와 같은 차례)
    static func popMenu(_ v: NSView) {
        guard let d = NSApp.delegate as? App else { return }
        let m = NSMenu()
        [d.it("새 탭", #selector(newTab(_:)), "t", target: d), d.it("탭 이름 바꾸기", #selector(renameTab(_:)), f2, [], target: d), d.it("새 창…", #selector(newWindow(_:)), "n", target: d),
         d.it("이 탭 폴더 바꾸기…", #selector(openFolder(_:)), "o", target: d), d.it("새 대화", #selector(restart(_:)), "r", target: d), .separator(),
         d.it("테마 바꾸기", #selector(toggleTheme(_:)), "l", target: d), d.it("글자 크게", #selector(bigger(_:)), "=", target: d), d.it("글자 작게", #selector(smaller(_:)), "-", target: d),
         d.it("설정…", #selector(settings(_:)), ",", target: d), .separator(),
         d.it("탭 닫기", #selector(closeTab(_:)), "w", target: d), d.it("창 닫기", #selector(NSWindow.performClose(_:)), "w", [.command, .shift]),
         d.it("타타챗 끝내기", #selector(NSApplication.terminate(_:)), "q")].forEach { m.addItem($0) }
        m.popUp(positioning: nil, at: NSPoint(x: 80, y: v.isFlipped ? 36 : v.bounds.height - 36), in: v)
    }

    func menu() {
        let main = NSMenu()
        func sub(_ title: String, _ items: [NSMenuItem]) { let m = NSMenu(title: title); items.forEach { m.addItem($0) }; let i = NSMenuItem(); i.submenu = m; main.addItem(i) }
        sub("타타챗", [it("설정…", #selector(settings(_:)), ",", target: self), .separator(), it("타타챗 숨기기", #selector(NSApplication.hide(_:)), "h"), .separator(), it("타타챗 끝내기", #selector(NSApplication.terminate(_:)), "q")])
        sub("파일", [it("새 탭", #selector(newTab(_:)), "t", target: self), it("탭 이름 바꾸기", #selector(renameTab(_:)), App.f2, [], target: self), .separator(),
                   it("새 창…", #selector(newWindow(_:)), "n", target: self), it("이 탭 폴더 바꾸기…", #selector(openFolder(_:)), "o", target: self),
                   it("새 대화", #selector(restart(_:)), "r", target: self), .separator(),
                   it("탭 닫기", #selector(closeTab(_:)), "w", target: self), it("창 닫기", #selector(NSWindow.performClose(_:)), "w", [.command, .shift])])
        sub("편집", [it("실행 취소", Selector(("undo:")), "z"), it("실행 복귀", Selector(("redo:")), "z", [.command, .shift]), .separator(),
                   it("잘라내기", #selector(NSText.cut(_:)), "x"), it("복사", #selector(NSText.copy(_:)), "c"),
                   it("붙여넣기", #selector(NSText.paste(_:)), "v"), it("전체 선택", #selector(NSText.selectAll(_:)), "a")])
        sub("보기", [it("테마 바꾸기", #selector(toggleTheme(_:)), "l", target: self), .separator(),
                   it("글자 크게", #selector(bigger(_:)), "=", target: self), it("글자 작게", #selector(smaller(_:)), "-", target: self)])
        let w = NSMenu(title: "윈도우"); w.addItem(it("최소화", #selector(NSWindow.performMiniaturize(_:)), "m")); w.addItem(.separator())
        w.addItem(it("다음 탭", #selector(nextTab(_:)), "\t", .control, target: self)); w.addItem(it("이전 탭", #selector(prevTab(_:)), "\t", [.control, .shift], target: self))
        let back = it("이전 탭", #selector(prevTab(_:)), "\u{19}", [.control, .shift], target: self)   // ⇧Tab은 다른 글자(\u{19})로 들어오기도 함
        back.isHidden = true; back.allowsKeyEquivalentWhenHidden = true; w.addItem(back)
        for n in 1...9 { let i = it("탭 \(n)", #selector(nthTab(_:)), "\(n)", target: self); i.tag = n; i.isHidden = true; i.allowsKeyEquivalentWhenHidden = true; w.addItem(i) }
        let wi = NSMenuItem(); wi.submenu = w; main.addItem(wi)
        NSApp.windowsMenu = w
        NSApp.mainMenu = main
    }
}

setvbuf(stdout, nil, _IONBF, 0)
let app = NSApplication.shared
let delegate = App()
app.delegate = delegate
app.setActivationPolicy(.regular)
app.run()
