/* 빨간 우체통 chat.js - 128번: 대화방 코드(함수만) 따로 뺀 파일
   · 방 목록·말풍선·안 읽은 수 · 알림 · 대화 그리기(render) · 보내기 · 목소리 · 사진·파일
   · 이 파일은 index보다 먼저 읽혀요 (함수만 있어요) */

function setSeen(id){ if (!id) return; const s = getSeen(); s[id] = Date.now(); LS.set('rp_seen', s); }
function flashRoom(id){ flashing[id] = Date.now(); queueRender(); setTimeout(() => { delete flashing[id]; queueRender(); }, 1900); }
function stopWatch(id){ (watch[id] || []).forEach(f => { try { f(); } catch (e) {} }); delete watch[id]; }
function syncWatchers(){
  if (!FB) return;
  const ids = [...getRooms().map(x => x.id), ...grpList().map(g => g.id)].filter(x => homeOn || x !== room);   // 37번: 공동체 전체방도
  Object.keys(watch).forEach(id => { if (!ids.includes(id)) stopWatch(id); });
  ids.forEach(id => { if (!watch[id]) watchRoom(id); });
  syncRemoved();
}
function backFromRemoved(id, m){
  if (LS.get('rp_left', {})[id]) return;   // 86번: 내가 나간 단체방은 다시 안 생겨요
  const r = LS.get('rp_removed', {}); if (!r[id] || isBlocked(m.from)) return;   // 51번: 차단한 사람은 다시 안 나타나요
  const s = getSeen(); s[id] = Math.min(r[id], (m.at || Date.now()) - 1); LS.set('rp_seen', s);   // 지운 뒤에 온 메시지만 안 읽음으로
  delete r[id]; LS.set('rp_removed', r);
  const rk = LS.get('rp_removed_k', {}); delete rk[id]; LS.set('rp_removed_k', rk);
  saveRoom(id, m.name || ''); syncWatchers(); queueRender();
}
function checkRemoved(only){
  if (!FB) return;
  Object.entries(LS.get('rp_removed', {})).forEach(([id, t]) => {
    if ((only && only !== id) || LS.get('rp_left', {})[id]) return;
    needKey(id).then(() => FB.D.get(FB.D.query(FB.D.ref(FB.db, 'giftstory/rooms/' + id + '/msgs'), FB.D.limitToLast(1))).then(sn => sn.forEach(c => {
      const m = c.val(); if (m && !isMine(m) && afterRemove(id, c.key, m, t)) backFromRemoved(id, m);
    }))).catch(() => {});
  });
}
function syncRemoved(){
  const rmv = LS.get('rp_removed', {}), ids = getRooms().map(x => x.id), old = Date.now() - 180 * 864e5;
  let ch = false;
  Object.keys(rmv).forEach(id => { if (ids.includes(id) || rmv[id] < old) { delete rmv[id]; ch = true; } });
  if (ch) LS.set('rp_removed', rmv);
  Object.keys(rwatch).forEach(id => { if (!rmv[id]) { try { rwatch[id](); } catch (e) {} delete rwatch[id]; } });
  const lft = LS.get('rp_left', {});
  Object.entries(rmv).forEach(([id, t]) => {
    if (rwatch[id] || lft[id]) return;   // 100번: 나간 단체방은 지켜보지도 않아요 (열쇠를 다시 안 만들어요)
    let off = null, dead = false;
    rwatch[id] = () => { dead = true; if (off) off(); };   // 48번: 열쇠를 만든 뒤에 지켜봐요 (로그인 뒤에도 다시 나타나게)
    needKey(id).then(() => {
      if (dead) return;
      off = FB.D.onChildAdded(FB.D.query(FB.D.ref(FB.db, 'giftstory/rooms/' + id + '/msgs'), FB.D.limitToLast(1)), snap => {
        const m = snap.val(), r = LS.get('rp_removed', {});
        if (!m || isMine(m) || !r[id] || !afterRemove(id, snap.key, m, r[id])) return;
        backFromRemoved(id, m);
      }, () => { if (rwatch[id]) { delete rwatch[id]; delete keyed[id]; setTimeout(syncRemoved, 3000); } });
    });
  });
}
function watchRoom(id){
  const { D, db } = FB, path = 'giftstory/rooms/' + id, t0 = Date.now();
  const un = watch[id] = [];
  needKey(id).then(() => { if (watch[id] !== un) return;   // 48번: 열쇠를 만든 뒤에 듣기
  un.push(D.onChildAdded(D.query(D.ref(db, path + '/msgs'), D.limitToLast(50)), snap => {
    const m = snap.val();
    if (m && isBlocked(m.from)) return;   // 51번: 차단한 사람 글은 안 받아요
    if (m) noteLast(id, m);
    if (m && m.type === 'letter' && !isMine(m) && !homeOn && (m.at || 0) >= t0 - 3000 && !(m.letter && m.letter.deliverAt > Date.now())) letterArriveSnd();   // 51번: 편지가 올 때마다
    if (m && m.type === 'letter' && m.letter && forMe(m) && (!isMine(m) || toMeL(m))) homeL[snap.key] = { ...m, id: snap.key, _room: id };   // 49번: 어느 방 편지든 메인 화면으로
    if (m && m.type === 'rinv' && typeof rinvGot === 'function') rinvGot(m, snap.key);   // 139번: 단체방 초대 → 저절로 들어가요
    if (homeOn) queueRender();
    if (!m || isMine(m) || (m.at || 0) <= (getSeen()[id] || 0)) return;
    if (m.type === 'letter' && m.letter && m.letter.deliverAt > Date.now()) return;   // 아직 도착 안 한 편지
    const u = unread[id] || (unread[id] = { keys: new Set(), first: m.at || Date.now() });
    u.keys.add(snap.key); u.first = Math.min(u.first, m.at || Date.now());
    if ((m.at || 0) >= t0 - 3000) { flashRoom(id); msgNotify(); svIncoming(id, { ...m, id: snap.key }); hereNote(id, m.from); if (m.type === 'gm') gmAsk(m, id, snap.key); }   // 76번: 밝아지기 · 게임 초대 창
    if (m.type === 'gm' && /^(gawibawibo|ppopgi|penalty)\.html$/.test(m.game || '') && Date.now() - (m.at || 0) < 864e5 && (m.at || 0) > gmSeenAt(id)) gmPend[id] = { game: m.game, key: snap.key, at: m.at || Date.now() }, setTimeout(() => gmCheck(id), 3000);   // 78번 · 141번: 닫힌 게임이면 치워요
    if (m.type === 'ginv') ginvAsk(m, snap.key);   // 70번: 빨간 우체통 공동체 초대장 → '들어갈까요?'
    queueRender();
  }));
  const mems = D.ref(db, path + '/members');
  un.push(D.onChildAdded(mems, s => memberIn(id, s.key, s.val(), t0)));
  un.push(D.onChildChanged(mems, s => memberIn(id, s.key, s.val(), Infinity)));
  un.push(watchCall(id));
  });
}
function drawRooms(){
  const rooms = getRooms();
  $('roomList').innerHTML = rooms.map(x => `<div class="drow ${x.id === room ? '' : 'go'}" ${x.id === room ? '' : `data-go="${x.id}"`}>
    <div class="dt">${esc(titleFor(x.id) || x.title || '새 방')}<br><small>${x.id === room ? '● 지금 보는 방' : fmtDate(x.at) + ' 만듦'}</small></div>
    <button data-ck="${x.id}" style="font-size:20px;min-width:44px">${rmSel.has(x.id) ? '☑' : '☐'}</button></div>`).join('');
  $('rmSelBtn').style.display = rmSel.size ? '' : 'none';
  $('rmSelBtn').textContent = `🗑 고른 방 ${rmSel.size}개 지우기`;
  $('logoutBtn').style.display = LS.get('rp_auth', null) ? '' : 'none';
  $('myName').value = me.name; $('myPhone').value = me.phone || '';
  notiState();
  const au = LS.get('rp_auth', null);
  const kk = !!au && (au.k === 'kakao' || /kakao/i.test(au.uid));   // 48번: 카카오로 로그인했으면 카카오로 표시
  $('loginBtn').textContent = au ? `✓ ${kk ? '카카오' : '구글'} 로그인됨 ${au.name ? '(' + au.name + ')' : ''}` : 'G 구글로 로그인 (다른 기기에서도 방 목록 보기)';
  $('kakaoBtn').style.display = au ? 'none' : '';
}
function getPins(){
  const tw = twinMap(), ids = getRooms().map(x => x.id).filter(id => tw[id] === id);
  let p = LS.get('rp_pins', null), seen = LS.get('rp_pinseen', null);
  if (!Array.isArray(p)) { p = []; seen = ids.slice(); }   // 31번: 고정은 내가 고른 사람만
  if (!Array.isArray(seen)) seen = ids.slice();
  p = Array.from({ length: PIN_N }, (_, i) => { const id = p[i] && tw[p[i]]; return id && ids.includes(id) ? id : null; });
  p = p.map((id, i) => id && p.indexOf(id) !== i ? null : id);   // 같은 친구가 두 자리에 있으면 하나만
  p = p.filter(Boolean).concat(Array(PIN_N).fill(null)).slice(0, PIN_N);   // 29번: 빈자리 없이 왼쪽으로 붙이기
  ids.slice().reverse().forEach(id => {   // 새로 생긴 방은 빈 자리에 자동으로
    if (seen.includes(id)) return;
    seen.push(id);
    if (p.includes(id)) return;
    if (pinWant === null) return;   // 31번: 고정 안 한 사람은 고정 칸에 안 들어가요 (새로 온 칸·더보기로)
    const k = p.indexOf(null); pinWant = null;   // ＋친구에서 초대한 방만 빈칸에
    if (k >= 0) p[k] = id;
  });
  LS.set('rp_pins', p); LS.set('rp_pinseen', seen.filter(x => ids.includes(x)));
  return p;
}
function autoPin(id){
  if (!id || isSelf(id) || isGroup(id)) return;
  const c = LS.get('rp_opencnt', {}); c[id] = (c[id] || 0) + 1; LS.set('rp_opencnt', c);
  if (c[id] < 3 || LS.get('rp_pinno', []).includes(id)) return;
  const p = getPins(); if (p.includes(id)) return;
  const k = p.indexOf(null); if (k < 0) return;
  setPin(k, id); toast('📌 자주 대화해서 위 말풍선에 고정했어요');
}
function setPin(i, id){ const p = getPins(); const j = p.indexOf(id); if (j >= 0) p[j] = null; p[i] = id; LS.set('rp_pins', p.filter(Boolean).concat(Array(PIN_N).fill(null)).slice(0, PIN_N)); barHTML = ''; queueRender(); }
function dupNo(id){
  const nm = roomName(id), same = visibleRooms().filter(x => roomName(x.id) === nm).map(x => x.id).sort();
  return same.length > 1 ? same.indexOf(id) + 1 : 0;
}
function moreRooms(all){
  if (all) return visibleRooms().sort(roomOrder);   // 79번: 더보기 = 친구 목록과 똑같이 (위 말풍선에 있는 친구도 함께)
  const p = barSet || new Set(getPins());   // 78번: 더보기 = 친구 목록에서 위 말풍선에 안 보이는 친구 전부 (서로 맞게)
  return visibleRooms().filter(x => !p.has(x.id)).sort(roomOrder);
}
/* 141번: 대화 목록의 친구가 앱에 들어오면 위쪽에 "○○님이 들어왔어요" 2초 + 딩동 (잠깐 나갔다 온 건 안 알려요) */
const liveOff = {}, liveSaid = {};   // 자리 비운 때 · 마지막으로 알린 때
function liveWatch(id, uid){
  if (!FB || !uid || liveUn[uid] || me.ids.includes(uid)) return;
  let first = true;
  liveUn[uid] = FB.D.onValue(FB.D.ref(FB.db, 'giftstory/live/' + uid), s => {
    const v = +(s.val() || 0), now = Date.now(), old = liveAt[uid] || 0;
    liveAt[uid] = v;
    if (!v) { if (!liveOff[uid]) liveOff[uid] = first ? 1 : now; }
    else {
      const away = liveOff[uid] || (old && now - old > 150e3 ? old : 0); liveOff[uid] = 0;
      if (!first && now - v < 90e3 && away && now - away > 60e3 && now - (liveSaid[uid] || 0) > 10 * 60e3) { liveSaid[uid] = now; liveSay(id, uid); }
    }
    first = false;
    if (Object.values(hereU).includes(uid)) { barHTML = ''; queueRender(); }
  }, () => {});
}
function liveSay(id, uid){
  if (document.hidden || call || S.on || isBlocked(uid) || !getRooms().some(x => x.id === id)) return;
  const n = nameMulti(id) ? ((roomMembers[id] || {})[uid] || {}).name : roomName(id); if (!n) return;
  showBanner(`🔔 ${n}님이 들어왔어요`, 2000); dingdong();
}
function hereNote(id, uid){
  if (!id || !uid || me.ids.includes(uid)) return;
  hereAt[id] = Date.now(); hereU[id] = uid;
  liveWatch(id, uid);
  barHTML = ''; queueRender();
}
function isHere(id){
  const t = hereAt[id], u = hereU[id]; if (!t || Date.now() - t > 30 * 60e3) return false;
  return !!liveAt[u] && Date.now() - liveAt[u] < 150e3;
}
function drawBar(){
  { const lv = !homeOn && room && nameMulti(room) && !isGroup(room) && !isSelf(room), lb = $('leaveBar');   // 86번: 단체방 맨 위 오른쪽 나가기
    lb.classList.toggle('show', !!lv); if (lv) { const t = '👥 ' + roomPpl(room).join(', '); if ($('leaveNm').textContent !== t) $('leaveNm').textContent = t; } }
  const p = getPins();
  const fill = p.filter(Boolean).length, shown = Math.max(3, fill + 1);   // 61번
  const isHot = id => (homeOn || id !== room) && !isSelf(id) && (unreadN(id) || gmPend[id] || reqHas(id));
  const hotN = visibleRooms().map(x => x.id).filter(id => !p.includes(id) && isHot(id)).sort((a, b) => bubAt(a) - bubAt(b)).slice(-1);
  const html = p.slice(0, shown).map((id, i) => {
    if (!id) return `<button class="rb empty" data-pin="${i}">＋친구</button>`;   // 31번: 빈칸은 모두 ＋친구
    const name = roomName(id), cur = !homeOn && id === room, n = unreadN(id);
    return `<button class="rb pin ${reqHas(id) && !cur ? 'wig' : ''} ${cur ? 'cur' : ''} ${n && !cur ? 'unread' : ''} ${flashing[id] ? 'flash' : ''} ${FB && !othersIn(id).length ? 'wait' : ''} ${isHere(id) ? 'here' : ''} ${gmPend[id] && !cur ? 'unread' : ''} ${gtag(id) ? 'gr' : ''}" data-go="${id}" data-slot="${i}" title="${esc(name)}">${gtag(id) || nm6(name)}${n && !cur ? `<i class="cnt">${n > 99 ? '99+' : n}</i>` : ''}</button>`;
  }).join('') + (() => {   // 24번: 고정 안 된 방에 들어가 있으면 더보기 바로 옆에 잠깐 보여요
    const tw = twinMap(), cr = tw[room] || room;
    if (!homeOn && room && !p.includes(cr) && getRooms().some(x => x.id === room)) {
      const name = roomName(room);
      return `<button class="rb cur tmp ${gtag(room) ? 'gr' : ''}" data-go="${room}" title="${esc(name)}">${gtag(room) || nm6(name)}</button>`;
    }
    return '';
  })();
  const hot = hotN.map(id => { const name = roomName(id), n = unreadN(id);   // 145번: 고정 안 된 방에 새 글·게임 초대가 오면 더보기 바로 옆 (가장 새것이 맨 오른쪽)
    return `<button class="rb hot unread ${gtag(id) ? 'gr' : ''} ${flashing[id] ? 'flash' : ''}" data-go="${id}" title="${esc(name)}">${gtag(id) || nm6(name)}${n ? `<i class="cnt">${n > 99 ? '99+' : n}</i>` : ''}</button>`; }).join('');
  barSet = new Set(p.slice(0, shown).filter(Boolean).concat(hotN));   // 78번: 위 말풍선에 실제로 보이는 친구만 빼고 나머지는 전부 더보기에
  const mn = moreRooms().reduce((t, x) => t + (x.id === room && !homeOn ? 0 : unreadN(x.id)), 0);
  const mb = $('moreBtn'); mb.classList.toggle('has', !!mn);
  mb.innerHTML = '더보기' + (mn ? `<i class="cnt">${mn > 99 ? '99+' : mn}</i>` : '');
  if ($('morePanel').classList.contains('show')) drawMore();
  { const mb = $('meBtn'), nm = nm6(me.name || '나'); if (mb._n !== nm) { mb._n = nm; mb.innerHTML = nm; } mb.classList.toggle('cur', !homeOn && room === selfId()); }   // 40번: 맨 위 내 이름
  if ($('hotBar')._h !== hot) { $('hotBar')._h = hot; $('hotBar').innerHTML = hot; }
  if (html === barHTML) return;
  barHTML = html; $('roomBar').innerHTML = html;
  { const u = [...$('roomBar').querySelectorAll('.pin.unread')].pop(); if (u) { const r = $('roomBar'); r.scrollLeft = Math.max(0, u.offsetLeft - r.offsetLeft + u.offsetWidth - r.clientWidth + 6); } }   // 145번: 고정 말풍선에 새 글이 오면 보이게
}
function blocked(){ if (!blkSet) blkSet = new Set(LS.get('rp_block', [])); return blkSet; }
function isBlocked(uid){ return !!uid && blocked().has(uid); }
function blockRoom(id){
  const others = Object.keys(roomMembers[id] || {}).filter(u => !me.ids.includes(u) && (roomMembers[id][u] || {}).name !== me.name);
  Object.values(msgs).forEach(m => { if (m.from && !me.ids.includes(m.from) && !isMine(m)) others.push(m.from); });
  const pi = pairInfo[id]; if (pi && pi.uid) others.push(pi.uid);
  const add = [...new Set(others)];
  if (!add.length) { toast('아직 이 방에 상대가 없어서 차단할 수 없어요'); return; }
  const b = blocked(); add.forEach(u => b.add(u)); LS.set('rp_block', [...b]);
  Object.keys(homeL).forEach(k => { if (b.has(homeL[k].from)) delete homeL[k]; }); delete unread[id];
  const nm = roomName(id); removeFriend(id); barHTML = ''; goHome(); toast(`🚫 '${nm}'님을 차단했어요`);
}
function uidByName(id, n){
  const mv = memOf(id, n), u = mv ? Object.keys(roomMembers[id] || {}).find(k => roomMembers[id][k] === mv) : null;
  if (u) return u;
  const m = Object.values(msgs).filter(x => x.name === n && x.from && !isMine(x)).pop(); return m ? m.from : null;
}
function blockUid(u){ const b = blocked(); b.add(u); LS.set('rp_block', [...b]); Object.keys(homeL).forEach(k => { if (b.has(homeL[k].from)) delete homeL[k]; }); }
function drawMore(){
  const list = moreRooms(true);
  const canBlk = !homeOn && room && !isGroup(room) && !isSelf(room);
  $('morePanel').innerHTML = `<div class="mrow inv" data-inv="1">＋ 새 친구 초대하기</div>` + (canBlk ? `<div class="mrow blk" data-blk="1">🚫 '${esc(roomName(room))}' 차단하기</div><div class="mrow blk" data-rep="1">🚨 '${esc(roomName(room))}' 신고하기</div>` : '') + (list.length ? list.map(x => {
    const n = unreadN(x.id), cur = !homeOn && x.id === room;
    const nm = roomName(x.id);
    const tmp = FB && othersIn(x.id).length && !othersIn(x.id).some(v => v.lg);   // 42번: 간편 로그인 안 한 사람은 '임시'
    return `<div class="mrow ${cur ? 'on' : ''}" data-go="${x.id}"><span class="mav ${FB && !othersIn(x.id).length ? 'off' : 'in'}">${gav(x.id) || nm6(nm)}${dupTag(x.id)}${n && !cur ? `<i class="cnt">${n > 99 ? '99+' : n}</i>` : ''}${tmp ? '<em class="tmpk">임시</em>' : ''}</span><div class="mt"><b>${esc(nm)}</b></div>${telBtn(phoneOf(x.id))}${n && !cur ? `<span class="mc">${n > 99 ? '99+' : n}</span>` : ''}</div>`;
  }).join('') : '<div class="pin-empty">아직 친구가 없어요 · 위 ＋ 새 친구 초대하기</div>');
}
function placeMore(){
  const z = zNow(), r = $('moreBtn').getBoundingClientRect(), m = $('morePanel'), w = (m.offsetWidth || 180) * z;   // 39번: 큰 글씨일 때도 제자리에
  m.style.top = Math.round((r.bottom + 4) / z) + 'px';
  m.style.left = Math.round(Math.max(4, Math.min(r.right - w, innerWidth - w - 4)) / z) + 'px';
  m.style.maxHeight = Math.round(Math.max(160, innerHeight - r.bottom - 20) / z) + 'px';
}
function openPin(i){
  pinSlot = i; const p = getPins(), cur = p[i];
  $('pinTitle').textContent = cur ? `'${roomName(cur)}' 자리 바꾸기` : '말풍선에 넣을 친구';
  const list = visibleRooms().filter(x => x.id !== cur).sort((a, b) => ((lastMsg[b.id] || {}).at || b.at || 0) - ((lastMsg[a.id] || {}).at || a.at || 0));
  $('pinList').innerHTML = `<div class="mrow inv" data-inv="1">＋ 새 친구 초대하기</div>` + list.map(x =>
    `<div class="mrow" data-id="${x.id}"><div class="mt"><b>${esc(roomName(x.id))}</b><small>${p.includes(x.id) ? '지금 다른 자리에 있어요 (이 자리로 옮겨요)' : esc((lastMsg[x.id] || {}).t || '')}</small></div></div>`).join('');
  $('pinClear').style.display = cur ? '' : 'none';
  $('pinName').style.display = cur ? '' : 'none';
  showOv('pinOv');
}
function mselStart(box, sel, key, nameOf, del, first){
  mselEnd(); MS = { box, sel, key, nameOf, del, set: new Set([first]), skip: true };
  box.classList.add('msel'); $('mselBar').style.display = 'flex'; mselDraw(); mselMO.observe(box, { childList: true, subtree: true });
}
function mselDraw(){ if (!MS) return; MS.box.querySelectorAll(MS.sel).forEach(r => r.classList.toggle('msel-on', MS.set.has(r.getAttribute(MS.key)))); const t = `🗑 ${MS.set.size}개 지우기`; if ($('mselDel').textContent !== t) $('mselDel').textContent = t; }
function mselEnd(){ if (!MS) return; mselMO.disconnect(); MS.box.classList.remove('msel'); MS.box.querySelectorAll('.msel-on').forEach(r => r.classList.remove('msel-on')); MS = null; $('mselBar').style.display = 'none'; }
function makeNewRoom(){
  const id = newRoomId; if (!id || getRooms().some(x => x.id === id)) return;
  { const pd = LS.get('rp_invpend', {}); pd[id] = Date.now(); LS.set('rp_invpend', pd); }   // 91번: 친구가 들어오기 전까지는 목록에 안 보여요
  saveRoom(id, $('newName').value.trim());
  if (svInvNow()) { openRoom(id); return; }   // 어르신 초대는 예전처럼 그 방으로
  /* 133번: 카톡 갔다가 안 보내고 돌아와도 그 방으로 끌려가지 않게 - 방은 숨겨 두고(친구가 들어오면 보여요) 주소만 써요 */
  try { if (FB && typeof joinRoom === 'function') joinRoom(id); } catch (e) {}
}
function openInvite(){   // 26번: ＋ 메뉴의 친구 초대 (대화방에서는 이 방에 부르기, 메인에서는 새 친구)
  click();
  if (homeOn) { $('addRoom').click(); return; }
  $('demoNote').textContent = fb ? '' : '※ 지금은 연습 모드예요.';
  showOv('inviteOv');
}
function svInvPicDraw(){ $('svInvPic').innerHTML = svInvPh ? `<img src="${svInvPh}" alt="">` : ''; $('svInvPicDel').style.display = svInvPh ? '' : 'none'; $('svInvPicBtn').textContent = svInvPh ? '🖼 바꾸기' : '🖼 사진 넣기'; }
function svInvURL(){
  const q = new URLSearchParams({ room, sv: 1, g: svInvG, r: svInvR, n: $('svInvName').value.trim(), p: $('svInvPhone').value.trim(), k: me.name });
  return location.origin + location.pathname + '?' + q.toString();
}
function invRoom(){   // 83번: 이미 다른 사람과 대화 중인 1:1 방에서 새 친구를 부르면 새 방을 만들어 초대 (예전 방·예전 대화에 안 섞이게)
  if (nameMulti(room) || !othersIn(room).length) return room;
  const id = rid(); saveRoom(id, ''); return id;
}
async function shareTo(kind, url, text, env){
  if (kind === 'copy') { copy(text + '\n' + url); return; }
  if (kind === 'sms') { location.href = 'sms:?body=' + encodeURIComponent(text + '\n' + url); return; }
  if (kind === 'kakao' && window.rpNativeKakao && await rpNativeKakao(text, url)) return;   // 132번: 설치형 앱 카톡 버튼
  if (KAKAO_JS_KEY && await kakaoShare(url, text, env)) return;
  if (navigator.share) { try { await navigator.share(kind === 'kakao' ? { url } : { title: '빨간 우체통', text, url }); } catch (e) {} }   // 51번: 카톡은 글씨 없이 봉투 그림 카드만
  else copy(text + '\n' + url);
}
function pickFriend(title, cb, opt){
  opt = opt || {};
  const list = visibleRooms().filter(x => x.id !== opt.skip).sort((a, b) => ((lastMsg[b.id] || {}).at || b.at || 0) - ((lastMsg[a.id] || {}).at || a.at || 0));
  if (!list.length) { toast('아직 빨간 우체통 친구가 없어요 · 카톡이나 문자로 초대해 주세요'); return; }
  pickCb = cb; pickAll = !!opt.all;
  $('pickTitle').textContent = title;
  $('pickList').innerHTML = (opt.all && list.length > 1 ? `<div class="mrow inv" data-pick="__all">📨 모두에게 보내기 (${list.length}명)</div>` : '')
    + list.map(x => `<div class="mrow" data-pick="${x.id}"><b>${esc(roomName(x.id))}${dupNo(x.id) ? ` <small class="dupt">${dupNo(x.id)}</small>` : ''}</b><small style="color:#999">${esc((lastMsg[x.id] || {}).t || '')}</small></div>`).join('');
  showOv('pickOv');
}
function sharePost(b){
  if (b.closest('#newOv')) {
    const sv = svInvNow();
    if (sv && (!$('svInvName').value.trim() || !$('svInvPhone').value.trim())) { toast('어르신 초대는 내 이름과 핸드폰 번호를 꼭 적어 주세요'); return; }
    pickFriend(sv ? '👵 어느 어르신께 보낼까요?' : '📮 빨간 우체통 친구', id => {
      newRoomId = null; hideOv('newOv');
      if (sv) {   // 이미 빨간 우체통 친구인 어르신 → 그 방으로 가족 정보 보내기
        const inv = svInvObj(); LS.set('rp_inv_me', { n: inv.n, p: inv.p, ph: inv.ph });
        svPutInvite(id, inv);
        if (FB && me === realMe) { needKey(id); FB.D.update(FB.D.ref(FB.db, 'giftstory/rooms/' + id + '/members/' + realMe.uid), { name: me.name, at: Date.now(), sv: inv }).catch(() => {}); }
        toast('👵 어르신 가족 버튼에 내 정보가 들어가요');
      } else toast('이미 친구예요 · 대화방을 열었어요');
      openRoom(id);
    });
    return;
  }
  const here = room;   // 이 방에 부르기 → 친구 방으로 이 방 주소를 보내요
  pickFriend('👥 이 방에 부를 친구', id => {   // 139번: 고른 친구가 이 방으로 저절로 들어와요 (3명부터 단체방)
    hideOv('inviteOv'); grpInvite(here, [id]);
  }, { skip: here });
}
function loadScript(src){
  return new Promise((ok, no) => { const sc = document.createElement('script'); sc.src = src; sc.onload = ok; sc.onerror = no; document.head.appendChild(sc); });
}
function kakaoLoad(){
  if (!kakaoReady) kakaoReady = loadScript('https://t1.kakaocdn.net/kakao_js_sdk/2.7.4/kakao.min.js')
    .then(() => { if (!Kakao.isInitialized()) Kakao.init(KAKAO_JS_KEY); return true; }).catch(() => false);
  return kakaoReady;
}
function envPic(f, t){
  return new Promise(ok => {
    const i = new Image(); i.crossOrigin = 'anonymous';
    i.onload = async () => {
      try {
        try { await document.fonts.load("40px 'Nanum Pen Script'"); } catch (e) {}
        const W = 800, H = Math.round(W * i.height / i.width), c = document.createElement('canvas'); c.width = W; c.height = H;
        const g = c.getContext('2d'); g.drawImage(i, 0, 0, W, H);
        g.fillStyle = '#5a3a22'; g.textBaseline = 'top'; g.font = `${Math.round(W * .045)}px 'Nanum Pen Script', cursive`;
        g.fillText('보내는 사람', W * .09, H * .11); g.font = `${Math.round(W * .06)}px 'Nanum Pen Script', cursive`; g.fillText(f, W * .09, H * .11 + W * .05);
        if (t) { g.font = `${Math.round(W * .05)}px 'Nanum Pen Script', cursive`; g.fillText('받는 사람', W * .38, H * .44); g.font = `${Math.round(W * .075)}px 'Nanum Pen Script', cursive`; g.fillText(t + '에게', W * .38, H * .44 + W * .055); }
        c.toBlob(b => ok(b ? new File([b], 'letter.jpg', { type: 'image/jpeg' }) : null), 'image/jpeg', .88);
      } catch (e) { ok(null); }
    };
    i.onerror = () => ok(null); i.src = ENV_IMG;
  });
}
async function envUpload(f, t){   // 카카오 서버에 그림을 올려 주소를 받아요 (5초 넘으면 이름 없는 봉투 그림)
  const go = (async () => { const file = await envPic('당신의 벗', '소중한 친구');   // 57번: 그림에는 고정 글귀
    if (!file) return null; const r = await Kakao.Share.uploadImage({ file: [file] }); return r && r.infos && r.infos.original ? r.infos.original : null; })().catch(() => null);
  return Promise.race([go, new Promise(ok => setTimeout(() => ok(null), 5000))]);
}
function kakaoShare(url, text, env){
  return kakaoLoad().then(async ok => {
    if (!ok) return false;
    try {
      const f = (env && env.f) || me.name || '', t = (env && env.t) || '';
      const up = await envUpload(f, t), iv = url.includes('/invite.html');   // 147번: 친구 초대는 비공개 초대 글로
      Kakao.Share.sendDefault({ objectType: 'feed',
        content: { title: iv ? '빨간 우체통 비공개 초대' : `💌 ${f}님이 보낸 편지`, description: iv ? `${f}님이 초대했어요. 플레이스토어 심사를 거쳐 등록된 앱이에요. 당분간 비공개로 운영해요.` : t ? `To. ${t}님께 · 눌러서 편지를 열어 보세요` : '눌러서 편지를 열어 보세요',
          imageUrl: up ? up.url : ENV_IMG, imageWidth: up ? up.width : 650, imageHeight: up ? up.height : 410, link: { mobileWebUrl: url, webUrl: url } },
        buttons: [{ title: iv ? '초대장 열기' : '💌 편지 열어 보기', link: { mobileWebUrl: url, webUrl: url } }] });
      return true;
    } catch (e) { return false; }
  });
}
function notiState(){
  const b = $('notiBtn'), t = $('notiTest');
  let txt, ok = false;
  if (!('Notification' in window) || !('serviceWorker' in navigator)) txt = '🚫 이 화면에서는 알림이 안 돼요 (크롬이나 홈 화면 앱으로 열어 주세요)';
  else if (Notification.permission === 'granted') { txt = LS.get('rp_push_ok', 0) ? '🔔 알림: 켜짐 ✓ (앱을 닫아도 와요)' : '🔔 알림: 켜짐 ✓ (서버 등록 중…)'; ok = true; }
  else if (Notification.permission === 'denied') txt = '🚫 알림이 막혀 있어요 · 눌러서 푸는 방법 보기';
  else txt = '🔕 알림: 꺼짐 · 눌러서 켜기';
  b.textContent = txt; b.classList.toggle('y', ok);
  t.style.display = ok ? '' : 'none';
}
async function setupPush(ask){
  if (window.RP_NATIVE) {   // 107번: 설치형 앱은 앱 자체 알림 (msg_notify 소리)
    const r = await rpNativePush(async token => {
      if (!FB) return;
      const tk = token.replace(/[.#$\[\]\/]/g, '_'), tv = { token, at: Date.now(), native: 1, url: 'https://giftwav.com/' }; if (window.RP_SPEAK) tv.speak = 1;   // 112번: 앱이 닫혀 있을 때 읽어 주는 앱
      await FB.D.set(FB.D.ref(FB.db, 'giftstory/tokens/' + me.uid + '/' + tk), tv); LS.set('rp_tk', tk);
      realMe.ids.filter(u => u !== me.uid).slice(-5).forEach(u => FB.D.set(FB.D.ref(FB.db, 'giftstory/tokens/' + u + '/' + tk), tv).catch(() => {}));
      LS.set('rp_push_ok', 1);
    });
    notiState();
    if (ask) toast(r === 'granted' ? '🔔 알림이 켜졌어요' : r === 'denied' ? '알림이 막혀 있어요 · 폰 설정 → 애플리케이션 → 빨간 우체통 → 알림' : '알림 등록이 안 됐어요 · 잠시 뒤 다시 눌러 주세요');
    if (r === 'granted' && !LS.get('rp_batt107', 0)) { LS.set('rp_batt107', 1); rpNativeBatteryOk().then(ok => { if (ok) LS.set('rp_batt52', 1); else setTimeout(rpNativeBattery, 800); }); }   // 115번: 정말 허용됐을 때만 끝   // 107번: 배터리 '제한 없음' 허용 창을 바로
    return;
  }
  if (!('Notification' in window) || !('serviceWorker' in navigator)) { if (ask) toast('이 화면에서는 알림이 안 돼요 (크롬으로 열어 주세요)'); return; }
  let perm = Notification.permission;
  if (perm === 'denied') { if (ask) showOv('notiHelpOv'); return; }
  if (perm !== 'granted' && ask) perm = await Notification.requestPermission();
  notiState();
  if (perm !== 'granted') { if (ask) toast(perm === 'denied' ? '알림을 막았어요 · 다시 켜는 방법을 볼 수 있어요' : '알림을 켜지 않았어요'); return; }
  try { swReg = await navigator.serviceWorker.register('firebase-messaging-sw.js', { updateViaCache: 'none' }); } catch (e) { swReg = null; }
  if (FB && swReg) {
    try {
      const M = await import(FB.base + 'firebase-messaging.js');
      const token = await M.getToken(M.getMessaging(FB.app), { vapidKey: VAPID_KEY, serviceWorkerRegistration: swReg });
      if (token) {
        const tk = token.replace(/[.#$\[\]\/]/g, '_'), tv = { token, at: Date.now(), url: location.origin + location.pathname };   // 28번: 알림 누르면 열 주소
        await FB.D.set(FB.D.ref(FB.db, 'giftstory/tokens/' + me.uid + '/' + tk), tv); LS.set('rp_tk', tk);   // 82번: 이 폰 알림 주소 기억
        realMe.ids.filter(u => u !== me.uid).slice(-5).forEach(u => FB.D.set(FB.D.ref(FB.db, 'giftstory/tokens/' + u + '/' + tk), tv).catch(() => {}));   // 32번: 예전 번호로 와도 알림이 오게
        LS.set('rp_push_ok', 1);
      }
    } catch (e) { if (ask) toast('알림은 켜졌는데 서버 등록이 안 됐어요 · 잠시 뒤 다시 눌러 주세요'); }
  }
  notiState();
  if (ask && LS.get('rp_push_ok', 0)) toast('🔔 알림이 켜졌어요');
}
function notifyNew(m){
  if (isMine(m) || m.at < loadedAt - 5000 || !document.hidden) return;
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  if (FB && LS.get('rp_push_ok', 0)) return;   // 75번: 서버 알림이 이미 울려요 (두 번 울리지 않게)
  let body;
  if (m.type === 'letter') { if (!forMe(m) || !arrived(m)) return; body = '💌 편지가 도착했어요'; }
  else if (m.wt != null) { if (!forWsp(m)) return; body = (m.name || '친구') + '님한테 메시지가 왔어요'; }   // 65번
  else body = (m.name || '친구') + '님한테 메시지가 왔어요';   // 136번: 내용은 안 보여요 - 보낸 사람만
  const opt = { body, tag: 'rp-' + room + '-' + (m.at || Date.now()), renotify: true, silent: false, data: { url: location.href } };
  try { swReg ? swReg.showNotification(m.name, opt) : new Notification(m.name, opt); } catch (e) {}
}
function queueRender(){ cancelAnimationFrame(rq); rq = requestAnimationFrame(render); }
function envHTML(m){
  const L = m.letter;
  if (L.card) return `<div class="env cardenv">${envSVG({ ...L.card, to: L.card.to || L.to, from: L.card.from || L.fromName, at: whenOf(m) })}</div>`;   // 53번
  const p = lp(L);
  return `<div class="env ${p.cls === 'pic' ? 'pic' : p.cls === 'photo' ? 'pic photo' : ''}" style="${paperVars(p)}">
    ${L.tst ? `<div class="stamp tsw">${tstHTML(L.tst)}</div>` : '<div class="stamp"><i>♥<b>우표</b></i></div>'}
    <div class="pwave"></div>
    <div class="pmark">${fmtDate(whenOf(m))}<br>빨간우체통</div>
    <div class="efrom">보내는 사람<br><b>${esc(L.fromName)}</b></div>
    <div class="eto"><b>${esc(L.to)}</b> 님께</div>
  </div>`;
}
function render(){
  if (homeOn) {
    $('subTitle').textContent = `나: ${me.name} · 친구 목록`;
    grpRoomNote(); syncWatchers(); drawBar(); drawHome(); updateFlag();
    if (S.on) svRefresh();
    return;
  }
  const t = titleFor(room); if (me === realMe) saveRoom(room, t || null);
  const others = othersIn(room);
  $('subTitle').textContent = `나: ${me.name}` + (t ? ` · ${t}님과 대화` : '') + (FB && !others.length ? ' · ⏳ 친구가 아직 안 들어왔어요' : '');
  grpRoomNote();
  writeSeen();
  if (!document.hidden) setSeen(room);
  syncWatchers();
  drawBar();
  const all = sorted(); for (let k = all.length - 1; k >= 0; k--) { if (all[k].type !== 'letter' || isMine(all[k])) { noteLast(room, all[k]); break; } }
  const box = $('msgs');
  const atBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 80;
  let html = '', lastDay = '';
  const nmOf = x => (x.from && ((roomMembers[room] || {})[x.from] || {}).name) || x.name || '';   // 90번: 그 사람의 지금 이름
  const alias1 = aliasOf(room) && new Set(others.map(v => v.name)).size <= 1 ? aliasOf(room) : '';   // 31번: 1:1 방은 내가 정한 이름으로
  if (whoF && whoF.room !== room) whoF = null;   // 45번: 다른 방으로 가면 '한 말 보기' 풀기
  const wf = whoF && whoF.name;
  if (wf) html += `<div class="wfbar">${wf === ME_KEY ? '🙋 내가 한 말만 보는 중' : '👤 ' + esc(wf) + '님이 한 말만 보는 중'}${wf !== ME_KEY ? '<button data-whosay>🔊 모두 읽어 주기</button>' : ''}<button data-whooff>모두 보기</button></div>`;   // 78번
  sorted().forEach(m => {
    const mine = isMine(m);
    if (m.type === 'letter' && !mine) return;          // 받은 편지는 대화창에 안 보임 (우체통으로만)
    if (isGroup(room) && m.type === 'text' && String(m.text || '').startsWith('📢 공지: ')) return;   // 47번: 예전 공지 말풍선도 안 보이게 (공지는 위에만)
    if (wf && (wf === ME_KEY ? !mine : (mine || nmOf(m) !== wf))) return;          // 45번: 그 사람이 한 말만 · 65번: 내 이름은 내 말만
    if (m.wt != null && !mine && !forWsp(m)) return;   // 65번: 다른 사람 귓속말은 안 보여요
    if (m.del || (m.type === 'file' && fileHid().includes(m.id))) return;      // 60번: 지운 파일은 안 보이게
    const day = fmtDate(m.at);
    if (day !== lastDay) { html += `<div class="day">${day}</div>`; lastDay = day; }
    const nm = nmOf(m);   // 90번: 이름을 바꾸면 예전 글도 새 이름으로
    html += `<div class="row ${mine ? 'me' : 'them'}">${mine ? `<div class="whorow mine"><span class="spk" data-spk="${m.id}">🔈</span><div class="who mine" data-who="${ME_KEY}">${esc(me.name || m.name || '나')}</div></div>` : `<div class="whorow"><div class="who" data-who="${esc(nm)}">${esc(alias1 || nm)}</div><span class="spk${arOn(nm) ? ' on' : ''}" data-spk="${m.id}">🔈</span></div>`}`;   // 89번 · 90번: 이름 옆 스피커 (오토면 스피커 위 작은 A)
    if (m.type === 'letter') {
      const st = !arrived(m) ? '<span class="st wait">내일 아침 도착</span>' : m.read ? '<span class="st read">읽음</span>' : '<span class="st">안 읽음</span>';
      html += `<div class="mini" data-id="${m.id}">${st}<div class="ico ${pcls(lp(m.letter))}" style="${paperVars(lp(m.letter))}"></div></div>`;
    } else if (m.type === 'voice') {
      html += `<div class="bubble voice" data-id="${m.id}" data-mid="${m.id}"><b>▶</b>🎤 목소리 ${m.sec ? m.sec + '초' : ''}</div>`;
    } else if (m.type === 'file') {
      html += fileHTML(m, mine);
    } else if (m.type === 'gm') {   // 46번: 같이 하는 게임 초대
      html += `<div class="bubble">${linky(m.text || '🎮 게임 같이 해요')}${mine ? '' : `<button class="ginvb" data-gamego="${esc(m.game || '')}">🎮 같이 하기</button>`}</div>`;
    } else if (m.type === 'ginv') {   // 41번: 공동체 초대장
      html += `<div class="bubble">${linky(m.text || '👥 공동체 초대')}${mine ? '' : `<button class="ginvb" data-ginvgo="${esc(m.gid || '')}" data-gn="${esc(m.gn || '')}">👥 공동체 들어가기</button>`}</div>`;
    } else if (m.wt != null) {   // 65번: 귓속말
      html += `<div class="bubble wsp" data-mid="${m.id}"><small>🤫 ${mine ? esc(m.to || '') + '에게 ' : ''}귓속말</small>${linky(m.wt)}</div>`;
    } else {
      html += `<div class="bubble" data-mid="${m.id}">${m.cap ? '🎙 ' : ''}${linky(m.text)}</div>`;
    }
    let r1 = '';
    if (mine && FB && m.type !== 'letter' && !isSelf(room)) {   // 카톡처럼: 아직 안 읽은 사람 수
      const n = others.length ? seenByName(others).filter(x => x < (m.at || 0)).length : 1;   // 65번: 같은 사람(번호 여러 개)은 한 번만
      if (n) r1 = `<b class="r1">${n}</b>`;
    }
    html += `<div class="time">${r1}${fmtTime(m.at)}</div></div>`;
  });
  const full = `<div class="mwrap">${html}</div>`;
  if (box._h !== full) { box._h = full; box.innerHTML = full; }   // 25번: 바뀐 게 없으면 그대로 (위 글 보는 중에 안 흔들리게)
  const r0 = room;
  sorted().forEach(m => { if (m.type === 'file' && !fileUrls[m.fid] && !filePend[m.fid] && !fileFail[m.fid]) fileFetch(r0, m).then(queueRender, queueRender); });
  if (atBottom || render.jump) box.scrollTop = box.scrollHeight;   // 25번: 위로 올려 보는 중엔 끌어내리지 않아요
  render.jump = false;
  updateFlag();
  checkArrivals();
  drawVChat();
  if (call) drawCallCap();
  if (S.on) svRefresh();
}
function updateFlag(){
  const up = unreadIn().length > 0;
  document.querySelectorAll('.flag').forEach(f => f.classList.toggle('down', !up));
  $('mailbox').classList.toggle('has', up);   // 26번: 편지가 꽂힌 우체통
  const n = getDrafts().length, b = $('draftBadge');
  b.textContent = n; b.style.display = n ? 'flex' : 'none';
  updateAppBadge();
}
function updateAppBadge(){
  if (!navigator.setAppBadge) return;
  const n = Object.entries(unread).reduce((a, [id, u]) => a + (!homeOn && id === room ? 0 : u.keys.size), 0) + unreadIn().length;
  (n ? navigator.setAppBadge(n) : navigator.clearAppBadge()).catch(() => {});
}
function bumpBox(){ const mb = $('mailbox'); mb.classList.remove('bump'); void mb.offsetWidth; mb.classList.add('bump'); }
function waveFlag(){ const f = document.querySelector('#mailbox .flag'); f.classList.remove('wave'); void f.getBoundingClientRect(); f.classList.add('wave'); setTimeout(() => f.classList.remove('wave'), 1700); }
function remindRooms(){   // 20초마다, 소리 없음
  if (document.hidden) return;
  Object.keys(unread).forEach(id => { if ((homeOn || id !== room) && unread[id].keys.size) flashRoom(id); });
}
function remindBox(){   // 30초마다, 띵동
  if (document.hidden || !unreadIn().length) return;
  bumpBox(); waveFlag(); dingdong();
}
function checkArrivals(){
  const seen = notified[room] || (notified[room] = new Set());
  const fresh = unreadIn().filter(m => !seen.has(m.id));
  if (!fresh.length) return;
  fresh.forEach(m => seen.add(m.id));
  const lf = fresh[fresh.length - 1];
  if (lhShown()) dingdong(); else { showBanner(lf.self ? '💌 나에게 쓴 편지가 도착했어요' : `💌 ${lf.name}님의 편지가 도착했어요`); ding(); }
  bumpBox(); waveFlag();
}
function showBanner(t, ms){
  const b = $('banner'); b.textContent = t; b.classList.add('show'); bannerAct = null;
  clearTimeout(bannerT); bannerT = setTimeout(() => b.classList.remove('show'), ms || 6000);   // 139번: 초대·들어옴은 2초
}
function sendText(){
  const t = $('txt').value.trim(); if (!t) return;
  if (allOn && !isDev) allOn = false;
  if (allOn) {
    const ids = visibleRooms().map(x => x.id);
    if (!ids.length) { toast('아직 빨간 우체통 친구가 없어요'); return; }
    const m = () => ({ from: who().uid, name: who().name, type: 'text', text: t, at: Date.now() });
    ids.forEach(id => { if (id === room && !homeOn) addMsg(m()); else pushTo(id, m()); });
    toast(`📨 모든 친구 ${ids.length}명에게 보냈어요`);
    allOn = false; $('allBtn').classList.remove('on'); $('allBtn').textContent = '☐ 모든 친구에게';
    sentFx(); $('txt').value = ''; txtFit(); sendLook(); render.jump = true;
    return;
  }
  if (homeOn) {   // 26번: 메인 화면에서 쓰면 → 누구에게 보낼지 고르기
    pickFriend('📮 누구에게 보낼까요?', ids => {
      const m = () => ({ from: who().uid, name: who().name, type: 'text', text: t, at: Date.now() });
      if (Array.isArray(ids)) { ids.forEach(id => pushTo(id, m())); toast(`📨 ${ids.length}명에게 보냈어요`); }
      else { openRoom(ids); addMsg(m()); render.jump = true; }
      sentFx(); $('txt').value = ''; txtFit(); sendLook();
    }, { all: isDev });   // 57번: 모두에게 보내기는 개발자만
    return;
  }
  if (wsp && wsp.room === room) {   // 65번: 귓속말 (그 사람에게만 보여요 · 알림에는 내용 없이)
    const mv = memOf(room, wsp.name), uid = mv ? Object.keys(roomMembers[room] || {}).find(k => roomMembers[room][k] === mv) : null;
    addMsg({ from: who().uid, name: who().name, type: 'text', text: '🤫 귓속말이 왔어요', wt: t, to: wsp.name, toU: uid || null, at: Date.now() });
  } else addMsg({ from: who().uid, name: who().name, type: 'text', text: t, at: Date.now() });
  $('txt').value = ''; txtFit(); sendLook();
  render.jump = true;
  askNoti();
}
function askNoti(){
  if (window.RP_NATIVE) return;   // 118번: 설치형은 휴대폰 창만
  if (!('Notification' in window) || Notification.permission !== 'default' || LS.get('rp_noti_asked', 0)) return;
  if (!LS.get('rp_setup_done', 0) && Date.now() - LS.get('rp_setup_later', 0) > 864e5) { setupAsk(); return; }   // 86번: 준비하기 창에서 차례대로
  const sh = () => { if (document.querySelector('.ov.show')) { setTimeout(sh, 3000); return; } showOv('notiAskOv'); };   // 85번: 다른 창이 닫힌 뒤 차례로 · 버튼 눌러야 끝
  setTimeout(sh, 600);
}
function sentFx(){ if (navigator.vibrate) navigator.vibrate(1); if (!ac()) return; tone(1568, 0, .07, .07); tone(2093, .05, .09, .05); }
async function vmStart(){
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) { toast('이 화면에서는 녹음이 안 돼요 (크롬으로 열어 주세요)'); return; }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    const mime = pickMime(), opt = { audioBitsPerSecond: 32000 };
    if (mime) opt.mimeType = mime;
    const rec = new MediaRecorder(stream, opt), v = vm = { rec, stream, chunks: [], sec: 0, send: false };
    rec.ondataavailable = e => { if (e.data && e.data.size) v.chunks.push(e.data); };
    rec.onstop = () => {
      stream.getTracks().forEach(t => t.stop()); clearInterval(v.timer); musicDuck(false);
      if (vm === v) vm = null; vmUI();
      if (!v.send) return;
      const blob = new Blob(v.chunks, { type: rec.mimeType || mime || 'audio/webm' });
      if (!blob.size || v.sec < 1) { toast('녹음이 너무 짧아요'); return; }
      const fr = new FileReader();
      fr.onload = () => { sentFx(); addMsg({ from: who().uid, name: who().name, type: 'voice', voice: fr.result, sec: v.sec, text: '🎤 목소리 메시지', at: Date.now() }); render.jump = true; queueRender(); toast('🎤 목소리를 보냈어요'); };
      fr.readAsDataURL(blob);
    };
    musicDuck(true); rec.start(250);
    v.timer = setInterval(() => { v.sec++; vmUI(); if (v.sec >= 60) vmStop(true); }, 1000);
    vmUI();
  } catch (e) {
    vm = null; vmUI();
    toast(e && e.name === 'NotAllowedError' ? '마이크 권한을 허용해 주세요 (주소창 왼쪽 → 권한)' : '녹음을 시작할 수 없어요');
  }
}
function vmStop(send){ if (!vm) return; vm.send = send; try { vm.rec.stop(); } catch (e) { vm = null; vmUI(); } }
function vmUI(){
  $('micBtn').classList.toggle('on', !!vm); sendLook();
  $('recStrip').classList.toggle('show', !!vm);
  if (vm) $('recInfo').textContent = `● 녹음 중 ${vm.sec}초 · 🎤나 ➤ 누르면 보내요`;
}
function micCall(){
  click(); toast('📞 음성 대화로 들어갑니다');
  if (homeOn) { pickFriend('📞 누구와 음성 대화할까요?', id => { openRoom(id); startCall('audio', false); }); return; }
  startCall('audio', false);
}
function micRec(){
  if (homeOn) { pickFriend('🎤 누구에게 목소리를 보낼까요?', id => { openRoom(id); vmStart(); }); return; }
  vmStart();
}
function playVoiceMsg(m, el){
  if (!m || !m.voice) return;
  if (vmAudio && !vmAudio.paused) { vmAudio.pause(); musicDuck(false); if (vmAudio._id === m.id) return; }
  vmAudio = new Audio(m.voice); vmAudio._id = m.id;
  musicDuck(true);
  vmAudio.onended = vmAudio.onerror = () => musicDuck(false);
  return vmAudio.play().catch(e => { musicDuck(false); throw e; });
}
function txtFit(){ const t = $('txt'); t.style.height = '36px'; if (document.activeElement === t && t.value) t.style.height = Math.min(96, t.scrollHeight + 2) + 'px'; }
async function stg(){ if (!STG) { const SM = await import(FB.base + 'firebase-storage.js'); STG = { SM, st: SM.getStorage(FB.app) }; } return STG; }
function stgUpload(path, blob, mime){
  return stg().then(({ SM, st }) => new Promise((ok, no) => {
    const task = SM.uploadBytesResumable(SM.ref(st, path), blob, { contentType: mime || 'application/octet-stream' });
    let lastP = -1;
    task.on('state_changed', x => { const p = Math.floor(x.bytesTransferred / Math.max(1, x.totalBytes) * 10) * 10; if (p !== lastP) { lastP = p; toast(`📤 보내는 중… ${p}%`); } }, no, ok);
  }));
}
function fileLabel(m){ return { image: '🖼 사진', audio: '♪ 노래', video: '🎬 동영상' }[m.kind] || '📎 ' + (m.fname || '파일'); }
function fileHTML(m, mine){
  const u = fileUrls[m.fid], st = u || mine ? '' : fileFail[m.fid] ? '받을 수 없어요' : '받는 중…';
  /* 60번: 모든 파일(사진·노래·문서·html)에 ⬇ 다운로드 · ⬆ 공유 버튼 (누르지 않아도 바로 보여요) · 꾹 누르면 지우기 */
  const fb2 = `<span class="fbtns"><button class="fsv" data-fsave="${m.id}" title="내 폰에 저장"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4.5v10.5M8.5 11.5l3.5 3.5 3.5-3.5M6.5 19.5h11"/></svg></button><button class="fsv" data-fshare="${m.id}" title="공유"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V4.5M8.5 8l3.5-3.5L15.5 8M6 13.5v5.5h12v-5.5"/></svg></button></span>`;
  if (m.kind === 'image') return `<div class="fwrap" data-fmsg="${m.id}"><img class="fimg" data-file="${m.id}" src="${u || m.thumb || ''}" alt="사진">${fb2}</div>${st ? `<div class="fst">${st}</div>` : ''}`;
  const ico = m.kind === 'audio' ? '♪' : m.kind === 'video' ? '🎬' : '📄';
  return `<div class="bubble file ${m.kind === 'audio' ? 'song' : ''}" data-file="${m.id}" data-fmsg="${m.id}"><span class="fi">${ico}</span><span class="fn">${esc(m.fname)}<small>${fmtSize(m.size || 0)} · ${m.kind === 'audio' ? '눌러서 듣기' : '눌러서 열기'}${st ? ' · ' + st : ''}</small></span>${fb2}</div>`;
}
function fileFetch(r0, m){
  if (fileUrls[m.fid]) return Promise.resolve(fileUrls[m.fid]);
  if (filePend[m.fid]) return filePend[m.fid];
  const p = filePend[m.fid] = idbGet('f_' + m.fid).catch(() => null).then(async b => {
    if (!b && m.sp) {   // 26번: 스토리지에 있는 파일
      if (!FB || isMine(m)) throw 0;
      const { SM, st } = await stg(), ref = SM.ref(st, m.sp);
      try { b = await Promise.race([SM.getBlob(ref), new Promise((_, no) => setTimeout(no, 8000))]); }   // 52번: 8초 안에 못 받으면 주소로 열기
      catch (e) { return fileUrls[m.fid] = await SM.getDownloadURL(ref); }   // 바로 못 받으면 주소로 열기 (3일 뒤 자동 삭제)
      idbPut('f_' + m.fid, b).catch(() => {});
      FB.D.get(fileRef(r0, m.fid)).then(s => fileGot(r0, m, s.val() || {})).catch(() => {});
    }
    if (!b) {
      if (!FB || isMine(m)) throw 0;
      const v = (await FB.D.get(fileRef(r0, m.fid))).val();
      if (!v || !v.c) throw 0;
      const parts = Array.isArray(v.c) ? v.c : Object.keys(v.c).sort((a, c) => a - c).map(k => v.c[k]);
      const bin = atob(parts.join('')), arr = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
      b = new Blob([arr], { type: m.mime || '' });
      idbPut('f_' + m.fid, b).catch(() => {});
      fileGot(r0, m, v);
    }
    return fileUrls[m.fid] = URL.createObjectURL(b);
  });
  p.catch(() => { fileFail[m.fid] = 1; }).finally(() => { delete filePend[m.fid]; });
  return p;
}
function fileGot(r0, m, v){
  FB.D.set(FB.D.ref(FB.db, 'giftstory/files/' + r0 + '/' + m.fid + '/got/' + realMe.uid), me.name || '?').catch(() => {});
  const mem = roomMembers[r0] || {};
  if (!mem[m.from]) return;   // 방 사람 목록을 아직 못 받았으면 지우지 않음
  const have = new Set([...Object.values(v.got || {}), me.name]);
  const need = [...new Set(Object.values(mem).map(x => x && x.name).filter(n => n && n !== m.name))];
  if (need.every(n => have.has(n))) {
    FB.D.remove(fileRef(r0, m.fid)).catch(() => {});
    if (m.sp) stg().then(({ SM, st }) => SM.deleteObject(SM.ref(st, m.sp))).catch(() => {});   // 모두 받았으면 스토리지에서도 지워요
  }
}
function shrinkImg(f, max, q, tmax){
  return new Promise(ok => {
    const img = new Image(), url = URL.createObjectURL(f);
    img.onload = () => {
      const draw = mx => { const k = Math.min(1, mx / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); return c; };
      const thumb = draw(tmax).toDataURL('image/jpeg', .6);
      draw(max).toBlob(b => { URL.revokeObjectURL(url); ok(b ? { blob: b, thumb } : null); }, 'image/jpeg', q);
    };
    img.onerror = () => { URL.revokeObjectURL(url); ok(null); };
    img.src = url;
  });
}
async function fqLimit(){
  let mb = FQ_BASE;
  if (isDev) return 10240 * 1048576;   // 57번: 개발자 10GB
  if (FB && authUid) try { const v = (await FB.D.get(FB.D.ref(FB.db, 'giftstory/quota/' + authUid))).val(); if (+v > 0) mb = +v; } catch (e) {}
  return mb * 1048576;
}
function fqFull(){
  $('fqText').innerHTML = `이번 달 파일 보내기 용량<br><b>${FQ_BASE}MB</b>를 다 썼어요.<br><br>용량이 더 필요하면 연락 주세요.<br><b>${FQ_MAIL}</b><br><small>(내 번호: ${esc(authUid || realMe.uid)})</small>`;
  showOv('fqOv');
}
async function sendFiles(files){
  if (homeOn) return;
  const r0 = room;
  const lim = await fqLimit();
  if (files.reduce((a, f) => a + f.size, 0) > 5 * 1048576) toast('와이파이가 아니면 데이터가 많이 쓰일 수 있어요');
  for (const f of files) {
    if (f.size > (isDev ? 10240 * 1048576 : FILE_MAX)) { toast(`${f.name} - 100MB보다 커서 못 보내요`); continue; }
    if (fqUsed() + f.size > lim) { fqFull(); break; }
    let blob = f, mime = f.type || '', thumb = '';
    const kind = fileKind(mime, f.name);
    if (kind === 'image' && !/gif/i.test(mime)) { const r = await shrinkImg(f, 1280, .72, 240); if (r) { blob = r.blob; mime = 'image/jpeg'; thumb = r.thumb; } }   // 사진은 크기를 줄여서
    const fid = rid(), fname = kind === 'image' ? f.name.replace(/\.[^.]+$/, '') + '.jpg' : f.name;
    fileUrls[fid] = URL.createObjectURL(blob); idbPut('f_' + fid, blob).catch(() => {});
    const m = { from: who().uid, name: who().name, type: 'file', kind, fid, fname, size: blob.size, mime, thumb, text: fileLabel({ kind, fname }), at: Date.now() };
    if (FB) {
      toast(`📤 보내는 중… (${fmtSize(blob.size)})`);
      try {   // 26번: 파이어베이스 스토리지로
        const path = stgPath(r0, fid);
        await stgUpload(path, blob, mime);
        m.sp = path;
        FB.D.set(fileRef(r0, fid), { sp: path, from: realMe.uid, at: Date.now() }).catch(() => {});
      } catch (e) {
        if (blob.size > DB_MAX) { toast('보내기 실패 - 인터넷을 확인해 주세요 (20MB가 넘는 파일)'); continue; }
        try {   // 스토리지가 안 되면 예전 방식(데이터베이스)으로
          const b64 = await blobB64(blob), c = {};
          for (let i = 0, k = 0; i < b64.length; i += CHUNK, k++) c[k] = b64.slice(i, i + CHUNK);
          await FB.D.set(fileRef(r0, fid), { c, from: realMe.uid, at: Date.now() });
        } catch (e2) { toast('보내기 실패 - 인터넷을 확인해 주세요'); continue; }
      }
    }
    m.at = Date.now(); sentFx(); fqAdd(blob.size);
    if (FB) toast('✓ 보냈어요 · 친구가 받으면 서버에서 지워져요 (안 받아도 3일 뒤 삭제)');
    if (room === r0 && !homeOn) { addMsg(m); render.jump = true; } else pushTo(r0, m);
  }
}
function fileHid(){ return LS.get('rp_fhid', []); }
function wspSet(name){ wsp = name ? { room, name } : null; $('wspBar').classList.toggle('on', !!wsp); if (wsp) { $('wspTx').textContent = '🤫 ' + name + '에게 귓속말 중'; $('txt').focus(); } }
function msgDelAsk(id){
  const m = msgs[id]; if (!m || !isMine(m)) return;
  if (!confirm('🗑 이 말을 지울까요?\n(상대 화면에서도 지워져요)')) return;
  if (FB) FB.D.update(FB.D.ref(FB.db, 'giftstory/rooms/' + room + '/msgs/' + id), { del: true }).catch(() => toast('못 지웠어요'));
  else { m.del = true; saveDemo(); }
  m.del = true; click(); toast('🗑 지웠어요'); render();
}
function fileDelAsk(id){
  const m = msgs[id]; if (!m) return;
  const mine = isMine(m);
  if (!confirm(mine ? '🗑 이 파일을 지울까요?\n(상대 화면에서도 지워져요)' : '🗑 이 파일을 지울까요?\n(내 화면에서만 지워져요)')) return;
  LS.set('rp_fhid', [id, ...fileHid()].slice(0, 500));
  if (mine && FB) {
    FB.D.update(FB.D.ref(FB.db, 'giftstory/rooms/' + room + '/msgs/' + id), { del: true }).catch(() => {});
    if (m.fid) FB.D.remove(fileRef(room, m.fid)).catch(() => {});
  }
  click(); toast('🗑 지웠어요'); render();
}
function fileOpenAny(r0, m, el){
  const shown = el && el.tagName === 'IMG' && el.getAttribute('src') ? el.getAttribute('src') : (fileUrls[m.fid] || m.thumb || '');
  if (m.kind === 'image' && shown) fileOpen(m, shown);   // 먼저 바로 보여 주고
  else if (m.kind === 'image' || m.kind === 'doc' || m.kind === 'video') toast('⏳ 여는 중…');
  fileFetch(r0, m).then(u => {
    if (m.kind === 'image' && shown) { if (u !== shown && $('imgOv').classList.contains('show')) { const im = $('imgBox').querySelector('img'); if (im) im.src = u; fileBtns(m, u); } return; }
    fileOpen(m, u);
  }).catch(() => { if (!(m.kind === 'image' && shown)) toast('이 파일은 받을 수 없어요 (서버에서 지워졌어요)'); });
}
function fileBtns(m, u){   // 52번: 크게 보기 화면 - 저장(⬇) · 공유 버튼 (보낸 사람·받은 사람 모두)
  $('imgSave').style.visibility = ''; $('imgSave').onclick = () => { click(); fileSave(u, m.fname, m); };
  $('imgShare').onclick = () => { click(); fileShare(u, m); };
}
function fileOpen(m, u){
  if (m.kind === 'audio') { songFromFile(m); return; }
  if (m.kind === 'image' || m.kind === 'video') {
    $('imgBox').innerHTML = m.kind === 'image' ? `<img src="${u}" alt="">` : `<video src="${u}" controls playsinline style="width:100%;max-height:70vh;border-radius:10px"></video>`;
    imgZoomReset();
    fileBtns(m, u); showOv('imgOv'); return;
  }
  /* 32번: 일반 파일은 저장 · 다른 앱으로 열기 */
  $('foIco').textContent = '📄'; $('foName').textContent = m.fname || '파일'; $('foInfo').textContent = fmtSize(m.size || 0);
  $('foSave').onclick = () => { click(); fileSave(u, m.fname, m); };
  $('foShare').onclick = () => { click(); fileShare(u, m); };
  showOv('fileOv');
}
function imgZoomReset(){ IZ.s = 1; IZ.x = 0; IZ.y = 0; IZ.pts.clear(); imgZoomApply(); }
function imgZoomApply(){ const im = $('imgBox').querySelector('img'); if (!im) return; if (IZ.s <= 1) { IZ.s = 1; IZ.x = 0; IZ.y = 0; } im.style.transform = `translate(${IZ.x}px,${IZ.y}px) scale(${IZ.s})`; }
async function fileBlob(u, m){
  let b = m && m.fid ? await idbGet('f_' + m.fid).catch(() => null) : null;
  if (!b && u) b = await fetch(u).then(r => r.ok ? r.blob() : null).catch(() => null);
  return b;
}
async function fileSave(u, name, m){   // 32번: 내 폰에 받아 둔 파일로 저장 (주소로만 열리면 새 창)
  toast('⬇ 저장하는 중…');   // 129번: 누르자마자 알려 줘요
  const C = window.Capacitor;
  if (C && C.isNativePlatform && C.isNativePlatform() && /^https?:/.test(u || '')) { window.open(u, '_system'); toast('⬇ 열린 화면에서 사진을 꾹 눌러 저장해 주세요'); return; }   // 129번: 설치형 앱은 브라우저로 열어 저장
  const b = await fileBlob(u, m);
  if (!b) { window.open(u, '_blank'); toast('⬇ 열린 화면에서 저장(다운로드)을 눌러 주세요'); return; }
  const url = URL.createObjectURL(new Blob([b], { type: 'application/octet-stream' })), a = document.createElement('a');   // 60번: html도 열리지 않고 저장되게
  a.href = url; a.download = name || 'file'; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  toast('⬇ 내 폰(다운로드 폴더)에 저장했어요');
}
async function fileShare(u, m){
  const b = await fileBlob(u, m);
  if (!b) { window.open(u, '_blank'); return; }
  const f = new File([b], m.fname || 'file', { type: b.type || m.mime || 'application/octet-stream' });
  if (navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f], title: m.fname }); } catch (e) {} return; }
  window.open(URL.createObjectURL(b), '_blank');
}
async function songFromFile(m){
  const key = 'f_' + m.fid;
  const b = await idbGet(key).catch(() => null);
  if (!b) { toast('노래를 아직 못 받았어요'); return; }
  if (!localFiles[key]) localFiles[key] = URL.createObjectURL(b);
  if (!mySongs().some(x => x.src === key))
    LS.set('rp_mysongs', [...mySongs(), { type: 'local', src: key, title: m.fname.replace(/\.[^.]+$/, ''), host: realMe.uid, hostName: realMe.name }].slice(-MY_SONGS_MAX));
  const k = mList().findIndex(x => x.src === key);
  if (k >= 0) mSet({ idx: k, pos: 0, playing: true });
  else addSongs([{ type: 'local', src: key, title: m.fname.replace(/\.[^.]+$/, ''), host: realMe.uid, hostName: realMe.name }]);
  toast('♪ 노래 플레이어에서 틀었어요');
}
