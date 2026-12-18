/* 빨간 우체통 mic.js - 117번: 할 일 창 마이크(3초 쉬면 넣기·15초) 추가 · 115번: 마이크(말로 쓰기)만 따로 뺀 파일
   · 대화창 🎤 · 편지 쓰기 🎤 · 할 일·일기장 🎤 가 모두 이 파일 하나로 움직여요
   · 113번의 '키보드 마이크로 자동 바꾸기'는 없앴어요 (편지 마이크가 키보드 안내만 띄우던 원인)
   · 고친 것
     1) 앞의 마이크가 완전히 꺼진 걸 확인한 다음에 새로 켜요 (겹쳐 켜져서 띵동만 나던 것)
     2) 보낸 뒤에 마이크를 끄고 다시 켜지 않아요 - 그대로 계속 들어요 (2번 되고 3번째부터 안 되던 것)
     3) 말이 없어 저절로 꺼진 뒤에도 다시 누르면 바로 켜져요 (꺼진 뒤 안 눌리던 것)
     4) 다시 켜기를 끝없이 하지 않아요 - 몇 번 안 되면 멈추고 안내 */

let dictR = null, dictKick = () => {}, dictTick = 0, dictEnd = 0, dictAuto = 0, dictNl = 0, dictSid = 0;
let micLive = null;   // 지금 실제로 켜져 있는 음성 인식 (이게 끝나야 다음 것을 켜요)
try { localStorage.removeItem('rp_kbmic'); localStorage.removeItem('rp_micfail'); } catch (e) {}   // 113번 키보드 마이크 설정 지우기

/* 93번: 옛날 폰(노트 8 등)은 앞에서 한 말까지 겹쳐서 다시 보내요 → 겹친 부분은 한 번만 */
const micK = x => String(x || '').replace(/\s+/g, '');
function dictJoin(rs){
  let acc = '';
  for (const x of rs) {
    const t = (x[0] && x[0].transcript) || ''; if (!micK(t)) continue;
    if (!micK(acc)) { acc = t; continue; }
    if (micK(t).startsWith(micK(acc))) acc = t;
    else if (!micK(acc).endsWith(micK(t))) acc += t;
  }
  return acc.trim();
}
/* 보낸 말이 다시 따라 들어오면 그 앞부분은 잘라요 (옛날 폰) */
function micCut(t, oldK){
  if (!oldK || oldK.length < 4 || !micK(t).startsWith(oldK)) return t;   // 짧은 말(네·응)은 안 잘라요
  let n = 0, i = 0;
  while (i < t.length && n < oldK.length) { if (!/\s/.test(t[i])) n++; i++; }
  return t.slice(i).trim();
}
/* 대화창 마이크 자동 보내기 시간 (기본 0.8초 · 설정에서 0.5초) */
function micWait(){ return +LS.get('rp_micwait', 800) === 500 ? 500 : 800; }
function micWaitLbl(){ const t = '🎤 자동 보내기 ' + (micWait() === 800 ? '0.8초' : '0.5초'); ['tmMicW', 'svmMic'].forEach(i => { const b = document.getElementById(i); if (b) b.textContent = t; }); }
function micWaitToggle(){ LS.set('rp_micwait', micWait() === 800 ? 500 : 800); micWaitLbl(); toast('말을 멈추고 ' + (micWait() === 800 ? '0.8초' : '0.5초') + ' 뒤에 저절로 보내요'); }

/* 앞의 음성 인식이 끝날 때까지 기다렸다가 (최대 2.5초) */
function micWhenFree(fn){
  const t0 = Date.now();
  (function w(){
    if (!micLive) { fn(); return; }
    if (Date.now() - t0 > 2500) { try { micLive.abort(); } catch (e) {} micLive = null; fn(); return; }
    setTimeout(w, 120);
  })();
}

/* 마이크 끄기 (어디서 불러도 버튼까지 확실히 꺼져요) */
function dictOff(){
  dictSid++;
  const r = dictR; dictR = null;
  clearInterval(dictTick); clearTimeout(dictAuto); clearTimeout(dictNl); dictKick = () => {};
  if (!r) return;
  dictEnd = Date.now();
  if (r.start) { try { r.onresult = null; r.abort(); } catch (e) {} }
  if (r._btn) r._btn.classList.remove('on');
  try { musicDuck(false); } catch (e) {}
}

/* 말로 쓰기 - 같은 버튼을 다시 누르면 꺼져요 */
function dictate(el, btn){
  const R0 = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!el || !btn) return;
  if (dictR) { const same = dictR._btn === btn; dictOff(); if (same) return; }
  if (window.rpKbMic && rpKbMic()) { kbMicGuide(el); return; }   // 136번: 노트 8 = 키보드 마이크로
  if (!R0) { toast('이 화면에서는 말로 쓰기가 안 돼요 (크롬으로 열어 주세요)'); return; }
  // 136번: 마이크 켤 때 '띵동'(click 소리) 없앰 - 대화할 때 방해돼요
  const sid = ++dictSid, live = () => sid === dictSid;
  const chat = btn === $('micBtn'), wmic = btn === $('wMic'), tdq = btn.id === 'tdqMic', LIFE = chat || tdq ? 15000 : wmic ? 20000 : 60000;   // 117번: 할 일 창 15초   // 대화창 15초 · 편지 20초 · 나머지 60초 말이 없으면 꺼짐
  let until = Date.now() + LIFE, quick = 0, capFail = 0, oneShot = false, base = el.value;
  const end = msg => { if (!live()) return; dictOff(); if (msg) toast(msg); };
  const hold = { _btn: btn, stop(){}, abort(){} };   // 다음 듣기를 켜기 전 자리만

  const go = () => {
    if (!live()) return;
    dictR = hold;
    micWhenFree(() => {
      if (!live()) return;
      if (Date.now() >= until) { end(); return; }
      let r;
      try { r = new R0(); } catch (e) { end('이 폰에서는 말로 쓰기가 안 돼요'); return; }
      dictR = r; r._btn = btn; r._t0 = Date.now(); r._got = false; r._cut = 0; r._n = 0; r._old = '';
      r.lang = 'ko-KR'; r.continuous = !oneShot; r.interimResults = true; r.maxAlternatives = 1;
      base = el.value;
      r.onresult = e => {
        if (!live() || dictR !== r) return;
        try { wakePoke(); } catch (x) {}
        r._got = true; quick = 0; capFail = 0; until = Date.now() + LIFE;
        const all = Array.from(e.results); r._n = all.length; r._lastRes = all;
        const rs = all.slice(r._cut); if (!rs.length) return;
        if (chat) {   // '지워 줘'·'취소'만 따로 말하면 칸을 비워요
          const last = rs[rs.length - 1], lt = micK(last && last[0] ? last[0].transcript : '').replace(/[.,!?~]/g, '');
          if (last && last.isFinal && /^(지워줘|지워줘요|취소|취소취소)$/.test(lt)) { clearTimeout(dictAuto); el.value = ''; el.dispatchEvent(new Event('input')); toast('🧹 지웠어요'); dictKick(); return; }
        }
        const t = micCut(dictJoin(rs), r._old); if (!t) return;
        const sep = base && !/\s$/.test(base) ? ' ' : '';
        el.value = base + sep + t; el.dispatchEvent(new Event('input'));
        if (chat) {   // 말을 멈추면 저절로 보내요 (끝에 '취소'라고 하면 지워요)
          clearTimeout(dictAuto);
          dictAuto = setTimeout(() => {
            if (!live() || !el.value.trim()) return;
            if (/취소[\s.!?~]*$/.test(el.value.trim())) { el.value = ''; el.dispatchEvent(new Event('input')); toast('🧹 취소했어요'); dictKick(); return; }
            $('sendBtn').onclick();
          }, micWait());
        }
        if (tdq) {   // 117번: 할 일 창 - 3초 조용하면 할 일 목록에 넣고 계속 들어요
          clearTimeout(dictNl);
          dictNl = setTimeout(() => { if (!live() || !el.value.trim()) return; try { tdqCommit(); } catch (x) {} dictKick(); }, 3000);
        }
        if (wmic) {   // 편지: 3초 조용하면 다음 줄
          clearTimeout(dictNl);
          dictNl = setTimeout(() => { if (!live() || !el.value || /\n$/.test(el.value)) return; el.value += '\n'; el.scrollTop = el.scrollHeight; el.dispatchEvent(new Event('input')); dictKick(); }, 3000);
        }
      };
      r.onerror = e => { const er = (e && e.error) || ''; if (/not-allowed|service-not-allowed/.test(er)) r._deny = true; else if (/audio-capture/.test(er)) r._cap = true; };
      r.onend = () => {
        if (micLive === r) micLive = null;
        if (!live() || dictR !== r) return;
        if (r._deny) { end('마이크를 허용해 주세요 (주소창 왼쪽 → 권한)'); return; }
        if (Date.now() >= until) { end(); return; }
        if (r._cap) {   // 마이크를 아직 못 잡음 → 조금 기다렸다가 (5번까지)
          oneShot = true;
          if (++capFail >= 5) { end('마이크를 쓸 수 없어요 · 잠시 뒤 다시 눌러 주세요'); return; }
          setTimeout(go, 1500 + capFail * 500); return;
        }
        if (!r._got && Date.now() - r._t0 < 1500) {   // 아무 말도 못 받고 바로 끊김 (옛날 폰)
          quick++; if (quick >= 2) oneShot = true;
          if (quick >= 5) { end('🎤 마이크가 말을 못 받고 있어요 · 잠시 뒤 다시 눌러 주세요'); return; }
          setTimeout(go, 500 * quick); return;
        }
        setTimeout(go, 250);   // 보통으로 끝남 → 이어서 듣기
      };
      micLive = r;
      try { r.start(); } catch (e) { r._cap = true; r.onend(); }
    });
  };

  /* 보낸 뒤 · 다음 줄 뒤: 마이크는 끄지 않고, 이미 받은 말만 버려요 */
  dictKick = () => {
    if (!live()) return;
    clearTimeout(dictAuto); clearTimeout(dictNl); until = Date.now() + LIFE;
    const r = dictR;
    if (r && r.start) { r._old = micK(dictJoin(r._lastRes || [])); r._cut = r._n; }
    base = el.value;
  };

  clearInterval(dictTick);
  dictTick = setInterval(() => { if (!live()) { clearInterval(dictTick); return; } if (Date.now() > until) end(); }, 1000);
  btn.classList.add('on'); try { musicDuck(true); } catch (e) {}
  if (!tdq) toast(chat ? '🎤 말씀하세요 · 잠깐 쉬면 저절로 보내요 · "취소"라고 하면 지워요' : wmic ? '🎤 말씀하세요 · 3초 쉬면 다음 줄 · 다 쓰면 마이크를 다시 눌러 주세요' : '🎤 말씀하세요 · 다 쓰면 마이크를 다시 눌러 꺼 주세요');
  dictR = hold;
  setTimeout(go, Math.max(0, 600 - (Date.now() - dictEnd)));   // 방금 껐다 켜면 마이크가 풀릴 시간을 조금 줘요
}

/* 136번: 노트 8 - 앱 마이크를 누르면 키보드를 띄우고, 키보드의 🎤 마이크를 누르라고 크게 알려 줘요 (글을 쓰기 시작하면 사라져요) */
function kbMicGuide(el){
  try { el.focus(); } catch (e) {}
  let g = document.getElementById('kbMicGuide');
  if (!g) {
    g = document.createElement('div'); g.id = 'kbMicGuide';
    g.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:8px;z-index:2147483000;pointer-events:none;background:#000;color:#fff;border:3px solid #ff5a4e;border-radius:18px;padding:12px 18px;font:700 22px/1.4 sans-serif;text-align:center;white-space:nowrap;box-shadow:0 6px 24px rgba(0,0,0,.7)';
    g.innerHTML = '키보드의 🎤 마이크를 눌러 말씀하세요<div style="font-size:34px;line-height:1;margin-top:6px;color:#ff5a4e">⬇</div>';
    document.body.appendChild(g);
  }
  g.style.display = '';
  const off = () => { g.style.display = 'none'; el.removeEventListener('input', off); clearTimeout(g._t); };
  clearTimeout(g._t); g._t = setTimeout(off, 7000);
  el.addEventListener('input', off);
}
