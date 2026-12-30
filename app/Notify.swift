import Cocoa
import UserNotifications

/// 알림: 답이 끝났을 때, 허용·질문을 기다릴 때. 그 창을 보고 있으면 안 띄움. 누르면 그 창의 그 탭이 앞으로 옴
final class Notify: NSObject, UNUserNotificationCenterDelegate {
    static let shared = Notify()
    private var center: UNUserNotificationCenter { UNUserNotificationCenter.current() }

    func setup() {
        center.delegate = self
        center.requestAuthorization(options: [.alert, .sound]) { _, _ in }
    }
    func post(_ w: Win, title: String, body: String, chat: String, tab: Tab) {
        if NSApp.isActive && w.window.isKeyWindow { return }
        NSApp.requestUserAttention(.informationalRequest)   // 알림을 꺼 놨어도 Dock 아이콘은 한 번 튐
        let c = UNMutableNotificationContent()
        c.title = title; c.subtitle = chat.isEmpty ? (tab.cwd as NSString).lastPathComponent : chat; c.userInfo = ["tab": tab.id]; c.body = body; c.sound = .default
        center.add(UNNotificationRequest(identifier: w.id, content: c, trigger: nil))   // 창마다 하나만 (새것이 옛것을 대신함)
    }
    func clear(_ w: Win) { center.removeDeliveredNotifications(withIdentifiers: [w.id]) }

    func userNotificationCenter(_ c: UNUserNotificationCenter, willPresent n: UNNotification, withCompletionHandler h: @escaping (UNNotificationPresentationOptions) -> Void) { h([.banner, .list, .sound]) }
    func userNotificationCenter(_ c: UNUserNotificationCenter, didReceive r: UNNotificationResponse, withCompletionHandler h: @escaping () -> Void) {
        let id = r.notification.request.identifier, tab = r.notification.request.content.userInfo["tab"] as? Int ?? 0
        DispatchQueue.main.async {
            if let w = App.wins.first(where: { $0.id == id }) { w.window.deminiaturize(nil); w.window.makeKeyAndOrderFront(nil); w.js("Tabs.select(Tabs.byId(\(tab)))") }
            NSApp.activate(ignoringOtherApps: true); h()
        }
    }
}
