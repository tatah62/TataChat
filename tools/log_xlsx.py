# 타타챗 로그 md → 엑셀. 로그를 고친 뒤 다시 돌리기 (엑셀에 표시해 둔 ✅는 그대로 남음. 로그나 엑셀 한쪽이라도 ✅면 ✅)
#   python tools/log_xlsx.py "<타타뷰>/Tata/타타챗/타타챗 로그.md" docs/타타챗_로그.xlsx
import sys, re, os
from openpyxl import Workbook, load_workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.formatting.rule import FormulaRule
md, out = sys.argv[1], sys.argv[2]
wb = Workbook(); F='Arial'
# 엑셀에서 직접 표시한 체크 살리기: 시트마다 (앞 칸들) → 맥, 윈도우
old={}
if os.path.exists(out):
    for w in load_workbook(out).worksheets:
        if w['A4'].value=='맥' and w['B4'].value=='윈도우':
            for q in w.iter_rows(min_row=5,values_only=True): old[(w.title,)+tuple(q[2:4])]=q[:2]
def checks(title,rows):
    for q in rows:
        for i,v in enumerate(old.get((title,)+tuple(q[2:4]),())):
            if v=='✅': q[i]='✅'
    return rows
line=Border(bottom=Side(style='thin',color='D8DEE0'))
def sheet(ws,title,sub,heads,rows,widths,status=None):
    ws.sheet_view.showGridLines=False
    ws['A1']=title; ws['A1'].font=Font(name=F,size=15,bold=True); ws['A2']=sub; ws['A2'].font=Font(name=F,size=10,color='63686C')
    for i,(h,w) in enumerate(zip(heads,widths),1):
        c=ws.cell(4,i,h); c.font=Font(name=F,bold=True,color='FFFFFF'); c.fill=PatternFill('solid',fgColor='2F6E76'); c.alignment=Alignment(horizontal='center',vertical='center')
        ws.column_dimensions[chr(64+i)].width=w
    ws.row_dimensions[4].height=22
    for r,row in enumerate(rows,5):
        n=1
        for i,v in enumerate(row,1):
            c=ws.cell(r,i,v); c.font=Font(name=F,size=10); c.border=line; c.alignment=Alignment(wrap_text=True,vertical='top',horizontal='center' if widths[i-1]<=11 else 'left')
            n=max(n,sum(max(1,-(-sum(2 if ord(ch)>255 else 1 for ch in l)//int(widths[i-1]-1))) for l in str(v).split('\n')))
        ws.row_dimensions[r].height=max(20,n*14.5+6)
    last=4+len(rows)
    dv=DataValidation(type='list',formula1='"⬜,✅,–"',allow_blank=False); ws.add_data_validation(dv); dv.add(f'A5:B{last}')
    for c in ('A','B'):
        for q in range(5,last+1): ws[f'{c}{q}'].font=Font(name=F,size=13); ws[f'{c}{q}'].alignment=Alignment(horizontal='center',vertical='center')
        ws.conditional_formatting.add(f'{c}5:{c}{last}',FormulaRule(formula=[f'${c}5="✅"'],fill=PatternFill('solid',bgColor='DCEBC4')))
        ws.conditional_formatting.add(f'{c}5:{c}{last}',FormulaRule(formula=[f'${c}5="⬜"'],fill=PatternFill('solid',bgColor='FFF3D6')))
    ws.freeze_panes='A5'; ws.auto_filter.ref=f'A4:{chr(64+len(heads))}{last}'
    ws.page_setup.orientation='landscape'; ws.page_setup.fitToWidth=1; ws.page_setup.fitToHeight=0; ws.sheet_properties.pageSetUpPr.fitToPage=True; ws.print_title_rows='4:4'
    return last
A='맥에서 Claude한테 "이슈 #3 해줘"'
todo=[
(1,'⬜','지금 바로','새 화면 설치','맥 터미널에 아래를 그대로 붙여넣기. 타타챗을 끄고 하기.\ncd ~/TataChat 2>/dev/null || cd ~/repos/TataChat; git pull && zsh tools/build.sh','창틀 없는 화면, 새 테마 네 개(실내탕 포함), 새 말풍선 색이 들어감. 탭은 아직 안 보임. 버전 글자도 0.3.3 그대로','직접 또는 Claude'),
(2,'⬜','지금 바로','산타 모자 빼기','tools/make_art.swift에서 12월에 dog_santa.png를 쓰는 부분 빼기','안 빼고 12월에 설치하면 말풍선 옆 얼굴만 산타 모자로 돌아옴. 1월에 설치하면 괜찮음',A),
(3,'⬜','탭','탭 줄 켜기','화면이 뜨기 전에 window.TCHost = { tabs: true } 넣기. 아래 4~7번이 다 된 다음에 켜기','탭 줄이 보임',A),
(4,'⬜','탭','탭마다 Claude 따로','app/main.swift: tab 번호마다 Chat과 폴더를 따로 두고, 돌려줄 때 번호 붙이기','여러 대화가 동시에 돌고 안 섞임',A),
(5,'⬜','탭','탭 열기·닫기·옮기기','tabSelect · tabClose · closeWindow · confirm, 메뉴 단축키 ⌘T ⌘W ⌘1~9 ⌃Tab','⌘W는 창 대신 탭을 닫음. 마지막 탭이면 창이 닫힘',A),
(6,'⬜','탭','껐다 켜도 탭 그대로','tabsSave · tabsLoad','다시 켜면 탭·제목·폴더·지난 대화가 돌아옴',A),
(7,'⬜','탭','알림에 대화 제목','notify에 오는 chat(제목) 쓰기, 누르면 그 탭으로','어느 탭에서 온 알림인지 보임',A),
(8,'⬜','나중','제목 줄 = 탭 줄','윈도우처럼 한 줄로 합칠지 타타가 정하기','',''),
(9,'⬜','마지막','버전 올리고 확인','VERSION을 0.3.5로. 한글 입력, 탭 두 개 동시에, 껐다 켜기, 알림 보기','맥이랑 윈도우 버전이 같아짐','타타 · Claude')]
win={2:'–',9:'⬜'}
todo=[['⬜',win.get(t[0],'✅'),t[0]]+list(t[2:]) for t in todo]
ws=wb.active; ws.title='맥에 할 일'
sheet(ws,'타타챗 맥에 할 일','윈도우 0.3.5를 맥에 맞추기 (2026-12-30). 맥·윈도우 칸을 눌러서 ✅ 고르기. 자세한 설명은 옆 시트 “맥 자세히”',['맥','윈도우','번호','언제','무엇','어떻게','되면 이렇게 됨','누가'],checks('맥에 할 일',todo),[7,9,7,11,24,58,46,26])
rows=[]; mk={}; ver=sec=''; code=lambda t: t.replace('`','').replace('**','')
for l in open(md,encoding='utf8'):
    l=l.rstrip()
    h=re.match(r'(##+) (.*?)(?: \| 맥 (.) · 윈도우 (.))?$',l)
    if h:
        if h[1]=='##': ver,sec=code(h[2]),''
        else: sec=code(h[2])
        mk[(ver,sec)]=(h[3] or '–',h[4] or '–')
    elif ver and re.match(r'\s*- ',l):
        deep=l.startswith('  '); t=code(l.strip()[2:])
        if deep: rows[-1][2]+='\n    – '+t
        else: rows.append([ver,sec,'• '+t])
merged=[]
for v,k,t in rows:
    if merged and merged[-1][:2]==[v,k]: merged[-1][2]+='\n'+t
    else: merged.append([v,k,t])
guide=[[*mk[(r[0],r[1])],r[1],r[2]] for r in merged if r[0].startswith('맥에서 따라잡기')]; logs=[[*mk[(r[0],r[1])],*r] for r in merged if not r[0].startswith('맥에서 따라잡기')]
assert guide and logs
def bold(ws,n,cols,top):
    prev=None
    for r in range(5,5+n):
        v=ws.cell(r,3).value
        for c in cols: ws.cell(r,c).font=Font(name=F,size=11,bold=True,color='2F6E76' if c==3 else '222426')
        if top and v==prev: ws.cell(r,3).font=Font(name=F,size=10,color='A9B3B7')
        elif top and prev:
            for c in ws[r]: c.border=Border(top=Side(style='medium',color='2F6E76'),bottom=line.bottom)
        prev=v
ws=wb.create_sheet('맥 자세히'); sheet(ws,'맥에서 따라잡기 (윈도우 0.3.5 기준)','위에서 아래로 1단계부터',['맥','윈도우','단계','내용'],checks('맥 자세히',guide),[7,9,34,125]); bold(ws,len(guide),(3,),False)
for r in logs:
    m=re.match(r'(.*?)\s*\((\d{4}-\d\d-\d\d)\)\s*(.*)',r[2]); r[2]=m.group(1)+'\n'+m.group(2); r[3]=r[3] or m.group(3) or '바뀐 것'
ws=wb.create_sheet('로그'); sheet(ws,'타타챗 로그','버전마다 바뀐 것. 최신이 맨 위. 맥·윈도우 칸을 눌러서 ✅ 고르기 (– 는 해당 없음)',['맥','윈도우','버전','무엇','내용'],checks('로그',logs),[7,9,20,26,120]); bold(ws,len(logs),(3,4),True)
wb.save(out)
w=load_workbook(out); print([(s.title,s.dimensions) for s in w], len(rows), sum(str(c.value).count('• ') for s in w.worksheets[1:] for row in s.iter_rows(min_row=5) for c in row if c.value))
