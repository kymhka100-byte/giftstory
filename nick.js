/* 빨간 우체통 nick.js - 97번: 🔍 닉네임으로 친구 찾기
   · giftstory/nicks/<로그인 번호> = { n: 닉네임, k: 찾기용(띄어쓰기 없이 소문자), p: 작은 사진, u: 방 사람 번호, at }
   · 친구 신청 = 새 방을 만들고 nicks/<상대>/req/<나> = { room, n, at } → 상대 폰에 '대화를 신청하셨어요' 창 */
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
  nkUn = FB.D.onChildAdded(FB.D.ref(FB.db, 'giftstory/nicks/' + authUid + '/req'), s => {
    const v = s.val() || {}; FB.D.remove(s.ref).catch(() => {});
    if (!v.room || getRooms().some(x => x.id === v.room)) return;
    unRemove(v.room); saveRoom(v.room, v.n || ''); syncWatchers(); queueRender();
    reqAdd(v.room, v.n || '', v.at || 0);   // 52번 창: '○○님이 대화를 신청하셨어요' → 대화하기
  }, () => {});
}
setInterval(() => { nkPut(); nkListen(); }, 20000);
setTimeout(() => { nkPut(); nkListen(); }, 6000);
/* 찾기 창 */
function nkOpen(){ try { closeMenus(); } catch (e) {} ['newOv', 'inviteOv'].forEach(o => $(o).classList.remove('show')); $('nickRes').innerHTML = ''; showOv('nickOv'); setTimeout(() => $('nickQ').focus(), 250); }
let nkFound = [];
async function nkSearch(){
  const q = nkKey($('nickQ').value); if (!q) { toast('찾을 닉네임을 적어 주세요'); return; }
  if (!FB || !authUid) { toast('서버 연결이 안 됐어요'); return; }
  try { click(); } catch (e) {}
  $('nickRes').innerHTML = '<div class="nkMsg">찾는 중…</div>';
  try {
    const D = FB.D, s = await D.get(D.query(D.ref(FB.db, 'giftstory/nicks'), D.orderByChild('k'), D.startAt(q), D.endAt(q + ''), D.limitToFirst(30)));
    const seen = new Set(); nkFound = [];
    Object.entries(s.val() || {}).sort((a, b) => (b[1].at || 0) - (a[1].at || 0)).forEach(([uid, v]) => {
      if (!v || !v.n || uid === authUid || Date.now() - (v.at || 0) > 90 * 864e5) return;
      const sig = v.n + '|' + (v.p || '').length; if (seen.has(sig)) return; seen.add(sig);   // 같은 사람이 로그인을 바꾼 것 = 하나만
      nkFound.push({ uid, n: v.n, p: v.p || '', u: v.u || '' });
    });
    $('nickRes').innerHTML = nkFound.length ? nkFound.map((x, i) => `<div class="nkRow">${x.p ? `<img src="${esc(x.p)}" alt="">` : `<span class="nkAv">${esc([...x.n][0] || '?')}</span>`}<b>${esc(x.n)}</b><button data-nk="${i}">친구 신청</button></div>`).join('')
      : '<div class="nkMsg">찾는 사람이 없어요 · 닉네임을 다시 확인해 주세요</div>';
  } catch (e) { $('nickRes').innerHTML = '<div class="nkMsg">찾기가 막혔어요 · 서버 규칙(nicks)을 확인해 주세요</div>'; }
}
async function nkAsk(t){
  if (!t || !FB || !authUid) return;
  try { click(); } catch (e) {}
  const id = rid(); saveRoom(id, t.n);
  try {
    await needKey(id); joinRoom(id);
    if (t.u) FB.D.set(FB.D.ref(FB.db, 'giftstory/rooms/' + id + '/members/' + t.u), { name: t.n, at: Date.now() }).catch(() => {});   // 알림이 가게
    await FB.D.set(FB.D.ref(FB.db, 'giftstory/nicks/' + t.uid + '/req/' + authUid), { room: id, n: me.name, at: Date.now() });
    hideOv('nickOv'); openRoom(id); toast(`💌 ${t.n}님께 친구 신청을 보냈어요 · 받으면 여기서 대화해요`);
  } catch (e) { toast('친구 신청이 안 됐어요 · 잠시 뒤 다시 해 주세요'); }
}
$('nickGo').onclick = nkSearch;
$('nickQ').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); nkSearch(); } });
$('nickRes').addEventListener('click', e => { const b = e.target.closest('[data-nk]'); if (b) nkAsk(nkFound[+b.dataset.nk]); });
$('tmFind').onclick = nkOpen;
$('newFind').onclick = () => { newRoomId = null; pinWant = null; nkOpen(); };
