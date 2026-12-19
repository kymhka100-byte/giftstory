/* 빨간 우체통 notice.js - 128번: 구글 심사 중 안내 (웹으로 쓰던 분은 앱 사용을 막아요)
   · 설치형 앱(플레이스토어 내부 테스트)은 그대로 써요
   · 다시 열려면 아래 WEB_BLOCK 을 false 로 바꾸면 돼요
   · 관리자 확인용: 주소 뒤에 ?rpdev=1 을 붙이면 이 폰에서는 안내 없이 열려요 (?rpdev=0 이면 다시 막힘) */
(() => {
  const WEB_BLOCK = false;   // 138번: 웹 막기 풀었어요 (테스터·아이폰도 웹으로 쓸 수 있게)
  if (!WEB_BLOCK) return;
  const C = window.Capacitor;
  if (C && C.isNativePlatform && C.isNativePlatform()) return;   // 설치형 앱은 그대로
  try {
    const q = new URLSearchParams(location.search).get('rpdev');
    if (q === '1') localStorage.setItem('rp_dev', '1'); else if (q === '0') localStorage.removeItem('rp_dev');
    if (localStorage.getItem('rp_dev') === '1') return;
  } catch (e) {}
  const css = '#rpNotice{position:fixed;inset:0;z-index:2147483647;background:#000;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:24px;font-family:"Noto Sans KR",sans-serif}'
    + '#rpNotice img{width:110px;height:110px;border-radius:24px;background:#fff;margin-bottom:22px}'
    + '#rpNotice h1{font-size:26px;margin:0 0 16px;color:#ff5a52}'
    + '#rpNotice p{font-size:20px;line-height:1.7;margin:0}'
    + 'html.rpblk,html.rpblk body{overflow:hidden!important}';
  const show = () => {
    if (document.getElementById('rpNotice')) return;
    const s = document.createElement('style'); s.textContent = css; document.head.appendChild(s);
    const d = document.createElement('div'); d.id = 'rpNotice';
    d.innerHTML = '<img src="icon-192.png" alt="빨간 우체통"><h1>빨간 우체통</h1>'
      + '<p>그동안 테스트에 함께해 주셔서<br>진심으로 감사합니다.<br><br>테스트가 끝나<br>지금 구글 심사 중입니다.<br><br>심사가 끝나면<br>플레이스토어에서 새 앱으로<br>다시 만나요.</p>';
    document.body.appendChild(d); document.documentElement.classList.add('rpblk');
    ['click', 'touchstart', 'keydown'].forEach(t => d.addEventListener(t, e => e.stopPropagation(), true));
  };
  if (document.body) show(); else document.addEventListener('DOMContentLoaded', show);
  setInterval(show, 2000);   // 다른 화면이 덮어도 다시 맨 위로
})();
