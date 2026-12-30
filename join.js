/* 빨간 우체통 join.js - 168번: 처음 화면
   · 동의 → 구글 로그인 / 아이디로 가입 → 허용 안내(배터리 → 알림, 하나씩) → 홈
   · 아이디 가입·로그인·비밀번호 찾기는 서버(index.js idAccount)가 해요
   · 허용을 안 한 사람에게는 대화방에서 나올 때 한두 번 다시 물어봐요 (alAsk) */
const ID_FN = 'https://asia-northeast3-giftwav-9ab6b.cloudfunctions.net/idAccount';
async function idCall(body){
  const c = new AbortController(), t = setTimeout(() => c.abort(), 25000);
  try {
    const r = await fetch(ID_FN, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: c.signal });
    if (r.status === 404 || r.status === 403) return { error: 'off' };   // 서버를 아직 안 올렸어요
    return await r.json();
  } catch (e) { return { error: 'net' }; } finally { clearTimeout(t); }
}
const ID_ERR = { id: '아이디는 영어나 숫자로 4글자 이상 적어 주세요', dup: '이미 쓰고 있는 아이디예요', pw: '비밀번호는 8글자 이상 적어 주세요', mail: '이메일 주소를 다시 봐 주세요', mailDup: '이미 가입한 이메일이에요 · 로그인해 주세요', name: '닉네임을 적어 주세요',
  wrong: '아이디나 비밀번호가 달라요', many: '여러 번 틀려서 잠깐 막혔어요 · 조금 뒤에 다시 해 주세요', off: '아이디 가입은 준비 중이에요 · 구글 계정으로 로그인해 주세요', net: '인터넷 연결을 확인하고 다시 눌러 주세요' };
const idErr = c => ID_ERR[c] || '잠시 뒤에 다시 해 주세요';

/* ---------- 화면 바꾸기 ---------- */
let frNow = '', frDone_ = false;
const frEl = k => document.querySelector(`#nameOv [data-fr="${k}"]`);
const FR_BACK = { join: 'login', idin: 'join', find: 'join' };
let frFrom = '';   // 비밀번호 찾기를 어느 화면에서 눌렀는지
function frShow(k){
  if (k === 'find') frFrom = frNow;
  document.querySelectorAll('#nameOv .fr').forEach(e => e.classList.toggle('on', e.dataset.fr === k));
  frNow = k; frEl(k).scrollTop = 0; $('frDocOv').classList.remove('on');
  if (k === 'login') loginPrep().then(() => { if (LS.get('rp_login_wait', 0)) loginReturn(); }).catch(() => {});   // 로그인 미리 준비
}
/* 앞으로 갈 때 뒤로 가기 칸을 하나 쌓아요 (설치형은 앱이 rpBack으로 직접 불러요) */
function frPush(){ if (!window.RP_NATIVE && !started) try { history.pushState({ ns: 1 }, ''); } catch (e) {} }
function nsBack(){   // true = 한 단계 뒤로 갔어요
  if ($('lgWait').classList.contains('on')) return true;
  if ($('frDocOv').classList.contains('on')) { $('frDocOv').classList.remove('on'); return true; }
  const b = frNow === 'find' && frFrom ? frFrom : FR_BACK[frNow];
  if (!b) return frNow === 'allow';   // 허용 안내에서는 그대로
  frShow(b); return true;
}
const frBackTap = () => { click(); if (!window.RP_NATIVE && !started && history.state && history.state.ns) history.back(); else nsBack(); };
document.querySelectorAll('#nameOv .frBack').forEach(b => b.onclick = frBackTap);
document.querySelectorAll('#nameOv [data-frgo]').forEach(b => b.onclick = () => { click(); frPush(); frShow(b.dataset.frgo); });

let lgT = 0;
function lgShow(on){ $('lgWait').classList.toggle('on', !!on); clearTimeout(lgT); if (on) lgT = setTimeout(() => lgShow(false), 90000); }

function nameScreen(){
  const sv = svInv && !started;
  frShow(LS.get('rp_allow', 0) && me.name ? 'allow' : !LS.get('rp_agree', 0) ? 'agree' : sv ? 'nick' : 'login');
  $('nameIn').value = me.name || ''; $('nameIn').placeholder = sv ? '예) 순자' : '예) 영민';
  if (sv) frEl('nick').querySelector('h2').textContent = '어르신 이름을 적어 주세요';
  showOv('nameOv');
}
/* 151번: 인증만 하고 나갔다 다시 들어오면 인증을 풀고 처음부터 */
async function nsReset(){
  window.rpFresh = 1;   // 푸는 동안 설치형 앱이 예전 인증을 되살리지 않게
  LS.set('rp_auth', null); LS.set('rp_owner', null); accReset();
  try {
    if (urlQ.get('state') === 'rpk') return;   // 지금 카카오에서 막 돌아온 길이면 새 인증이 덮어써요
    if (window.rpNativeKakaoLogout) rpNativeKakaoLogout();
    const { A, auth } = await loginPrep();
    if (auth.authStateReady) await auth.authStateReady();
    if (auth.currentUser && !auth.currentUser.isAnonymous && !LS.get('rp_auth', null)) await A.signOut(auth);
  } catch (e) {} finally { window.rpFresh = 0; }
}

/* ---------- ① 동의 ---------- */
const AG = document.querySelectorAll('#nameOv [data-ag]'), ckOn = b => b.getAttribute('aria-checked') === 'true', ckSet = (b, on) => b.setAttribute('aria-checked', on ? 'true' : 'false');
function agDraw(){ const all = [...AG].every(ckOn); ckSet($('agAll'), all); $('agGo').disabled = !all; }
$('agAll').onclick = () => { click(); const on = !ckOn($('agAll')); AG.forEach(b => ckSet(b, on)); agDraw(); };
AG.forEach(b => b.onclick = () => { click(); ckSet(b, !ckOn(b)); agDraw(); });
$('agGo').onclick = () => { click(); LS.set('rp_agree', Date.now()); frShow(svInv && !started ? 'nick' : 'login'); };
document.querySelectorAll('#nameOv [data-doc]').forEach(b => b.onclick = () => { click(); $('frDocOv').querySelector('iframe').src = b.dataset.doc + '?v=' + APP_VER; $('frDocOv').classList.add('on'); frPush(); });

/* ---------- ② 로그인 · 아이디로 가입 ---------- */
$('lgGoogle').onclick = () => {
  click(); if (LG) { googleLogin(); return; }
  lgShow(true); loginPrep().then(googleLogin).catch(() => { lgShow(false); toast('인터넷 연결을 확인해 주세요'); });
};
$('lgJoin').onclick = () => { click(); frPush(); frShow('join'); };

let jnFree = '', jnBad = '', jnT = 0;   // 써도 되는 아이디 · 이미 있는 아이디
const jnIdV = () => $('jnId').value.trim().toLowerCase(), jnIdOk = s => /^[a-z0-9_]{4,20}$/.test(s), jnMailOk = s => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
const frMsg = (id, t, ok) => { const e = $(id); e.textContent = t || ''; e.classList.toggle('fine', !!ok); };
const jnHint = '비밀번호를 잊었을 때 이 메일로 찾아 드려요';
function jnDraw(){
  const id = jnIdV(), p = $('jnPw').value;
  $('jnGo').disabled = !(jnIdOk(id) && id !== jnBad && p.length >= 8 && $('jnPw2').value === p && $('jnName').value.trim() && jnMailOk($('jnMail').value.trim()));
}
async function jnCheck(){   // 아이디 칸에서 나오면 바로 확인
  const id = jnIdV(); if (!id) { frMsg('jnIdMsg', ''); return; }
  if (!jnIdOk(id)) { frMsg('jnIdMsg', ID_ERR.id); return; }
  if (id === jnFree || id === jnBad) return;
  frMsg('jnIdMsg', '확인하는 중…', true);
  const j = await idCall({ do: 'check', id }); if (id !== jnIdV()) return;
  if (j.free) { jnFree = id; frMsg('jnIdMsg', '쓸 수 있는 아이디예요', true); }
  else if (j.free === false) { jnBad = id; frMsg('jnIdMsg', ID_ERR.dup); }
  else frMsg('jnIdMsg', idErr(j.error));
  jnDraw();
}
$('jnId').addEventListener('input', () => { frMsg('jnIdMsg', ''); clearTimeout(jnT); if (jnIdOk(jnIdV())) jnT = setTimeout(jnCheck, 1200); });
$('jnId').addEventListener('blur', () => { clearTimeout(jnT); jnCheck(); });
$('jnPw').addEventListener('blur', () => frMsg('jnPwMsg', $('jnPw').value && $('jnPw').value.length < 8 ? ID_ERR.pw : ''));
['jnPw', 'jnPw2'].forEach(i => $(i).addEventListener('input', () => { if ($('jnPw').value.length >= 8) frMsg('jnPwMsg', ''); const a = $('jnPw').value, b = $('jnPw2').value; frMsg('jnPw2Msg', b && (b.length >= a.length || !a.startsWith(b)) && a !== b ? '비밀번호가 서로 달라요' : ''); }));
$('jnMail').addEventListener('blur', () => { const v = $('jnMail').value.trim(), bad = v && !jnMailOk(v); frMsg('jnMailMsg', bad ? ID_ERR.mail : jnHint, !bad); });
frMsg('jnMailMsg', jnHint, true);
frEl('join').addEventListener('input', jnDraw);
$('jnSv').onclick = () => { click(); ckSet($('jnSv'), !ckOn($('jnSv'))); };
/* 엔터 = 다음 칸으로, 마지막 칸이면 다음 버튼 */
document.querySelectorAll('#nameOv form.fr').forEach(f => f.addEventListener('keydown', e => {
  if (e.key !== 'Enter' || e.target.tagName !== 'INPUT') return;
  const a = [...f.querySelectorAll('input')], n = a[a.indexOf(e.target) + 1]; if (n) { e.preventDefault(); n.focus(); }
}));
const frBlur = () => { try { document.activeElement.blur(); } catch (e) {} };
let idBusy = false;
async function idGo(body, onErr){   // 가입·로그인 → 파이어베이스 로그인 → 다음 화면
  if (idBusy) return; idBusy = true; frBlur(); lgShow(true); window.rpFresh = 1;   // 설치형 앱이 끼어들지 않게
  try {
    const j = await idCall(body);
    if (!j.token) { lgShow(false); onErr(j.error || ''); return; }
    await fbInit(); const A = await authModule(), r = await A.signInWithCustomToken(A.getAuth(FB.app), j.token);
    if (body.do === 'join') { const sv = ckOn($('jnSv')); LS.set('rp_silver_on', sv ? 1 : 0); LS.set('rp_sv_fixed', sv ? 1 : 0); }   // 체크했으면 바로 실버톡
    await afterLogin({ uid: r.user.uid, displayName: j.name || body.name || '' }, 'id');
    const au = LS.get('rp_auth', null); if (au) { au.lid = body.id; LS.set('rp_auth', au); }
    ['jnPw', 'jnPw2', 'inPw'].forEach(i => { $(i).value = ''; });
  } catch (e) { onErr('net'); } finally { idBusy = false; window.rpFresh = 0; lgShow(false); }
}
frEl('join').onsubmit = e => {
  e.preventDefault(); if ($('jnGo').disabled) return; click();
  const id = jnIdV();
  idGo({ do: 'join', id, pw: $('jnPw').value, name: $('jnName').value.trim(), mail: $('jnMail').value.trim() }, c => {
    if (c === 'dup') { jnBad = id; jnFree = ''; frMsg('jnIdMsg', ID_ERR.dup); $('jnId').scrollIntoView({ block: 'center' }); }
    else if (c === 'mail' || c === 'mailDup') frMsg('jnMailMsg', ID_ERR[c]);
    else toast(idErr(c));
    jnDraw();
  });
};
frEl('idin').addEventListener('input', () => { frMsg('inMsg', ''); $('inGo').disabled = !($('inId').value.trim() && $('inPw').value); });
frEl('idin').onsubmit = e => { e.preventDefault(); if ($('inGo').disabled) return; click(); idGo({ do: 'login', id: $('inId').value.trim().toLowerCase(), pw: $('inPw').value }, c => frMsg('inMsg', idErr(c))); };
frEl('find').addEventListener('input', () => { frMsg('fdMsg', ''); $('fdGo').disabled = !$('fdId').value.trim(); });
frEl('find').onsubmit = async e => {
  e.preventDefault(); if ($('fdGo').disabled) return; click(); frBlur(); $('fdGo').disabled = true; frMsg('fdMsg', '메일을 보내는 중이에요…', true);
  const j = await idCall({ do: 'reset', id: $('fdId').value.trim() });
  if (j.ok) frMsg('fdMsg', '메일을 보냈어요 · 가입한 이메일을 열어 비밀번호를 새로 정한 다음 로그인해 주세요', true);
  else { frMsg('fdMsg', idErr(j.error)); $('fdGo').disabled = false; }
};

/* ---------- 로그인이 끝나면 (login.js afterLogin) ---------- */
async function frLogged(){
  const au = LS.get('rp_auth', null) || {}, n = String(au.main || me.name || au.name || '').trim().slice(0, 12);   // 예전 닉네임 먼저
  if (!n) { frShow('nick'); return; }   // 이름을 못 받았을 때만 물어봐요
  await frNamed(n);
}
async function frNamed(n){
  me.name = n; saveMe();
  if (LS.get('rp_auth', null)) welcomeLetter();
  LS.set('rp_allow', 1);
  if (await alNeed()) frShow('allow'); else frEnd();
}
frEl('nick').onsubmit = e => {
  e.preventDefault(); const n = $('nameIn').value.trim(); if (!n) { toast('닉네임을 적어 주세요'); $('nameIn').focus(); return; }
  click(); frBlur(); if (svInv && !started) LS.set('rp_silver_on', 1); frNamed(n);
};
function frEnd(){
  LS.set('rp_allow', 0); LS.set('rp_noti_asked', 1); LS.set('rp_inst_ask', 0); LS.set('rp_setup_done', 1);
  if (started) { location.reload(); return; }
  hideOv('nameOv'); start();
}

/* ---------- ③ 허용 안내: 배터리 창 → (누른 다음) 알림 창 → 홈 ---------- */
const nsCanInst = () => !isIOS && ('BeforeInstallPromptEvent' in window) && !isStandalone() && !LS.get('rp_installed', 0);
const notiOk = () => !('Notification' in window) || Notification.permission === 'granted';
async function alNeed(){ return window.RP_NATIVE ? !notiOk() || !(await rpNativeBatteryOk()) : (nsCanInst() && !!installEv) || ('Notification' in window && Notification.permission === 'default'); }
async function nsInstall(){   // 웹(크롬)으로 온 사람: 앱 설치 창
  if (!nsCanInst() || !installEv) return;
  const ev = installEv; installEv = null; ev.prompt();
  try { if ((await ev.userChoice).outcome === 'accepted') LS.set('rp_installed', 1); } catch (e) {}
}
function nsBatt(){   // 배터리 창을 띄우고, 허용이든 거부든 누르고 돌아올 때까지 기다려요
  return new Promise(ok => {
    let left = !document.hasFocus(), t0 = Date.now(); const bl = () => { left = true; };
    addEventListener('blur', bl); rpNativeBattery();
    const iv = setInterval(async () => {
      const f = document.hasFocus() && !document.hidden, dt = Date.now() - t0;
      if (!f) left = true;
      if ((f && left && dt > 900) || (!left && dt > 10000) || dt > 90000 || await rpNativeBatteryOk()) { clearInterval(iv); removeEventListener('blur', bl); ok(); }
    }, 300);
  });
}
async function alRun(){   // 한 번에 하나씩: 배터리 → 알림
  rpNativePerms._on = 1; LS.set('rp_batt107', 1);   // 같은 창이 홈에서 또 뜨지 않게
  try { if (!(await rpNativeBatteryOk())) { await nsBatt(); await new Promise(r => setTimeout(r, 500)); } if (await rpNativeBatteryOk()) LS.set('rp_batt52', 1); } catch (e) {}
  if (notiOk()) { setupPush(false); return true; }
  try { if (await Notification.requestPermission() === 'granted') { setupPush(true); return true; } } catch (e) {}
  return false;
}
let alBusy = false;
$('alGo').onclick = async () => {
  if (alBusy) return; alBusy = true; click(); $('alGo').disabled = true; try { dingdong(); } catch (e) {}
  try { if (window.RP_NATIVE) await alRun(); else { await nsInstall(); if ('Notification' in window && Notification.permission === 'default') await setupPush(true); } } catch (e) {}
  alBusy = false; $('alGo').disabled = false; frEnd();
};

/* ---------- 허용을 안 한 사람: 대화방에서 나올 때 다시 (모두 두 번까지 · 하루에 한 번 · 이미 허용했으면 안 떠요) ---------- */
const inRoom = () => started && (S.on ? S.view === 'chat' : !homeOn && !isSelf(room));
let alIn = false, alT = 0;
setInterval(() => { const n = inRoom(); if (alIn && !n) { clearTimeout(alT); alT = setTimeout(alAsk, 700); } alIn = n; }, 500);
async function alAsk(){
  const A = LS.get('rp_al_ask', { n: 0, at: 0 });
  if (!window.RP_NATIVE || A.n >= 2 || Date.now() - A.at < 864e5 / 2 || document.hidden || inRoom() || call || anyOv()) return;
  const b = !(await rpNativeBatteryOk()), n = !notiOk(); if (!b && !n) return;
  LS.set('rp_al_ask', { n: A.n + 1, at: Date.now() });
  $('alTx').textContent = b && n ? '배터리와 알림을 허용하셔야 화면이 꺼져 있어도 메시지가 와요' : b ? '배터리를 허용하셔야 화면이 꺼져 있어도 메시지가 와요' : '알림을 허용하셔야 메시지가 온 걸 알려 드려요';
  showOv('alOv'); syncLayer();
}
$('alNo').onclick = () => { click(); hideOv('alOv'); };
$('alYes').onclick = async () => { click(); hideOv('alOv'); if (!(await alRun())) toast('알림은 폰 설정 → 애플리케이션 → 빨간 우체통 → 알림에서 켤 수 있어요'); };
