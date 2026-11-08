# ONARIA 웹 연결 — 2026-11-08

- 사용자 요청: 여섯 앱의 검증된 소스·문서 커밋/푸시 및 웹 운영 연결.
- 웹: https://onaria.ai.kr/webapp/
- 배포 소스 기준 커밋: 6a36b1b30f1cb2499b2f5468ffe272fcf2514396
- Git 브랜치: main
- 공개 브라우저: 390px / 1280px HTTP 200, JavaScript pageerror 0, 가로 넘침 없음.
- 여섯 서비스 health/readiness HTTP 200 확인.
- 정적 웹 릴리스: /opt/onaria/deployments/webapp/20261108-0ab1f838afc72c72
- 공개 main.dart.js SHA-256 일치: de07fd00712da1ccd868cb7bb09096f3b94cca4720cbe5a62f88000951cee716
- Flutter build web: --no-web-resources-cdn, ARI_APP_CHANNEL=prod 및 기존 앱 전용 HTTPS API.
- nginx 설정 백업·검사·reload 완료. 백엔드 코드·계정 활성화 설정은 이번 정적 배포에서 변경하지 않음.
- 앱마켓 바이너리 업로드·심사 상태 변경은 이번 작업에 포함하지 않음.
- GitHub Actions 결과는 별도 확인 대상이며, 위 운영 브라우저 검사는 로그인/결제 등 전체 수용 검증을 뜻하지 않음.
