// 테마 읽기: CSS 변수 → xterm 색 · 제목 막대 색
window.Theme = {
  v: n => getComputedStyle(document.body).getPropertyValue(n).trim(),
  xterm() {
    const v = this.v;
    return { background: 'rgba(0,0,0,0)', foreground: v('--fg'), cursor: v('--cur'), cursorAccent: v('--bg'), selectionBackground: v('--sel'),
      black: v('--black'), red: v('--red'), green: v('--green'), yellow: v('--yellow'), blue: v('--blue'), magenta: v('--magenta'), cyan: v('--cyan'), white: v('--white'),
      brightBlack: v('--bblack'), brightRed: v('--bred'), brightGreen: v('--bgreen'), brightYellow: v('--byellow'), brightBlue: v('--bblue'),
      brightMagenta: v('--bmagenta'), brightCyan: v('--bcyan'), brightWhite: v('--bwhite') };
  },
};
