import Foundation

/// 터미널 모드: Claude Code를 진짜 터미널(pty)로 돌림. 화면은 web/term.js(xterm)
final class Term {
    var fd: Int32 = -1
    var pid: pid_t = 0
    var source: DispatchSourceRead?
    var onData: ((Data) -> Void)?
    var onExit: (() -> Void)?

    func start(cwd: String, cols: Int, rows: Int, resume: String?) {
        stop()
        var env = Env.claude()
        env["TERM"] = "xterm-256color"
        env["COLORTERM"] = "truecolor"
        let launch = (resume?.isEmpty == false) ? "claude --resume " + Env.sq(resume!) : "claude"
        let cmd = launch + "; echo; echo '[Claude가 끝났어. ⌘R 누르면 새로 시작해]'; exec zsh -l -i"
        let args = [Env.shell, "-l", "-i", "-c", cmd]
        var cargs: [UnsafeMutablePointer<CChar>?] = args.map { strdup($0) } + [nil]
        var cenv: [UnsafeMutablePointer<CChar>?] = env.map { strdup("\($0.key)=\($0.value)") } + [nil]
        var p: pid_t = 0
        let m = cwd.withCString { tv_spawn($0, &cargs, &cenv, UInt16(max(cols, 20)), UInt16(max(rows, 5)), &p) }
        cargs.forEach { free($0) }; cenv.forEach { free($0) }
        guard m >= 0 else { return }
        fd = m; pid = p
        let src = DispatchSource.makeReadSource(fileDescriptor: m, queue: .main)
        src.setEventHandler { [weak self] in
            guard let self = self else { return }
            var buf = [UInt8](repeating: 0, count: 65536)
            let n = read(m, &buf, buf.count)
            if n > 0 { self.onData?(Data(buf[0..<n])) } else { self.stop(); self.onExit?() }
        }
        src.setCancelHandler { close(m) }
        source = src
        src.resume()
    }

    func write(_ s: String) {
        guard fd >= 0 else { return }
        let d = Array(s.utf8)
        _ = d.withUnsafeBufferPointer { Darwin.write(fd, $0.baseAddress, $0.count) }
    }

    func resize(cols: Int, rows: Int) {
        guard fd >= 0, cols > 0, rows > 0 else { return }
        _ = tv_resize(fd, UInt16(cols), UInt16(rows))
    }

    func stop() {
        if pid > 0 { kill(-pid, SIGHUP); kill(pid, SIGHUP) }
        source?.cancel(); source = nil
        fd = -1; pid = 0
    }
}

/// Claude Code에 넘기는 환경 (두 모드 공통)
enum Env {
    static let shell = FileManager.default.isExecutableFile(atPath: "/bin/zsh") ? "/bin/zsh" : "/bin/bash"
    static func sq(_ s: String) -> String { "'" + s.replacingOccurrences(of: "'", with: "'\\''") + "'" }
    static func claude() -> [String: String] {
        var env = ProcessInfo.processInfo.environment
        // 다른 Claude Code 안에서 켰을 때 물려받는 표시 지우기 (안 지우면 대화 기록이 안 남음)
        for k in env.keys where k == "CLAUDECODE" || k.hasPrefix("CLAUDE_CODE_") { env[k] = nil }
        env["TERM_PROGRAM"] = "TataClaude"
        if !(env["LANG"] ?? "").contains("UTF-8") { env["LANG"] = "ko_KR.UTF-8" }
        return env
    }
}
