import Cocoa
import WebKit

// 타타챗 — Claude Code를 터미널처럼 쓰는 가벼운 창. 말풍선, 온천·숲 배경
// 창 하나 = 폴더 하나 = Claude 하나. ⌘N 새 창(폴더 고르기), ⌘O 이 창 폴더 바꾸기, ⌘R 새 대화

/// 웹 → 앱 메시지를 창에 넘기는 얇은 연결 (WKUserContentController가 창을 꽉 붙잡지 않게)
final class Relay: NSObject, WKScriptMessageHandler {
    weak var win: Win?
    func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) { win?.handle(m.body) }
}

final class Win: NSObject, NSWindowDelegate {
    let window: NSWindow
    let web: DropWeb
    let id = UUID().uuidString   // 알림을 누르면 이 창을 찾는 번호
    var cwd: String
    let term = Term(), chat = Chat()
    private let relay = Relay()
    private let links: Links

    init(cwd: String) {
        self.cwd = cwd
        let cfg = WKWebViewConfiguration()
        cfg.userContentController.add(relay, name: "tc")
        cfg.preferences.setValue(true, forKey: "developerExtrasEnabled")
        let dir = Bundle.main.resourceURL!.appendingPathComponent("web")
        links = Links(home: dir.appendingPathComponent("index.html"))
        web = DropWeb(frame: .zero, configuration: cfg)
        web.setValue(false, forKey: "drawsBackground")
        window = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 860, height: 560),
                          styleMask: [.titled, .closable, .miniaturizable, .resizable], backing: .buffered, defer: false)
        super.init()
        relay.win = self
        window.titlebarAppearsTransparent = true
        window.contentView = web
        window.delegate = self
        window.minSize = NSSize(width: 420, height: 260)
        window.isReleasedWhenClosed = false
        term.onData = { [weak self] d in self?.js("TC._term('\(d.base64EncodedString())')") }
        term.onExit = { [weak self] in self?.js("TC._exit('term')") }
        chat.onLine = { [weak self] s in self?.js("TC._chat(\(Win.json([s]))[0])") }
        chat.onExit = { [weak self] in self?.js("TC._exit('chat')") }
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

    func retitle() { window.title = (cwd as NSString).lastPathComponent }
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
        switch cmd {
        case "info":
            reply(["cwd": cwd, "name": (cwd as NSString).lastPathComponent, "home": NSHomeDirectory()])
        case "termStart":
            chat.stop(); term.start(cwd: cwd, cols: int("cols"), rows: int("rows"), resume: str("resume")); reply(["ok": term.fd >= 0])
        case "termWrite": term.write(str("data")); reply(true)
        case "termResize": term.resize(cols: int("cols"), rows: int("rows")); reply(true)
        case "chatStart":
            term.stop(); chat.start(cwd: cwd, resume: str("resume")); reply(["ok": chat.running])
        case "chatWrite": chat.write(str("line")); reply(true)
        case "stop": term.stop(); chat.stop(); reply(true)
        case "history": reply(Chat.history(cwd: cwd, sid: str("sid")) ?? [:])
        case "pickFolder":
            App.pick(near: cwd, sheet: window) { [weak self] p in
                guard let self = self else { return }
                if let p = p { self.cwd = p; self.retitle(); reply(["cwd": p, "name": (p as NSString).lastPathComponent]) } else { reply(NSNull()) }
            }
        case "theme":   // 제목 막대도 테마 색으로
            let h = str("bg").dropFirst(); var v: UInt64 = 0; Scanner(string: String(h)).scanHexInt64(&v)
            window.backgroundColor = NSColor(srgbRed: CGFloat((v >> 16) & 255) / 255, green: CGFloat((v >> 8) & 255) / 255, blue: CGFloat(v & 255) / 255, alpha: 1)
            window.appearance = NSAppearance(named: str("dark") == "1" ? .darkAqua : .aqua); reply(true)
        case "clip": reply(Attach.paths(.general))
        case "readImage": reply(Attach.image(str("path")) ?? NSNull())
        case "notify": Notify.shared.post(self, title: str("title"), body: str("body")); reply(true)
        case "openPath": NSWorkspace.shared.open(URL(fileURLWithPath: str("path"))); reply(true)
        default: reply(NSNull())
        }
    }

    func windowDidBecomeKey(_ n: Notification) { Notify.shared.clear(self) }
    func windowWillClose(_ n: Notification) {
        Notify.shared.clear(self)
        term.stop(); chat.stop()
        web.configuration.userContentController.removeScriptMessageHandler(forName: "tc")
        App.wins.removeAll { $0 === self }
    }
}

final class App: NSObject, NSApplicationDelegate {
    static var wins: [Win] = []
    static var lastDir: String {
        get { UserDefaults.standard.string(forKey: "lastDir") ?? NSHomeDirectory() }
        set { UserDefaults.standard.set(newValue, forKey: "lastDir") }
    }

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
    @objc func settings(_ s: Any?) { key()?.js("TC.settings()") }
    @objc func toggleTheme(_ s: Any?) { key()?.js("TC.toggleTheme()") }
    @objc func bigger(_ s: Any?) { key()?.js("TC.zoom(1)") }
    @objc func smaller(_ s: Any?) { key()?.js("TC.zoom(-1)") }
    func key() -> Win? { App.wins.first { $0.window.isKeyWindow } ?? App.wins.last }

    func applicationDidFinishLaunching(_ n: Notification) {
        menu(); Notify.shared.setup()
        App.wins.append(Win(cwd: App.lastDir))
        NSApp.activate(ignoringOtherApps: true)
    }
    func applicationShouldTerminateAfterLastWindowClosed(_ s: NSApplication) -> Bool { true }

    func menu() {
        let main = NSMenu()
        func sub(_ title: String, _ items: [NSMenuItem]) { let m = NSMenu(title: title); items.forEach { m.addItem($0) }; let i = NSMenuItem(); i.submenu = m; main.addItem(i) }
        func it(_ t: String, _ a: Selector?, _ k: String, _ mods: NSEvent.ModifierFlags = .command, target: AnyObject? = nil) -> NSMenuItem {
            let i = NSMenuItem(title: t, action: a, keyEquivalent: k); i.keyEquivalentModifierMask = mods; if let tg = target { i.target = tg }; return i
        }
        sub("타타챗", [it("설정…", #selector(settings(_:)), ",", target: self), .separator(), it("타타챗 숨기기", #selector(NSApplication.hide(_:)), "h"), .separator(), it("타타챗 끝내기", #selector(NSApplication.terminate(_:)), "q")])
        sub("파일", [it("새 창…", #selector(newWindow(_:)), "n", target: self), it("이 창 폴더 바꾸기…", #selector(openFolder(_:)), "o", target: self),
                   it("새 대화", #selector(restart(_:)), "r", target: self), .separator(), it("창 닫기", #selector(NSWindow.performClose(_:)), "w")])
        sub("편집", [it("실행 취소", Selector(("undo:")), "z"), it("실행 복귀", Selector(("redo:")), "z", [.command, .shift]), .separator(),
                   it("잘라내기", #selector(NSText.cut(_:)), "x"), it("복사", #selector(NSText.copy(_:)), "c"),
                   it("붙여넣기", #selector(NSText.paste(_:)), "v"), it("전체 선택", #selector(NSText.selectAll(_:)), "a")])
        sub("보기", [it("테마 바꾸기", #selector(toggleTheme(_:)), "l", target: self), .separator(),
                   it("글자 크게", #selector(bigger(_:)), "=", target: self), it("글자 작게", #selector(smaller(_:)), "-", target: self)])
        let w = NSMenu(title: "윈도우"); w.addItem(it("최소화", #selector(NSWindow.performMiniaturize(_:)), "m")); let wi = NSMenuItem(); wi.submenu = w; main.addItem(wi)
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
