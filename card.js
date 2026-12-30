/* 빨간 우체통 card.js - 131번: 크리스마스·연하장 카드·봉투 코드(함수만) · index보다 먼저 읽혀요 */

function openCards(kind){
  cardKind = kind || cardKind; readW();
  $('cardTtl').textContent = cardKind === 'ny' ? '🎆 연말연시 카드 고르기' : '🎄 크리스마스 카드 고르기';
  document.querySelectorAll('[data-ck]').forEach(b => b.classList.toggle('sel', b.dataset.ck === cardKind));
  $('cardGrid').innerHTML = CARDS.filter(c => c.kind === cardKind).map(c => `<button data-card="${c.id}" class="${W.paper === c.id ? 'sel' : ''}" style="background-image:${c.svg ? svgURI(c.svg) : `url(${c.photo})`}"><span>${c.name}</span></button>`).join('');
  showOv('cardOv');
}
function envSVG(o){
  const E = ENVS.find(x => x.id === o.env) || ENVS[0], st = STAMPS.find(x => x.id === o.stamp), se = SEALS.find(x => x.id === o.seal) || SEALS[0];
  const ink = E.id === 'cream' ? '#5a3a22' : '#fff8e7', d = new Date(o.at || Date.now());
  /* 159번: 왼쪽 위를 사선으로 두른 리본 + 매듭 자리에 꽃 (보내는 사람·우표·이름은 안 가려요) */
  const rc = esc(o.rib || ''), fl = o.rib === '#c62828' ? ['#fff8ee', '#ecd9c4'] : ['#d8323c', '#a81c28'];
  const petals = (n, r, w, l, f) => Array.from({ length: n }, (_, i) => `<path d="M0 0C${-w} ${-l * .45} ${-w * .7} ${-l * .85} 0 ${-l}C${w * .7} ${-l * .85} ${w} ${-l * .45} 0 0z" transform="rotate(${r + i * 360 / n})" fill="${f}"/>`).join('');
  const rib = o.rib ? `<g transform="translate(97 86) rotate(-41.5)"><rect x="-150" y="-11" width="300" height="22" fill="${rc}"/><path d="M-150-7.5h300M-150 7.5h300" stroke="#fff" stroke-opacity=".45" stroke-width="1.2"/></g>
<g transform="translate(97 86) scale(1.2)"><g fill="${rc}" stroke="rgba(0,0,0,.22)" stroke-width=".8"><path d="M-3 6l-20 46 11-4 7 10 12-50zM3 6l24 40-12-1-4 11-16-48z"/><path d="M0 0C-20-30-52-24-46-2-42 14-16 12 0 0zM0 0C20-30 52-24 46-2 42 14 16 12 0 0z"/></g>
<g fill="#2f7d43">${petals(3, 35, 9, 33, '#2f7d43')}</g>${petals(6, 0, 10, 27, fl[1])}${petals(6, 30, 8, 20, fl[0])}<g fill="#ffd54f"><circle r="4.2"/><circle cx="-4.5" cy="-3" r="2"/><circle cx="4.5" cy="-3" r="2"/><circle cy="5.4" r="2"/></g></g>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 250"><rect width="400" height="250" rx="10" fill="${E.b}"/><path d="M0 0L200 128 400 0z" fill="${E.f}"/><path d="M0 250L150 120M400 250L250 120" stroke="${E.f}" stroke-width="2"/>${rib}`
    + (st ? `<g transform="translate(348 46)">${st.s(E.g)}</g><g transform="translate(300 62) rotate(-14)" opacity=".85"><circle r="30" fill="none" stroke="${E.g}" stroke-width="2.5"/><text y="-3" text-anchor="middle" font-size="11" fill="${E.g}" font-family="sans-serif">${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()}</text><text y="12" text-anchor="middle" font-size="10" fill="${E.g}" font-family="sans-serif">빨간우체통</text></g>` : '')
    + `<g transform="translate(200 128) scale(1.7)">${se.s(E.g)}</g>`
    + `<text x="22" y="200" font-size="20" fill="${ink}" font-family="'Nanum Pen Script',cursive">From. ${esc(o.from || '')}</text><text x="378" y="236" text-anchor="end" font-size="30" fill="${ink}" font-family="'Nanum Pen Script',cursive">${esc(o.to || '')} 님께</text></svg>`;
}
/* 159번: 카드를 그냥 보내도 사선 리본·꽃 봉투로 (편지는 빨간 리본 봉투 그대로) */
function cardEnv(){ const k = W && (CARDS.find(x => x.id === W.paper) || {}).kind; return k ? { env: k === 'ny' ? 'navy' : 'wine', stamp: k === 'ny' ? 'star' : 'tree', seal: 'gold', rib: '#e8c35a', to: '', from: '' } : null; }
function cardDay(kind){   // 크리스마스 = 12월 25일 0시 · 연말연시 = 1월 1일 0시 (지났으면 0 = 바로)
  const now = new Date(), y = now.getFullYear();
  const t = kind === 'ny' ? new Date(now.getMonth() === 0 && now.getDate() === 1 ? y : y + 1, 0, 1).getTime() : new Date(y, 11, 25).getTime();
  return t > Date.now() ? t : 0;
}
function drawEnv(thump){
  $('envPrev').innerHTML = envSVG({ ...EO, to: $('envTo').value.trim(), from: $('envFrom').value.trim(), at: EO.when || Date.now() });
  if (thump) { $('envPrev').classList.remove('thump'); void $('envPrev').offsetWidth; $('envPrev').classList.add('thump'); }
  const E = ENVS.find(x => x.id === EO.env);
  const mini = inner => `<svg viewBox="-20 -20 40 40">${inner}</svg>`;
  $('eoEnv').innerHTML = ENVS.map(x => `<button data-eo="env" data-v="${x.id}" class="${EO.env === x.id ? 'sel' : ''}"><svg viewBox="0 0 40 26"><rect width="40" height="26" rx="2" fill="${x.b}"/><path d="M0 0l20 13L40 0z" fill="${x.f}"/></svg>${x.n}</button>`).join('');
  $('eoStamp').innerHTML = STAMPS.map(x => `<button data-eo="stamp" data-v="${x.id}" class="${EO.stamp === x.id ? 'sel' : ''}">${mini(x.s(E.g))}${x.n}</button>`).join('');
  $('eoSeal').innerHTML = SEALS.map(x => `<button data-eo="seal" data-v="${x.id}" class="${EO.seal === x.id ? 'sel' : ''}">${mini(x.s(E.g))}${x.n}</button>`).join('');
  $('eoRib').innerHTML = RIBS.map(x => `<button data-eo="rib" data-v="${x.id}" class="${EO.rib === x.id ? 'sel' : ''}">${x.id ? `<svg viewBox="0 0 40 26"><rect y="10" width="40" height="6" fill="${x.id}"/><path d="M20 13c-10-10-16-2-10 2zM20 13c10-10 16-2 10 2z" fill="${x.id}"/></svg>` : '<svg viewBox="0 0 40 26"></svg>'}${x.n}</button>`).join('');
  $('envNow').classList.toggle('sel', !EO.when);
}
function phoneClean(t){ const d = String(t || '').replace(/[^\d+]/g, ''); return d.length >= 8 ? d.slice(0, 16) : ''; }
function phoneOf(id){ const v = othersIn(id).find(x => x.ph); return v ? v.ph : ''; }
function telBtn(ph){ return ph ? `<button class="telb" data-tel="${esc(ph)}" title="전화 걸기">📞</button>` : ''; }
function nameFill(t, n){   // 158번: 이름을 안 적었으면 '님,' 줄은 빼고, '친구들'처럼 여럿이면 '님'을 안 붙여요
  t = String(t || ''); n = n || '';
  if (!n) t = t.replace(/^(\{이름\}님,|Dear \{name\},)\s*/, '').replace(/\{이름\}님/g, '당신').replace(/, \{name\},/g, ',');
  else if (/(들|모두|여러분)$/.test(n)) t = t.replace(/\{이름\}님/g, '{이름}');
  return t.split(/\{이름\}|\{name\}/).join(n);
}
function begin(){   // 처음 화면(동의·로그인·가입·허용 안내)은 join.js
  const newRoom = urlRoom && !getRooms().some(x => x.id === urlRoom);   // 링크로 처음 들어온 방
  if (!me.name && urlRoom) LS.set('rp_rooms', getRooms().filter(x => x.id === urlRoom));   // 처음 온 사람은 받은 방 하나만
  if (!me.name && !svInv && LS.get('rp_auth', null)) nsReset();   // 151번: 가입을 안 끝내고 나갔다 오면 처음부터
  const mustLogin = !LS.get('rp_auth', null) && !svInv && !LS.get('rp_silver_on', 0);   // 60번: 로그인 필수 (어르신 실버 모드는 빼고)
  if (!me.name || (svInv && newRoom) || mustLogin || LS.get('rp_allow', 0)) nameScreen();   // 28번: 이름이 있으면 이름 화면 없이 바로 그 방으로 · 168번: 허용 안내에서 나갔다 오면 그 화면부터
  else start();
}
function sgDraw(){
  const ni = sgInstNeed();
  $('sgInst').style.display = ni ? '' : 'none';
  $('sgNoti').style.display = ni ? 'none' : '';
  $('sgSub').textContent = ni ? '빨간 우체통을 설치하려면 눌러 주세요' : '알림을 받으려면 눌러 주세요';
}
function setupAsk(){
  if (window.RP_NATIVE) return;   // 118번: 설치형은 준비하기 창 없이 휴대폰 창만
  if (LS.get('rp_setup_done', 0) || S.on || LS.get('rp_silver_on', 0)) return;
  if (sgDone2() && !sgInstNeed()) { LS.set('rp_setup_done', 1); LS.set('rp_inst_ask', 0); return; }   // 이미 다 돼 있으면 안 띄워요
  if (Date.now() - LS.get('rp_setup_later', 0) < 864e5) return;   // '나중에' 누르면 하루 뒤에 다시
  if ($('setupOv').classList.contains('show')) { sgDraw(); return; }
  if (document.querySelector('.ov.show')) { setTimeout(setupAsk, 3000); return; }   // 화면 고르기 등 다른 창이 먼저
  sgDraw(); showOv('setupOv');
}
/* 158번: 받은 카드(크리스마스·연하장)는 진짜 접힌 카드처럼 - 봉투에서 나온 카드를 위로 들어 펼치면 위쪽은 그림, 아래쪽은 글, 가운데는 접힌 자국
   · 앱(showReader)과 웹 편지 페이지(letter.html)가 같이 써요 · foot = 맨 아래 줄(날짜·스티커·보낸 사람) */
const CF_HOLLY = '<svg class="cfd-or" viewBox="0 0 96 60"><path d="M6 14Q46 2 90 20" fill="none" stroke="#7a5a35" stroke-width="2"/><g fill="#2f6b3f"><path d="M44 18c-9 1-13 8-22 9 1-5 0-8-4-11 6 1 9-1 11-5 4 3 9 3 15 7z"/><path d="M52 18c2 9 9 13 10 22-5-1-8 0-11 4 1-6-1-9-5-11 3-4 3-9 6-15z"/><path d="M56 15c7-5 14-3 22-7 1 5 3 8 8 9-6 2-8 5-8 9-5-1-13-1-22-11z"/></g><g fill="#c62828"><circle cx="48" cy="17" r="5"/><circle cx="56" cy="22" r="4.6"/><circle cx="46" cy="26" r="4.4"/></g></svg>';
const CF_PLUM = (() => { const f = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">${[0, 72, 144, 216, 288].map(a => `<circle r="5" cy="-6" transform="rotate(${a})" fill="#d8455c"/>`).join('')}<circle r="3" fill="#ffd54f"/></g>`;
  return `<svg class="cfd-or" viewBox="0 0 96 60"><path d="M94 6C70 12 52 26 14 28M58 20l-14 20" fill="none" stroke="#6b4a30" stroke-width="3" stroke-linecap="round"/>${f(30, 26, 1.1)}${f(56, 18, .9)}${f(43, 43, .8)}${f(78, 11, .7)}</svg>`; })();
const CF_SUN = '<svg class="cfd-sun" viewBox="0 0 120 120"><circle cx="60" cy="58" r="26" fill="#d8392f"/><g stroke="#e8a33a" stroke-width="3" stroke-linecap="round"><path d="M60 14v9M29 27l6 7M91 27l-6 7M16 56h9M95 56h9"/></g><path d="M0 92Q24 58 44 82 62 54 84 80 100 64 120 90V120H0z" fill="#33507a"/><path d="M0 104Q30 84 60 100T120 98V120H0z" fill="#1f3556"/></svg>';
function cardFold(L, p, f, foot){
  const ny = p.kind === 'ny', m = SEALS[0].s('#e8c35a'), [x, y, z, r] = p.art || [.5, .5, 2, .66], pc = (c, k) => Math.abs(k - 1) < .03 ? 50 : Math.max(0, Math.min(100, (c * k - .5) / (k - 1) * 100)).toFixed(1);
  const art = ny ? CF_SUN : `<i class="cfd-art" style="background-size:${z * 100}% auto;background-position:${pc(x, z)}% ${pc(y, z * r)}%"></i>`;
  return `<div class="cfd shut" style="${paperVars(p)};--cv:${p.env}">
    <div class="cfd-flap">
      <div class="cfd-pic"></div>
      <div class="cfd-cov"><svg viewBox="-20 -20 40 40">${m}</svg><b>${ny ? 'Happy New Year' : 'Merry Christmas'}</b></div>
    </div>
    <div class="cfd-in rpage" data-pg="0" style="font-family:${f.css}">
      <div class="ptop">To. ${esc(L.to)}</div>
      <div class="lined rbody" style="font-size:${f.size}px">${esc(L.body)}</div>
      <div class="cfd-deco">${art}${ny ? CF_PLUM : CF_HOLLY}</div>
      ${foot}
    </div>
  </div>`;
}
function cardOpen(box){   // 덮인 카드를 잠깐 보여 주고 위로 펼쳐요 (펼치는 중에 누르면 바로)
  const c = box.querySelector('.cfd'); if (!c) return;
  const up = () => { c.classList.remove('shut'); setTimeout(() => c.classList.add('done'), 1500); };
  const t = setTimeout(up, 900); c.querySelector('.cfd-flap').onclick = () => { clearTimeout(t); up(); };
}
