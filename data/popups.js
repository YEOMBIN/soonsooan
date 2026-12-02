/* =========================================================
   메인 팝업 설정 (피그마 32:132)
   - enabled: false 로 바꾸면 팝업이 나타나지 않음
   - items: 위에서부터 왼쪽→오른쪽 순서로 나란히 표시. 추가·삭제·순서 변경은 여기만 고치면 됨
       image  : 이미지 경로 (assets/img/popup/ 에 넣기)
       width / height : 이미지 원본 비율 (가로·세로 px). 피그마 크기 기준
       alt    : 이미지 설명 (보조기기용)
       link   : 누르면 이동할 주소. 확인된 곳만 넣고, 없으면 null
       newTab : 외부 주소면 true
   - '오늘 열지 않기'를 누르면 이 브라우저에서 오늘(현지 날짜) 하루 동안 다시 나타나지 않음
     팝업 내용을 바꿨다면 version 을 바꾸면 이전 '오늘 열지 않기' 기록과 상관없이 다시 표시됨
   ========================================================= */
/* 2026-12-02: 공식 채널 최신 게시물 — 블로그 최신 2건 + 칼럼 최신 1건 (data/feeds.js 기준)
   유튜브 영상은 메인 팝업에서 제외(순수안 소식 유튜브 탭에는 그대로 노출). 일반 팝업만 여기에 넣기 */
window.SS_POPUPS = {
  enabled: true,
  version: '2026-12-02',
  items: [
    {
      "image": "assets/img/data/blog-224494766948.webp?v=20261202a",
      "width": 572,
      "height": 572,
      "alt": "울쎄라피 프라임과 튠페이스, 함께 받으면 어떤 효과가 있을까요? | 강남 순수안피부과",
      "link": "https://blog.naver.com/soonsooan/224494766948",
      "newTab": true
    },
    {
      "image": "assets/img/data/blog-224493677251.webp?v=20261202a",
      "width": 572,
      "height": 572,
      "alt": "쥬베룩 시술 후 관리방법, 세안부터 운동·사우나까지 주의사항 총정리 | 강남 순수안피부과",
      "link": "https://blog.naver.com/soonsooan/224493677251",
      "newTab": true
    },
    {
      "image": "assets/img/data/notice-5687.webp?v=20261202a",
      "width": 572,
      "height": 572,
      "alt": "[순수안 보톡스 가이드 ④] 미간 보톡스 : 내천(川)자 주름 개선, 사나운 인상을 부드럽게, 부작용 방지까지 총정리",
      "link": "https://soonsooan.co.kr/s_4_1/5687",
      "newTab": true
    }
  ]
};
