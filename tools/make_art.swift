// 배경 그림 · 아이콘 만들기: swift tools/make_art.swift  (레포 맨 위에서)
// assets/onsen.png(왈리미 온천 도트)에서 방 하나를 잘라 배경색이랑 같은 톤 두 가지 색으로만 다시 칠함 → 글자가 잘 보이게
// 왼쪽·위 가장자리는 투명하게 스르륵 → 창 크기가 바뀌어도 배경색 위에 자연스럽게 놓임
import AppKit

func rgb(_ s: String) -> (CGFloat, CGFloat, CGFloat) { var v: UInt64 = 0; Scanner(string: String(s.dropFirst())).scanHexInt64(&v); return (CGFloat((v >> 16) & 255) / 255, CGFloat((v >> 8) & 255) / 255, CGFloat(v & 255) / 255) }
func load(_ p: String) -> CGImage { NSImage(contentsOfFile: p)!.cgImage(forProposedRect: nil, context: nil, hints: nil)! }
func ctx(_ w: Int, _ h: Int) -> CGContext { let c = CGContext(data: nil, width: w, height: h, bitsPerComponent: 8, bytesPerRow: 0, space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!; c.interpolationQuality = .none; return c }
func save(_ i: CGImage, _ p: String) { try! NSBitmapImageRep(cgImage: i).representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: p)) }

/// 두 색 톤으로 다시 칠하기
func duo(_ img: CGImage, _ d: String, _ l: String) -> CGImage {
    let w = img.width, h = img.height, c = ctx(w, h); c.draw(img, in: CGRect(x: 0, y: 0, width: w, height: h))
    let p = c.data!.assumingMemoryBound(to: UInt8.self), D = rgb(d), L = rgb(l)
    for r in 0..<h { for x in 0..<w { let i = r * c.bytesPerRow + x * 4
        let y = (0.3 * CGFloat(p[i]) + 0.59 * CGFloat(p[i + 1]) + 0.11 * CGFloat(p[i + 2])) / 255, t = min(1, max(0, (y - 0.15) / 0.8))
        p[i] = UInt8((D.0 + (L.0 - D.0) * t) * 255); p[i + 1] = UInt8((D.1 + (L.1 - D.1) * t) * 255); p[i + 2] = UInt8((D.2 + (L.2 - D.2) * t) * 255); p[i + 3] = 255
    } }
    return c.makeImage()!
}
/// 방 그림: 크게 키우고 왼쪽(·위) 가장자리를 투명하게
func room(_ src: CGImage, crop: CGRect, scale: Int, dark: String, light: String, fadeTop: Bool) -> CGImage {
    let art = duo(src.cropping(to: crop)!, dark, light)
    let w = Int(crop.width) * scale, h = Int(crop.height) * scale, c = ctx(w, h)
    c.draw(art, in: CGRect(x: 0, y: 0, width: w, height: h))
    c.setBlendMode(.destinationOut)
    let g = CGGradient(colorsSpace: CGColorSpaceCreateDeviceRGB(), colors: [CGColor(gray: 0, alpha: 1), CGColor(gray: 0, alpha: 0)] as CFArray, locations: [0, 1])!
    c.drawLinearGradient(g, start: CGPoint(x: 0, y: 0), end: CGPoint(x: CGFloat(w) * 0.32, y: 0), options: [])
    if fadeTop { c.drawLinearGradient(g, start: CGPoint(x: 0, y: h), end: CGPoint(x: 0, y: CGFloat(h) * 0.7), options: []) }
    return c.makeImage()!
}

let src = load("assets/onsen.png")
// 밤 = 노천탕 (오른쪽 바깥 전체), 낮 = 휴게실 (왼쪽 위 탁구대·소파 방) 다다미 초록
save(room(src, crop: CGRect(x: 262, y: 0, width: 119, height: 214), scale: 4, dark: "#1A353B", light: "#3B6670", fadeTop: false), "web/themes/night.png")
save(room(src, crop: CGRect(x: 0, y: 0, width: 145, height: 110), scale: 5, dark: "#C3CB9E", light: "#F2F4E4", fadeTop: true), "web/themes/day.png")
// 깜찍이 (12월엔 산타 모자 그림을 쓰고 싶으면 dog_santa.png로 바꾸기)
let month = Calendar.current.component(.month, from: Date())
let dog = load(month == 12 ? "assets/dog_santa.png" : "assets/dog.png")
let dc = ctx(dog.width, dog.height); dc.draw(dog, in: CGRect(x: 0, y: 0, width: dog.width, height: dog.height)); save(dc.makeImage()!, "web/themes/dog.png")

// 앱 아이콘: 노천탕 밤 바탕에 깜찍이
let S = 1024, ic = ctx(S, S)
let path = CGPath(roundedRect: CGRect(x: 100, y: 100, width: 824, height: 824), cornerWidth: 185, cornerHeight: 185, transform: nil)
ic.addPath(path); ic.clip()
let bg = rgb("#1E3B42"); ic.setFillColor(CGColor(srgbRed: bg.0, green: bg.1, blue: bg.2, alpha: 1)); ic.fill(CGRect(x: 0, y: 0, width: S, height: S))
let pool = duo(src.cropping(to: CGRect(x: 262, y: 0, width: 122, height: 90))!, "#1A353B", "#4A7A84")
ic.draw(pool, in: CGRect(x: 100, y: 100, width: 824, height: 608))
let face = load("assets/dog.png")
ic.draw(face, in: CGRect(x: 232, y: 190, width: 560, height: 560))
save(ic.makeImage()!, "assets/icon_1024.png")
print("그림 만듦: web/themes/night.png day.png dog.png, assets/icon_1024.png")
