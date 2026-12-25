/* 빨간 우체통 lang.js - 154번: 언어 고르기 (한국어 · English)
   · 처음에는 폰 언어를 따라가요 · 설정의 언어 버튼을 누르면 그 언어로 (rp_lang)
   · 한국어일 때는 아무것도 하지 않아요 (T는 글을 그대로 돌려줘요)
   · 영어일 때만 en.js를 불러와서, 화면에 나오는 우리 글을 영어로 바꿔요
     - 친구가 쓴 글·이름·편지·일기·할 일(NOT)은 바꾸지 않아요 */
(() => {
  let L = ''; try { L = (localStorage.getItem('rp_lang') || '').replace(/"/g, ''); } catch (e) {}
  if (L !== 'ko' && L !== 'en') L = /^ko/i.test(navigator.language || 'ko') ? 'ko' : 'en';
  const EN = L === 'en';
  window.RPL = EN ? 'en-US' : 'ko-KR';
  window.rpEn = EN;
  window.rpSetLang = l => { try { localStorage.setItem('rp_lang', l); } catch (e) {} location.reload(); };
  window.T = window.TN = s => s;
  if (!EN) return;
  document.documentElement.lang = 'en';
  document.write('<script src="en.js?v=164"><\/script>');

  const KO = /[가-힣]/, norm = s => s.replace(/\s+/g, ' ').trim(), LEAD = /^[^가-힣A-Za-z0-9{'"(]+/;
  let D = null, P = [], F = []; const memo = new Map();
  function load(){
    if (D || !window.RP_EN) return !!D;
    D = new Map(); const add = (k, v) => { if (k && !D.has(k)) D.set(k, v); };
    const list = Object.entries(window.RP_EN);
    list.forEach(([k, v]) => D.set(k, v));
    list.forEach(([k, v]) => { add(k.replace(LEAD, ''), v.replace(LEAD, '')); add(k.replace(/[\s·:]+$/, ''), v.replace(/[\s·:]+$/, '')); });   // 앞 그림 없이도 찾게
    for (const [k, v] of D) {
      if (/\{\d\}/.test(k)) {
        const ix = [], src = k.split(/(\{\d\})/).map(p => /^\{\d\}$/.test(p) ? (ix.push(p), '(.*?)') : p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('');
        const n = k.replace(/\{\d\}/g, '').length; if (KO.test(k)) P.push([new RegExp('^' + src + '$'), ix, v, n]);
      } else if ((k.match(/[가-힣]/g) || []).length >= 3) F.push([k, v]);
    }
    P.sort((a, b) => b[3] - a[3]); F.sort((a, b) => b[0].length - a[0].length);
    return true;
  }
  const one = s => {   // 그대로 있는 글 → 자리({0})가 있는 글
    if (D.has(s)) return D.get(s);
    let m = s.match(/^(오전|오후) (\d+:\d+)$/); if (m) return m[2] + (m[1] === '오전' ? ' AM' : ' PM');
    for (const [re, ix, v] of P) if ((m = s.match(re)) && !m.slice(1).some(x => x.length > 40 || x.includes(' · '))) return v.replace(/\{\d\}/g, k => { const x = m[ix.indexOf(k) + 1]; return x === undefined ? '' : KO.test(x) && D.has(x) ? D.get(x) : x; });
    const l = s.match(LEAD); if (l && l[0].length < s.length) { const r = one(s.slice(l[0].length)); if (r != null) return l[0] + r; }
    return null;
  };
  function tr(s){
    let r = one(s); if (r != null) return r;
    const p = s.split(' · '); if (p.length > 1) { const q = p.map(x => KO.test(x) ? tr(x) : x); return q.join(' · '); }
    const c = s.lastIndexOf(': '); if (c > 0) { const x = s.slice(0, c), y = s.slice(c + 2), rx = KO.test(x) ? one(x) : x, ry = KO.test(y) ? one(y) : y; if (rx != null && ry != null) return rx + ': ' + ry; }
    for (const [k, v] of F) if (s.includes(k)) { s = s.split(k).join(' ' + v + ' '); if (!KO.test(s)) break; }
    return s.replace(/(\d+) ?명/g, '$1 people').replace(/(\d+) ?개/g, '$1').replace(/(\d+) ?초/g, '$1s').replace(/(\d+) ?승/g, '$1 wins').replace(/(\d+) ?장/g, '$1').replace(/(\d+)년 (\d+)월/g, '$2/$1').replace(/(\d+)월 (\d+)일/g, '$1/$2')
      .replace(/님(?=[\s,]|$|이 |과 |에게)/g, '').replace(/\s+/g, ' ').replace(/ ([,.!?)])/g, '$1').trim();
  }
  window.T = s => {
    if (typeof s !== 'string' || !KO.test(s) || !load()) return s;
    if (memo.has(s)) return memo.get(s);
    const a = s.match(/^\s*/)[0], b = s.match(/\s*$/)[0]; let r = one(norm(s));
    if (r == null) r = s.includes('\n') ? s.trim().split('\n').map(x => KO.test(x) ? tr(norm(x)) : x).join('\n') : tr(norm(s));
    r = a + r + b; if (memo.size > 3000) memo.clear(); memo.set(s, r); return r;
  };
  window.TN = s => (window.RP_EN_NAME || {})[s] || s;   // 엄마·아빠, 연습 친구 이름처럼 우리가 붙인 이름만

  /* ---------- 화면 ---------- */
  const NOT = '[data-nt],textarea,script,style,.bubble[data-mid]:not(.voice)';
  /* 이름·친구 글이 나오는 자리: 우리 문장(한글 6자 이상)이나 '초대 1'만 바꾸고 짧은 말은 그대로 둬요 */
  const SOFT = '.mebtn,.rb.pin,.tdt,.tdtx,.tdrow span,.hb,.hav,.htx,.who,.pfrom,.ptop,.mav,.mt,.nm,.rn,.ln,.sv-gb,.sv-m,.sv-who,.fn,.bn,.ghead,.gtag,.gpr,.tdi,.drow,#msgs .f,#lhMain q,#ntText,#gnView,#stList,#albList,#mList,#tdList,#tdView,#svList [data-rep],[data-nick],[data-gtab],.env .f,.ename,.efrom b,.eto b,.rpbody,.rbody,.lined,.spkn,#svWho';
  const own = s => /^초대 \d+$/.test(s.trim()) || s.includes(' · ') && one(norm(s)) != null || ((s.match(/[가-힣]/g) || []).length >= 6 && one(norm(s)) != null);
  const SYS = /^(📞 스피커폰으로 같이 말해요|🚪 .*님이 나갔어요|🚪 단체방을 나갔어요)$/;   // 말풍선 가운데 앱이 쓴 글
  const ATT = ['placeholder', 'title', 'aria-label', 'alt'];
  window.rpNot = NOT;
  const skip = (n, e, s) => { const x = e && e.closest(window.rpNot); return x && !(SYS.test(s.trim())) && !(x.matches('.bubble') && e !== x && e.closest('small,button')); };
  const txt = n => { const s = n.data; if (!KO.test(s) || skip(n, n.parentElement, s)) return; if (n.parentElement && n.parentElement.closest(SOFT) && !n.parentElement.closest('#wAllBtn,.drow small') && !SYS.test(s.trim()) && !own(s)) return; const r = T(s); if (r !== s) { n.data = r; if (window.rpLog) rpLog(n, s, r); } };
  const att = e => ATT.forEach(k => { const s = e.getAttribute(k); if (s && KO.test(s) && !(k !== 'placeholder' && e.closest('[data-nt]'))) { const r = T(s); if (r !== s) e.setAttribute(k, r); } });
  function walk(n){
    if (n.nodeType === 3) { txt(n); return; }
    if (n.nodeType !== 1 || n.matches('script,style')) return;
    att(n); n.querySelectorAll('[placeholder],[title],[aria-label],[alt]').forEach(att);
    const w = document.createTreeWalker(n, 4); const l = []; while (w.nextNode()) l.push(w.currentNode); l.forEach(txt);
  }
  new MutationObserver(ms => { if (!load()) return; ms.forEach(m => { if (m.type === 'childList') m.addedNodes.forEach(walk); else if (m.type === 'characterData') txt(m.target); else att(m.target); }); })
    .observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATT });
  document.addEventListener('DOMContentLoaded', () => { if (load()) walk(document.documentElement); });
  ['alert', 'confirm', 'prompt'].forEach(k => { const f = window[k]; if (f) window[k] = (t, d) => k === 'prompt' ? f.call(window, T(t), d) : f.call(window, T(t)); });
  const C = window.CanvasRenderingContext2D && CanvasRenderingContext2D.prototype;
  if (C) ['fillText', 'strokeText', 'measureText'].forEach(k => { const f = C[k]; C[k] = function(t, ...a){ return f.call(this, T(t), ...a); }; });

  /* ---------- 읽어 주기: 영어 글은 영어 목소리, 친구가 한글로 쓴 글은 한국어 목소리 ---------- */
  window.rpTts = u => {
    try {
      const t = T(u.text), ko = KO.test(t); if (t !== u.text) u.text = t;
      const vs = speechSynthesis.getVoices().filter(v => (v.lang || '').toLowerCase().startsWith(ko ? 'ko' : 'en'));
      u.lang = ko ? 'ko-KR' : 'en-US';
      if (!u.voice || !(u.voice.lang || '').toLowerCase().startsWith(ko ? 'ko' : 'en')) u.voice = vs.find(v => /en[-_]US/i.test(v.lang)) || vs[0] || null;
      if (!ko) u.rate = Math.max(.7, (+u.rate || 1) * .75);
    } catch (e) {}
  };
  const S = window.SpeechSynthesis && SpeechSynthesis.prototype;
  if (S && S.speak) { const f = S.speak; S.speak = function(u){ rpTts(u); return f.call(this, u); }; }
})();
