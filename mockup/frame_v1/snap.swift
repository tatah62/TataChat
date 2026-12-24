import Cocoa
import WebKit
class H: NSObject, WKScriptMessageHandler { func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) {
  guard let b = m.body as? [String:Any], let cmd = b["cmd"] as? String else { return }; if cmd == "log" { print("JSERR", b) }
  if cmd == "chatStart" { w.evaluateJavaScript("TC._r(\(b["id"]!), {ok:true})", completionHandler: nil) } } }
let a = NSApplication.shared; a.setActivationPolicy(.prohibited)
let dirp = CommandLine.arguments[1], h = H(), c = WKWebViewConfiguration(); c.websiteDataStore = .nonPersistent(); c.userContentController.add(h, name: "tc")
let w = WKWebView(frame: NSRect(x:0,y:0,width:860,height:600), configuration: c)
let d = URL(fileURLWithPath: dirp + "/web"); w.loadFileURL(d.appendingPathComponent("index.html"), allowingReadAccessTo: d)
@MainActor func js(_ s: String) async { do { _ = try await w.evaluateJavaScript(s + ";1") } catch { print(error) } }
Task { @MainActor in
  try? await Task.sleep(nanoseconds: 1_200_000_000)
  await js("document.getElementById('modeltag').textContent='Opus 5.6';TCChat.send('어제 윈도우에서 한 거 정리해줘');TCChat.event({type:'assistant',message:{id:'a',content:[{type:'tool_use',id:'t',name:'Bash',input:{description:'깃 기록 보기'}},{type:'text',text:'어제는 **숲속 탕**을 제일 많이 했어.\\n\\n- 데스크 배치를 옆으로 넘기는 걸로 정함\\n- 카톡 테마랑 폰 배경화면 새로 그림\\n- 타타챗 윈도우판 만듦'}]}});TCChat.event({type:'result',subtype:'success',result:''});TCChat.send('오 그럼 오늘은 뭐부터 해?');TCChat.event({type:'assistant',message:{id:'b',content:[{type:'text',text:'휴게소에서 손님이 두 방을 오가는 길부터 정하자. 그게 정해져야 특별손님 자리도 나와.'}]}});TCChat.event({type:'result',subtype:'success',result:''})")
  for t in ["night","day","wall"] { for f in ["now","fA","fB"] {
    await js("while(!document.body.classList.contains('\(t)'))TC.toggleTheme();document.body.classList.remove('fA','fB');'\(f)'!='now'&&document.body.classList.add('\(f)')")
    try? await Task.sleep(nanoseconds: 500_000_000)
    if let i = try? await w.takeSnapshot(configuration: nil), let r = NSBitmapImageRep(data: i.tiffRepresentation!)?.representation(using: .png, properties: [:]) { try! r.write(to: URL(fileURLWithPath: dirp + "/out/\(f)_\(t).png")) }
  } }
  exit(0)
}
DispatchQueue.main.asyncAfter(deadline: .now()+40) { print("timeout"); exit(1) }
a.run()
