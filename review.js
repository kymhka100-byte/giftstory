/* 빨간 우체통 review.js - 161번: 써 본 지 한 달쯤 뒤 한 번 (162번: 사흘 → 한 달), 말로 한마디 후기 부탁
   · 건의하기 창(fbOv)을 같이 써요 · 보낸 후기는 관리자 화면 '후기 목록'에 "이름 - 내용 - 날짜"로 쌓여요 */
(() => {
  const DAY = 864e5; let t0 = 0;
  if (!LS.get('rp_rv_from', 0)) LS.set('rp_rv_from', Date.now());   // 새로 깔거나 다시 깔면 그날부터 한 달
  const iv = setInterval(() => {
    if (LS.get('rp_rv_ask', 0)) { clearInterval(iv); return; }
    const ok = started && homeOn && !S.on && !document.hidden && FB && authUid && LS.get('rp_auth', null) && !anyOv() && !$('nameOv').classList.contains('show') && Date.now() - LS.get('rp_rv_from', Date.now()) > 30 * DAY;
    if (!ok) { t0 = 0; return; }
    if (!t0) { t0 = Date.now(); return; }
    if (Date.now() - t0 < 8000) return;   // 홈 화면에서 8초쯤 쉬고 있을 때
    clearInterval(iv); LS.set('rp_rv_ask', Date.now());
    fbOpen(false); fbRv = true;
    $('fbTitle').textContent = '써 보시니 어떠세요?'; $('fbHint').textContent = '마이크를 누르고 말로 한마디 남겨 주시면 큰 힘이 돼요'; $('fbSend').textContent = '후기 보내기';
  }, 2000);
})();
