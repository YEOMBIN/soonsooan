# 신규 메인 팝업 — 운영 홈페이지(soonsooan.co.kr, XE) 적용 방법

생성: `node tools/build-live-popup.js` → `tools/live-popup/ssp-popup.js` (CSS 내장 단일 파일, 가시안 js/popup.js·css/popup.css 기반)

## 적용 (SFTP 필요 — 21번 FTP는 닫혀 있고 22번 SFTP만 열림)
1. 백업: `layouts/main_layout/layout.html` 원본 내려받기
2. 업로드: `layouts/main_layout/ssp-popup/ssp-popup.js` (새 폴더·새 파일)
3. `layout.html` 의 `</body>` 바로 앞에 1줄 추가
   `<script src="/layouts/main_layout/ssp-popup/ssp-popup.js?v=20261202" defer></script>`
4. 관리자 › 캐시파일 재생성 (XE는 템플릿 수정 시간으로 자동 재컴파일하지만 확인용)

## 롤백
- 3번에서 넣은 1줄 삭제(또는 백업본으로 덮어쓰기) → 기존 팝업이 그대로 다시 보임
- 새 파일은 연결이 끊기면 영향 없음(지워도 됨)

## 동작
- 관리자 '팝업관리 › 팝업'(레이아웃 팝업 2칸)이 출력한 `#layG_divpopN` 의 이미지·이동 URL·새창 설정을 읽어 새 디자인으로 표시
- 새 팝업이 열린 뒤에만 기존 팝업을 숨김 → 오류·이미지 실패 시 기존 팝업 그대로(안전장치)
- PC 3·태블릿 2·모바일 1(가로 스와이프), 넘치면 캐러셀 / 전체 닫기 / 오늘 열지 않기 / 개별 닫기 없음
- 기존 '7일간 안띄우기'를 체크한 방문자의 선택 존중, HTML 방식 팝업 칸은 기존 그대로
