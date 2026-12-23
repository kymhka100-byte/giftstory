/* 빨간 우체통 todo2.js - 130번: 할 일·일기장 코드(함수만) 따로 뺀 파일 · index보다 먼저 읽혀요 */

async function myLoad(){
  if (!FB || !authUid) return;
  try {
    const v = (await FB.D.get(FB.D.ref(FB.db, 'giftstory/users/' + authUid + '/my'))).val() || {};
    const all = tdAll(), sv = v.todos || {}; let ch = false;
    Object.values(sv).forEach(x => { if (x && x.id && (!all[x.id] || (all[x.id].up || 0) < (x.up || 0))) { all[x.id] = x; ch = true; } });
    Object.values(all).forEach(x => { if (x.up && (!sv[x.id] || (sv[x.id].up || 0) < x.up)) myPut('todos/' + x.id, x); });
    if (ch) LS.set('rp_todos', all);
    const dl = dyAll(), sd = v.diary || {}; let dch = false;
    Object.entries(sd).forEach(([k, e]) => {
      if (!e || (dl[k] && (dl[k].up || 0) >= (e.up || 0))) return;
      const { photo, ...rest } = e; dl[k] = { ...rest, ph: photo ? 1 : 0 }; dch = true;
      (photo ? idbPut('d_' + k, photo) : idbDel('d_' + k)).catch(() => {});
    });
    Object.entries(dl).forEach(([k, e]) => { if (!sd[k] || (sd[k].up || 0) < (e.up || 0)) dyUp(k); });
    if (dch) LS.set('rp_diary', dl);
    if (v.pin && !LS.get('rp_dpin', '')) LS.set('rp_dpin', v.pin);   // 다른 폰에서 정한 일기장 암호
    if (ch || dch) queueRender();
  } catch (e) {}
}
function wakeOn(){ if (!('wakeLock' in navigator) || wakeL || document.hidden) return; navigator.wakeLock.request('screen').then(w => { wakeL = w; w.addEventListener('release', () => { if (wakeL === w) wakeL = null; }); }).catch(() => {}); }
function wakeOff(){ clearTimeout(wakeIdle); const w = wakeL; wakeL = null; if (w) try { w.release(); } catch (e) {} }
function wakePoke(){ if (!room || homeOn || document.hidden) return; wakeOn(); clearTimeout(wakeIdle); wakeIdle = setTimeout(() => { if (window.speechSynthesis && speechSynthesis.speaking) { wakePoke(); return; } const w = wakeL; wakeL = null; if (w) try { w.release(); } catch (e) {} }, 60000); }
function checkUpdate(){
  if (call || (window.RPSPK && RPSPK.hold) || $('writer').classList.contains('show') || vm) return;
  if (document.querySelector('.ov.show')) { setTimeout(checkUpdate, 8000); return; }   // 85번: 안내 창이 떠 있으면 확인 누를 때까지 새로 고치지 않아요
  fetch(location.pathname + '?v=' + Date.now(), { cache: 'no-store' }).then(r => r.ok ? r.text() : '').then(t => {
    const m = String(t).match(/const APP_VER = '(\d+)'/);
    if (!m || m[1] === APP_VER || LS.get('rp_upd_try', '') === m[1]) return;
    LS.set('rp_upd_try', m[1]); toast('🔄 새 버전으로 바꾸는 중…');
    const sw = 'serviceWorker' in navigator ? navigator.serviceWorker.getRegistrations().then(rs => Promise.all(rs.map(x => x.update().catch(() => {})))).catch(() => {}) : Promise.resolve();
    const cc = 'caches' in window ? caches.keys().then(ks => Promise.all(ks.filter(k => k !== 'rp-inbox' && k !== 'rp-left').map(k => caches.delete(k)))).catch(() => {}) : Promise.resolve();
    Promise.all([sw, cc]).then(() => setTimeout(() => location.reload(), 600));
  }).catch(() => {});
}
