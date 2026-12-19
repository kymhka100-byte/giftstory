/* 131번: 큰 글씨일 때 홈 화면(문구 잘림·편지 쓰기 내려감·＋ 잘림·입력칸 글씨) 바로잡음 · 하단 우체통 하얀 바탕 빼고 그림만 */
/* 130번: 종류 아이콘 상자 없이 색만·같은 크기·10초마다 차례로 반짝(글 쓰면 멈춤) · 하단 맨 왼쪽 '이름' 버튼(홈 뺌, "이름"이라고 말해도 들어감) · 보내기 글씨 들어오면 색 차오름 · 여러 사람이면 예시 글 {이름} · 홈 하단 하얀 우체통 · 편지함 메뉴·더보기 아이콘만 · 큰 글씨·의견은 더보기 안으로 · 비밀 대화방 없앰 · 할 일·일기장 분리 */
/* 129번: 편지 쓰기 편지지 끝까지(밑 까만 자리 없앰) · 종류 아이콘 크게 · 친구 부르기 창(하얀 우체통·글씨 없이·초대 칸·어르신 초대 뺌) · 홈 ＋ 밝고 크게 말풍선 바로 왼쪽 · 새 말풍선 밀려 나옴 */
/* 128번: 편지 읽기 - 편지지 한 장 화면 가득 · 하단 한 줄(날짜·튤립·스피커·쓴 사람) · 읽는 장 따라 넘어가기 · 첫 편지 아이콘 위 · 글 밑 */
/* 127번: 위 종류 버튼 줄·안내 글 없앰 → To. 줄 오른쪽 색 아이콘 4개 · 마이크·스피커 켜지면 모두 같은 빨강 · 받는 사람 창 우체통 = 하얀 바탕 그림 */
/* ===== 125번: 출시용 편지 쓰기 · 읽기 (letter2.js) =====
   - 편지 쓰기: 맨 위 종류 버튼(흐린 예시) · 하단 고정 마이크·스피커·보내기·홈 · 꾸미기 다 뺌 · 튤립 하나
   - 보내기: 지금 보내기 / 내일 아침 6시에 보내기
   - 카톡·문자: 받는 분 이름 먼저 → 다 쓰고 보내기 누르면 카톡·문자로
   - 첫 편지: '누구에게 편지 쓸까요?' 밑 아이콘 3개 · 오른쪽 위 X = 홈
   - 편지 읽기: 하단 답장·스피커 (스피커 = 보고 있는 장만, 첫 장이면 끝까지) */
(() => {
  FONTS.push({ id: 'gaegu', name: '예쁜 손글씨', css: "'Gaegu',cursive", size: 25 });
  FONTS.push({ id: 'gaegu_w', name: '예쁜 손글씨 (첫 편지)', css: "'Gaegu',cursive", size: 20 });   // 126번: 첫 편지가 한 장에 들어가게

  /* ---------- 종류별 예시 ---------- */
  const KINDS = [
    { k: 'friend', t: '친구에게', ex: n => `${n}에게

잘 지내고 있지?
요즘 문득 네 생각이 나서 이렇게 편지를 써.

함께 웃고 떠들던 날들이
아직도 어제 일처럼 생생해.

바쁘다는 핑계로 연락이 뜸했지만
마음은 늘 너를 응원하고 있어.

조만간 얼굴 보면서 밥 한 끼 하자.
늘 건강하고, 행복하길 바랄게.` },
    { k: 'close', t: '지인께', ex: n => `${n}께

그동안 잘 지내셨지요?
날씨가 많이 쌀쌀해졌는데 건강은 어떠신지요.

늘 따뜻하게 대해 주셔서
마음속으로 많이 고마웠습니다.

자주 연락드리지 못해 죄송한 마음에
이렇게 짧은 편지로 안부를 전합니다.

늘 건강하시고 좋은 일만 가득하시길 바랍니다.` },
    { k: 'thanks', t: '감사의 편지', ex: n => `늘 고마운 ${n}께

힘들 때마다 말없이 곁에 있어 준 것,
따뜻한 말 한마디로 마음을 녹여 준 것,
하나하나 다 기억하고 있어요.

그동안 고맙다는 말을
제대로 못 한 것 같아 이렇게 적어요.

정말 고마워요. 진심으로요.
늘 행복하세요.` },
    { k: 'family', t: '가족에게', ex: n => `사랑하는 ${n}에게

늘 곁에 있어서
고마운 줄 모르고 지냈네요.

말로는 쑥스러워 잘 못 했지만
항상 사랑하고, 고마워요.

밥 잘 챙겨 먹고, 아프지 말아요.
우리 가족 모두 늘 건강하길 바라요.` }
  ];
  const KICO = {   // 127번: 글씨 없이 색이 들어간 아이콘
    friend: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="#ffe08a" stroke="#e0a100" stroke-width="1.6"/><circle cx="9" cy="10.3" r="1.1" fill="#7a4a00"/><circle cx="15" cy="10.3" r="1.1" fill="#7a4a00"/><path d="M8.3 14.2q3.7 3.4 7.4 0" fill="none" stroke="#7a4a00" stroke-width="1.6" stroke-linecap="round"/></svg>',
    close: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8.2" r="4" fill="#bfe3ff" stroke="#3a8ad6" stroke-width="1.6"/><path d="M4.5 20.5a7.5 7.5 0 0 1 15 0z" fill="#bfe3ff" stroke="#3a8ad6" stroke-width="1.6" stroke-linejoin="round"/></svg>',
    thanks: '<svg viewBox="0 0 24 24"><path d="M12 20.3S3.5 15.2 3.5 9.3A4.3 4.3 0 0 1 12 7.4a4.3 4.3 0 0 1 8.5 1.9c0 5.9-8.5 11-8.5 11z" fill="#ffc2cf" stroke="#e0466e" stroke-width="1.6" stroke-linejoin="round"/></svg>',
    family: '<svg viewBox="0 0 24 24"><path d="M3.5 11.2 12 4l8.5 7.2" fill="none" stroke="#e07a20" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M6 10v10h12V10" fill="#ffd9b0" stroke="#e07a20" stroke-width="1.6" stroke-linejoin="round"/><path d="M12 18.2s-2.6-1.5-2.6-3.2a1.3 1.3 0 0 1 2.6-.4 1.3 1.3 0 0 1 2.6.4c0 1.7-2.6 3.2-2.6 3.2z" fill="#e0466e"/></svg>'
  };
  let kind = 'friend';
  const nm = () => { const v = (($('wTo') && $('wTo').value) || (W && W.to) || '').trim(); if (/모든 친구|,/.test(v)) return NAME_TAG; return !v || v === '모르는 분' ? '소중한 분' : v; };   // 130번: 여러 사람이면 {이름}
  const exNow = () => (KINDS.find(x => x.k === kind) || KINDS[0]).ex(nm());
  function exSet(){ W_EX = exNow(); try { wExDraw(); } catch (e) {} kindDraw(); }

  /* ---------- 편지 쓰기 화면 고치기 ---------- */
  const st = document.createElement('style');
  st.textContent = `
#step2 .chips,#step2 .lab,#step2 .shopgo,#step2 #attList,#step2 .wico,#step2 .wtopchips,#writer #bar2{display:none!important}
#wKinds{display:inline-flex;gap:5px;align-items:center;flex:none;margin-left:4px}
#wKinds button{width:30px;height:30px;min-height:0;padding:0;border:none!important;background:none!important;box-shadow:none!important;opacity:.8;transition:transform .15s}
#wKinds button svg{width:30px;height:30px;display:block}
#wKinds button.sel{opacity:1;transform:scale(1.18);filter:drop-shadow(0 0 3px rgba(224,50,47,.55))}
#wPaper .ptop.wto{padding-right:2px!important}
#wTo.l2name{background:rgba(255,230,80,.25);border-bottom:2px solid #e0322f;animation:l2blink 1s infinite}
@keyframes l2blink{50%{background:rgba(255,230,80,.05)}}
#wMbar{bottom:calc(14px + env(safe-area-inset-bottom))!important;gap:14px!important}
#writer #step2{padding-bottom:110px}
#wMbar .umic{background:#ff6b6b!important;border-color:#ff6b6b!important;color:#fff!important}
#wMbar .uspk{background:#ffb938!important;border-color:#ffb938!important;color:#fff!important}
#wMbar .ugo{background:#22c55e!important;border-color:#22c55e!important;color:#fff!important}
#wMbar .uhome{background:#4a8cff!important;border-color:#4a8cff!important;color:#fff!important}
#micBtn.on,.umic.on,.uspk.on,.mic.on,.tkmic.on,.tksp.on,.sv-mic.on,#wMbar .umic.on,#wMbar .uspk.on,#rMbar .uspk.on,#dyMbar .umic.on,#dyMbar .uspk.on,.tdqB .umic.on,.tdqB .uspk.on{background:#e0322f!important;border-color:#ff8a86!important;color:#fff!important;filter:none!important;animation:svpulse 1.4s infinite!important}
#wMbar button{border-radius:50%!important;display:inline-flex;align-items:center;justify-content:center;padding:0!important}
#wMbar svg{fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}
#wMbar .umic svg,#wMbar .uspk svg{fill:revert;stroke:revert}
#wFrom,#readPaper .pfrom{font-family:'Nanum Pen Script',cursive!important;font-size:30px}
#l2When .panel{max-width:340px;text-align:center}
#l2When h2{font-size:19px;margin:4px 0 14px}
#l2When .l2b{display:block;width:100%;margin:8px 0;padding:14px;border-radius:12px;font-size:17px;border:1px solid #444;background:#26262c;color:#fff}
#l2When .l2b.p{background:#4a8cff;border-color:#4a8cff}
#l2When .l2c{background:none;border:none;color:#aaa;font-size:15px;margin-top:6px}
.wl2 .wlt{font-size:19px;text-align:center}
.wl2 .wlb{display:flex;justify-content:center;gap:18px;margin-top:10px}
.wl2 .wlb button{width:56px;height:56px;padding:0;border:none!important;background:none!important;box-shadow:none}
.wl2 .wlb button svg{width:56px;height:56px;display:block}
#rX{position:fixed;top:calc(10px + env(safe-area-inset-top));right:12px;z-index:70;width:40px;height:40px;border-radius:50%;border:none;background:rgba(0,0,0,.45);color:#fff;font-size:22px;line-height:40px;padding:0}
#readOv:not(.show) #rX{display:none}
#rMbar .ureply{background:#4a8cff!important;border-color:#4a8cff!important;color:#fff!important;font-size:15px;font-weight:700}
footer #micBtn,footer #sendBtn,footer #camBtn{width:40px!important;height:40px!important;border-radius:50%!important}
footer #sendBtn{border-radius:12px!important}
footer #micBtn svg,footer #sendBtn svg,footer #camBtn svg{width:24px!important;height:24px!important}
footer #camBtn:active,footer #camBtn.on{background:#e0322f!important;border-radius:50%}
`;
  document.head.appendChild(st);

  const step2 = $('step2'), paper = $('wPaper');
  const bar = document.createElement('span'); bar.id = 'wKinds';   // 127번: To. 줄 오른쪽에 가지런히 (글씨 없이 아이콘)
  bar.innerHTML = KINDS.map(x => `<button type="button" data-wk="${x.k}" title="${x.t}" aria-label="${x.t}">${KICO[x.k]}</button>`).join('');
  paper.querySelector('.ptop.wto').appendChild(bar);
  function kindDraw(){ bar.querySelectorAll('[data-wk]').forEach(b => b.classList.toggle('sel', b.dataset.wk === kind)); }
  bar.addEventListener('click', e => { const b = e.target.closest('[data-wk]'); if (!b) return; e.stopPropagation(); click(); kind = b.dataset.wk; exSet(); toast((KINDS.find(x => x.k === kind) || {}).t + ' 예시'); });
  $('wTo').addEventListener('input', () => { if (W) W.to = $('wTo').value.trim(); exSet(); });
  $('wExGo').onclick = e => { e.preventDefault(); click(); if (!wHasTo()) { wAskTo(); return; } const t = exNow(); $('wBody').value = t; W.body = t; wExDraw(); };

  /* 하단 고정 버튼: 마이크 · 스피커 · 보내기 · 홈 */
  const mb = $('wMbar');
  mb.insertAdjacentHTML('beforeend', `<button type="button" class="ugo" id="wGo" title="보내기"><svg viewBox="0 0 24 24" width="24" height="24"><path d="M2.5 11.2 21 3.2c.6-.3 1.2.3.9.9l-8 18.5c-.3.7-1.3.6-1.4-.1l-1.6-7.4-7.4-1.6c-.7-.1-.8-1.1-.1-1.4z"/></svg></button><button type="button" class="uhome" id="wHome" title="홈으로"><svg viewBox="0 0 24 24" width="24" height="24"><path d="M3.5 11 12 4l8.5 7"/><path d="M6 9.5V20h12V9.5"/><path d="M10 20v-5h4v5"/></svg></button>`);

  /* 보내기 시간 고르기 창 */
  document.body.insertAdjacentHTML('beforeend', `<div class="ov" id="l2When"><div class="panel"><h2>언제 보낼까요?</h2><button class="l2b p" id="l2Now">지금 보내기</button><button class="l2b" id="l2Am">내일 아침 6시에 보내기</button><button class="l2c" id="l2No">취소</button></div></div>`);
  $('wGo').onclick = () => {
    click(); readW();
    if (W.card) { $('wEnv').click(); return; }
    if (!W.body.trim()) { toast('✏ 편지 내용을 써 주세요'); return; }
    if (!wHasTo()) { toast('받는 사람을 골라 주세요'); $('toBtn').onclick(); return; }
    showOv('l2When');
  };
  $('l2Now').onclick = () => { click(); hideOv('l2When'); W.env = null; sendLetter(false); };
  $('l2Am').onclick = () => { click(); hideOv('l2When'); W.env = null; W.tstGo = ''; sendLetter(true); };
  $('l2No').onclick = () => { click(); hideOv('l2When'); };
  $('wHome').onclick = () => {
    click(); readW();
    if (W.body.trim()) { const d = { ...W, draftId: W.draftId || rid(), savedAt: Date.now() }; setDrafts([d, ...getDrafts().filter(x => x.draftId !== d.draftId)]); try { updateFlag(); } catch (e) {} toast('📝 쓰던 편지에 넣어 두었어요'); }
    closeWriter(); if (!homeOn) goHome(); try { syncLayer(); } catch (e) {}
  };

  /* 카톡·문자: 받는 분 이름을 먼저 (나중에 보내기 누르면 카톡·문자로) */
  function nameMode(){
    const t = $('wTo'); t.readOnly = false; t.placeholder = '받는 분 이름'; t.classList.add('l2name');
    if (W && (W.to === '친구' || /모든 친구/.test(W.to || ''))) { W.to = ''; t.value = ''; }
    setTimeout(() => { try { t.focus(); } catch (e) {} }, 250);
    toast(`${W.via === 'kakao' ? '카톡' : '문자'}으로 보내요 · 받는 분 이름을 먼저 써 주세요`);
    exSet();
  }
  function nameOff(){ const t = $('wTo'); t.readOnly = true; t.placeholder = '받는 사람'; t.classList.remove('l2name'); }
  $('wTo').addEventListener('blur', () => $('wTo').classList.remove('l2name'));
  document.addEventListener('click', e => { if (e.target && e.target.id === 'wTo' && W && W.via) e.stopPropagation(); }, true);   // 카톡·문자일 땐 이름 칸을 눌러도 고르기 창 대신 이름 쓰기
  $('toOv').addEventListener('click', e => { const b = e.target.closest('[data-tvia]'); if (b && W && W.via && !(W.body || '').trim()) nameMode(); });

  const ow = openWriter;
  window.openWriter = function(d){
    ow(d); nameOff(); kind = 'friend';
    W.stickers = ['🌷']; try { applyW(); } catch (e) {}   // 꾸미기는 빼고 튤립 하나
    exSet();
    // 126번: 편지지가 먼저 · 받는 사람 창은 편지지(예시)를 누르거나 받는 분 칸을 누를 때
  };
  openWriter = window.openWriter;

  /* ---------- 첫 편지: 아이콘 3개 · 편지 읽기 하단 답장·스피커 · 오른쪽 위 X ---------- */
  $('readPaper').addEventListener('click', e => {
    const b = e.target.closest('[data-wl2]'); if (!b) return;
    e.stopPropagation(); click(); const k = b.dataset.wl2;
    closeReader(); openWriter({ to: '', body: '', paper: 'tulip', font: 'pen', stickers: ['🌷'], voice: null, draftId: null, align: '' });
    if (k === 'rp') { setTimeout(() => $('toBtn').onclick(), 300); return; }
    W.via = k; W.toIds = null; W.self = false; nameMode();
  }, true);
  const rx = document.createElement('button'); rx.id = 'rX'; rx.type = 'button'; rx.textContent = '✕'; rx.title = '홈으로';
  $('readOv').appendChild(rx);
  rx.onclick = () => { click(); closeReader(); if (!homeOn) goHome(); try { syncLayer(); } catch (e) {} };

  const rm = $('rMic'); rm.classList.remove('umic'); rm.classList.add('uspk', 'ureply'); rm.title = '답장 쓰기'; rm.textContent = '답장';
  rm.onclick = () => { if (!curLetter || isMine(curLetter) || curLetter.sample || curLetter.welcome) { toast('이 편지에는 답장할 수 없어요'); return; } click(); $('rReply').onclick(); };   // 마이크는 자동으로 안 켜요
  const sr = showReader;
  window.showReader = function(){ sr(); const m = curLetter; rm.style.display = !m || isMine(m) || m.sample || m.welcome ? 'none' : '';
    const wl = !!(m && m.welcome); $('rTTS').parentNode.style.display = wl ? 'none' : ''; $('rClose').parentNode.style.display = wl ? 'none' : ''; };   // 126번: 첫 편지 밑 예전 '편지 읽기'·'닫기' 버튼 빼기
  showReader = window.showReader;
  $('rSpk').onclick = () => {   // 보고 있는 장만 읽어 주기 (첫 장이면 끝까지)
    const ss = window.speechSynthesis;
    if (ss && (ss.speaking || $('rSpk').classList.contains('on'))) { ss.cancel(); $('rSpk').classList.remove('on'); try { musicDuck(false); } catch (e) {} return; }
    const pages = [...document.querySelectorAll('#readPaper .rpage')]; let best = null, bv = -1;
    pages.forEach(p => { const r = p.getBoundingClientRect(), v = Math.min(r.bottom, innerHeight) - Math.max(r.top, 0); if (v > bv) { bv = v; best = p; } });
    const b = (best || document).querySelector('[data-rpg]');
    if (b) b.click(); else $('rTTS').click();
    $('rSpk').classList.add('on');
  };

  /* ---------- 126번: '누구에게 보낼까요?' 창 - 예전처럼 친구 목록 + 그림 아이콘 3개 (글자 없이) ---------- */
  const st2 = document.createElement('style');
  st2.textContent = `
#toOv .panel{background:#111114;border:1px solid #3a3a40}
#toOv h2{font-size:19px;margin:2px 0 12px}
#toOv #toAll,#toOv .mrow{display:flex;align-items:center;gap:10px;width:100%;box-sizing:border-box;margin:0 0 8px;padding:11px 14px;min-height:0;border-radius:10px;border:1px solid rgba(255,255,255,.55);background:#000;color:#fff;font-size:16px;font-weight:600;text-align:left;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;box-shadow:none}
#toOv .mrow b{font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}
#toOv .mrow .ck{flex:none}
#toOv #toList{max-height:38vh;overflow-y:auto}
#toOv #toStranger,#toOv .tvia{display:none!important}
#toIcons{display:flex;justify-content:center;gap:22px;margin:12px 0 14px}
#toIcons button{width:56px;height:56px;padding:0;border:none;background:none;box-shadow:none}
#toIcons svg{width:56px;height:56px;display:block}
#toOv #toSend,#toOv [data-close]{width:100%;margin:0 0 8px;padding:12px;border-radius:10px;font-size:16px;white-space:nowrap;box-shadow:none}
#toOv #toSend{background:#e0322f;border:1px solid #e0322f;color:#fff}
#toOv [data-close]{background:#000;border:1px solid rgba(255,255,255,.55);color:#fff}
#readOv .panel{padding-bottom:96px}
#lhBubs > .hb.add{position:static!important;width:30px!important;height:30px!important;font-size:18px!important;margin-right:2px;flex:none}
`;
  document.head.appendChild(st2);
  const ti = document.createElement('div'); ti.id = 'toIcons';
  ti.innerHTML = `<button type="button" data-toi="post" title="빨간 우체통 친구 찾기"><img src="icon-192.png" alt="빨간 우체통" style="width:56px;height:56px;border-radius:14px;background:#fff;display:block"></button><button type="button" data-tvia="kakao" title="카톡">${ICON_KAKAO}</button><button type="button" data-tvia="sms" title="문자">${ICON_SMS.replace(/smsG/g, 'smsG2')}</button>`;   // 그림 속 이름이 겹치면 문자 아이콘이 안 보여요
  $('toSend').parentNode.insertBefore(ti, $('toSend'));
  ti.querySelector('[data-toi]').onclick = e => { e.stopPropagation(); click(); hideOv('toOv'); try { nkOpen(); } catch (x) { $('tmFind').click(); } };
  const dt = drawTo;
  window.drawTo = function(){ dt(); const list = visibleRooms(), all = list.length && list.every(x => toSel.has(x.id)); $('toAll').textContent = (all ? '☑' : '☐') + ' 모두 선택'; };   // 체크 안 된 상태로 보이게
  drawTo = window.drawTo;

  /* ---------- 128번: 편지 읽기 - 편지지 한 장이 화면에 꽉 차게 · 하단 한 줄(날짜·튤립·스피커·쓴 사람) · 첫 편지 아이콘 바로 밑 글 ---------- */
  const st3 = document.createElement('style');
  st3.textContent = `
#readOv{padding:0!important}
#readOv .panel{max-height:none!important;height:100%;height:100dvh;padding:0!important;padding-bottom:76px!important;box-sizing:border-box;scroll-behavior:smooth}
#readOv.rdwl .panel{padding-bottom:0!important}
#readOv .rpage{min-height:calc(100vh - 76px);min-height:calc(100dvh - 76px);box-sizing:border-box;display:flex;flex-direction:column;margin:0 0 8px;border-radius:4px}
#readOv.rdwl .rpage{min-height:100vh;min-height:100dvh}
#readOv .rpage .rbody{flex:none}
#readOv .rpgap{flex:1 1 auto;min-height:6px}
#readOv .rpft{display:flex;align-items:center;gap:8px;padding-top:8px;margin-top:6px;border-top:1px dashed rgba(0,0,0,.18);position:relative;z-index:1}
#readOv .rpd{flex:0 1 auto;font-size:12px;opacity:.65;font-family:'Noto Sans KR',sans-serif;white-space:nowrap}
#readOv .rpt{flex:none;font-size:24px;line-height:1}
#readOv .rpspk2{flex:none;width:46px;height:46px;min-height:0;padding:0;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;background:#ffb938!important;border:none!important;color:#fff!important;box-shadow:0 2px 8px rgba(0,0,0,.25)}
#readOv .rpspk2 svg{width:24px;height:24px}
#readOv .rpspk2.on{background:#e0322f!important;animation:svpulse 1.4s infinite}
#readOv .rpf{flex:1 1 0;text-align:right;min-width:0;display:flex;flex-direction:column;align-items:flex-end}
#readOv .rpf .pfrom{margin:0;font-size:24px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
#readOv .rpf .pno{padding:0;font-size:12px}
#readOv #rSpk{display:none!important}
#readOv .wl2{margin:14px 0 4px}
#readOv .wl2 .wlb{gap:22px;margin:0 0 8px}
#readOv .wl2 .wlb button{width:66px;height:66px;border-radius:18px;overflow:hidden;filter:drop-shadow(0 4px 8px rgba(0,0,0,.28));animation:wlpop 2.4s ease-in-out infinite}
#readOv .wl2 .wlb button:nth-child(2){animation-delay:.3s}
#readOv .wl2 .wlb button:nth-child(3){animation-delay:.6s}
#readOv .wl2 .wlb button svg,#readOv .wl2 .wlb button img{width:66px;height:66px;display:block;border-radius:18px}
#readOv .wl2 .wlb button img{background:#fff}
#readOv .wl2 .wlt{font-size:20px;font-weight:700}
@keyframes wlpop{0%,70%,100%{transform:scale(1)}80%{transform:scale(1.12)}90%{transform:scale(.97)}}
`;
  document.head.appendChild(st3);
  const sr2 = showReader;
  window.showReader = function(){ sr2(); $('readOv').classList.toggle('rdwl', !!(curLetter && curLetter.welcome)); };
  showReader = window.showReader;

  /* ---------- 129번: 편지 쓰기 편지지를 끝까지 · 종류 아이콘 크게 · 친구 부르기 창 정리 · 홈 ＋ 말풍선 바로 왼쪽 ---------- */
  const st4 = document.createElement('style');
  st4.textContent = `
#writer #step2{padding-bottom:0!important}
#writer #wPaper{min-height:100%;min-height:calc(100dvh - 8px);box-sizing:border-box;padding-bottom:96px!important}
#wKinds{gap:7px}
#wKinds button{width:36px;height:36px;opacity:1;filter:drop-shadow(0 2px 3px rgba(0,0,0,.35))}
#wKinds button svg{width:36px;height:36px}
#newName,#svInvBtn,#svInvBox,[data-shares] + .shhint{display:none!important}
.shico img.shpost{width:62px;height:62px;border-radius:18px;background:#fff;display:block;box-shadow:0 4px 12px rgba(0,0,0,.5)}
.shico:active img.shpost{transform:scale(.92)}
.sharerow .shico{font-size:0;gap:0}
#lhBubs > .hb.add{margin-left:auto!important;margin-right:0!important;width:38px!important;height:38px!important;font-size:24px!important;border:1.5px solid rgba(255,233,138,.95)!important;color:#ffe98a!important;background:rgba(20,20,24,.75)!important}
#lhBubs > .hb.add + .hb{margin-left:0!important}
`;
  document.head.appendChild(st4);
  /* 새 말풍선이 생기면 옆에서 스르륵 밀려 나와요 */
  let hbIds = null;
  const hbd = homeBubDraw;
  window.homeBubDraw = function(){ const r = hbd.apply(this, arguments);
    const now = [...document.querySelectorAll('#lhBubs [data-bub]')];
    if (hbIds) now.forEach(b => { if (!hbIds.has(b.dataset.bub) && b.animate) b.animate([{ transform: 'translateX(70px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 550, easing: 'cubic-bezier(.2,.8,.3,1)' }); });
    hbIds = new Set(now.map(b => b.dataset.bub)); return r; };
  homeBubDraw = window.homeBubDraw;

  /* ---------- 130번: 종류 아이콘(상자 없이 색만·같은 크기·간격·10초마다 차례로 반짝) · 이름 버튼 · 보내기 색 차오름 · 홈 하단 우체통 · 편지함 메뉴·더보기 아이콘만 ---------- */
  const st5 = document.createElement('style');
  st5.textContent = `
#wKinds{gap:12px!important;margin-left:6px}
#wKinds button{width:32px!important;height:32px!important;opacity:1!important;filter:none!important;transform:none}
#wKinds button svg{width:32px!important;height:32px!important}
#wKinds button.sel{transform:scale(1.15)!important;filter:drop-shadow(0 0 4px rgba(224,50,47,.6))!important}
#wKinds button.blink{animation:wkblink .9s ease}
@keyframes wkblink{0%,100%{transform:scale(1);filter:none}45%{transform:scale(1.28);filter:drop-shadow(0 0 7px rgba(255,190,60,.95)) brightness(1.15)}}
#wMbar #wHome{display:none!important}
#wMbar .uname{background:#9b7bff!important;border-color:#9b7bff!important;color:#fff!important;font-size:15px;font-weight:800;padding:0!important}
#wMbar .ugo{background:transparent!important;border:2px solid #22c55e!important;color:#22c55e!important;transition:background .25s,color .25s}
#wMbar .ugo.has{background:#22c55e!important;color:#fff!important}
#mailbox svg{display:none!important}
#mailbox img.mbnew{width:44px;height:44px;border-radius:12px;background:#fff;display:block;box-shadow:0 2px 8px rgba(0,0,0,.45)}
#mailbox{position:relative}
#mailbox.has::after{content:'';position:absolute;top:-2px;right:0;width:12px;height:12px;border-radius:50%;background:#ff3b30;border:2px solid #fff}
#lwGrid small{display:none!important}
#lwGrid b{height:64px!important;font-size:50px!important}
#lwGrid b svg{width:58px!important;height:54px!important}
#plusMenu.icm button small{display:none!important}
#plusMenu.icm button b{font-size:32px!important}
#plusMenu [data-tg="bigtxt"] b{font-size:26px!important;font-weight:900!important}
footer #fbEar,footer #tgBtn{display:none!important}
`;
  document.head.appendChild(st5);

  /* 이름 버튼 (맨 왼쪽): 누르면 {이름} 자리 → 보낼 때 받는 사람마다 그 사람 이름 */
  const nb = document.createElement('button'); nb.type = 'button'; nb.id = 'wName'; nb.className = 'uname'; nb.title = '이름 넣기 (보낼 때 받는 사람 이름으로 바뀌어요)'; nb.textContent = '이름';
  mb.insertBefore(nb, mb.firstChild);
  nb.onclick = e => { e.preventDefault(); $('nameInsBtn').onclick(); goDraw(); };
  /* 말로 쓸 때 "이름"이라고 말하면 {이름} 자리로 */
  setInterval(() => {
    const m = $('wMic'), ta = $('wBody'); if (!m || !ta || !m.classList.contains('on')) return;
    const v = ta.value, nv = v.replace(/(^|[\s,.!?])이름(?=[\s,.!?]|$)/g, (x, a) => a + NAME_TAG);
    if (nv !== v) { ta.value = nv; try { readW(); } catch (x) {} }
  }, 500);
  /* 보내기: 글씨가 들어오면 색이 차올라요 */
  function goDraw(){ const t = (($('wBody') && $('wBody').value) || '').trim(); $('wGo').classList.toggle('has', !!t); }
  $('wBody').addEventListener('input', goDraw); setInterval(() => { if ($('writer').classList.contains('show')) goDraw(); }, 700);

  /* 종류 아이콘: 10초마다 하나씩 차례로 반짝 · 글을 쓰기 시작하면 멈춤 */
  function kBlink(){
    if (!$('writer').classList.contains('show')) return;
    if ((($('wBody') && $('wBody').value) || '').trim()) return;
    [...bar.querySelectorAll('[data-wk]')].forEach((b, i) => setTimeout(() => { b.classList.remove('blink'); void b.offsetWidth; b.classList.add('blink'); setTimeout(() => b.classList.remove('blink'), 950); }, i * 450));
  }
  setInterval(kBlink, 10000);
  const ow2 = openWriter;
  window.openWriter = function(d){ ow2(d); goDraw(); setTimeout(kBlink, 800); };
  openWriter = window.openWriter;
  /* 여러 사람에게 보낼 땐 예시 글 이름 자리가 {이름} (받는 사람마다 바뀜) */

  /* ---------- 131번: 큰 글씨일 때 홈 화면이 깨지지 않게 · 하단 우체통은 하얀 바탕 없이 그림만 ---------- */
  const st6 = document.createElement('style');
  st6.textContent = `
#mailbox img.mbnew{background:none!important;box-shadow:none!important;border-radius:0!important;width:44px!important;height:44px!important;object-fit:contain;filter:drop-shadow(0 2px 4px rgba(0,0,0,.6))}
#lhQuote q{display:inline-block;max-width:92%;white-space:normal;word-break:keep-all}
body.bigz #lhQuote q{font-size:4.6vw!important;white-space:nowrap;max-width:none}
#lhIcons{align-items:flex-end!important}
#lhIcons > button{justify-content:flex-end}
#lhIcons > button > b,#lhIcons > button > svg{height:38px;display:flex;align-items:center;justify-content:center}
#lhIcons #lhBig b{font-size:30px!important}
body.bigz #lhIcons{gap:26px!important}
body.bigz #lhMain #lhBubs{max-width:calc(100% - 16px)!important}
body.bigz #txt::placeholder{font-size:15px}
`;
  document.head.appendChild(st6);
  $('mailbox').querySelector('img.mbnew').src = 'img/post_icon.png';
})();

/* 138번: 첫 편지 예쁜 편지지(튤립) · 첫 편지 ✕ 누르면 '친구에게 편지를 쓸까요?' 창 (편지 쓰기 / 그냥 채팅하기, 위아래) */
(() => {
  const srW = showReader;   // 예전에 받은 첫 편지(일반 편지지)도 튤립 편지지로 보여요
  window.showReader = function(){ const m = curLetter; if (m && m.welcome && m.letter && m.letter.paper === 'plain') m.letter.paper = 'tulip'; srW(); };
  showReader = window.showReader;

  const st = document.createElement('style');
  st.textContent = `
#wlAsk .panel{background:#111114;border:1px solid #3a3a40;max-width:340px;text-align:center;position:relative}
#wlAsk h2{font-size:19px;margin:6px 0 16px}
#wlAsk .wla{display:flex;align-items:center;justify-content:center;gap:10px;width:100%;box-sizing:border-box;margin:0 0 10px;padding:11px 14px;border-radius:12px;background:#3a2f5e;border:1px solid rgba(255,255,255,.35);color:#fff;font-size:16px;font-weight:600;box-shadow:none;white-space:nowrap}
#wlAsk .wla svg{width:22px;height:22px;flex:none}
#wlAskX{position:absolute;top:6px;right:8px;width:32px;height:32px;min-height:0;padding:0;border:none;background:none;color:#aaa;font-size:18px;box-shadow:none}
`;
  document.head.appendChild(st);
  const ov = document.createElement('div'); ov.className = 'ov'; ov.id = 'wlAsk';
  ov.innerHTML = `<div class="panel"><button id="wlAskX" type="button" title="닫기">✕</button><h2>친구에게 편지를 쓸까요?</h2>
<button type="button" class="wla" id="wlAskW"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>편지 쓰기</button>
<button type="button" class="wla" id="wlAskC"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1.1-4.6A8 8 0 1 1 21 12z"/></svg>그냥 채팅하기</button></div>`;
  document.body.appendChild(ov);
  const goHomeNow = () => { try { if (!homeOn) goHome(); syncLayer(); } catch (e) {} };
  $('wlAskX').onclick = () => { click(); hideOv('wlAsk'); goHomeNow(); };
  ov.addEventListener('click', e => { if (e.target === ov) { hideOv('wlAsk'); goHomeNow(); } });
  $('wlAskW').onclick = () => {   // 편지 쓰기 → 받는 사람 → 보낼 때 카톡·문자·빨간 우체통 고르기
    click(); hideOv('wlAsk');
    openWriter({ to: '', body: '', paper: 'tulip', font: 'pen', stickers: ['🌷'], voice: null, draftId: null, align: '' });
  };
  $('wlAskC').onclick = () => {   // 그냥 채팅하기 → 바로 카톡 친구 고르기 (방은 친구가 들어올 때까지 숨김)
    click(); hideOv('wlAsk'); goHomeNow();
    /* 139번: 친구 부르기 창을 거치지 않고 바로 카카오톡 친구 고르기 (누른 순간 바로 열어야 폰이 막지 않아요) */
    newRoomId = rid(); svInvOn = false; $('newName').value = ''; makeNewRoom();
    const id = newRoomId; newRoomId = null;
    shareTo('kakao', roomURL(id), inviteText(), { f: me.name, t: '' });
  };
  const rx = $('rX');
  if (rx) {
    const old = rx.onclick;
    rx.onclick = () => {
      if (curLetter && curLetter.welcome) { click(); closeReader(); showOv('wlAsk'); return; }
      old();
    };
  }
})();
