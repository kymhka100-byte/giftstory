/* 빨간 우체통 lock.js - 97번: 🔒 잠금 (기본 꺼짐 · 지문 먼저, 안 되면 핀 번호 4자리)
   · rp_lock = { h: 핀 번호 해시, bio: 지문 열쇠 번호 } · 처음 한 번 "잠금을 쓸까요?" · ＋ → ⚙ 설정 → 🔒 잠금 */
const lkGet = () => LS.get('rp_lock', null);
const lkB64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf)));
const lkUnB64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
async function lkHash(p){ const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('rp-lock:' + p)); return lkB64(b); }
const lkBioCan = () => !!(window.PublicKeyCredential && navigator.credentials && window.isSecureContext);
async function lkBioMake(){   // 폰의 지문 잠금을 빌려 써요 (지문 정보는 폰 밖으로 안 나가요)
  if (!lkBioCan()) return null;
  try { if (PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable && !(await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable())) return null; } catch (e) {}
  const nm = me.name || '나';
  const c = await navigator.credentials.create({ publicKey: {
    challenge: crypto.getRandomValues(new Uint8Array(32)), rp: { name: '빨간 우체통' },
    user: { id: crypto.getRandomValues(new Uint8Array(16)), name: nm, displayName: nm },
    pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
    authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'discouraged' }, timeout: 60000 } });
  return c ? lkB64(c.rawId) : null;
}
async function lkBioCheck(id){
  const a = await navigator.credentials.get({ publicKey: { challenge: crypto.getRandomValues(new Uint8Array(32)), allowCredentials: [{ type: 'public-key', id: lkUnB64(id), transports: ['internal'] }], userVerification: 'required', timeout: 60000 } });
  return !!a;
}
/* 잠금 화면 · mode: open(열기) · off(끄기 전 확인) · set1 · set2(새 번호 두 번) */
let lkMode = '', lkPin = '', lkFirst = '', lkBad = 0, lkWait = 0, lkHid = 0, lkBusy = false;
function lkDraw(){ document.querySelectorAll('#lkDots i').forEach((d, i) => d.classList.toggle('on', i < lkPin.length)); }
function lkShow(mode, title){
  lkMode = mode; lkPin = ''; lkDraw();
  $('lkT').textContent = title;
  const L = lkGet();
  $('lkBio').classList.toggle('off', !((mode === 'open' || mode === 'off') && L && L.bio && lkBioCan()));
  $('lkX').style.display = mode === 'open' ? 'none' : '';
  $('appLockOv').classList.add('show');
}
function lkHide(){ $('appLockOv').classList.remove('show'); document.documentElement.classList.remove('locked'); lkMode = ''; lkPin = ''; }
function lkLock(){
  const L = lkGet(); if (!L || lkMode === 'open') return;
  document.documentElement.classList.add('locked');
  lkShow('open', '🔒 핀 번호를 눌러 주세요');
  if (L.bio && lkBioCan()) setTimeout(lkBio, 300);   // 지문 먼저
}
async function lkBio(){
  const L = lkGet(); if (!L || !L.bio || lkBusy) return;
  lkBusy = true;
  try { if (await lkBioCheck(L.bio)) { lkPass(); } } catch (e) { $('lkT').textContent = '지문이 안 되면 핀 번호를 눌러 주세요'; }
  lkBusy = false;
}
function lkPass(){
  const m = lkMode; lkBad = 0;
  if (m === 'off') { LS.set('rp_lock', null); lkHide(); toast('🔓 잠금을 껐어요'); return; }
  lkHide();
}
async function lkEnter(){
  const p = lkPin;
  if (lkMode === 'set1') { lkFirst = p; lkPin = ''; lkDraw(); $('lkT').textContent = '한 번 더 눌러 주세요'; lkMode = 'set2'; return; }
  if (lkMode === 'set2') {
    if (p !== lkFirst) { lkShake(); lkMode = 'set1'; lkFirst = ''; $('lkT').textContent = '번호가 달라요 · 새 번호 4자리를 다시 눌러 주세요'; return; }
    const L = { h: await lkHash(p), bio: '' };
    LS.set('rp_lock', L); lkHide();
    if (lkBioCan() && confirm('👆 지문으로도 열까요?\n(지문이 안 되면 핀 번호로 열어요)')) {
      try { const id = await lkBioMake(); if (id) { L.bio = id; LS.set('rp_lock', L); toast('🔒 잠금 켜짐 · 지문 · 핀 번호'); return; } } catch (e) {}
      toast('🔒 잠금 켜짐 · 이 폰은 지문이 안 돼서 핀 번호로 열어요'); return;
    }
    toast('🔒 잠금 켜짐 · 앱을 열 때 핀 번호를 물어요'); return;
  }
  if (Date.now() < lkWait) { lkShake(); $('lkT').textContent = '잠시 뒤에 다시 눌러 주세요'; return; }
  const L = lkGet();
  if (L && L.h === await lkHash(p)) { lkPass(); return; }
  lkShake(); if (++lkBad >= 5) { lkBad = 0; lkWait = Date.now() + 30000; $('lkT').textContent = '5번 틀렸어요 · 30초 뒤에 다시'; return; }
  $('lkT').textContent = '번호가 달라요 · 다시 눌러 주세요';
}
function lkShake(){ lkPin = ''; lkDraw(); const d = $('lkDots'); d.classList.remove('bad'); void d.offsetWidth; d.classList.add('bad'); if (navigator.vibrate) navigator.vibrate(60); }
$('lkPad').addEventListener('click', e => {
  const b = e.target.closest('[data-lk]'); if (!b) return;
  const k = b.dataset.lk; try { click(); } catch (er) {}
  if (k === 'bio') { lkBio(); return; }
  if (k === 'del') { lkPin = lkPin.slice(0, -1); lkDraw(); return; }
  if (lkPin.length >= 4) return;
  lkPin += k; lkDraw();
  if (lkPin.length === 4) setTimeout(lkEnter, 120);
});
$('lkX').onclick = () => { lkHide(); };
/* ＋ → ⚙ 설정 → 🔒 잠금 */
function lkSetting(){
  try { closeMenus(); } catch (e) {}
  if (!lkGet()) { lkShow('set1', '🔒 새 핀 번호 4자리를 눌러 주세요'); return; }
  if (confirm('🔒 잠금이 켜져 있어요.\n잠금을 끌까요?')) lkShow('off', '끄려면 지금 핀 번호를 눌러 주세요');
}
$('tmLock').onclick = lkSetting;
/* 처음 한 번 묻기 (새로 설치한 사람 · 이미 쓰던 사람 모두) - 실버톡은 묻지 않아요 */
let lkCalm = 0;
function lkAsk(){
  if (LS.get('rp_lock_ask', 0) || lkGet()) return;
  /* 164번: 첫 편지를 읽고 '편지 쓰기 / 그냥 채팅하기' 창까지 다 끝난 다음에 (홈에서 3초 쉬고 있을 때) */
  const busy = !started || !me.name || document.hidden || !homeOn || anyOv() || document.querySelector('.ov.show') || $('appLockOv').classList.contains('show') || (typeof S !== 'undefined' && S.on) || selfL().some(x => x.welcome && !x.read);
  if (busy) { lkCalm = 0; setTimeout(lkAsk, 2000); return; }
  if (!lkCalm) { lkCalm = 1; setTimeout(lkAsk, 3000); return; }
  LS.set('rp_lock_ask', 1);
  if (confirm('🔒 앱을 열 때 지문이나 핀 번호로 잠글까요?\n(안 써도 돼요 · 나중에 ＋ → ⚙ 설정 → 🔒 잠금에서 바꿀 수 있어요)')) lkShow('set1', '🔒 새 핀 번호 4자리를 눌러 주세요');
}
/* 앱을 열 때 · 1분 넘게 나갔다 오면 다시 잠금 */
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { lkHid = Date.now(); return; }
  if (lkHid && Date.now() - lkHid > 60000) lkLock();
});
if (lkGet()) lkLock(); else document.documentElement.classList.remove('locked');
setTimeout(lkAsk, 8000);
