/* 빨간 우체통 stamp.js - 161번: 우표 · 우표첩 (index.html과 웹 편지 페이지 letter.html이 같이 써요)
   · 편지 쓰는 화면 위쪽에 일반 우표가 붙어 있고, 누르면 특별 우표를 골라요 → 받는 사람 봉투에 붙어서 가요
   · 받은 편지에서 우표를 떼면 우표첩의 '받은 우표'에 모여요 · 고른 특별 우표는 '산 우표'에
   · 새 우표는 STP 목록에 한 줄만 더하면 돼요 · price = 0 은 무료 (플레이스토어 결제를 붙이면 값을 넣기)
   · 크리스마스 카드·연하장은 카드 봉투에 원래 있는 우표를 써요 */
const STP = [
  { id: '', n: '일반 우표', price: 0, a: '<rect width="50" height="62" fill="#d62f3a"/><path d="M25 45C8 33 9 18 18 18c4 0 6 3 7 6 1-3 3-6 7-6 9 0 10 15-7 27z" fill="#ffecec"/>' },
  { id: 's_camellia', n: '동백꽃', price: 0, a: '<rect width="50" height="62" fill="#f7ead2"/><path d="M25 62C24 48 27 40 25 30" stroke="#5b4630" stroke-width="2.4" fill="none"/><path d="M25 46c-12 2-17-4-20-11 10-2 17 2 20 11zM26 50c10 0 16-6 18-13-10-1-16 4-18 13z" fill="#2f6b46"/><g fill="#c8202f"><circle cx="25" cy="14" r="8"/><circle cx="35" cy="21" r="8"/><circle cx="31" cy="32" r="8"/><circle cx="19" cy="32" r="8"/><circle cx="15" cy="21" r="8"/></g><circle cx="25" cy="24" r="8" fill="#a3131f"/><circle cx="25" cy="24" r="5" fill="#ffd257"/><g fill="#fff3c4"><circle cx="23" cy="22" r="1"/><circle cx="27" cy="23" r="1"/><circle cx="25" cy="26" r="1"/></g>' },
  { id: 's_magpie', n: '까치', price: 0, a: '<rect width="50" height="62" fill="#bfe3ee"/><circle cx="38" cy="13" r="7" fill="#fff2c2"/><path d="M0 47C14 43 30 45 50 38" stroke="#6b4a30" stroke-width="3" fill="none"/><path d="M34 42l8-9M12 45l-6-9" stroke="#6b4a30" stroke-width="2"/><g fill="#f5a9bd"><circle cx="43" cy="32" r="3"/><circle cx="5" cy="35" r="3"/><circle cx="46" cy="41" r="2.4"/></g><path d="M29 34L45 55l-7 2-15-18z" fill="#1c2740"/><path d="M12 26c2-8 12-9 16-2 4 6 4 14-3 17-8 2-15-5-13-15z" fill="#1c2740"/><path d="M14 31c5-1 9 3 9 10-6 0-10-4-9-10z" fill="#fff"/><path d="M20 27c7 0 11 4 12 10-6 1-11-3-12-10z" fill="#2f63a8"/><path d="M13 24l-8 2 8 2z" fill="#3a3a3a"/><circle cx="16.500" cy="24" r="1.300" fill="#fff"/><path d="M20 41v4M24 41v4" stroke="#333" stroke-width="1.300"/>' },
  { id: 's_moon', n: '한옥 달밤', price: 0, a: '<rect width="50" height="62" fill="#1d2a55"/><circle cx="33" cy="17" r="10" fill="#ffe9a3"/><g fill="#fff"><circle cx="8" cy="9" r="1"/><circle cx="16" cy="20" r="1"/><circle cx="46" cy="32" r="1"/><circle cx="6" cy="28" r="1"/></g><path d="M0 40q12-9 25-3t25-4v29H0z" fill="#2d3f74"/><path d="M4 41c5-1 8-4 10-8h22c2 4 5 7 10 8l-2 3H6z" fill="#0e1530"/><rect x="10" y="44" width="30" height="13" fill="#e9d9b8"/><g fill="#ffcf5e" stroke="#6b4a30"><rect x="13" y="46" width="7" height="11"/><rect x="21.500" y="46" width="7" height="11"/><rect x="30" y="46" width="7" height="11"/></g><rect y="57" width="50" height="5" fill="#141d3d"/>' },
  { id: 's_light', n: '등대', price: 0, a: '<rect width="50" height="62" fill="#ffd9a8"/><circle cx="12" cy="28" r="7" fill="#ff8c5a"/><path d="M29 15L0 7v13zM33 15l17-7v12z" fill="#fff6d6"/><path d="M0 42q6-4 12 0t13 0 13 0 12 0v20H0z" fill="#2b7a98"/><path d="M0 50q6-4 12 0t13 0 13 0 12 0" stroke="#9fd6e4" stroke-width="1.600" fill="none"/><path d="M27 20h8l4 27H23z" fill="#fff"/><path d="M26 27h10l1 7H25zM24 41h14l1 6H23z" fill="#d6342c"/><rect x="26.500" y="12" width="9" height="8" fill="#ffe14d" stroke="#333"/><path d="M25 12l6-6 6 6z" fill="#d6342c"/><path d="M15 50c4-6 27-6 32 0z" fill="#5b4a42"/>' },
  { id: 's_sun', n: '해바라기', price: 0, a: '<rect width="50" height="62" fill="#8fd0ea"/><path d="M25 62V34" stroke="#3b7d3a" stroke-width="3.500"/><path d="M25 54C13 55 9 49 7 43c10-1 16 3 18 11zM26 51c10 0 14-5 16-11-9 0-15 3-16 11z" fill="#4b9a47"/><g transform="translate(25 23)">' + Array.from({ length: 14 }, (_, i) => `<ellipse cy="-13" rx="3.600" ry="7.500" fill="${i % 2 ? '#ffc21f' : '#ffb000'}" transform="rotate(${i * 360 / 14})"/>`).join('') + '<circle r="9" fill="#6b3f1d"/><circle r="5.500" fill="#4c2a10"/></g>' },
  { id: 's_snow', n: '눈사람', price: 0, a: '<rect width="50" height="62" fill="#5d8fc4"/><path d="M0 50q14-7 27-2t23-2v16H0z" fill="#fff"/><path d="M8 50l5-17 5 17z" fill="#2d6b4c"/><circle cx="28" cy="44" r="12" fill="#fff"/><circle cx="28" cy="26" r="8.500" fill="#fff"/><path d="M20 32c5 3 11 3 16 0l1 4c-3 2-6 2-8 2l-1 8h-4l1-8c-2 0-4-1-6-2z" fill="#d6342c"/><path d="M20 20h16M23 19v-8h10v8z" fill="#23304a" stroke="#23304a" stroke-width="2.500"/><circle cx="25" cy="25" r="1.200"/><circle cx="31" cy="25" r="1.200"/><path d="M28 27l7 2-7 1z" fill="#ff8a1f"/><g fill="#fff"><circle cx="7" cy="9" r="1.500"/><circle cx="44" cy="14" r="1.500"/><circle cx="12" cy="23" r="1.300"/><circle cx="42" cy="32" r="1.300"/><circle cx="16" cy="5" r="1.200"/></g>' },
  { id: 's_boat', n: '돛단배', price: 0, a: '<rect width="50" height="62" fill="#fbe6cf"/><circle cx="36" cy="17" r="8" fill="#f36b4f"/><path d="M0 38l11-9 9 7 10-10 20 12v6H0z" fill="#a8c4bb"/><rect y="42" width="50" height="20" fill="#3b8ea5"/><path d="M24 13v31" stroke="#5b4630" stroke-width="1.800"/><path d="M22 15v25H9c7-6 11-14 13-25z" fill="#fff"/><path d="M26 18c9 5 12 13 12 22H26z" fill="#ffd257"/><path d="M8 44h33c-3 7-6 9-9 9H16c-4 0-7-4-8-9z" fill="#8d4a2b"/><path d="M0 55q6-3 12 0t13 0 13 0 12 0" stroke="#d5eef2" stroke-width="1.600" fill="none"/>' },
  { id: 's_cat', n: '창가 고양이', price: 0, a: '<rect width="50" height="62" fill="#e7a7a0"/><rect x="6" y="5" width="38" height="41" rx="2" fill="#cfeaf5" stroke="#fff" stroke-width="3"/><path d="M25 5v41" stroke="#fff" stroke-width="2"/><circle cx="14" cy="15" r="4" fill="#ffe27a"/><path d="M34 50c9 1 10-8 7-14" stroke="#f0913a" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M14 52c-1-10 3-17 11-17s13 7 11 17z" fill="#f0913a"/><path d="M15 20l6 4h8l6-4 1 11c0 6-5 9-11 9s-11-3-11-9z" fill="#f6a251"/><path d="M23 24v4M25 24v5M27 24v4" stroke="#c96a1c" stroke-width="1.300"/><circle cx="20.500" cy="31" r="1.500"/><circle cx="29.500" cy="31" r="1.500"/><path d="M25 33.500l-1.500-1.200h3zM22.500 35.500q1.300 1 2.500-.7 1.200 1.700 2.500.7" stroke="#333" fill="none"/><rect y="51" width="50" height="11" fill="#fff4ec"/>' }
];
const stpOf = id => STP.find(x => x.id === (id || ''));
/* 우표 가장자리 톱니 */
const STP_EDGE = (() => {
  const W = 64, H = 76, r = 2, n = 8, m = 9.5, a = [], run = (len, k, dx, dy) => { const g = (len - k * 2 * r) / (k + 1); for (let i = 0; i < k; i++) a.push(`l${dx * g} ${dy * g}a${r} ${r} 0 0 0 ${dx * 2 * r} ${dy * 2 * r}`); a.push(`l${dx * g} ${dy * g}`); };
  a.push('M0 0'); run(W, n, 1, 0); run(H, m | 0, 0, 1); run(W, n, -1, 0); run(H, m | 0, 0, -1); return a.join('') + 'z';
})();
const stpHTML = (id, mark) => { const s = stpOf(id) || STP[0]; return `<span class="stp" role="img" aria-label="${s.n}"><svg viewBox="0 0 64 76"><path d="${STP_EDGE}" fill="#fffdf6"/><svg x="7" y="7" width="50" height="62" viewBox="0 0 50 62">${s.a}</svg>${mark ? '<g fill="none" stroke="#2b2b55" stroke-opacity=".55" stroke-width="1.600"><circle cx="8" cy="60" r="17"/><circle cx="8" cy="60" r="12"/><path d="M24 50q8-5 16 0t20 0M24 57q8-5 16 0t20 0M24 64q8-5 16 0t20 0"/></g>' : ''}</svg></span>`; };
{ /* 봉투 그림들이 쓰던 tstHTML이 새 우표도 그리게 (예전 톱니 우표는 그대로) */
  const old = tstHTML; window.tstHTML = (id, big) => stpOf(id) ? stpHTML(id) : old(id, big);
  const st = document.createElement('style');
  st.textContent = `.stp{display:inline-block;width:48px;line-height:0;filter:drop-shadow(0 1px 2px rgba(0,0,0,.4))}.stp svg{width:100%;height:auto;display:block;overflow:visible}
.lhenv .tstp{position:absolute;left:72.5%;top:12.5%;width:16%}.lhenv .tstp .stp{width:100%}`;
  document.head.appendChild(st);
}
/* 홈·웹 편지의 큰 봉투: 그림에 있는 하트 우표 자리에 특별 우표 */
window.stpEnv = (env, L) => { const o = env.querySelector('.tstp'); if (o) o.remove(); if (L && L.tst && !L.card && stpOf(L.tst)) env.insertAdjacentHTML('beforeend', `<span class="tstp">${stpHTML(L.tst, 1)}</span>`); };

/* ---------- 여기부터는 앱(index.html)에서만 ---------- */
if (document.getElementById('writer')) (() => {
  const st = document.createElement('style');
  st.textContent = `
#wStp{width:38px;padding:0;margin:0;border:0!important;background:none!important;box-shadow:none!important;min-height:0;line-height:1;color:var(--ink)}
#wStp .stp{width:36px}#wStp>svg{width:36px;height:43px;display:block}
#wPaper{position:relative}
#stpOv .panel,#albumOv .panel{max-width:400px;text-align:center;background:#111217;position:relative}
#stpOv h2,#albumOv h2{font-size:22px;margin:4px 0 12px}
#stpOv{z-index:52}
.stpg{display:grid;grid-template-columns:repeat(3,1fr);gap:14px 6px;margin:0 0 14px}
.stpg button{border:0;background:none;color:#fff;padding:6px 0;min-height:0;box-shadow:none;border-radius:12px}
.stpg button.sel{background:#1d4a63}
.stpg .stp{width:70px}.stpg small{display:block;margin-top:6px;font-size:15px;font-weight:700}.stpg i{display:block;font-style:normal;font-size:13px;color:#ffd76a}
#albTabs{display:flex;gap:8px;margin:0 0 14px}
#albTabs button{flex:1;min-height:48px;margin:0;border-radius:12px;border:1.5px solid #4a4b58;background:none;color:#ccc;font-size:18px;font-weight:700;box-shadow:none}
#albTabs button.sel{background:#7b1e2b;border-color:#e8c35a;color:#fff}
#albBook{position:relative;perspective:1300px;padding:12px 10px 12px 20px;border-radius:8px 14px 14px 8px;background:linear-gradient(90deg,#4d0f1a 0 12px,#7b1e2b 13px);touch-action:pan-y}
.albp{height:min(56vh,390px);box-sizing:border-box;padding:12px 8px 8px;background:#f6eedc;color:#4a3a28;border-radius:3px 8px 8px 3px;display:grid;grid-template-columns:1fr 1fr;grid-template-rows:repeat(3,1fr);align-items:center;box-shadow:inset 14px 0 16px -12px rgba(0,0,0,.4)}
.albp>div{min-width:0}.albp .stp{width:min(62px,10vh)}
.albp>div:empty::before{content:"";display:inline-block;width:min(56px,9vh);aspect-ratio:64/76;border:1.5px dashed #cdbd9c;border-radius:2px}
.albp small{display:block;font-size:13px;line-height:1.3;margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.albp.turn{position:absolute;left:20px;right:10px;top:12px;transform-origin:left center;backface-visibility:hidden;z-index:2}
.albp .albnone{grid-column:1/3;grid-row:1/4;font-size:18px;line-height:1.6;padding:0 10px;word-break:keep-all}
#albNav{display:flex;align-items:center;justify-content:center;gap:22px;margin:12px 0 6px;font-size:17px}
#albNav button{width:52px;height:48px;min-height:0;margin:0;padding:0;border:0;background:none;color:#fff;box-shadow:none}
#albNav button:disabled{opacity:.25}
#albNav svg{width:32px;height:32px;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}
#rMbar #rStp{width:auto!important;height:auto!important;padding:0!important;border:0!important;background:none!important;box-shadow:none!important;border-radius:0!important;color:#fff;-webkit-backdrop-filter:none;backdrop-filter:none;display:flex;flex-direction:column;align-items:center;gap:1px}
#rMbar #rStp .stp{width:34px}#rMbar #rStp .stp svg{width:34px!important;height:auto!important}
#rMbar #rStp small{font-size:12px;font-weight:700;line-height:1.2;text-shadow:0 1px 3px #000,0 0 4px #000;white-space:nowrap}
#rMbar #rStp.off{animation:stpoff .8s ease-in forwards}
@keyframes stpoff{30%{transform:rotate(-14deg) scale(1.35)}100%{transform:translateY(-46vh) rotate(24deg) scale(1.8);opacity:0}}
@media (prefers-reduced-motion:reduce){#rMbar #rStp.off{animation-duration:.01s}}
`;
  document.head.appendChild(st);

  /* 저장: 이 폰 + 내 계정 (다시 로그인해도 돌아오게) */
  const buy = () => LS.get('rp_stpBuy', {}), got = () => LS.get('rp_stpGot', {});
  let synced = '';
  async function sync(){
    if (!FB || !authUid || synced === authUid) return; const u = authUid; synced = u;
    try {
      const v = (await FB.D.get(FB.D.ref(FB.db, 'giftstory/users/' + u + '/my/stamps'))).val() || {}; if (authUid !== u) return;
      const b = buy(), g = got(), sb = v.buy || {}, sg = v.got || {};
      Object.keys(b).forEach(k => { if (!sb[k]) myPut('stamps/buy/' + k, b[k]); }); Object.keys(g).forEach(k => { if (!sg[k]) myPut('stamps/got/' + k, g[k]); });
      LS.set('rp_stpBuy', { ...sb, ...b }); LS.set('rp_stpGot', { ...sg, ...g });
      if ($('albumOv').classList.contains('show')) album(tab);
    } catch (e) { synced = ''; }
  }
  setInterval(() => { if (!document.hidden) sync(); }, 5000);

  /* ----- 편지 쓰기: 구석의 우표 ----- */
  const wb = document.createElement('button'); wb.type = 'button'; wb.id = 'wStp'; wb.title = '우표 고르기'; $('wTools').appendChild(wb);
  const wDraw = () => { if (!W) return; const c = W.card && STAMPS.find(x => x.id === (W.env || cardEnv() || {}).stamp), k = c ? 'c_' + c.id : W.stp || '';
    if (wb._k !== k) { wb._k = k; wb.innerHTML = c ? `<svg viewBox="0 0 64 76"><path d="${STP_EDGE}" fill="#fffdf6"/><rect x="7" y="7" width="50" height="62" fill="#7b1e2b"/><g transform="translate(32 38) scale(1.3)">${c.s('#e8c35a')}</g></svg>` : stpHTML(k); } };
  const aw = applyW; window.applyW = function(){ aw(); wDraw(); }; applyW = window.applyW;
  document.body.insertAdjacentHTML('beforeend', `<div class="ov" id="stpOv"><div class="panel"><h2>우표 고르기</h2><div class="stpg" id="stpGrid"></div><button class="big" id="stpNo">닫기</button></div></div>
<div class="ov" id="albumOv"><div class="panel"><h2>우표첩</h2><div id="albTabs"><button type="button" data-alb="buy">산 우표</button><button type="button" data-alb="got">받은 우표</button></div><div id="albBook"></div>
<div id="albNav"><button type="button" id="albPrev" aria-label="앞 장"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button><span id="albNo"></span><button type="button" id="albNext" aria-label="다음 장"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button></div><button class="big" id="albNoBtn">닫기</button></div></div>`);
  wb.onclick = e => { e.preventDefault(); e.stopPropagation(); if (W.card) { $('wEnv').onclick(); return; }   // 카드는 봉투 꾸미기(우표·리본·날짜)
    click(); readW(); const b = buy();
    $('stpGrid').innerHTML = STP.map(s => `<button type="button" data-stp="${s.id}" class="${(W.stp || '') === s.id ? 'sel' : ''}">${stpHTML(s.id)}<small>${s.n}</small><i>${!s.id ? '' : b[s.id] ? '내 우표' : s.price ? s.price + '원' : '무료'}</i></button>`).join('');
    showOv('stpOv'); };
  $('stpNo').onclick = () => { click(); hideOv('stpOv'); };
  $('stpGrid').addEventListener('click', e => {
    const b = e.target.closest('[data-stp]'); if (!b || !W) return; const s = stpOf(b.dataset.stp), own = buy(); click();
    if (s.id && !own[s.id]) { if (s.price) { toast('이 우표는 곧 살 수 있어요'); return; } own[s.id] = Date.now(); LS.set('rp_stpBuy', own); myPut('stamps/buy/' + s.id, own[s.id]); }
    W.stp = s.id; wDraw(); hideOv('stpOv'); dingdong(); });

  /* ----- 받은 편지: 우표 떼기 ----- */
  const rb = document.createElement('button'); rb.type = 'button'; rb.id = 'rStp'; rb.title = '우표 떼기'; $('rMbar').appendChild(rb);
  const sid = m => String((m && m.id) || '').replace(/[.#$/[\]]/g, '_');
  const can = m => m && m.letter && !isMine(m) && !m.sample && !m.welcome && !m.self && !m.letter.card && sid(m) && stpOf(m.letter.tst) && !got()[sid(m)];
  const sr = showReader;
  window.showReader = function(){ sr(); rb.classList.remove('off'); const on = can(curLetter); rb.style.display = on ? '' : 'none'; if (on) rb.innerHTML = stpHTML(curLetter.letter.tst) + '<small>우표 떼기</small>'; };
  showReader = window.showReader;
  rb.onclick = () => {
    const m = curLetter; if (!can(m)) return; const g = got(), k = sid(m);
    g[k] = { s: m.letter.tst || '', f: String(m.letter.fromName || m.name || '').slice(0, 20), at: Date.now() }; LS.set('rp_stpGot', g); myPut('stamps/got/' + k, g[k]);
    tear(); rb.classList.add('off'); setTimeout(() => { if (curLetter === m) rb.style.display = 'none'; }, 850); toast('우표를 떼어 우표첩에 넣었어요');
  };

  /* ----- 우표첩: 한 장에 여섯 칸, 넘겨 보는 책 ----- */
  let tab = 'buy', pg = 0, list = [], busy = false;
  const pageHTML = i => list.length ? Array.from({ length: 6 }, (_, k) => { const x = list[i * 6 + k]; return `<div>${x ? stpHTML(x.s, tab === 'got') + `<small${tab === 'got' ? ' data-nt' : ''}>${esc(x.t)}</small>` : ''}</div>`; }).join('')
    : `<div class="albnone">${tab === 'buy' ? '아직 산 우표가 없어요.<br>편지 쓸 때 우표를 눌러 골라 보세요.' : '아직 받은 우표가 없어요.<br>받은 편지에서 우표를 떼면 여기에 모여요.'}</div>`;
  const pages = () => Math.max(1, Math.ceil(list.length / 6));
  const nav = () => { $('albNo').textContent = `${pg + 1} / ${pages()}`; $('albPrev').disabled = pg <= 0; $('albNext').disabled = pg >= pages() - 1; };
  function album(t){
    tab = t; pg = 0; busy = false;
    list = t === 'buy' ? Object.entries(buy()).filter(([k]) => k && stpOf(k)).sort((a, b) => b[1] - a[1]).map(([k]) => ({ s: k, t: stpOf(k).n }))
      : Object.values(got()).filter(x => x && stpOf(x.s)).sort((a, b) => b.at - a.at).map(x => ({ s: x.s, t: `${x.f} · ${new Date(x.at).getMonth() + 1}.${new Date(x.at).getDate()}` }));
    document.querySelectorAll('[data-alb]').forEach(b => b.classList.toggle('sel', b.dataset.alb === t));
    $('albBook').innerHTML = `<div class="albp">${pageHTML(0)}</div>`; nav();
  }
  function flip(d){
    const to = pg + d; if (busy || to < 0 || to >= pages()) return;
    busy = true; rustle(.6);
    const base = $('albBook').firstElementChild, t = document.createElement('div'); t.className = 'albp turn';
    t.innerHTML = pageHTML(d > 0 ? pg : to); if (d > 0) base.innerHTML = pageHTML(to); $('albBook').appendChild(t); pg = to; nav();
    const f = [{ transform: 'rotateY(0)' }, { transform: 'rotateY(-100deg)', boxShadow: '12px 0 24px rgba(0,0,0,.5)' }];
    const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
    t.animate(d > 0 ? f : f.reverse(), { duration: calm ? 1 : 560, easing: 'ease-in-out', fill: 'forwards' }).onfinish = () => { if (!t.isConnected) return; if (d < 0) base.innerHTML = pageHTML(to); t.remove(); busy = false; };
  }
  $('albPrev').onclick = () => flip(-1); $('albNext').onclick = () => flip(1);
  $('albTabs').addEventListener('click', e => { const b = e.target.closest('[data-alb]'); if (b) { click(); album(b.dataset.alb); } });
  $('albNoBtn').onclick = () => { click(); hideOv('albumOv'); };
  let x0 = null;
  $('albBook').addEventListener('pointerdown', e => { x0 = e.clientX; });
  $('albBook').addEventListener('pointerup', e => { if (x0 == null) return; const d = e.clientX - x0; x0 = null; if (Math.abs(d) > 40) flip(d < 0 ? 1 : -1); });
  $('albBook').addEventListener('pointercancel', () => { x0 = null; });

  /* 빨간 우체통 메뉴에 우표첩 */
  $('lwGrid').insertAdjacentHTML('beforeend', '<button type="button" id="lwAlb" title="우표첩"><b><svg viewBox="0 0 44 40"><rect x="5" y="3" width="34" height="34" rx="3" fill="#7b1e2b"/><path d="M10 3v34" stroke="#4d0f1a" stroke-width="2.500"/><g fill="#fffdf6"><rect x="15" y="8" width="9" height="11"/><rect x="27" y="8" width="9" height="11"/><rect x="15" y="22" width="9" height="11"/><rect x="27" y="22" width="9" height="11"/></g><g><rect x="16.500" y="9.500" width="6" height="8" fill="#d62f3a"/><rect x="28.500" y="9.500" width="6" height="8" fill="#ffc21f"/><rect x="16.500" y="23.500" width="6" height="8" fill="#5d8fc4"/><rect x="28.500" y="23.500" width="6" height="8" fill="#4b9a47"/></g></svg></b><small>우표첩</small></button>');
  $('lwAlb').onclick = e => { e.stopPropagation(); click(); hideOv('lwOv'); sync(); album(Object.keys(buy()).length || !Object.keys(got()).length ? 'buy' : 'got'); showOv('albumOv'); };
})();
