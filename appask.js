/* 빨간 우체통 appask.js - 웹(giftwav.com)으로 쓰는 안드로이드 분께 '앱으로 쓰기' 창
   · 161번: 대화방 · ＋ · 빨간 우체통을 누를 때마다 3초 뒤에 (전에는 하루 한 번이고, 다른 창이 떠 있으면 아예 안 나왔어요)
   · '앱으로 쓰기' = 앱이 있으면 앱이 열리고, 없으면 비공개 초대 안내 페이지로
   · 아이폰·설치한 앱에서는 안 나와요 · 모양은 안내 페이지(invite.html)와 같게 */
(() => {
  const C = window.Capacitor, ua = navigator.userAgent, WAIT = 3000;
  if (!/Android/i.test(ua) || window.RP_NATIVE || (C && C.isNativePlatform && C.isNativePlatform()) || /^android-app:\/\/com\.giftwav/.test(document.referrer)) return;
  const st = document.createElement('style');
  st.textContent = `
#paOv{z-index:2000}
#paOv .panel{background:#111217;color:#fff;border:1.5px solid #c9a99a;border-radius:14px;max-width:360px;width:90%;padding:22px 16px 16px;font-family:"Noto Sans KR",sans-serif;word-break:keep-all}
#paOv h2{display:flex;align-items:center;justify-content:center;gap:.3em;font-size:23px;line-height:1.3;margin:0 0 14px;color:#fff;white-space:nowrap}
#paOv h2 i{flex:none;width:1.15em;height:.7em;border-radius:.08em;background:url(letter_invite.jpg) -.101em -.079em/1.353em auto}
#paOv p{margin:0 0 16px;padding:13px 12px;font-size:min(4.7vw,19px);font-weight:500;line-height:1.5;border:1px solid #4a4b58;border-radius:14px;color:#fff;text-align:left}
#paOv button{display:block;width:100%;min-height:56px;margin:0 0 10px;padding:10px 12px;border-radius:14px;border:1.5px solid #c9a99a;background:#26262c;color:#fff;font:700 21px/1.4 "Noto Sans KR",sans-serif;box-shadow:none}
#paOv #paNo{min-height:46px;margin:0;border-color:#4a4b58;background:none;font-size:18px;font-weight:500}
#paOv button:active{background:#1d4a63;border-color:#4fc3ff}
`;
  document.head.appendChild(st);
  const ov = document.createElement('div'); ov.className = 'ov'; ov.id = 'paOv';
  ov.innerHTML = '<div class="panel"><h2><i></i>빨간 우체통</h2><p>지금은 웹 화면이에요.<br>앱으로 쓰면 메시지 알림이 바로 와요.</p>'
    + '<button type="button" id="paGo">앱으로 쓰기</button><button type="button" id="paNo">나중에</button></div>';
  document.body.appendChild(ov);
  $('paGo').onclick = () => { click(); hideOv('paOv'); const inv = location.origin + '/invite.html';
    location.href = /KAKAOTALK/i.test(ua) ? inv : 'intent://open#Intent;scheme=redpost;package=com.giftwav.twa;S.browser_fallback_url=' + encodeURIComponent(inv) + ';end'; };
  $('paNo').onclick = () => { click(); hideOv('paOv'); };
  /* 가입·허용·통화 창이 떠 있으면 그 창이 닫힐 때까지 기다렸다가 */
  const HOLD = ['nameOv', 'brightOv', 'battOv', 'setupOv', 'ringOv', 'gmOv', 'reqOv', 'ntOv', 'banOv', 'kakaoOv', 'notiAskOv', 'instOv', 'fbOv'];
  const hold = () => !started || document.hidden || S.on || call || (window.RPSPK && RPSPK.hold) || HOLD.some(i => $(i) && $(i).classList.contains('show')) || getComputedStyle($('appLockOv')).display !== 'none';
  let t = 0;
  const ask = () => { clearTimeout(t); const end = Date.now() + 120000;
    const go = () => { if (ov.classList.contains('show')) return; if (hold()) { if (Date.now() < end) t = setTimeout(go, 1000); return; } showOv('paOv'); };
    t = setTimeout(go, WAIT); };
  const or0 = openRoom;
  window.openRoom = function(id){ const was = homeOn ? null : room, r = or0(id); if (!homeOn && was !== room) ask(); return r; }; openRoom = window.openRoom;
  document.addEventListener('click', e => { if (e.target.closest('#plusBtn,#mailbox')) ask(); }, true);
})();
