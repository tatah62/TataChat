#!/bin/zsh
# 타타챗 빌드 → /Applications/TataChat.app 설치 (파일 이름은 영어, 보이는 이름은 타타챗).  zsh tools/build.sh   (설치 없이: zsh tools/build.sh --no-install)
set -e; cd "$(dirname "$0")/.."
VER=$(cat VERSION); OUT=build; APP="$OUT/TataChat.app"
mkdir -p $OUT web/themes
swift tools/make_art.swift; swift tools/make_icon.swift
I=$OUT/AppIcon.iconset; rm -rf $I; mkdir -p $I
for s in 16 32 128 256 512; do
  sips -z $s $s assets/icon_1024.png --out $I/icon_${s}x${s}.png >/dev/null
  sips -z $((s*2)) $((s*2)) assets/icon_1024.png --out $I/icon_${s}x${s}@2x.png >/dev/null
done
iconutil -c icns $I -o $OUT/AppIcon.icns
clang -c -O2 -target arm64-apple-macos13 app/pty.c -o $OUT/pty.o
swiftc -O -target arm64-apple-macos13 -import-objc-header app/pty.h -o $OUT/TataChat app/*.swift $OUT/pty.o -framework Cocoa -framework WebKit
rm -rf "$APP"; mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources"
cp $OUT/TataChat "$APP/Contents/MacOS/"; cp -R web "$APP/Contents/Resources/web"; cp $OUT/AppIcon.icns "$APP/Contents/Resources/"
cat > "$APP/Contents/Info.plist" <<PL
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>CFBundleName</key><string>TataChat</string>
<key>CFBundleDisplayName</key><string>TataChat</string>
<key>LSHasLocalizedDisplayName</key><true/>
<key>CFBundleDevelopmentRegion</key><string>ko</string>
<key>CFBundleIdentifier</key><string>app.tata.chat</string>
<key>CFBundleExecutable</key><string>TataChat</string>
<key>CFBundleIconFile</key><string>AppIcon</string>
<key>CFBundlePackageType</key><string>APPL</string>
<key>CFBundleShortVersionString</key><string>$VER</string>
<key>CFBundleVersion</key><string>$(date +%Y%m%d%H%M)</string>
<key>LSMinimumSystemVersion</key><string>13.0</string>
<key>NSHighResolutionCapable</key><true/>
</dict></plist>
PL
for l in ko en; do   # 보이는 이름
  mkdir -p "$APP/Contents/Resources/$l.lproj"
  printf '"CFBundleDisplayName" = "타타챗";\n"CFBundleName" = "타타챗";\n' > "$APP/Contents/Resources/$l.lproj/InfoPlist.strings"
done
codesign --force --deep -s - "$APP"
if [[ "$1" == "--no-install" ]]; then echo "빌드: $APP"; exit; fi
DST="/Applications/TataChat.app"
[[ -d "/Applications/타타챗.app" && ! -d "$DST" ]] && mv "/Applications/타타챗.app" "$DST"   # 옛 한글 파일 이름에서 옮기기
rm -rf "/Applications/Tata Claude.app" "/Applications/타타챗.app" "$DST/Contents"
ditto "$APP" "$DST"
rm -rf "$OUT"   # 사본이 남으면 앱 목록에 두 개로 뜸
echo "설치: $DST"
