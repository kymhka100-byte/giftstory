/* 빨간 우체통 phone.js - 164번: 실버톡 로그인 = 전화번호 문자 인증
   · 이름(말로 또는 손으로) → 확인 → 전화번호 → 확인 → 문자로 온 숫자 → 확인
   · 파이어베이스에서 '전화' 로그인을 아직 안 켰으면 예전처럼 인증 없이 시작해요
   · 인증하면 폰을 바꿔도 같은 번호로 다시 들어올 수 있어요 */
let spStep = 1, spConf = null, spVer = null, spBusy = false;
const spNum = () => { let d = $('spTel').value.replace(/\D/g, ''); if (d.startsWith('82')) d = '0' + d.slice(2).replace(/^0/, ''); return d; };
const spFmt = d => d.replace(/^(\d{3})(\d{3,4})(\d{4})$/, '$1-$2-$3');
function spDraw(msg){
  $('spTitle').textContent = spStep === 1 ? '이름을 알려 주세요' : spStep === 2 ? (spNum() ? '이 번호로 인증할까요?' : '전화번호를 눌러 주세요') : '문자로 온 숫자를 확인해 주세요';
  $('spCodeBox').style.display = spStep === 3 ? '' : 'none';
  ['spName', 'spTel', 'spCode'].forEach((id, i) => $(id).closest('.spF').classList.toggle('now', i + 1 === spStep));
  $('spMsg').textContent = msg || (spStep === 1 ? '마이크를 누르고 말씀하셔도 돼요' : '');
}
function spOpen(){
  spStep = 1; spConf = null; $('spCode').value = ''; $('spSkip').style.display = 'none';
  $('spName').value = $('spName').value || me.name || ''; $('spTel').value = $('spTel').value || me.phone || '';
  $('nsA').style.display = $('nsB').style.display = 'none'; $('nsP').style.display = ''; spDraw();
}
function spEnter(){ $('nameIn').value = $('spName').value.trim(); $('nameOk').onclick(); }   // 이름을 적고 실버 화면으로
const spWait = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no({ code: 'timeout' }), ms))]);
async function spSend(){
  await spWait(loginPrep(), 20000);
  const { A, auth } = LG;
  auth.languageCode = window.rpEn ? 'en' : 'ko';
  if (spVer) { try { spVer.clear(); } catch (e) {} spVer = null; }
  $('spCap').innerHTML = '<div></div>';
  spVer = new A.RecaptchaVerifier(auth, $('spCap').firstChild, { size: 'invisible' });
  spConf = await spWait(A.signInWithPhoneNumber(auth, '+82' + spNum().slice(1), spVer), 90000);
}
async function spCheck(){
  window.rpFresh = 1;   // 설치형 앱이 카카오 로그인으로 잘못 알지 않게
  try {
    const r = await spWait(spConf.confirm($('spCode').value.replace(/\D/g, '')), 30000), n = $('spName').value.trim();
    LS.set('rp_auth', { uid: r.user.uid, name: n, k: 'phone' }); LS.set('rp_sv_fixed', 1);   // 다음에 열어도 실버 화면
    try { await spWait(syncAccount(), 15000); } catch (e) {}
    ptInit(r.user.uid);
  } finally { window.rpFresh = 0; }
  if (started) { me.name = $('spName').value.trim(); saveMe(); LS.set('rp_silver_on', 1); location.reload(); return; }
  spEnter();
}
$('spOk').onclick = async () => {
  if (spBusy) return; click(); try { dictOff(); } catch (e) {}
  if (!$('spName').value.trim()) { spStep = 1; spDraw('이름을 먼저 알려 주세요'); $('spName').focus(); return; }
  if (spStep === 1) { spStep = 2; spDraw(); if (!spNum()) $('spTel').focus(); return; }
  if (!/^01\d{8,9}$/.test(spNum())) { spStep = 2; spDraw('전화번호를 다시 봐 주세요'); $('spTel').focus(); return; }
  if (spStep === 3 && $('spCode').value.replace(/\D/g, '').length !== 6) { spDraw('문자로 온 숫자 6자리를 눌러 주세요'); $('spCode').focus(); return; }
  spBusy = true; $('spOk').classList.add('off');
  try {
    if (spStep === 2) { document.activeElement.blur(); $('spTel').value = spFmt(spNum()); spDraw('문자를 보내는 중이에요…'); await spSend(); spStep = 3; spDraw('문자가 오면 숫자를 넣고 확인을 눌러 주세요'); $('spCode').focus(); }
    else { spDraw('확인하는 중이에요…'); await spCheck(); }
  } catch (e) {
    const c = String((e && e.code) || e);
    if (/operation-not-allowed|configuration-not-found|billing-not-enabled|admin-restricted/.test(c)) { spEnter(); return; }   // 전화 인증을 아직 안 켬 → 예전처럼
    if (/code-expired|session-expired/.test(c)) { spStep = 2; $('spCode').value = ''; }
    spDraw(/invalid-verification-code/.test(c) ? '숫자가 달라요 · 문자를 다시 봐 주세요' : /expired/.test(c) ? '시간이 지났어요 · 확인을 누르면 문자를 다시 보내요' : /invalid-phone/.test(c) ? '전화번호를 다시 봐 주세요' : /too-many|quota/.test(c) ? '문자를 너무 많이 보냈어요 · 나중에 다시 해 주세요' : '인증이 안 됐어요 · 다시 눌러 주세요 (' + c.replace('auth/', '') + ')');
    if (!/invalid-verification-code|expired|invalid-phone/.test(c)) $('spSkip').style.display = 'block';
  } finally { spBusy = false; $('spOk').classList.remove('off'); }
};
$('spTel').addEventListener('input', () => { if (spStep === 3) { spStep = 2; spConf = null; $('spCode').value = ''; } if (spStep === 2) spDraw(); });
$('spSkip').onclick = () => { click(); if ($('spName').value.trim()) spEnter(); };
$('spBack').onclick = () => { click(); try { dictOff(); } catch (e) {} nsPage(false); };
['spName', 'spTel', 'spCode'].forEach(id => $(id).addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); $('spOk').onclick(); } }));
