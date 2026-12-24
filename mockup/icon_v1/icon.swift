// 타타챗 아이콘 시안 v1: 사무실 테마 색 + 깜찍이 얼굴(타타뷰 아이콘에서 확정한 도트 그대로) + 말풍선.  swift icon.swift 저장할폴더
import AppKit
let out = CommandLine.arguments[1]
func col(_ s: String, _ a: CGFloat = 1) -> CGColor { var v: UInt64 = 0; Scanner(string: String(s.dropFirst())).scanHexInt64(&v); return CGColor(srgbRed: CGFloat((v >> 16) & 255) / 255, green: CGFloat((v >> 8) & 255) / 255, blue: CGFloat(v & 255) / 255, alpha: a) }
func ctx(_ w: Int, _ h: Int) -> CGContext { let c = CGContext(data: nil, width: w, height: h, bitsPerComponent: 8, bytesPerRow: 0, space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!; c.translateBy(x: 0, y: CGFloat(h)); c.scaleBy(x: 1, y: -1); return c }
func save(_ i: CGImage, _ n: String) { try! NSBitmapImageRep(cgImage: i).representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: out + "/" + n)) }
let PAL: [Character: String] = ["o": "#9C948C", "W": "#FFFFFF", "e": "#EDE4D6", "f": "#D9CDBB", "k": "#241A17", "N": "#161312", "G": "#5E5855", "p": "#F2A0A8"]
let FACE = ["...oooooooo...", "..oWWWWWWWWo..", ".oeWWWWWWWWeo.", "oeeWkWWWWkWeeo", "oeeWWWNNWWWeeo", "oeefWpGGpWfeeo", "oeefWWWWWWfeeo", ".ooWWWWWWWWoo.", "...oooooooo..."]
let H: CGFloat = 22, INK = "#3A4650"       // 반 칸 = 22픽셀 (얼굴 한 칸 = 두 개), 판 824
func icon(_ k: String) -> CGImage {
  let c = ctx(1024, 1024)
  c.addPath(CGPath(roundedRect: CGRect(x: 100, y: 100, width: 824, height: 824), cornerWidth: 185, cornerHeight: 185, transform: nil)); c.clip()
  let g = CGGradient(colorsSpace: nil, colors: [col("#FBFCFC"), col("#E4EAEC")] as CFArray, locations: [0, 1])!
  c.drawLinearGradient(g, start: CGPoint(x: 0, y: 100), end: CGPoint(x: 0, y: 924), options: [])
  if k == "C" { for i in 0..<10 { let y = 100 + CGFloat(i) * 88; c.setFillColor(col("#D3DCDF", 0.45)); c.fill(CGRect(x: 100, y: y, width: 824, height: 44)) } }   // 블라인드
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
  case "B": bubble(-16.5, 5, 33, 25, -10, "#8FAAB5", "#748F9B"); face(-14, 8.5)
  default:
    R(-2, 31, 4, 2, "#8E352C"); R(-3, 33, 6, 5, "#B8483E"); R(-3, 35, 6, 1, "#D9857A")                              // 넥타이
    face(-14, 14); bubble(-1, 2, 16, 9, 2, "#5E7F8E", "#4A6775"); dots(2, 5.5)
  }
  return c.makeImage()!
}
let ks = ["A", "B", "C"], im = ks.map(icon)
for (k, i) in zip(ks, im) { save(i, "\(k).png") }
let s = ctx(1500, 760); s.setFillColor(col("#AEBBC1")); s.fill(CGRect(x: 0, y: 0, width: 1500, height: 760))
func put(_ i: CGImage, _ x: CGFloat, _ y: CGFloat, _ z: CGFloat) { s.saveGState(); s.interpolationQuality = .high; s.translateBy(x: x, y: y + z); s.scaleBy(x: 1, y: -1); s.draw(i, in: CGRect(x: 0, y: 0, width: z, height: z)); s.restoreGState() }
for (n, i) in im.enumerated() { let x = CGFloat(n) * 500; put(i, x + 20, 0, 460)
  s.saveGState(); s.translateBy(x: x + 235, y: 490); s.scaleBy(x: 1, y: -1); NSGraphicsContext.current = NSGraphicsContext(cgContext: s, flipped: false)
  NSAttributedString(string: ks[n], attributes: [.font: NSFont.boldSystemFont(ofSize: 34), .foregroundColor: NSColor.darkGray]).draw(at: .zero); s.restoreGState()
  put(i, x + 90, 550, 128); put(i, x + 260, 582, 64); put(i, x + 370, 598, 32) }
save(s.makeImage()!, "sheet.png")
