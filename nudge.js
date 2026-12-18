/* 빨간 우체통 nudge.js - 132번
   · "카톡 친구 불러볼까요?" 창: 설치하고 처음 한 번, 그 뒤 5일마다 한 번 (첫 화면 뜨고 5초 뒤) → 불러보기 = 카톡 친구 고르기
     음성 문자를 눌렀는데 친구 말풍선이 0~3개면 5초 뒤 → 불러보기 = 친구 부르기 창 (빨간 우체통·카톡·문자)
     오른쪽 위 작은 X로 닫기
   · 홍보 글: 저절로 계속 나오던 것 없앰 → 들어간 곳에 맞는 글만 1분 뒤 한 번 (＋ 메뉴 · 빨간 우체통 · 나와의 대화 · 공동체)
     한 번 본 글은 다시 안 나오고, 하루 2개까지
   · 큰 글씨: 홈 말풍선이 화면에 맞게 줄어요(맨 왼쪽 잘림 없음) · 대화방에선 YMwav 글씨 안 보이게(보내기 버튼과 겹침) */
(function(){
  const $ = id => document.getElementById(id);
  const DAY = 864e5;
  const st = document.createElement('style');
  st.textContent = `
body:not(.home) footer .sign{display:none!important}
body.bigz #lhMain #lhBubs{width:calc(100% - 16px)!important}
body.bigz #lhBubs .hb:not(.add){width:calc((100% - 82px) / 3)!important;min-width:0!important;flex:none!important;overflow:hidden!important;text-overflow:ellipsis;padding:3px 4px!important}
body.bigz #lhBubs > .hb.add{width:36px!important;height:36px!important}
#kfOv .panel{position:relative;max-width:320px;width:86%;text-align:center;border-radius:22px;padding:30px 18px 20px}
#kfOv h2{font-size:22px;margin:4px 0 18px;line-height:1.4}
#kfX{position:absolute;top:8px;right:10px;width:30px;height:30px;border:none;background:none;color:#aaa;font-size:22px;line-height:30px;padding:0}
#kfGo{width:100%;font-size:20px;font-weight:800;padding:14px;border:none;border-radius:14px;background:#fee500;color:#191919}
`;
  document.head.appendChild(st);

  /* ---------- 카톡 친구 불러볼까요? ---------- */
  const ov = document.createElement('div');
  ov.className = 'ov'; ov.id = 'kfOv';
  ov.innerHTML = '<div class="panel"><button id="kfX" title="닫기">✕</button><h2>💬 카톡 친구 불러볼까요?</h2><button id="kfGo">불러보기</button></div>';
  document.body.appendChild(ov);
  let kfMode = 'kakao';
  const busy = () => typeof anyOv === 'function' && anyOv() || $('nameOv') && $('nameOv').classList.contains('show') || document.hidden;
  const atHome = () => typeof homeOn !== 'undefined' && homeOn && !(typeof S !== 'undefined' && S.on);
  function kfShow(mode){
    if (busy() || !atHome()) return false;
    kfMode = mode; LS.set('rp_kf_at', Date.now());
    showOv('kfOv'); return true;
  }
  $('kfX').onclick = () => { click(); hideOv('kfOv'); };
  ov.addEventListener('click', e => { if (e.target === ov) hideOv('kfOv'); });
  $('kfGo').onclick = () => {
    click(); hideOv('kfOv');
    $('addRoom').click();   // 친구 부르기 창 (빨간 우체통 · 카톡 · 문자)
    if (kfMode === 'kakao') setTimeout(() => { const b = document.querySelector('#newOv [data-share="kakao"]'); if (b) b.click(); }, 250);   // 바로 카톡 친구 고르기
  };
  /* 첫 화면: 설치하고 처음 한 번 + 5일마다 (첫 화면이 뜨고 5초 뒤) */
  let homeSince = 0, kfDone = false;
  setInterval(() => {
    if (kfDone) return;
    const last = LS.get('rp_kf_home', 0);
    if (last && Date.now() - last < 5 * DAY) { kfDone = true; return; }
    const ok = atHome() && typeof lhShown === 'function' && lhShown() && !busy();
    if (!ok) { homeSince = 0; return; }
    if (!homeSince) { homeSince = Date.now(); return; }
    if (Date.now() - homeSince >= 5000 && kfShow('kakao')) { kfDone = true; LS.set('rp_kf_home', Date.now()); }
  }, 1000);
  /* 음성 문자: 친구 말풍선이 0~3개면 5초 뒤 */
  let vT = 0;
  document.addEventListener('click', e => {
    if (!e.target.closest('#lhVoice')) return;
    clearTimeout(vT);
    const n = document.querySelectorAll('#lhBubs [data-bub]').length;
    if (n > 3) return;
    if (Date.now() - LS.get('rp_kf_at', 0) < 30 * 60e3) return;   // 30분 안에 이미 물어봤으면 또 안 물어요
    vT = setTimeout(() => kfShow('pick'), 5000);
  }, true);

  /* ---------- 들어간 곳에 맞는 홍보 글 (5초 뒤 한 번 · 136번) ----------
     PROMOS 번호: 0 말로 문자 · 1 일기장 · 2 할 일 · 3 같이 듣기 · 4 가위바위보 · 5 모르는 사람 편지 · 6 공동체 · 7 크리스마스 · 8 연말연시
                 9 보관함 사진 · 10 편지에 파일 · 11 편지에 목소리 · 12 문서 보관 */
  const CTX = { plus: [3, 4, 9, 12], mail: [5, 7, 8, 10, 11], me: [1, 2, 9, 12], grp: [6] };
  let pT = 0, pHide = 0;
  function pAfter(ctx){ clearTimeout(pT); pT = setTimeout(() => pShow(ctx), 5000); }   // 136번: 1분 → 5초
  function pShow(ctx){
    if (document.hidden || typeof PROMOS === 'undefined') return;
    const today = new Date().toDateString(), d = LS.get('rp_pr_day', {});
    if (d.d !== today) { d.d = today; d.n = 0; }
    if (d.n >= 2) return;   // 하루 2개까지
    const seen = LS.get('rp_pr_seen', []), left = CTX[ctx].filter(i => !seen.includes(i) && PROMOS[i]);
    if (!left.length) return;   // 이곳 글은 다 봤어요
    const i = left[Math.floor(Math.random() * left.length)];
    seen.push(i); LS.set('rp_pr_seen', seen); d.n++; LS.set('rp_pr_day', d); LS.set('rp_promoI', i);
    $('promoTx').textContent = PROMOS[i]; $('promoTx').style.cssText = ''; $('promoBar').style.display = 'block';
    if (typeof promoPlace === 'function') promoPlace();
    clearTimeout(pHide); pHide = setTimeout(() => { $('promoBar').style.display = 'none'; }, 20000);
  }
  document.addEventListener('click', e => {
    const t = e.target;
    if (t.closest('#plusBtn')) pAfter('plus');
    else if (t.closest('#mailbox')) pAfter('mail');
    else if (t.closest('#meBtn')) pAfter('me');
    else if (t.closest('#grpMenu [data-gtab]')) pAfter('grp');
  }, true);
  document.addEventListener('visibilitychange', () => { if (document.hidden) clearTimeout(pT); });

  /* ---------- 133번: 아무도 안 들어온 초대 방은 다음 날 지워요 (숨겨 둔 '초대 N' 방이 쌓이지 않게) ---------- */
  async function invClean(){
    if (typeof FB === 'undefined' || !FB || typeof realMe === 'undefined') { setTimeout(invClean, 15000); return; }
    const pd = LS.get('rp_invpend', {}), now = Date.now();
    for (const [id, at] of Object.entries(pd)) {
      if (now - (at || 0) < DAY) continue;
      if (!getRooms().some(x => x.id === id)) { delete pd[id]; continue; }
      try {
        const mm = (await FB.D.get(FB.D.ref(FB.db, 'giftstory/rooms/' + id + '/members'))).val() || {};
        const other = Object.entries(mm).some(([u, v]) => !realMe.ids.includes(u) && v && !(typeof authUid !== 'undefined' && authUid && v.au === authUid));
        if (other || (typeof lastMsg !== 'undefined' && lastMsg[id])) { delete pd[id]; continue; }   // 친구가 들어왔어요 → 그대로 둬요
        if (id !== room) { removeRoom(id); delete pd[id]; }
      } catch (e) {}
    }
    LS.set('rp_invpend', pd);
  }
  setTimeout(invClean, 30000);
})();
