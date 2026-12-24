/* 빨간 우체통 spk.js - 152번: 스피커폰 대화 (모든 대화방 · 한 방에 네 명까지)
   · 대화방 맨 위 오른쪽 전화기 아이콘을 누르면 그 방 사람들에게 울리고, 누른 사람끼리만 말로 대화해요 (안 누른 사람은 평소처럼 문자)
   · 목소리는 폰끼리 바로 오가요 - 서버는 서로 찾을 때만 잠깐 쓰고, 끝나면 바로 지워요 (녹음·저장 안 함)
   · 대화하는 동안 자동 읽어 주기·말로 쓰기 마이크는 저절로 쉬고, 끊으면 원래대로 돌아와요
   서버 자리: rooms/방/spk/m/내번호 = 들어와 있는 사람 · rooms/방/spk/s/받는번호 = 연결 정보 */
const RPSPK = (() => {
  const MAX = 4, RING = 45000, OLD = 150000;
  const T = { on: false, room: null, get hold(){ return T.on || busy; } };   // hold: 자동 읽기·말로 쓰기를 쉬는 동안
  let sid = '', stream = null, peers = {}, un = [], beat = 0, lvl = 0, muted = false, busy = false, hadMic = false, lock = null, off = 0, offUn = null;
  const list = {}, rung = {};      // 방마다 들어와 있는 사람 · 이미 울린 것
  const now = () => Date.now() + off;
  const ref = p => FB.D.ref(FB.db, 'giftstory/rooms/' + p);
  const live = v => Object.entries(v || {}).filter(([, m]) => m && m.u && now() - (m.t || 0) < OLD).sort((a, b) => a[1].j - b[1].j);
  const others = id => live(list[id]).filter(([k]) => k !== sid);
  const nm = m => esc(String(m.n || '친구').slice(0, 12));

  /* ----- 모양 ----- */
  const PHONE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 16.6v2.6a1.8 1.8 0 0 1-2 1.8A16.6 16.6 0 0 1 3 6a1.8 1.8 0 0 1 1.8-2h2.6a1.6 1.6 0 0 1 1.6 1.3c.1.9.3 1.7.6 2.5a1.7 1.7 0 0 1-.4 1.8L8.1 10.7a13.5 13.5 0 0 0 5.2 5.2l1.1-1.1a1.7 1.7 0 0 1 1.8-.4c.8.3 1.6.5 2.5.6a1.6 1.6 0 0 1 1.3 1.6z"/><path d="M14.5 7.3a3 3 0 0 1 2.2 2.2M15 3.6a6.6 6.6 0 0 1 5.4 5.4"/></svg>';
  const MIC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/><path class="no" d="M4 4l16 16"/></svg>';
  const st = document.createElement('style');
  st.textContent = `
#spkBar{flex:none;z-index:5;height:0}
body.home #spkBar{display:none}
#spkBtn{position:absolute;right:8px;top:6px;display:flex;align-items:center;gap:6px;min-height:40px;padding:4px;border:0;background:none;box-shadow:none;color:#7fd3ff;font:700 15px/1.2 "Noto Sans KR",sans-serif;filter:drop-shadow(0 0 3px #000) drop-shadow(0 0 3px #000)}
#spkBtn svg{width:32px;height:32px;flex:none}
#spkBtn.live{color:#8dffb0}#spkBtn.live svg{animation:spkP 1.2s infinite}
@keyframes spkP{50%{transform:scale(1.15)}}
body:not(.dark) #spkBtn{color:#0b6ea8;filter:drop-shadow(0 0 3px #fff) drop-shadow(0 0 3px #fff)}
#spkOn{display:none;align-items:center;gap:8px;padding:8px 10px;background:#12301f;border-bottom:1px solid #2f7a50;color:#fff}
#spkBar.on{height:auto}#spkBar.on #spkBtn{display:none}#spkBar.on #spkOn{display:flex}
#spkBar.sv{position:fixed;left:0;right:0;top:0;z-index:2000;display:block!important}
#spkWho{flex:1;min-width:0;display:flex;flex-wrap:wrap;gap:4px 10px;font:700 17px/1.35 "Noto Sans KR",sans-serif}
#spkWho span{color:#cfe8d8}#spkWho span.wait{opacity:.55}#spkWho span.talk{color:#ffe14d}
#spkOn button{flex:none;min-height:42px;border:0;box-shadow:none;color:#fff;font:700 17px/1 "Noto Sans KR",sans-serif}
#spkMic{width:42px;padding:5px;background:none}#spkMic svg{width:30px;height:30px}#spkMic .no{display:none}
#spkMic.off{color:#ff8a80}#spkMic.off .no{display:block}
#spkEnd{padding:0 16px;border-radius:12px;background:#d33}
#spkRing{z-index:2100}
#spkRing .panel{max-width:340px;text-align:center}#spkRing .ic svg{width:64px;height:64px;color:#8dffb0;animation:spkP 1s infinite}
#spkRing h2{font-size:22px;line-height:1.45;word-break:keep-all}
`;
  document.head.appendChild(st);
  const bar = document.createElement('div'); bar.id = 'spkBar';
  bar.innerHTML = `<button type="button" id="spkBtn" title="스피커폰으로 대화하기"><b></b>${PHONE}</button><div id="spkOn"><div id="spkWho"></div><button type="button" id="spkMic" title="내 마이크 끄기 · 켜기">${MIC}</button><button type="button" id="spkEnd">끊기</button></div>`;
  $('msgs').before(bar);
  const ro = document.createElement('div'); ro.className = 'ov'; ro.id = 'spkRing';
  ro.innerHTML = `<div class="panel"><div class="ic">${PHONE}</div><h2></h2><div class="twin"><button class="big" id="spkNo" style="background:#444;color:#fff;border:none">나중에</button><button class="big" id="spkYes" style="background:#2ecc71;color:#fff;border:none">같이 말하기</button></div></div>`;
  document.body.appendChild(ro);

  function draw(){
    { const b = $('spkBtn'), lb = $('leaveBar'), to = lb.classList.contains('show') && !T.on ? lb : bar;   // 162번: 나가기가 있는 방은 나가기 바로 왼쪽에 (겹쳐서 가리지 않게)
      if (b.parentNode !== to) to === lb ? lb.insertBefore(b, $('leaveBtn')) : bar.prepend(b); }
    bar.classList.toggle('on', T.on); bar.classList.toggle('sv', T.on && S.on);
    if (T.on) {
      const o = others(T.room);
      const h = `<span${muted ? ' class="wait"' : ''}>나</span>` + (o.length ? o.map(([k, m]) => { const p = peers[k]; return `<span data-k="${esc(k)}" class="${p && p.ok ? (p.talk ? 'talk' : '') : 'wait'}">${nm(m)}${p && p.ok ? '' : p && p.bad ? ' (연결 안 됨)' : ' (연결 중)'}</span>`; }).join('') : '<span class="wait">기다리는 중…</span>');
      if (bar._h !== h) { bar._h = h; $('spkWho').innerHTML = h; }
      $('spkMic').classList.toggle('off', muted);
      return;
    }
    const b = $('spkBtn'), n = homeOn ? 0 : live(list[room]).length;
    b.style.display = homeOn || !room || isSelf(room) ? 'none' : '';
    b.classList.toggle('live', n > 0);
    const t = n ? `${n}명 대화 중` : ''; if (b.firstChild.textContent !== t) b.firstChild.textContent = t;
  }

  /* ----- 울리기 ----- */
  let ring = null, ringT = 0;
  function ringOn(id, k, m){
    rung[k] = 1; if (ring) return;
    ring = { id, k }; const g = nameMulti(id) || isGroup(id);
    ro.querySelector('h2').textContent = `${String(m.n || '친구').slice(0, 12)}님이 ${g ? roomName(id) + ' 방에서 ' : ''}스피커폰으로 같이 말하자고 해요`;
    showOv('spkRing'); dingdong(); ringT = setInterval(dingdong, 2500);
    if (navigator.vibrate) navigator.vibrate([400, 200, 400]);
    setTimeout(() => { if (ring && ring.k === k) ringOff(); }, Math.max(3000, RING - (now() - m.j)));
  }
  function ringOff(){ if (!ring) return; ring = null; clearInterval(ringT); hideOv('spkRing'); }
  $('spkNo').onclick = () => { click(); ringOff(); };
  $('spkYes').onclick = () => { click(); const id = ring && ring.id; ringOff(); if (!id) return; if (!S.on && (homeOn || room !== id)) openRoom(id); if (S.on || (!homeOn && room === id)) join(id, true); };

  function ringChk(id){
    const l = live(list[id]);
    if (T.hold || call || document.hidden || l.some(([, m]) => me.ids.includes(m.u))) return;
    l.forEach(([k, m]) => { if (m.r && !rung[k] && now() - m.j < RING && !isBlocked(m.u)) ringOn(id, k, m); });
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) Object.keys(list).forEach(ringChk); });   // 알림을 보고 앱으로 들어왔을 때

  /* 방마다 지켜보기 (영상통화를 지켜보는 자리에 같이 끼워요) */
  function watch(id){
    if (isSelf(id)) return () => {};
    if (!offUn) offUn = FB.D.onValue(FB.D.ref(FB.db, '.info/serverTimeOffset'), s => { off = +s.val() || 0; });
    return FB.D.onValue(ref(id + '/spk/m'), s => {
      list[id] = s.val() || {};
      const l = live(list[id]);
      if (ring && ring.id === id && (!l.length || l.some(([, m]) => me.ids.includes(m.u)))) ringOff();   // 다 끊었거나 내 다른 폰에서 받음
      if (T.on && T.room === id) sync();
      else ringChk(id);
      draw();
    }, () => {});
  }
  const wc = watchCall; watchCall = id => { const a = wc(id), b = watch(id); return () => { try { a(); } catch (e) {} b(); }; };

  /* ----- 들어가기 ----- */
  async function join(id, called){
    if (T.on || busy) return;
    if (!FB) { toast('스피커폰 대화는 인터넷 연결이 필요해요'); return; }
    if (call) { toast('통화가 끝난 다음에 눌러 주세요'); return; }
    if (vm) { toast('목소리 녹음을 끝낸 다음에 눌러 주세요'); return; }
    if (!window.RTCPeerConnection || !navigator.mediaDevices) { toast('이 화면에서는 안 돼요 (크롬으로 열어 주세요)'); return; }
    if (live(list[id]).length >= MAX) { toast('지금 네 명이 대화 중이에요'); return; }
    busy = true; hadMic = !!(dictR && dictR._btn === $('micBtn')) || !!(called && LS.get('rp_automic', 1));
    if (dictR) dictOff();
    try { speechSynthesis.cancel(); } catch (e) {}
    stopAllMusic();
    let step = 'mic';
    try {
      await new Promise(r => setTimeout(r, 250));   // 말로 쓰기 마이크가 완전히 꺼진 다음에
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      step = 'net'; await needKey(id);
      sid = rid(); const my = sid; let first = false, full = false;
      const r = await FB.D.runTransaction(ref(id + '/spk/m'), v => {
        const l = live(v); full = l.length >= MAX; first = !l.length; if (full) return;
        const o = {}; l.forEach(([k, m]) => { o[k] = m; });   // 오래된 자리는 비워요
        o[my] = { u: me.uid, n: me.name || '친구', j: now(), t: now(), r: first ? 1 : 0 }; return o;
      }, { applyLocally: false });
      if (full || !r.committed) { toast('지금 네 명이 대화 중이에요'); drop(); return; }
      T.on = true; T.room = id; muted = false; peers = {}; list[id] = r.snapshot.val() || {}; rung[my] = 1;
      const meRef = ref(id + '/spk/m/' + my), box = ref(id + '/spk/s/' + my), rec = list[id][my];
      un.push(FB.D.onChildAdded(box, s => { const v = s.val(); FB.D.remove(s.ref).catch(() => {}); if (v) got(v); }));
      un.push(FB.D.onValue(FB.D.ref(FB.db, '.info/connected'), s => {   // 인터넷이 잠깐 끊겼다 와도 내 자리를 다시 적어요
        if (!s.val() || !T.on || sid !== my) return;
        FB.D.onDisconnect(meRef).remove().catch(() => {}); FB.D.onDisconnect(box).remove().catch(() => {});
        FB.D.set(meRef, { ...rec, t: now() }).catch(() => {});
      }));
      beat = setInterval(() => { FB.D.update(meRef, { t: now() }).catch(() => {}); sync(); }, 50000);
      lvl = setInterval(levels, 300);
      try { lock = await navigator.wakeLock.request('screen'); } catch (e) {}
      others(id).forEach(([k]) => offer(k));   // 나중에 들어온 사람이 먼저 있던 사람들에게 연결해요
      if (first) pushRing(id);
      toast(first ? '스피커폰으로 친구를 부르고 있어요' : '스피커폰 대화에 들어왔어요');
    } catch (e) {
      drop();
      toast(e && e.name === 'NotAllowedError' ? '마이크를 허용해 주세요 (설정 → 앱 → 권한)' : step === 'mic' ? '마이크를 켤 수 없어요' : '서버에 연결이 안 됐어요 · 다시 눌러 주세요');
    } finally { busy = false; draw(); }
  }
  /* 앱 밖에 있는 친구에게도 알림이 가게 대화방에 한 줄 남겨요 */
  function pushRing(id){
    const m = { from: realMe.uid, name: me.name, type: 'text', text: '📞 스피커폰으로 같이 말해요', at: Date.now() };
    try { if (id === room && !homeOn) addMsg(m); else pushTo(id, m); } catch (e) {}
  }

  /* ----- 폰끼리 연결 ----- */
  const send = (k, v) => FB.D.push(ref(T.room + '/spk/s/' + k), { ...v, f: sid, at: now() }).catch(() => {});
  function peer(k, mine){
    close(k);
    const pc = new RTCPeerConnection(ICE), p = peers[k] = { pc, mine, ok: false, bad: false, talk: false, n: 0, au: null };
    stream.getTracks().forEach(t => pc.addTrack(t, stream));
    pc.ontrack = e => {
      if (!p.au) { p.au = document.createElement('audio'); p.au.autoplay = true; p.au.setAttribute('playsinline', ''); document.body.appendChild(p.au); }
      p.au.srcObject = e.streams[0] || new MediaStream([e.track]); p.au.play().catch(() => {});
    };
    pc.onconnectionstatechange = () => {
      if (peers[k] !== p) return;
      const s = pc.connectionState;
      if (s === 'connected') { p.ok = true; p.bad = false; }
      else if (s === 'failed') { p.ok = false; again(k, p); }
      else if (s === 'disconnected') p.ok = false;
      draw();
    };
    p.t = setTimeout(() => { if (peers[k] === p && !p.ok) again(k, p); }, 15000);
    draw(); return p;
  }
  const tries = {};
  function again(k, p){   // 안 되면 두 번까지 다시
    if (peers[k] !== p || !T.on) return;
    if (!others(T.room).some(([x]) => x === k)) { close(k); draw(); return; }
    tries[k] = (tries[k] || 0) + 1;
    if (p.mine && tries[k] <= 2) { offer(k); return; }
    const bad = () => { if (peers[k] !== p || p.ok) return; p.bad = true; const m = (list[T.room] || {})[k]; toast(`${(m && m.n) || '친구'}님과 연결이 안 돼요 · 와이파이로 바꿔 보세요`); draw(); };
    if (p.mine) bad(); else { clearTimeout(p.t); p.t = setTimeout(bad, 35000); }
  }
  async function offer(k){
    const p = peer(k, true);
    try {
      await p.pc.setLocalDescription(await p.pc.createOffer()); await waitIce(p.pc);
      if (peers[k] === p) send(k, { k: 'o', i: p.i = rid(), d: p.pc.localDescription.sdp });
    } catch (e) {}
  }
  async function got(v){
    if (!T.on || !v.f || now() - (v.at || 0) > 60000) return;
    try {
      if (v.k === 'o') {
        const p = peer(v.f, false);
        await p.pc.setRemoteDescription({ type: 'offer', sdp: v.d });
        await p.pc.setLocalDescription(await p.pc.createAnswer()); await waitIce(p.pc);
        if (peers[v.f] === p) send(v.f, { k: 'a', i: v.i, d: p.pc.localDescription.sdp });
      } else if (v.k === 'a') {
        const p = peers[v.f]; if (p && p.i === v.i && p.pc.signalingState === 'have-local-offer') await p.pc.setRemoteDescription({ type: 'answer', sdp: v.d });
      }
    } catch (e) {}
  }
  function close(k){ const p = peers[k]; if (!p) return; delete peers[k]; clearTimeout(p.t); try { p.pc.close(); } catch (e) {} if (p.au) { p.au.srcObject = null; p.au.remove(); } }
  /* 나간 사람 정리 (잠깐 끊긴 것일 수 있으니 소리가 이어지는 동안은 10초 기다려요) */
  function sync(){
    const o = others(T.room).map(([k]) => k);
    Object.entries(peers).forEach(([k, p]) => {
      if (o.includes(k)) { clearTimeout(p.g); p.g = 0; return; }
      if (!p.ok) { close(k); return; }
      if (!p.g) p.g = setTimeout(() => { if (peers[k] === p && !others(T.room).some(([x]) => x === k)) { close(k); draw(); } }, 10000);
    });
    draw();
  }
  function levels(){
    let ch = false;
    Object.values(peers).forEach(p => { let a = 0; try { const s = p.pc.getReceivers()[0].getSynchronizationSources()[0]; a = (s && s.audioLevel) || 0; } catch (e) {} const t = p.ok && a > .02; if (t !== p.talk) { p.talk = t; ch = true; } });
    if (ch) draw();
  }

  /* ----- 끊기 ----- */
  function drop(){
    const id = T.room, my = sid, was = T.on, alone = was && !others(id).length;
    T.on = false; T.room = null; sid = '';
    clearInterval(beat); clearInterval(lvl); un.forEach(f => { try { f(); } catch (e) {} }); un = [];
    Object.keys(peers).forEach(close); Object.keys(tries).forEach(k => delete tries[k]);
    if (stream) stream.getTracks().forEach(t => t.stop()); stream = null;
    if (lock) { try { lock.release(); } catch (e) {} lock = null; }
    if (was && FB) {
      if (list[id]) delete list[id][my];
      const a = ref(id + '/spk/m/' + my), b = ref(id + '/spk/s/' + my);
      [a, b].forEach(r => { FB.D.onDisconnect(r).cancel().catch(() => {}); FB.D.remove(r).catch(() => {}); });
      if (alone) FB.D.remove(ref(id + '/spk/s')).catch(() => {});
    }
    draw();
  }
  function leave(){
    if (!T.on) return; const id = T.room;
    drop(); toast('스피커폰 대화를 끝냈어요');
    if (hadMic) setTimeout(() => { if (!T.on && !homeOn && room === id && !dictR && !call && !vm && !document.hidden) try { dictate($('txt'), $('micBtn')); } catch (e) {} }, 700);   // 말로 쓰기 마이크 원래대로
  }
  $('spkBtn').onclick = () => { click(); if (!homeOn && room) join(room); };
  $('spkEnd').onclick = () => { click(); leave(); };
  $('spkMic').onclick = () => { if (!stream) return; click(); muted = !muted; stream.getAudioTracks().forEach(t => { t.enabled = !muted; }); toast(muted ? '내 마이크를 껐어요' : '내 마이크를 켰어요'); draw(); };
  addEventListener('pagehide', () => { if (T.on) drop(); });

  /* 다른 방·홈으로 가면 끊어요 · 영상통화와 겹치지 않게 */
  const or0 = openRoom, gh0 = goHome, sc0 = startCall, sr0 = showRing;
  window.openRoom = openRoom = function(id){ const r = or0(id); if (T.on && !S.on && (homeOn || room !== T.room)) leave(); draw(); return r; };
  window.goHome = goHome = function(i){ if (T.on && !S.on) leave(); const r = gh0(i); draw(); return r; };
  startCall = function(k, c){ if (T.on || busy) { toast('스피커폰 대화를 끊은 다음에 눌러 주세요'); return; } return sc0(k, c); };
  showRing = function(id, v){ if (T.on || busy) return; sr0(id, v); };
  draw();
  T.join = join; T.leave = leave; T._p = () => peers;
  return T;
})();
window.RPSPK = RPSPK;
