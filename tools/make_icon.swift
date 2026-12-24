// 아이콘 만들기: swift tools/make_icon.swift  (레포 맨 위에서, build.sh가 부름)
// 앱 = A(깜찍이 옆에 말풍선) → assets/icon_1024.png (알림 왼쪽에도 맥이 이 아이콘을 씀. B는 안 쓰기로 함)
// 얼굴은 타타뷰 아이콘에서 확정한 도트 그대로, 색은 사무실 테마. 시안: mockup/icon_v1
import AppKit
func col(_ s: String, _ a: CGFloat = 1) -> CGColor { var v: UInt64 = 0; Scanner(string: String(s.dropFirst())).scanHexInt64(&v); return CGColor(srgbRed: CGFloat((v >> 16) & 255) / 255, green: CGFloat((v >> 8) & 255) / 255, blue: CGFloat(v & 255) / 255, alpha: a) }
func ctx(_ w: Int, _ h: Int) -> CGContext { let c = CGContext(data: nil, width: w, height: h, bitsPerComponent: 8, bytesPerRow: 0, space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!; c.translateBy(x: 0, y: CGFloat(h)); c.scaleBy(x: 1, y: -1); return c }
func save(_ i: CGImage, _ n: String) { try! NSBitmapImageRep(cgImage: i).representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: n)) }
let PAL: [Character: String] = ["o": "#9C948C", "W": "#FFFFFF", "e": "#EDE4D6", "f": "#D9CDBB", "k": "#241A17", "N": "#161312", "G": "#5E5855", "p": "#F2A0A8"]
let FACE = ["...oooooooo...", "..oWWWWWWWWo..", ".oeWWWWWWWWeo.", "oeeWkWWWWkWeeo", "oeeWWWNNWWWeeo", "oeefWpGGpWfeeo", "oeefWWWWWWfeeo", ".ooWWWWWWWWoo.", "...oooooooo..."]
let H: CGFloat = 22, INK = "#3A4650"       // 반 칸 = 22픽셀 (얼굴 한 칸 = 두 개), 판 824
func icon(_ k: String) -> CGImage {
  let c = ctx(1024, 1024)
  c.addPath(CGPath(roundedRect: CGRect(x: 100, y: 100, width: 824, height: 824), cornerWidth: 185, cornerHeight: 185, transform: nil)); c.clip()
  let g = CGGradient(colorsSpace: nil, colors: [col("#FBFCFC"), col("#E4EAEC")] as CFArray, locations: [0, 1])!
  c.drawLinearGradient(g, start: CGPoint(x: 0, y: 100), end: CGPoint(x: 0, y: 924), options: [])
  // 가운데(512) 기준 반 칸 좌표, 세로는 판 위(100)부터
  func R(_ x: CGFloat, _ y: CGFloat, _ w: CGFloat, _ h: CGFloat, _ s: String) { c.setFillColor(col(s)); c.fill(CGRect(x: 512 + x * H, y: 100 + y * H, width: w * H, height: h * H)) }
  func face(_ x: CGFloat, _ y: CGFloat) { for (j, r) in FACE.enumerated() { for (i, ch) in r.enumerated() { if let p = PAL[ch] { R(x + CGFloat(i) * 2, y + CGFloat(j) * 2, 2, 2, p) } } } }
  func box(_ x: CGFloat, _ y: CGFloat, _ w: CGFloat, _ h: CGFloat, _ s: String) { R(x + 2, y, w - 4, h, s); R(x + 1, y + 1, w - 2, h - 2, s); R(x, y + 2, w, h - 4, s) }
  func bubble(_ x: CGFloat, _ y: CGFloat, _ w: CGFloat, _ h: CGFloat, _ tx: CGFloat, _ fill: String, _ shade: String) {
    for i in 0..<4 { R(tx - 1, y + h - 1 + CGFloat(i), 6 - CGFloat(i), 1, INK) }                                    // 꼬리
    box(x, y, w, h, INK); box(x + 1, y + 1, w - 2, h - 2, shade); box(x + 1, y + 1, w - 2, h - 3, fill)
    for i in 0..<3 { R(tx, y + h - 2 + CGFloat(i), 4 - CGFloat(i), 1, i == 0 ? shade : fill) } }
  func dots(_ x: CGFloat, _ y: CGFloat) { for i in 0..<3 { R(x + CGFloat(i) * 4, y, 2, 2, "#FFFFFF") } }
  switch k {
  case "A": face(-14, 16.5); bubble(-1, 3, 16, 10, 2, "#5E7F8E", "#4A6775"); dots(2, 7)
  default: bubble(-16.5, 5, 33, 25, -10, "#8FAAB5", "#748F9B"); face(-14, 8.5)
  }
  return c.makeImage()!
}
save(icon("A"), "assets/icon_1024.png")
print("아이콘 만듦: assets/icon_1024.png")
