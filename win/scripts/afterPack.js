// electron-builder afterPack: TataChat.exe에 아이콘과 버전 정보를 넣음
// (서명 도구(rcedit)를 안 쓰고 순수 JS(resedit)로 → 맥·리눅스에서 만들어도 됨)
'use strict';
const fs = require('fs');
const path = require('path');

exports.default = async function (ctx) {
  if (ctx.electronPlatformName !== 'win32') return;
  const ResEdit = require('resedit');
  const pkg = require('../package.json');
  const exe = path.join(ctx.appOutDir, ctx.packager.appInfo.productFilename + '.exe');
  const data = fs.readFileSync(exe);
  const exeObj = ResEdit.NtExecutable.from(data, { ignoreCert: true });
  const r = ResEdit.NtExecutableResource.from(exeObj);
  // 아이콘
  const ico = ResEdit.Data.IconFile.from(fs.readFileSync(path.join(__dirname, '..', 'res', 'icon.ico')));
  const groups = ResEdit.Resource.IconGroupEntry.fromEntries(r.entries);
  const gid = groups.length ? groups[0].id : 1, lang = groups.length ? groups[0].lang : 1033;
  ResEdit.Resource.IconGroupEntry.replaceIconsForResource(r.entries, gid, lang, ico.icons.map(i => i.data));
  // 버전 정보
  const vi = ResEdit.Resource.VersionInfo.fromEntries(r.entries)[0];
  if (vi) {
    const [a, b, c] = pkg.version.split('.').map(Number);
    const build = Number(pkg.buildNumber || 0);
    vi.setFileVersion(a, b, c, build, 1033); vi.setProductVersion(a, b, c, build, 1033);
    const name = ctx.packager.appInfo.productName;
    vi.setStringValues({ lang: 1033, codepage: 1200 }, {
      ProductName: name, FileDescription: name, CompanyName: 'Tata', LegalCopyright: 'Tata',
      OriginalFilename: path.basename(exe), InternalName: name, ProductVersion: pkg.version, FileVersion: `${pkg.version}.${build}`,
    });
    vi.outputToResourceEntries(r.entries);
  }
  r.outputResource(exeObj);
  fs.writeFileSync(exe, Buffer.from(exeObj.generate()));
};
