/* 빨간 우체통 mic.js - 140번: 말로 쓰기 (새로 만듦)
   · 말하면 글이 써져요 · "전송" 보내기 · "취소" 지우기 · "종료" 마이크 끄기
   · 글씨가 다 써진 뒤 3초 동안 말이 없으면 저절로 보내요 (대화창)
   · 스피커가 읽어 주는 동안은 안 들어요 · 화면을 한 번 누르면 읽기를 멈춰요
   · 폰 음성 인식은 말 한 번마다 스스로 꺼져요 → 완전히 꺼진 걸 확인하고 다시 켜요 (한 번에 하나만) */
const MIC_SEND = 3000;   // 대화창: 글씨가 끝나고 이만큼 조용하면 보내기
const MIC_LINE = 2000;   // 편지 줄 바꿈 · 할 일 넣기
const MIC_CMD = 700;     // "취소"인지 "취소했어"인지 잠깐 기다려 보기
const MIC_LIFE = 60000;  // 편지·할 일: 말이 없으면 끄기 (대화창은 계속 기다려요)

let dictR = null;                     // 지금 켜져 있는 마이크 (버튼 _btn)
let micCur = null, micEndAt = 0;     // 지금 듣고 있는 음성 인식 하나

const micSpeaking = () => !!(window.speechSynthesis && (speechSynthesis.speaking || speechSynthesis.pending));
const micOpen = id => { const e = $(id); return !!e && e.classList.contains('show'); };

function micWaitLbl(){ ['tmMicW', 'svmMic'].forEach(i => { const b = $(i); if (b) b.textContent = '🎤 자동 보내기 3초'; }); }
function micWaitToggle(){ toast('말을 멈추고 3초 뒤에 저절로 보내요'); }

/* 듣던 것 버리기 (늦게 오는 글도 안 받아요) */
function micDrop(){
  const r = micCur; if (!r || r._dead) return;
  r._dead = Date.now();
  try { r.abort(); } catch (e) {}
}

function dictOff(){
  const s = dictR; if (!s) return;
  dictR = null; clearInterval(s.tick);
  s._btn.classList.remove('on');
  micDrop();
  try { musicDuck(false); } catch (e) {}
}

/* 보낸 뒤: 들은 말은 버리고 새로 듣기 */
function dictKick(){
  const s = dictR; if (!s) return;
  s.base = s.shown = s.el.value; s.at = 0; s.cmd = ''; s.talk = false; s.life = Date.now();
  if (micCur && micCur._txt) micDrop();
}

/* 말로 쓰기 켜기 - 같은 버튼을 다시 누르면 꺼져요 */
function dictate(el, btn){
  if (!el || !btn) return;
  if (dictR) { const same = dictR._btn === btn; dictOff(); if (same) return; }
  if (!(window.SpeechRecognition || window.webkitSpeechRecognition)) { toast('이 화면에서는 말로 쓰기가 안 돼요 (크롬으로 열어 주세요)'); return; }
  const chat = btn === $('micBtn'), letter = btn === $('wMic'), todo = btn.id === 'tdqMic';
  const now = Date.now();
  const s = dictR = {
    _btn: btn, el, chat, letter, todo, stop: dictOff, abort: dictOff,
    base: el.value, shown: el.value,   // 말하기 전 글 · 마이크가 마지막으로 써 놓은 글
    at: 0,                             // 글씨가 마지막으로 바뀐 때
    cmd: '', cmdAt: 0, talk: false, life: now, next: now + 100, fail: 0, paused: false, hid: 0
  };
  btn.classList.add('on');
  try { musicDuck(true); wakePoke(); } catch (e) {}
  if (chat) toast('🎤 말씀하세요 · "전송" 보내기 · "취소" 지우기 · "종료" 끄기');
  else if (!todo) toast(letter ? '🎤 말씀하세요 · 2초 쉬면 다음 줄 · 다 쓰면 마이크를 다시 눌러 주세요' : '🎤 말씀하세요 · 다 쓰면 마이크를 다시 눌러 꺼 주세요');
  s.tick = setInterval(() => micTick(s), 100);
}

function micPut(s, v){ s.el.value = v; s.el.dispatchEvent(new Event('input')); s.shown = s.el.value; }

function micTick(s){
  if (dictR !== s) return;
  const now = Date.now(), el = s.el;
  if (document.hidden) { s.hid = s.hid || now; if (now - s.hid > 1500) dictOff(); return; }   // 앱 밖으로 나가면 끄기
  s.hid = 0;
  if (s.chat && (homeOn || call || vm || micOpen('writer') || micOpen('diary'))) { dictOff(); return; }   // 다른 화면에서 한 말이 친구에게 안 가게

  /* 스피커가 읽는 중(또는 대화창 위에 창이 떠 있음) → 쉬었다가, 끝나면 다시 듣기 */
  if (micSpeaking() || (s.chat && document.querySelector('.ov.show'))) {
    if (!s.paused) { s.paused = true; s.base = s.shown = el.value; s.cmd = ''; s.talk = false; micDrop(); }
    s.next = now + 400; s.life = now; if (s.at) s.at = now;
    return;
  }
  if (s.paused) { s.paused = false; try { musicDuck(true); } catch (e) {} }

  /* 손으로 고친 글은 그대로 두고, 저절로 보내지도 않아요 */
  if (el.value !== s.shown) dictKick();

  if (s.cmd && now - s.cmdAt >= MIC_CMD) { micCmd(s); return; }
  if (s.at && !s.cmd && !s.talk && now - s.at >= (s.chat ? MIC_SEND : MIC_LINE)) {
    s.at = 0;
    if (s.chat) { if (el.value.trim()) $('sendBtn').onclick(); }
    else if (s.todo) { if (el.value.trim()) { tdqCommit(); dictKick(); } }
    else if (s.letter && el.value && !/\n$/.test(el.value)) { micPut(s, el.value + '\n'); el.scrollTop = el.scrollHeight; dictKick(); }
    return;
  }
  if (!s.chat && now - s.life > MIC_LIFE) { dictOff(); return; }

  if (micCur && micCur._dead && now - micCur._dead > 2500) micCur = null;   // 꺼졌다는 소식이 안 오면
  if (!micCur && now >= s.next && now - micEndAt >= 250) micListen(s);
}

/* "전송" · "취소" · "종료" */
function micCmd(s){
  const c = s.cmd, body = s.cmdBody; s.cmd = '';
  micPut(s, c === '취소' ? '' : body);
  if (c === '종료') { dictOff(); return; }
  if (c === '취소') toast('🧹 지웠어요');
  else if (body.trim()) $('sendBtn').onclick();
  if (dictR === s) dictKick();
}

function micListen(s){
  const R = window.SpeechRecognition || window.webkitSpeechRecognition;
  const r = new R(), t0 = Date.now(), mine = () => dictR === s && micCur === r && !r._dead;
  let err = '';
  micCur = r; r._txt = '';
  s.base = s.shown = s.el.value; s.talk = false;
  r.lang = 'ko-KR'; r.continuous = false; r.interimResults = true; r.maxAlternatives = 1;

  r.onspeechstart = () => { if (mine() && !r._txt) s.talk = true; };   // 말을 시작했으면 글씨가 나올 때까지 안 보내요

  r.onresult = e => {
    if (!mine() || micSpeaking() || s.el.value !== s.shown) return;
    const t = Array.from(e.results).map(x => ((x[0] && x[0].transcript) || '').trim()).filter(Boolean).join(' ');
    if (!t || t === r._txt) return;
    r._txt = t; s.talk = false; s.fail = 0; s.at = s.life = Date.now();
    try { wakePoke(); } catch (x) {}
    const join = w => s.base + (w && s.base && !/\s$/.test(s.base) ? ' ' : '') + w;
    const m = t.match(/^(?:(.*)\s)?(전송|취소|종료)[\s.,!?~]*$/s);
    s.cmd = m && (s.chat || m[2] === '종료') ? m[2] : '';
    if (s.cmd) { s.cmdAt = Date.now(); s.cmdBody = join((m[1] || '').trim()); }
    micPut(s, join(t));
    if (s.letter) s.el.scrollTop = s.el.scrollHeight;
  };

  r.onerror = e => { err = (e && e.error) || 'error'; };

  r.onend = () => {
    if (micCur !== r) return;
    micCur = null; micEndAt = Date.now();
    if (dictR !== s) return;
    s.talk = false;
    if (r._dead) return;
    if (/not-allowed/.test(err)) { dictOff(); toast('마이크를 허용해 주세요 (설정 → 앱 → 권한)'); return; }
    if (!r._txt && ((err && err !== 'no-speech') || Date.now() - t0 < 1000)) {   // 못 켜짐 → 조금씩 더 기다렸다가 5번까지
      if (++s.fail >= 5) { dictOff(); toast('🎤 마이크를 쓸 수 없어요 · 잠시 뒤 다시 눌러 주세요'); return; }
      s.next = Date.now() + 500 * s.fail;
    } else s.fail = 0;
  };

  try { r.start(); } catch (e) { err = 'start'; r.onend(); }
}

/* 읽어 주는 중에 화면을 한 번 누르면 읽기를 멈추고 바로 말할 수 있어요 */
document.addEventListener('click', e => {
  if (!dictR || !dictR.chat || !micSpeaking()) return;
  if (e.target.closest('button,a,input,textarea,[data-spk],[data-who],[data-tks],[data-rpg]')) return;
  speechSynthesis.cancel();
}, true);
