import Cocoa
import WebKit

/// 말풍선 속 링크는 기본 브라우저에서 열고, 채팅 창은 그대로 둔다 (안 막으면 창이 그 사이트로 바뀌어서 못 돌아옴)
final class Links: NSObject, WKNavigationDelegate, WKUIDelegate {
    let home: URL
    var open: (URL) -> Void = { NSWorkspace.shared.open($0) }
    init(home: URL) { self.home = home }

    private func out(_ u: URL?) {
        if let u = u, ["http", "https", "mailto"].contains(u.scheme?.lowercased() ?? "") { open(u) }
    }

    func webView(_ w: WKWebView, decidePolicyFor a: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        let u = a.request.url, clicked = a.navigationType == .linkActivated
        if !clicked, a.targetFrame?.isMainFrame == false { decisionHandler(.allow); return }
        if !clicked, let u = u, u.isFileURL, u.path == home.path { decisionHandler(.allow); return }
        decisionHandler(.cancel); out(u)
    }

    /// target=_blank, window.open
    func webView(_ w: WKWebView, createWebViewWith c: WKWebViewConfiguration, for a: WKNavigationAction, windowFeatures f: WKWindowFeatures) -> WKWebView? {
        out(a.request.url); return nil
    }
}
