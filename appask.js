/* 빨간 우체통 appask.js - 151번: 웹(giftwav.com)으로 쓰는 안드로이드 분께 '플레이스토어에서 설치' 창
   · 앱을 열 때 말고, 대화창에 들어가거나 편지를 쓰려고 할 때 · 하루 한 번
   · 아이폰·설치형 앱에서는 안 나와요 · 모양은 비공개 초대 안내 페이지(invite.html)와 같게 */
(() => {
  const C = window.Capacitor;
  if (!/Android/i.test(navigator.userAgent) || /KAKAOTALK/i.test(navigator.userAgent) || window.RP_NATIVE
    || (C && C.isNativePlatform && C.isNativePlatform()) || /^android-app:\/\/com\.giftwav/.test(document.referrer)) return;
  const st = document.createElement('style');
  st.textContent = `
#paOv{z-index:2000}
#paOv .panel{background:#111217;color:#fff;border:1.5px solid #c9a99a;border-radius:14px;max-width:360px;width:90%;padding:22px 16px 16px;font-family:"Noto Sans KR",sans-serif;word-break:keep-all}
#paOv h2{display:flex;align-items:center;justify-content:center;gap:.3em;font-size:21px;line-height:1.3;margin:0 0 14px;color:#fff;white-space:nowrap}
#paOv h2 i{flex:none;width:1.15em;height:.7em;border-radius:.08em;background:url(letter_invite.jpg) -.101em -.079em/1.353em auto}
#paOv p{margin:0 0 16px;padding:13px 14px;font-size:19px;font-weight:500;line-height:1.5;border:1px solid #4a4b58;border-radius:14px;color:#fff;text-align:left}
#paOv button{display:block;width:100%;min-height:56px;margin:0 0 10px;padding:10px 12px;border-radius:14px;border:1.5px solid #c9a99a;background:#26262c;color:#fff;font:700 20px/1.4 "Noto Sans KR",sans-serif;box-shadow:none}
#paOv #paNo{min-height:46px;margin:0;border-color:#4a4b58;background:none;font-size:17px;font-weight:500}
#paOv button:active{background:#1d4a63;border-color:#4fc3ff}
`;
  document.head.appendChild(st);
  const ov = document.createElement('div'); ov.className = 'ov'; ov.id = 'paOv';
  ov.innerHTML = '<div class="panel"><h2><i></i>플레이스토어에서 설치하세요</h2>'
    + '<p>플레이스토어에서 설치하면 메시지가 올 때 바로 소리로 알려 드려요. 말하기랑 사진 저장도 더 잘 돼요.</p>'
    + '<button type="button" id="paGo">플레이스토어에서 설치</button><button type="button" id="paNo">나중에</button></div>';
  document.body.appendChild(ov);
  $('paGo').onclick = () => { click(); hideOv('paOv'); window.open(location.origin + '/invite.html', '_blank'); };
  $('paNo').onclick = () => { click(); hideOv('paOv'); };
  let t = 0;
  const ask = ok => {
    clearTimeout(t);
    if (LS.get('rp_pa_day', '') === new Date().toDateString()) return;
    t = setTimeout(() => {
      if (!started || document.hidden || !ok() || document.querySelector('.ov.show') || (typeof S !== 'undefined' && S.on)) return;
      LS.set('rp_pa_day', new Date().toDateString()); showOv('paOv');
    }, 600);
  };
  const or0 = openRoom, ow0 = openWriter;
  window.openRoom = function(id){ or0(id); if (!homeOn && !isSelf(id)) ask(() => !homeOn); }; openRoom = window.openRoom;
  window.openWriter = function(d){ ow0(d); ask(() => $('writer').classList.contains('show')); }; openWriter = window.openWriter;
})();
