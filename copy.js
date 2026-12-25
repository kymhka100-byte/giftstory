/* 빨간 우체통 copy.js - 164번: 글이나 링크를 꾹 누르면 '복사' 버튼 (대화방 · 실버 대화 · 공지 · 받은 편지 모두 같게)
   · 링크가 든 글이면 '링크 복사'(주소만)와 '글 전체 복사' · 대화방의 내 글은 '지우기'도 같이
   · 붙여 넣기는 글 쓰는 칸을 꾹 누르면 폰이 띄워 줘요 */
(() => {
  const SEL = 'a.mlink,#msgs .bubble:not(.file):not(.voice),#svChat .sv-m:not(.voice):not([data-svfile]),#ntText,#gnView,#readPaper';
  let t = 0, xy = null, menu = null, eat = 0;
  const close = () => { if (menu) menu.remove(); menu = null; };
  const textOf = el => {
    if (el.id === 'readPaper') return curLetter && curLetter.letter ? curLetter.letter.body || '' : '';
    const m = el.dataset.mid && msgs[el.dataset.mid];
    return m ? (m.wt != null ? m.wt : m.text) || '' : el.innerText;
  };
  function open(el, x, y){
    const a = el.matches('a.mlink') ? el : el.querySelector('a.mlink'), link = a ? a.textContent : '';
    if (el === a) el = a.parentElement.closest(SEL) || a;
    const tx = String(el === a ? link : textOf(el)).trim(); if (!tx) return;
    close(); eat = Date.now(); if (navigator.vibrate) navigator.vibrate(30);
    const b = el.closest('#msgs .row.me [data-mid]'), id = b && b.dataset.mid;
    menu = document.createElement('div'); menu.id = 'cpMenu';
    menu.innerHTML = (link ? '<button type="button" data-ln>링크 복사</button>' : '') + (tx === link ? '' : '<button type="button" data-cp>' + (link ? '글 전체 복사' : '복사') + '</button>') + (id ? '<button type="button" data-del>지우기</button>' : '');
    document.body.appendChild(menu);
    const w = menu.offsetWidth, h = menu.offsetHeight;
    menu.style.left = Math.max(8, Math.min(innerWidth - w - 8, x - w / 2)) + 'px';
    menu.style.top = (y - h - 18 > 8 ? y - h - 18 : y + 24) + 'px';
    menu.onclick = e => { e.stopPropagation(); const c = e.target.closest('[data-cp],[data-ln]'), d = e.target.closest('[data-del]'); if (!c && !d) return; close(); if (c) { click(); copy(c.dataset.ln != null ? link : tx); } else msgDelAsk(id); };
  }
  document.addEventListener('pointerdown', e => {
    if (menu && !e.target.closest('#cpMenu')) close();
    clearTimeout(t); eat = 0;
    if (e.target.closest('button,input,textarea')) return;
    const el = e.target.closest(SEL); if (!el) return;
    xy = [e.clientX, e.clientY]; t = setTimeout(() => open(el, xy[0], xy[1]), 550);
  });
  document.addEventListener('pointermove', e => { if (xy && Math.hypot(e.clientX - xy[0], e.clientY - xy[1]) > 12) clearTimeout(t); });
  ['pointerup', 'pointercancel'].forEach(n => document.addEventListener(n, () => clearTimeout(t)));
  document.addEventListener('scroll', () => { clearTimeout(t); close(); }, true);
  /* 꾹 누른 손을 뗄 때 링크가 열리거나 다른 단추가 눌리지 않게 */
  document.addEventListener('click', e => { if (eat && !e.target.closest('#cpMenu')) { eat = 0; e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  document.addEventListener('contextmenu', e => { if (e.target.closest(SEL) && !e.target.closest('input,textarea')) e.preventDefault(); });
})();
