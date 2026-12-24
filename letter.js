/* 빨간 우체통 letter.js - 129번: 편지 쓰기·읽기 코드(함수만) 따로 뺀 파일
   · 편지 쓰기 열기·보내기 · 받는 사람 고르기 · 녹음 · 편지 읽기·읽어 주기 · 보관함·쓰던 편지
   · 이 파일은 index보다 먼저 읽혀요 (함수만 있어요) */

function uidOf(name){
  const mem = Object.entries(roomMembers[room] || {}).filter(([u]) => !me.ids.includes(u));
  const hit = mem.find(([, v]) => v.name === name) || (mem.length === 1 ? mem[0] : null);
  if (hit) return hit[0];
  const m = sorted().slice().reverse().find(x => x.name === name && !isMine(x));
  return m ? m.from : null;
}
function otherName(){ const n = roomName(room); if (n && n !== '새 방' && (n !== me.name || othersIn(room).length)) return n; const o = sorted().slice().reverse().find(m => !isMine(m)); return o ? o.name : '';   }   // 49번: 대화 상대 이름 (내 이름 X)
function attDraw(){
  const L = (W && W.atts) || [];
  $('attList').innerHTML = L.length ? `<div class="latts">${L.map((x, i) => `<div class="latt">${x.kind === 'image' && x.thumb ? `<img src="${esc(x.thumb)}" alt="">` : `<span style="font-size:22px">${x.kind === 'audio' ? '♪' : '📄'}</span>`}<span class="bn">${esc(x.fname)}<small>${fmtSize(x.size || 0)}</small></span><button class="stb" data-attx="${i}">✕</button></div>`).join('')}</div>` : '';
}
function openWriter(data){ lwFrom = false;   // 79번 · 26번: 상대를 안 정해도 열려요 (받는 사람은 편지 쓰기 안에서 고르기)
  W = data || { to: homeOn ? '' : otherName(), body: '', paper: 'tulip', font: 'pen', stickers: ['🌷'], voice: null, draftId: null, align: '' };   // 102번: 튤립 스티커 하나는 기본
  $('wTo').value = W.to; $('wBody').value = W.body; $('wFrom').textContent = who().name; $('wDate').textContent = dayKo() + (window.rpEn ? '' : ' 씀');
  $('wAllBtn').classList.remove('on'); $('wAllBtn').textContent = '☐ 모두';   // 36번
  buildPick(); buildStk(); applyW(); updRec(); attDraw();
  step(2);   // 34번: 바로 편지 쓰기 (편지지·글씨는 위 버튼으로)
  $('writer').classList.add('show'); syncLayer();
  if (typeof wNew === 'function') wNew();   // 102번
  setTimeout(() => { try { if ($('writer').classList.contains('show') && !dictR && wHasTo()) dictate($('wBody'), $('wMic')); } catch (e) {} }, 1100);   // 139번: 받는 사람이 있으면 마이크 저절로 켜짐
}
function step(n){
  $('step1').style.display = n === 1 ? '' : 'none'; $('bar1').style.display = n === 1 ? '' : 'none';
  $('step2').style.display = n === 2 ? '' : 'none'; $('bar2').style.display = n === 2 ? '' : 'none';
  $('wTitle').textContent = n === 1 ? '📮 편지지 · 글씨체 고르기' : '✏ 편지 쓰기';
  $('writer').classList.toggle('w2', n === 2);   // 102번: 쓰기 화면은 제목 줄 없이 편지지가 맨 위
  (n === 1 ? $('step1') : $('step2')).scrollTop = 0;
}
function buildPick(){
  const list = [...PAPERS, ...SHOP.filter(p => gotIds().includes(p.id)), ...myPapers()];
  $('paperGrid').innerHTML = `<button class="pthumb special" data-act="make"><b>＋</b>나만의 편지지<br>만들기</button><button class="pthumb special shop" data-act="shop"><b>🏪</b>편지지 가게</button>` + list.map(p => `<button class="pthumb ${pcls(p)} ${W.paper === p.id ? 'sel' : ''}" data-p="${p.id}" style="${paperVars(p)}"><span>${p.name}</span></button>`).join('');
  const p = paperOf(W.paper);
  $('fontGrid').innerHTML = FONTS.map(f => `<button class="fchip ${W.font === f.id ? 'sel' : ''}" data-f="${f.id}" style="${paperVars(p)};font-family:${f.css};font-size:${f.size - 2}px">못다한 그 말<small>${f.name}</small></button>`).join('');
}
function buildStk(){
  $('stkChips').innerHTML = (W.card ? XSTK : STICKERS).map(s => { const n = W.stickers.filter(x => x === s).length; return `<button class="chip ${n ? 'sel' : ''}" data-s="${s}" style="font-size:22px;padding:3px 9px;position:relative">${s}${n > 1 ? `<i class="stkn">${n}</i>` : ''}</button>`; }).join('');   // 42번: 누른 만큼 개수
}
function applyW(){
  const f = fontOf(W.font);
  const p = paperOf(W.paper);
  $('wPaper').className = 'paperbox ' + pcls(p);
  $('wPaper').setAttribute('style', paperVars(p) + `;font-family:${f.css}`);
  $('wBody').style.fontSize = f.size + 'px';
  $('wBody').classList.toggle('center', W.align === 'center');
  $('alignBtn').classList.toggle('sel', W.align === 'center');
  $('wStk').textContent = W.stickers.join('');
  const c = !!W.card;   // 53번: 카드는 봉투에 담아서 보내요
  $('wSend').style.display = $('wSlow').style.display = c ? 'none' : ''; $('wEnv').style.display = c ? '' : 'none';
  $('wCard').textContent = c ? '🎴' : '🎄'; $('wCard').title = c ? '카드 바꾸기' : '크리스마스 카드 쓰기';
}
function readW(){ W.to = $('wTo').value.trim(); W.body = $('wBody').value; }
function closeWriter(){ stopRec(); $('writer').classList.remove('show'); syncLayer(); peekAfter(); }
async function sendLetterLink(kind, when){
  click(); readW();
  if (!W.body.trim()) { toast('✏ 편지 내용을 다 써 주세요'); $('wBody').focus(); return; }
  if (rec) await stopRec();
  const tn = topName(); if (tn) W.to = tn;   // 54-1번: 맨 위 'OO에게' 이름으로
  if (!W.to) W.to = '친구';   // 42번: 받는 사람은 카톡·문자에서 고르니까 이름 안 적어도 돼요
  const id = W.linkRoom || rid(), u = who(), again = !!W.linkRoom;
  const m = { from: u.uid, name: u.name, type: 'letter', at: Date.now(), read: false,
    letter: { to: W.to, toUid: null, fromName: u.name, body: nameFill(W.body, W.to === '친구' ? '' : W.to), paper: W.paper, paperData: paperDataFor(W.paper), font: W.font, stickers: W.stickers, voice: W.voice, align: W.align || '', tst: W.tstGo || '', deliverAt: when || 0, card: W.env || null, atts: attsOf() } };
  const ck = (CARDS.find(c => c.id === W.paper) || {}).kind;   // 158번: 카톡에 크리스마스 카드 · 연하장 · 편지로 다르게 나오게
  const text = T(ck === 'xmas' ? `🎄 ${u.name}님이 보낸 크리스마스 카드가 왔어요. 눌러서 열어 보세요.` : ck === 'ny' ? `🌅 ${u.name}님이 보낸 연하장이 왔어요. 눌러서 열어 보세요.` : `💌 ${u.name}님이 보낸 편지가 왔어요. 눌러서 열어 보세요.`);
  const ru = roomURL(id), shared = shareTo(kind, location.origin + (ck === 'xmas' ? '/xmas.html' : ck === 'ny' ? '/newyear.html' : '/mail.html') + ru.slice(ru.indexOf('?')) + '&lt=1', text, { f: u.name, t: W.to === '친구' ? '' : W.to });   // 공유 창 먼저
  if (!again) { pushTo(id, m); saveRoom(id, W.to); W.linkRoom = id; }   // 같은 편지를 다시 보내면 같은 링크
  if (W.draftId) setDrafts(getDrafts().filter(x => x.draftId !== W.draftId));
  const sentTo = W.to, sentLetterData = m.letter;
  whenBack(() => {   // 54-1번: 돌아오면 보낸 것으로 → 보낸 편지함 → 창 닫기
    hideOv('envOv'); closeWriter(); W.via = null; W.linkRoom = null; saveSent(sentTo, sentLetterData);   // 61번: 창부터 닫기
    dingdong(); bumpBox(); toast(`📮 ${sentTo === '친구' ? '' : sentTo + '님께 '}보냈어요 · 보낸 편지함에 넣었어요`);
  });
  await shared;
}
function tstHTML(id, big){ const t = TSTAMPS.find(x => x.id === id) || TSTAMPS[0]; return `<span class="tst${big ? ' big' : ''}"><i style="background:linear-gradient(160deg,${t.c[0]},${t.c[1]})">${t.e}<b>${t.n}</b></i></span>`; }
function drawTo(){
  const list = visibleRooms();
  $('toMe').querySelector('.ck').textContent = toSel.has('__me') ? '☑' : '☐';
  $('toList').innerHTML = list.length ? list.map(x => `<div class="mrow" data-to="${x.id}"><span class="ck">${toSel.has(x.id) ? '☑' : '☐'}</span><b>${esc(roomName(x.id))}${dupNo(x.id) ? ` <small class="dupt">${dupNo(x.id)}</small>` : ''}</b></div>`).join('')
    : '<div class="pin-empty">아직 친구가 없어요 · 카톡이나 문자로 보내 주세요</div>';
  const all = list.length && list.every(x => toSel.has(x.id));
  $('toAll').textContent = all ? '☐ 모두 빼기' : '☑ 모두 선택';
  $('toSend').textContent = (W && W.body.trim() ? '📮 보내기' : '✓ 받는 사람 정하기') + (toSel.size ? ' (' + toSel.size + '명)' : '');
}
function saveSent(to, L){ LS.set('rp_sentletters', [...sentL(), { id: 'sent_' + rid(), from: who().uid, name: who().name, type: 'letter', at: Date.now(), read: true, sent: true, letter: { ...L, to } }].slice(-80)); }
function whenBack(fn){   // 카톡·문자에 갔다가 앱으로 돌아오면
  let gone = false, done = false;
  const fin = () => { if (done) return; done = true; document.removeEventListener('visibilitychange', vh); window.removeEventListener('focus', fo); window.removeEventListener('pageshow', fo); try { fn(); } catch (e) { try { closeWriter(); } catch (x) {} } };
  const vh = () => { if (document.hidden) gone = true; else if (gone) setTimeout(fin, 300); };
  document.addEventListener('visibilitychange', vh);
  const fo = () => { if (gone && !document.hidden) setTimeout(fin, 300); };   // 61번: 돌아온 걸 못 알아채도 창이 닫혀요
  window.addEventListener('focus', fo); window.addEventListener('pageshow', fo);
  const pv = setInterval(() => { if (done) return clearInterval(pv); if (gone && !document.hidden) fin(); }, 1500);
  setTimeout(() => { if (!gone) fin(); }, 4000);
}
async function sendPicked(slow, at){
  if (rec) await stopRec();
  const u = who(), ids = W.toIds || [], when = at || (slow ? nextMorning() : 0);
  const mk = to => ({ from: u.uid, name: u.name, type: 'letter', at: Date.now(), read: false,
    letter: { to, toUid: null, fromName: u.name, body: nameFill(W.body, to), paper: W.paper, paperData: paperDataFor(W.paper), font: W.font, stickers: W.stickers, voice: W.voice, align: W.align || '', tst: W.tstGo || '', deliverAt: when, card: W.env || null, atts: attsOf() } });
  ids.forEach(id => { const m = mk(roomName(id)); if (id === room && !homeOn) addMsg(m); else pushTo(id, m); });
  if (ids.length) saveSent(ids.map(roomName).join(', ').slice(0, 40), mk(ids.length > 1 ? '' : roomName(ids[0])).letter);   // 54-1번
  if (W.self) LS.set('rp_selfletters', [...selfL(), { ...mk(u.name), id: 'self_' + rid(), self: true }].slice(-60));
  if (W.draftId) setDrafts(getDrafts().filter(x => x.draftId !== W.draftId));
  closeWriter(); dingdong(); bumpBox(); render.jump = true; queueRender(); updateFlag();
  const n = ids.length + (W.self ? 1 : 0);
  toast(at ? `⏰ ${cardWhen(at)}에 도착해요` : slow ? '🌙 내일 아침 6시에 도착해요' : W.self && !ids.length ? '📝 나에게 편지를 보냈어요 · 우체통에 도착해요' : `📮 ${n}통 보냈어요`);
}
function nextMorning(){ const d = new Date(); d.setDate(d.getDate() + 1); d.setHours(6, 0, 0, 0); return d.getTime(); }
async function sendLetter(slow, at){
  if (!slow && W) W.tstGo = '';   // 71번: 바로 보내기는 일반 우표
  if (rec) await stopRec();
  readW(); at = at || W.at || 0;   // 53번: 봉투에서 정한 시간
  if (!W.body.trim()) { toast('✏ 편지 내용을 다 써 주세요'); $('wBody').focus(); return; }
  if (W.stranger) { stSend(slow); return; }   // 58번: 모르는 사람에게
  if (W.via) { sendLetterLink(W.via, at || (slow ? nextMorning() : 0)); return; }   // 53번
  if ((W.toIds && W.toIds.length) || W.self) { sendPicked(slow, at); return; }
  if (homeOn) {   // 26번: 메인 화면에서 쓴 편지 → 이름이 같은 친구 방, 없으면 고르기
    const hit = W.to && visibleRooms().find(x => roomName(x.id) === W.to);
    if (hit) { W.toIds = [hit.id]; sendPicked(slow, at); return; }
    toast('받는 사람을 골라 주세요'); $('toBtn').click(); return;
  }
  if (!W.to) { toast('받는 사람을 골라 주세요'); $('toBtn').click(); return; }   // 54-1번: 고르기 창(카톡·문자 포함)
  const u = who();
  const m = { from: u.uid, name: u.name, type: 'letter', at: Date.now(), read: false,
    letter: { to: W.to, toUid: uidOf(W.to), fromName: u.name, body: nameFill(W.body, W.to), paper: W.paper, paperData: paperDataFor(W.paper), font: W.font, stickers: W.stickers, voice: W.voice, align: W.align || '', tst: W.tstGo || '', deliverAt: at || (slow ? nextMorning() : 0), card: W.env || null, atts: attsOf() } };
  if (W.draftId) setDrafts(getDrafts().filter(x => x.draftId !== W.draftId));
  saveSent(W.to, m.letter);   // 54-1번
  closeWriter();
  flyToMailbox(m, () => { render.jump = true; addMsg(m); toast(at ? `⏰ ${cardWhen(at)}에 도착해요` : slow ? '🌙 내일 아침 6시에 도착해요' : '📮 편지를 우체통에 넣었어요'); });
}
function flyToMailbox(m, done){
  const fly = $('fly');
  fly.innerHTML = envHTML(m);
  const w = 250, h = 160;
  const sx = innerWidth / 2 - w / 2, sy = innerHeight / 2 - h / 2;
  const r = $('mailbox').getBoundingClientRect();
  const ex = r.left + r.width * .42 - w / 2, ey = r.top + 24 - h / 2;
  fly.style.display = 'block';
  const a = fly.animate([
    { transform: `translate(${sx}px,${sy + 60}px) scale(.4)`, opacity: 0 },
    { transform: `translate(${sx}px,${sy}px) scale(1)`, opacity: 1, offset: .3 },
    { transform: `translate(${sx}px,${sy}px) scale(1)`, opacity: 1, offset: .5 },
    { transform: `translate(${ex}px,${ey - 40}px) scale(.3) rotate(-8deg)`, opacity: 1, offset: .85 },
    { transform: `translate(${ex}px,${ey}px) scale(.12)`, opacity: 0 }
  ], { duration: 1700, easing: 'ease-in-out' });
  a.onfinish = () => {
    fly.style.display = 'none'; fly.innerHTML = '';
    dingdong(); bumpBox();   // 49번: 보낼 때 띵동
    done();
  };
}
function updRec(){
  const has = W && W.voice;
  $('recBtn').style.display = rec ? 'none' : '';
  $('recStop').style.display = rec ? '' : 'none';
  $('recPlay').style.display = has && !rec ? '' : 'none';
  $('recDel').style.display = has && !rec ? '' : 'none';
  $('recBtn').textContent = has ? '🎙 다시 녹음' : '🎙 녹음하기';
  $('recState').classList.toggle('ok', !rec && !!has);
  if (!rec) $('recState').textContent = has ? `✓ 녹음됐어요${W.voiceSec ? ' (' + W.voiceSec + '초)' : ''}` : '';
}
function stopRec(){
  if (!rec || rec.state === 'inactive') return Promise.resolve();
  const p = new Promise(ok => recDone = ok);
  rec.stop(); return p;
}
function pickMime(){
  const list = isIOS ? ['audio/mp4', 'audio/webm;codecs=opus'] : ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'];
  return list.find(t => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t)) || '';
}
function songOn(){
  try { if (mPlayer && mPlayer.getPlayerState && mPlayer.getPlayerState() === 1) return true; } catch (e) {}
  return !tAudio.paused || !rAudio.paused;
}
function letterBgmOn(){
  if (lbgm || songOn()) return;
  let i; do { i = Math.floor(Math.random() * LETTER_BGM.length); } while (i === lbgmLast && LETTER_BGM.length > 1);
  lbgmLast = i; lbgm = loadMedia(LETTER_BGM[i]); lbgm.loop = true; lbgm.volume = LBGM_VOL;
  lbgm.play().catch(() => {});
}
function letterBgmOff(){ if (lbgm) { lbgm.pause(); lbgm = null; } }
function openLetter(m){
  if (!m) return;
  curLetter = m; rustle(.5);   // 48번: 편지 펼치는 소리 조금 작게
  showReader();
}
function showReader(){
  const m = curLetter, L = m.letter, p = lp(L), f = fontOf(L.font);
  $('rStBox').style.display = m.stranger ? '' : 'none';   // 71번: 모르는 사람 편지엔 신고 · 차단
  const rp = $('readPaper'), box = `class="paperbox ${pcls(p)}" style="${paperVars(p)};font-family:${f.css}"`, bc = `lined rbody ${L.align === 'center' ? 'center' : ''}`;
  rp.innerHTML = `<div ${box}><div class="ptop">To. ${esc(L.to)}</div><div class="${bc}" style="font-size:${f.size}px">${esc(L.body)}</div></div>`;
  rp.style.animation = 'none'; void rp.offsetWidth; rp.style.animation = '';
  $('rVoice').style.display = L.voice ? '' : 'none';
  $('rReply').style.display = isMine(m) || m.sample || m.welcome ? 'none' : '';
  $('rInvite').style.display = 'none';   // 75번: 친구 초대는 편지 맨 끝 (카톡 · 문자)
  showOv('readOv'); $('readOv').scrollTop = 0;
  const cf = pcls(p) === 'card' && !m.welcome; rp.classList.toggle('cardin', cf);   // 158번: 카드는 장을 나누지 않고 접힌 카드로
  const pg = cf ? [L.body || ''] : letterPages(rp.querySelector('.rbody'), L.body || ''), N = pg.length; showReader.pages = pg;   // 42번: 길면 한 장, 두 장… 나눠서
  const spkSvg = $('wSpk') ? $('wSpk').innerHTML : '🔊';   // 128번: 하단 한 줄 = 날짜 · 튤립 · 스피커 · 쓴 사람
  const ftH = i => `<div class="rpft">
      <span class="rpd">${i === N - 1 ? dayKo(m.at || L.at) : ''}</span>
      <span class="rpt">${i === N - 1 ? ((L.stickers && L.stickers.length ? esc([].concat(L.stickers).join('')) : '🌷')) : ''}</span>
      <button type="button" class="rpspk2" data-rpg="${i}" title="${i === 0 ? '처음부터 끝까지 읽어 주기' : '이 장 읽어 주기'}">${spkSvg}</button>
      <span class="rpf">${i === N - 1 ? `<span class="pfrom">${esc(L.fromName)}</span>` : ''}${N > 1 ? `<span class="pno">${i + 1} / ${N}장</span>` : ''}</span>
    </div>`;
  rp.innerHTML = cf ? cardFold(L, p, f, ftH(0)) : pg.map((t, i) => `<div class="paperbox ${pcls(p)} rpage" data-pg="${i}" style="${paperVars(p)};font-family:${f.css}">
    ${i === 0 ? `<div class="ptop">To. ${esc(L.to)}</div>` : ''}
    <div class="${bc}" style="font-size:${f.size}px">${esc(t)}</div>
    ${i === N - 1 && m.welcome ? `<div class="wlinv wl2"><div class="wlb"><button data-wl2="rp" title="빨간 우체통 친구"><img src="icon-192.png" alt="빨간 우체통"></button><button data-wl2="kakao" title="카톡 친구">${ICON_KAKAO}</button><button data-wl2="sms" title="문자 친구">${ICON_SMS}</button></div><div class="wlt">누구에게 편지 쓸까요?</div></div>` : ''}
    <div class="rpgap"></div>
    ${ftH(i)}
  </div>`).join('');
  if (cf) cardOpen(rp);
  if (L.atts && L.atts.length) rp.insertAdjacentHTML('beforeend', `<div class="latts"><div class="lab2">📎 함께 온 파일 ${L.atts.length}개</div>${L.atts.map((x, i) => `<div class="latt">${x.kind === 'image' && x.thumb ? `<img src="${esc(x.thumb)}" alt="" data-laopen="${i}">` : `<span class="bic" style="font-size:24px" data-laopen="${i}">${x.kind === 'audio' ? '♪' : x.kind === 'video' ? '🎬' : '📄'}</span>`}<span class="bn" data-laopen="${i}">${esc(x.fname || '파일')}<small>${fmtSize(x.size || 0)}</small></span><button class="fsv" data-lasave="${i}" title="내 폰에 저장">${IC_DN}</button><button class="fsv" data-lashare="${i}" title="공유">${IC_UP}</button></div>`).join('')}</div>`);   // 65번
  if (!(L.paper === 'plain' && L.font === 'gothic')) letterBgmOn();   // 78번: 일반 편지는 배경음악 없이
  if (L.voice) setTimeout(playVoice, 1000);
  // 106번: '스피커를 켤까요?' 창은 없앴어요 (읽어 주기는 위쪽 스피커 버튼으로)
  markRead(m);
}
function lrAsk(){ let d = $('lrAsk'); if (!d) { d = document.createElement('div'); d.id = 'lrAsk'; d.innerHTML = '<span>🔊 스피커를 켤까요?</span><button class="y" data-lr="on">켤게요</button><button data-lr="no">아니요</button>'; document.body.appendChild(d); d.addEventListener('click', e => { const b = e.target.closest('[data-lr]'); if (!b) return; lrHide(); if (b.dataset.lr === 'on') { const p = document.querySelector('#readPaper [data-rpg="0"]'); if (p) p.click(); } else click(); }); } return d; }
function lrHide(){ clearTimeout(lrT); const d = $('lrAsk'); if (d) d.classList.remove('show'); }
function letterPages(el, body){
  const max = rpLines() * 34 + 4, fits = t => { el.textContent = t; return el.scrollHeight <= max; };
  if (!el || !el.offsetWidth || fits(body)) return [body];
  const out = []; let rest = body;
  while (rest && out.length < 30) {
    if (fits(rest)) { out.push(rest); rest = ''; break; }
    let lo = 1, hi = rest.length;
    while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (fits(rest.slice(0, mid))) lo = mid; else hi = mid - 1; }
    let cut = lo; const sp = Math.max(rest.lastIndexOf('\n', lo), rest.lastIndexOf(' ', lo));
    if (sp > lo * .6) cut = sp + 1;
    out.push(rest.slice(0, cut)); rest = rest.slice(cut).replace(/^\n/, '');
  }
  if (rest) out.push(rest);
  return out;
}
function playVoice(){
  if (!curLetter || !curLetter.letter.voice) return;
  if (voiceAudio) voiceAudio.pause();
  voiceAudio = new Audio(curLetter.letter.voice);
  musicDuck(true);
  voiceAudio.onended = () => musicDuck(false);
  voiceAudio.play().catch(() => musicDuck(false));
}
function closeReader(){ rdStop(); lrHide(); letterBgmOff(); if (voiceAudio) voiceAudio.pause(); if ('speechSynthesis' in window) speechSynthesis.cancel(); musicDuck(false); hideOv('readOv'); peekAfter(); }
function sayTxt(parts, stopIfBusy){
  if (!('speechSynthesis' in window)) { toast('이 화면에서는 읽어 주기가 안 돼요 (크롬으로 열어 주세요)'); return; }
  const ss = speechSynthesis; if (stopIfBusy && ss.speaking) { ss.cancel(); musicDuck(false); return; }
  parts = parts.map(t => String(t || '').trim()).filter(Boolean); if (!parts.length) return;
  const v = koVoice(); musicDuck(true);
  parts.forEach((t, i) => { const u = new SpeechSynthesisUtterance(t); u.lang = RPL; u.rate = TTS_RATE; if (v) u.voice = v; if (i === parts.length - 1) u.onend = () => musicDuck(false); u.onerror = () => musicDuck(false); ss.speak(u); });
}
function arMark(){ const b = document.querySelector('#plusMenu [data-tg="aread"]'); if (b) b.classList.toggle('on', !!LS.get('rp_autoread', 1)); }
function readAloud(){
  if (!('speechSynthesis' in window)) { toast('이 화면에서는 읽어 주기가 안 돼요 (크롬으로 열어 주세요)'); return; }
  const ss = speechSynthesis;
  if (ss.speaking) { ss.cancel(); musicDuck(false); return; }   // 읽는 중에 누르면 멈춤
  if (voiceAudio) voiceAudio.pause();
  const L = curLetter.letter;
  const parts = [`${L.to}에게.`, ...L.body.split(/\n+/).map(t => t.trim()).filter(Boolean), `${L.fromName} 씀.`];
  const v = koVoice();
  musicDuck(true);
  ss.cancel();
  setTimeout(() => {
    parts.forEach((t, i) => {
      const u = new SpeechSynthesisUtterance(t);
      u.lang = RPL; u.rate = TTS_RATE; if (v) u.voice = v;
      if (i === parts.length - 1) u.onend = () => musicDuck(false);
      u.onerror = e => { musicDuck(false); if (e.error !== 'interrupted' && e.error !== 'canceled') toast('읽기가 안 돼요 (휴대폰 설정 → 텍스트 음성 변환에서 한국어 확인)'); };
      ss.speak(u);
    });
  }, 400);
}
function koVoice(){
  const list = koVoices(), saved = LS.get('rp_voice', '');
  const pick = list.find(x => x.voiceURI === saved || x.name === saved);
  if (pick) return pick;
  const score = x => (/natural|neural|online|premium|enhanced|wavenet/i.test(x.name) ? 4 : 0) + (/google/i.test(x.name) ? 2 : 0) + (/samsung/i.test(x.name) ? 2 : 0) + (x.localService === false ? 1 : 0);
  return list.slice().sort((a, b) => score(b) - score(a))[0] || null;
}
function hashN(s, n){ let h = 0; for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) | 0; return ((h % n) + n) % n; }
function showPanel(id, on){
  $(id).classList.toggle('show', on);
  if (id === 'videoPanel') { document.body.classList.toggle('watch', on); if (on) { document.documentElement.style.setProperty('--fh', document.querySelector('footer').offsetHeight + 'px'); drawVChat(); } }
}
function closeMenus(){ ['plusMenu', 'tgMenu', 'gameMenu', 'fileMenu', 'topMenu', 'micMenu', 'grpMenu'].forEach(id => $(id).classList.remove('show')); $('plusBtn').classList.remove('on'); menuDim(); }
function menuDim(){ const on = !!document.querySelector('.pmenu.show,#morePanel.show'); if (document.body.classList.contains('menuon') !== on) { document.body.classList.toggle('menuon', on); syncLayer(); } }
function toggleMenu(id, e){ e.stopPropagation(); click(); const on = !$(id).classList.contains('show'); closeMenus(); $('morePanel').classList.remove('show'); $(id).classList.toggle('show', on); if (id === 'plusMenu') $('plusBtn').classList.toggle('on', on); menuDim(); }
function drawDrafts(){
  const ds = getDrafts();
  $('draftList').innerHTML = ds.length ? ds.map(d => `<div class="drow">
    <div class="dt">To. ${esc(d.to || '(받는 사람 없음)')}<br><small>${esc(d.body.split('\n')[0].slice(0, 22))} · ${fmtDate(d.savedAt)} ${fmtTime(d.savedAt)}</small></div>
    <button data-edit="${d.draftId}">이어 쓰기</button><button data-del="${d.draftId}">지우기</button></div>`).join('')
    : '<div class="empty">임시 저장한 편지가 없어요</div>';
}
function copy(t){
  if (navigator.clipboard) navigator.clipboard.writeText(t).then(() => toast('복사했어요'), () => fallbackCopy(t));
  else fallbackCopy(t);
}
function fallbackCopy(t){ const a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); toast('복사했어요'); } catch (e) {} a.remove(); }
