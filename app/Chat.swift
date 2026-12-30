import Foundation

/// 말풍선 모드: 같은 Claude Code를 화면 없이(stream-json) 돌리고, 오가는 줄을 web/chat.js에 넘김
/// "이거 해도 돼?"는 --permission-prompt-tool stdio → control_request로 와서 chat.js가 버튼으로 답함
final class Chat {
    var proc: Process?
    var stdin: FileHandle?
    var onLine: ((String) -> Void)?
    var onExit: (() -> Void)?
    private var buf = Data()
    var running: Bool { proc?.isRunning == true }

    func start(cwd: String, resume: String?) {
        stop()
        var cmd = "exec claude -p --input-format stream-json --output-format stream-json --verbose --include-partial-messages --permission-prompt-tool stdio"
        if let r = resume, !r.isEmpty { cmd += " --resume " + Env.sq(r) }
        let p = Process()
        p.executableURL = URL(fileURLWithPath: Env.shell)
        p.arguments = ["-l", "-i", "-c", cmd]   // 로그인 셸이라야 claude 경로가 잡힘
        p.currentDirectoryURL = URL(fileURLWithPath: cwd)
        p.environment = Env.claude()
        let i = Pipe(), o = Pipe()
        p.standardInput = i; p.standardOutput = o; p.standardError = FileHandle.nullDevice
        buf = Data()
        o.fileHandleForReading.readabilityHandler = { [weak self] h in
            let d = h.availableData
            if d.isEmpty { h.readabilityHandler = nil; return }   // Claude가 끝남: 여기서 바로 멈춰야 창 닫은 뒤에 헛돌지 않음
            DispatchQueue.main.async {
                guard let self = self else { return }
                self.buf.append(d)
                while let nl = self.buf.firstIndex(of: 0x0A) {
                    let line = self.buf[self.buf.startIndex..<nl]; self.buf.removeSubrange(self.buf.startIndex...nl)
                    if let s = String(data: line, encoding: .utf8), s.hasPrefix("{") { self.onLine?(s) }
                }
            }
        }
        p.terminationHandler = { [weak self] q in DispatchQueue.main.async { if self?.proc === q { self?.proc = nil; self?.onExit?() } } }
        do { try p.run() } catch { return }
        proc = p; stdin = i.fileHandleForWriting
    }

    func write(_ line: String) {
        guard running, let h = stdin else { return }
        h.write((line + "\n").data(using: .utf8)!)
    }

    func stop() {
        if let p = proc { proc = nil; try? stdin?.close(); if p.isRunning { p.terminate() } }
        stdin = nil
    }

    /// 이 폴더의 대화 원본(~/.claude/projects/<폴더>/<번호>.jsonl): 번호를 주면 그것, 안 주면 말이 있는 가장 최근 것
    /// → 모드를 바꿀 때 같은 대화를 이어감
    static func history(cwd: String, sid: String?, maxLines: Int = 400) -> [String: Any]? {
        let fm = FileManager.default
        // 바로가기(심볼릭 링크) 폴더면 Claude는 진짜 경로로 적음
        let real = realpath(cwd, nil).map { p -> String in defer { free(p) }; return String(cString: p) } ?? cwd
        let enc = String(real.precomposedStringWithCanonicalMapping.unicodeScalars.map { CharacterSet.alphanumerics.contains($0) && $0.isASCII ? Character($0) : "-" })
        let dir = fm.homeDirectoryForCurrentUser.appendingPathComponent(".claude/projects").appendingPathComponent(enc)
        var file: URL?
        if let s = sid, !s.isEmpty {
            let f = dir.appendingPathComponent(s + ".jsonl"); if fm.fileExists(atPath: f.path) { file = f }
        } else {
            let date = { (u: URL) in (try? u.resourceValues(forKeys: [.contentModificationDateKey]).contentModificationDate) ?? .distantPast }
            let files = (try? fm.contentsOfDirectory(at: dir, includingPropertiesForKeys: [.contentModificationDateKey])) ?? []
            file = files.filter { $0.pathExtension == "jsonl" }.sorted { date($0) > date($1) }.first { f in
                guard let t = try? String(contentsOf: f, encoding: .utf8) else { return false }
                return t.contains("\"type\":\"user\"") || t.contains("\"type\":\"assistant\"")
            }
        }
        guard let f = file, let text = try? String(contentsOf: f, encoding: .utf8) else { return nil }
        return ["sid": f.deletingPathExtension().lastPathComponent, "lines": text.split(separator: "\n").suffix(maxLines).map(String.init)]
    }
}
