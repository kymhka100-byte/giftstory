/* 빨간 우체통 nick.js - 97번: 🔍 닉네임으로 친구 찾기
   · giftstory/nicks/<로그인 번호> = { n: 닉네임, k: 찾기용(띄어쓰기 없이 소문자), p: 작은 사진, u: 방 사람 번호, at }
   · 친구 신청 = 새 방을 만들고 nickreq/<상대>/<나> = { room, n, at } → 상대 폰에 '대화를 신청하셨어요' 창 */
const nkKey = s => String(s || '').toLowerCase().replace(/\s+/g, '');
let nkLast = '', nkUn = null, nkUid = null;
function nkPut(){
  if (!FB || !authUid || me !== realMe || !me.name) return;
  const pic = me.pic && me.pic.length < 30000 ? me.pic : '', sig = authUid + '|' + me.name + '|' + pic.length;
  if (sig === nkLast) return;
  FB.D.update(FB.D.ref(FB.db, 'giftstory/nicks/' + authUid), { n: me.name, k: nkKey(me.name), p: pic, u: realMe.uid, at: Date.now() }).then(() => { nkLast = sig; }).catch(() => {});
}
function nkListen(){
  if (!FB || !authUid || nkUid === authUid) return;
  if (nkUn) try { nkUn(); } catch (e) {}
  nkUid = authUid;
  const got = s => {
    const v = s.val() || {}; FB.D.remove(s.ref).catch(() => {});
    if (!okId(v.room) || getRooms().some(x => x.id === v.room)) return;
    unRemove(v.room); saveRoom(v.room, v.n || ''); syncWatchers(); queueRender();
    if (v.h) { showBanner(`🔔 새 친구 ${v.n || ''}님이 들어왔어요`); try { dingdong(); } catch (e) {} return; }   // 165번: 방장 신청을 수락한 사람 (host.js)
    reqAdd(v.room, v.n || '', v.at || 0);   // 52번 창: '○○님이 대화를 신청하셨어요' → 대화하기
  };
  const un = ['nickreq/' + authUid, 'nicks/' + authUid + '/req'].map(p => FB.D.onChildAdded(FB.D.ref(FB.db, 'giftstory/' + p), got, () => {}));   // 뒤쪽은 아직 예전 화면을 쓰는 폰이 보낸 신청
  nkUn = () => un.forEach(f => f());
}
/* 166번: 친구 신청 보내기 - 방 번호는 받는 사람만 읽는 자리(nickreq)에 · nicks 쪽에는 방 번호 없이 알림용으로만 (nicks는 찾기 때문에 누구나 읽어요) */
async function nkSend(uid, v){
  const R = p => FB.D.ref(FB.db, 'giftstory/' + p + authUid);
  await FB.D.set(R('nickreq/' + uid + '/'), v);
  const { room: _, ...t } = v; FB.D.set(R('nicks/' + uid + '/req/'), t).catch(() => {});
}
setInterval(() => { nkPut(); nkListen(); }, 20000);
setTimeout(() => { nkPut(); nkListen(); }, 6000);
/* 찾기 (153번: 친구 창 안으로 들어갔어요) */
let nkFound = [];
const nkFace = x => x.p ? `<img src="${esc(x.p)}" alt="">` : `<span class="nkAv">${esc([...x.n][0] || '?')}</span>`;
async function nkSearch(){
  const q = nkKey($('nickQ').value).replace(/[.,!?]+$/, ''); if (!q) { toast('찾을 닉네임을 적어 주세요'); return; }
  if (!FB || !authUid) { toast('서버 연결이 안 됐어요'); return; }
  try { click(); } catch (e) {}
  frTried(); $('nickQ').blur();
  $('nickRes').innerHTML = '<div class="nkMsg">찾는 중…</div>';
  try {
    const D = FB.D, s = await D.get(D.query(D.ref(FB.db, 'giftstory/nicks'), D.orderByChild('k'), D.startAt(q), D.endAt(q + ''), D.limitToFirst(30)));
    const seen = new Set(); nkFound = [];
    Object.entries(s.val() || {}).sort((a, b) => (b[1].at || 0) - (a[1].at || 0)).forEach(([uid, v]) => {
      if (!v || !v.n || uid === authUid || Date.now() - (v.at || 0) > 90 * 864e5) return;
      const sig = v.n + '|' + (v.p || '').length; if (seen.has(sig)) return; seen.add(sig);   // 같은 사람이 로그인을 바꾼 것 = 하나만
      nkFound.push({ uid, n: v.n, p: v.p || '', u: v.u || '' });
    });
    const hh = nwMode() ? null : await hostGet(), al = hh && nkKey(HOST_ALIAS).startsWith(q);   // 168번: '영민'으로 찾아도 방장이 나와요
    if (al && !nkFound.some(x => x.uid === hh.uid)) nkFound.unshift({ ...hh, n: hh.n0 });
    const h = nkFound.length ? null : hh; if (h) nkFound = [h];   // 165번: 찾는 친구가 없으면 방장
    $('nickRes').innerHTML = h ? `<div class="nkHost"><p>친구가 아직 안 들어왔네요</p><p>빨간 우체통이랑 대화할까요?</p>${nkFace(h)}<b>${esc(h.n)}</b><button class="big r" data-nk="0">친구 신청</button></div>` : nkFound.length ? nkFound.map((x, i) => `<div class="nkRow">${nkFace(x)}<b>${esc(x.n)}</b><button data-nk="${i}">친구 신청</button></div>`).join('')
      : '<div class="nkMsg">친구가 아직 안 들어왔네요 · 닉네임을 다시 확인해 주세요</div>';
  } catch (e) { $('nickRes').innerHTML = '<div class="nkMsg">찾기가 막혔어요 · 서버 규칙(nicks)을 확인해 주세요</div>'; }
}
async function nkAsk(t){
  if (!t || !FB || !authUid) return;
  try { click(); } catch (e) {}
  const id = rid(); saveRoom(id, t.n); if (t.host && t.n !== t.n0) hostNick(id);
  try {
    await needKey(id); joinRoom(id);
    if (t.u) FB.D.set(FB.D.ref(FB.db, 'giftstory/rooms/' + id + '/members/' + t.u), { name: t.n0 || t.n, at: Date.now() }).catch(() => {});   // 알림이 가게
    await nkSend(t.uid, { room: id, n: me.name, at: Date.now() });
    if (toWin) { toAdd(id); $('nickRes').innerHTML = ''; toast(`💌 ${t.n}님께 친구 신청을 보냈어요 · 받는 사람에 넣었어요`); return; }   // 159번: 편지 쓰던 중이면 방으로 안 가요
    if (nwAdd(id)) { $('nickRes').innerHTML = ''; toast(`💌 ${t.n}님께 친구 신청을 보냈어요`); return; }
    hideOv('newOv'); openRoom(id); toast(`💌 ${t.n}님께 친구 신청을 보냈어요 · 받으면 여기서 대화해요`);
  } catch (e) { toast('친구 신청이 안 됐어요 · 잠시 뒤 다시 해 주세요'); }
}
$('nickGo').onclick = nkSearch;
/* 165번: 말로 찾기 - 말이 끝나고 2초 뒤 저절로 찾아요 */
$('nickMic').onclick = () => { const go = () => { dictOff(); nkSearch(); }; if (!dictR || dictR._btn !== $('nickMic')) $('nickQ').value = ''; dictate($('nickQ'), $('nickMic'), { host: $('newOv'), idle: go, send: go, hint: '🎤 찾을 친구 닉네임을 말씀하세요' }); };
$('nickQ').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); nkSearch(); } });
$('nickRes').addEventListener('click', e => { const b = e.target.closest('[data-nk]'); if (b) nkAsk(nkFound[+b.dataset.nk]); });

