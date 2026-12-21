let dictR = null, dictKick = () => {}, dictTick = 0, dictAuto = 0, dictNl = 0, dictRetry = 0, dictEnd = 0, dictSid = 0;
let micLive = null;   // 지금 실제로 켜져 있는 음성 인식 (이게 끝나야 다음 것을 켜요)
try { localStorage.removeItem('rp_kbmic'); localStorage.removeItem('rp_micfail'); } catch (e) {}   // 113번 키보드 마이크 설정 지우기

const MIC_AUTO_SEND_MS = 3000;   // 글 입력 후 3초 동안 말이 없으면 자동 전송
const isLegacyAndroid = /Android\s*(7|8|9)\b|SM-N950|Note\s*8/i.test(navigator.userAgent || '');

/* 93번: 옛날 폰(노트 8 등)은 앞에서 한 말까지 겹쳐서 다시 보내요 → 겹친 부분은 한 번만 */
const micK = x => String(x || '').replace(/\s+/g, '');
function dictJoin(rs){
  let acc = '';
  for (const x of rs) {
    const t = (x && x[0] && x[0].transcript) || '';
    const kt = micK(t);
    if (!kt) continue;
    const ka = micK(acc);
    if (!ka) { acc = t; continue; }
    if (kt.startsWith(ka)) { acc = t; continue; }
    if (ka.endsWith(kt)) continue;

    // 중간 겹침(예: "오늘 날씨" + "날씨 좋네") 보정
    let overlap = 0;
    const maxCheck = Math.min(ka.length, kt.length, 12);
    for (let len = maxCheck; len >= 2; len--) {
      if (ka.slice(-len) === kt.slice(0, len)) { overlap = len; break; }
    }
    if (overlap > 0) {
      let cut = 0, n = 0;
      while (cut < t.length && n < overlap) { if (!/\s/.test(t[cut])) n++; cut++; }
      acc += t.slice(cut);
    } else {
      acc += (/\s$/.test(acc) ? '' : ' ') + t.trim();
    }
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

/* 139번: 설정 UI 호환용 (자동 보내기는 기본 3초로 통일) */
function micWait(){ return MIC_AUTO_SEND_MS; }
function micWaitLbl(){ const t = '🎤 자동 보내기 3초'; ['tmMicW', 'svmMic'].forEach(i => { const b = document.getElementById(i); if (b) b.textContent = t; }); }
function micWaitToggle(){ LS.set('rp_micwait2', MIC_AUTO_SEND_MS); micWaitLbl(); toast('말을 멈추고 3초 뒤에 저절로 보내요'); }

function releaseMic(target){
  if (!target || micLive === target) micLive = null;
}

function clearDictTimers(){
  clearInterval(dictTick); dictTick = 0;
  clearTimeout(dictAuto); dictAuto = 0;
  clearTimeout(dictNl); dictNl = 0;
  clearTimeout(dictRetry); dictRetry = 0;
}

/* 앞의 음성 인식이 끝날 때까지 기다렸다가 (최대 2.5초) */
function micWhenFree(fn, isLive){
  const t0 = Date.now();
  (function w(){
    if (typeof isLive === 'function' && !isLive()) return;
    if (!micLive) { fn(); return; }
    if (Date.now() - t0 > 2500) {
      const stale = micLive;
      micLive = null;
      if (stale) {
        try {
          stale.onresult = null; stale.onend = null; stale.onerror = null;
          if (typeof stale.stop === 'function') stale.stop();
          else if (typeof stale.abort === 'function') stale.abort();
        } catch (e) {}
      }
      fn();
      return;
    }
    dictRetry = setTimeout(w, 120);
  })();
}

/* 마이크 끄기 (종료 시 비프음 없이 조용히 꺼요) */
function dictOff(){
  dictSid++;
  const r = dictR;
  const liveMic = micLive;
  dictR = null;
  dictKick = () => {};
  clearDictTimers();
  dictEnd = Date.now();

  window.rpMicFirst = false;
  window.rpMicSilent = true;

  const btn = (r && r._btn) || (liveMic && liveMic._btn);
  if (btn && btn.classList) btn.classList.remove('on');

  const detachAndStop = rec => {
    if (!rec) return;
    rec.onresult = null;
    rec.onerror = null;
    rec.onend = null;
    try {
      if (typeof rec.stop === 'function') rec.stop();
      else if (typeof rec.abort === 'function') rec.abort();
    } catch (e) {
      try { if (typeof rec.abort === 'function') rec.abort(); } catch (_) {}
    }
  };

  if (r && r !== liveMic) detachAndStop(r);
  if (liveMic) detachAndStop(liveMic);
  releaseMic(liveMic || r);
  try { musicDuck(false); } catch (e) {}
}

/* 말로 쓰기 - 같은 버튼을 다시 누르면 꺼져요 */
function dictate(el, btn){
  const R0 = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!el || !btn) return;
  if (dictR) { const same = dictR._btn === btn; dictOff(); if (same) return; }
  if (!R0) { toast('이 화면에서는 말로 쓰기가 안 돼요 (크롬으로 열어 주세요)'); return; }

  const sid = ++dictSid;
  const live = () => sid === dictSid;
  const chat = btn === $('micBtn'), wmic = btn === $('wMic'), tdq = btn.id === 'tdqMic';
  const LIFE = chat ? 25000 : 60000;

  let until = Date.now() + LIFE;
  let quick = 0, capFail = 0, netFail = 0;
  let oneShot = isLegacyAndroid ? true : false;   // 노트8 등 구형 안드로이드는 one-shot 재시작이 안정적
  let base = el.value;
  let activeRec = null;

  const end = msg => {
    if (!live()) return;
    dictOff();
    if (msg) toast(msg);
  };

  const setInputVal = val => {
    el.value = val;
    el.dispatchEvent(new Event('input', { bubbles: true }));
  };

  const triggerSend = () => {
    if (!live() || !el.value.trim()) return;
    clearTimeout(dictAuto);
    const sendBtn = $('sendBtn');
    if (sendBtn) sendBtn.click();
    dictKick();
  };

  const armAutoSend = () => {
    if (!chat) return;
    clearTimeout(dictAuto);
    if (!el.value.trim()) return;
    dictAuto = setTimeout(() => {
      if (!live() || !el.value.trim()) return;
      triggerSend();
    }, MIC_AUTO_SEND_MS);
  };

  const hold = { _btn: btn, _sid: sid, stop(){}, abort(){} };

  const scheduleRetry = (delayMs, fn) => {
    if (!live()) return;
    clearTimeout(dictRetry);
    dictRetry = setTimeout(() => {
      if (!live()) return;
      fn();
    }, Math.max(0, delayMs));
  };

  const go = () => {
    if (!live()) return;
    if (Date.now() >= until) { end(); return; }

    dictR = hold;
    micWhenFree(() => {
      if (!live()) return;
      if (Date.now() >= until) { end(); return; }

      let r;
      try { r = new R0(); } catch (e) { end('이 폰에서는 말로 쓰기가 안 돼요'); return; }

      activeRec = r;
      dictR = r;
      r._btn = btn;
      r._sid = sid;
      r._t0 = Date.now();
      r._got = false;
      r._cut = 0;
      r._n = 0;
      r._old = '';
      r._lastRes = [];
      r._deny = false;
      r._cap = false;
      r._net = false;
      r._aborted = false;
      r._done = false;

      r.lang = 'ko-KR';
      r.continuous = !oneShot;
      r.interimResults = true;
      r.maxAlternatives = 1;
      base = el.value;

      r.onresult = e => {
        if (!live() || dictR !== r || activeRec !== r) return;
        try { wakePoke(); } catch (x) {}
        r._got = true;
        quick = 0; capFail = 0; netFail = 0;
        until = Date.now() + LIFE;

        const all = e && e.results ? Array.from(e.results) : [];
        r._n = all.length;
        if (all.length) r._lastRes = all;

        const startIdx = Math.min(r._cut, all.length);
        const rs = all.slice(startIdx);
        const rawText = micCut(dictJoin(rs.length ? rs : r._lastRes), r._old);
        const cleanCmd = micK(rawText).replace(/[.,!?~]/g, '');

        // 1) "종료" → 마이크 끄기 (비프음 없이)
        if (/^(종료|마이크종료|그만|꺼줘)$/.test(cleanCmd)) {
          end();
          return;
        }

        // 2) "취소" → 쓰던 글 지우기
        if (/^(취소|취소취소|지워줘|지워줘요)$/.test(cleanCmd)) {
          clearTimeout(dictAuto);
          base = '';
          setInputVal('');
          toast('🧹 취소했어요');
          dictKick();
          return;
        }

        // 3) 글이 입력된 상태에서 "전송" → 바로 전송
        if (chat && el.value.trim() && /^(전송|보내줘|보내기)$/.test(cleanCmd)) {
          triggerSend();
          return;
        }

        if (!rawText) return;

        // 문장 끝에 명령어가 붙어 들어온 경우도 처리
        if (chat && el.value.trim() && /(?:^|\s)전송[.!?~]*$/.test(rawText)) {
          const body = rawText.replace(/(?:^|\s)전송[.!?~]*$/, '').trim();
          const sep = base && !/\s$/.test(base) ? ' ' : '';
          setInputVal((base + sep + body).trim());
          triggerSend();
          return;
        }

        const sep = base && !/\s$/.test(base) ? ' ' : '';
        setInputVal(base + sep + rawText);

        // 4) 글이 입력된 상태에서 3초 동안 말이 없으면 자동 전송
        if (chat && el.value.trim()) {
          armAutoSend();
        }

        if (tdq) {
          clearTimeout(dictNl);
          dictNl = setTimeout(() => {
            if (!live() || dictR !== r || !el.value.trim()) return;
            try { tdqCommit(); } catch (x) {}
            dictKick();
          }, 2000);
        }

        if (wmic) {
          clearTimeout(dictNl);
          dictNl = setTimeout(() => {
            if (!live() || dictR !== r || !el.value || /\n$/.test(el.value)) return;
            setInputVal(el.value + '\n');
            el.scrollTop = el.scrollHeight;
            dictKick();
          }, 2000);
        }
      };

      r.onerror = e => {
        if (!live() || activeRec !== r) return;
        const er = (e && e.error) || '';
        if (/not-allowed|service-not-allowed/.test(er)) r._deny = true;
        else if (/audio-capture/.test(er)) r._cap = true;
        else if (er === 'network') r._net = true;
        else if (er === 'aborted') r._aborted = true;
      };

      r.onend = () => {
        releaseMic(r);
        if (r._done) return;
        r._done = true;

        if (!live() || activeRec !== r) return;
        activeRec = null;
        if (dictR === r) dictR = hold;

        if (r._deny) { end('마이크를 허용해 주세요 (주소창 왼쪽 → 권한)'); return; }
        if (r._aborted) return;
        if (Date.now() >= until) { end(); return; }

        if (r._cap) {
          oneShot = true;
          if (++capFail >= 5) { end('마이크를 쓸 수 없어요 · 잠시 뒤 다시 눌러 주세요'); return; }
          scheduleRetry(1500 + capFail * 500, go);
          return;
        }

        if (r._net) {
          if (++netFail >= 4) { end('네트워크 연결이 불안정해 말로 쓰기를 멈췄어요'); return; }
          scheduleRetry(800 * netFail, go);
          return;
        }

        if (!r._got && Date.now() - r._t0 < 1500) {
          quick++;
          oneShot = true;
          if (quick >= 6) { end('🎤 마이크가 말을 못 받고 있어요 · 잠시 뒤 다시 눌러 주세요'); return; }
          scheduleRetry(450 * quick, go);
          return;
        }

        // 노트8 등 구형 기기에서 onend 후 입력 누락 방지를 위해 base 갱신
        base = el.value;
        scheduleRetry(isLegacyAndroid ? 350 : 200, go);
      };

      micLive = r;
      try {
        r.start();
      } catch (e) {
        r._cap = true;
        r.onend();
      }
    }, live);
  };

  /* 보낸 뒤 · 다음 줄 뒤: 마이크는 끄지 않고, 이미 받은 말만 버려요 */
  dictKick = () => {
    if (!live()) return;
    clearTimeout(dictAuto); clearTimeout(dictNl);
    until = Date.now() + LIFE;
    const r = activeRec || dictR;
    if (r && r.start) {
      r._old = micK(dictJoin(r._lastRes || []));
      r._cut = r._n || 0;
    }
    base = el.value;
  };

  clearDictTimers();
  dictTick = setInterval(() => {
    if (!live()) { clearInterval(dictTick); return; }
    if (Date.now() > until) end();
  }, 1000);

  window.rpMicSilent = false;
  window.rpMicFirst = true;
  btn.classList.add('on');
  try { musicDuck(true); } catch (e) {}
  if (!tdq) toast(chat ? '🎤 말씀하세요 · 3초 쉬면 자동 전송 · "전송/취소/종료" 가능' : wmic ? '🎤 말씀하세요 · 2초 쉬면 다음 줄 · "종료"로 꺼요' : '🎤 말씀하세요 · "종료"를 말하거나 다시 눌러 꺼 주세요');

  dictR = hold;
  scheduleRetry(Math.max(0, 600 - (Date.now() - dictEnd)), go);
}