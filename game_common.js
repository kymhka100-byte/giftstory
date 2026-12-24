/* 빨간 우체통 game_common.js - 141번: 모든 게임이 같이 쓰는 파일 (가위바위보 · 승부차기 · 뽑기)
   · ✕ 나가기 / 휴대폰 뒤로 가기 = 바로 전 단계 (게임 → 게임 목록 → 홈)
   · 게임하는 중에 나가려고 하면 먼저 물어봐요 (나가면 건 ⭐을 잃어요)
   · 게임하는 동안 화면이 안 꺼져요
   · 앱이 꺼지거나 밖으로 나간 사람을 알려 줘서(gone) 남은 사람끼리 계속해요 */
const GC = {
  room: '',                    // 돌아갈 대화방 (없으면 홈)
  step: () => false,           // 게임 안에서 한 단계 뒤로 갔으면 true
  playing: () => false,        // 지금 나가면 ⭐을 잃는지
  leave: () => null,           // 나갈 때 서버 정리
  stop: () => {}               // 소리 끄기
};
let gcGone = false, gcAskOn = null;

function gcExit(){   // 게임 목록으로
  if (gcGone) return; gcGone = true; gcArm(null);
  try { GC.stop(); } catch (e) {}
  let went = false;
  const go = () => { if (went) return; went = true; location.replace('index.html?gl=1' + (GC.room ? '&room=' + encodeURIComponent(GC.room) : '')); };
  let p = null; try { p = GC.leave(); } catch (e) {}
  Promise.resolve(p).then(go, go); setTimeout(go, 1500);   // 서버에 적힌 다음 이동
}
function gcAsk(yes){
  if (gcAskOn) return;
  const d = gcAskOn = document.createElement('div');
  d.style.cssText = 'position:fixed;inset:0;z-index:200;background:rgba(0,0,0,.8);display:flex;align-items:center;justify-content:center';
  d.innerHTML = '<div style="background:#1b1b22;border-radius:20px;padding:26px 22px;text-align:center;color:#fff;max-width:330px;width:88%"><div style="font-size:23px;font-weight:900;line-height:1.5;margin-bottom:18px">게임하는 중이에요<br><span style="font-size:18px;color:#ffd84a">지금 나가면 건 ⭐을 잃어요</span></div>'
    + '<button data-n style="width:100%;padding:16px;font-size:22px;font-weight:900;border:0;border-radius:14px;background:#ff3b3b;color:#fff">계속 하기</button>'
    + '<button data-y style="width:100%;padding:14px;margin-top:10px;font-size:18px;font-weight:800;border:0;border-radius:14px;background:#333;color:#fff">그래도 나가기</button></div>';
  d.querySelector('[data-n]').onclick = gcAskOff;
  d.querySelector('[data-y]').onclick = () => { gcAskOff(); yes(); };
  document.body.appendChild(d);
}
function gcAskOff(){ if (gcAskOn) gcAskOn.remove(); gcAskOn = null; }
function gcTry(go){ if (GC.playing()) gcAsk(go); else go(); }   // 게임 중이면 물어보고
function gcBack(){
  if (gcGone) return;
  if (gcAskOn) { gcAskOff(); return; }
  if (!GC.step()) gcTry(gcExit);
}
window.rpBack = () => { gcBack(); return 'stay'; };   // 설치형 앱의 뒤로 가기 버튼 (전에는 이게 없어서 앱 밖으로 나갔어요)

/* 웹(크롬)의 뒤로 가기 */
if (!window.GC_OWN_HISTORY) {
  let armed = false;
  document.addEventListener('pointerdown', () => { if (armed || gcGone) return; armed = true; try { history.pushState({ g: 1 }, ''); } catch (e) {} }, true);
  addEventListener('popstate', () => { armed = false; gcBack(); });
}

/* 화면 안 꺼지게 */
let gcLock = null;
function gcWake(){ if (!navigator.wakeLock || gcLock || document.hidden) return; navigator.wakeLock.request('screen').then(w => { gcLock = w; w.addEventListener('release', () => { gcLock = null; }); }).catch(() => {}); }
gcWake(); document.addEventListener('pointerdown', gcWake, true); document.addEventListener('visibilitychange', gcWake);

/* 앱이 꺼지거나 밖으로 나가면 방에 gone/내번호 를 적어요 · 돌아오면 지워요 */
let gcRef = null, gcConn = null;
function gcArm(db, path){
  if (gcConn) { gcConn.off(); gcConn = null; }
  if (gcRef) { try { gcRef.onDisconnect().cancel(); } catch (e) {} gcRef = null; }
  if (!db) return;
  gcRef = db.ref(path); gcConn = db.ref('.info/connected');
  const at = firebase.database.ServerValue.TIMESTAMP;
  gcConn.on('value', s => { if (!s.val() || !gcRef) return; const r = gcRef; r.onDisconnect().set(at).catch(() => {}); if (!document.hidden) r.remove().catch(() => {}); });
}
document.addEventListener('visibilitychange', () => { if (!gcRef) return; if (document.hidden) gcRef.set(firebase.database.ServerValue.TIMESTAMP).catch(() => {}); else gcRef.remove().catch(() => {}); });

/* 게임 중에 15초 넘게 안 돌아온 사람 찾기 (내 폰 시계로 세요) */
const gcSeen = {};
function gcLate(gone, uids, ms){
  const now = Date.now();
  for (const u in gcSeen) if (!gone || !gone[u]) delete gcSeen[u];
  return uids.filter(u => gone && gone[u] && now - (gcSeen[u] = gcSeen[u] || now) >= ms);
}
/* 모두 나간 지 3분 넘은 방 = 닫힌 게임 */
const gcDead = v => { const p = Object.keys((v && v.players) || {}); return !p.length || p.every(u => v.gone && v.gone[u] && Date.now() - v.gone[u] > 180e3); };

/* 151번: ⭐이 100점 밑이면 내 점수 위쪽에 안내 한 줄 (100점이 넘으면 사라져요) */
function gcLow(p){
  let d = document.getElementById('gcLow');
  const on = typeof p === 'number' && p < 100;
  if (!on) { if (d) { d.remove(); dispatchEvent(new Event('resize')); } return; }
  if (d) return;
  const at = document.querySelector('.btns') || document.querySelector('.pts'); if (!at) return;
  d = document.createElement('div'); d.id = 'gcLow';
  d.style.cssText = 'flex:none;text-align:center;font-size:17px;font-weight:800;line-height:1.4;color:#ffd84a;word-break:keep-all;padding:2px 6px';
  d.innerHTML = '카톡에서 친구를 새로 데려오면<br>별풍선 500점이 생겨요';
  at.before(d); dispatchEvent(new Event('resize'));
}

/* 160번: 게임 친구 부르기 창도 앱의 친구 창과 같은 모양으로 (친구 목록 → 이름 찾기 → 카톡 · 문자) · 세 게임이 같이 써요
   gcFriends({ skip: 뺄 방, pick: (방, 이름) => {}, share: 'kakao'|'sms' => {}, close: () => {} }) */
const gcEsc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const GC_KAKAO = '<svg viewBox="0 0 62 62"><rect width="62" height="62" rx="16" fill="#FEE500"/><ellipse cx="31" cy="29" rx="19" ry="15" fill="#3C1E1E"/><path d="M20 39 L17 48 L27 42 Z" fill="#3C1E1E"/><text x="31" y="33" font-size="10" font-weight="700" fill="#FEE500" text-anchor="middle" font-family="Arial">TALK</text></svg>';
const GC_SMS = '<svg viewBox="0 0 62 62"><defs><linearGradient id="gcSms" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5df17a"/><stop offset="1" stop-color="#22c33f"/></linearGradient></defs><rect width="62" height="62" rx="16" fill="url(#gcSms)"/><ellipse cx="31" cy="29" rx="19" ry="15" fill="#fff"/><path d="M19 38 L15 47 L26 41 Z" fill="#fff"/></svg>';
let gcFr = null;
function gcFrOff(){ if (gcFr) gcFr.remove(); gcFr = null; }
function gcFriends(o){
  gcFrOff();
  if (!document.getElementById('gcFrCss')) { const s = document.createElement('style'); s.id = 'gcFrCss'; s.textContent = `
#gcFr{position:fixed;inset:0;z-index:120;background:rgba(0,0,0,.9);display:flex;align-items:center;justify-content:center;padding:14px;font-family:'Noto Sans KR',system-ui,sans-serif}
#gcFr *{box-sizing:border-box}
#gcFr .gfp{background:#18181c;border:1px solid #333;border-radius:18px;width:100%;max-width:520px;max-height:92vh;overflow-y:auto;padding:16px;color:#fff;touch-action:pan-y}
#gcFr h2{margin:0 0 10px;font-size:20px;text-align:left;color:#fff}
#gcFr .gfl{max-height:38vh;overflow-y:auto;margin:0 0 10px;border:1px solid #3a3a44;border-radius:14px;touch-action:pan-y}
#gcFr .gfr{display:flex;align-items:center;gap:12px;padding:12px 14px;border-bottom:1px solid #2c2c33;font-size:18px;cursor:pointer}
#gcFr .gfr:last-child{border-bottom:none}
#gcFr .gfr i{flex:none;width:22px;height:22px;border:2px solid #aaa;border-radius:5px;display:flex;align-items:center;justify-content:center;font-style:normal;font-size:15px;font-weight:900;color:#111}
#gcFr .gfr.on i{background:#ffd76a;border-color:#ffd76a}
#gcFr .gfr b{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:600}
#gcFr .gfn{padding:16px;text-align:center;color:#aaa;font-size:16px;line-height:1.5}
#gcFr .gfq{display:flex;gap:8px}
#gcFr input{flex:1;min-width:0;padding:11px 12px;border-radius:12px;border:1px solid #6b4a50;background:#222;color:#fff;font-size:16px;user-select:text;-webkit-user-select:text}
#gcFr .gfb{min-height:46px;padding:0 18px;border-radius:14px;border:1px solid #8a8a95;background:#2f2f3a;color:#fff;font-size:16px;font-weight:600}
#gcFr .gfc{width:100%}
#gcFr .gfs{display:flex;justify-content:center;gap:22px;margin:16px 0 14px}
#gcFr .gfs button{background:none;border:none;padding:0}
#gcFr .gfs svg{width:62px;height:62px;display:block;border-radius:18px;box-shadow:0 4px 12px rgba(0,0,0,.5)}`; document.head.appendChild(s); }
  let all = []; try { all = (JSON.parse(localStorage.getItem('rp_rooms')) || []).filter(x => x && x.id && x.title && !/^초대 \d+$/.test(x.title) && x.id !== o.skip); } catch (e) {}
  const d = gcFr = document.createElement('div'); d.id = 'gcFr';
  d.innerHTML = `<div class="gfp"><h2>📮 누구를 부를까요?</h2><div class="gfl"></div><div class="gfq"><input maxlength="12" placeholder="친구 이름 찾기" enterkeyhint="search"><button class="gfb" data-f>찾기</button></div><div class="gfs"><button data-s="kakao" title="카카오톡">${GC_KAKAO}</button><button data-s="sms" title="문자">${GC_SMS}</button></div><button class="gfb gfc" data-x>닫기</button></div>`;
  const inp = d.querySelector('input'), key = s => String(s).replace(/\s+/g, '').toLowerCase();
  const draw = () => { const q = key(inp.value), l = all.filter(x => !q || key(x.title).includes(q));
    d.querySelector('.gfl').innerHTML = l.length ? l.map(x => `<div class="gfr" data-id="${gcEsc(x.id)}"><i></i><b>${gcEsc(x.title)}</b></div>`).join('') : `<div class="gfn">${q ? '찾는 친구가 없어요' : '빨간 우체통 친구가 없어요'}<br>카톡이나 문자로 불러요</div>`; };
  inp.oninput = draw; inp.onkeydown = e => { if (e.key === 'Enter') { inp.blur(); draw(); } };
  d.onclick = e => {
    const r = e.target.closest('[data-id]'), s = e.target.closest('[data-s]');
    if (r) { r.classList.add('on'); r.firstChild.textContent = '✓'; const x = all.find(y => y.id === r.dataset.id); gcFrOff(); o.pick(x.id, x.title); }
    else if (s) { gcFrOff(); o.share(s.dataset.s); }
    else if (e.target.closest('[data-f]')) { inp.blur(); draw(); }
    else if (e.target.closest('[data-x]')) { gcFrOff(); if (o.close) o.close(); }
  };
  draw(); document.body.appendChild(d);
}
/* 카톡(공유 창) · 문자로 링크 보내기 */
function gcSend(kind, title, text, url, done){
  if (kind === 'sms') { location.href = 'sms:?body=' + encodeURIComponent(text + '\n' + url); return; }
  if (navigator.share) navigator.share({ title, text, url }).catch(() => {});
  else if (navigator.clipboard) navigator.clipboard.writeText(text + '\n' + url).then(done).catch(() => {});
}
