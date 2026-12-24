/* 빨간 우체통 paper.js - 158번: 편지지·글씨체·카드·봉투·우표 목록만 따로 뺀 파일
   · 앱(index.html)과 웹 편지 페이지(letter.html)가 같이 써요 → 여기만 고치면 둘 다 바뀌어요 */
const svgURI = s => `url('data:image/svg+xml,${encodeURIComponent(s).replace(/'/g, '%27')}')`;
const PAPERS = [
  { id:'tulip', name:'튤립 데이지', bg:'#fbf8f2', line:'rgba(140,165,200,.45)', ink:'#4a3a48', env:'#d8e6f5', cls:'pic', img:'img/paper2.webp', slice:'15% 12%', bw:'46px 38px' },
  { id:'plain', name:'일반 편지지', bg:'#ffffff', line:'rgba(150,165,190,.45)', ink:'#222222', env:'#e9e9ee' }   // 34번: 편지지는 두 가지만 (나머지 그림은 img 폴더에 보관)
];
const FONTS = [
  { id:'pen', name:'손글씨', css:"'Nanum Pen Script',cursive", size:26 },
  { id:'gothic', name:'일반 글씨', css:"'Noto Sans KR',sans-serif", size:15 }
];
const STICKERS = ['🌸','💗','🍀','⭐','🌷','💌','🦋','☁️'];
/* 편지지 가게 샘플 (사진 받기 전까지 쓰는 샘플) */
const SHOP = [];   // 34번: 편지지 가게는 나중에
const myPapers = () => LS.get('rp_mypapers', []);
const gotIds = () => LS.get('rp_got', []);
const EXTRA = {};   // 친구가 보낸 나만의 편지지
const paperOf = id => PAPERS.find(p => p.id === id) || CARDS.find(p => p.id === id) || SHOP.find(p => p.id === id) || myPapers().find(p => p.id === id) || EXTRA[id] || PAPERS[0];
/* 편지에 붙어 온 나만의 편지지도 쓸 수 있게 */
const cleanPaper = d => Object.fromEntries(Object.entries(d).filter(([, v]) => ['string', 'number', 'boolean'].includes(typeof v)).map(([k, v]) => [k, typeof v === 'string' && k !== 'svg' && k !== 'decor' ? v.replace(/["<>]/g, '') : v]));   // 156번: 편지지에 숨긴 코드 빼기
const lp = L => { if (L.paperData && L.paper && !EXTRA[L.paper]) EXTRA[L.paper] = cleanPaper(L.paperData); return paperOf(L.paper); };
const paperDataFor = id => id && id.startsWith('my_') ? myPapers().find(p => p.id === id) || null : null;
const fontOf = id => FONTS.find(f => f.id === id) || FONTS[0];
const paperVars = p => `--pbg:${p.bg};--lc:${p.line};--ink:${p.ink};--ec:${p.env};--decor:${p.decor ? svgURI(p.decor) : 'none'}`
  + (p.img ? `;--pimg:url(${p.img});--pslice:${p.slice};--pbw:${p.bw}` : '')
  + (p.photo ? `;--pimg:url(${p.photo});--pfade:${p.fade}` : '')
  + (p.svg ? `;--pimg:${svgURI(p.svg)}` : '') + (p.cpr ? `;--cpr:${p.cpr}` : '') + (p.tsh ? `;--tsh:${p.tsh}` : '');
const pcls = p => p.cls || '';
const NY_SVG = (bg, c1, c2) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 600"><rect width="900" height="600" fill="${bg}"/>`
  + [[180, 150, 90, c1], [700, 120, 110, c2], [470, 250, 70, c1], [790, 360, 60, c1], [110, 400, 55, c2]].map(([x, y, r, c]) => Array.from({ length: 16 }, (_, i) => { const a = i * Math.PI / 8; return `<line x1="${x + Math.cos(a) * r * .25}" y1="${y + Math.sin(a) * r * .25}" x2="${x + Math.cos(a) * r}" y2="${y + Math.sin(a) * r}" stroke="${c}" stroke-width="4" stroke-linecap="round"/><circle cx="${x + Math.cos(a) * r * 1.12}" cy="${y + Math.sin(a) * r * 1.12}" r="4" fill="${c}"/>`; }).join('')).join('')
  + Array.from({ length: 40 }, (_, i) => `<circle cx="${(i * 197) % 900}" cy="${(i * 113) % 600}" r="${1 + i % 3}" fill="#fff" opacity=".7"/>`).join('')
  + `<text x="450" y="520" text-anchor="middle" font-family="Georgia,serif" font-size="64" fill="${c1}">Happy New Year</text></svg>`;
/* art = 펼친 카드 아래쪽에 작게 넣는 그림 자리 [가로, 세로, 확대, 사진 세로÷가로] (158번) */
const CARDS = [
  { id:'xc1', kind:'xmas', art:[0.8, 0.565, 1.9, 0.699], name:'하얀 기도', photo:'xmas1.jpg', fade:0, cls:'card', bg:'#f6f4f1', line:'transparent', ink:'#4a3a30', env:'#f3e7cf', cpr:'30%' },
  { id:'xc2', kind:'xmas', art:[0.77, 0.49, 2, 0.618], name:'촛불 트리', photo:'xmas2.jpg', fade:0, cls:'card', bg:'#2a1b12', line:'transparent', ink:'#fffaf0', env:'#7b1e2b', tsh:'0 1px 3px #000,0 0 8px #000' },
  { id:'xc3', kind:'xmas', art:[0.79, 0.49, 2.05, 0.667], name:'나무 방', photo:'xmas3.jpg', fade:0, cls:'card', bg:'#5a3b22', line:'transparent', ink:'#fffaf0', env:'#1e4d2b', tsh:'0 1px 3px #000,0 0 8px #000' },
  { id:'xc4', kind:'xmas', art:[0.5, 0.5, 1.75, 0.546], name:'광장 트리', photo:'xmas4.jpg', fade:0, cls:'card', bg:'#0b1430', line:'transparent', ink:'#fffaf0', env:'#7b1e2b', tsh:'0 1px 3px #000,0 0 8px #000' },
  { id:'xc5', kind:'xmas', art:[0.815, 0.75, 5, 0.546], name:'반짝 트리', photo:'xmas5.jpg', fade:0, cls:'card', bg:'#0b1430', line:'transparent', ink:'#fffaf0', env:'#1e4d2b', tsh:'0 1px 3px #000,0 0 8px #000' },
  { id:'ny1', kind:'ny', name:'밤하늘 불꽃', svg:NY_SVG('#0f1a3a', '#ffd54f', '#ff8a80'), cls:'card', bg:'#0f1a3a', line:'transparent', ink:'#fffaf0', env:'#1b2a4a', tsh:'0 1px 3px #000' },
  { id:'ny2', kind:'ny', name:'붉은 새해', svg:NY_SVG('#6d0f1a', '#ffd54f', '#fff3c4'), cls:'card', bg:'#6d0f1a', line:'transparent', ink:'#fffaf0', env:'#7b1e2b', tsh:'0 1px 3px #000' }
];
const ENVS = [{ id:'wine', n:'와인', b:'#7b1e2b', f:'#5e1520', g:'#e8c35a' }, { id:'forest', n:'초록', b:'#1e4d2b', f:'#163a20', g:'#e8c35a' }, { id:'navy', n:'남색', b:'#1b2a4a', f:'#131f38', g:'#cfd8e3' }, { id:'cream', n:'크림', b:'#f3e7cf', f:'#e6d5b3', g:'#b3263a' }];
const STAMPS = [
  { id:'tree', n:'트리', s: c => `<path d="M0 -16l-11 14h6l-9 12h28l-9-12h6z" fill="${c}"/><rect x="-2.5" y="10" width="5" height="6" fill="#8d5a2b"/><circle cx="0" cy="-17" r="2.5" fill="#ffd54f"/>` },
  { id:'star', n:'별', s: c => `<path d="M0 -16l4.7 9.6 10.6 1.5-7.7 7.5 1.8 10.5L0 8.2l-9.4 4.9 1.8-10.5-7.7-7.5 10.6-1.5z" fill="${c}"/>` },
  { id:'snow', n:'눈송이', s: c => `<g stroke="${c}" stroke-width="3" stroke-linecap="round"><path d="M0-15v30M-13-7.5l26 15M-13 7.5l26-15"/></g>` },
  { id:'gift', n:'선물', s: c => `<rect x="-12" y="-6" width="24" height="20" fill="${c}"/><rect x="-14" y="-11" width="28" height="7" fill="${c}"/><path d="M0-11v25" stroke="#ffd54f" stroke-width="4"/><path d="M0-11c-6-8-12-4-6 0M0-11c6-8 12-4 6 0" stroke="#ffd54f" stroke-width="2.5" fill="none"/>` }
];
const SEALS = [
  { id:'gold', n:'금별', s: g => `<path d="M0 -14l4 9 10 1-7.5 6.5 2.5 9.5L0 7l-9 5 2.5-9.5L-14 -4l10-1z" fill="${g}"/><circle cx="12" cy="-12" r="2" fill="#fff3c4"/><circle cx="-13" cy="10" r="1.6" fill="#fff3c4"/>` },
  { id:'twinkle', n:'반짝이', s: g => `<path d="M0 -16C2 -4 4 -2 16 0 4 2 2 4 0 16-2 4-4 2-16 0-4-2-2-4 0-16z" fill="${g}"/><path d="M12 -12c.6 3 1 3.4 4 4-3 .6-3.4 1-4 4-.6-3-1-3.4-4-4 3-.6 3.4-1 4-4z" fill="#fff"/>` },
  { id:'silver', n:'은별', s: () => `<circle r="15" fill="#cfd8e3"/><path d="M0 -10l3 6.5 7 .8-5.2 4.7 1.5 6.9L0 5.5l-6.3 3.4 1.5-6.9-5.2-4.7 7-.8z" fill="#7a8ca3"/>` },
  { id:'wax', n:'왁스', s: () => `<circle r="15" fill="#b3263a"/><circle r="10.5" fill="none" stroke="#7a1020" stroke-width="2"/><path d="M0 -6l2 4.2 4.6.6-3.3 3.1.8 4.6L0 4.3l-4.1 2.2.8-4.6-3.3-3.1 4.6-.6z" fill="#ffd54f"/>` }
];
const TSTAMPS = [{ id: 't1', e: '🌸', n: '봄꽃', c: ['#ffb3c7', '#e8557e'] }, { id: 't2', e: '🎄', n: '성탄', c: ['#7fcf8c', '#1f6b35'] }, { id: 't3', e: '🎆', n: '새해', c: ['#4b52b8', '#0b1430'] },
  { id: 't4', e: '🎂', n: '생일', c: ['#ffd36b', '#f08a24'] }, { id: 't5', e: '🍁', n: '단풍', c: ['#ffb36b', '#b8360c'] }, { id: 't6', e: '🌕', n: '한가위', c: ['#5a52a8', '#1c1840'] }];
const LETTER_BGM = ['sound/letter_bgm1.mp3', 'sound/letter_bgm2.mp3', 'sound/letter_bgm3.mp3'], LBGM_VOL = .25;
const ripZig = (() => { const a = []; for (let x = 0, i = 0; x <= 100; x += 4, i++) a.push([x, i % 2 ? 17 : 21 + (i % 3)]); return a; })();
/* 158번: 카드 예시 글 - 카드 쓰는 화면 맨 위 그림 네 개(친구·지인·감사·가족)를 누르면 바뀌어요 · 같은 그림을 또 누르면 다음 글 */
const CARD_EX = {
  xmas: {
    friend: ['메리 크리스마스!\n\n올해도 네가 있어서 참 든든했어.\n맛있는 거 먹고 따뜻하게 보내.\n새해에는 우리 더 자주 보자!', '친구야, 메리 크리스마스!\n\n눈처럼 하얀 기쁨이\n네 하루에 소복소복 쌓이길 바랄게.\n늘 고맙고, 행복해야 해.'],
    close: ['{이름}님,\n메리 크리스마스!\n\n한 해 동안 베풀어 주신 마음,\n감사히 간직하고 있습니다.\n온 가정에 평안과 기쁨이\n가득하시길 바랍니다.', '{이름}님,\n따뜻한 성탄절 보내세요.\n\n바쁜 한 해 보내시느라 수고 많으셨습니다.\n오늘만큼은 편안히 쉬시고\n웃음 가득한 하루 되시길 바랍니다.'],
    thanks: ['{이름}님,\n메리 크리스마스!\n\n힘들 때 건네주신 따뜻한 말 한마디,\n잊지 않고 있어요.\n제가 받은 선물 중에\n가장 큰 선물은 {이름}님이에요.', '{이름}님,\n고마운 마음을 담아\n크리스마스 인사를 전해요.\n\n덕분에 올 한 해가 따뜻했어요.\n좋은 일만 가득하세요.'],
    family: ['사랑하는 우리 가족,\n메리 크리스마스!\n\n함께 있어서 늘 고맙고 든든해요.\n아프지 말고 건강하게,\n내년 크리스마스도 웃으며 함께해요.', '메리 크리스마스!\n\n말로는 쑥스러워 못 했지만\n정말 많이 사랑해요.\n오늘은 맛있는 거 먹고\n따뜻하게 보내요.']
  },
  ny: {
    friend: ['새해 복 많이 받아!\n\n지난 한 해 함께 웃어 줘서 고마워.\n올해는 바라는 일 모두 이루고\n아프지 말고 건강하자!', '친구야, 새해가 밝았어!\n\n힘든 일은 지난해에 두고\n좋은 일만 데리고 오자.\n올해도 잘 부탁해.'],
    close: ['{이름}님,\n새해 복 많이 받으세요.\n\n지난 한 해 보내 주신 관심과 사랑에\n깊이 감사드립니다.\n새해에도 건강하시고\n가정에 늘 평안하시길 바랍니다.', '{이름}님,\n희망찬 새해가 밝았습니다.\n\n뜻하시는 일 모두 이루시고\n하루하루 웃을 일이 많은\n한 해 되시길 기원합니다.'],
    thanks: ['{이름}님,\n새해 복 많이 받으세요!\n\n지난 한 해 {이름}님 덕분에\n힘을 낼 수 있었어요.\n받은 마음, 새해에는\n제가 더 많이 갚을게요.', '{이름}님,\n고마운 분께 새해 인사 드려요.\n\n늘 곁에서 도와주셔서 감사해요.\n올해는 {이름}님께\n좋은 소식만 찾아가길 바랄게요.'],
    family: ['사랑하는 우리 가족,\n새해 복 많이 받으세요!\n\n올해도 건강이 제일이에요.\n밥 잘 챙겨 먹고\n자주 웃고, 자주 만나요.', '새해 복 많이 받으세요!\n\n늘 믿고 응원해 줘서 고마워요.\n올 한 해도 서로 아끼면서\n행복하게 지내요. 사랑해요.']
  }
};

/* 161번: 다른 친구한테 보내기 - 받은 글에서 내 이름 자리('영민에게' · '영민님')를 새 이름 자리로 (앱 fwd.js · 웹 letter.html이 같이 써요) */
const fwdBody = (L, tag) => { const n = String(L.to || '').trim(), b = String(L.body || ''); return n && n !== '친구' ? b.replace(new RegExp(n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?=\\s?(?:에게|께|님|아,|야,))', 'g'), () => tag) : b; };
