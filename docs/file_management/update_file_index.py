#!/usr/bin/env python3
"""ONARIA file index v1.0.0: read files and update local indexes; no moves."""
from pathlib import Path
import csv,datetime,json,unicodedata
VERSION='1.0.0'
ROOT=Path(__file__).resolve().parents[2]
DOCS=ROOT/'docs'
OUT=Path(__file__).resolve().parent
AUTOMATION=Path('/Users/Shared/ONARIA/marketing_auto_v5')
DOWNLOADS=Path('/Users/ari/Downloads')
rows=[]; states=[]
def add(p,category,state='확인'):
 if p.name.startswith('.') or '__pycache__' in p.parts:return
 try:
  st=p.stat(); rows.append({'category':category,'name':p.name,'path':str(p),'bytes':st.st_size,'modified':datetime.datetime.fromtimestamp(st.st_mtime).astimezone().isoformat(timespec='seconds'),'status':state})
 except OSError as e:states.append(str(p)+': '+type(e).__name__)
for p in sorted(DOCS.rglob('*')):
 if p.is_symlink():
  add(p,'기존 경로 연결','연결 → '+str(p.resolve()));continue
 if p.is_file() and '__pycache__' not in p.parts:
  relative=p.relative_to(DOCS)
  category={'business':'사업·공모전','marketing':'블로그·홍보','releases':'개발·출시','file_management':'파일 관리'}.get(relative.parts[0],'개발 문서')
  add(p,category)
output=AUTOMATION/'output'
if output.exists():
 for p in sorted(output.rglob('*')):
  if p.is_file() and p.suffix.lower() in {'.md','.html','.txt','.png','.jpg','.jpeg','.mp4','.srt','.aiff','.mp3'}:
   add(p,'자동 생성 홍보 자료','자동화 원래 위치 유지')
try:
 for p in sorted(DOWNLOADS.iterdir()):
  n=unicodedata.normalize('NFC',p.name).casefold()
  if ('onaria' in n or '오나리아' in n or '온아리아' in n) and p.is_file():add(p,'다운로드 후보','내용 확인 후 이동 필요')
 states.append('다운로드 폴더: 조회 완료; 관련 파일은 후보로 표시')
except PermissionError:states.append('다운로드 폴더: macOS 접근 차단(Operation not permitted); 조회·이동 미완료')
cols=['category','name','path','bytes','modified','status']
with (OUT/'ONARIA_FILE_INDEX.csv').open('w',encoding='utf-8-sig',newline='') as f:
 w=csv.DictWriter(f,fieldnames=cols);w.writeheader();w.writerows(rows)
(OUT/'ONARIA_FILE_INDEX.json').write_text(json.dumps({'version':VERSION,'updated':datetime.datetime.now().astimezone().isoformat(),'states':states,'files':rows},ensure_ascii=False,indent=2)+'\n')
lines=['# ONARIA 파일 목록','',f'관리 버전: {VERSION}',f'갱신: {datetime.datetime.now().astimezone().isoformat(timespec="seconds")}','',*states,'','## 저장 기준','','- 사업계획서·공모전: docs/business/','- 블로그·홍보: docs/marketing/','- 개발·테스트·출시: docs/releases/','- 파일 목록·이동 기록: docs/file_management/','- 자동 생성 중인 홍보 출력은 기존 위치를 유지하고 이 목록에서 확인한다.','- 개발 문서의 기존 경로는 참조 관계 때문에 유지한다.','- 다른 프로젝트, 실행 코드, 비밀 설정, 서명키는 정리 대상으로 삼지 않는다.','','## 파일 목록','','| 분류 | 파일명 | 위치 | 상태 |','|---|---|---|---|']
for row in rows:
 lines.append('| '+' | '.join(str(row[k]).replace('|','\\|') for k in ['category','name','path','status'])+' |')
lines+=['','## 목록 갱신','','```bash',f'python3 "{OUT / "update_file_index.py"}"','```','','## 이동 기록','','MOVES_2026-10-10.json에서 원래 경로·현재 경로·SHA-256 검증을 확인한다.','기존 위치의 심볼릭 링크가 새 위치를 가리킨다. 같은 이름 파일을 덮어쓰거나 삭제하지 않는다.']
(OUT/'ONARIA_FILE_INDEX.md').write_text('\n'.join(lines)+'\n')
print(json.dumps({'version':VERSION,'indexed_files':len(rows),'states':states,'index':str(OUT/'ONARIA_FILE_INDEX.md')},ensure_ascii=False))
if any('접근 차단' in s for s in states):print('DOWNLOADS_BLOCKED')
