/* 빨간 우체통 login.js - 116번: 로그인·계정·닉네임 코드만 따로 뺀 파일
   · 구글·카카오 로그인 뒤 처리(afterLogin) · 계정 방 목록 맞추기(syncAccount)
   · 로그아웃·탈퇴 정리(accReset·pushDrop·wipeAll) · 닉네임 바꾸면 모든 방에 반영(renameAll)
   · 이 파일은 index보다 먼저 읽혀요 (함수만 있어요) */

function renameAll(){
  if (!FB || me !== realMe || !me.name) return;
  getRooms().forEach(x => {
    needKey(x.id);
    const mem = roomMembers[x.id] || {};
    const uids = realMe.ids.filter(u => u === realMe.uid || (mem[u] && mem[u].name !== me.name));   // 다른 폰에서 쓰던 내 번호도
    uids.forEach(u => FB.D.update(FB.D.ref(FB.db, 'giftstory/rooms/' + x.id + '/members/' + u), { name: me.name, at: Date.now(), lg: LS.get('rp_auth', null) ? 1 : 0, au: authUid || null }).catch(() => {}));   // 153번: 로그인 번호도 같이 (이름만 적으면 친구 폰이 새로 들어온 줄 알아요)
    /* 115번: 이 계정이 예전에(다른 설치·예전 닉네임) 남긴 방 사람 자리는 지워요 → 상대 화면에 예전 닉네임·숫자 3·4·5가 안 남아요 */
    const ol = LS.get('rp_olduids', []);   // 136번: 로그아웃 뒤 이 폰이 잠깐 쓰던 번호(예전 닉네임)도 같이 지워요 → 한 사람·새 닉네임 하나로
    if (authUid) FB.D.get(FB.D.ref(FB.db, 'giftstory/rooms/' + x.id + '/members')).then(sn => {
      Object.entries(sn.val() || {}).forEach(([u, v]) => { if (u !== realMe.uid && v && (v.au === authUid || ol.includes(u))) FB.D.remove(FB.D.ref(FB.db, 'giftstory/rooms/' + x.id + '/members/' + u)).catch(() => {}); });
    }).catch(() => {});
  });
  LS.set('rp_name_synced', me.name);
  const au = LS.get('rp_auth', null);   // 31번: 바뀐 이름을 구글 계정에도
  if (au) FB.D.update(FB.D.ref(FB.db, 'giftstory/users/' + au.uid + '/main'), { name: me.name, at: Date.now() }).catch(() => {});
}

/* ----- 구글 로그인: 어느 기기에서나 같은 방 목록 ----- */
let AU = null;
/* 66번: 🎮 게임 점수 - 처음 로그인(가입)하면 500점 · 초대 링크로 들어온 친구가 가입하면 초대한 사람에게 500점 · 점수를 다시 받는 방법은 친구 초대뿐 */
const PT_START = 500, PT_INVITE = 500;
async function ptInit(uid){
  if (!FB || !uid || ptInit.done === uid) return; ptInit.done = uid;
  const { D, db } = FB, r = D.ref(db, 'giftstory/points/' + uid), iv = LS.get('rp_inviter', '');
  try {
    let made = false;
    await D.runTransaction(r, v => { if (v) { made = false; return; } made = true; return { p: PT_START, name: me.name || '', at: Date.now(), by: iv && iv !== uid ? iv : null }; });
    if (made) {
      toast('🎁 가입 선물 ⭐ ' + PT_START + '이 들어왔어요 (게임에 써요)');
      if (iv && iv !== uid) D.runTransaction(D.ref(db, 'giftstory/points/' + iv + '/p'), v => (typeof v === 'number' ? v : 0) + PT_INVITE).catch(() => {});
    } else if (me.name) D.update(r, { name: me.name }).catch(() => {});   // 랭킹에 보이는 이름
  } catch (e) { ptInit.done = null; }
}
/* 73번: 로그인할 때마다 (처음 · 로그아웃했다가 다시) 빨간 우체통이 보내는 환영 편지 한 통 */
const WELCOME_BODY = '빨간 우체통에 오신 걸 환영합니다.\n누구나 쉽게,\n말로 문자하고 말로 편지 쓰고,\n소리로 들을 수 있어요.\n빨간 우체통 친구는 물론,\n카톡 친구나 문자 친구에게도\n편지를 보낼 수 있어요.\n오늘은 소중한 분께\n따뜻한 마음의 편지 한 통\n보내 보세요.';   // 125번: 출시용 첫 편지 (끝에 '누구에게 편지 쓸까요?' + 아이콘 3개)
function welcomeLetter(){
  const to = me.name || '친구';
  const m = { id: 'welcome_' + rid(), self: true, welcome: true, from: 'redpost', name: T('빨간 우체통'), type: 'letter', at: Date.now(), read: false,
    letter: { to, toUid: null, fromName: T('빨간 우체통'), body: T(WELCOME_BODY), paper: 'tulip', font: 'gaegu_w', stickers: ['🌷'], align: '' } };
  LS.set('rp_selfletters', [...selfL().filter(x => !x.welcome), m].slice(-60));   // 지난 환영 편지는 빼고 새로 한 통
  try { updateFlag(); if (homeOn) drawHome(); } catch (e) {}
}
async function authModule(){ if (!AU && FB) AU = await import(FB.base + 'firebase-auth.js'); return AU; }
/* 29번: 로그인 창은 버튼을 누른 그 순간에 바로 열어야 해요 (미리 준비해 두기)
   - 준비 없이 누르면 폰이 창을 막고, 다른 주소로 갔다 오는 방식은 처음 설치한 폰에서 로그인이 풀려 처음 화면으로 돌아왔어요 */
let LG = null, lgP = null;
function loginPrep(){
  if (LG) return Promise.resolve(LG);
  if (!lgP) lgP = (async () => {
    await fbInit();
    const A = await authModule(), auth = A.getAuth(FB.app), prov = new A.GoogleAuthProvider();
    prov.setCustomParameters({ prompt: 'select_account' });
    return LG = { A, auth, prov };
  })().catch(e => { lgP = null; throw e; });
  return lgP;
}
function googleLogin(){
  if (!LG) { toast('로그인 준비 중이에요 · 잠깐 뒤 한 번 더 눌러 주세요'); loginPrep().catch(() => toast('인터넷 연결을 확인해 주세요')); return; }
  const { A, auth, prov } = LG;
  A.signInWithPopup(auth, prov).then(res => afterLogin(res.user)).catch(e => {
    const code = (e && e.code) || '';
    if (/popup-blocked/.test(code)) toast('로그인 창이 막혔어요 · 한 번 더 눌러 주세요');
    else if (!/popup-closed|cancelled-popup/.test(code)) toast('로그인이 안 됐어요 ' + (code ? '(' + code + ')' : ''));
  });
}
async function afterLogin(user, kind){
  if (!user) return;
  LS.set('rp_auth', { uid: user.uid, name: user.displayName || '', k: kind || 'google' });   // 48번: 카카오인지 구글인지
  if ($('nameOv').classList.contains('show')) {
    { const o = kind === 'kakao' ? $('nameLogin') : $('nameKakao'), os = o.querySelector('svg'); o.innerHTML = (os ? os.outerHTML : '') + (kind === 'kakao' ? '구글' : '카카오') + ' 인증'; }   // 151번: 다른 쪽 '인증됨' 글씨는 되돌려요
    { const b = kind === 'kakao' ? $('nameKakao') : $('nameLogin'), sv = b.querySelector('svg'); b.innerHTML = (sv ? sv.outerHTML : '') + '✓ ' + (kind === 'kakao' ? '카카오' : '구글') + ' 인증됨'; } nsSilver = false; nsSync(); toast('예전 대화를 찾는 중…');   // 94번
    await syncAccount();   // 31번: 예전 번호·방·이름을 먼저 불러와요 → 원래 이름 그대로
    nameFromLogin(); ptInit(user.uid); welcomeLetter(); return;
  }
  await syncAccount(); toast('✓ 로그인했어요'); drawRooms(); ptInit(user.uid); welcomeLetter();
  const rl = () => { if (document.querySelector('.ov.show:not(#nameOv)')) { setTimeout(rl, 1500); return; } location.reload(); };   // 85번: 안내 창은 확인 누른 뒤에
  if (started) setTimeout(rl, 1200);   // 22번: 새 로그인 번호로 방을 다시 열기
}
async function loginReturn(){   // 페이지 이동 방식으로 로그인하고 돌아왔을 때
  if (!LS.get('rp_login_wait', 0)) return;
  LS.set('rp_login_wait', 0);
  try { const A = await authModule(), r = await A.getRedirectResult(A.getAuth(FB.app)); if (r) await afterLogin(r.user); } catch (e) { toast('로그인이 안 됐어요'); }
}
async function syncAccount(){
  const au = LS.get('rp_auth', null); if (!FB || !au || me !== realMe) return;
  try {
    const A = await authModule(), auth = A.getAuth(FB.app);
    if (auth.authStateReady) await auth.authStateReady();
    if (!auth.currentUser) return;
    const { D, db } = FB, base = 'giftstory/users/' + au.uid;
    {   // 76번: 이 폰에 다른 계정이 쓰던 방·번호가 남아 있으면 먼저 지워요 (새 계정 이름이 예전 방마다 붙던 문제)
      let m0 = null; try { m0 = (await D.get(D.ref(db, base + '/main'))).val(); } catch (e) {}
      const prev = LS.get('rp_owner', null);
      if ((prev && prev !== au.uid) || (!prev && (getRooms().length || realMe.ids.length > 1) && !(m0 && m0.uid && realMe.ids.includes(m0.uid)))) { accReset(); toast('새 계정으로 깨끗하게 시작해요'); }   // 82번: 이 폰 예전 정보가 이 계정 것이 아니면 무조건 지우고 시작
      LS.set('rp_owner', au.uid);
    }
    if (!LS.get('rp_v84', 0)) { realMe.ids = [realMe.uid]; LS.set('rp_v84', 1); }   // 84번: 예전에 섞여 쌓인 번호들 한 번 정리
    const ids = {};   // 84번: 서버의 예전 번호 목록은 더 이상 합치지 않아요 (다른 폰 번호가 섞여 들어오던 원인)
    /* 31번: 이 구글 계정의 대표 번호와 이름 (앱을 지웠다 깔아도, 폰이 두 대여도 같은 사람) */
    try {
      const mr = D.ref(db, base + '/main'), main = (await D.get(mr)).val();
      if (main && main.uid) {
        let mu = main.uid;
        try {   // 84번: 이 대표 번호를 다른 계정이 이미 쓰고 있으면(예전 테스트 때 섞임) 이 계정은 새 번호로
          const ow = (await D.get(D.ref(db, 'giftstory/owners/' + mu))).val();
          if (ow && ow !== au.uid) { mu = rid(); await D.update(mr, { uid: mu }); toast('다른 계정과 섞인 번호를 새로 만들었어요'); }
          await D.set(D.ref(db, 'giftstory/owners/' + mu), au.uid);
        } catch (e) {}
        if (mu !== realMe.uid) {   // 84번: 사람 구분은 계정 대표 번호 하나로만
          const ol = LS.get('rp_olduids', []); if (realMe.uid && !ol.includes(realMe.uid)) { ol.push(realMe.uid); LS.set('rp_olduids', ol.slice(-20)); }   // 136번: 로그아웃 뒤 잠깐 쓰던 번호 기억 → 방에서 지워요
          realMe.uid = mu; realMe.ids = [mu];
        }
        if (main.name) au.main = main.name;
        if (au.name && main.pn && main.pn !== au.name && main.name === main.pn) {   // 83번: 카카오 닉네임을 바꿨으면 예전 이름 대신 새 이름 · 153번: 내가 따로 정한 닉네임은 안 바꿔요
          au.main = au.name;
          if (realMe.name === main.name) { realMe.name = au.name.slice(0, 12); LS.set('rp_me', realMe); LS.set('rp_name_synced', ''); setTimeout(renameAll, 2000); }
        }
        if (au.name && main.pn !== au.name) D.update(mr, { pn: au.name }).catch(() => {});
      } else {
        const nk = (await D.get(D.ref(db, base + '/nick'))).val() || ''; if (nk) au.main = nk;   // 153번: 로그아웃했다 다시 로그인해도 내가 정한 닉네임 그대로
        await D.set(mr, { uid: realMe.uid, name: realMe.name || nk || au.name || '', pn: au.name || '', at: Date.now() }); D.set(D.ref(db, 'giftstory/owners/' + realMe.uid), au.uid).catch(() => {}); }
      if (realMe.name && (!main || main.name !== realMe.name)) D.update(mr, { name: realMe.name, at: Date.now() }).catch(() => {});
      LS.set('rp_auth', au);
    } catch (e) {}
    realMe.ids = [...new Set([realMe.uid, ...realMe.ids, ...Object.keys(ids)])]; LS.set('rp_me', realMe);
    try {   // 84번: 이 계정에서 이미 한 게임 초대 기록도 서버에서 가져와요 (사이트 데이터를 지워도 예전 초대 안 떠요)
      const gs = (await D.get(D.ref(db, base + '/gmSeen'))).val() || {}, m = LS.get('rp_gmSeen', {});
      Object.entries(gs).forEach(([k, v]) => { if ((m[k] || 0) < v) m[k] = v; }); LS.set('rp_gmSeen', m);
    } catch (e) {}
    try {   // 48번: 이 계정으로 썼던 이름들 (방 이름에서 빼려고)
      const nm = LS.get('rp_mynames', []), up = {}, k = n => encodeURIComponent(n).replace(/\./g, '%2E');
      nm.forEach(n => { up[k(n)] = 1; }); if (nm.length) await D.update(D.ref(db, base + '/names'), up);
      Object.keys((await D.get(D.ref(db, base + '/names'))).val() || {}).forEach(x => { const n = decodeURIComponent(x); if (!nm.includes(n)) nm.push(n); });
      LS.set('rp_mynames', nm.slice(-30));
    } catch (e) {}
    try {   // 132번: 서버에서 지운 예전 방(사람도 글도 없음)은 폰 목록에서도 빼요 - 서버를 비웠는데 예전 방 이름이 그대로 나오던 것
      const old = getRooms().filter(x => x.id !== room && !(window.grpPal || {})[x.id] && Date.now() - (x.at || 0) > 864e5);
      const gone = (await Promise.all(old.map(async x => {
        try {
          if ((await D.get(D.ref(db, 'giftstory/rooms/' + x.id + '/members'))).exists()) return null;
          return (await D.get(D.query(D.ref(db, 'giftstory/rooms/' + x.id + '/msgs'), D.limitToLast(1)))).exists() ? null : x.id;
        } catch (e) { return null; }
      }))).filter(Boolean);
      if (gone.length) { LS.set('rp_rooms', getRooms().filter(x => !gone.includes(x.id))); gone.forEach(id => D.remove(D.ref(db, base + '/rooms/' + id)).catch(() => {})); }
    } catch (e) {}
    const local = getRooms(), up = {};
    local.forEach(x => up[x.id] = { title: x.title || '', at: x.at });
    if (local.length) await D.update(D.ref(db, base + '/rooms'), up);
    const remote = (await D.get(D.ref(db, base + '/rooms'))).val() || {};
    getRooms().forEach(x => { if (!local.find(y => y.id === x.id)) local.push(x); });   // 28번: 기다리는 동안 새로 생긴 방도 지우지 않게
    /* 115번: 서버에 남은 방은 내가 그 방 사람일 때만 보여요 (예전 닉네임·예전 방 말풍선이 새로 설치해도 나오던 것) */
    const cand = Object.entries(remote).filter(([id]) => !local.find(x => x.id === id));
    const okIds = await Promise.all(cand.map(async ([id]) => {
      try {
        const mm = (await D.get(D.ref(db, 'giftstory/rooms/' + id + '/members'))).val() || {};
        const mine = Object.entries(mm).some(([u, v]) => v && !v.left && (u === realMe.uid || v.au === au.uid));
        if (!mine) D.remove(D.ref(db, base + '/rooms/' + id)).catch(() => {});   // 내 방이 아니면 계정 방 목록에서도 빼요
        return mine;
      } catch (e) { return false; }
    }));
    cand.forEach(([id, v], i) => { if (okIds[i]) local.push({ id, title: v.title || '', at: v.at || Date.now() }); });
    local.sort((a, b) => b.at - a.at); LS.set('rp_rooms', local);
    render();
    if (me === realMe && me.name) setTimeout(renameAll, 1500);   // 115번: 방 목록을 다 받은 뒤 지금 닉네임으로 모든 방 이름을 다시 맞춰요 (상대 화면의 예전 닉네임 '내부 설치' 고침)
    if ('Notification' in window && Notification.permission === 'granted') setupPush(false);   // 32번: 바뀐 번호로도 알림 등록
  } catch (e) {}
}
/* 76번: 이 폰에 남은 예전 계정 대화 정보를 지우고 새 번호로 (일기·할 일·편지지는 그대로) */
const ACC_KEYS = ['rp_rooms', 'rp_removed', 'rp_removed_k', 'rp_seen', 'rp_pins', 'rp_pinseen', 'rp_pinno', 'rp_pinreset', 'rp_mynames', 'rp_groups', 'rp_grppal', 'rp_room', 'rp_last', 'rp_alias', 'rp_opencnt', 'rp_pairgid', 'rp_req', 'rp_ginv_asked', 'rp_olduids'];
function accReset(){
  const tk = LS.get('rp_tk', '');   // 82번: 이 폰 알림 주소를 예전 계정 번호들에서 떼요 (예전 계정 알림이 이 폰으로 오지 않게)
  const jobs = FB && tk ? realMe.ids.map(u => FB.D.remove(FB.D.ref(FB.db, 'giftstory/tokens/' + u + '/' + tk)).catch(() => {})) : [];
  ACC_KEYS.forEach(k => { try { localStorage.removeItem(k); } catch (e) {} });
  window.grpPal = {};
  try { if ('caches' in window) caches.delete('rp-inbox'); } catch (e) {}   // 106번: 예전 계정 때 온 알림 방 목록도 버려요
  Object.keys(lastMsg).forEach(k => delete lastMsg[k]); Object.keys(unread).forEach(k => delete unread[k]);
  realMe.uid = rid(); realMe.ids = [realMe.uid]; LS.set('rp_me', realMe);
  LS.set('rp_since', Date.now()); LS.set('rp_gmSeen', {});   // 84번: 새 계정은 예전 게임 초대 안 띄움
  return Promise.all(jobs);
}
/* 105번: 로그아웃·탈퇴 때 이 폰 알림 주소를 서버에서 다 떼고, 알림 주소 자체도 버려요 → 예전 계정 방 알림이 와서 말풍선이 되살아나지 않게 */
async function pushDrop(){
  try { await Promise.race([accReset(), new Promise(r => setTimeout(r, 4000))]); } catch (e) {}
  try { if (FB && swReg) { const M = await import(FB.base + 'firebase-messaging.js'); await Promise.race([M.deleteToken(M.getMessaging(FB.app)), new Promise(r => setTimeout(r, 4000))]); } } catch (e) {}
}
/* 101번: 이 폰에 남은 빨간 우체통 정보를 전부 지워요 (로그아웃 · 탈퇴) → 처음 설치한 것처럼 */
async function wipeAll(){
  try { localStorage.clear(); } catch (e) {}
  try { sessionStorage.clear(); } catch (e) {}
  try { if ('caches' in window) for (const k of await caches.keys()) await caches.delete(k); } catch (e) {}
  try { if (indexedDB.databases) for (const d of await indexedDB.databases()) if (d.name) indexedDB.deleteDatabase(d.name); } catch (e) {}
}
function pushRoomUp(r){
  const au = LS.get('rp_auth', null); if (!FB || !au) return;
  FB.D.update(FB.D.ref(FB.db, 'giftstory/users/' + au.uid + '/rooms/' + r.id), { title: r.title || '', at: r.at }).catch(() => {});
}

