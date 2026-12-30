import Foundation

/// 탭 하나 = 폴더 하나 = Claude 하나 (탭 줄은 web/tabs.js, 윈도우는 win/src/main.js의 tab())
final class Tab {
    let id: Int
    var cwd: String
    let chat = Chat()
    init(id: Int, cwd: String) { self.id = id; self.cwd = cwd }
}

/// 껐다 켜도 돌아오게: 창마다 { cur: 탭 번호, tabs: [{ id, title, named, sid, cwd }] }
enum Session {
    /// 시험할 땐 TC_DATA=<이름>으로 설정을 따로 씀
    static let prefs = ProcessInfo.processInfo.environment["TC_DATA"].flatMap { UserDefaults(suiteName: $0) } ?? .standard

    static func isDir(_ p: String) -> Bool { var d: ObjCBool = false; return FileManager.default.fileExists(atPath: p, isDirectory: &d) && d.boolValue }
    static func tabs(_ s: [String: Any]) -> [[String: Any]] { s["tabs"] as? [[String: Any]] ?? [] }

    /// 없어진 폴더의 탭과 빈 창은 뺌
    static func load() -> [[String: Any]] {
        (prefs.array(forKey: "session") as? [[String: Any]] ?? []).compactMap { s in
            let t = tabs(s).filter { isDir($0["cwd"] as? String ?? "") }
            return t.isEmpty ? nil : ["cur": s["cur"] as? Int ?? 0, "tabs": t]
        }
    }
    static func save(_ wins: [[String: Any]]) { prefs.set(wins, forKey: "session") }
}
