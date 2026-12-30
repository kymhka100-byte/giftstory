/* 빨간 우체통 host.js - 165번: 빨간 우체통(방장)과 대화하기 · 친구가 하나도 없는 사람 돕기
   · 음성 문자를 눌렀는데 친구가 하나도 없으면 → 친구 창(친구 찾기)이 바로 떠요 (168번: 처음 흐름이 끝난 뒤부터)
   · 찾는 친구가 없으면 "빨간 우체통이랑 대화할까요?" → 친구 신청 (nick.js)
   · 친구 창을 그냥 닫으면 5초 뒤, 또는 처음 가입하고 하루가 지나도 친구가 없으면 → "친구 신청이 들어왔어요" (한 번만) → 수락하면 바로 방으로
   · 168번: 화면에는 방장·영민 대신 "빨간 우체통"으로 보여요 · 방장이 누구인지는 아래 HOST_UID (설정 맨 아래 '내 번호') */
const HOST_UID = 'CFVJvPCk7dNuJduFgdgEZ7JeA9s2';
const HOST_ALIAS = '영민';   // 친구 찾기에서 이 이름으로 찾아도 방장이 나와요
const HOST_HI = '반가워요, 궁금한 거 편하게 물어보세요';
(function(){
  let host = null;
  window.hostGet = async () => {   // → { uid, n, n0, p, u } · 나이거나 이미 친구면 없음
    if (!FB || !authUid || me !== realMe) return null;
    if (!host) try {
      const get = p => FB.D.get(FB.D.ref(FB.db, 'giftstory/' + p)).then(s => s.val());
      const uid = HOST_UID || await get('notice/host');
      if (!okId(uid)) return null;
      const v = await get('nicks/' + uid); if (!v || !v.n || !v.u) return null;
      host = { uid, n: window.T('빨간 우체통'), n0: v.n, p: v.p || '', u: v.u, host: 1 };   // n0 = 진짜 닉네임
    } catch (e) { return null; }
    if (host.uid === authUid || me.ids.includes(host.u)) return null;
    return getRooms().some(x => Object.entries(roomMembers[x.id] || {}).some(([u, v]) => u === host.u || (v && v.au === host.uid))) ? null : host;
  };
  /* 개발자로 등록된 폰 = 방장 (room.js devCheck) */
  window.hostMe = () => { if (FB && authUid && isDev) FB.D.set(FB.D.ref(FB.db, 'giftstory/notice/host'), authUid).catch(() => {}); };

  /* 친구가 하나도 없는지 (아직 방 사람을 못 읽었으면 '있음'으로 봐요) */
  const none = () => !!FB && !!authUid && !visibleRooms().length && !grpList().length && !getRooms().some(x => !invPend(x.id) && !roomMembers[x.id]);
  window.noFriend = none;

  /* 그냥 닫았는지 보기 */
  let watch = false, tried = false, T = 0;
  window.frTried = () => { tried = true; };   // 찾아봤거나 카톡·문자로 불렀어요
  window.frOpened = plain => { watch = !!plain && homeOn && none(); tried = false; clearTimeout(T); };
  new MutationObserver(() => {
    if (!watch || $('newOv').classList.contains('show')) return;
    watch = false; if (tried || LS.get('rp_host_ask', 0) || LS.get('rp_host_due', 0)) return;   // 처음 가입한 날은 하루 뒤에
    clearTimeout(T); T = setTimeout(ask, 5000);
  }).observe($('newOv'), { attributes: true, attributeFilter: ['class'] });

  const ov = document.createElement('div'); ov.className = 'ov'; ov.id = 'hostOv';
  ov.innerHTML = `<div class="panel mid"><div class="hoAv"></div><h2 data-nt></h2><div class="mtx">친구 신청이 들어왔어요</div><div class="mbtns"><button id="hostNo">나중에</button><button class="y" id="hostYes">수락</button></div></div>`;
  document.body.appendChild(ov);
  let cur = null;
  async function ask(){
    if (LS.get('rp_host_ask', 0)) return;
    if (document.hidden || document.querySelector('.ov.show') || !homeOn || S.on || $('writer').classList.contains('show')) { T = setTimeout(ask, 4000); return; }   // 다른 일을 하는 중이면 기다려요
    if (!none()) return;   // 그 사이에 친구가 생겼어요
    const h = await hostGet(); if (!h || !none() || document.querySelector('.ov.show') || !homeOn) return;
    LS.set('rp_host_ask', Date.now()); cur = h;
    ov.querySelector('.hoAv').innerHTML = nkFace(h); ov.querySelector('h2').textContent = h.n;
    showOv('hostOv'); try { dingdong(); } catch (e) {}
  }
  $('hostNo').onclick = () => { click(); cur = null; hideOv('hostOv'); };
  $('hostYes').onclick = async () => {
    const h = cur; if (!h) return; cur = null; click(); hideOv('hostOv'); hostTalk(h);
  };
  window.hostTalk = async h => {   // 빨간 우체통과 대화하기 (바로 방으로)
    h = h || await hostGet(); if (!h) { toast('잠시 뒤 다시 해 주세요'); return; }
    LS.set('rp_host_ask', LS.get('rp_host_ask', 0) || Date.now());
    const { D, db } = FB, id = rid(), R = p => D.ref(db, 'giftstory/' + p); saveRoom(id, h.n); hostNick(id);
    try {
      await needKey(id); joinRoom(id);
      await D.set(R('rooms/' + id + '/members/' + h.u), { name: h.n0, at: Date.now() });
      await nkSend(h.uid, { room: id, n: me.name, at: Date.now(), h: 1 });   // h = 이미 수락했어요 → 방장 폰에는 '새 친구가 들어왔어요'
      D.push(R('rooms/' + id + '/msgs'), { from: h.u, name: h.n0, type: 'text', text: T_(HOST_HI), at: Date.now() }).catch(() => {});   // 방장 인사말
      openRoom(id);
    } catch (e) { toast('친구 신청이 안 됐어요 · 잠시 뒤 다시 해 주세요'); }
  };
  const T_ = s => window.T(s);
  window.hostNick = id => { const a = LS.get('rp_alias', {}); a[id] = T_('빨간 우체통'); LS.set('rp_alias', a); barHTML = ''; };   // 내 폰에서는 이 이름으로
  /* 하루가 지나도 친구가 없으면 앱을 열었을 때 */
  const due = () => { const d = LS.get('rp_host_due', 0); if (!d || LS.get('rp_host_ask', 0) || document.hidden || Date.now() < d || !none()) return; clearTimeout(T); T = setTimeout(ask, 3000); };
  setTimeout(due, 12000); document.addEventListener('visibilitychange', () => setTimeout(due, 5000));

  /* 음성 문자를 눌렀는데 친구가 하나도 없으면 친구 창 */
  document.addEventListener('click', e => {
    if (!e.target.closest('#lhVoice') || firstRest() || !none()) return;
    e.stopPropagation(); click(); frWin(false);
  }, true);
})();
