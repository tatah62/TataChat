// assets/icon_1024.png → win/res/icon.ico (아이콘 그림이 바뀌었을 때만 npm run icon)
'use strict';
const fs = require('fs');
const path = require('path');
let toIco = require('png-to-ico'); toIco = toIco.default || toIco;
toIco(path.join(__dirname, '../../assets/icon_1024.png')).then(b => {
  fs.writeFileSync(path.join(__dirname, '../res/icon.ico'), b); console.log('icon.ico', b.length);
});
