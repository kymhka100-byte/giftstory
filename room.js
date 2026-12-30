/* 빨간 우체통 room.js - 131번: 서버 보안·방 들어가기·방 사람 코드(함수만) · index보다 먼저 읽혀요 */

async function devCheck(){
  if (!FB || !authUid) return;
  try { isDev = (await FB.D.get(FB.D.ref(FB.db, 'giftstory/admin/' + authUid))).val() === true; } catch (e) { isDev = false; }
  LS.set('rp_dev', isDev); document.body.classList.toggle('dev', isDev);
  if (isDev) { devFill(); hostMe(); }
}
function devFill(){
  if (!FB || !authUid || devFill.on === authUid) return; devFill.on = authUid;
  const r = FB.D.ref(FB.db, 'giftstory/points/' + authUid + '/p');
  FB.D.onValue(r, s => { const v = s.val(); if (isDev && (typeof v !== 'number' || v < 500)) FB.D.set(r, 500).catch(() => {}); }, () => {});
}
function needKey(id){
  if (!FB || !authUid || !id) return Promise.resolve();
  if (keyed[id]) return keyed[id];
  const ref = FB.D.ref(FB.db, 'giftstory/rooms/' + id + '/keys/' + authUid);
  const p = keyed[id] = (async () => {   // 로그인 직후엔 서버에 로그인이 늦게 붙어서 막힐 수 있어요 → 잠깐 쉬고 다시 (최대 6번)
    for (let i = 0; i < 6; i++) {
      try { await FB.D.set(ref, true); return true; } catch (e) { await new Promise(r => setTimeout(r, 600 * (i + 1))); }
    }
    if (keyed[id] === p) delete keyed[id];
    return false;
  })();
  return p;
}
async function ensureAuth(){
  try {
    const A = await authModule(), auth = A.getAuth(FB.app);
    if (auth.authStateReady) await auth.authStateReady();
    if (!auth.currentUser) await A.signInAnonymously(auth);
    authUid = auth.currentUser ? auth.currentUser.uid : null;
    A.onAuthStateChanged(auth, u => {   // 구글 로그인 등으로 로그인 번호가 바뀌면 열쇠를 다시 만들어요
      const n = u ? u.uid : null;
      if (n && n !== authUid) {   // 48번: 카카오·구글 로그인으로 번호가 바뀌면 열쇠를 새로 만들고 듣기도 다시
        authUid = n; keyed = {}; devCheck();
        Promise.all(getRooms().map(x => needKey(x.id))).then(() => {
          Object.keys(watch).forEach(stopWatch); Object.keys(rwatch).forEach(k => { try { rwatch[k](); } catch (e) {} delete rwatch[k]; });
          if (!homeOn && room) openRoom(room); else syncWatchers();
        });
      }
    });
    getRooms().forEach(x => needKey(x.id));
  } catch (e) { toast('보안 연결이 안 됐어요 - 인터넷을 확인해 주세요'); }
}
async function initStore(){
  if (FIREBASE_CONFIG && !FB) {
    try { await fbInit(); } catch (e) { FB = null; toast('서버 연결 실패 - 연습 모드로 열려요'); }
  }
  if (FB) { if (!authP) authP = ensureAuth(); await authP; }   // 22번: 로그인이 끝난 뒤에 대화 읽기
  if (FB && authUid) { devCheck(); noticeCheck(); banCheck(); setTimeout(stCheck, 4000); }   // 57번 · 58번
  if (FB && authUid && LS.get('rp_auth', null)) ptInit(authUid);   // 66번: 게임 점수
  if (FB && authUid) myLoad();   // 32번: 할 일 · 일기 (서버 ↔ 내 폰)
  if (FB && me.name && LS.get('rp_name_synced', '') !== me.name) setTimeout(renameAll, 3000);   // 25번: 예전 이름으로 남은 방도 한 번에 고쳐요
  /* 28번: 초대 링크·알림을 누르고 들어오면 목록이 아니라 바로 그 대화방 */
  if (urlRoom && isGroup(urlRoom)) { grpJoin(urlRoom, urlQ.get('gn') || ''); grpSel = urlRoom; goHome(true); }   // 37번: 공동체 초대 링크
  else if (urlRoom && (urlQ.has('f') || urlQ.has('iv') || !getRooms().some(x => x.id === urlRoom))) {   // 78번: 편지·초대·새 방 링크는 메인 화면으로 (편지가 있으면 편지, 없으면 그 방 말풍선)
    if (urlQ.has('f') || urlQ.has('iv')) { const lf = LS.get('rp_left', {}); if (lf[urlRoom]) { delete lf[urlRoom]; LS.set('rp_left', lf); leftToSW(); } }   // 100번: 다시 초대받아 들어오면 나간 표시를 풀어요
    unRemove(urlRoom); saveRoom(urlRoom, urlFrom || null);
    if (FB) needKey(urlRoom).then(() => joinRoom(urlRoom)).catch(() => {});
    if (!invBubs().includes(urlRoom)) LS.set('rp_invbub', invBubs().concat(urlRoom).slice(-5));
    goHome(true);
  }
  else if (urlRoom) { unRemove(urlRoom); saveRoom(urlRoom, urlFrom || null); openRoom(urlRoom); }   // 게임 끝나고 돌아오기 등은 그 대화방으로   // openRoom 안에서 들어왔다고 딩동(joinRoom)
  else goHome(true);
  readInbox();
  if ('Notification' in window && Notification.permission === 'granted') setupPush(false);
  else if ('serviceWorker' in navigator) navigator.serviceWorker.register('firebase-messaging-sw.js', { updateViaCache: 'none' }).then(x => { swReg = x; x.update().catch(() => {}); }).catch(() => {});   // 앱 설치용
  ['pointerdown', 'keydown', 'scroll'].forEach(t => addEventListener(t, () => { lastTouch = Date.now(); }, { passive: true, capture: true }));
  if ('serviceWorker' in navigator)   // 알림을 누르면 그 알림이 온 방으로
    navigator.serviceWorker.addEventListener('message', e => {
      const d = e.data || {};
      if (d.ask) { const looking = document.visibilityState === 'visible' && document.hasFocus() && Date.now() - lastTouch < 60000; if (e.ports && e.ports[0]) e.ports[0].postMessage({ looking }); return; }   // 41번: 1분 안에 화면을 만졌을 때만 '보고 있음'
      if (d.inbox) { readInbox(); return; }   // 28번: 알림이 온 방이 목록에 없으면 바로 넣어요
      const r = d.room; if (r && window.jumpStop) jumpStop(); if (r && (homeOn || r !== room)) { unRemove(r); saveRoom(r, d.name || null); openRoom(r); }
    });
  if (FB) { loginPrep().catch(() => {}); loginReturn(); }   // 로그인 미리 준비
  if (FB) { try { FB.D.onDisconnect(FB.D.ref(FB.db, 'giftstory/live/' + realMe.uid)).set(0); } catch (e) {} livePing(); setInterval(livePing, 60000); }
  if (LS.get('rp_auth', null)) syncAccount();
  if (LS.get('rp_silver_on', 0) && (LS.get('rp_sv_fixed', 0) || !LS.get('rp_auth', null)) && !S.on) svOpen();   // 100번: 어르신 폰만 실버로 · 나머지는 기본 화면으로 시작
}
function openRoom(id){
  if (!okId(id)) return;   // 156번: 이상한 방 번호는 열지 않아요
  if (typeof dictR !== 'undefined' && dictR && room !== id) dictOff();   // 97번: 다른 방으로 가면 마이크 끄기
  if (wsp && wsp.room !== id) wspSet(null);   // 65번
  reqDone(id);   // 52번
  unsub.forEach(f => { try { f(); } catch (e) {} }); unsub = [];
  if (room !== id && !homeOn) setSeen(room);
  homeOn = false; document.body.classList.remove('home'); $('lhArrive')._on = false; { const pb = $('promoBar'); if (pb) pb.style.display = 'none'; }   // 81번: 대화방에 들어가면 홍보 글 바로 숨김
  document.body.classList.toggle('selfroom', isSelf(id));
  if (isSelf(id)) { LS.set('rp_td_seen', todayKey()); const mb = $('meBtn'); if (mb) mb.classList.remove('today', 'flash'); }   // 41번: 들어가면 오늘은 그만 흔들
  room = id; LS.set('rp_room', room); SS.set('rp_room', room);
  wakeTop = 0; wakePoke();   // 97번 · 106번: 1분 동안 대화가 없으면 화면 꺼짐 허락
  try { history.replaceState(history.state, '', location.pathname + '?room=' + room); } catch (e) {}
  msgs = {}; loadedAt = Date.now(); render.jump = true;
  const seen0 = getSeen()[room] || 0, late = []; let lateT = 0;   // 168번: 들어오기 전에 와 있던 안 읽은 글
  delete unread[room]; setSeen(room); invBubDel(room); delete gmPend[room]; promoPlace();   // 78번
  try { autoPin(id); } catch (e) {}   // 60번
  stopWatch(room);
  saveRoom(room, null);
  if (FB) {
    const kp = needKey(room), rid0 = room;
    const { D, db } = FB, path = 'giftstory/rooms/' + room, t0 = loadedAt;
    const list = D.ref(db, path + '/msgs');
    fb = {
      push: m => kp.then(() => D.push(list, m)),
      read: id => D.update(D.ref(db, path + '/msgs/' + id), { read: true })
    };
    const put = snap => {
      if (!okId(snap.key)) return;   // 156번
      { const J = (LS.get('rp_joinat', {}) || {})[rid0], v = snap.val() || {};   // 83번: 들어오기 전 다른 사람 대화는 안 보이게
        if (J && (v.at || 0) < J.t - 60000 && !(v.from && realMe.ids.includes(v.from)) && v.name !== J.f && !(J.iv && v.au === J.iv)) return; }
      const isNew = !msgs[snap.key];
      msgs[snap.key] = { ...snap.val(), id: snap.key };
      if (isNew) {
        const nm = msgs[snap.key]; noteLast(room, nm); notifyNew(nm);
        if (nm.at >= t0 - 3000) { svIncoming(room, nm); if (!isMine(nm)) { hereNote(room, nm.from); if (nm.type === 'gm') gmAsk(nm, room, nm.id); } }   // 76번
        if (nm.at >= t0 - 3000) { if (!isMine(nm)) { const b = $('msgs'); if (b.scrollHeight - b.scrollTop - b.clientHeight < 160) render.jump = true; else toast('💬 새 메시지가 왔어요 · 맨 아래에 있어요'); } }   // 새 메시지는 키보드 위로 보이게
        if (!isMine(nm) && nm.type === 'text' && !S.on && !nm.del && (nm.at >= t0 - 3000 || nm.at > seen0) && arOn(curNm(nm)) && !(nm.wt != null && !forWsp(nm))) {
          if (nm.at >= t0 - 3000 && !late.length) sayTxt([String(nm.text || '')]);
          else {   // 168번: 쌓인 글은 온 순서대로 이어서 (많으면 마지막 20개)
            late.push(nm); clearTimeout(lateT);
            lateT = setTimeout(() => { const a = late.splice(0).sort((x, y) => x.at - y.at).slice(-20); if (room === rid0 && !homeOn && !document.hidden) sayTxt(a.map(x => String(x.text || ''))); }, 700);
          }
        }   // 139번: 이름 빼고 내용만 · 78번: 친구 글 바로 읽어 주기
        if (nm.type === 'rinv' && typeof rinvGot === 'function') rinvGot(nm, nm.id);   // 139번: 단체방 초대
        if (nm.type === 'file' && !isMine(nm)) fileFetch(room, nm).then(queueRender).catch(() => {});   // 사진·파일은 내 폰에 받아 두기
      }
      queueRender();
    };
    const myUnsub = unsub;
    kp.then(() => {
      if (unsub !== myUnsub || room !== rid0 || homeOn) return;   // 그 사이에 다른 방으로 갔으면 그만
      let tries = 0;
      const listen = () => {   // 막히면 열쇠를 다시 만들고 한 번 더 (최대 3번)
        unsub.push(D.onChildAdded(list, put, () => {
          if (unsub !== myUnsub || ++tries > 3) { toast('서버에서 막혔어요 - 데이터베이스 규칙을 확인해 주세요'); return; }
          delete keyed[rid0]; setTimeout(() => needKey(rid0).then(listen), 800 * tries);
        }));
      };
      listen();
      unsub.push(D.onChildChanged(list, put));
      const mems = D.ref(db, path + '/members');
      unsub.push(D.onChildAdded(mems, s => memberIn(rid0, s.key, s.val(), t0)));
      unsub.push(D.onChildChanged(mems, s => memberIn(rid0, s.key, s.val(), Infinity)));
      if (!isGroup(rid0)) unsub.push(D.onValue(D.ref(db, path + '/group/notice'), s => { (grpMeta[rid0] || (grpMeta[rid0] = {})).notice = s.val() || null; grpRoomNote(); }, () => {}));   // 76번: 단체방 공지
      joinRoom(rid0);
    });
  } else {
    fb = null;
    msgs = LS.get(demoKey(), {});
  }
  tgListen();
  render(); syncLayer();
}
function srchSetup(id, rowSel){
  const box = $(id); if (!box) return;
  const w = document.createElement('div'); w.className = 'srch';
  w.innerHTML = '<span>🔍</span><input type="search" placeholder="이름 찾기" enterkeyhint="search"><button aria-label="지우기">✕</button>';
  box.insertAdjacentElement('beforebegin', w);
  const inp = w.querySelector('input');
  const apply = () => {
    const q = inp.value.replace(/\s+/g, '').toLowerCase(), rows = box.querySelectorAll(rowSel);
    w.style.display = rows.length > 4 || q ? '' : 'none';
    w.querySelector('button').style.visibility = q ? '' : 'hidden';
    rows.forEach(r => { r.style.display = !q || r.textContent.replace(/\s+/g, '').toLowerCase().includes(q) ? '' : 'none'; });
  };
  inp.addEventListener('input', apply);
  w.querySelector('button').onclick = () => { inp.value = ''; apply(); inp.focus(); };
  new MutationObserver(apply).observe(box, { childList: true, subtree: true });
  apply();
}
function goHome(initial){
  if (!initial && room && !homeOn) setSeen(room);
  unsub.forEach(f => { try { f(); } catch (e) {} }); unsub = [];
  homeOn = true; document.body.classList.add('home'); document.body.classList.remove('selfroom');
  if (typeof dictR !== 'undefined' && dictR) dictOff(); wakeOff();   // 97번: 대화방에서 나가면 마이크 끄고 화면 절전 원래대로
  try { mSolo = true; drawMusic(); } catch (e) {}   // 144번: 홈에서는 혼자 듣기(S)
  msgs = {}; fb = null;
  try { history.replaceState(history.state, '', location.pathname); } catch (e) {}
  if (call) endCall(true);
  showPanel('videoPanel', false); showPanel('musicPanel', false); tgVideoOn = false;
  if (vPlayer && vPlayer.stopVideo) { vApplying(); vPlayer.stopVideo(); } vSolo = false; V = null;
  render(); syncLayer();
}
function lhImg(el, file){ if (el._f === file) return; el._f = file; const i = new Image(); i.onload = () => el.style.backgroundImage = `url(${i.src})`; i.onerror = () => { el.style.backgroundImage = `url(${MEDIA_HOME + file})`; }; i.src = file; }
function xmasLeft(){   // 55번: 크리스마스까지 남은 날 (11월·12월 1~25일만 · 지나면 -1)
  const n = new Date(), y = n.getFullYear(), mo = n.getMonth();
  if (mo < 10 || (mo === 11 && n.getDate() > 25)) return -1;
  return Math.round((new Date(y, 11, 25) - new Date(y, mo, n.getDate())) / 864e5);
}
/* 168번: 첫 편지는 처음부터 '편지가 도착했어요'로 뜨지 않고 하루 뒤부터 (편지함에는 바로 있어요) */
const lhUn = () => unreadIn().filter(m => !m.welcome || Date.now() - (m.at || 0) > 864e5);
function lhDraw(){
  lhImg($('letterHome'), 'letter_bg.jpg');
  { const d = xmasLeft(), x = $('lhXmas'); x.style.display = d < 0 ? 'none' : ''; x.innerHTML = d < 0 ? '' : `<i>${d ? 'D-' + d : '오늘'}</i>`; }
  const un = started ? lhUn() : [], nb = started ? unreadIn().length : 0, a = $('lhArrive'), env = $('lhEnv');
  setHTML('lwBox', `<b>${LW_MAIL}${nb ? `<i>${nb}</i>` : ''}</b><small>편지함</small>`);   // 130번: 편지함처럼 보이는 그림 · 글씨 없이   // 86번: 편지함은 편지 쓰기 고르기 창 안으로
  a.classList.toggle('show', !!un.length);
  homeBubDraw(un.length); promoPlace();   // 76번: 편지가 먼저 · 편지를 다 읽으면 말풍선
  if (!un.length) { a._on = false; return; }
  lhImg(env, 'letter_invite.jpg');   // 60번: 받는 사람도 빨간 리본 봉투
  const m = un[0], key = un.map(x => x.id).join(',');
  if (!a._on || a._k !== key) { a._on = true; a._k = key; letterArriveSnd(); }   // 51번: 봉투가 화면에 나올 때마다 (안 읽은 동안) "편지가 왔어요"
  if (env._k === key) return; env._k = key;
  if (window.stpEnv) stpEnv(env, m.letter);   // 161번: 특별 우표
  const cd = m.letter && m.letter.card; env.classList.toggle('card', !!cd);   // 53번: 카드는 고른 봉투 그대로
  if (cd) { env._f = ''; env.style.backgroundImage = svgURI(envSVG({ ...cd, to: cd.to || me.name, from: cd.from || m.letter.fromName, at: whenOf(m) })); }
  env.style.animation = 'none'; void env.offsetWidth; env.style.animation = '';
  env.querySelector('.f').innerHTML = `당신의 벗<br>${esc((m.letter && m.letter.fromName) || m.name || '')}`;   // 60번: "당신의 벗 → 소중한 친구"
  env.querySelector('.t').innerHTML = `소중한 친구<br>${esc(me.name || (m.letter && m.letter.to) || '')}에게`;
  $('lhHint').textContent = un.length > 1 ? `편지가 ${un.length}통 와 있어요 · 봉투를 누르면 골라 읽어요` : '봉투를 누르면 편지가 열려요';
}
function letterArriveSnd(){ if (Date.now() - lasT < 2500) return; lasT = Date.now(); dingdong(); setTimeout(() => { const a = loadMedia('sound/letter_arrived.mp3'); a.play().catch(() => {}); }, 1300); }   // 50번: 띵동 → "어머, 편지가 왔어요"
function lhRip(el, m){
  if (ripping || !m) return;
  ripping = true; ripShow(m, () => { ripping = false; openLetter(m); });
}
function ripShow(m, done){
  const o = $('ripOv'), L = (m && m.letter) || {}, z = ripZig;
  const bg = $('lhEnv').style.backgroundImage;
  const fr = o.querySelector('.rpfront > div'), st = o.querySelector('.rpstrip');
  [fr, st].forEach(e => e.style.backgroundImage = bg || '');
  fr.style.clipPath = `polygon(${z.map(([x, y]) => x + '% ' + y + '%').join(',')},100% 100%,0 100%)`;
  st.style.clipPath = `polygon(0 0,100% 0,${z.slice().reverse().map(([x, y]) => x + '% ' + y + '%').join(',')})`;
  o.querySelector('.f').innerHTML = `당신의 벗<br>${esc(L.fromName || m.name || '')}`;
  o.querySelector('.t').innerHTML = `소중한 친구<br>${esc(L.to || me.name || '')}에게`;
  o.querySelector('.rpp1').textContent = 'To. ' + (L.to || '');
  o.className = ''; void o.offsetWidth; o.classList.add('show');
  let fin = false;
  const end = () => { if (fin) return; fin = true; ripT.forEach(clearTimeout); ripT = []; o.className = ''; o.onclick = null; done(); };
  o.onclick = end;
  const at = (ms, f) => ripT.push(setTimeout(f, ms));
  at(200, () => { o.classList.add('s1'); tear(); });          // 57번: 찢기 0.8초 (2배 빠르게)
  at(1500, () => { o.classList.add('s2'); rustle(.5); });     // 찢어진 봉투 잠깐 보여 준 뒤 편지가 쏙
  at(2100, () => o.classList.add('s3'));                       // 편지가 펼쳐져요
  at(2750, () => o.classList.add('s4'));
  at(3000, end);
}
function drawHome(){   // 32번: 맨 위 나와의 대화 고정 → 할 일(기본) / 친구 목록 → 홍보 글 → 친구 초대(아래 가운데)
  if (hvAuto && homeView() !== 'letter' && homeBusy()) { hvAuto = false; LS.set('rp_homeview', 'letter'); setTimeout(syncLayer, 0); }   // 76번: 편지·말풍선이 오면 홈으로
  const rooms = visibleRooms();
  rooms.sort(roomOrder);
  const view = homeView(); document.body.classList.toggle('lview', view === 'letter' && !grpSel); promoPlace();   // 79번: 홈 바탕 그림·말풍선이 다시 나오게 (78번에서 이 줄이 주석에 묻혀 까맣게 나왔어요)
  if (view === 'letter' && !grpSel) { lhDraw(); } else $('lhArrive')._on = false;
  const mN = rooms.reduce((a, x) => a + unreadN(x.id), 0);   // 49번: 새 편지·새 메시지 깜빡이 줄 없앰 (버튼 자리 고정)
  { const lb = $('hListBtn'); lb.dataset.hv = view === 'friends' ? 'todo' : 'friends'; lb.innerHTML = view !== 'friends' ? `👥${mN ? `<i>${mN > 99 ? '99+' : mN}</i>` : ''}` : '✅'; lb.title = view !== 'friends' ? '친구 목록 보기' : '할 일 보기'; }   // 34번: 목록 바꾸기 버튼
  { const hb = $('hHomeBtn'); hb.dataset.hv = view === 'letter' ? 'todo' : 'letter'; hb.textContent = view === 'letter' ? '✅' : '🏠'; hb.title = view === 'letter' ? '할 일 보기' : '홈으로'; }   // 90번: 위쪽 작은 버튼 하나로 할 일 ↔ 홈
  { const fn = $('lhFrN'); if (fn) { fn.textContent = mN > 99 ? '99+' : mN; fn.style.display = mN ? '' : 'none'; } }   // 89번: 홈 친구 목록 버튼 새 글 숫자
  grpDrawBar(); grpDrawPanel();
  if (grpSel) return;
  $('hTodo').style.display = view === 'todo' ? '' : 'none';
  $('hFriends').style.display = view === 'friends' ? '' : 'none';
  if (view === 'todo') { tdDraw(); return; }
  const row = x => {
    const name = roomName(x.id), n = unreadN(x.id), L = lastMsg[x.id];
    const sub = L ? L.t : (FB && !othersIn(x.id).length ? '⏳ 친구가 아직 안 들어왔어요' : '대화를 시작해 보세요');
    return `<div class="hrow" data-home="${x.id}"><div class="hav ${FB && !othersIn(x.id).length ? 'off' : 'in'}">${gav(x.id) || nm6(name)}${dupTag(x.id)}</div>
      <div class="htx"><b>${esc(name)}</b><small>${esc(sub)}</small></div>${telBtn(phoneOf(x.id))}
      <div class="hside">${L ? fmtShort(L.at) : ''}${n ? `<br><i>${n > 99 ? '99+' : n}</i>` : ''}${L && L.me && FB && !n && (othersIn(x.id).length ? othersIn(x.id).some(v => (v.seen || 0) < L.at) : true) ? '<b class="r1">1</b>' : ''}</div></div>`;   // 26번: 내가 보낸 글을 아직 안 읽었으면 1
  };
  setHTML('hFriends', `<div class="hsec">${rooms.length ? rooms.map(row).join('') : '<div class="tdempty">아직 친구가 없어요 · 아래 ＋ 친구 초대하기</div>'}</div>`);
}
function leaveSrv(id, mm){
  const lf = LS.get('rp_left', {}); lf[id] = Date.now(); LS.set('rp_left', lf); leftToSW();
  if (!FB) return Promise.resolve();
  mm = mm || {};
  return Promise.all(Object.keys(mm).filter(u => realMe.ids.includes(u) || (authUid && mm[u] && mm[u].au === authUid)).concat(realMe.uid)
    .map(u => FB.D.remove(FB.D.ref(FB.db, 'giftstory/rooms/' + id + '/members/' + u)).catch(() => {})))
    .then(() => { delete keyed[id]; if (authUid) return FB.D.remove(FB.D.ref(FB.db, 'giftstory/rooms/' + id + '/keys/' + authUid)).catch(() => {}); });
}
function leftToSW(){
  if (!('caches' in window)) return;
  caches.open('rp-left').then(c => c.put('/rp-left', new Response(JSON.stringify(Object.keys(LS.get('rp_left', {}))), { headers: { 'Content-Type': 'application/json' } }))).catch(() => {});
}
function joinRoom(id){
  if (me !== realMe) return;   // 테스트 친구는 방 사람 목록에 안 남김
  if (isSelf(id) && FB) {   // 86번: 나와의 대화창엔 나만 - 예전에 섞여 들어간 다른 사람(개발자 폰 등)은 빼요 → 글을 써도 남의 폰에 알림이 안 가요
    FB.D.get(FB.D.ref(FB.db, 'giftstory/rooms/' + id + '/members')).then(s => {
      Object.entries(s.val() || {}).forEach(([u, v]) => { if (u !== me.uid && !(authUid && v && v.au === authUid)) FB.D.remove(FB.D.ref(FB.db, 'giftstory/rooms/' + id + '/members/' + u)).catch(() => {}); });
    }).catch(() => {});
  }
  const { D, db } = FB, r = D.ref(db, 'giftstory/rooms/' + id + '/members/' + me.uid), now = Date.now();
  const lg = LS.get('rp_auth', null) ? 1 : 0;   // 42번: 간편 로그인 했는지
  const ph = me.phone || null;   // 52번: 전화번호도 (없으면 지움)
  const pic = me.pic || null;    // 60번: 프로필 사진도 (없으면 지움)
  needKey(id).then(() => D.get(r)).then(async s => {
    const lt1 = id === urlRoom && urlQ.get('lt') && !isGroup(id);   // 158번: 편지 링크 방은 늘 둘만의 방
    if (!s.exists() && (lt1 || !nameMulti(id)) && !(LS.get('rp_grpok', {})[id])) {   // 139번: 단체방 초대받은 방은 셋째 사람도 들어가요   // 83번: 1:1 방엔 두 사람만 - 이미 다른 두 사람이 있으면 안 들어가요
      const mm = (await D.get(D.ref(db, 'giftstory/rooms/' + id + '/members'))).val() || {}, pp = new Set();
      Object.entries(mm).forEach(([u, v]) => { if (!realMe.ids.includes(u) && v && !(authUid && v.au === authUid)) pp.add(v.au || v.name || u); });
      if (pp.size >= 2) { if (id === urlRoom && urlQ.get('iv') && urlQ.get('iv') !== authUid && LS.get('rp_auth', null)) { ltOwnRoom(id); return; } toast('이 방은 1:1 방이라 들어갈 수 없어요'); return; }
    }
    return s; }).then(s => s && D.update(r, s.exists() ? { name: me.name, at: now, lg, ph, pic, au: authUid || null } : { name: me.name, at: now, joined: now, lg, ph, pic, au: authUid || null })).catch(() => {});
}
/* 158번: 카톡으로 여러 명에게 한 번에 보낸 편지 → 두 번째 친구부터는 그 방에 섞이지 않게, 보낸 사람과 둘만의 새 방을 만들어요 (편지도 새 방에 넣어 줘요) */
async function ltOwnRoom(old){
  if (ltOwnRoom.on) return; ltOwnRoom.on = 1;
  const { D, db } = FB, iv = urlQ.get('iv'), id = rid(), at = Date.now(), R = 'giftstory/rooms/';
  let L = null;
  try { const v = (await D.get(D.query(D.ref(db, R + old + '/msgs'), D.limitToFirst(20)))).val() || {}; L = Object.keys(v).sort().map(k => v[k]).find(m => m && m.type === 'letter') || null; } catch (e) {}
  LS.set('rp_rooms', getRooms().filter(x => x.id !== old)); LS.set('rp_invbub', invBubs().filter(x => x !== old).concat(id).slice(-5));
  stopWatch(old); delete unread[old]; delete lastMsg[old]; Object.keys(homeL).forEach(k => { if (homeL[k]._room === old) delete homeL[k]; });
  leaveSrv(old, {});
  saveRoom(id, urlFrom || '');
  try {
    await needKey(id); joinRoom(id);
    if (L && L.from) { await D.set(D.ref(db, R + id + '/members/' + L.from), { name: L.name || urlFrom || '', at, au: iv }).catch(() => {}); await D.push(D.ref(db, R + id + '/msgs'), { ...L, read: false }).catch(() => {}); }
    await nkSend(iv, { room: id, n: me.name, at });   // 보낸 사람 폰에 '대화를 신청하셨어요'
  } catch (e) {}
  syncWatchers(); queueRender();
}
function writeSeen(){
  if (!FB || me !== realMe || document.hidden || !room) return;
  clearTimeout(seenT);
  const go = () => { seenLast = Date.now(); const top = Object.values(msgs).reduce((a, m) => Math.max(a, m.at || 0), 0); FB.D.update(FB.D.ref(FB.db, 'giftstory/rooms/' + room + '/members/' + me.uid), { seen: Math.max(Date.now(), top + 1) }).catch(() => {}); };   // 65번: 폰 시계가 달라도 읽음이 되게
  if (Date.now() - seenLast > 3000) go(); else seenT = setTimeout(go, 3000);
}
function livePing(){ if (FB) FB.D.set(FB.D.ref(FB.db, 'giftstory/live/' + realMe.uid), document.hidden ? 0 : Date.now()).catch(() => {}); }
/* 153번: 정말 처음 들어온 친구인지 - 대화하던 친구가 다시 들어온 것(다시 로그인·이름 바꿈)이면 아니에요 */
function firstIn(id, uid, v){
  const o = Object.entries(roomMembers[id] || {}).filter(([u, x]) => u !== uid && x && !me.ids.includes(u) && !(authUid && x.au === authUid));
  if (o.some(([, x]) => x.name === v.name || (v.au && x.au === v.au))) return false;
  return !(!o.length && lastMsg[id] && !lastMsg[id].me);
}
function memberIn(id, uid, v, t0){
  if (!v) return;
  (roomMembers[id] || (roomMembers[id] = {}))[uid] = v;
  const mine = me.ids.includes(uid);   // 82번: 고유 번호로만
  if (!mine && v.at && (t0 === Infinity || Date.now() - v.at < 30 * 60e3)) hereNote(id, uid);   // 76번
  if (!mine && v.joined && v.joined > t0 && firstIn(id, uid, v)) {
    showBanner(isGroup(id) ? `👥 ${v.name}님이 '${grpName(id)}' 공동체에 들어왔어요` : `🔔 ${v.name}님이 들어왔어요`, 2000); dingdong();   // 139번: 2초만
    flashRoom(id);
  }
  if (me === realMe && !LS.get('rp_left', {})[id]) saveRoom(id, titleFor(id));   // 100번: 나간 방은 다시 안 넣어요
  if (!mine && v.sv && (id === urlRoom || svData().elder)) {   // 25번: 가족이 실버 모드로 초대한 방 → 어르신 가족 버튼 자동 등록
    const f = svFamOf(id);
    if (!f || !f.phone || !f.rn || (!f.photo && v.sv.ph)) svApplyInvite({ ...v.sv, k: v.sv.k || v.name, room: id });
  }
  if (!mine && v.pic && svData().fam) { const d = svData(), f = d.fam.find(x => x.room === id); if (f && !f.photo) { f.photo = v.pic; svSave(d); } }   // 60번: 가족 버튼에 프로필 사진
  queueRender();
}
function twinMap(){
  const rooms = getRooms(), best = {}, map = {};
  rooms.forEach(x => { const k = famKey(x.id); if (!k) return; const t = Math.max((lastMsg[x.id] || {}).at || 0, x.at || 0); if (!best[k] || t > best[k].t) best[k] = { id: x.id, t }; });
  rooms.forEach(x => { const k = famKey(x.id); map[x.id] = k ? best[k].id : x.id; });
  return map;
}
function dedupRooms(list){
  const g = {}; list.forEach(x => { const n = (roomName(x.id) || '').trim(); (g[n] = g[n] || []).push(x); });
  return list.filter(x => {
    if (x.id.startsWith('gp') && x.id !== room && (g[(roomName(x.id) || '').trim()] || []).some(y => !y.id.startsWith('gp'))) return false;   // 76번: 공동체에서 온 사람이 이미 친구면 친구 목록에 또 안 생겨요 (대화는 공동체 화면에서)
    const n = (roomName(x.id) || '').trim(), a = g[n]; if (!n || a.length < 2 || x.id === room || lastMsg[x.id]) return true;
    return !a.some(y => lastMsg[y.id] || y.id === room) && a[0] === x;
  });
}   // 31번: 저절로 생긴 빈 새방은 안 보여요
function removeFriend(id){ const m = twinMap(), k = m[id] || id; getRooms().filter(x => (m[x.id] || x.id) === k).forEach(x => removeRoom(x.id)); }
function saveRoom(id, title){
  if (!okId(id) || isSelf(id) || isGroup(id)) return;   // 37번: 공동체 전체방은 공동체 탭에서   // 32번: 나와의 대화방은 친구 목록에 안 넣어요
  const rooms = getRooms(), r = rooms.find(x => x.id === id);
  if (r) { if (title && r.title !== title) { r.title = title; LS.set('rp_rooms', rooms); pushRoomUp(r); } return; }
  const n = { id, title: title || '', at: Date.now() };
  rooms.unshift(n); LS.set('rp_rooms', rooms); pushRoomUp(n);
}
function removeRoom(id){
  if (nameMulti(id)) leaveSrv(id, roomMembers[id]);   // 101번: 단체방은 지우면 나가기와 같이 (알림 끝)
  LS.set('rp_rooms', getRooms().filter(x => x.id !== id));
  const rmv = LS.get('rp_removed', {}); rmv[id] = Date.now(); LS.set('rp_removed', rmv);   // 27번: 지운 친구도 새 메시지가 오면 다시 보여요
  if (FB) FB.D.get(FB.D.query(FB.D.ref(FB.db, 'giftstory/rooms/' + id + '/msgs'), FB.D.limitToLast(1))).then(sn => {   // 29번: 지울 때 마지막 메시지 번호 (폰 시계가 달라도 정확하게)
    let k = ''; sn.forEach(c => { k = c.key; }); const rk = LS.get('rp_removed_k', {}); rk[id] = k; LS.set('rp_removed_k', rk);
  }).catch(() => {});
  stopWatch(id); delete unread[id];
  const seen = LS.get('rp_seen', {}); delete seen[id]; LS.set('rp_seen', seen);
  const au = LS.get('rp_auth', null);
  if (FB && au) FB.D.remove(FB.D.ref(FB.db, 'giftstory/users/' + au.uid + '/rooms/' + id)).catch(() => {});
  if (homeOn) { delete lastMsg[id]; render(); }
  else if (id === room) goHome();
  else render();
}
function unRemove(id){ const r = LS.get('rp_removed', {}); if (r[id]) { delete r[id]; LS.set('rp_removed', r); } }
async function readInbox(){
  if (!('caches' in window)) return;
  try {
    const c = await caches.open('rp-inbox'), res = await c.match('/rp-inbox');
    if (!res) return;
    const list = await res.json(); await c.delete('/rp-inbox');
    const ids = getRooms().map(x => x.id); let ch = false;
    const mineIn = {};   // 106번: 내가 그 방 사람일 때만 넣어요 (예전 계정·다른 계정 방 알림이 이 폰에 와도 말풍선 안 생기게)
    for (const x of (Array.isArray(list) ? list : [])) {
      if (!x || !x.room || ids.includes(x.room) || x.room in mineIn) continue;
      let ok = false;
      try { if (FB) { const mm = (await FB.D.get(FB.D.ref(FB.db, 'giftstory/rooms/' + x.room + '/members'))).val() || {}; ok = realMe.ids.some(u => mm[u]) || !!(authUid && Object.values(mm).some(v => v && v.au === authUid)); } } catch (e) {}
      mineIn[x.room] = ok;
    }
    (Array.isArray(list) ? list : []).forEach(x => {
      if (!x || !x.room || ids.includes(x.room) || LS.get('rp_left', {})[x.room] || !mineIn[x.room]) return;
      if ((x.at || 0) && x.at < LS.get('rp_since', 0)) return;   // 105번: 이 계정 시작 전에 온 알림 방은 안 넣어요   // 100번: 나간 단체방은 알림으로도 안 돌아와요
      const rmv = LS.get('rp_removed', {});
      if (rmv[x.room]) { checkRemoved(x.room); return; }   // 29번: 지운 방은 서버에서 새 메시지인지 확인
      unRemove(x.room); saveRoom(x.room, x.name || ''); ids.push(x.room); ch = true;
    });
    if (ch) { syncWatchers(); queueRender(); }
  } catch (e) {}
}
function roomPpl(id){
  const mem = Object.entries(roomMembers[id] || {}).filter(([u, v]) => !me.ids.includes(u) && v && v.name && !(v.left));
  mem.sort((a, b) => (a[1].joined || a[1].at || 0) - (b[1].joined || b[1].at || 0));
  const myn = LS.get('rp_mynames', []), m2 = mem.filter(([, v]) => !(v.au ? v.au === authUid : myn.includes(v.name)));
  const per = {}; (m2.length ? m2 : mem).forEach(([u, v]) => { const k = v.au || u; if (!per[k] || (v.at || 0) >= per[k].at) per[k] = { n: v.name, at: v.at || 0, j: per[k] ? per[k].j : (v.joined || v.at || 0) }; });   // 115번: 같은 계정은 가장 최근 닉네임 하나만
  return [...new Set(Object.values(per).sort((a, b) => a.j - b.j).map(x => x.n))];
}
function gav(id){
  if (!nameMulti(id)) return '';
  const ns = roomPpl(id).slice(0, 4).map(n => ({ t: [...String(n).replace(/\s+/g, '')].slice(0, 2).join('') }));
  while (ns.length < 4) ns.push({ t: '', f: 1 });   // 139번: 단체방은 늘 네 칸 바둑판
  return `<span class="gav g${ns.length}">${ns.map(x => `<em${x.f ? ' class="dt"' : ''}>${esc(x.t)}</em>`).join('')}</span>`;
}   // 84번: 공지 듣기 때문에 1:1 방까지 단체방으로 보던 것 고침 (쉼표 이름·셋째 사람 들어오던 원인)   // 78번: 공동체·단체방만 여러 이름
/* 145번: 말풍선에 쓰는 단체방 이름 = 네 칸 바둑판 + "첫 사람 외 N명" (방 이름을 정했으면 그 이름) */
const G4_SVG = '<svg class="g4i" viewBox="0 0 24 24"><rect x="3" y="3" width="7.5" height="7.5" rx="1.5"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="1.5"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="1.5"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.5"/></svg>';
function gtag(id){
  if (!nameMulti(id)) return '';
  const set = isGroup(id) ? grpName(id) : aliasOf(id), p = roomPpl(id), cut = (t, n) => [...String(t)].slice(0, n).join('');
  const t = set ? cut(set, 6) : p.length > 1 ? `${cut(p[0], 4)} 외 ${p.length - 1}명` : cut(p[0] || roomName(id), 6);
  return `<span class="gtag">${G4_SVG}${esc(t)}</span>`;
}
function titleFor(id){
  const names = roomPpl(id);   // 84번: 이름 앞에 1, 2 안 붙여요 (같은 이름은 한 번만)
  if (names.length) return nameMulti(id) ? names.join(', ') : names[0];   // 78번: 1:1 방은 한 사람 이름만
  if (id === room) { const t = [...new Set(Object.values(msgs).filter(m => !isMine(m)).map(m => m.name))].join(', '); if (t) return t; }
  return (getRooms().find(x => x.id === id) || {}).title || '';
}
