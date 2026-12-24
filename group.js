/* 빨간 우체통 group.js - 139번: 친구 추가 창 친구 체크 목록 · 단체 대화방
   · 153번: 친구 찾기·초대·추가 창을 하나로 (친구 목록 → 닉네임 찾기 → 카톡·문자) · 어디서 눌러도 이 창
   · 친구 추가 창 맨 위에 빨간 우체통 친구 목록 (작은 체크 박스로 여러 명 고르기)
   · 대화 중에 고르면 → 그 친구들이 지금 대화방으로 저절로 들어와요 (3명부터 단체방, 이름·네 칸 아이콘)
   · 홈에서 여러 명 고르면 → 새 단체 대화방 · 한 명이면 그 친구 방으로
   · "○○님을 초대했어요" 2초 → 친구가 들어오면 "○○님이 들어왔어요" + 딩동 2초 (room.js) */

(function(){
  const css = document.createElement('style');
  css.textContent = `#newOv .nkBar{display:flex;gap:8px;align-items:stretch;margin:10px 0 0}
#newOv .nkBar .in{flex:1;min-width:0;margin:0}
#newOv .nkBar .big{flex:none;width:auto;margin:0;padding:0 18px;white-space:nowrap}
#nickRes{max-height:30vh;overflow-y:auto}
#newOv .sharerow{margin-top:16px}
#newPick{max-height:38vh;overflow-y:auto;margin:0 0 10px;border:1px solid #3a3a44;border-radius:14px}
#newPick:empty{display:none}
#newPick .gpr,#newWhen .gpr{display:flex;align-items:center;gap:12px;padding:12px 14px;border-bottom:1px solid #2c2c33;color:#fff;font-size:18px;cursor:pointer}
#newPick .gpr:last-child{border-bottom:none}
#newPick .gpr i,#newWhen .gpr i{flex:none;width:22px;height:22px;border:2px solid #aaa;border-radius:5px;display:flex;align-items:center;justify-content:center;font-style:normal;font-size:15px;font-weight:900;color:#111}
#newPick .gpr.on i,#newWhen .gpr.on i{background:#ffd76a;border-color:#ffd76a}
#newPick .gpr b{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:600}
#newOv{z-index:51}
#newOv h2{margin:0 0 10px;font-size:20px}
#newPickGo{display:none}
#newPickGo.show{display:block}
body:not(.dark) #newPick{border-color:#ddd}
#newWhen .gpr{border:none;font-size:17px;padding:4px 14px 10px}
body:not(.dark) #newWhen .gpr{color:#222}
body:not(.dark) #newPick .gpr{color:#222;border-color:#eee}`;
  document.head.appendChild(css);

  const box = $('newPick'), go = $('newPickGo');
  const sel = new Set();

  /* 지금 대화 중인 방 (나와의 대화 빼고) */
  const hereRoom = () => (!homeOn && room && !isSelf(room)) ? room : null;

  /* 159번: 편지·크리스마스 카드·연하장 받는 사람도 이 창에서 (고른 친구 = toSel) */
  const row = (id, on, nm) => `<div class="gpr${on ? ' on' : ''}" data-gp="${id}"><i>${on ? '✓' : ''}</i><b>${nm}</b></div>`;
  let toNew = [];   // 이 창에서 방금 친구 신청한 사람 (아직 안 들어와서 목록에 없어요)
  const toRooms = () => { const l = visibleRooms().sort((a, b) => ((lastMsg[b.id] || {}).at || b.at || 0) - ((lastMsg[a.id] || {}).at || a.at || 0)).map(x => x.id); return [...toNew.filter(id => !l.includes(id)), ...l]; };
  function drawTo(){   // 체크 목록 (편지 받는 사람 = toSel · 나머지 = sel)
    const S = pk ? sel : toSel, one = pk && !pk.multi, ids = toRooms().filter(id => !(pk && pk.skip && pk.skip(id))), all = ids.length && ids.every(id => S.has(id));
    [...S].forEach(id => { if (id !== '__me' && !ids.includes(id)) S.delete(id); });
    box.innerHTML = (ids.length > 1 && !one ? row('__all', all, '모두 선택') : '') + ids.map(id => { const n = dupNo(id); return row(id, S.has(id), esc(roomName(id)) + (n ? ` <small class="dupt">${n}</small>` : '')); }).join('')
      + (pk ? '' : row('__me', toSel.has('__me'), '나에게 쓰기 (내 편지함으로)'));
    go.textContent = pk ? `👥 고른 친구 ${S.size}명 ${pk.btn || '보내기'}` : ('📮 보내기') + ` (${S.size}명)`;
    go.classList.toggle('show', S.size > 0 && !one); whDraw();
  }
  /* 163번: 편지·카드를 보낼 때만 나오는 체크 하나 - 편지는 내일 아침 6시, 카드는 그날 0시(봉투에서 정한 시간)에 도착하게 */
  const wh = document.createElement('div'); wh.id = 'newWhen'; wh.hidden = true; go.before(wh);
  let whT = 0, whOn = false;
  function whDraw(){ wh.hidden = !toWin || !!pk || !whT; if (!wh.hidden) wh.innerHTML = `<div class="gpr ${whOn ? 'on' : ''}"><i>${whOn ? '✓' : ''}</i><b>${W.card ? cardWhen(whT) + '에 도착하게' : '내일 아침 6시에 도착하게'}</b></div>`; }
  wh.onclick = () => { click(); whOn = !whOn; whDraw(); };
  window.toWhen = () => whOn && whT > Date.now() ? whT : 0;
  /* 160번: 친구를 고르는 창은 어디서든 이 창 하나 (pickFriend도 여기로)
     w = false: 친구 추가 · true: 편지 받는 사람 · { title, cb, multi, btn, skip, share }: 고르면 cb (한 명이면 번호, 여러 명이면 목록) */
  let pk = null;
  const pkDone = r => { const cb = pk.cb; pk = null; sel.clear(); hideOv('newOv'); cb(r); };
  window.nwAdd = id => { if (!pk) return false; if (pk.multi) { toNew.unshift(id); sel.add(id); draw(); } else pkDone(id); return true; };   // 닉네임으로 찾아 신청한 친구
  window.nwShare = async kind => { if (!pk || !pk.share) return false; click(); const f = pk.share; await f(kind); hideOv('newOv'); return true; };
  window.frWin = w => {
    pk = w && w.cb ? w : null; if (pk && pk.all) pk.multi = true; toWin = w === true; toNew = []; sel.clear(); $('nickQ').value = ''; $('nickRes').innerHTML = '';
    $('newHead').hidden = !toWin && !pk; $('newHead').textContent = pk ? pk.title : '📮 누구에게 보낼까요?'; go.classList.toggle('r', toWin);
    whT = !toWin || !W ? 0 : W.card ? (W.at == null ? cardDay(W.card) : W.at) : nextMorning(); whOn = !!(toWin && W && W.card && whT);
    if (!toWin) wh.hidden = true;
    draw(); showOv('newOv'); box.scrollTop = 0;
  };
  window.toAdd = id => { toNew.unshift(id); toSel.add(id); draw(); };

  function draw(){
    if (toWin || pk) { drawTo(); return; }
    const here = hereRoom(), inHere = new Set(here ? roomPpl(here) : []);
    const list = visibleRooms().filter(x => x.id !== here && !nameMulti(x.id) && othersIn(x.id).length && !inHere.has(roomName(x.id)))
      .sort((a, b) => ((lastMsg[b.id] || {}).at || b.at || 0) - ((lastMsg[a.id] || {}).at || a.at || 0));
    [...sel].forEach(id => { if (!list.some(x => x.id === id)) sel.delete(id); });
    box.innerHTML = list.map(x => row(x.id, sel.has(x.id), esc(roomName(x.id)))).join('');
    go.textContent = `👥 고른 친구 ${sel.size}명 ${here ? (isGroup(here) ? '공동체에 초대하기' : '이 방에 초대하기') : (sel.size > 1 ? '단체방 만들기' : '대화하기')}`;
    go.classList.toggle('show', sel.size > 0);
  }
  box.addEventListener('click', e => {
    const r = e.target.closest('[data-gp]'); if (!r) return;
    click(); const id = r.dataset.gp;
    if (toWin || pk) {
      const S = pk ? sel : toSel;
      if (!pk) { if (toAuto && id !== toAuto && id !== '__all') S.delete(toAuto); toAuto = null; }   // 163번: To. 이름으로 미리 체크된 친구는 다른 친구를 고르면 풀려요
      if (id === '__all') { const ids = toRooms().filter(x => !(pk && pk.skip && pk.skip(x))), all = ids.every(x => S.has(x)); ids.forEach(x => all ? S.delete(x) : S.add(x)); }
      else if (pk && !pk.multi) { r.classList.add('on'); pkDone(id); return; }   // 한 명만 고르는 일(통화 등)은 누르면 바로
      else S.has(id) ? S.delete(id) : S.add(id);
      draw(); return;
    }
    sel.has(id) ? sel.delete(id) : sel.add(id); draw();
  });
  $('addRoom').onclick = () => { click(); closeMenus(); frWin(false); };
  go.onclick = () => {
    if (toWin) { if (toSel.size) toDone(); return; }
    if (pk) { if (sel.size) { click(); const l = [...sel]; pkDone(l.length > 1 ? l : l[0]); } return; }
    if (!sel.size) return;
    click(); const ids = [...sel]; sel.clear();
    pinWant = null; hideOv('newOv');
    const here = hereRoom();
    if (here) { if (isGroup(here)) grpInvSend(here, ids); else grpInvite(here, ids); return; }
    if (ids.length === 1) { openRoom(ids[0]); return; }
    const id = rid(), ok = LS.get('rp_grpok', {}); ok[id] = Date.now(); LS.set('rp_grpok', ok);   // 홈에서 여러 명 → 새 단체방
    saveRoom(id, ids.map(roomName).join(', '));
    try { if (FB) joinRoom(id); } catch (e) {}
    openRoom(id);
    setTimeout(() => grpInvite(id, ids), 600);
  };

  /* 친구들을 이 방으로 초대: 친구와의 1:1 방으로 초대장을 보내면, 친구 폰이 저절로 이 방에 들어와요 */
  window.grpInvite = (here, ids) => {
    const ok = LS.get('rp_grpok', {}); ok[here] = Date.now(); LS.set('rp_grpok', ok);
    const names = ids.map(roomName);
    ids.forEach(fid => pushTo(fid, { from: realMe.uid, name: me.name, type: 'rinv', room: here, text: '👥 단체 대화방에 초대했어요', at: Date.now() }));
    showBanner(`👥 ${names.join(', ')}님을 초대했어요`, 2000);
    queueRender();
  };

  /* 초대장을 받으면 (내 폰) → 그 방에 저절로 들어가요 */
  window.rinvGot = (m, key) => {
    if (!m || !okId(m.room) || isMine(m) || me !== realMe) return;
    const done = LS.get('rp_rinv_done', {}); if (done[key]) return;
    done[key] = Date.now(); LS.set('rp_rinv_done', done);
    if (Date.now() - (m.at || 0) > 3 * 864e5) return;   // 사흘 지난 초대는 그대로
    if (LS.get('rp_left', {})[m.room] || getRooms().some(x => x.id === m.room)) return;
    const ok = LS.get('rp_grpok', {}); ok[m.room] = Date.now(); LS.set('rp_grpok', ok);
    saveRoom(m.room, '');
    try { if (FB) joinRoom(m.room); } catch (e) {}
    try { syncWatchers(); } catch (e) {}
    showBanner(`👥 ${m.name || '친구'}님이 단체 대화방에 초대했어요`, 2000);
    queueRender();
  };
})();
