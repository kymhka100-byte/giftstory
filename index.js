// 빨간 우체통 알림 서버 (141번: 친구가 앱에 들어오면 이름 알림 · 30분 뒤 다시 알림 없앰 / 133번: 친구 신청·친구 들어옴·같이 듣기/보기 알림 추가 / 112번)
//  - 112번: 읽어 주기 되는 설치형(8번부터)은 알림을 앱이 직접 띄우고 문자 내용을 소리로 읽어요
//  - 107번: 설치형 앱(플레이스토어 4번부터)은 앱 자체 알림으로 보내요 (msg_notify 소리 · rp_msg 통로)
//  - 82번: 알림은 한 번만 보내요 (깨우기 + 보내기 두 번 → 한 번)
//  - 새 대화나 편지가 오면 앱이 닫혀 있어도 휴대폰에 알림을 보내요
//  - 34번: 보낼 때마다 기록(로그)을 남겨서 어디서 막히는지 볼 수 있어요
//  - 34번: '화면 끄고 시험' (2분 30초 뒤 알림)
//  - 34번: 카카오 로그인
const { onValueCreated, onValueWritten } = require('firebase-functions/v2/database');
const { onRequest } = require('firebase-functions/v2/https');
const { initializeApp } = require('firebase-admin/app');
const { getDatabase } = require('firebase-admin/database');
const { getMessaging } = require('firebase-admin/messaging');
const { getAuth } = require('firebase-admin/auth');
const { onTaskDispatched } = require('firebase-functions/v2/tasks');
initializeApp();

const SITE = 'https://giftwav.com/';
const DB = { instance: 'giftwav-9ab6b-default-rtdb', region: 'asia-southeast1' };
const KAKAO_REST = 'bccde8316aaa759eeec3370b1277ae46';
const KAKAO_APP_ID = '1627143';   // 109번: 카카오 디벨로퍼스 '테이프 선물' 앱 번호

/* 한 사람(또는 여러 사람)의 휴대폰 주소(토큰)를 모아서 알림 보내기 */
async function sendTo(uids, data, why){
  const db = getDatabase(), list = [];   // [uid, key, token]
  for (const u of uids) {
    const t = (await db.ref(`giftstory/tokens/${u}`).get()).val() || {};
    for (const [k, v] of Object.entries(t)) if (v && v.token && !list.some(x => x[2] === v.token)) list.push([u, k, v.token, !!v.native, !!v.speak]);   // 75번: 같은 휴대폰에 두 번 안 가게
  }
  if (!list.length) { console.log(`[알림] ${why}: 받을 휴대폰 주소가 없어요 (대상 ${uids.length}명)`); return; }
  const web = list.filter(x => !x[3]), app = list.filter(x => x[3] && !x[4]), spk = list.filter(x => x[3] && x[4]);   // 107번: 웹(크롬·예전 앱) / 설치형 앱
  const out = [], resp = [];
  if (web.length) {
    const r1 = await getMessaging().sendEachForMulticast({
      tokens: web.map(x => x[2]),
      data,
      webpush: { headers: { Urgency: 'high', TTL: '86400' } },
      android: { priority: 'high' }
    });
    out.push(...web); resp.push(...r1.responses);
  }
  if (app.length) {   // 107번: 앱이 꺼져 있어도 폰이 바로 알림을 띄우고 msg_notify 소리를 내요
    const r2 = await getMessaging().sendEachForMulticast({
      tokens: app.map(x => x[2]),
      data,
      notification: { title: data.title || '빨간 우체통', body: data.body || '새 메시지가 왔어요' },
      android: { priority: 'high', ttl: 86400000, notification: { channelId: 'rp_msg', sound: 'msg_notify', icon: 'ic_stat_notify', color: '#D6342C', tag: 'rp-' + (data.room || 'x'), defaultVibrateTimings: true } }
    });
    out.push(...app); resp.push(...r2.responses);
  }
  if (spk.length) {   // 112번: 알림 없이 데이터만 → 앱이 알림을 띄우고 문자를 읽어 줘요
    const r3 = await getMessaging().sendEachForMulticast({
      tokens: spk.map(x => x[2]),
      data: Object.assign({ title: '빨간 우체통', body: '새 메시지가 왔어요' }, data),
      android: { priority: 'high', ttl: 86400000 }
    });
    out.push(...spk); resp.push(...r3.responses);
  }
  const ok = resp.filter(r => r.success).length;
  console.log(`[알림] ${why}: 대상 ${uids.length}명 · 주소 ${list.length}개(앱 ${app.length}·읽기 ${spk.length}) · 성공 ${ok} · 실패 ${resp.length - ok}`);
  list.length = 0; list.push(...out);
  await Promise.all(resp.map((r, i) => {
    const code = (r.error && r.error.code) || '';
    if (!r.success) console.log(`[알림] 실패 ${list[i][0]}: ${code}`);
    if (!r.success && /not-registered|invalid-registration|invalid-argument/.test(code)) {
      return db.ref(`giftstory/tokens/${list[i][0]}/${list[i][1]}`).remove();   // 더 이상 안 쓰는 주소는 지우기
    }
    return null;
  }));
}

exports.redpostNotify = onValueCreated(
  { ref: '/giftstory/rooms/{room}/msgs/{id}', ...DB },
  async (event) => {
    const m = event.data.val();
    const room = event.params.room;
    if (!m) return;
    const L = m.letter || null;
    if (L && L.deliverAt && L.deliverAt > Date.now()) return;   // 내일 아침 편지는 지금 알리지 않음
    const members = (await getDatabase().ref(`giftstory/rooms/${room}/members`).get()).val() || {};
    let targets = Object.keys(members).filter(u => u !== m.from);
    if (L && L.toUid) targets = targets.filter(u => u === L.toUid);   // 편지는 받는 사람에게만
    if (!targets.length) return;
    const title = String(m.name || '빨간 우체통'), at = m.at || Date.now();
    const body = L ? '💌 편지가 도착했어요' : m.type === 'voice' ? '🎤 목소리 메시지' : m.type === 'file' ? '📁 파일이 왔어요' : `${title}님한테 메시지가 왔어요`;   // 136번: 메시지 내용은 안 보이고 안 읽어요 - 보낸 사람만
    await sendTo(targets, { title, body, room, at: String(at), url: `${SITE}?room=${room}` }, '방 ' + room);   // 82번: 한 번만
  }
);

/* 133번: 앱 밖에 있어도 소리 나게 - 친구 신청 · 친구가 들어옴(초대 링크·신청 수락) · 같이 듣기·같이 보기
   (대화·편지·게임 초대는 메시지라 위 redpostNotify가 이미 보내요) */
exports.redpostNickReq = onValueCreated(
  { ref: '/giftstory/nicks/{uid}/req/{from}', ...DB },
  async (event) => {
    const v = event.data.val() || {};
    const to = (await getDatabase().ref(`giftstory/nicks/${event.params.uid}/u`).get()).val();
    if (!to) return;
    await sendTo([to], { title: '빨간 우체통', body: `💌 ${v.n || '누군가'}님이 친구 신청을 했어요`, room: v.room || '', at: String(v.at || Date.now()), url: `${SITE}?room=${v.room || ''}` }, '친구 신청');
  }
);
exports.redpostJoin = onValueWritten(
  { ref: '/giftstory/rooms/{room}/members/{uid}', ...DB },
  async (event) => {
    const b = event.data.before.val(), a = event.data.after.val(), room = event.params.room, uid = event.params.uid;
    if (!a || a.lg === undefined || (b && b.lg !== undefined)) return;   // 앱에서 처음 들어올 때 한 번만 (lg = 앱이 들어오며 적는 값)
    const members = (await getDatabase().ref(`giftstory/rooms/${room}/members`).get()).val() || {};
    const targets = Object.keys(members).filter(u => u !== uid && members[u] && members[u].lg !== undefined && !(a.au && members[u].au === a.au));   // 이미 들어와 있던 사람에게만
    if (!targets.length) return;
    await sendTo(targets, { title: '빨간 우체통', body: `🔔 ${a.name || '친구'}님이 들어왔어요`, room, at: String(Date.now()), url: `${SITE}?room=${room}` }, '들어옴 ' + room);
  }
);
exports.redpostTogether = onValueCreated(
  { ref: '/giftstory/rooms/{room}/together/{kind}', ...DB },
  async (event) => {
    const v = event.data.val() || {}, room = event.params.room, kind = event.params.kind;
    const members = (await getDatabase().ref(`giftstory/rooms/${room}/members`).get()).val() || {};
    const targets = Object.keys(members).filter(u => u !== v.bu);
    if (!targets.length || !v.bu) return;
    await sendTo(targets, { title: String(v.by || '빨간 우체통'), body: kind === 'music' ? '🎵 같이 노래 듣자고 해요' : '🎬 같이 영화 보자고 해요', room, at: String(v.at || Date.now()), url: `${SITE}?room=${room}` }, '같이 ' + kind);
  }
);

/* 141번: 30분 뒤 다시 알림은 없앴어요 (전에 예약된 것이 와도 아무것도 안 보내요) */
exports.redpostRemind = onTaskDispatched({ region: 'asia-southeast1', retryConfig: { maxAttempts: 1 } }, async () => {});

/* 141번: 친구가 (30분 넘게 안 쓰다가) 앱에 들어오면 → 앱 밖에 있는 친구에게 이름만 알림 */
exports.redpostCame = onValueWritten(
  { ref: '/giftstory/users/{uid}/my/came', ...DB },
  async (event) => {
    const v = event.data.after.val(), b = event.data.before.val(), uid = event.params.uid;
    if (!v || !v.u || !v.rooms || (b && (v.at || 0) - (b.at || 0) < 10 * 60000)) return;
    const db = getDatabase(), to = {};   // 받을 사람 → 방
    await Promise.all(Object.keys(v.rooms).slice(0, 50).map(async room => {
      const ms = (await db.ref(`giftstory/rooms/${room}/members`).get()).val() || {}, mine = ms[v.u];
      if (!mine || mine.au !== uid) return;   // 정말 그 방 사람일 때만
      Object.keys(ms).forEach(u => { if (u !== v.u && ms[u] && ms[u].au !== uid && ms[u].lg !== undefined && !to[u]) to[u] = room; });
    }));
    const name = String(v.n || '친구').slice(0, 20);
    await Promise.all(Object.entries(to).map(async ([u, room]) => {
      const live = +((await db.ref(`giftstory/live/${u}`).get()).val() || 0);
      if (Date.now() - live < 150000) return;   // 앱을 보고 있으면 화면에서 알려 줘요
      await sendTo([u], { title: name, body: '들어왔어요', room, at: String(v.at || Date.now()), url: `${SITE}?room=${room}` }, '친구 들어옴');
    }));
  }
);

/* 34번: 화면 끄고 시험 - 앱에서 누르면 2분 30초 기다렸다가 알림 */
exports.pingTest = onValueWritten(
  { ref: '/giftstory/users/{uid}/my/ping', ...DB, timeoutSeconds: 300 },
  async (event) => {
    const v = event.data.after.val();
    if (!v || !v.u) return;
    await new Promise(r => setTimeout(r, 150000));
    await sendTo([v.u], { title: '빨간 우체통', body: '🔔 시험 알림이에요 · 화면이 꺼져 있어도 잘 와요!', room: '', at: String(Date.now()), url: SITE }, '시험');
  }
);

/* 34번: 카카오 로그인 - 카카오가 준 번호(code)로 카카오 회원을 확인하고, 파이어베이스 로그인 열쇠를 만들어 줘요 */
exports.kakaoLogin = onRequest({ region: 'asia-southeast1', cors: true }, async (req, res) => {
  try {
    const { code, redirect, access_token } = req.body || {};
    if (!code && !access_token) { res.status(400).json({ error: '카카오 번호가 없어요' }); return; }
    let t;
    if (access_token) {   // 109번: 설치형 앱 - 카카오톡 앱으로 로그인하고 받은 열쇠 (우리 카카오 앱 것인지 확인)
      const ir = await fetch('https://kapi.kakao.com/v1/user/access_token_info', { headers: { Authorization: 'Bearer ' + access_token } });
      const info = await ir.json().catch(() => ({}));
      if (String(info.app_id) !== KAKAO_APP_ID) { console.log('[카카오] 다른 앱 열쇠', JSON.stringify(info)); res.status(401).json({ error: '카카오 확인 실패' }); return; }
      t = { access_token };
    } else {
      const tr = await fetch('https://kauth.kakao.com/oauth/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=utf-8' },
        body: new URLSearchParams({ grant_type: 'authorization_code', client_id: KAKAO_REST, redirect_uri: redirect || SITE, code })
      });
      t = await tr.json();
    }
    if (!t.access_token) { console.log('[카카오] 토큰 실패', JSON.stringify(t)); res.status(401).json({ error: '카카오 확인 실패 ' + (t.error_code || t.error || '') }); return; }
    const ur = await fetch('https://kapi.kakao.com/v2/user/me', { headers: { Authorization: 'Bearer ' + t.access_token } });
    const u = await ur.json();
    if (!u.id) { res.status(401).json({ error: '카카오 회원 정보 없음' }); return; }
    const name = (u.kakao_account && u.kakao_account.profile && u.kakao_account.profile.nickname) || (u.properties && u.properties.nickname) || '';
    const token = await getAuth().createCustomToken('kakao:' + u.id, { provider: 'kakao' });
    console.log('[카카오] 로그인', u.id);
    res.json({ token, name });
  } catch (e) {
    console.error('[카카오] 오류', e);
    res.status(500).json({ error: String((e && e.message) || e).slice(0, 120) });
  }
});
