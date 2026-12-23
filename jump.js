/* 빨간 우체통 jump.js - 153번: 앱 밖에서 알림 소리를 듣고 앱을 열면 → 마지막에 글을 보낸 친구 방으로 바로
   · 게임 초대가 마지막이면 그 게임으로 바로 (방에서 뒤로 = 홈 · 게임에서 뒤로 = 게임 목록)
   · 앱을 연 뒤 먼저 화면을 만지면 옮기지 않아요 · 편지가 마지막이면 홈에서 편지 봉투가 보여요 */
(function(){
  const WAIT = 15000;   // 앱을 열고 이 시간 안에만 (인터넷이 느린 폰도 되게)
  let since = LS.get('rp_away', 0), openAt = Date.now(), end = openAt + WAIT, on = !!since, best = null, gotAt = 0;
  if (['nt', 'f', 'iv', 'lt', 'gl', 'gi'].some(k => urlQ.has(k))) on = false;   // 알림·초대·편지 링크, 게임에서 나온 것은 그쪽이 먼저
  window.jumpStop = () => { on = false; best = null; };
  /* 안 읽은 글이 올 때마다 chat.js가 알려 줘요 */
  window.jumpGot = (id, m) => {
    if (!on && !document.hidden) return;
    const at = m.at || 0;
    if (at < since - 3000 || ['ginv', 'rinv'].includes(m.type) || (!document.hidden && at > openAt + 3000)) return;
    if (!best || at > best.at) { best = { id, at, type: m.type }; gotAt = Date.now(); }
  };
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { if (!on) { since = Date.now(); LS.set('rp_away', since); best = null; } return; }   // 잠깐 열렸다 다시 열린 것(새 버전)은 처음 나간 때 그대로
    if (since) { on = true; openAt = Date.now(); end = openAt + WAIT; if (best) gotAt = openAt; }
  });
  document.addEventListener('pointerdown', e => { if (!e.target.closest('#appLockOv')) jumpStop(); }, true);
  const locked = () => getComputedStyle($('appLockOv')).display !== 'none';
  const busy = () => !started || leaving || call || (window.RPSPK && RPSPK.hold) || S.on || $('txt').value.trim() || $('nameOv').classList.contains('show')
    || $('writer').classList.contains('show') || $('diary').classList.contains('show') || [...document.querySelectorAll('.ov.show')].some(o => o.id !== 'gmOv');
  setInterval(async () => {
    if (!on || document.hidden) return;
    if (locked()) { end = Date.now() + WAIT; return; }   // 잠금을 푸는 동안은 기다려요
    if (Date.now() > end) { jumpStop(); return; }
    if (!best || Date.now() - gotAt < 900 || busy()) return;   // 여러 방에서 왔으면 다 받은 뒤 마지막 것으로
    const b = best; jumpStop();
    if (b.type === 'letter') return;
    const cur = lastMsg[room];
    if (!homeOn && (room === b.id || (cur && !cur.me && cur.at >= b.at))) return;   // 지금 방에 더 나중 글이 왔으면 그대로
    if (b.type === 'gm' && LS.get('rp_auth', null)) {
      await gmCheck(b.id); const g = gmPend[b.id];   // 이미 끝난 게임이면 대화방으로
      if (g) { gmGo(g.game, b.id); return; }
    }
    openRoom(b.id);
  }, 300);
})();
