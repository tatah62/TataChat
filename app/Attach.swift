import Cocoa
import WebKit

/// 그림·파일 붙이기에서 앱이 하는 일: 끌어다 놓은/복사한 파일의 진짜 경로 알아내기, 그림 파일 읽기 (나머지는 web/attach.js)
enum Attach {
    static let imageTypes = ["png": "image/png", "jpg": "image/jpeg", "jpeg": "image/jpeg", "gif": "image/gif", "webp": "image/webp",
                             "heic": "image/heic", "heif": "image/heif", "tif": "image/tiff", "tiff": "image/tiff", "bmp": "image/bmp"]
    static func paths(_ pb: NSPasteboard) -> [String] {
        let u = pb.readObjects(forClasses: [NSURL.self], options: [.urlReadingFileURLsOnly: true]) as? [URL] ?? []
        return u.map { $0.path }
    }
    /// 그림이면 data URL, 아니면(또는 40MB 넘으면) nil → 웹은 경로만 붙임
    static func image(_ path: String) -> String? {
        guard let t = imageTypes[(path as NSString).pathExtension.lowercased()],
              let n = (try? FileManager.default.attributesOfItem(atPath: path)[.size] as? NSNumber)?.intValue, n < 40_000_000,
              let d = FileManager.default.contents(atPath: path) else { return nil }
        return "data:\(t);base64," + d.base64EncodedString()
    }
}

/// 파일을 끌어다 놓으면 경로째로 받는 웹뷰 (웹의 drop은 경로를 안 알려 줌). 파일이 아니면 원래대로
final class DropWeb: WKWebView {
    var onDrag: ((Bool) -> Void)?
    var onFiles: (([String]) -> Void)?
    private var mine = false
    private(set) var lastDown: NSEvent?   // 제목 줄을 잡고 창을 옮길 때 씀 (Title.swift)
    override func mouseDown(with e: NSEvent) { lastDown = e; super.mouseDown(with: e) }
    override func draggingEntered(_ s: NSDraggingInfo) -> NSDragOperation {
        mine = !Attach.paths(s.draggingPasteboard).isEmpty
        guard mine else { return super.draggingEntered(s) }
        onDrag?(true); return .copy
    }
    override func draggingUpdated(_ s: NSDraggingInfo) -> NSDragOperation { mine ? .copy : super.draggingUpdated(s) }
    override func draggingExited(_ s: NSDraggingInfo?) { if mine { mine = false; onDrag?(false) } else { super.draggingExited(s) } }
    override func prepareForDragOperation(_ s: NSDraggingInfo) -> Bool { mine ? true : super.prepareForDragOperation(s) }
    override func performDragOperation(_ s: NSDraggingInfo) -> Bool {
        guard mine else { return super.performDragOperation(s) }
        mine = false; onDrag?(false); onFiles?(Attach.paths(s.draggingPasteboard)); return true
    }
}
