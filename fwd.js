/* 빨간 우체통 fwd.js - 161번: 받은 편지·카드를 '다른 친구한테 보내기' (답장 옆 버튼)
   · 받은 글과 편지지·카드가 그대로 담긴 편지 쓰기가 열려요 → 이름·내용을 바꿔서 보내요
   · 앱이 없는 분은 letter.html에서 바로 보내요 */
(() => {
  const st = document.createElement('style');
  st.textContent = `#rMbar{align-items:flex-end;gap:12px!important}#rMbar #rFwd{width:auto!important;height:48px!important;padding:0 16px!important;border-radius:24px!important;background:#c62828!important;border-color:#ff8a86!important;color:#fff!important;font-size:15px;font-weight:700;white-space:nowrap}`;
  document.head.appendChild(st);
  const b = document.createElement('button'); b.type = 'button'; b.id = 'rFwd'; b.textContent = '다른 친구한테 보내기';
  $('rMic').after(b);
  const ok = m => m && m.letter && !isMine(m) && !m.sample && !m.welcome && !m.stranger && !m.self;
  const sr = showReader;
  window.showReader = function(){ sr(); b.style.display = ok(curLetter) ? '' : 'none'; };
  showReader = window.showReader;
  /* 162번: 앱 없는 분이 웹에서 보낸 편지(nr)에 답장 → 그분은 우체통이 없으니 카톡으로 보내요 */
  const rp = $('rReply').onclick;
  $('rReply').onclick = () => {
    const L = curLetter && curLetter.letter; if (!L || !L.nr) { rp(); return; }
    closeReader(); openWriter({ to: L.fromName || '', toIds: null, via: 'kakao', body: '', paper: 'tulip', font: 'pen', stickers: ['🌷'], voice: null, draftId: null, align: '' });
    toast('답장은 카톡으로 보내요');
  };
  b.onclick = () => {
    const m = curLetter; if (!ok(m)) return; click();
    const L = m.letter, c = CARDS.find(x => x.id === L.paper), body = fwdBody(L, NAME_TAG);
    closeReader();
    openWriter({ to: '', toIds: null, body, paper: L.paperData ? 'tulip' : L.paper, font: L.font, stickers: L.stickers || [], voice: null, draftId: null, align: L.align || '', card: c ? c.kind : null, env: c && L.card ? { ...L.card, to: '', from: '' } : null });
    if (c) { W.stickers = L.stickers || []; buildStk(); applyW(); }
    toast('이름과 내용을 바꿔서 보내 보세요');
  };
})();
