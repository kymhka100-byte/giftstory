/* 빨간 우체통 bright.js - 164번: 두 번째로 들어왔을 때 한 번만 "밝은 화면이 편하세요?" (처음엔 늘 어두운 화면으로 시작) */
(() => {
  const g = () => { try { return sessionStorage.getItem('rp_visit'); } catch (e) { return '1'; } };
  if (!g()) try { sessionStorage.setItem('rp_visit', LS.get('rp_first', 0) ? '2' : '1'); } catch (e) {}   // 게임에 갔다 오는 것은 같은 번으로 쳐요
  let calm = 0;
  const iv = setInterval(() => {
    if (!started) return;
    if (!LS.get('rp_first', 0)) LS.set('rp_first', Date.now());
    if (LS.get('rp_bright_ask', 0) || g() !== '2') { clearInterval(iv); return; }
    if (LS.get('rp_light', false)) { LS.set('rp_bright_ask', 1); return; }
    const ok = homeOn && !document.hidden && !S.on && !LS.get('rp_silver_on', 0) && !anyOv() && !document.querySelector('.ov.show') && !$('lhArrive').classList.contains('show') && getComputedStyle($('appLockOv')).display === 'none';
    calm = ok ? calm + 1 : 0; if (calm < 3) return;
    clearInterval(iv); LS.set('rp_bright_ask', 1);
    const ov = document.createElement('div'); ov.className = 'ov'; ov.id = 'brightOv';
    ov.innerHTML = '<div class="panel" style="max-width:360px;text-align:center"><h2>밝은 화면이 편하세요?</h2><p style="font-size:18px;line-height:1.6;margin:6px 0 16px">흰 바탕 화면으로 바꿀 수 있어요.</p>'
      + '<button type="button" class="big y" id="brGo">밝은 화면으로 바꾸기</button><button type="button" class="big" id="brNo">지금 이대로</button><p style="font-size:13px;opacity:.7;margin:12px 0 0">설정에서도 바꿀 수 있어요</p></div>';
    document.body.appendChild(ov); showOv('brightOv');
    $('brGo').onclick = () => { click(); hideOv('brightOv'); LS.set('rp_light', true); applyDark(); };
    $('brNo').onclick = () => { click(); hideOv('brightOv'); };
  }, 1000);
})();
