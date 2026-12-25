/* 빨간 우체통 together.js - 노래 같이 듣기 · 영화(유튜브) 같이 보기 (67번에서 index에서 떼어 냄 · index.html 다음에 읽어요) */
/* ----- 노래 같이 듣기 · 영화 같이 보기 (방 친구와 같은 곳을 같이) ----- */
const BASE_SONGS = [{ type: 'mp3', src: BGM_FILE, title: '빨간 우체통 테마곡' }];
const ytId = t => { const m = String(t || '').match(/(?:youtu\.be\/|[?&]v=|\/shorts\/|\/embed\/|\/live\/)([\w-]{11})/); return m ? m[1] : (/^[\w-]{11}$/.test(String(t || '').trim()) ? String(t).trim() : null); };
let YTready = null;
function loadYT(){
  if (!YTready) YTready = new Promise((ok, no) => {
    if (window.YT && YT.Player) return ok();
    window.onYouTubeIframeAPIReady = ok;
    loadScript('https://www.youtube.com/iframe_api').catch(e => { YTready = null; no(e); });
  });
  return YTready;
}
function makeYT(el, onState){
  return loadYT().then(() => new Promise(ok => {
    const pl = new YT.Player(el, { width: '100%', height: '100%', playerVars: { playsinline: 1, rel: 0, modestbranding: 1 },
      events: { onReady: () => ok(pl), onStateChange: e => onState && onState(e.data), onError: () => toast('이 영상은 다른 앱에서 재생이 막혀 있어요') } });
  }));
}
/* 144번: S 혼자 듣기(내 폰에서만) / T 같이 듣기(대화방 친구와) */
let mSolo = true, mRoomSt = null;
const mShared = () => !mSolo && !homeOn;
const tgRef = (kind, id) => FB ? FB.D.ref(FB.db, 'giftstory/rooms/' + (id || room) + '/together/' + kind) : null;
/* 25번: 메인 화면에서 혼자 영화 보기 (서버에 안 보내고 내 폰에서만) */
let vSolo = false;
function soloVideo(){
  vSolo = true; V = null; applyVideo(null);
  showPanel('musicPanel', false); showPanel('videoPanel', true); syncVideo();
  toast('🎬 혼자 보기 · 친구와 보려면 대화방에서 열어 주세요');
}
function tgWrite(kind, st){
  if ((kind === 'video' && vSolo) || homeOn || (kind === 'music' && mSolo)) { (kind === 'music' ? applyMusic : applyVideo)(st); return; }   // 26번: 메인 화면에서는 내 폰에서만
  if (FB) FB.D.set(tgRef(kind), st).catch(() => toast('같이 듣기 연결 실패 - 인터넷을 확인해 주세요'));
  else (kind === 'music' ? applyMusic : applyVideo)(st);
}
/* 145번: 폰마다 시계가 조금씩 달라서 서버 시계로 맞춰요 → 같이 듣기 시작 시간이 같게 */
let tOff = 0;
const mNow = () => Date.now() + tOff;
function tOffGet(){ if (!FB || tOffGet.on) return; tOffGet.on = 1; try { FB.D.onValue(FB.D.ref(FB.db, '.info/serverTimeOffset'), s => { const v = +s.val() || 0, d = v - tOff; tOff = v; if (mSolo && M) M = { ...M, at: (M.at || 0) + d }; }); } catch (e) {} }
const posNow = st => st ? (st.pos || 0) + (st.playing ? Math.max(0, (mNow() - (st.at || mNow())) / 1000) : 0) : 0;
document.querySelectorAll('[data-tclose]').forEach(b => b.onclick = () => {
  click(); showPanel(b.dataset.tclose, false);
  if (b.dataset.tclose === 'videoPanel' && vPlayer) { vApplying(); vPlayer.pauseVideo(); tgVideoOn = false; }   // 나만 닫기 (친구는 계속)
});

/* --- 노래 --- */
const PLAY_SVG = '<svg viewBox="0 0 24 24"><path d="M7 4.5v15l12-7.5z"/></svg>';
const PAUSE_SVG = '<svg viewBox="0 0 24 24"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>';
const NEXT_SVG = '<svg viewBox="0 0 24 24"><path d="M5 5v14l10-7zM19 5v14"/></svg>';
const PREV_SVG = '<svg viewBox="0 0 24 24"><path d="M19 5v14L9 12zM5 5v14"/></svg>';
const LIST_SVG = '<svg viewBox="0 0 24 24"><path d="M4 7h11M4 12h11M4 17h7M19 6v10"/><circle cx="17" cy="17" r="2"/></svg>';
let M = null, mPlayer = null, tgVideoOn = false, mFrView = false;
const tAudio = new Audio(); tAudio.preload = 'auto'; tAudio.crossOrigin = 'anonymous';
tAudio.addEventListener('error', () => {   // 미리보기·저장공간에서 열면 GitHub 파일로
  if (tAudio.src && tAudio.src.startsWith('file:')) { const f = tAudio.src.split('/').pop(); tAudio.src = MEDIA_HOME + f; tAudio.load(); }
});
const rAudio = new Audio(); rAudio.autoplay = true;   // 친구 폰에서 흘려보내 주는 노래
const localFiles = {};   // 내 폰에서 고른 노래 (재생 주소)
/* 내 폰에서 고른 노래는 휴대폰 안(IndexedDB)에 보관 → 앱을 나갔다 와도 목록·노래가 그대로 */
const MY_SONGS_MAX = 40;
const mySongs = () => LS.get('rp_mysongs', []);
let idbP = null;
function idb(){
  if (!idbP) idbP = new Promise((ok, no) => {
    if (!window.indexedDB) return no();
    const q = indexedDB.open('redpost', 1);
    q.onupgradeneeded = () => q.result.createObjectStore('songs');
    q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error);
  });
  return idbP;
}
const idbDo = (mode, fn) => idb().then(db => new Promise((ok, no) => { const tx = db.transaction('songs', mode), r = fn(tx.objectStore('songs')); tx.oncomplete = () => ok(r && r.result); tx.onerror = () => no(tx.error); }));
const idbPut = (k, v) => idbDo('readwrite', st => st.put(v, k));
const idbGet = k => idbDo('readonly', st => st.get(k));
const idbDel = k => idbDo('readwrite', st => st.delete(k));
/* 144번: GitHub mp3 폴더에 넣은 노래가 저절로 목록에 들어와요 (폴더를 읽어 와요 · 못 읽으면 지난번 목록) */
const GH_API = 'https://api.github.com/repos/kymhka100-byte/giftstory/contents/mp3', GH_CDN = 'https://data.jsdelivr.com/v1/packages/gh/kymhka100-byte/giftstory@main?structure=flat';
const ghSong = f => ({ type: 'mp3', src: 'mp3/' + encodeURIComponent(f), title: f.replace(/\.[^.]+$/, '').replace(/_/g, ' ').trim() });
let ghNames = LS.get('rp_ghsongs', []), ghAt = 0;
async function ghLoad(){
  if (Date.now() - ghAt < 5 * 60000) return; ghAt = Date.now();
  const ok = f => /\.(mp3|m4a|ogg|wav|aac)$/i.test(f), by = (a, b) => a.localeCompare(b, 'ko', { numeric: true });
  let n = null;
  try { const r = await fetch(GH_API); if (r.ok) { const j = (await r.json()).filter(x => x.type === 'file'), o = LS.get('rp_ghsha', {}), w = {}; n = j.map(x => x.name);
    j.forEach(x => { const k = ghSong(x.name).src; w[k] = x.sha; if (o[k] && o[k] !== x.sha) ghDrop(k); }); Object.keys(o).forEach(k => { if (!w[k]) ghDrop(k); }); LS.set('rp_ghsha', w); }   // 바뀌거나 없어진 노래는 폰에 저장한 것도 지워요
   else if (r.status === 404) n = []; } catch (e) {}
  if (!n) try { const r = await fetch(GH_CDN); if (r.ok) n = (await r.json()).files.map(x => x.name).filter(x => /^\/mp3\/[^/]+$/.test(x)).map(x => x.slice(5)); } catch (e) {}
  if (!n) { ghAt = 0; return; }
  ghNames = n.filter(ok).sort(by); LS.set('rp_ghsongs', ghNames);
  { const now = new Set(ghNames.map(f => ghSong(f).src)); LS.set('rp_mhide', [...mHide()].filter(x => !x.startsWith('mp3/') || now.has(x))); }   // 폴더에서 뺐다가 다시 넣으면 다시 보여요 drawMusic();
}
/* 146번: GitHub 노래는 처음 한 번만 받아서 폰에 저장 → 다음부터는 폰에 있는 걸로 (키 = gh_주소) */
const mUrlOf = src => new URL(src, src.startsWith('mp3/') && !/(^|\.)giftwav\.com$|github\.io$|^localhost:/.test(location.host) ? MEDIA_HOME : location.href).href;
const ghWait = {};
function ghSave(src){
  if (localFiles['gh_' + src]) return Promise.resolve(localFiles['gh_' + src]);
  return ghWait[src] || (ghWait[src] = (async () => {
    let b = await idbGet('gh_' + src).catch(() => null);
    if (!b || !b.size) {
      const r = await fetch(mUrlOf(src)); if (!r.ok) throw 0; b = await r.blob(); if (!b.size || /text\/html/.test(b.type)) throw 0;
      await idbPut('gh_' + src, b).catch(() => {});
    }
    return localFiles['gh_' + src] = URL.createObjectURL(b);
  })().finally(() => { delete ghWait[src]; }));
}
const ghDrop = src => { delete localFiles['gh_' + src]; idbDel('gh_' + src).catch(() => {}); };
/* 146번: 폰에 원래 있던 노래(설치형 23부터)는 따로 복사하지 않고 그 파일을 바로 읽어요 */
let phLast = '';
async function songBlob(it){
  const b = await idbGet(it.src).catch(() => null); if (b) return b;
  return it.ph && window.RP_SONGS ? RP_SONGS.blob(it.ph) : null;
}
/* 145번: 목록에서 지운 노래 (GitHub 폴더 노래·테마곡은 숨김) */
const mHide = () => new Set(LS.get('rp_mhide', []));
const mBase = () => { const h = mHide(); return [...BASE_SONGS, ...ghNames.map(ghSong), ...mySongs()].filter(x => !h.has(x.src)); };
const mList = () => { const l = M && M.list; if (!l) return mBase(); const has = new Set(l.map(x => x.src)), h = mHide(); return [...l, ...ghNames.map(ghSong).filter(x => !has.has(x.src) && !h.has(x.src))]; };   // 듣는 중에 폴더에 새로 넣은 노래는 맨 뒤에
/* 친구 노래: 같이 듣기로 친구가 틀어 준 노래를 기억해 둬요 */
const frSongs = () => LS.get('rp_frsongs', []);
const frAdd = x => LS.set('rp_frsongs', [x, ...frSongs().filter(y => y.src !== x.src)].slice(0, 60));
function frKeep(){
  const it = curItem(); if (!it || it.type === 'local' || !M.playing || !M.by || M.by === me.name || it.src === BGM_FILE) return;
  frAdd({ type: it.type, src: it.src, title: it.title || '', from: M.by });
}
/* 145번: 친구 폰 안에 있는 노래도 내 폰으로 받아서 각자 폰에서 재생해요 (서버는 잠깐 거치기만 · 받는 동안은 예전처럼 흘려듣기) */
const frGot = src => frSongs().some(x => x.type === 'local' && x.src === src) || mySongs().some(x => x.src === src);
const mOwn = it => !!it && it.type === 'local' && (it.host === me.uid || it.host === realMe.uid || frGot(it.src));   // 내 폰에서 바로 틀 수 있는 노래
const MUS_MAX = 30 * 1048576, frBusy = {};
const musMark = (rm, src, v) => { const i = ((M && M.list) || []).findIndex(x => x.src === src); if (i >= 0 && rm === room && FB) return FB.D.update(tgRef('music', rm), { ['list/' + i + '/up']: v }).catch(() => {}); };
async function frSend(it){   // 내 노래를 친구가 받을 수 있게 올려 둬요
  const rm = room, k = rm + ':' + it.src; if (!FB || it.up || frBusy[k] || (LS.get('rp_musgot', {})[k])) return; frBusy[k] = 1;
  try {
    const b = await songBlob(it); if (!b || b.size > MUS_MAX || (!isDev && fqUsed() + b.size > FQ_BASE * 1048576)) return;   // 너무 크면 예전처럼 흘려보내기만
    const sp = stgPath(rm, 'mus_' + it.src), { SM, st } = await stg();
    await SM.uploadBytes(SM.ref(st, sp), b, { contentType: b.type || 'audio/mpeg' }); fqAdd(b.size);
    LS.set('rp_musup', [...LS.get('rp_musup', []), { sp, at: Date.now() }].slice(-60));
    if (mShared() && rm === room) musMark(rm, it.src, sp);
  } catch (e) {} finally { delete frBusy[k]; }
}
async function frTake(it){   // 친구 노래 내려받기 → 내 폰에 보관 → 내 폰에서 재생
  const rm = room, src = it.src; if (!FB || !it.up || it.up === 'done' || frBusy[src]) return; frBusy[src] = 1;
  try {
    const { SM, st } = await stg(), ref = SM.ref(st, it.up);
    let b; try { b = await SM.getBlob(ref); } catch (e) { b = await (await fetch(await SM.getDownloadURL(ref))).blob(); }
    if (!b || !b.size) return;
    await idbPut(src, b); localFiles[src] = URL.createObjectURL(b);
    frAdd({ type: 'local', src, title: it.title || '', from: it.hostName || (M && M.by) || '친구', host: realMe.uid });
    if (!nameMulti(rm)) { SM.deleteObject(ref).catch(() => {}); musMark(rm, src, 'done'); }   // 둘이 듣는 방은 받자마자 서버에서 지워요
    const c = curItem(); if (c && c.src === src) { if (listenPc) { listenPc.close(); listenPc = null; } rAudio.pause(); syncMusic(); }
  } catch (e) {} finally { delete frBusy[src]; }
}
setTimeout(function musClean(){   // 단체방 등에 남은 노래는 하루 뒤 서버에서 지워요
  const L = LS.get('rp_musup', []), old = L.filter(x => Date.now() - x.at > 864e5); if (!old.length) return;
  if (!FB) { setTimeout(musClean, 20000); return; }
  stg().then(({ SM, st }) => old.forEach(x => SM.deleteObject(SM.ref(st, x.sp)).catch(() => {}))).catch(() => {});
  LS.set('rp_musup', L.filter(x => Date.now() - x.at <= 864e5));
}, 25000);
const curItem = () => M && mList()[M.idx];
const mOn = () => !!(M && M.playing);
let mbShown = '';
/* 145번: 꾹 누르면 여러 곡 고르기 (목록에 넣기 · 삭제) */
let mSel = null, phView = false, phList = [];
const mView = () => phView ? phList : mFrView ? frSongs() : mList();
function drawMusic(){
  const it = curItem(), b0 = mBase()[0], title = it ? (it.title || '유튜브 노래') : b0 ? b0.title : '노래를 넣어 주세요', pl = mOn() && !mBlocked;
  if ($('musicPanel').classList.contains('show')) {
    const i = M ? M.idx : -1, q = $('mFind').value.trim().toLowerCase(), list = mView();
    $('mHead').textContent = mSel ? `${mSel.size}곡 고름` : mFrView ? '친구 노래' : '노래 목록';
    if (phView) $('mHead').textContent = `내 폰 노래 ${phList.length}곡` + (mSel && mSel.size ? ` · ${mSel.size}곡 고름` : ''); const inL = phView ? new Set(mList().map(x => x.src)) : null;
    $('mFriend').classList.toggle('on', mFrView);
    $('mList').innerHTML = list.map((x, k) => ({ x, k })).filter(({ x }) => !q || (x.title || '').toLowerCase().includes(q))
      .map(({ x, k }) => `<div class="${(phView ? mSel && mSel.has(x.src) : mFrView ? it && it.src === x.src : k === i) ? 'on' : ''}" data-k="${k}">${mSel ? (mSel.has(x.src) ? '☑' : '☐') : k + 1 + '.'} ${esc(x.title || '유튜브 노래')}${phView ? (inL.has(x.src) ? ' <small>(목록에 있음)</small>' : '') : mFrView ? ` <small>(${esc(x.from)})</small>` : x.type === 'local' && x.hostName && x.host !== realMe.uid ? ` <small>(${esc(x.hostName)})</small>` : ''}</div>`).join('')
      || `<p>${q ? '찾는 노래가 없어요' : phView ? '폰에 노래가 없어요' : mFrView ? '같이 듣기로 친구가 보내 준 노래가 여기 모여요' : '노래가 없어요'}</p>`;
    $('musicPanel').classList.toggle('pick', !!mSel); $('mPickAdd').style.display = mFrView || phView ? '' : 'none';
    $('mBy').textContent = mShared() && M && M.by ? `${M.by}님이 ${M.playing ? '틀었어요' : '멈췄어요'}` : '';
  }
  const t = $('mbTitle'), key = title + '|' + pl;
  if (mbShown !== key) {   // 재생하면 창이 켜지고 가수·제목이 옆으로 흘러가요
    mbShown = key; t.classList.toggle('lit', pl);
    const one = title + '　　　　'; let run = one; while (run.length < 40) run += one;
    t.firstElementChild.textContent = pl ? run + run : title; t.style.setProperty('--mbt', Math.max(8, run.length * .32) + 's');
  }
  if ($('mbPlay')._p !== pl) { $('mbPlay')._p = pl; $('mbPlay').innerHTML = pl ? PAUSE_SVG : PLAY_SVG; $('mbPlay').classList.toggle('on', pl); $('mbPlay').title = pl ? '멈추기' : '재생'; }
  $('mbST').textContent = mSolo ? 'S' : 'T'; $('mbST').classList.toggle('t', !mSolo); $('mbST').classList.toggle('lit', pl);
  $('mbar').classList.toggle('show', !!M);
}
function mPlace(){   // 플레이어 바로 밑, 오른쪽 반
  const p = $('musicPanel'), b = $('mbar'), f = document.querySelector('footer');
  p.style.top = b.offsetTop + b.offsetHeight + 4 + 'px'; p.style.bottom = (p.parentNode.id === 'silver' ? 10 : f.getBoundingClientRect().height / zNow() + 6) + 'px';
}
function openMusicPanel(){ mFrView = phView = false; mSel = null; showPanel('musicPanel', true); mPlace(); drawMusic(); ghLoad(); const on = $('mList').querySelector('.on'); if (on) on.scrollIntoView({ block: 'nearest' }); }
addEventListener('resize', () => { if ($('musicPanel').classList.contains('show')) mPlace(); });
document.addEventListener('click', e => { if ($('musicPanel').classList.contains('show') && e.target.isConnected && !e.target.closest('#musicPanel,#mbar,#mFiles,.pmenu')) showPanel('musicPanel', false); });   // 바깥을 누르면 닫혀요 (164번: 대화방 ＋ 메뉴에서 연 바로 그 누름에 닫혀서 창이 안 뜨던 것)
/* 실버 모드에서도 같은 플레이어 (윗줄과 큰 버튼 사이) */
function mbHome(sv){
  const to = $(sv ? 'silver' : 'app'), b = $('mbar'), p = $('musicPanel'); if (b.parentNode === to) return;
  showPanel('musicPanel', false);
  if (mPlayer) { const c = curItem(); if (mOn() && c && c.type === 'yt') M = { ...M, pos: mCurPos(), at: mNow() }; try { mPlayer.destroy(); } catch (e) {} mPlayer = null; $('mYTbox').innerHTML = '<div id="mYT"></div>'; }   // 유튜브 창은 옮기면 끊겨서 새로 만들어요
  to.insertBefore(b, $(sv ? 'svHome' : 'gNote')); to.insertBefore(p, sv ? null : $('videoPanel'));
  if (mOn() && curItem() && curItem().type === 'yt') syncMusic(); drawMusic();
}
/* S ↔ T */
function mModeSet(solo){
  mSolo = solo;
  if (solo) {   // 듣던 노래는 내 폰에서만 이어서
    const c = curItem(); if (c && c.type === 'local' && !mOwn(c)) { M = null; stopAllMusic(); if (listenPc) { listenPc.close(); listenPc = null; } }
    else if (M) M = { ...M, pos: mCurPos(), at: mNow(), by: me.name, bu: realMe.uid };
    syncMusic(); drawMusic();
  } else if (mRoomSt && mRoomSt.playing && !mOn()) applyMusic(mRoomSt);   // 친구가 듣는 중이면 거기로
  else if (mOn()) mSet({ pos: mCurPos(), playing: true });   // 내가 듣던 노래를 친구에게도
  else { M = mRoomSt || M; syncMusic(); drawMusic(); }
}
$('mbST').onclick = () => {
  click();
  if (!mSolo) { mModeSet(true); toast('S · 혼자 듣기'); return; }
  if (typeof S !== 'undefined' && S.on && S.view === 'home') { toast('같이 들을 가족 버튼을 먼저 눌러 주세요'); return; }
  if (homeOn) { pickFriend('누구와 같이 들을까요?', id => { if (Array.isArray(id)) return; openRoom(id); setTimeout(() => { mModeSet(false); toast('T · 같이 듣기'); }, 700); }); return; }
  mModeSet(false); toast('T · 같이 듣기');
};
/* 대화방에서 온 같이 듣기: 내가 혼자 듣는 중이면 끊지 않고 알려만 줘요 */
function roomMusic(st){
  mRoomSt = st && st.list ? st : null;
  if (!mSolo) { applyMusic(st); return; }
  if (!mRoomSt || !mRoomSt.playing) return;
  const c = curItem(), rs = mRoomSt.list[mRoomSt.idx];
  if (c && rs && c.src === rs.src) { mSolo = false; applyMusic(st); return; }   // 홈에 갔다 다시 들어온 것 = 이어서 같이
  if (mRoomSt.by === me.name && mOn()) return;
  if (mOn()) { showBanner(`🎵 ${mRoomSt.by}님이 노래를 틀었어요 · 눌러서 같이 듣기`); bannerAct = () => { mSolo = false; applyMusic(mRoomSt); }; return; }
  mSolo = false; applyMusic(st);
}
function mCurPos(){
  const it = curItem(); if (!it) return 0;
  if (it.type === 'yt') return mPlayer && mPlayer.getCurrentTime ? mPlayer.getCurrentTime() : posNow(M);
  if (it.type === 'local' && !mOwn(it)) return posNow(M);
  return tAudio.currentTime || posNow(M);
}
function mSet(ch){ tgWrite('music', { idx: 0, pos: 0, playing: false, ...M, list: mList(), ...ch, at: mNow(), by: me.name, bu: realMe.uid }); }
function applyMusic(st){
  M = st && st.list ? st : null;
  drawMusic(); frKeep(); syncMusic();
}
function stopAllMusic(){ tAudio.pause(); rAudio.pause(); try { if (mPlayer && mPlayer.pauseVideo) mPlayer.pauseVideo(); } catch (e) {} }
let ghBad = '';
function syncMusic(){
  const it = curItem();
  $('mYTbox').classList.toggle('show', !!(it && it.type === 'yt'));
  hostStream(!!(mShared() && it && it.type === 'local' && it.host === me.uid));
  if (!it || !M.playing) { stopAllMusic(); drawMusic(); return; }
  const at = posNow(M);
  if (it.type !== 'yt') { try { if (mPlayer && mPlayer.pauseVideo) mPlayer.pauseVideo(); } catch (e) {} }
  if (it.type !== 'local' || mOwn(it)) rAudio.pause();
  if (mShared() && it.type === 'local' && it.host === me.uid) { if (it.up === 'done') { const g = LS.get('rp_musgot', {}), k = room + ':' + it.src; if (!g[k]) { g[k] = 1; LS.set('rp_musgot', g); } } else frSend(it); }
  if (it.type === 'mp3' || mOwn(it)) {
    let src;
    if (it.type === 'local') {
      src = localFiles[it.src];
      if (!src) {   // 휴대폰 안 보관함에서 다시 꺼내기
        const want = it.src;
        songBlob(it).then(b => { const c = curItem(); if (!b) { toast('📱 이 노래를 찾을 수 없어요 · 다시 골라 주세요'); return; }
          if (it.ph) { if (phLast && phLast !== want && localFiles[phLast]) { URL.revokeObjectURL(localFiles[phLast]); delete localFiles[phLast]; } phLast = want; }
          localFiles[want] = URL.createObjectURL(b); if (c && c.src === want) syncMusic(); }).catch(() => toast('📱 이 노래는 다시 골라 주세요'));
        return;
      }
    }
    else {
      src = localFiles['gh_' + it.src];
      if (!src && ghBad !== it.src) {   // 폰에 없으면 받아서 저장한 다음 틀어요 (못 받으면 예전처럼 바로 틀기)
        const want = it.src, t = setTimeout(() => toast('⏳ 노래를 받는 중이에요 (처음 한 번만)'), 1200);
        if (!tAudio.paused) tAudio.pause();
        ghSave(want).catch(() => { ghBad = want; }).then(() => { clearTimeout(t); const c = curItem(); if (c && c.src === want) syncMusic(); });
        drawMusic(); return;
      }
      if (!src) src = mUrlOf(it.src);
      const nx = mList()[M.idx + 1]; if (nx && nx.type === 'mp3') setTimeout(() => { if (mOn()) ghSave(nx.src).catch(() => {}); }, 4000);   // 다음 곡도 미리 저장
    }
    const go = () => { if (Math.abs(tAudio.currentTime - at) > 2) { try { tAudio.currentTime = at; } catch (e) {} } mTry(tAudio.play()); };
    if (tAudio.src !== src && !(tAudio.src.startsWith(MEDIA_HOME) && src.endsWith(it.src))) { tAudio.src = src; tAudio.addEventListener('loadedmetadata', go, { once: true }); tAudio.load(); } else go();
  } else if (it.type === 'local') {   // 친구 폰 노래 → 흘려받기
    tAudio.pause(); listenStream(it.host); frTake(it);
  } else {
    tAudio.pause();
    const run = pl => {
      const cur = pl.getVideoData && pl.getVideoData().video_id;
      if (cur !== it.src) pl.loadVideoById(it.src, at);
      else { if (Math.abs(pl.getCurrentTime() - at) > 2) pl.seekTo(at, true); pl.playVideo(); }
      setTimeout(() => { if (mOn() && curItem() && curItem().type === 'yt' && pl.getPlayerState && pl.getPlayerState() !== 1 && pl.getPlayerState() !== 3) mTry(Promise.reject()); }, 2500);
    };
    if (mPlayer) run(mPlayer);
    else makeYT('mYT', st => {
      if (st === 0) mEnded();
      const c = curItem();
      if (st === 1 && c && c.type === 'yt' && !c.title && M.by === me.name) {   // 제목 채우기
        const t = mPlayer.getVideoData().title; if (t) { const l = mList().map(x => ({ ...x })); l[M.idx].title = t; mSet({ list: l, pos: mCurPos(), playing: true }); }
      }
    }).then(pl => { mPlayer = pl; run(pl); }).catch(() => toast('유튜브를 불러오지 못했어요'));
  }
  drawMusic();
}
/* 곡이 끝나면 다음 곡, 마지막 곡이 끝나면 3초 뒤 플레이어가 사라져요 */
let mEndT = 0;
function mEnded(){
  if (!M || M.by !== me.name) return;
  if (M.idx < mList().length - 1) { mSet({ idx: M.idx + 1, pos: 0, playing: true }); return; }
  mSet({ pos: 0, playing: false });
  clearTimeout(mEndT);   // 42번: 노래가 끝나도 플레이어는 그대로 (✕로만 닫기)
}
tAudio.onended = mEnded;
/* 앱을 나갔다 들어오면(또는 새로 열면) 휴대폰이 소리를 막아요 → 다시 틀기 / 화면을 한 번 누르면 다시 나와요 */
let mBlocked = false;
function mTry(p){
  Promise.resolve(p).then(() => { if (mBlocked) { mBlocked = false; drawMusic(); } }).catch(e => {
    if (e && e.name && e.name !== 'NotAllowedError') return;   // 휴대폰이 막은 경우만
    if (!mBlocked) { mBlocked = true; drawMusic(); }
    showBanner('🎵 화면을 한 번 누르면 노래가 다시 나와요'); bannerAct = () => musicResume();
  });
}
function musicResume(){
  if (!M || !M.playing) return;
  mBlocked = false;
  if (actx && actx.state !== 'running') actx.resume().catch(() => {});
  syncMusic();
}
document.addEventListener('pointerdown', () => { if (mBlocked && mOn()) musicResume(); }, true);
document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(musicResume, 400); });
addEventListener('pageshow', e => { if (e.persisted) setTimeout(musicResume, 400); });
const mPlayToggle = () => { click(); clearTimeout(mEndT); if (mOn() && mBlocked) { mBlocked = false; syncMusic(); return; } if (mOn()) mSet({ pos: mCurPos(), playing: false }); else mSet({ idx: M ? M.idx : 0, pos: M ? mCurPos() : 0, playing: true }); };
const mStep = d => { click(); const n = mList().length; mSet({ idx: ((M ? M.idx : (d > 0 ? -1 : 1)) + d + n) % n, pos: 0, playing: true }); };
$('mbPlay').onclick = mPlayToggle;
$('mbNext').onclick = () => mStep(1); $('mbPrev').onclick = () => mStep(-1);
$('mbNext').innerHTML = NEXT_SVG; $('mbPrev').innerHTML = PREV_SVG; $('mbList').innerHTML = LIST_SVG;
$('mbList').onclick = $('mbTitle').onclick = () => { click(); if ($('musicPanel').classList.contains('show')) showPanel('musicPanel', false); else openMusicPanel(); };
$('mbar').addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (!b) return; b.classList.remove('rip'); void b.offsetWidth; b.classList.add('rip'); setTimeout(() => b.classList.remove('rip'), 600); });   // 누르면 퍼지듯
$('mFriend').onclick = () => { click(); mFrView = !mFrView; phView = false; mSel = null; $('mFind').value = ''; drawMusic(); };
$('mFind').oninput = drawMusic;
let mLp = 0, mLpHit = false, mLpY = 0;
const mLpEnd = () => clearTimeout(mLp);
$('mList').addEventListener('pointerdown', e => { const d = e.target.closest('[data-k]'); mLpHit = false; mLpEnd(); if (!d || mSel) return; mLpY = e.clientY;
  const x = mView()[+d.dataset.k]; mLp = setTimeout(() => { if (!x) return; mLpHit = true; mSel = new Set([x.src]); if (navigator.vibrate) navigator.vibrate(30); drawMusic(); }, 550); });
$('mList').addEventListener('pointermove', e => { if (Math.abs(e.clientY - mLpY) > 10) mLpEnd(); });
['pointerup', 'pointercancel', 'pointerleave'].forEach(t => $('mList').addEventListener(t, mLpEnd));
$('mList').addEventListener('contextmenu', e => e.preventDefault());
$('mList').addEventListener('click', e => { e.stopPropagation(); if (mLpHit) { mLpHit = false; return; }
  const d = e.target.closest('[data-k]'), x = d && mView()[+d.dataset.k]; if (!x) return; click();
  if (mSel) { mSel.has(x.src) ? mSel.delete(x.src) : mSel.add(x.src); drawMusic(); return; }
  if (mFrView) { const k = mList().findIndex(y => y.src === x.src); if (k < 0) addSongs([frItem(x)]); else mSet({ idx: k, pos: 0, playing: true }); return; }
  mSet({ idx: +d.dataset.k, pos: 0, playing: true }); });
const frItem = x => x.type === 'local' ? { type: 'local', src: x.src, title: x.title, host: realMe.uid, hostName: realMe.name, ...(x.ph ? { ph: x.ph } : {}) } : { type: x.type, src: x.src, title: x.title };
$('mPickNo').onclick = e => { e.stopPropagation(); click(); mSel = null; phView = false; $('mFind').value = ''; drawMusic(); };
$('mPickAdd').onclick = e => { e.stopPropagation();   // 친구 노래 → 내 노래 목록에
  if (!mSel || !mSel.size) { toast('노래를 골라 주세요'); return; } click();
  const has = new Set(mList().map(x => x.src)), add = mView().filter(x => mSel.has(x.src) && !has.has(x.src)).map(frItem);
  mySongsAdd(add); if (M && add.length) { const l = [...mList(), ...add]; if (mShared()) mSet({ list: l, pos: mCurPos(), playing: M.playing }); else M = { ...M, list: l }; }
  mSel = null; mFrView = phView = false; $('mFind').value = ''; drawMusic(); toast(`🎵 목록에 ${add.length}곡 넣었어요`);
};
const mDrop = src => { if (!frSongs().concat(mySongs()).some(x => x.src === src)) { delete localFiles[src]; idbDel(src).catch(() => {}); } };   // 아무 목록에도 없으면 폰에서 지워요
$('mPickDel').onclick = async e => { e.stopPropagation();
  if (!mSel || !mSel.size) { toast('노래를 골라 주세요'); return; }
  const del = new Set(mSel); let L = mView().filter(x => del.has(x.src)); const loc = L.some(x => x.type === 'local' && !x.ph), ph = L.filter(x => x.ph);
  if (!confirm(`${L.length}곡을 지울까요?\n폰에서 지워집니다.` + (loc ? '\n(파일로 골라 넣은 노래는 음악 폴더의 원래 파일은 남아요)' : ''))) return;
  click();
  if (ph.length) {   // 폰의 원래 파일까지 (안드로이드 10부터는 폰이 한 번 더 물어봐요)
    if (!window.RP_SONGS) { toast('이 노래는 설치형 앱에서 지울 수 있어요'); return; }
    let ok = []; try { ok = await RP_SONGS.remove(ph.map(x => x.ph)); } catch (er) {}
    const no = ph.filter(x => !ok.includes(String(x.ph))); no.forEach(x => del.delete(x.src)); L = L.filter(x => del.has(x.src));
    phList = phList.filter(x => !del.has(x.src));
    if (!L.length) { toast('지우지 않았어요'); return; }
  }
  if (mFrView) LS.set('rp_frsongs', frSongs().filter(x => !del.has(x.src)));
  else {
    const old = mList(), cur = curItem(), l = old.filter(x => !del.has(x.src));
    LS.set('rp_mysongs', mySongs().filter(x => !del.has(x.src)));
    LS.set('rp_mhide', [...new Set([...mHide(), ...L.filter(x => x.src === BGM_FILE || x.src.startsWith('mp3/')).map(x => x.src)])]);
    if (M) {
      const gone = cur && del.has(cur.src), i = gone ? old.slice(0, M.idx).filter(x => !del.has(x.src)).length : l.indexOf(cur), n = { list: l, idx: Math.min(Math.max(0, i), Math.max(0, l.length - 1)), pos: gone ? 0 : mCurPos(), playing: M.playing && !!l.length };
      if (!l.length) { M = null; stopAllMusic(); if (mShared()) FB && FB.D.set(tgRef('music'), null).catch(() => {}); } else mSet(n);
    }
  }
  L.forEach(x => { if (x.type === 'local') mDrop(x.src); else if (x.type === 'mp3') ghDrop(x.src); });
  mSel = phView ? new Set() : null; drawMusic(); toast(`🗑 ${L.length}곡을 지웠어요`);
};
function mySongsAdd(items){
  let keep = [...mySongs(), ...items]; const st = keep.filter(x => !x.ph), out = new Set(st.slice(0, Math.max(0, st.length - MY_SONGS_MAX)).map(x => x.src));   // 폰 노래는 복사하지 않으니 한도 없음
  LS.set('rp_mysongs', keep.filter(x => !out.has(x.src))); out.forEach(k => mDrop(k));
}
function addSongs(items){
  if (!items.length) return;
  const l = [...mList(), ...items];
  mSet({ list: l, idx: l.length - items.length, pos: 0, playing: true });
}
$('mAdd').onclick = () => {
  const id = ytId($('mUrl').value); if (!id) { toast('유튜브 주소를 붙여 넣어 주세요'); return; }
  $('mUrl').value = ''; click(); addSongs([{ type: 'yt', src: id, title: '' }]);
};
$('mYTfind').onclick = () => { click(); window.open('https://m.youtube.com/', '_blank'); toast('노래에서 공유 → 빨간 우체통을 누르거나, 링크 복사 후 여기 붙여 넣으세요'); };
$('mPhone').onclick = async () => { click();
  if (!window.RP_SONGS) { $('mFiles').click(); return; }   // 웹·설치형 22까지는 휴대폰 파일 고르기 창
  try {   // 설치형 23부터: 폰에 있는 노래를 전부 보여 주고 골라 담기
    const L = await RP_SONGS.list();
    phList = L.map(x => { const t = (x.title || x.name || '').replace(/\.[^.]+$/, ''), a = /unknown/i.test(x.artist || '') ? '' : (x.artist || ''); return { type: 'local', src: 'ph_' + x.id, ph: x.id, title: a && !t.includes(a) ? a + ' - ' + t : t, host: realMe.uid, hostName: realMe.name }; });
    phView = true; mFrView = false; mSel = new Set(); $('mFind').value = ''; drawMusic(); $('mList').scrollTop = 0;
  } catch (e) { toast(e && e.code === 'DENIED' ? '폰 설정에서 음악 허용을 켜면 노래가 다 보여요' : '노래를 못 불러와서 파일 고르기로 열어요'); $('mFiles').click(); }
};
$('mFiles').onchange = () => {
  const fs = [...$('mFiles').files]; $('mFiles').value = ''; if (!fs.length) return;
  const items = fs.map(f => { const id = rid(); localFiles[id] = URL.createObjectURL(f); idbPut(id, f).catch(() => {}); return { type: 'local', src: id, title: f.name.replace(/\.[^.]+$/, ''), host: realMe.uid, hostName: realMe.name }; });
  mySongsAdd(items);
  { const s0 = new Set(items.map(x => x.src)), l = [...mList().filter(x => !s0.has(x.src)), ...items]; mFrView = false; mSet({ list: l, idx: l.length - items.length, pos: 0, playing: true }); }
  toast(`📱 ${items.length}곡을 넣었어요` + (mShared() ? ' · 친구 폰으로도 보내요' : ''));
};

/* --- 내 폰 노래를 친구 폰으로 흘려보내기 (저장 안 함 · 파이어베이스는 연결만) --- */
const ICE = { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }] };
const rtcRef = p => FB.D.ref(FB.db, 'giftstory/rooms/' + room + '/rtc/' + p);
let hostOn = false, hostPeers = {}, hostUn = null, streamDest = null;
function waitIce(pc){ return new Promise(ok => { if (pc.iceGatheringState === 'complete') return ok(); const t = setTimeout(ok, 2500); pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); ok(); } }); }); }
function hostStream(on){
  if (!FB || !window.RTCPeerConnection || on === hostOn) return;
  hostOn = on;
  if (!on) { if (hostUn) hostUn(); hostUn = null; Object.values(hostPeers).forEach(pc => pc.close()); hostPeers = {}; return; }
  const c = ac(); if (!c) return;
  if (!streamDest) {   // 내 노래 소리 → 스피커 + 친구에게 보낼 줄
    const src = c.createMediaElementSource(tAudio);
    streamDest = c.createMediaStreamDestination();
    src.connect(c.destination); src.connect(streamDest);
  }
  const reqs = rtcRef(me.uid + '/req');
  hostUn = FB.D.onChildAdded(reqs, async snap => {
    const v = snap.val(), who = snap.key; if (!v || !v.offer || Date.now() - (v.at || 0) > 60000) return;
    try {
      if (hostPeers[who]) hostPeers[who].close();
      const pc = hostPeers[who] = new RTCPeerConnection(ICE);
      streamDest.stream.getTracks().forEach(t => { const sd = pc.addTrack(t, streamDest.stream); try { const p = sd.getParameters(); p.encodings = p.encodings && p.encodings.length ? p.encodings : [{}]; p.encodings[0].maxBitrate = 96000; sd.setParameters(p).catch(() => {}); } catch (x) {} });
      await pc.setRemoteDescription(v.offer);
      await pc.setLocalDescription(await pc.createAnswer());
      await waitIce(pc);
      await FB.D.set(rtcRef(me.uid + '/ans/' + who), { answer: { type: 'answer', sdp: pc.localDescription.sdp }, at: Date.now() });
      FB.D.remove(snap.ref);
    } catch (e) {}
  });
}
let listenPc = null, listenHost = null;
async function listenStream(host){
  if (!FB || !window.RTCPeerConnection) { toast('이 화면에서는 친구 폰 노래를 받을 수 없어요'); return; }
  if (listenPc && listenHost === host && ['connected', 'connecting', 'new'].includes(listenPc.connectionState)) { mTry(rAudio.play()); return; }
  if (listenPc) listenPc.close();
  listenHost = host;
  const pc = listenPc = new RTCPeerConnection(ICE);
  pc.addTransceiver('audio', { direction: 'recvonly' });
  pc.ontrack = e => {   // 넉넉히 모아 두고 틀기 (끊김 줄이기)
    try { if ('jitterBufferTarget' in e.receiver) e.receiver.jitterBufferTarget = 1500; else e.receiver.playoutDelayHint = 1.5; } catch (x) {}
    rAudio.srcObject = e.streams[0] || new MediaStream([e.track]); mTry(rAudio.play()); };
  pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed') toast('친구 폰과 연결이 안 됐어요 (와이파이를 바꿔 보세요)'); };
  try {
    await pc.setLocalDescription(await pc.createOffer());
    await waitIce(pc);
    const ans = rtcRef(host + '/ans/' + me.uid);
    await FB.D.remove(ans); await FB.D.remove(rtcRef(host + '/req/' + me.uid));
    await FB.D.set(rtcRef(host + '/req/' + me.uid), { offer: { type: 'offer', sdp: pc.localDescription.sdp }, at: Date.now() });
    const un = FB.D.onValue(ans, async s => {
      const v = s.val(); if (!v || !v.answer || pc !== listenPc) return;
      un(); try { await pc.setRemoteDescription(v.answer); } catch (e) {}
      FB.D.remove(ans);
    });
    unsub.push(un);
  } catch (e) { toast('친구 폰 노래를 받지 못했어요'); }
}

/* --- 영화 (유튜브 · 스트림이라 저장 안 함) --- */
let V = null, vPlayer = null, vApplyT = 0;
const vApplying = () => { vApplyT = Date.now() + 1500; };
function vSet(ch){ tgWrite('video', { vid: V && V.vid, pos: 0, playing: false, ...ch, at: mNow(), by: me.name, bu: realMe.uid }); }
function applyVideo(st){
  const prev = V; V = st && st.vid ? st : null;
  $('vBy').textContent = V ? `${V.by}님이 ${V.playing ? '틀었어요' : '멈췄어요'}` : '';
  $('vEmpty').style.display = V ? 'none' : '';
  if (V && V.playing && V.by !== me.name && !$('videoPanel').classList.contains('show') && (!prev || prev.vid !== V.vid || !prev.playing)) {
    if (!homeOn && !S.on && !$('writer').classList.contains('show')) { showPanel('musicPanel', false); showPanel('videoPanel', true); toast(`🎬 ${V.by}님이 영상을 틀었어요`); }   // 24번: 친구 화면에도 바로 열려요
    else { showBanner(`🎬 ${V.by}님이 영상을 틀었어요 · 눌러서 같이 보기`); bannerAct = () => { showPanel('musicPanel', false); showPanel('videoPanel', true); syncVideo(); }; }
  }
  if ($('videoPanel').classList.contains('show')) syncVideo();
}
function syncVideo(){
  tgVideoOn = true;
  $('vEmpty').style.display = V ? 'none' : '';
  if (!V) { if (vPlayer && vPlayer.stopVideo) { vApplying(); vPlayer.stopVideo(); } return; }
  const at = posNow(V);
  if (V.playing) stopAllMusic();   // 영화 볼 땐 노래 쉬기
  const run = pl => {
    vApplying();
    const cur = pl.getVideoData && pl.getVideoData().video_id;
    if (cur !== V.vid) { vApplyT = Date.now() + 5000; V.playing ? pl.loadVideoById(V.vid, at) : pl.cueVideoById(V.vid, at); }
    else { if (Math.abs(pl.getCurrentTime() - at) > 2) pl.seekTo(at, true); V.playing ? pl.playVideo() : pl.pauseVideo(); }
    /* 24번: 폰이 소리 있는 자동 재생을 막으면 → 소리 끄고 틀고 '소리 켜기' 버튼 */
    if (V.playing) setTimeout(() => {
      try { if (!V || !V.playing || pl.getPlayerState() === 1) return; vApplying(); pl.mute(); pl.playVideo(); $('vSound').style.display = 'block'; } catch (e) {}
    }, 2500);
  };
  if (vPlayer) run(vPlayer);
  else makeYT('vYT', st => {
    if (Date.now() < vApplyT || !V) return;   // 내가 맞춘 건 다시 보내지 않음
    if (st === 1) vSet({ vid: V.vid, pos: vPlayer.getCurrentTime(), playing: true });
    if (st === 2) vSet({ vid: V.vid, pos: vPlayer.getCurrentTime(), playing: false });
  }).then(pl => { vPlayer = pl; run(pl); }).catch(() => toast('유튜브를 불러오지 못했어요'));
}
/* 영화 보면서 대화: 최근 글만 작게 */
function drawVChat(){
  if (!document.body.classList.contains('watch')) return;
  const box = $('vChat'), list = sorted().filter(m => m.type !== 'letter').slice(-6);
  box.innerHTML = list.map(m => `<div class="${isMine(m) ? 'me' : ''}"><b>${esc(isMine(m) ? '나' : m.name)}</b> ${esc(m.text)}</div>`).join('');
  box.scrollTop = box.scrollHeight;
}
$('vGo').onclick = () => {
  const q = $('vUrl').value.trim(), id = ytId(q);
  if (!id) { if (q) vGoYT(q); else toast('유튜브 주소를 붙여 넣어 주세요'); return; }
  $('vUrl').value = ''; click();
  vSet({ vid: id, pos: 0, playing: true });
};
$('vSound').onclick = () => { click(); try { vPlayer.unMute(); vPlayer.setVolume(100); vPlayer.playVideo(); } catch (e) {} $('vSound').style.display = 'none'; };
$('vFind').onclick = () => { click(); const q = $('vUrl').value.trim(); vGoYT(q && !ytId(q) ? q : ''); };
/* 유튜브에서 영상 고르기 → 돌아오면 그 영상을 같이 보기에 바로 넣어요 */
function vGoYT(q){
  LS.set('rp_vwant', Date.now());
  window.open('https://m.youtube.com/' + (q ? 'results?search_query=' + encodeURIComponent(q) : ''), '_blank');
  toast('영상에서 공유 → 링크 복사 → 빨간 우체통으로 돌아오세요');
}
const vWanted = () => Date.now() - LS.get('rp_vwant', 0) < 20 * 60000;
function vTakeClip(){
  if (!vWanted() || !navigator.clipboard || !navigator.clipboard.readText) return;
  navigator.clipboard.readText().then(t => {
    const id = ytId(t || ''); if (!id || (V && V.vid === id)) return;
    LS.set('rp_vwant', 0);
    showPanel('musicPanel', false); showPanel('videoPanel', true);
    vSet({ vid: id, pos: 0, playing: true }); toast('🎬 복사한 영상을 같이 보기로 틀었어요');
  }).catch(() => { $('vUrl').placeholder = '여기를 길게 눌러 붙여 넣기 → 틀기'; });
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(vTakeClip, 600); });
$('vEnd').onclick = () => { click(); tgWrite('video', null); showPanel('videoPanel', false); tgVideoOn = false; };

/* 방이 바뀌면 같이 듣기·보기도 그 방 것으로 */
function tgListen(){
  vSolo = false;
  if (call && call.room !== room) endCall(true);
  mRoomSt = null; V = null;
  if (!(mSolo && M)) { mSolo = true; M = null; mBlocked = false; stopAllMusic(); }   // 144번: 혼자 듣던 노래는 방을 옮겨도 그대로
  hostStream(false); if (listenPc) { listenPc.close(); listenPc = null; }
  if (vPlayer && vPlayer.stopVideo) { vApplying(); vPlayer.stopVideo(); }
  showPanel('musicPanel', false); showPanel('videoPanel', false); tgVideoOn = false;
  drawMusic(); applyVideo(null);
  if (!FB) return; tOffGet();
  unsub.push(FB.D.onValue(tgRef('music'), s => roomMusic(s.val())));
  unsub.push(FB.D.onValue(tgRef('video'), s => applyVideo(s.val())));
  unsub.push(watchCall(room));
}
/* 유튜브 앱에서 공유 → 빨간 우체통 으로 들어온 노래 */
const sharedYT = (() => { const q = new URLSearchParams(location.search); return ytId(q.get('url') || '') || ytId(q.get('text') || '') || ytId(q.get('title') || ''); })();
function takeShared(){
  if (!sharedYT) return;
  setTimeout(() => {
    if (vWanted()) {   // '영화 같이 보기'에서 유튜브로 갔다가 공유한 영상
      LS.set('rp_vwant', 0); showPanel('musicPanel', false); showPanel('videoPanel', true);
      vSet({ vid: sharedYT, pos: 0, playing: true }); toast('🎬 유튜브 영상을 같이 보기로 틀었어요'); return;
    }
    addSongs([{ type: 'yt', src: sharedYT, title: '' }]); toast('🎵 유튜브 노래를 같이 듣기에 넣었어요');
  }, 2500);
}
drawMusic(); setTimeout(ghLoad, 3000);
