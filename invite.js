/* 빨간 우체통 invite.js - 149번: 모든 초대(친구·공동체·어르신·게임)가 같이 쓰는 초대 글과 안내 페이지 주소
   · 정식 출시하면 여기 글과 url 만 바꾸면 돼요 (안내 페이지 글은 invite.html) */
window.RPINV = {
  text: line => T(['빨간 우체통 비공개 초대', line, '플레이스토어 심사를 거쳐 등록된 앱이에요.', '당분간 구글 그룹을 통해 비공개로 운영해요.', '아래 링크를 열고 순서대로 누르시면 돼요.'].join('\n')),
  url: u => location.origin + '/invite.html' + String(u).slice(String(u).indexOf('?')),
  game: (file, g, n) => location.origin + '/invite.html?gi=' + file + '&gg=' + encodeURIComponent(g) + '&gn=' + encodeURIComponent(n || '')
};
