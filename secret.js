/* 빨간 우체통 secret.js - 106번: 🔐 비밀 대화방
   · 방마다 숫자 비밀번호(4~8자리)를 걸면, 그 방에 들어갈 때 비밀번호를 넣어야 열려요
   · 이 폰에만 걸려요 (rp_secret = { 방번호: 해시 }) · 앱을 다시 열면 다시 물어봐요
   · ＋ → 🔐 비밀 대화방 : 걸기 / 풀기 */
const scGet = () => LS.get('rp_secret', {});
const scOpen = new Set();   // 이번에 연 비밀방 (앱을 닫으면 다시 잠겨요)
async function scHash(id, p){ const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('rp-secret:' + id + ':' + p)); return btoa(String.fromCharCode(...new Uint8Array(b))); }
const scLocked = id => !!scGet()[id] && !scOpen.has(id);
function scUI(){
  let d = document.getElementById('scOv');
  if (d) return d;
  d = document.createElement('div'); d.id = 'scOv';
  d.style.cssText = 'position:fixed;inset:0;z-index:9000;background:rgba(5,6,15,.95);display:none;align-items:center;justify-content:center;padding:20px';
  d.innerHTML = `<div style="width:100%;max-width:340px;text-align:center;color:#fff">
    <div id="scT" style="font-size:22px;font-weight:700;margin-bottom:8px">🔐 비밀 대화방</div>
    <div id="scS" style="font-size:16px;color:#cfd3e6;margin-bottom:16px">비밀번호를 넣어 주세요</div>
    <input id="scIn" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="8" autocomplete="off"
      style="width:100%;box-sizing:border-box;font-size:28px;letter-spacing:8px;text-align:center;padding:12px;border-radius:10px;border:2px solid #8a93c0;background:#151a33;color:#fff">
    <div style="display:flex;gap:10px;margin-top:16px">
      <button id="scNo" style="flex:1;font-size:18px;padding:12px;border-radius:10px;border:2px solid #8a93c0;background:#232946;color:#fff">닫기</button>
      <button id="scOk" style="flex:1;font-size:18px;padding:12px;border-radius:10px;border:2px solid #7fa0ff;background:#2f4fa8;color:#fff;font-weight:700">확인</button>
    </div></div>`;
  document.body.appendChild(d);
  d.querySelector('#scNo').onclick = () => { click(); scClose(); };
  d.querySelector('#scOk').onclick = () => scDone();
  d.querySelector('#scIn').addEventListener('keydown', e => { if (e.key === 'Enter') scDone(); });
  return d;
}
let scJob = null;
function scAsk(title, sub, job){
  const d = scUI(); scJob = job;
  d.querySelector('#scT').textContent = title; d.querySelector('#scS').textContent = sub;
  const i = d.querySelector('#scIn'); i.value = '';
  d.style.display = 'flex'; setTimeout(() => i.focus(), 80);
}
function scClose(){ const d = document.getElementById('scOv'); if (d) d.style.display = 'none'; scJob = null; }
async function scDone(){
  const v = (document.querySelector('#scIn') || {}).value || '';
  if (!/^\d{4,8}$/.test(v)) { toast('숫자 4~8자리로 넣어 주세요'); return; }
  const j = scJob; if (j) await j(v);
}
/* 방에 들어갈 때: 잠긴 방이면 비밀번호부터 */
function scGate(id, go){
  if (!scLocked(id)) return false;
  scAsk('🔐 비밀 대화방', '비밀번호를 넣어 주세요', async p => {
    if (await scHash(id, p) === scGet()[id]) { click(); scOpen.add(id); scClose(); go(); }
    else { toast('비밀번호가 달라요'); const i = document.querySelector('#scIn'); if (i) i.value = ''; }
  });
  return true;
}
/* ＋ → 🔐 비밀 대화방 : 이 방에 비밀번호 걸기 / 풀기 */
function scMenu(){
  if (typeof homeOn !== 'undefined' && homeOn || !room) { toast('대화방 안에서 걸 수 있어요'); return; }
  const id = room, S0 = scGet();
  if (S0[id]) {
    scAsk('🔓 비밀번호 풀기', '지금 비밀번호를 넣으면 풀려요', async p => {
      if (await scHash(id, p) !== S0[id]) { toast('비밀번호가 달라요'); return; }
      const S1 = scGet(); delete S1[id]; LS.set('rp_secret', S1); scClose(); toast('🔓 이제 비밀번호 없이 들어가요');
    });
    return;
  }
  scAsk('🔐 비밀번호 걸기', '이 방에 들어갈 때 넣을 숫자 4~8자리', async p => {
    scAsk('🔐 한 번 더', '같은 비밀번호를 다시 넣어 주세요', async p2 => {
      if (p2 !== p) { toast('두 번 넣은 번호가 달라요'); scClose(); return; }
      const S1 = scGet(); S1[id] = await scHash(id, p); LS.set('rp_secret', S1); scOpen.add(id); scClose();
      toast('🔐 비밀 대화방이 됐어요 (이 폰에서만)');
    });
  });
}
