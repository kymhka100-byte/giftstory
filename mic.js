/* 빨간 우체통 mic.js - 143번: 말로 쓰기 - 앱 안의 모든 마이크가 이 파일 하나로 움직여요
   (대화창 · 할 일 · 편지 · 일기장 · 공지/신고/건의 · 실버 음성 대화 · 통화 자막)
   · 말하면 글이 써져요 · "전송" 보내기(저장) · "취소" 지우기 · "종료" 마이크 끄기
   · 글씨가 다 써진 뒤 2초 조용하면: 대화·실버는 보내기 · 할 일은 넣기 (편지·일기는 3초 뒤 다음 줄)
   · 내가 말하는 중에 온 친구 글은 내 글이 보내진 다음에 읽어요 (내 말이 안 잘려요)
   · 대화창에서 친구 글을 읽는 중에 내가 말하면: 친구 글과 같은 말은 버리고, 다른 말이면 읽기를 멈추고 받아 적어요
   · 화면을 한 번 누르면 읽기를 멈춰요
   · 이 파일은 앱을 열 때마다 새로 받아요 → 마이크는 이 파일만 고쳐 올리면 돼요 (index 번호 안 바꿔도 됨)
   · 폰 음성 인식은 말 한 번마다 스스로 꺼져요 → 완전히 꺼진 걸 확인하고 다시 켜요 (한 번에 하나만) */
const MIC_QUIET = 2000;  // 글씨가 끝나고 이만큼 조용하면 보내기
const MIC_LINE = 3000;   // 편지·일기: 다음 줄
const MIC_CMD = 700;     // "취소"인지 "취소했어"인지 잠깐 기다려 보기

let dictR = null;                     // 지금 켜져 있는 마이크 (버튼 _btn)
let micCur = null, micEndAt = 0;     // 지금 듣고 있는 음성 인식 하나

const micSpeaking = () => !!(window.speechSynthesis && (speechSynthesis.speaking || speechSynthesis.pending));
const micOpen = id => { const e = $(id); return !!e && e.classList.contains('show'); };

function micWaitLbl(){ ['tmMicW', 'svmMic'].forEach(i => { const b = $(i); if (b) b.textContent = '🎤 자동 보내기 2초'; }); }
function micWaitToggle(){ toast('말을 멈추고 2초 뒤에 저절로 보내요'); }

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
  micDrop(); micTipOff();
  try { musicDuck(false); } catch (e) {}
}

/* 보낸 뒤: 들은 말은 버리고 새로 듣기 */
function dictKick(){
  const s = dictR; if (!s) return;
  s.base = s.shown = s.el.value; s.at = 0; s.cmd = ''; s.talk = false;
  if (micCur && micCur._txt) micDrop();
}

/* ===== 143번: 읽어 주기와 마이크가 안 부딪히게 =====
   읽어 주기(speechSynthesis)의 앞에서 지켜요 - 읽어 주는 코드는 그대로 두고 여기서만 기다리게 해요 */
const micNative = !!(window.Capacitor && Capacitor.isNativePlatform && Capacitor.isNativePlatform());
let micReads = [], micPend = [], micHeld = [], micHeldT = 0, micFreeAt = 0;   // 읽은 글 · 읽을 차례 · 기다리는 글
let micSpeakRaw = null, micCancelRaw = null;
const micJustTap = () => Date.now() - micTapAt < 1000;
/* 내가 말하는 중인지 (글씨가 써졌거나, 말소리가 시작됨) */
const micBusy = () => { const s = dictR; return !!s && !!(s.at || s.cmd || s.talk || (micCur && micCur._ownAt && !micCur._dead)); };
const micWhere = () => homeOn ? '' : room;

function micSayNow(u){
  const st = u.onstart, en = u.onend, er = u.onerror, done = f => e => { if (u._rd && !u._rd.t1) { u._rd.t1 = Date.now(); u._rd.full = true; } micPend = micPend.filter(x => x !== u); if (f) f.call(u, e); };
  if (!u._mic) {
    u._mic = true;
    u.onstart = e => {
      micPend = micPend.filter(x => x !== u);
      micReads.push(u._rd = { t: micNorm(u.text), t0: Date.now(), t1: 0, full: false, hard: /[a-z]{3,}|\d{5,}/i.test(u.text) }); micReads = micReads.slice(-20);
      if (micCur && !micCur._dead && micCur._txt) micCur._own = true;   // 이미 쓰던 글은 내 말
      if (st) st.call(u, e);
    };
    u.onend = done(en); u.onerror = done(er);
  }
  micPend.push(u); micSpeakRaw(u);
}
function micSayStop(){ const n = Date.now(); micReads.forEach(r => { if (!r.t1) r.t1 = n; }); micPend = []; micCancelRaw(); }
/* 기다리던 글 읽기: 내 글이 보내진 다음 · 설치형은 마이크 켜질 때 폰 소리를 1.2초 끄므로 그 뒤에 */
function micFlush(){
  if (document.hidden) micHeld = [];
  micHeld = micHeld.filter(h => h.w === micWhere());   // 방을 나갔으면 안 읽어요
  if (!micHeld.length) { clearInterval(micHeldT); micHeldT = 0; return; }
  const now = Date.now();
  if (micBusy()) { micFreeAt = 0; return; }
  micFreeAt = micFreeAt || now;
  if (micNative && dictR && dictR.bar && now - micFreeAt < 2500 && !(micCur && !micCur._dead && now - micCur._t0 > 1300)) return;
  const l = micHeld; micHeld = []; micFreeAt = 0; l.forEach(h => micSayNow(h.u));
}
function micHold(u){ micHeld.push({ u, w: micWhere() }); if (!micHeldT) micHeldT = setInterval(micFlush, 100); }
if (window.speechSynthesis) try {
  const ss = speechSynthesis;
  micSpeakRaw = ss.speak.bind(ss); micCancelRaw = ss.cancel.bind(ss);
  ss.speak = u => { if (dictR && !micJustTap() && (micHeld.length || micBusy() || (micNative && dictR.bar && !micSpeaking()))) micHold(u); else micSayNow(u); };   // 직접 누른 읽기는 바로
  ss.cancel = () => { if (micJustTap() || !micBusy()) micHeld = []; micSayStop(); };
} catch (e) {}

/* 마이크에 들어온 말에서 스피커가 읽은 친구 글을 빼고 내 말만 남기기 */
function micNorm(t){ return String(t || '').toLowerCase().replace(/ㅋ/g, '크').replace(/ㅎ/g, '흐').replace(/ㅠ/g, '유').replace(/ㅜ/g, '우').replace(/[^\p{L}\p{N}]/gu, ''); }
function micReadsOf(r){ const now = Date.now(); return micReads.filter(x => (x.t1 || now) > r._t0 - 600); }
const MIC_TAIL = { 'ᆨ': 'ᄀ', 'ᆫ': 'ᄂ', 'ᆮ': 'ᄃ', 'ᆯ': 'ᄅ', 'ᆷ': 'ᄆ', 'ᆸ': 'ᄇ', 'ᆺ': 'ᄉ', 'ᆼ': 'ᄋ', 'ᆽ': 'ᄌ', 'ᆾ': 'ᄎ', 'ᆿ': 'ᄏ', 'ᇀ': 'ᄐ', 'ᇁ': 'ᄑ', 'ᇂ': 'ᄒ' };   // 받침 = 첫소리
function micMine(t, r, reads){
  const jamo = x => MIC_TAIL[x] || x;
  const now = Date.now();
  const E = reads.map(x => x.full ? x.t : x.t.slice(0, Math.ceil(((x.t1 || now) - x.t0) / 1000 * 14) + 8)).join('|'), used = new Array(E.length).fill(false);
  const free = (i, n) => { for (let k = i; k < i + n; k++) if (used[k] || E[k] === '|' || k >= E.length) return false; return true; };
  const take = (i, n) => { for (let k = i; k < i + n; k++) used[k] = true; return i + n; };
  const same = (a, b) => {   // 자음·모음으로 풀어서 얼마나 비슷한지 (저녁 ↔ 전역)
    a = a.normalize('NFD'); b = b.normalize('NFD'); let p = new Array(b.length + 1).fill(0);
    for (const x of a) { const q = [0]; for (let j = 1; j <= b.length; j++) q[j] = jamo(x) === jamo(b[j - 1]) ? p[j - 1] + 1 : Math.max(p[j], q[j - 1]); p = q; }
    return p[b.length] / Math.max(a.length, b.length);
  };
  let pos = 0, weak = '', seen = r._own && !r._mix; const out = [];
  for (const w of t.split(/\s+/)) {
    const n = micNorm(w); if (!n) continue;
    let hit = -1, len = n.length, ex = true;
    for (const from of [pos, 0]) { for (let i = E.indexOf(n, from); i >= 0; i = E.indexOf(n, i + 1)) if (free(i, len)) { hit = i; break; } if (hit >= 0) break; }
    if (hit < 0) { ex = false;   // 조금 틀리게 들은 친구 글도 친구 글로 봐요 (내 말이 시작된 뒤에는 까다롭게)
      let best = seen ? .85 : n.length < 2 ? .49 : .6;
      for (let L = Math.max(1, n.length - 1); L <= n.length + 1; L++) for (let i = 0; i + L <= E.length; i++) if (free(i, L)) { const q = same(n, E.slice(i, i + L)); if (q > best) { best = q; hit = i; len = L; } }
    }
    if (hit >= 0) { pos = take(hit, len); weak = !ex && n.length < 2 ? w : ''; }
    else { if (weak) out.push(weak); weak = ''; out.push(w); if (r._own) seen = true; }   // "나 지금 밖이야"의 '나'처럼 한 글자가 애매하면 내 말 쪽에 붙여요
  }
  return out.join(' ');
}
/* 내 말이 맞는지: 읽는 중에는 네 글자나 두 낱말 이상 · 읽기가 끝난 뒤에 새로 들어온 말은 두 글자부터 */
function micSure(own, reads){
  const n = micNorm(own).length; if (!n) return false;
  if (/^(전송|취소|종료)$/.test(micNorm(own))) return true;
  if (n >= 4 || (n >= 3 && /\s/.test(own.trim()))) return true;
  const end = Math.max(...reads.map(x => x.t1 || Infinity));
  return n >= 2 && Date.now() - end > 500;
}
/* 내 말이 들어옴 → 읽기를 멈추기 (아직 시작 안 한 글은 내 글이 보내진 다음에) */
function micBarge(s, r){
  r._own = true; r._mix = true; r._ownAt = 0;
  const later = micPend.slice();
  if (micSpeaking()) micSayStop();
  later.forEach(micHold);
  try { musicDuck(true); } catch (e) {}
}

/* ===== 142번: 옛날 폰(안드로이드 10 이하 · 설치형)만 - 새 폰은 여기를 안 거쳐요 =====
   앱 마이크를 먼저 켜 보고, 말해도 글씨가 안 들어오면 "키보드의 마이크를 켜 주세요" 안내 → 그 폰을 기억해서 다음부터 바로 안내
   (설정의 '앱 마이크 다시 써 보기'를 누르면 기억을 지워요) */
const MIC_OLD_MSG = '키보드의 마이크를 켜 주세요';
const micOld = () => !!(window.rpOldPhone && rpOldPhone());
const micSys = () => micOld() && !!LS.get('rp_mic_sys', 0);   // 키보드 마이크를 쓰는 폰
let micTap = null, micTapAt = 0;   // 사람이 직접 누른 것인지 (저절로 켜질 땐 안내를 안 띄워요)
document.addEventListener('click', e => { micTap = e.target; micTapAt = Date.now(); }, true);
const micTapped = (btn, opt) => !!(opt && opt.tap) || (Date.now() - micTapAt < 700 && btn.contains && btn.contains(micTap));
function micSysLbl(){ const b = $('tmMicSys'); if (b) b.style.display = micSys() ? '' : 'none'; }
function micSysReset(){ LS.set('rp_mic_sys', 0); LS.set('rp_mic_bad', 0); LS.set('rp_mic_good', 0); micSysLbl(); toast('앱 마이크를 다시 써 봐요 · 마이크를 누르고 말씀해 주세요'); }
/* 글씨가 안 들어옴 → 끄고 안내 · 한 번이라도 잘 됐던 폰은 세 번 거듭 안 돼야 기억해요 */
function micGiveUp(s, sure){
  dictOff();
  if (sure) {
    const n = LS.get('rp_mic_bad', 0) + 1; LS.set('rp_mic_bad', n);
    if (n >= (LS.get('rp_mic_good', 0) ? 3 : 1)) { LS.set('rp_mic_sys', 1); micSysLbl(); }
  }
  if (!s.plain) toast(MIC_OLD_MSG);
}
/* 듣기 시작한 뒤 글씨가 하나도 없을 때: 눌러서 켰으면 10초 뒤 안내하고 기억 · 저절로 켜졌으면 20초 뒤 끄기만 (말을 안 한 것일 수 있어요) */
function micOldTick(s, now){
  if (!s.old || s.got || !s.oldAt) return false;
  if (now - s.oldAt < (s.tap ? 10000 : 20000)) return false;
  micGiveUp(s, s.tap); return true;
}

/* ===== 143번: 마이크 사용법 창 - 대화창에서 마이크가 켜지고 1초 뒤에 5초 동안 (폰마다 처음 몇 번만) ===== */
const MIC_TIP_N = 3, MIC_TIP_MS = 5000;   // 몇 번 띄울지 · 얼마나 보일지
let micTipEl = null;
function micTipOff(){ if (micTipEl) micTipEl.remove(); micTipEl = null; }
function micTip(){
  micTipOff(); LS.set('rp_mic_tip', LS.get('rp_mic_tip', 0) + 1);
  const d = micTipEl = document.createElement('div');
  d.className = 'panel'; d.id = 'micTip';   // 앱에서 늘 쓰는 창 모양 그대로
  d.style.cssText = 'position:fixed;left:50%;top:38%;transform:translate(-50%,-50%);z-index:45;width:88%;max-width:340px;text-align:center;font-size:18px;line-height:1.6';
  d.innerHTML = '<h2>말로 글 쓰는 방법</h2><div><b>"전송"</b> 하면 글이 보내져요</div><div><b>"취소"</b> 하면 쓰던 글이 지워져요</div><div><b>"종료"</b> 하면 마이크가 꺼져요</div>';
  d.onclick = micTipOff;
  document.body.appendChild(d); setTimeout(() => { if (micTipEl === d) micTipOff(); }, MIC_TIP_MS);
}

/* 말로 쓰기 켜기 - 같은 버튼을 다시 누르면 꺼져요
   opt: send(보내기·저장) · idle(조용할 때, 없으면 send) · line(글을 줄로 이어 쓰는 곳: "취소"는 마지막 한 줄만)
        pick(지금 쓰는 칸) · host(창) · ms(조용한 시간) · plain(말 명령 안 씀) · hint(안내 글) */
function dictate(el, btn, opt){
  if (!el || !btn) return;
  if (dictR) { const same = dictR._btn === btn; dictOff(); if (same) return; }
  if (!(window.SpeechRecognition || window.webkitSpeechRecognition)) { toast('이 화면에서는 말로 쓰기가 안 돼요 (크롬으로 열어 주세요)'); return; }
  const chat = btn === $('micBtn'), now = Date.now(), tap = micTapped(btn, opt);
  if (micSys()) { if (tap) toast(MIC_OLD_MSG); return; }   // 142번: 옛날 폰 - 앱 마이크를 안 켜고 안내만
  opt = opt || micOpt(el, btn, chat);
  const s = dictR = {
    ...opt, _btn: btn, el, chat, stop: dictOff, abort: dictOff,
    bar: chat && !micOld(),            // 대화창: 읽는 중에도 들어요
    host: opt.host || el.closest('.ov,#writer,#diary'),
    base: el.value, shown: el.value,   // 말하기 전 글 · 마이크가 마지막으로 써 놓은 글
    at: 0,                             // 글씨가 마지막으로 바뀐 때
    tip: chat && !(S && S.on) && LS.get('rp_mic_tip', 0) < MIC_TIP_N ? now + 1000 : 0,
    cmd: '', cmdAt: 0, talk: false, next: now + 100, fail: 0, paused: false, hid: 0,
    old: micOld(), tap, got: false, oldAt: 0, miss: 0   // 옛날 폰만 씀
  };
  btn.classList.add('on');
  try { musicDuck(true); wakePoke(); } catch (e) {}
  const hint = opt.hint !== undefined ? opt.hint : opt.line ? '🎤 말씀하세요 · 3초 쉬면 다음 줄 · "취소" 한 줄 지우기 · "종료" 끄기' : '🎤 말씀하세요 · "전송" 보내기 · "취소" 지우기 · "종료" 끄기';
  if (hint && !s.tip) toast(hint);
  s.tick = setInterval(() => micTick(s), 100);
}

/* 버튼마다 할 일 (일기장·실버·통화 자막은 자기 파일에서 opt로 알려 줘요) */
function micOpt(el, btn, chat){
  if (chat) return { send: () => $('sendBtn').onclick() };
  if (btn.id === 'tdqMic') return { send: () => tdqCommit(), hint: '' };
  if (btn.id === 'wMic') return { line: true, idle: micLine, send: () => { const b = ['wSend', 'wEnv'].map($).find(x => x && x.getClientRects().length); if (b) b.click(); } };
  if (btn.dataset.tk) return { line: true, idle: micLine, send: () => { const b = el.closest('.ov').querySelector('#gnSave,#repSend,#fbSend'); if (b) b.click(); } };
  const add = document.querySelector(`[data-tdadd="${el.id}"]`);
  return { idle: () => {}, send: add ? () => add.click() : null, hint: '🎤 말씀하세요 · "취소" 지우기 · "종료" 끄기' };
}

/* 다음 줄로 */
function micLine(s){
  if (s.el.value && !/\n$/.test(s.el.value)) { micPut(s, s.el.value + '\n'); s.el.scrollTop = s.el.scrollHeight; }
}

/* 창이 닫혔는지 · 다른 창이 위를 덮었는지 */
function micGone(s){
  if (s.chat && (homeOn || call || vm || micOpen('writer') || micOpen('diary'))) return true;   // 다른 화면에서 한 말이 친구에게 안 가게
  if (s.host && !s.host.classList.contains('show')) return true;
  return !!s.el.getClientRects && !s.el.getClientRects().length;
}
function micCovered(s){
  if (s.chat) return !!document.querySelector('.ov.show');
  if (!s.el.getBoundingClientRect) return false;
  const b = s.el.getBoundingClientRect(), t = document.elementFromPoint(b.left + b.width / 2, b.top + Math.min(b.height / 2, 60)), o = t && t.closest('.ov');
  return !!o && o !== s.host && !o.contains(s.el);
}

function micPut(s, v){ const n = s.el.maxLength; s.el.value = n > 0 ? v.slice(0, n) : v; s.el.dispatchEvent(new Event('input')); s.shown = s.el.value; }

function micTick(s){
  if (dictR !== s) return;
  const now = Date.now();
  if (document.hidden) { s.hid = s.hid || now; if (now - s.hid > 1500) dictOff(); return; }   // 앱 밖으로 나가면 끄기
  s.hid = 0;
  if (micGone(s)) { dictOff(); return; }
  if (s.pick && s.pick() !== s.el) { s.el = s.pick(); dictKick(); return; }   // 일기장: 제목 ↔ 내용

  const el = s.el;

  /* 스피커가 읽는 중(또는 다른 창이 위에 떠 있음) → 쉬었다가, 끝나면 다시 듣기 */
  if ((micSpeaking() && !s.bar) || micCovered(s)) {
    if (!s.paused) { s.paused = true; s.base = s.shown = el.value; s.cmd = ''; s.talk = false; micDrop(); }
    s.next = now + 400; s.oldAt = 0; if (s.at) s.at = now;
    return;
  }
  if (s.paused) { s.paused = false; try { musicDuck(true); } catch (e) {} }

  if (s.bar) {
    const sp = micSpeaking(), r = micCur;
    if (s.wasSp && !sp) { try { musicDuck(true); } catch (e) {} if (r && !r._own && micReadsOf(r).some(x => x.hard)) micDrop(); }   // 영어·긴 숫자는 헷갈려서 새로 들어요
    s.wasSp = sp;
    if (r && !r._dead && r._ownAt && now - r._ownAt >= 400) { micBarge(s, r); r._take(r._ownT); }
  }

  /* 손으로 고친 글은 그대로 두고, 저절로 보내지도 않아요 */
  if (el.value !== s.shown) dictKick();

  if (s.tip && now >= s.tip) { s.tip = 0; micTip(); }
  if (micOldTick(s, now)) return;
  if (s.cmd && now - s.cmdAt >= MIC_CMD) { micCmd(s); return; }
  if (s.at && !s.cmd && !s.talk && now - s.at >= (s.ms || (s.line ? MIC_LINE : MIC_QUIET))) {
    s.at = 0;
    if (!el.value.trim()) return;
    if (s.idle) s.idle(s); else s.send(s);
    if (dictR === s && el.value !== s.shown) dictKick();
    else if (dictR === s && s.idle) dictKick();
    return;
  }

  if (micCur && micCur._dead && now - micCur._dead > 2500) micCur = null;   // 꺼졌다는 소식이 안 오면
  if (micNative && micSpeaking()) return;   // 읽는 중에 마이크를 새로 켜면 폰 소리가 잠깐 꺼져요
  if (!micCur && now >= s.next && now - micEndAt >= 250) micListen(s);
}

/* "전송" · "취소" · "종료" */
function micCmd(s){
  const c = s.cmd, body = s.cmdBody; s.cmd = '';
  if (c === '취소') {
    let v = '';
    if (s.line) { const b = body.replace(/\s+$/, ''); v = b.slice(0, b.lastIndexOf('\n') + 1); }   // 편지·일기: 마지막 한 줄만
    micPut(s, v); toast('🧹 지웠어요');
  } else {
    micPut(s, body);
    if (c === '종료') { dictOff(); return; }
    if (body.trim()) s.send(s);
  }
  if (dictR === s) dictKick();
}

function micListen(s){
  const R = window.SpeechRecognition || window.webkitSpeechRecognition;
  const r = new R(), t0 = Date.now(), mine = () => dictR === s && micCur === r && !r._dead;
  let err = '';
  micCur = r; r._txt = ''; r._t0 = t0; r._ownAt = 0;
  s.base = s.shown = s.el.value; s.talk = false;
  r.lang = 'ko-KR'; r.continuous = false; r.interimResults = true; r.maxAlternatives = 1;

  if (s.old) r.onstart = () => { if (mine() && !s.oldAt) s.oldAt = Date.now(); };
  r.onspeechstart = () => { if (mine() && !r._txt) { r._spoke = true; if (!micSpeaking()) s.talk = true; } };   // 말을 시작했으면 글씨가 나올 때까지 안 보내요

  r.onresult = e => {
    if (!mine() || (micSpeaking() && !s.bar) || s.el.value !== s.shown) return;
    const t = Array.from(e.results).map(x => ((x[0] && x[0].transcript) || '').trim()).filter(Boolean).join(' ');
    if (!t || t === r._raw) return;
    r._raw = t;
    const reads = s.bar ? micReadsOf(r) : [];
    if (!reads.length) { r._take(t); return; }
    s.talk = false;
    if (!r._own && reads.some(x => x.hard)) return;
    const own = micMine(t, r, reads);
    if (r._own) { if (own) r._take(own); return; }
    if (micSure(own, reads)) { r._ownT = own; r._ownAt = r._ownAt || Date.now(); } else r._ownAt = 0;   // 0.4초 동안 그대로면 내 말
  };
  r._take = t => {
    if (!t || t === r._txt) return;
    if (s.old && !s.got) { s.got = true; s.miss = 0; LS.set('rp_mic_good', 1); LS.set('rp_mic_bad', 0); }
    r._txt = t; s.talk = false; s.fail = 0; s.at = Date.now();
    try { wakePoke(); } catch (x) {}
    const join = w => s.base + (w && s.base && !/\s$/.test(s.base) ? ' ' : '') + w;
    const m = t.match(/^(?:(.*)\s)?(전송|취소|종료)[\s.,!?~]*$/s);
    s.cmd = m && !s.plain && (m[2] !== '전송' || s.send) ? m[2] : '';
    if (s.cmd) { s.cmdAt = Date.now(); s.cmdBody = join((m[1] || '').trim()); }
    micPut(s, join(t));
    if (s.line) s.el.scrollTop = s.el.scrollHeight;
  };

  r.onerror = e => { err = (e && e.error) || 'error'; };

  r.onend = () => {
    if (micCur !== r) return;
    if (mine() && r._ownAt) { micBarge(s, r); r._take(r._ownT); }
    micCur = null; micEndAt = Date.now();
    if (dictR !== s) return;
    s.talk = false;
    if (r._dead) return;
    if (/not-allowed/.test(err)) { dictOff(); toast('마이크를 허용해 주세요 (설정 → 앱 → 권한)'); return; }
    if (s.old) {   // 말소리는 들었는데 글씨가 없음 · 마이크를 못 켬
      if (r._txt) s.miss = 0; else if (r._spoke || (err && err !== 'no-speech')) s.miss++;
      if (s.miss >= 3) { micGiveUp(s, true); return; }
    }
    if (!r._txt && ((err && err !== 'no-speech') || Date.now() - t0 < 1000)) {   // 못 켜짐 → 조금씩 더 기다렸다가 5번까지
      if (++s.fail >= 5) { dictOff(); toast('🎤 마이크를 쓸 수 없어요 · 잠시 뒤 다시 눌러 주세요'); return; }
      s.next = Date.now() + 500 * s.fail;
    } else s.fail = 0;
  };

  try { r.start(); } catch (e) { err = 'start'; r.onend(); }
}

/* 읽어 주는 중에 화면을 한 번 누르면 읽기를 멈추고 바로 말할 수 있어요 */
document.addEventListener('click', e => {
  if (!dictR || !micSpeaking()) return;
  if (e.target.closest('button,a,input,textarea,[data-spk],[data-who],[data-tks],[data-rpg]')) return;
  speechSynthesis.cancel();
}, true);
