/* 빨간 우체통 native.js - 139번(마이크 처음만 소리) / 136번(설치형 17 키보드 높이 받기 · S26은 마이크 눌러도 키보드 안 올림 · 노트 8 키보드 마이크 안내) / 133번(옛날 폰 마이크 = 폰 음성 입력 창 · 키보드 내린 뒤 화면 되돌리기) / 132번(카톡 버튼: 폰 공유 창 또는 복사 + 카카오톡 열기) / 127번(설치형 16: 카톡 편지 링크로 앱을 열거나 플레이스토어에서 설치하면 그 편지 방을 먼저 열어요) / 124번(설치형 14: 앱이 폰 음성 인식을 직접 켜고 끔 · 오류를 화면에 알려 줌 · 안 되는 음성 인식 프로그램이면 다음 것으로) / 123번(앱 마이크 115번 방식으로 되돌림) / 122번(앱 마이크가 키보드 대신 폰 음성 인식을 바로 켬 · 1초 뒤 보내고 다시 켜기 그대로) / 121번(설치형 13: 새 폰 음성 입력 창 RpMic - 권한 안 묻고 바로 창 · 튕기지 않게) / 120번(앱 마이크 = 늘 폰 음성 입력 창 · 창이 바로 안 뜨면 키보드 마이크 안내) / 119번(로그인 실패하면 왜 안 됐는지 큰 글씨 상자 · 결과가 안 돌아오면 알려 줌 / 폰 마이크 오류가 안 보이던 것 고침 · 안 되면 폰 음성 입력 창으로) / 118번(로그인 단계 노란 글씨 화면에서 없앰) / 114번(LS is not defined 고침 · 앱 실제 키 해시 보여 주기) / 113번(로그인 단계 글씨: 첫 화면 아래에 어디까지 됐는지) / 112번(앱이 닫혀 있을 때 문자 읽어 주기 켜기·끄기) / 110번(로그인 뒤 시작하기 안 켜지던 것 · 앱이 돌아오면 로그인 상태 맞추기) / 109번(앱 안 카카오톡·구글 로그인) / 107번: 설치형 앱(플레이스토어 4번부터)에서만 움직여요 · 웹·크롬에서는 아무것도 안 해요
   · 알림: 앱 자체 알림 (msg_notify.mp3 소리 · 앱이 꺼져 있어도)
   · 배터리 '제한 없음': "허용" 창을 바로 띄워요
   · 말로 쓰기: 폰의 음성 인식을 직접 써요 (노트 8 같은 옛날 폰도)
   · 읽어 주기: 폰의 읽어 주기 엔진을 직접 써요 */
(function(){
  const C = window.Capacitor;
  if (!C || !C.isNativePlatform || !C.isNativePlatform()) return;
  window.RP_NATIVE = true;
  const P = n => C.registerPlugin(n);
  const Push = P('PushNotifications'), SR = P('SpeechRecognition'), TTS = P('TextToSpeech'), Bat = P('RpBattery'), Lg = P('RpLogin'), Spk = P('RpSpeak'), Mic = P('RpMic');
  /* 114번: index의 LS가 아직 없을 때(앱 막 열릴 때)도 되게 - 'LS is not defined' 오류 고침 */
  const LS = {
    get: (k, d) => { try { if (window.LS && window.LS.get) return window.LS.get(k, d); } catch (e) {} try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set: (k, v) => { try { if (window.LS && window.LS.set) return window.LS.set(k, v); } catch (e) {} try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };
  try { localStorage.setItem('rp_installed', '1'); localStorage.setItem('rp_twa', '1'); } catch (e) {}

  /* --- 알림 허용 상태 (index의 알림 버튼 글씨가 맞게 나오도록) --- */
  let perm = 'default';
  window.Notification = window.Notification || function(){};
  Object.defineProperty(window.Notification, 'permission', { get: () => perm, configurable: true });
  window.Notification.requestPermission = async () => {
    try { let s = await Push.checkPermissions(); if (s.receive !== 'granted') s = await Push.requestPermissions(); perm = s.receive === 'granted' ? 'granted' : s.receive === 'denied' ? 'denied' : 'default'; } catch (e) {}
    return perm;
  };
  Push.checkPermissions().then(s => { perm = s.receive === 'granted' ? 'granted' : s.receive === 'denied' ? 'denied' : 'default'; }).catch(() => {});

  /* --- 알림 통로 (소리 = msg_notify.mp3) --- */
  Push.createChannel({ id: 'rp_msg', name: '새 메시지·편지', description: '빨간 우체통 새 메시지', importance: 5, visibility: 1, sound: 'msg_notify.mp3', vibration: true, lights: true, lightColor: '#D6342C' }).catch(() => {});

  /* 알림 주소(토큰)를 서버에 적어요 - index의 setupPush가 불러요 */
  let tokWait = null;
  window.rpNativePush = async function(save){
    const p = await window.Notification.requestPermission();
    if (p !== 'granted') return p;
    if (!tokWait) tokWait = new Promise(ok => {
      Push.addListener('registration', t => ok(t && t.value)).catch(() => {});
      Push.addListener('registrationError', () => ok(null)).catch(() => {});
      setTimeout(() => ok(null), 20000);
    });
    try { await Push.register(); } catch (e) {}
    const tok = await tokWait; tokWait = null;
    if (tok) await save(tok);
    return tok ? 'granted' : 'error';
  };

  /* 112번: 앱이 닫혀 있을 때 문자 읽어 주기 (설치형 8번부터) */
  window.RP_SPEAK = !!(C.isPluginAvailable && C.isPluginAvailable('RpSpeak'));
  window.rpSpeakGet = async () => { try { return !!(await Spk.get()).on; } catch (e) { return true; } };
  window.rpSpeakSet = async on => { try { return !!(await Spk.set({ on: !!on })).on; } catch (e) { return !!on; } };

  /* 알림을 누르면 그 대화방으로 */
  Push.addListener('pushNotificationActionPerformed', a => {
    const d = (a && a.notification && a.notification.data) || {}, room = d.room;
    if (!room) return;
    let n = 0;
    (function go(){
      if (typeof openRoom === 'function' && typeof saveRoom === 'function' && typeof FB !== 'undefined' && FB) {
        try { unRemove(room); saveRoom(room, d.name || d.title || null); openRoom(room); } catch (e) {}
      } else if (++n < 60) setTimeout(go, 250);
    })();
  }).catch(() => {});

  /* --- 113번: 로그인 단계 글씨 (첫 화면 아래 노란 작은 글씨 · 사진 찍어 Claude에게) --- */
  const TR = () => { try { return JSON.parse(localStorage.getItem('rp_trace') || '[]'); } catch (e) { return []; } };
  const trace = window.rpTrace = m => {
    const d = new Date(), t = ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2) + ':' + ('0' + d.getSeconds()).slice(-2);
    const a = TR(); a.push(t + ' ' + String(m).slice(0, 120)); while (a.length > 10) a.shift();
    try { localStorage.setItem('rp_trace', JSON.stringify(a)); } catch (e) {}
    drawTr();
  };
  function drawTr(){   /* 118번: 화면 노란 글씨 없앰 (기록은 안쪽에만 남겨요) */
    const b = document.getElementById('rpTrace'); if (b) b.remove();
  }
  /* 114번: 이 앱이 실제로 서명된 키 해시 (카카오·파이어베이스에 넣은 값과 맞는지 보려고) */
  try { Lg.keyInfo().then(r => { window.rpKeyLine = '키 해시: ' + (r.keyHash || '?') + ' / SHA-1: ' + (r.sha1 || '?'); try { console.log('[rp] ' + window.rpKeyLine); } catch (e) {} }).catch(() => {}); } catch (e) {}
  document.addEventListener('DOMContentLoaded', () => { trace('앱 열림 · 로그인 부품 ' + (C.isPluginAvailable && C.isPluginAvailable('RpLogin') ? '있음' : '없음') + ' · 인증 기억 ' + (LS.get('rp_auth', null) ? '있음' : '없음')); });

  /* --- 119번: 로그인이 안 되면 왜 안 됐는지 큰 글씨 상자로 (사진 찍어 Claude에게) · 누르면 닫혀요 --- */
  function loginErr(who, e, why){
    const m = why || String((e && (e.code || e.message)) || e || '알 수 없음');
    trace(who + ': 실패 ' + m);
    const show = () => {
      if (!document.body) { setTimeout(show, 300); return; }
      let b = document.getElementById('rpLoginErr');
      if (!b) { b = document.createElement('div'); b.id = 'rpLoginErr'; b.style.cssText = 'position:fixed;left:10px;right:10px;bottom:12px;z-index:2147483647;background:#1c0f0f;border:2px solid #ff6b5b;border-radius:14px;padding:14px 16px;color:#fff;font:18px/1.5 sans-serif;white-space:pre-wrap;word-break:break-all;box-shadow:0 6px 24px rgba(0,0,0,.6)'; b.onclick = () => b.remove(); document.body.appendChild(b); }
      b.textContent = '⚠ ' + who + ' 로그인이 안 됐어요\n' + m.slice(0, 220) + '\n\n' + (window.rpKeyLine || '') + '\n\n이 화면을 사진 찍어 보내 주세요 · 누르면 닫혀요';
    };
    show();
  }
  function loginOk(){ const b = document.getElementById('rpLoginErr'); if (b) b.remove(); lgWait = null; }
  /* 119번: 카카오·구글 창에서 돌아왔는데 결과가 안 오면 (앱이 결과를 잃어버림) 알려 줘요 */
  let lgWait = null;
  function lgBack(){
    if (!lgWait || document.hidden) return;
    const w = lgWait;
    setTimeout(() => { if (lgWait === w && !LS.get('rp_auth', null)) { lgWait = null; loginErr(w.who, null, '로그인 창에서 앱으로 결과가 돌아오지 않았어요 (계속하기를 누른 뒤 앱으로 돌아옴)'); } }, 8000);
  }
  document.addEventListener('visibilitychange', lgBack);

  /* --- 109번: 앱 안 로그인 (카카오톡 앱으로 바로 · 구글 계정 고르면 바로) --- */
  const isCancel = e => /cancel/i.test(String((e && (e.code || e.message)) || e));
  async function nativeGoogle(A, auth){   // signInWithPopup 대신 (분홍 X 화면이 안 나와요)
    let r;
    trace('구글: 계정 고르기 창 열기'); lgWait = { who: '구글' };
    try { r = await Lg.google(); } catch (e) { lgWait = null; loginErr('구글', e, isCancel(e) ? '구글 계정 창이 닫혔어요 (취소 · ' + ((e && (e.code || e.message)) || e) + ')' : ''); const er = new Error('google'); er.code = isCancel(e) ? 'auth/popup-closed-by-user' : 'auth/native-google'; throw er; }
    trace('구글: 계정 받음 (열쇠 ' + (r && r.idToken ? '있음' : '없음') + ') → 파이어베이스');
    lgWait = null;
    try { const res = await A.signInWithCredential(auth, A.GoogleAuthProvider.credential(r.idToken)); trace('구글: 파이어베이스 로그인 됨'); loginOk(); return res; }
    catch (e) { loginErr('구글(파이어베이스)', e); throw e; }
  }
  async function nativeKakao(){
    try { click(); } catch (e) {}
    let at;
    trace('카카오: 카카오톡 열기'); lgWait = { who: '카카오' };
    try { at = (await Lg.kakao()).accessToken; } catch (e) { lgWait = null; loginErr('카카오', e, isCancel(e) ? '카카오 창이 닫혔어요 (취소) · 계속하기를 눌렀는데 이 글이 나오면 앱으로 돌아오는 길이 막힌 거예요' : ''); return; }
    lgWait = null;
    trace('카카오: 열쇠 ' + (at ? '받음' : '없음') + ' → 서버');
    toast('💬 카카오 로그인 중…');
    try {
      await fbInit();
      const r = await fetch(KAKAO_FN, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ access_token: at }) });
      const j = await r.json().catch(() => ({}));
      if (!j.token) throw new Error(j.error || ('서버 ' + r.status));
      trace('카카오: 서버 열쇠 받음 → 파이어베이스');
      const A = await authModule(), res = await A.signInWithCustomToken(A.getAuth(FB.app), j.token);
      trace('카카오: 파이어베이스 로그인 됨'); loginOk();
      await afterLogin({ uid: res.user.uid, displayName: j.name || '' }, 'kakao');
      const pr = LS.get('rp_pinreset', '');
      if (pr) {   // 일기장 암호 잊었어요 → 같은 카카오 계정이면 암호 지우기
        LS.set('rp_pinreset', '');
        if (pr === res.user.uid) { LS.set('rp_dpin', ''); FB.D.set(FB.D.ref(FB.db, 'giftstory/users/' + pr + '/my/pin'), null).catch(() => {}); toast('✓ 확인됐어요 · 일기장을 열면 새 암호를 정해요'); }
        else toast('처음에 쓰던 카카오 계정으로 로그인해 주세요');
        return;
      }
      toast('✓ 카카오로 로그인했어요');
    } catch (e) { loginErr('카카오(서버·파이어베이스)', e); }
  }
  window.rpNativeKakaoLogout = () => Lg.kakaoLogout().catch(() => {});
  /* index가 다 읽힌 뒤 로그인 함수를 앱용으로 바꿔요 */
  document.addEventListener('DOMContentLoaded', () => {
    try {
      const webPrep = loginPrep, webGoogle = googleLogin;
      const fix = () => { if (LG && !LG.native) { const W = LG; LG = { A: Object.assign({}, W.A, { signInWithPopup: (auth) => nativeGoogle(W.A, auth) }), auth: W.auth, prov: W.prov, native: true }; } };
      loginPrep = () => webPrep().then(() => { fix(); return LG; });
      googleLogin = () => { fix(); webGoogle(); };
      loginPrep().catch(() => {});
      kakaoLogin = nativeKakao;
      const webAfter = afterLogin;   // 113번: 로그인 뒤 처리 단계도 글씨로
      afterLogin = async (u, k) => {
        trace('로그인 뒤 처리 시작 (' + (k || 'google') + ')');
        try { await webAfter(u, k); trace('로그인 뒤 처리 끝 · 인증 기억 ' + (LS.get('rp_auth', null) ? '있음' : '없음') + ' · 시작하기 ' + (typeof nsAuthOk === 'function' && nsAuthOk() ? '켜짐' : '꺼짐')); }
        catch (e) { loginErr('로그인 뒤 처리', e); throw e; }
      };
    } catch (e) { trace('앱 로그인 준비 오류 ' + ((e && e.message) || e)); }
  });

  /* --- 110번: 로그인은 됐는데 시작하기가 안 켜지는 것 고치기 ---
     앱이 잠깐 뒤로 갔다 오면(카카오·구글 창) 로그인 결과를 받던 자리가 사라져요.
     그래서 파이어베이스에는 로그인돼 있는데 앱 기억(rp_auth)이 없어 시작하기가 흐리게 남아요.
     → 앱이 다시 보일 때마다 파이어베이스 로그인 상태를 보고 기억을 맞춰요 */
  async function rpRecoverAuth(){
    try {
      if (LS.get('rp_auth', null)) return;
      if (typeof fbInit !== 'function' || typeof authModule !== 'function') return;
      await fbInit();
      const A = await authModule(), u = A.getAuth(FB.app).currentUser;
      const st = !u ? '없음' : u.isAnonymous ? '익명' : ((u.providerData || []).map(p => p.providerId).join(',') || '맞춤 열쇠');
      if (st !== rpRecoverAuth._st) { rpRecoverAuth._st = st; trace('되돌아옴 확인: 파이어베이스 로그인 ' + st); }
      if (!u || u.isAnonymous) return;   // 익명 로그인(처음 열 때 자동)은 제외
      const google = (u.providerData || []).some(p => p.providerId === 'google.com');
      await afterLogin(u, google ? 'google' : 'kakao');
      if (typeof nsSync === 'function') nsSync();
    } catch (e) { trace('되돌아옴 확인 오류 ' + ((e && (e.code || e.message)) || e)); }
  }
  rpRecoverAuth();
  document.addEventListener('visibilitychange', () => { if (!document.hidden) rpRecoverAuth(); });
  try { C.Plugins && C.Plugins.App && C.Plugins.App.addListener('appStateChange', d => { if (d && d.isActive) rpRecoverAuth(); }); } catch (e) {}
  /* 110번: 카카오·구글 창이 떠 있는 동안 첫 화면 버튼을 한 번 더 맞춰 줘요 */
  setInterval(() => { if (!LS.get('rp_auth', null)) rpRecoverAuth(); }, 3000);

  /* --- 배터리 '제한 없음' --- */
  window.rpNativeBattery = () => Bat.request().catch(() => {});
  window.rpNativeBatteryOk = () => Bat.isIgnoring().then(r => !!(r && r.ignoring)).catch(() => false);

  /* --- 말로 쓰기: webkitSpeechRecognition 대신 폰 음성 인식 --- */
  let srOk = null;
  async function srPerm(){
    if (srOk) return true;
    try { let s = await SR.checkPermissions(); if (s.speechRecognition !== 'granted') s = await SR.requestPermissions(); srOk = s.speechRecognition === 'granted'; } catch (e) { srOk = false; }
    return srOk;
  }
  /* 123번: 앱 마이크를 115번 방식으로 되돌림 (119~122번 고친 것들 뺌 · 115번이 제일 잘 됐음) */
  let srCur = null;
  class NativeSR {
    constructor(){ this.lang = 'ko-KR'; this.continuous = false; this.interimResults = true; this.maxAlternatives = 1; this.onresult = this.onerror = this.onend = this.onstart = null; this._on = false; this._txt = ''; this._hs = []; }
    _emit(t, fin){ if (!this.onresult) return; const r = { 0: { transcript: t, confidence: 1 }, length: 1, isFinal: fin, item(i){ return this[i]; } }; const rs = { 0: r, length: 1, item(i){ return this[i]; } }; try { this.onresult({ resultIndex: 0, results: rs }); } catch (e) {} }
    async start(){
      if (srCur && srCur !== this) { try { srCur.abort(); } catch (e) {} }
      srCur = this; this._on = true; this._txt = '';
      if (!(await srPerm())) { this._err('not-allowed'); return; }
      if (!this._on) return;
      try {
        this._hs.push(await SR.addListener('partialResults', d => { if (!this._on) return; const t = ((d && d.matches) || [])[0] || ''; if (t && t !== this._txt) { this._txt = t; this._emit(t, false); } }));
        this._hs.push(await SR.addListener('listeningState', d => { if (d && d.status === 'stopped') setTimeout(() => this._fin(), 250); }));
      } catch (e) {}
      if (this.onstart) try { this.onstart(); } catch (e) {}
      SR.start({ language: this.lang || 'ko-KR', maxResults: 1, partialResults: true, popup: false })
        .then(r => { const t = r && r.matches && r.matches[0]; if (t) { this._txt = t; } })
        .catch(e => { const m = String((e && e.message) || e); this._err(/permission/i.test(m) ? 'not-allowed' : /busy|client/i.test(m) ? 'audio-capture' : 'no-speech'); });
    }
    _err(code){ if (this.onerror) try { this.onerror({ error: code }); } catch (e) {} this._fin(); }
    _fin(){
      if (!this._on) return; this._on = false;
      if (this._txt) this._emit(this._txt, true);
      this._hs.forEach(h => { try { h.remove(); } catch (e) {} }); this._hs = [];
      if (srCur === this) srCur = null;
      if (this.onend) try { this.onend(); } catch (e) {}
    }
    stop(){ SR.stop().catch(() => {}); setTimeout(() => this._fin(), 300); }
    abort(){ this._txt = ''; this.onresult = null; SR.stop().catch(() => {}); this._fin(); }
  }
  const tst = m => { try { if (typeof window.toast === 'function') window.toast(m); } catch (e) {} };
  /* 124번(설치형 14부터): 앱 마이크 = 앱이 폰 음성 인식을 직접 켜고 끔 (RpMic)
     · 들은 글·오류가 그대로 와요 → 오류면 화면에 '🎤 …' 작게 알려 줌
     · 이 폰의 음성 인식 프로그램이 안 되면 다음 프로그램(삼성·구글)으로 바꿔서 기억 */
  let m14 = null;   // 설치형 14인지 (engines가 있으면 14)
  const m14Ready = (() => { try { return Mic.engines().then(r => { m14 = r || {}; }).catch(() => { m14 = false; }); } catch (e) { m14 = false; return Promise.resolve(); } })();
  const ERRS = { 1: '인터넷 느림', 2: '인터넷 오류', 3: '마이크 오류', 4: '음성 서버 오류', 5: '음성 인식 오류', 6: '말소리 없음', 7: '못 알아들음', 8: '음성 인식 바쁨', 9: '마이크 권한 없음', 10: '요청 많음', 11: '음성 서버 끊김', 12: '한국어 안 됨', 13: '한국어 안 됨' };
  const engList = () => ((m14 && m14.list) || []);
  function engNow(){ const l = engList(), i = LS.get('rp_mic_eng', -1); return i >= 0 && i < l.length ? l[i] : ''; }
  function engNext(){ const l = engList(); if (l.length < 2) return; let i = LS.get('rp_mic_eng', -1); i = (i + 1) % l.length; LS.set('rp_mic_eng', i); trace('마이크 프로그램 바꿈: ' + l[i]); }
  let m14Perm = false;
  class MicSR {
    constructor(){ this.lang = 'ko-KR'; this.continuous = false; this.interimResults = true; this.maxAlternatives = 1; this.onresult = this.onerror = this.onend = this.onstart = null; this._on = false; this._txt = ''; this._h = null; this._w = 0; this._heard = false; }
    _emit(t, fin){ if (!this.onresult) return; const r = { 0: { transcript: t, confidence: 1 }, length: 1, isFinal: fin, item(i){ return this[i]; } }; const rs = { 0: r, length: 1, item(i){ return this[i]; } }; try { this.onresult({ resultIndex: 0, results: rs }); } catch (e) {} }
    async start(){
      if (srCur && srCur !== this) { try { srCur.abort(); } catch (e) {} }
      srCur = this; this._on = true; this._txt = ''; this._heard = false;
      if (!m14Perm) { try { let s = await Mic.checkPermissions(); if (s.mic !== 'granted') s = await Mic.requestPermissions(); m14Perm = s.mic === 'granted'; } catch (e) { m14Perm = false; } }
      if (!m14Perm) { tst('🎤 마이크 허용이 필요해요'); this._err('not-allowed'); return; }
      if (!this._on) return;
      try {
        this._h = await Mic.addListener('mic', d => {
          if (!this._on || !d) return;
          if (d.type === 'begin') this._heard = true;
          else if (d.type === 'partial' && d.text) { this._txt = d.text; this._emit(d.text, false); }
          else if (d.type === 'final') { if (d.text) this._txt = d.text; else if (this._heard) engBad(); this._fin(); }
          else if (d.type === 'end') { clearTimeout(this._w); this._w = setTimeout(() => this._fin(), 2500); }   // 마지막 글 기다리기
          else if (d.type === 'error') {
            const c = +d.code; trace('마이크 오류 ' + c);
            if (c === 6 || c === 7) { if (c === 7 && this._heard && !this._txt) engBad(); this._err('no-speech'); return; }
            tst('🎤 ' + (ERRS[c] || ('오류 ' + c)));
            if (c === 9) m14Perm = false; else engBad();
            this._err(c === 9 ? 'not-allowed' : c === 3 || c === 8 ? 'audio-capture' : 'network');
          }
        });
      } catch (e) {}
      if (this.onstart) try { this.onstart(); } catch (e) {}
      const q = !window.rpMicFirst; window.rpMicFirst = false;   // 139번: 처음 켤 때만 소리 · 다시 켜질 때는 조용히 (설치형 21부터)
      Mic.start({ language: this.lang || 'ko-KR', engine: engNow(), quiet: q }).catch(e => {
        trace('마이크 시작 오류 ' + ((e && (e.code || e.message)) || e));
        if (e && e.code === 'FAIL') engBad();
        tst('🎤 마이크를 다시 눌러 주세요');
        this._err('audio-capture');
      });
    }
    _err(code){ if (this.onerror) try { this.onerror({ error: code }); } catch (e) {} this._fin(); }
    _fin(){
      if (!this._on) return; this._on = false; clearTimeout(this._w);
      if (this._txt) this._emit(this._txt, true);
      if (this._h) { try { this._h.remove(); } catch (e) {} this._h = null; }
      if (srCur === this) srCur = null;
      if (this.onend) try { this.onend(); } catch (e) {}
    }
    stop(){ Mic.stop().catch(() => {}); clearTimeout(this._w); this._w = setTimeout(() => this._fin(), 2500); }
    abort(){ this._txt = ''; this.onresult = null; Mic.cancel().catch(() => {}); this._fin(); }
  }
  let badN = 0;
  function engBad(){ if (++badN >= 2) { badN = 0; engNext(); } }
  /* 133번: 옛날 폰(안드로이드 10 이하, 노트 8 등) = 키보드 마이크와 같은 '폰 음성 입력 창'(말씀하세요)을 띄워요
     · 말하고 창이 닫히면 글이 들어가고 저절로 보낸 뒤, 창을 다시 띄워요 (손으로 다시 안 눌러도 됨)
     · 창에서 취소(뒤로)하면 마이크를 꺼요 · rp_mic_popup: 1 = 늘 이 창, 0 = 안 씀 */
  /* 134번: 노트 8처럼 '음성 입력 창'을 열어 줄 앱이 없는 폰은 창을 열면 앱이 꺼졌어요(ActivityNotFound)
     → 창 열기 전에 표시해 두고, 앱이 꺼졌다 다시 켜지면 그 폰은 창을 안 쓰고 앱 마이크로 */
  if (LS.get('rp_pop_try', 0) === 1) { LS.set('rp_pop_try', 0); LS.set('rp_mic_popup', 0); trace('음성 입력 창 없음 → 앱 마이크로'); }
  /* 138번: 음성 입력 창(133)·키보드 마이크 안내(136)는 안 써요 → 옛날 폰(노트 8 등)도 115번 방식(NativeSR) */
  const popOn = () => false;
  const oldPhone = () => av > 0 && av <= 10;
  class PopupSR {
    constructor(){ this.lang = 'ko-KR'; this.continuous = false; this.interimResults = true; this.maxAlternatives = 1; this.onresult = this.onerror = this.onend = this.onstart = null; this._on = false; }
    _emit(t){ if (!this.onresult) return; const r = { 0: { transcript: t, confidence: 1 }, length: 1, isFinal: true, item(i){ return this[i]; } }; const rs = { 0: r, length: 1, item(i){ return this[i]; } }; try { this.onresult({ resultIndex: 0, results: rs }); } catch (e) {} }
    async start(){
      if (srCur && srCur !== this) { try { srCur.abort(); } catch (e) {} }
      srCur = this; this._on = true;
      if (!(await srPerm())) { if (this.onerror) try { this.onerror({ error: 'not-allowed' }); } catch (e) {} this._fin(); return; }
      if (!this._on) return;
      if (this.onstart) try { this.onstart(); } catch (e) {}
      LS.set('rp_pop_try', 1);
      SR.start({ language: this.lang || 'ko-KR', maxResults: 1, partialResults: false, popup: true })
        .then(r => { LS.set('rp_pop_try', 0); if (!this._on) return; const t = r && r.matches && r.matches[0]; if (t) { this._emit(t); this._fin(); } else this._cancel(); })
        .catch(e => { LS.set('rp_pop_try', 0); const m = String((e && (e.message || e.code)) || e);
          if (/activity|intent|not.?found|not.?available|unavailable/i.test(m)) { LS.set('rp_mic_popup', 0); trace('음성 입력 창 없음 → 앱 마이크로'); tst('🎤 마이크를 한 번 더 눌러 주세요'); this._fin(); return; }
          this._cancel(); });
    }
    _cancel(){ const on = this._on; this._fin(); if (on) setTimeout(() => { try { if (typeof dictOff === 'function') dictOff(); } catch (e) {} }, 0); }
    _fin(){ if (!this._on) return; this._on = false; if (srCur === this) srCur = null; if (this.onend) try { this.onend(); } catch (e) {} }
    stop(){}
    abort(){ this.onresult = null; this._fin(); }
  }
  /* 설치형 14면 MicSR, 아니면 예전 방식 */
  class AutoSR {
    constructor(){ this._r = null; this.lang = 'ko-KR'; this.continuous = false; this.interimResults = true; this.maxAlternatives = 1; this.onresult = this.onerror = this.onend = this.onstart = null; }
    _make(){ const R = popOn() ? new PopupSR() : (m14 && !oldPhone()) ? new MicSR() : new NativeSR(); ['lang', 'continuous', 'interimResults', 'maxAlternatives'].forEach(k => R[k] = this[k]); ['onresult', 'onerror', 'onend', 'onstart'].forEach(k => R[k] = (...a) => this[k] && this[k](...a)); return R; }
    async start(){ await m14Ready; this._r = this._make(); return this._r.start(); }
    stop(){ if (this._r) this._r.stop(); }
    abort(){ if (this._r) this._r.abort(); }
  }
  window.SpeechRecognition = window.webkitSpeechRecognition = AutoSR;

  /* --- 읽어 주기: speechSynthesis 대신 폰 읽어 주기 엔진 --- */
  class Utter { constructor(t){ this.text = String(t || ''); this.lang = 'ko-KR'; this.rate = 1; this.pitch = 1; this.volume = 1; this.voice = null; this.onend = this.onerror = this.onstart = null; } }
  const q = []; let busy = false, gen = 0;
  const ss = {
    get speaking(){ return busy; }, get pending(){ return q.length > 0; }, paused: false,
    getVoices(){ return [{ name: '한국어', lang: 'ko-KR', localService: true, default: true, voiceURI: 'ko-KR' }]; },
    onvoiceschanged: null,
    speak(u){ q.push(u); if (!busy) next(); },
    cancel(){ q.length = 0; gen++; busy = false; TTS.stop().catch(() => {}); },
    pause(){}, resume(){},
    addEventListener(){}, removeEventListener(){}
  };
  function next(){
    const u = q.shift(); if (!u) { busy = false; return; }
    busy = true; const g = gen;
    if (u.onstart) try { u.onstart({}); } catch (e) {}
    const rate = Math.max(.5, Math.min(2, (+u.rate || 1) * .9));   // 웹 속도와 비슷하게
    TTS.speak({ text: u.text, lang: 'ko-KR', rate, pitch: +u.pitch || 1, volume: +u.volume || 1, category: 'playback', queueStrategy: 0 })
      .then(() => { if (g !== gen) return; if (u.onend) try { u.onend({}); } catch (e) {} next(); })
      .catch(() => { if (g !== gen) return; if (u.onerror) try { u.onerror({ error: 'synthesis-failed' }); } catch (e) {} next(); });
  }
  try { Object.defineProperty(window, 'speechSynthesis', { value: ss, configurable: true, writable: true }); } catch (e) { window.speechSynthesis = ss; }
  window.SpeechSynthesisUtterance = Utter;
  /* --- 127번: 카톡 편지 링크 → 앱 (이미 있으면 redpost://open?room=… / 새로 설치하면 플레이스토어가 넘겨준 정보로) 그 편지 먼저 --- */
  const SSg = k => { try { return sessionStorage.getItem(k); } catch (e) { return null; } }, SSs = (k, v) => { try { sessionStorage.setItem(k, v); } catch (e) {} };
  function rpGoLetter(qs){
    const q = new URLSearchParams(String(qs || '').replace(/^\?/, '')), r = q.get('room');
    if (!r || !/^[\w-]{3,64}$/.test(r)) return false;
    if (new URLSearchParams(location.search).get('room') === r) return false;
    const o = new URLSearchParams(); ['room', 'f', 'iv', 'lt'].forEach(k => { if (q.get(k)) o.set(k, q.get(k)); });
    location.replace(location.origin + '/?' + o.toString()); return true;
  }
  function rpFromUrl(u){
    if (!u || !/^redpost:/i.test(u) || SSg('rp_lu_done') === u) return false;
    SSs('rp_lu_done', u); const i = u.indexOf('?'); return i >= 0 && rpGoLetter(u.slice(i + 1));
  }
  function rpRefCheck(){
    if (LS.get('rp_ref_done', 0)) return;
    let Ref = null; try { Ref = P('RpReferrer'); } catch (e) { return; }
    Ref.get().then(r => {
      if (!r || !r.ok) return;   // 플레이스토어와 연결이 안 되면 다음에 켤 때 다시
      LS.set('rp_ref_done', 1);
      let s = r.ref || ''; try { s = decodeURIComponent(s); } catch (e) {}
      if (/(^|&)room=/.test(s)) rpGoLetter(s);
    }).catch(() => {});   // 설치형 15 이하(기능 없음)는 그냥 넘어가요
  }
  try {
    const A = C.Plugins && C.Plugins.App;
    if (A) {
      A.addListener('appUrlOpen', d => { rpFromUrl(d && d.url); });
      A.getLaunchUrl().then(r => { if (!rpFromUrl(r && r.url)) rpRefCheck(); }).catch(rpRefCheck);
    } else rpRefCheck();
  } catch (e) { rpRefCheck(); }

  /* --- 132번: 설치형 앱에는 웹의 '공유하기'(navigator.share)가 없어서 카톡 버튼이 '복사했어요'만 나왔어요
     · 앱에 공유 부품(Share)이 있으면 → 폰 공유 창 (카톡 골라 친구 선택)
     · 없으면 → 글을 복사하고 카카오톡을 바로 열어요 (친구 골라 붙여 넣기) --- */
  const shareOk = !!(C.isPluginAvailable && C.isPluginAvailable('Share'));
  async function nShare(o){
    o = o || {};
    const body = [o.text, o.url].filter(Boolean).join('\n');
    if (shareOk) { try { await P('Share').share({ title: o.title || '빨간 우체통', text: body, dialogTitle: '카카오톡을 골라 주세요' }); return true; } catch (e) { return !/cancel/i.test(String(e && e.message)) ? false : true; } }
    return false;
  }
  if (shareOk) try { Object.defineProperty(navigator, 'share', { value: nShare, configurable: true, writable: true }); } catch (e) {}
  /* 138번(설치형 20부터): 카톡 버튼 = 카카오톡 '친구 고르기' 화면을 바로 (RpShare) */
  const kOk = !!(C.isPluginAvailable && C.isPluginAvailable('RpShare')), KS = kOk ? P('RpShare') : null;
  window.rpNativeKakao = async function(text, url){
    if (kOk) { try { await KS.kakao({ text: [text, url].filter(Boolean).join('\n') }); return true; } catch (e) {} }
    if (shareOk && await nShare({ text, url })) return true;
    const body = [text, url].filter(Boolean).join('\n');
    try { await navigator.clipboard.writeText(body); } catch (e) { const a = document.createElement('textarea'); a.value = body; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (x) {} a.remove(); }
    try { if (typeof toast === 'function') toast('📋 초대 글을 복사했어요 · 카톡에서 친구를 골라 붙여 넣어 주세요'); } catch (e) {}
    setTimeout(() => { location.href = 'kakaotalk://launch'; }, 600);   // 앱이 카카오톡을 바로 열어요 (sms: 와 같은 길)
    return true;
  };

  /* --- 132번: 안드로이드 15 이상(S26 등)은 키보드가 올라와도 앱 화면이 안 줄어서 보내기·마이크 줄이 키보드 밑에 가려졌어요
     → 화면이 스스로 안 줄 때만 키보드 높이만큼 화면을 줄여요 (예전 폰은 그대로) --- */
  const av = (navigator.userAgent.match(/Android (\d+)/) || [])[1] | 0;
  let kbH = 0, kbBase = 0;
  const vh = () => window.visualViewport ? visualViewport.height : innerHeight;
  const kbSet = h => { h = Math.max(0, Math.round(h || 0)); if (h === kbH) return; kbH = h; window.rpKbH = h; try { window.dispatchEvent(new Event('rpkb')); } catch (e) {} };
  const shrunk = () => kbBase && vh() < kbBase * .85;   // 화면이 스스로 줄었으면 손대지 않아요
  const typingEl = () => { const a = document.activeElement; return a && /^(TEXTAREA|INPUT)$/.test(a.tagName) && !/^(checkbox|radio|file|button)$/i.test(a.type || ''); };
  let kbSig = false, imeNative = false;
  /* 136번: 설치형 17부터 폰이 키보드 높이를 직접 알려 줘요 (올라옴·내려감 모두) → 짐작 대신 이 값으로 입력줄을 맞춰요 */
  window.rpIme = h => { imeNative = true; kbSig = true; if (!kbH) kbBase = vh(); kbSet(h); };
  /* 136번: 키보드 높이를 모르는 폰(S26 + 설치형 16)은 마이크를 눌러도 키보드를 안 올려요 (입력줄이 키보드에 가려지던 것) */
  window.rpNoMicKb = () => av >= 15 && !imeNative;
  /* 136번: 노트 8처럼 앱 마이크·음성 입력 창이 다 안 되는 옛날 폰 → 앱 마이크를 누르면 키보드를 띄우고 키보드 마이크 안내 */
  window.rpKbMic = () => false;   // 138번: 키보드 마이크 안내 없앰
  if (av >= 15 && navigator.virtualKeyboard) {
    try {
      navigator.virtualKeyboard.overlaysContent = true;
      navigator.virtualKeyboard.addEventListener('geometrychange', e => { kbSig = true; const r = e.target.boundingRect; kbSet(typingEl() ? (r && r.height) : 0); });
    } catch (e) {}
  }
  const KB = C.isPluginAvailable && C.isPluginAvailable('Keyboard') ? P('Keyboard') : null;
  if (KB) {
    KB.addListener('keyboardDidShow', i => { kbSig = true; setTimeout(() => { if (!shrunk()) kbSet(i && i.keyboardHeight); }, 120); }).catch(() => {});
    KB.addListener('keyboardDidHide', () => kbSet(0)).catch(() => {});
  }
  /* 135번: 마이크를 누르면 앱이 글 칸을 스스로 골라 두는데(키보드는 안 올라옴), 그것까지 키보드로 잘못 봐서
     S26에서 입력줄이 화면 가운데 떠 있었어요 → 사람이 글 칸을 직접 눌렀을 때만 키보드로 봐요 */
  let touchT = 0;
  const guess = () => {
    if (av < 15) return;
    setTimeout(() => {   // 아무 신호도 없고 화면도 안 줄었으면 → 화면 높이의 40%를 키보드로 봐요
      if (imeNative || kbSig || kbH || shrunk() || !typingEl() || Date.now() - touchT > 1500) return;
      kbSet((window.screen && screen.height ? Math.min(screen.height, innerHeight + 200) : innerHeight) * .4);
    }, 600);
  };
  document.addEventListener('pointerdown', e => {
    if (!e.target.closest || !e.target.closest('input,textarea')) return;
    touchT = Date.now();
    if (e.target === document.activeElement && !kbH) guess();   // 이미 골라져 있던 글 칸을 눌러 키보드가 올라올 때
  }, true);
  document.addEventListener('focusin', () => {
    if (!typingEl()) return;
    if (!kbH) kbBase = vh();
    guess();
  });
  document.addEventListener('focusout', () => setTimeout(() => { if (!typingEl()) kbSet(0); }, 150));
  /* 133번: 폰 아래 '∨' 로 키보드만 내리면 앱이 알 수 없어서 화면이 줄어든 채로 남았어요(입력줄이 안 내려옴·홈이 위쪽에 눌림)
     → 입력칸 밖을 누르거나, 뒤로 가기, 다른 앱 갔다 오면 키보드를 닫고 화면을 원래대로 */
  window.rpKbReset = () => { if (!kbH) return false; const a = document.activeElement; try { if (a && a.blur) a.blur(); } catch (e) {} kbSet(0); return true; };
  document.addEventListener('pointerdown', e => { if (kbH && !e.target.closest('footer,input,textarea,.tdadd,.pmenu')) window.rpKbReset(); }, true);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) window.rpKbReset(); });
})();
