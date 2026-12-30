/* 빨간 우체통 nudge.js - 168번
   · "카톡 친구 불러볼까요?" 창: 새로 가입하고 처음 홈에 왔을 때 딱 한 번 → 불러보기 = 바로 카톡 친구 고르기 (친구 창은 안 떠요)
     카톡에서 돌아오면 기다림 안내(waOv): 첫 편지 읽어 보기 · 빨간 우체통과 대화하기
     rp_first: 1 = 새로 가입 · 2 = 창을 띄움 · 3 = 불렀음(안내 남음) · 0 = 끝
   · 홍보 글: 들어간 곳에 맞는 글만 한 번 (＋ 메뉴 · 빨간 우체통 · 나와의 대화 · 공동체)
     한 번 본 글은 다시 안 나오고, 하루 2개까지
   · 큰 글씨: 대화방에선 YMwav 글씨 안 보이게(보내기 버튼과 겹침) */
(function(){
  const $ = id => document.getElementById(id);
  const DAY = 864e5;
  const st = document.createElement('style');
  st.textContent = `
body:not(.home) footer .sign{display:none!important}
#kfOv .panel{position:relative;max-width:320px;width:86%;text-align:center;border-radius:22px;padding:30px 18px 20px}
#kfOv h2{font-size:22px;margin:4px 0 18px;line-height:1.4}
#waOv .panel{position:relative}#waOv .big{height:54px;padding:0;font-size:18px;font-weight:700}
#kfX,#waX{position:absolute;top:8px;right:10px;width:30px;height:30px;border:none;background:none;color:#aaa;font-size:22px;line-height:30px;padding:0}
#kfGo{width:100%;font-size:20px;font-weight:800;padding:14px;border:none;border-radius:14px;background:#fee500;color:#191919}
`;
  document.head.appendChild(st);

  /* ---------- 카톡 친구 불러볼까요? ---------- */
  const ov = document.createElement('div');
  ov.className = 'ov'; ov.id = 'kfOv';
  ov.innerHTML = '<div class="panel"><button id="kfX" title="닫기">✕</button><h2>💬 카톡 친구 불러볼까요?</h2><button id="kfGo">불러보기</button></div>';
  document.body.appendChild(ov);
  const wa = document.createElement('div');
  wa.className = 'ov'; wa.id = 'waOv';
  wa.innerHTML = '<div class="panel mid"><button id="waX" title="닫기">✕</button><h2>친구를 불렀어요</h2><div class="mtx">기다리셔도 되고, 볼일 보셔도 돼요.<br>친구가 오면 알려 드릴게요.</div><button class="big" id="waLet">첫 편지 읽어 보기</button><button class="big r" id="waHost">빨간 우체통과 대화하기</button></div>';
  document.body.appendChild(wa);
  const busy = () => typeof anyOv === 'function' && anyOv() || $('nameOv').classList.contains('show') || document.hidden;
  const atHome = () => homeOn && !S.on;
  const st1 = v => LS.set('rp_first', v), hostLater = () => { if (!LS.get('rp_host_ask', 0)) LS.set('rp_host_due', Date.now() + DAY); };   // 친구가 하루 지나도 안 오면 빨간 우체통이 신청 (host.js)
  if (LS.get('rp_first', 0) === 2) { st1(0); hostLater(); }   // 창을 띄운 채 앱을 닫았어요
  window.firstRest = () => !!LS.get('rp_first', 0);   // 처음 흐름이 끝나기 전에는 친구 창이 저절로 안 떠요
  const kfEnd = () => { hideOv('kfOv'); st1(0); hostLater(); };
  $('kfX').onclick = () => { click(); kfEnd(); };
  ov.addEventListener('click', e => { if (e.target === ov) kfEnd(); });
  $('kfGo').onclick = async () => {
    click(); hideOv('kfOv'); st1(3);
    await shareTo('kakao', inviteURL(makeNewRoom()), inviteText(), { f: me.name, t: '' });   // 누른 순간 바로 카톡 친구 고르기
    setTimeout(waShow, 1500);
  };
  let waHostOk = false;
  async function waShow(){   // 카톡에서 돌아오면
    if (LS.get('rp_first', 0) !== 3) return;
    if (busy() || !atHome()) { setTimeout(waShow, 1000); return; }
    if (!noFriend()) { if (visibleRooms().length || grpList().length) st1(0); else setTimeout(waShow, 1000); return; }   // 친구가 있으면 안 띄워요 · 아직 못 읽었으면 조금 뒤
    waHostOk = !!(await hostGet()); if (busy() || LS.get('rp_first', 0) !== 3) { setTimeout(waShow, 1000); return; }
    $('waLet').style.display = waLetter() ? '' : 'none'; $('waHost').style.display = waHostOk ? '' : 'none';
    st1(0); hostLater(); showOv('waOv'); syncLayer();
  }
  const waLetter = () => selfL().find(m => m.welcome);
  $('waX').onclick = () => { click(); hideOv('waOv'); };
  $('waLet').onclick = () => { click(); hideOv('waOv'); const m = waLetter(); if (m) openLetter(m); };
  $('waHost').onclick = () => { click(); hideOv('waOv'); hostTalk(); };
  setInterval(() => { if (wa.classList.contains('show') && visibleRooms().length) hideOv('waOv'); }, 1500);   // 그 사이에 친구가 왔어요
  /* 새로 가입하고 처음 홈에 왔을 때 딱 한 번 */
  const kfT = setInterval(() => {
    if (!started) return;
    const f = LS.get('rp_first', 0);
    if (f !== 1) { clearInterval(kfT); if (f === 3) waShow(); return; }
    if (S.on) { st1(0); return; }   // 실버톡으로 가입한 분
    if (busy() || !atHome() || !lhShown()) return;
    st1(2); showOv('kfOv'); syncLayer();
  }, 700);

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
