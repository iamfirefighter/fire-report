// 화재상황보고서 앱. 카톡 내용은 이 휴대폰 안에서만 읽고 어디로도 보내지 않음
const KAKAO_KEY = '2e312668c20f308bb346d95aba4d13ec';
const API = 'https://fire-report.misty-mode-cd77.workers.dev';                          // 거리, 기상, 건축물대장 서버(이 앱 전용 워커). 워커 이름이 다르면 여기만 바꾸기
const TILE = 'https://mxm4qpy3brd0bl1f.cx7.lambda-web.ap-northeast-2.on.aws/';          // 브이월드 위성사진 서버
// 소방서 목록. 다른 소방서는 같은 모양으로 한 덩어리만 추가 (n: 이름, sg: 시군, reg: 기상청 특보구역 번호, st: 센터들이고 첫 줄은 본서)
const HQS = {
  geumsan: { n: '금산소방서', sg: '금산군', reg: 'L1030600', st: [
    { k: '금산', n: '금산소방서', lb: '금산센터' },
    { k: '추부', n: '추부119안전센터', lb: '추부센터' },
    { k: '복진', n: '복진119안전센터', lb: '복진센터' },
    { k: '제원', n: '제원119지역대', lb: '제원지역대' },
    { k: '남이', n: '남이119지역대', lb: '남이지역대' }
  ] }
};
const HQ = HQS.geumsan, ST = HQ.st, MAIN = ST[0].k;
const $ = i => document.getElementById(i), E = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const NEED = { date: '신고 날짜', t0: '신고 시각', calls: '신고 건수', kind: '사고 종류', addr: '주소', target: '대상', bld: '건물구조', own: '소유자', occ: '점유자', cause: '원인', sum: '사고개요', hurt: '인명피해', loss: '재산피해', sky: '날씨', temp: '기온', hum: '습도', wind: '풍속', dir: '풍향', alert: '기상특보', ins: '화재보험', press: '언론보도', fac: '소방시설', writer: '작성자', boss: '보고책임자' };
const F = [...Object.keys(NEED), 'road', 'km1', 'km2', 'unit', 'rdate'];
const PP = ['소방', '의소대', '경찰', '한전', '기타'], VV = ['지휘/조사', '펌프', '탱크', '사다리', '굴절', '구조', '구급', '경찰', '한전'];
const p2 = n => String(n).padStart(2, '0');
const local = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
const fresh = () => ({ f: { date: local(new Date()), rdate: local(new Date()) + 'T' + p2(new Date().getHours()) + ':' + p2(new Date().getMinutes()), unit: '' }, p: PP.map(() => 0), v: VV.map(() => 0), a: [{ t: '', x: '신고접수 및 출동지령' }], e: {}, pos: null, res: null });
let S = fresh(), MSG = [], off = new Set(), pics = [], mapB = null, mapOwn = false;
const tm = s => { const m = String(s ?? '').trim().match(/^(\d{1,2}):?(\d{2})$/); return m && +m[1] < 24 && +m[2] < 60 ? p2(+m[1]) + ':' + m[2] : ''; };
const mins = t => t ? +t.slice(0, 2) * 60 + +t.slice(3) : NaN;
const since = t => (mins(tm(t)) - mins(tm(S.f.t0)) + 1440) % 1440;           // 신고부터 몇 분 뒤인지 (자정 넘어도 맞음)
const sortA = () => { const k = a => { const s = since(a.t); return isNaN(s) ? (tm(a.t) ? mins(tm(a.t)) : 1e5) : s; }; S.a.sort((a, b) => k(a) - k(b)); };
const say = (id, t, bad) => { $(id).textContent = t; $(id).classList.toggle('bad', !!bad); };
const keep = () => { try { localStorage.setItem('report_draft', JSON.stringify({ ...S, res: null })); } catch (e) {} };

// ---------- 카톡 읽기 ----------
function parseChat(txt) {
  const out = []; let day = S.f.date;
  const ap = (h, a) => a ? (h % 12) + (/오후|PM/i.test(a) ? 12 : 0) : h;
  for (const raw of txt.replace(/^\uFEFF/, '').split(/\r?\n/)) {
    const L = raw.replace(/[\u200e\u200f\u202f]/g, ' ').trim(); if (!L) continue;
    let m = L.match(/^(\d{4})[.년]\s*(\d{1,2})[.월]\s*(\d{1,2})[.일]?\s*(오전|오후|AM|PM)?\s*(\d{1,2}):(\d{2})(?:\s*,\s*(.*))?$/i);
    if (m) {   // 휴대폰에서 내보낸 모양
      day = `${m[1]}-${p2(m[2])}-${p2(m[3])}`;
      if (m[7]) { const c = m[7].indexOf(' : '); if (c >= 0) out.push({ d: day, t: p2(ap(+m[5], m[4])) + ':' + m[6], b: m[7].slice(c + 3) }); }
      continue;
    }
    m = L.match(/^-*\s*(\d{4})년\s*(\d{1,2})월\s*(\d{1,2})일\s*\S요일\s*-*$/) || L.match(/^-*\s*(\d{4})\.\s*(\d{1,2})\.\s*(\d{1,2})\.?\s*\S요일\s*-*$/);
    if (m) { day = `${m[1]}-${p2(m[2])}-${p2(m[3])}`; continue; }
    m = L.match(/^\[[^\]]*\]\s*\[(오전|오후)\s*(\d{1,2}):(\d{2})\]\s*(.*)$/);   // PC에서 복사한 모양
    if (m) { out.push({ d: day, t: p2(ap(+m[2], m[1])) + ':' + m[3], b: m[4] }); continue; }
    m = L.match(/^(오전|오후)\s*(\d{1,2}):(\d{2})$/);                            // 시각만 있는 줄은 바로 앞 말의 시각
    if (m) { for (let i = out.length - 1; i >= 0 && !out[i].t; i--) out[i].t = p2(ap(+m[2], m[1])) + ':' + m[3]; continue; }
    const last = out[out.length - 1];
    if (last && last.t && last.file) last.b += '\n' + L; else out.push({ d: day, t: '', b: L });
  }
  return out;
}
function parseFile(txt) {   // 파일은 여러 줄 메시지를 한 메시지로 이어 붙임
  const out = []; let cur = null;
  for (const raw of txt.replace(/^\uFEFF/, '').split(/\r?\n/)) {
    const g = parseChat(raw).filter(x => x.t);
    if (g.length) { cur = g[0]; if (/^\[/.test(raw.trim())) cur.d = parseFile.day || cur.d; out.push(cur); continue; }
    const m = raw.match(/^[-\s]*(\d{4})[.년]\s*(\d{1,2})[.월]\s*(\d{1,2})[.일]?\s*(\S요일)?[\s-]*(오전|오후|AM|PM)?\s*(\d{1,2}:\d{2})?\s*$/i);
    if (m) { parseFile.day = `${m[1]}-${p2(m[2])}-${p2(m[3])}`; cur = null; continue; }
    if (cur && raw.trim()) cur.b += '\n' + raw.trim();
  }
  parseFile.day = '';
  return out;
}
const abs = (d, t) => new Date(`${d}T${t}:00`).getTime();
function picked() {
  if (!MSG.length || !tm(S.f.t0) || !S.f.date) return [];
  const a = abs(S.f.date, tm(S.f.t0)); let b = a + 6 * 36e5;
  const e9 = tm($('t9').value);
  if (e9) { b = abs(S.f.date, e9); if (b < a) b += 864e5; }
  else { const z = MSG.find(m => { const x = abs(m.d, m.t); return x >= a && x <= b && /비철|귀소/.test(m.b); }); if (z) b = abs(z.d, z.t); }
  return MSG.map((m, i) => ({ ...m, i })).filter(m => { const x = abs(m.d, m.t); return x >= a - 6e4 && x <= b + 59e3 && !/^(사진|동영상|이모티콘|삭제된 메시지입니다\.?|메시지가 삭제되었습니다\.?|사진 \d+장)$/.test(m.b.trim()); });
}
function showMsgs() {
  $('rng').hidden = !MSG.length; if (!MSG.length) return;
  const L = picked();
  $('cnt').value = tm(S.f.t0) ? L.filter(m => !off.has(m.i)).length + '개' : '신고 시각부터 넣기';
  $('msgs').innerHTML = L.map(m => `<label><input type="checkbox" data-m="${m.i}" ${off.has(m.i) ? '' : 'checked'}><b>${m.t}</b><span class="pre">${E(m.b)}</span></label>`).join('') || `<label>${tm(S.f.t0) ? '이 시간에는 메시지가 없습니다. 날짜와 시각을 확인해 주세요' : '신고 시각을 넣으면 그때부터의 메시지가 나옵니다'}</label>`;
}
async function openChat(file) {
  let t = await file.text(); if (/\uFFFD/.test(t.slice(0, 2000))) t = new TextDecoder('euc-kr').decode(await file.arrayBuffer());
  MSG = parseFile(t); off.clear(); t = null; showMsgs();
  if (!MSG.length) { S.res = { got: [], ask: ['카톡에서 내보낸 파일이 아닌 것 같습니다'], skip: [] }; draw(); }
}
const town = () => { const m = (S.f.addr || '').match(/(\S+[읍면동])(?= |$)/); return m ? m[1] : ''; };
const ADDR = new RegExp(`(?:(?:충청남도|충남)\\s*)?(?:${HQ.sg}\\s*)?[가-힣]+[읍면]\\s+(?:[가-힣\\d]+리\\s*(?:산\\s*)?\\d+(?:-\\d+)?|[가-힣\\d]+(?:로|길)\\s*\\d+(?:-\\d+)?)`);
function read() {
  const got = [], ask = [], skip = [], add = [], ads = []; let arr = 0;
  const list = [...picked().filter(m => !off.has(m.i)), ...parseChat($('chat').value)];
  for (const m of list) {
    const b = m.b.trim(); if (!b || /삭제되었습니다|삭제된 메시지/.test(b)) continue;
    const whole = b.match(ADDR);
    if (whole && !/소화전|집결|소집|병원|헬기/.test(b)) { let v = whole[0].replace(/^(충청남도|충남)\s*/, '').replace(/\s+/g, ' '); if (!v.startsWith(HQ.sg)) v = HQ.sg + ' ' + v; ads.push({ v, fix: /정정|수정|변경/.test(b) }); }
    let any = !!whole;
    for (const line of b.split('\n')) {
      const w = line.match(/(?:^|[^\d:])(\d{1,2}:\d{2})(?![\d:])/), t = (w && tm(w[1])) || m.t, x = line.replace(/\(?\d{1,2}:\d{2}\)?/, '').trim(); let hit = 0;
      const push = (k, s, l) => { if (add.some(o => o.k === k)) return; add.push({ k, t, x: s }); got.push(`${t || '시각 없음'} ${l}`); hit = 1; };
      if (/도착/.test(x) && !/병원|예정|도착\s*전|미도착/.test(x)) {
        const who = x.replace(/\s*(현장)?\s*도착.*/, '').replace(/^[^가-힣]+/, '').trim();
        if (who && who.length < 14) push('arr' + who, `${who} 현장 도착 / 지휘권 선언 및 현장안전점검관 ${arr++ ? '재지정' : '지정'}`, who + ' 도착');
      }
      for (const k of ['초진', '완진']) if (x.includes(k) && !/전|예상|예정/.test(x.replace(/완전/g, ''))) push(k, k, k);
      if (/상황\s*전파/.test(x)) push('전파', '유관기관 상황전파 및 현장대응단장 현장활동 안전유의 지시', '상황전파');
      if (/크로스?샷/.test(x)) push('크로샷', '@크로샷', '크로샷');
      if (/비철|귀소/.test(x)) push('비철', '잔화 정리 및 화재조사 후 비철', '비철');
      if (/(인피|인명\s*피해)\s*:?\s*(없|무)/.test(x)) { S.f.hurt = '없음'; got.push('인명피해 없음'); hit = 1; }
      else if (/인피|인명\s*피해|부상|사망|연기\s*흡입/.test(x)) ask.push(`인명피해 관련 말이 있습니다: ${x}`);
      if (hit) any = true;
    }
    if (!any) skip.push(b.replace(/\n/g, ' '));
  }
  if (ads.length) {
    const fx = ads.filter(a => a.fix), v = (fx.length ? fx[fx.length - 1] : ads[0]).v, all = [...new Set(ads.map(a => a.v))];
    if (all.length > 1) ask.push(`주소가 여러 개입니다. ${v}(으)로 넣었습니다. 다른 주소: ${all.filter(a => a !== v).join(', ')}`);
    if (S.f.addr !== v) { S.f.addr = v; S.f.road = ''; }
    got.push(v);
  }
  for (const n of add) {
    if (n.x === '@크로샷') n.x = `${town()} 남·여 의소대 크로샷 발송`.trim();
    const k = n.x.split(' / ')[0]; S.a = S.a.filter(o => o.x.split(' / ')[0] !== k); S.a.push({ t: n.t, x: n.x });
  }
  sortA(); S.res = { got, ask, skip };
  form(); if (S.f.addr) lookup();   // 주소를 먼저 넣고 카톡을 나중에 읽어도 선착대 거리를 다시 구함
}

// ---------- 카카오 주소, 거리, 건물, 기상 ----------
let kk;
const kakaoReady = () => kk || (kk = new Promise((ok, no) => {
  const s = document.createElement('script'); s.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${KAKAO_KEY}&autoload=false&libraries=services`;
  s.onload = () => window.kakao && kakao.maps ? kakao.maps.load(ok) : no(new Error('kakao')); s.onerror = () => no(new Error('kakao')); document.head.appendChild(s);
}).catch(e => { kk = null; throw e; }));
const geo = q => new Promise(r => new kakao.maps.services.Geocoder().addressSearch(q, (d, s) => r(s === 'OK' && d[0] || null)));
const near = (x, y) => new Promise(r => new kakao.maps.services.Geocoder().coord2Address(x, y, (d, s) => r(s === 'OK' && d[0] || null)));
const place = q => new Promise(r => new kakao.maps.services.Places().keywordSearch(q, (d, s) => r(s === 'OK' ? d : [])));
const get = async u => { const r = await fetch(u); const d = await r.json(); if (!r.ok || d.ok === false) throw new Error(d.error || r.status); return d; };
let stn = {}; try { stn = JSON.parse(localStorage.getItem('report_st') || '{}'); } catch (e) {}
const saveSt = () => { try { localStorage.setItem('report_st', JSON.stringify(stn)); } catch (e) {} };
async function stations() {
  await kakaoReady();
  await Promise.all(ST.filter(s => !stn[s.k]).map(async s => {
    const L = (await place(s.k === MAIN ? s.n : HQ.sg.slice(0, -1) + ' ' + s.n)).filter(p => p.address_name.includes(HQ.sg) && p.place_name.includes(s.k) && /소방서|119|안전센터|지역대/.test(p.place_name));
    const p = L.find(q => q.place_name.replace(/\s/g, '').endsWith(s.n)) || L[0];
    if (p) stn[s.k] = { x: +p.x, y: +p.y, a: p.road_address_name || p.address_name, n: p.place_name };
  }));
  saveSt(); showSt();
}
const showSt = () => $('stl').innerHTML = ST.map(s => `<div><label>${s.n}<input data-st="${s.k}" value="${E(stn[s.k]?.a || '')}" class="${stn[s.k] ? '' : 'need'}" placeholder="못 찾음. 주소를 넣어 주세요"></label></div>`).join('');
const firstArr = () => { const L = S.a.filter(a => /현장 도착/.test(a.x)); return L.find(a => !/지휘/.test(a.x.split(' 현장 도착')[0])) || null; };
const cmdArr = () => S.a.find(a => /지휘.* 현장 도착/.test(a.x));
const unit = () => ST.find(s => s.k === S.f.unit) || (firstArr() && ST.find(s => firstArr().x.split(' 현장 도착')[0].includes(s.k))) || null;
let seq = 0, buildings = [];
async function lookup() {
  const id = ++seq, q = (S.f.addr || '').trim(); if (!q) { say('ast', '주소를 먼저 넣어 주세요', 1); return; }
  say('ast', '주소를 찾는 중입니다'); const note = [];
  try { await stations(); } catch (e) { if (id === seq) say('ast', '카카오에 연결하지 못했습니다. 거리와 위치도는 직접 넣어 주세요', 1); return; }
  const g = await geo(/충남|충청/.test(q) || q.includes(HQ.sg.slice(0, -1)) ? q : `충남 ${HQ.sg} ${q}`); if (id !== seq) return;
  if (!g) { S.pos = null; say('ast', '카카오에서 이 주소를 찾지 못했습니다. 지번을 확인해 주세요', 1); draw(); return; }
  const n = await near(g.x, g.y), strip = s => (s || '').replace(/^(충남|충청남도)\s*/, ''), J = g.address || n?.address, R = g.road_address || n?.road_address;
  if (id !== seq) return;
  S.pos = { x: +g.x, y: +g.y }; S.e = {}; S.f.addr = strip(J?.address_name || g.address_name); S.f.road = strip(R?.address_name); if (!R) note.push('도로명 주소가 없는 곳입니다');
  S.a.forEach(a => { if (/의소대 크로샷/.test(a.x)) a.x = `${town()} 남·여 의소대 크로샷 발송`; });
  form(); say('ast', '거리, 기상, 건물을 찾는 중입니다');
  const r = await Promise.allSettled([dists(), weather(), building(J)]); if (id !== seq) return;
  if (r[0].status === 'rejected') note.push('도로거리를 받지 못했습니다. 거리를 직접 넣어 주세요');
  if (r[2].status === 'rejected') note.push('건축물대장을 받지 못했습니다'); else if (!buildings.length) note.push('건축물대장에 없는 곳입니다(미등재 건물일 수 있음)');
  if (S.bOld) note.push('주소가 바뀌었습니다. 직접 쓴 대상과 건물구조를 확인해 주세요');
  form(); await makeMap(); if (id !== seq) return;
  if (!mapB) note.push('위성사진을 받지 못했습니다. 위치도를 직접 넣어 주세요');
  say('ast', note.length ? note.join(' / ') : '다 찾았습니다. 보고서에서 확인해 주세요', note.some(x => /못했|바뀌었/.test(x)));
}
async function dists() {
  const d = async s => { const o = stn[s.k]; if (!o) throw new Error('st'); const r = await get(`${API}/route?origin=${o.x},${o.y}&destination=${S.pos.x},${S.pos.y}`); return (r.distance / 1000).toFixed(1); };
  const u = unit(); S.f.km1 = S.f.km2 = '';
  const [a, b] = await Promise.all([u && u.k !== MAIN ? d(u) : null, d(ST[0])]); S.f.km2 = b; if (u) S.f.km1 = a || b;
}
const DIR = ['북', '북동', '동', '남동', '남', '남서', '서', '북서'];
async function weather() {
  const t = tm(S.f.t0); if (!t || !S.pos || !S.f.date) return;
  const at = S.f.date.replace(/-/g, '') + t.replace(':', ''), own = S.f.alert && S.f.alert !== S.wAuto;   // own: 특보를 직접 쓴 경우
  if (!own) S.f.alert = ''; S.wAuto = '';
  const [w, a] = await Promise.allSettled([
    get(`${API}/weather?lat=${S.pos.y.toFixed(4)}&lng=${S.pos.x.toFixed(4)}&at=${at}`),
    (S.f.addr || '').includes(HQ.sg) ? get(`${API}/alert?reg=${HQ.reg}&at=${at}`) : Promise.reject(new Error('out'))
  ]);
  if (at !== S.f.date.replace(/-/g, '') + tm(S.f.t0).replace(':', '')) return;   // 찾는 사이에 시각이 바뀌면 버림
  const was = S.f.dir, d = w.value || {}, bad = !!(w.reason || a.reason);
  Object.assign(S.f, { temp: d.temp ?? '', hum: d.hum ?? '', wind: d.wind ?? '', dir: d.dir != null ? DIR[Math.round(+d.dir / 45) % 8] : '', sky: +d.pty > 0 ? ([3, 7].includes(+d.pty) ? '눈' : '비') : ({ 1: '맑음', 3: '구름많음', 4: '흐림' })[d.sky] || '' });
  if (was !== S.f.dir && S.e.at) delete S.e.at.w;
  const now = a.value && (a.value.list.join(', ') || '해당 없음'); if (now && !own) S.f.alert = S.wAuto = now;
  say('wst', [w.value ? '신고 시각의 기상청 관측값입니다' : w.reason.message === 'no_data' ? '기상청에 그 시각 날씨가 없습니다. 직접 넣어 주세요' : '날씨를 받지 못했습니다. 직접 넣어 주세요',
    now ? (own && now !== S.f.alert ? `직접 쓴 특보를 그대로 두었습니다. 기상청 자료는 ${now}입니다` : `기상특보: ${now}`) : `기상특보를 ${a.reason.message === 'out' ? HQ.sg + ' 밖이라 찾지' : '받지'} 못했습니다. 직접 확인해 주세요`].join(' / '), bad);
}
async function building(J) {
  if (S.f.bld && S.f.bld === S.bAuto && S.bLot !== S.f.addr) S.f.bld = '';   // 옛 주소의 대장에서 넣은 값은 지움
  S.bAuto = ''; S.bOld = !!(S.f.bld && S.bLot && S.bLot !== S.f.addr); S.bLot = S.f.addr;
  buildings = []; $('bpw').hidden = true; if (!J?.b_code || !J.main_address_no) return;
  const d = await get(`${API}/building?sigunguCd=${J.b_code.slice(0, 5)}&bjdongCd=${J.b_code.slice(5)}&bun=${J.main_address_no}&ji=${J.sub_address_no || 0}&platGbCd=${J.mountain_yn === 'Y' ? 1 : 0}`);
  buildings = d.items.map(b => ({ l: [b.bldNm, b.dongNm, b.mainPurpsCdNm, b.totArea + '㎡'].map(x => String(x ?? '').trim()).filter(Boolean).join(' / '), t: `${String(b.strctCdNm || '').trim() || '구조 미상'} 1동, 지상${b.grndFlrCnt || 1}층${+b.ugrndFlrCnt ? `/지하${b.ugrndFlrCnt}층` : ''}, 연면적 ${b.totArea}㎡` }));
  $('bp').innerHTML = `<option value="">건물 ${buildings.length}개 중 불난 건물 고르기</option>` + buildings.map((b, i) => `<option value="${i}">${E(b.l)}</option>`).join('');
  $('bpw').hidden = !buildings.length; if (buildings.length === 1 && !S.f.bld) S.f.bld = S.bAuto = buildings[0].t;
}

// ---------- 위치도 (브이월드 위성사진 위에 그림) ----------
const MW = 1446, MH = 692;
const gx = (x, z) => (x + 180) / 360 * 256 * 2 ** z, gy = (y, z) => (1 - Math.asinh(Math.tan(y * Math.PI / 180)) / Math.PI) / 2 * 256 * 2 ** z;
async function tiles(g, cx, cy, z, k, X, Y, W, H, names) {   // cx,cy: 가운데 픽셀 좌표, k: 확대 비율
  const x0 = cx - W / 2 / k, y0 = cy - H / 2 / k, jobs = []; let ok = 0;
  g.save(); g.beginPath(); g.rect(X, Y, W, H); g.clip();
  const layer = async (nm, ext) => {
    const L = []; for (let ty = Math.floor(y0 / 256); ty <= Math.floor((y0 + H / k) / 256); ty++) for (let tx = Math.floor(x0 / 256); tx <= Math.floor((x0 + W / k) / 256); tx++) L.push([tx, ty]);
    const im = await Promise.all(L.map(([tx, ty]) => new Promise(r => { const i = new Image(); i.crossOrigin = 'anonymous'; const t = setTimeout(() => r(null), 15000); i.onload = () => { clearTimeout(t); r(i); }; i.onerror = () => { clearTimeout(t); r(null); }; i.src = TILE + '?endpoint=' + encodeURIComponent(`https://api.vworld.kr/req/wmts/1.0.0/{KEY}/${nm}/${z}/${ty}/${tx}.${ext}`); })));
    return im.map((i, n) => i && [i, X + (L[n][0] * 256 - x0) * k, Y + (L[n][1] * 256 - y0) * k]).filter(Boolean).concat({ total: L.length });
  };
  const [a, b] = await Promise.all([layer('Satellite', 'jpeg'), names ? layer('Hybrid', 'png') : []]);
  for (const L of [a, b]) for (const q of L) if (Array.isArray(q)) { g.drawImage(q[0], q[1], q[2], 256 * k + .7, 256 * k + .7); if (L === a) ok++; }
  g.restore(); return ok / a[a.length - 1].total;
}
let mseq = 0, HIT = {}, LC = {};   // HIT: 끌 수 있는 것들의 자리, LC: 받아 둔 위성사진 (끄는 동안 다시 받지 않게)
async function layer(nm, key, w, h, paint) {
  if (LC[nm]?.key === key) return LC[nm];
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = '#33452f'; g.fillRect(0, 0, w, h);
  const o = { key, c, ok: await paint(g) }; if (o.ok >= .8) LC[nm] = o; return o;
}
async function makeMap(live) {   // S.e: 손으로 고친 것 (at: 옮긴 자리, zm: 지도 배율, pan: 지도 옮김, iz: 확대 사진 배율)
  if (mapOwn) return; const id = ++mseq; if (!S.pos || !stn[MAIN]) { mapB = null; draw(); return; }
  const ed = S.e || (S.e = {}), at = ed.at || {}, hit = {}, u = unit(), P = [S.pos, stn[MAIN], ...(u && u.k !== MAIN && stn[u.k] ? [stn[u.k]] : [])];
  const xs = P.map(p => gx(p.x, 0)), ys = P.map(p => gy(p.y, 0)), sx = Math.max(...xs) - Math.min(...xs), sy = Math.max(...ys) - Math.min(...ys);
  const zf = Math.min(17, Math.log2(Math.min((MW - 480) / Math.max(sx, 1e-9), (MH - 230) / Math.max(sy, 1e-9))) + (ed.zm || 0)), z = Math.min(17, Math.round(zf)), k = 2 ** (zf - z);
  const pan = ed.pan || [0, 0], cx = ((Math.max(...xs) + Math.min(...xs)) / 2 + pan[0]) * 2 ** z, cy = ((Math.max(...ys) + Math.min(...ys)) / 2 + pan[1]) * 2 ** z;
  const m = p => ({ x: MW / 2 + (gx(p.x, z) - cx) * k, y: MH / 2 + 10 + (gy(p.y, z) - cy) * k });
  const c = document.createElement('canvas'); c.width = MW; c.height = MH; const g = c.getContext('2d');
  const base = await layer('map', [cx, cy, z, k].join(), MW, MH, q => tiles(q, cx, cy - 10 / k, z, k, 0, 0, MW, MH, true)); if (id !== mseq) return;
  if (base.ok < .8) { mapB = null; draw(); edSay('위성사진을 받지 못했습니다. 처음대로를 눌러 주세요'); return; }
  g.drawImage(base.c, 0, 0); mapV = { z, k };
  const put = (n, b) => { if (at[n]) b = [Math.max(0, Math.min(MW - b[2], at[n][0])), Math.max(0, Math.min(MH - b[3], at[n][1])), b[2], b[3]]; keepOut.push(b); return hit[n] = b; };
  const a = m(S.pos), s = m(stn[MAIN]), f = P[2] && m(P[2]), FT = 'px "Noto Sans KR","Malgun Gothic",sans-serif';
  const seg = f ? [[a, f], [a, s]] : [[a, s]], pts = seg.flatMap(([p, q]) => Array.from({ length: 30 }, (_, i) => ({ x: p.x + (q.x - p.x) * i / 29, y: p.y + (q.y - p.y) * i / 29 })));
  const keepOut = [], over = (p, q) => p[0] < q[0] + q[2] && q[0] < p[0] + p[2] && p[1] < q[1] + q[3] && q[1] < p[1] + p[3];
  const cost = b => pts.filter(p => p.x > b[0] - 25 && p.x < b[0] + b[2] + 25 && p.y > b[1] - 45 && p.y < b[1] + b[3] + 25).length + keepOut.filter(o => over(o, b)).length * 100;
  const best = (n, L) => put(n, L.map(b => [cost(b), b]).sort((p, q) => p[0] - q[0])[0][1]);
  const text = (t, x, y, sz, col) => { g.font = '700 ' + sz + FT; g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x, y); };
  const line = (p, q) => {
    const L = Math.hypot(q.x - p.x, q.y - p.y); if (L < 70) return; const ux = (q.x - p.x) / L, uy = (q.y - p.y) / L, A = { x: p.x + ux * 36, y: p.y + uy * 36 }, B = { x: q.x - ux * 6, y: q.y - uy * 6 };
    g.strokeStyle = '#ffee00'; g.lineWidth = 6; g.setLineDash([9, 7]); g.beginPath(); g.moveTo(A.x + ux * 20, A.y + uy * 20); g.lineTo(B.x - ux * 20, B.y - uy * 20); g.stroke(); g.setLineDash([]); g.fillStyle = '#ffee00';
    for (const [T, d] of [[A, 1], [B, -1]]) { g.beginPath(); g.moveTo(T.x, T.y); g.lineTo(T.x + d * ux * 26 - uy * 13, T.y + d * uy * 26 + ux * 13); g.lineTo(T.x + d * ux * 26 + uy * 13, T.y + d * uy * 26 - ux * 13); g.fill(); }
  };
  seg.forEach(q => line(...q));
  const tag = (n, p, t) => { g.font = '700 28' + FT; const w = g.measureText(t).width + 36, [x, y] = put(n, [Math.max(6, Math.min(MW - w - 6, p.x - w / 2)), p.y + 10, w, 44]); g.fillStyle = '#0b1fff'; g.fillRect(x, y, w, 44); g.strokeStyle = '#fff'; g.lineWidth = 3; g.strokeRect(x, y, w, 44); text(t, x + w / 2, y + 23, 28, '#fff'); };
  tag('s', s, HQ.n); if (f) tag('f', f, u.lb); keepOut.push([a.x - 30, a.y - 95, 60, 122], [MW - 150, 0, 150, 160]);
  // 바람 표시는 불어오는 쪽에 놓음 (서풍은 서쪽, 북풍은 북쪽)
  const LX = 14, RX = MW - 204, TY = 14, BY = MH - 214, CX = MW / 2 - 95, CY = MH / 2 - 100, xs2 = [0, -150, 150, -300, 300].map(d => CX + d), ys2 = [0, -90, 90, -180, 130].map(d => CY + d);
  const WP = { 북: xs2.map(x => [x, TY]), 남: xs2.map(x => [x, BY]), 서: ys2.map(y => [LX, y]), 동: ys2.slice(0, 3).concat([[BY]]).map(y => [RX, +y]), 북서: [[LX, TY], [LX + 130, TY], [LX, TY + 90]], 남서: [[LX, BY], [LX + 130, BY], [LX, BY - 90]], 북동: [[MW - 350, TY], [RX, 165], [MW - 470, TY]], 남동: [[RX, BY], [RX - 130, BY], [RX, BY - 90]] };
  const wd = S.f.dir && best('w', (WP[S.f.dir] || WP.서).map(p => [...p, 190, 200]));
  const ins = best('ins', [[MW - 520, 14], [MW / 2 - 175, 14], [14, 14], [MW - 364, MH - 274], [14, MH - 274]].map(p => [...p, 350, 260]));
  const izf = 18.68 + (ed.iz || 0), iz = Math.min(19, Math.ceil(izf)), near2 = await layer('ins', [S.pos.x, S.pos.y, izf].join(), 350, 260, q => tiles(q, gx(S.pos.x, iz), gy(S.pos.y, iz), iz, 2 ** (izf - iz), 0, 0, 350, 260, false)); if (id !== mseq) return;
  g.drawImage(near2.c, ins[0], ins[1]);
  g.strokeStyle = '#e00000'; g.lineWidth = 5; g.strokeRect(...ins); g.lineWidth = 4; g.strokeRect(ins[0] + 175 - 18, ins[1] + 130 - 16, 36, 32);
  const km = (n, p, q, v) => { if (!v || Math.hypot(q.x - p.x, q.y - p.y) < 120) return; const L = Math.hypot(q.x - p.x, q.y - p.y), nx = -(q.y - p.y) / L, ny = (q.x - p.x) / L, t = v + 'km', c1 = []; for (const r of [.5, .6, .4, .7]) for (const d of [1, -1]) c1.push([p.x + (q.x - p.x) * r + d * nx * (Math.abs(nx) * 45 + 38) - 66, p.y + (q.y - p.y) * r + d * ny * (Math.abs(nx) * 45 + 38) - 24, 132, 48]); let b = c1.map(b => [keepOut.filter(o => over(o, b)).length * 100 + pts.filter(o => o.x > b[0] && o.x < b[0] + b[2] && o.y > b[1] && o.y < b[1] + b[3]).length, b]).sort((x, y) => x[0] - y[0])[0][1]; b = put(n, b); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(...b, 8); g.fill(); text(t, b[0] + 66, b[1] + 25, 29, '#111'); };
  if (f) km('km1', a, f, S.f.km1); km('km2', a, s, S.f.km2);
  g.save(); g.translate(a.x, a.y); g.scale(.62, .62); g.translate(-375, -178); g.lineJoin = 'round';   // 불꽃 표시
  for (const [q, col] of [['M376 126c6 20 34 32 34 60a35 35 0 0 1-70 2c-1-16 8-25 11-37 8 5 10 11 11 18 11-11 16-25 14-43Z', '#f0160c'], ['M377 158c4 12 21 20 21 38a23 23 0 0 1-46 0c0-12 7-16 9-24 6 3 8 7 9 11 6-6 8-14 7-25Z', '#ff8a00'], ['M376 182c4 9 12 13 12 22a13 13 0 0 1-26 0c0-9 10-12 14-22Z', '#ffe45c']]) { const h = new Path2D(q); if (col === '#f0160c') { g.strokeStyle = '#fff'; g.lineWidth = 9; g.stroke(h); } g.fillStyle = col; g.fill(h); }
  g.restore();
  g.fillStyle = '#1573e6'; g.strokeStyle = '#fff'; g.lineWidth = 2.5; g.beginPath(); g.arc(a.x, a.y - 68, 17, Math.PI * .85, Math.PI * .15); g.lineTo(a.x, a.y - 36); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(a.x, a.y - 68, 6, 0, 7); g.fill();
  if (S.f.dir) {
    const X = wd[0] + 95, Y = wd[1] + 80;
    g.save(); g.translate(X, Y); g.rotate((DIR.indexOf(S.f.dir) * 45 + 90) * Math.PI / 180); g.fillStyle = '#f2a679'; g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); [[-70, -22], [18, -22], [18, -46], [74, 0], [18, 46], [18, 22], [-70, 22]].forEach((q, i) => i ? g.lineTo(...q) : g.moveTo(...q)); g.closePath(); g.fill(); g.stroke(); g.restore();
    const t = `${S.f.dir}풍 ${S.f.wind || '-'}m/s`; g.font = '700 25' + FT; const tw = g.measureText(t).width + 20; g.fillStyle = '#fff'; g.fillRect(X - tw / 2, Y + 80, tw, 36); text(t, X, Y + 99, 25, '#111');
  }
  g.shadowColor = '#000'; g.shadowBlur = 5; const cxx = MW - 75; text('북', cxx, 22, 25, '#ffee00'); text('남', cxx, 140, 25, '#ffee00'); text('서', cxx - 46, 82, 25, '#ffee00'); text('동', cxx + 46, 82, 25, '#ffee00');
  g.beginPath(); g.moveTo(cxx, 40); g.lineTo(cxx + 13, 80); g.lineTo(cxx + 3, 74); g.lineTo(cxx + 3, 122); g.lineTo(cxx - 3, 122); g.lineTo(cxx - 3, 74); g.lineTo(cxx - 13, 80); g.fill();
  g.font = '500 17' + FT; g.fillStyle = '#fff'; g.textAlign = 'right'; g.fillText('위성영상: 브이월드', MW - 10, MH - 14); g.shadowBlur = 0;
  HIT = hit; if (EC) { EC.getContext('2d').drawImage(c, 0, 0); if (live) return; }
  let blob = null; try { blob = await new Promise(r => c.toBlob(r, 'image/jpeg', .9)); } catch (e) {} if (id !== mseq) return;
  setMap(blob);
}
let mapU = ''; const setMap = b => { mapB = b; if (mapU) URL.revokeObjectURL(mapU); mapU = b ? URL.createObjectURL(b) : ''; draw(); };
// ---------- 위치도 고치기 ----------
let EC = null, mapV = null, PIN = null, DG = null, raf = 0;   // EC: 고치는 중인 그림판, PIN: 불난 곳을 옮기는 중
const NM = { s: '소방서 이름', f: '센터 이름', ins: '확대 사진', km1: '선착대 거리', km2: '지휘팀 거리', w: '바람' };
const edSay = t => { $('edh').textContent = t; }, edTip = () => edSay('이름, 거리, 바람, 확대 사진을 끌어서 옮기세요. 빈 곳을 끌면 지도가 움직입니다');
const edMode = () => { $('edb').hidden = !!PIN; $('edp').hidden = !PIN; EC.height = PIN && innerHeight > innerWidth ? 1500 : MH; };
const freeMap = () => { const a = S.e.at || {}; S.e.at = { ...(a.ins && { ins: a.ins }), ...(a.w && { w: a.w }) }; };   // 지도가 바뀌면 이름과 거리는 다시 자동 자리로
function edOpen() { EC = $('edc'); EC.width = MW; EC.height = MH; PIN = null; edMode(); edTip(); $('ed').showModal(); makeMap(); }
$('ed').addEventListener('close', () => { EC = PIN = DG = null; makeMap(); });
async function drawPin() {   // 불난 곳 둘레를 크게 보여 줌
  const P = PIN, z = 19, PH = EC.height, X = gx(P.cx, z), Y = gy(P.cy, z), o = await layer('pin', [X, Y, PH].join(), MW, PH, q => tiles(q, X, Y, z, 1, 0, 0, MW, PH, true)); if (P !== PIN || !EC || P.cx !== PIN.cx) return;
  const g = EC.getContext('2d'); g.drawImage(o.c, 0, 0); if (o.ok < .8) edSay('위성사진을 받지 못했습니다. 잠시 뒤 다시 해 주세요');
  const x = MW / 2 + gx(P.x, z) - X, y = PH / 2 + gy(P.y, z) - Y; g.strokeStyle = '#fff'; g.lineWidth = 12; g.strokeRect(x - 34, y - 34, 68, 68); g.strokeStyle = '#f00'; g.lineWidth = 7; g.strokeRect(x - 34, y - 34, 68, 68); g.fillStyle = '#f00'; g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill();
}
const edXY = e => { const b = EC.getBoundingClientRect(); return [(e.clientX - b.left) * MW / b.width, (e.clientY - b.top) * EC.height / b.height, MW / b.width]; };
$('edc').addEventListener('pointerdown', e => {
  if (DG) return; const [x, y] = edXY(e); let n = null, d0 = 45;
  if (!PIN) for (const k in HIT) { const b = HIT[k], d = Math.hypot(Math.max(b[0] - x, 0, x - b[0] - b[2]), Math.max(b[1] - y, 0, y - b[1] - b[3])); if (d < d0 || (d === d0 && k !== 'ins')) { d0 = d; n = k; } }
  DG = { n, x, y, o: n && HIT[n].slice(), id: e.pointerId, mv: 0 }; EC.setPointerCapture(e.pointerId); if (n) edSay(NM[n] + ' 옮기는 중');
});
$('edc').addEventListener('pointermove', e => {
  if (!DG || e.pointerId !== DG.id) return; const [x, y, r] = edXY(e), dx = x - DG.x, dy = y - DG.y; if (Math.hypot(dx, dy) / r > 6) DG.mv = 1; if (!DG.mv) return;
  if (DG.n) { (S.e.at ||= {})[DG.n] = [DG.o[0] + dx, DG.o[1] + dy]; cancelAnimationFrame(raf); raf = requestAnimationFrame(() => EC && makeMap(true)); }
  else { DG.dx = dx; DG.dy = dy; EC.style.translate = `${dx / r}px ${dy / r}px`; DG.x0 = DG.x; }
});
const edUp = e => {
  if (!DG || e.pointerId !== DG.id) return; const G = DG; DG = null; EC.style.translate = '';
  if (PIN) {
    const back = (px, py) => { const n = 256 * 2 ** 19; return [px / n * 360 - 180, Math.atan(Math.sinh(Math.PI * (1 - 2 * py / n))) * 180 / Math.PI]; }, X = gx(PIN.cx, 19), Y = gy(PIN.cy, 19);
    if (G.mv) [PIN.cx, PIN.cy] = back(X - G.dx, Y - G.dy); else if (e.type === 'pointerup') [PIN.x, PIN.y] = back(X + G.x - MW / 2, Y + G.y - EC.height / 2); drawPin(); return;
  }
  if (!G.mv) { edTip(); return; }
  if (!G.n && mapV) { const q = mapV.k * 2 ** mapV.z, p = S.e.pan || [0, 0]; S.e.pan = [p[0] - G.dx / q, p[1] - G.dy / q]; freeMap(); }
  edTip(); makeMap();
};
for (const t of ['pointerup', 'pointercancel']) $('edc').addEventListener(t, edUp);
$('ed').addEventListener('click', async e => {
  const k = e.target.dataset.e; if (!k) return; const st = (n, d, a, b) => { S.e[n] = Math.max(a, Math.min(b, (S.e[n] || 0) + d)); };
  if (k === 'ok') return $('ed').close();
  if (k === 'in' || k === 'outz') { st('zm', k === 'in' ? .25 : -.25, -2, 3); freeMap(); }
  if (k === 'iin' || k === 'iout') st('iz', k === 'iin' ? .5 : -.5, -3, 1);
  if (k === 'pin') { PIN = { cx: S.pos.x, cy: S.pos.y, x: S.pos.x, y: S.pos.y }; edMode(); edSay('불난 건물을 누르세요. 끌면 지도가 움직입니다'); return drawPin(); }
  if (k === 'no') { PIN = null; edMode(); edTip(); }
  if (k === 'set') {
    if (!S.e.p0) S.e.p0 = S.pos; S.pos = { x: PIN.x, y: PIN.y }; PIN = null; freeMap(); edMode(); edSay('도로거리를 다시 구하는 중입니다'); makeMap();
    try { await dists(); edSay(`거리를 다시 구했습니다. ${S.f.km1 ? `선착대 ${S.f.km1}km / ` : ''}지휘팀 ${S.f.km2}km`); } catch (x) { edSay('도로거리를 받지 못했습니다. 거리를 직접 넣어 주세요'); } form();
  }
  if (k === 'rst') { const p = S.e.p0; S.e = {}; if (p) { S.pos = p; try { await dists(); } catch (x) {} form(); } edSay('처음 그린 대로 되돌렸습니다'); }
  makeMap();
});
async function crop(file, w, h) {   // 칸 비율에 맞게 가운데를 잘라 줄임 (사진 속 촬영 정보도 없어짐)
  const u = URL.createObjectURL(file), i = new Image(); i.src = u; await i.decode(); const r = Math.max(w / i.naturalWidth, h / i.naturalHeight), c = document.createElement('canvas'); c.width = w; c.height = h;
  c.getContext('2d').drawImage(i, (w - i.naturalWidth * r) / 2, (h - i.naturalHeight * r) / 2, i.naturalWidth * r, i.naturalHeight * r); URL.revokeObjectURL(u); return new Promise(r => c.toBlob(r, 'image/jpeg', .88));
}
async function addPics(files) { for (const f of files) { if (pics.length >= 8) break; try { const b = await crop(f, 1128, 700); pics.push({ b, u: URL.createObjectURL(b) }); } catch (e) { say('sst', '열 수 없는 사진이 있습니다', 1); } } showPics(); draw(); }
const showPics = () => $('pl').innerHTML = pics.map((p, i) => `<button type="button" data-pd="${i}">사진 ${i + 1} 빼기</button>`).join('');

// ---------- 보고서 글 ----------
const day = s => { if (!s) return ''; const d = new Date(s.slice(0, 10) + 'T00:00'); return `${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}.(${'일월화수목금토'[d.getDay()]})`; };
function make() {
  const f = S.f, t0 = tm(f.t0), done = tm((S.a.find(a => a.x === '완진') || {}).t), cnt = (L, a) => { const n = a.reduce((x, y) => x + y, 0); return [n, L.map((k, i) => a[i] ? `${k.replace('/', '·')} ${a[i]}` : '').filter(Boolean).join(', ')]; };
  const u = unit(), fa = firstArr(), ca = cmdArr(), mi = a => { const s = a ? since(a.t) : NaN; return isNaN(s) ? '' : `(${s}분)`; }, bare = (f.addr || '');
  const lot = bare.match(/(\S+리\s*(?:산\s*)?\d+(?:-\d+)?)$/), P = cnt(PP, S.p), V = cnt(VV, S.v), acts = [];
  for (const a of S.a) { const s = `(${tm(a.t) || '  :  '}) ${a.x}`; if (a.x === '완진' && acts.length && / 초진$/.test(acts[acts.length - 1])) acts[acts.length - 1] += '     ' + s; else acts.push(s); }
  const tw = bare.match(/^(.*?[읍면동](?:\s\S+리)?)(?=\s|$)/);
  return {
    rdate: f.rdate ? `${day(f.rdate)} ${f.rdate.slice(11, 16)}` : '', writer: f.writer, boss: f.boss, t0, calls: f.calls, title: [tw && tw[1], f.kind].filter(Boolean).join(' '),
    when: `${day(f.date)} ${t0}(신고) ~ ${done ? done + '(완진)' : ''}`,
    first: [u || fa ? `선착대 ${u ? u.lb : fa.x.split(' 현장 도착')[0]} ${f.km1 ? f.km1 + 'km' : ''}${mi(fa)}` : '', ca || f.km2 ? `지휘팀 ${f.km2 ? f.km2 + 'km' : ''}${mi(ca)}` : ''].filter(Boolean).join(', '),
    place: f.road ? `충청남도 ${f.road}(${lot ? lot[1] : bare})` : bare ? `충청남도 ${bare}` : '',
    target: f.target, bld: f.bld, own: f.own, occ: f.occ, cause: f.cause, sum: f.sum, hurt: f.hurt, loss: f.loss, ppl: `${P[0]}명${P[1] ? `(${P[1]})` : ''}`, veh: `${V[0]}대${V[1] ? `(${V[1]})` : ''}`,
    acts, ins: f.ins, press: f.press, fac: f.fac, wx: [f.sky, f.temp !== '' && f.temp != null ? f.temp + '℃' : '', f.hum ? f.hum + '%' : '', f.dir, f.wind !== '' && f.wind != null ? f.wind + '㎧' : '', '기상특보: ' + (f.alert || '')].filter(Boolean).join(' / ')
  };
}
const missing = () => Object.keys(NEED).filter(k => S.f[k] == null || S.f[k] === '');

// ---------- 화면 ----------
const steps = (id, L, k) => $(id).innerHTML = L.map((n, i) => `<div><span>${n}</span><div class="step"><button type="button" data-s="${k},${i},-1" aria-label="${n} 줄이기">−</button><input id="${k}${i}" data-n="${k},${i}" inputmode="numeric" aria-label="${n}"><button type="button" data-s="${k},${i},1" aria-label="${n} 늘리기">+</button></div></div>`).join('');
const OPT = [['유관기관 상황전파 및 현장대응단장 현장활동 안전유의 지시', '상황전파'], ['', '의소대 크로샷'], ['잔화 정리 및 화재조사 후 비철', '비철'], ['', '직접 쓰기']];
const acts = () => $('acts').innerHTML = S.a.map((a, i) => `<div class="act"><input data-a="${i},t" value="${E(a.t)}" class="${tm(a.t) ? '' : 'need'}" placeholder="시각" inputmode="numeric" aria-label="시각"><input data-a="${i},x" value="${E(a.x)}" aria-label="내용"><button type="button" data-del="${i}" aria-label="줄 지우기">✕</button></div>`).join('');
function form() { for (const k of F) $(k).value = S.f[k] ?? ''; acts(); draw(); }
function draw() {
  for (const k in NEED) $(k).classList.toggle('need', S.f[k] == null || S.f[k] === '');
  for (const [k, a] of [['p', S.p], ['v', S.v]]) a.forEach((n, i) => { const e = $(k + i); if (document.activeElement !== e) e.value = n; });
  const r = S.res; $('res').innerHTML = r ? `<li>채운 내용: ${E(r.got.join(' / ') || '없음')}</li>${r.ask.map(a => `<li><b>확인: ${E(a)}</b></li>`).join('')}${r.skip.length ? `<li>보고서에 안 넣은 말: ${E(r.skip.join(' / '))}</li>` : ''}` : '';
  const m = make(), btn = (k, t) => `<button type="button" data-f="${k}">${t || NEED[k]} 입력</button>`, V = k => m[k] ? E(m[k]) : btn(k), wm = ['sky', 'temp', 'hum', 'wind', 'dir', 'alert'].filter(k => S.f[k] == null || S.f[k] === '');
  const L = t => `<span class="lb">${[...t].join(' ')}</span>: `, B = '❍ ', ax = m.acts.map(a => E(a).replace('초진     (', '초진 &nbsp; &nbsp;❍ ('));
  $('paper').innerHTML = `<div class="box"><div class="law"><span>■ 소방기본법 시행규칙 [별지 제1호서식] <i>&lt;개정 2016.1.27.&gt;</i></span><b>대외유출금지</b></div>
<h3>화재 등 사고상황보고서</h3>
<div class="to"><div>수신: 충청남도지사<br>참조: 119종합상황실장<br>발신: ${HQ.n}장</div><div>보고 일시: ${E(m.rdate) || btn('rdate', '보고 일시')}<br>작 &nbsp;성 &nbsp;자: ${V('writer')}<br>보고책임자: ${V('boss')}</div></div>
<table><tr class="c"><td>발신지</td><td>${HQ.n} 현장대응단</td><td>관할소방서</td><td>${HQ.n}</td><td>접수시간</td><td>${V('t0')}</td></tr><tr><td class="c">제목</td><td colspan="5"><b>${E(m.title)}</b> ${S.f.addr ? '' : btn('addr')} ${S.f.kind ? '' : btn('kind')}</td></tr></table>
<div class="bd p1"><h4><span>1. 발생개요</span><span class="r">&lt;신고 건수: ${S.f.calls ? E(m.calls) + '건' : btn('calls')}&gt;</span></h4>
<div class="i">가. ${L('일시')}${E(m.when)}</div><div class="n">※ ${E(m.first)}</div><div class="i">나. ${L('장소')}${E(m.place) || btn('addr')}</div><div class="i">다. ${L('대상')}${V('target')}</div><div class="n">※ 건물구조: ${V('bld')}</div>
<div class="i">라. ${L('소유자')}${V('own')}</div><div class="i">마. ${L('점유자')}${V('occ')}</div><div class="i">바. ${L('원인')}<b>${V('cause')}</b></div><div class="i">사. 사고개요</div><div class="i pre">${V('sum')}</div>
<h4>2. 피해상황</h4><div class="i">가. 인명피해: ${V('hurt')}</div><div class="i">나. 재산피해: ${V('loss')}</div></div>
<div class="ft">210mm×297mm[백상지(80g/㎡) 또는 중질지(80g/㎡)]</div></div>
<div class="box bd"><h4>3. 동원상황</h4><div class="i">가. 인원: ${E(m.ppl)} ${m.ppl === '0명' ? btn('ppl', '인원') : ''}</div><div class="i">나. 장비: ${E(m.veh)} ${m.veh === '0대' ? btn('veh', '장비') : ''}</div>
<h4>4. 조치사항</h4>${ax.map(a => `<div class="i pre">${B}${a}${/\(  :  \)/.test(a) ? ' ' + btn('acts', '시각') : ''}</div>`).join('')}
<h4>5. 그 밖의 사항</h4><div class="i">${B}화재보험: ${V('ins')} / 언론보도: ${V('press')}</div><div class="i">${B}소방시설설치 및 작동유무: ${V('fac')}</div><div class="i">${B}기상: ${E(m.wx)} ${wm.map(k => btn(k)).join(' ')}</div></div>
<h4 class="big">□ 위치도</h4>${mapU ? `<img class="mp" src="${mapU}" alt="위치도">${mapOwn ? '' : '<button type="button" class="edb" data-ed="1">위치도 고치기</button>'}` : `<div class="i">${btn('addr', '주소를 넣고 찾기를 누르면 그려집니다 / 주소')}</div>`}
<h4 class="big">□ 현장사진</h4><div class="ph">${(pics.length ? pics : [0, 0]).concat(pics.length % 2 ? [0] : []).map(p => `<div>${p ? `<img src="${p.u}" alt="현장사진">` : btn('pics', '사진')}</div>`).join('')}</div>`;
  const n = missing().length + S.a.filter(a => !tm(a.t)).length + (mapB ? 0 : 1) + (pics.length ? 0 : 1) + (m.ppl === '0명') + (m.veh === '0대');
  document.querySelector('[data-go=out]').textContent = n ? `보고서 (빈칸 ${n})` : '보고서'; keep(); return n;
}

// ---------- 한글 파일 ----------
const X = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, '');
let pid = 1279851430;
const pic = (ref, w, h, W, H, chr) => { const id = pid++, ow = w * 75, oh = h * 75; return `<hp:pic id="${id}" zOrder="${id % 1000}" numberingType="PICTURE" textWrap="TOP_AND_BOTTOM" textFlow="BOTH_SIDES" lock="0" dropcapstyle="None" href="" groupLevel="0" instid="${id - 1e9}" reverse="0"><hp:offset x="0" y="0"/><hp:orgSz width="${ow}" height="${oh}"/><hp:curSz width="${W}" height="${H}"/><hp:flip horizontal="0" vertical="0"/><hp:rotationInfo angle="0" centerX="${W >> 1}" centerY="${H >> 1}" rotateimage="1"/><hp:renderingInfo><hc:transMatrix e1="1" e2="0" e3="0" e4="0" e5="1" e6="0"/><hc:scaMatrix e1="${(W / ow).toFixed(6)}" e2="0" e3="0" e4="0" e5="${(H / oh).toFixed(6)}" e6="0"/><hc:rotMatrix e1="1" e2="0" e3="0" e4="0" e5="1" e6="0"/></hp:renderingInfo><hc:img binaryItemIDRef="${ref}" bright="0" contrast="0" effect="REAL_PIC" alpha="0"/><hp:imgRect><hc:pt0 x="0" y="0"/><hc:pt1 x="${ow}" y="0"/><hc:pt2 x="${ow}" y="${oh}"/><hc:pt3 x="0" y="${oh}"/></hp:imgRect><hp:imgClip left="0" right="${ow}" top="0" bottom="${oh}"/><hp:inMargin left="0" right="0" top="0" bottom="0"/><hp:imgDim dimwidth="${ow}" dimheight="${oh}"/><hp:effects/><hp:sz width="${W}" widthRelTo="ABSOLUTE" height="${H}" heightRelTo="ABSOLUTE" protect="0"/><hp:pos treatAsChar="${chr}" affectLSpacing="0" flowWithText="1" allowOverlap="0" holdAnchorAndSO="0" vertRelTo="PARA" horzRelTo="COLUMN" vertAlign="TOP" horzAlign="LEFT" vertOffset="0" horzOffset="0"/><hp:outMargin left="0" right="0" top="0" bottom="0"/></hp:pic>`; };
async function hwpx() {
  const z = await JSZip.loadAsync(await (await fetch('template.hwpx')).arrayBuffer()), rd = f => z.file(f).async('string'), m = make();
  let s = await rd('Contents/section0.xml'), row = await rd('Contents/row.txt'), hpf = await rd('Contents/content.hpf'); const items = [];
  const img = (n, b) => { items.push(`<opf:item id="image${n}" href="BinData/image${n}.jpg" media-type="image/jpg" isEmbeded="1"/>`); z.file(`BinData/image${n}.jpg`, b, { compression: 'STORE' }); return 'image' + n; };
  const rep = (k, L) => s = s.replace(new RegExp(`<hp:p [^>]*>(?:(?!<hp:p ).)*?\\{\\{${k}\\}\\}.*?</hp:p>`, 's'), p => L.map(t => p.replace(`{{${k}}}`, () => X(t))).join(''));
  s = s.replaceAll('금산소방서', HQ.n);
  rep('act', m.acts.length ? m.acts.map(t => t.replace('초진     (', '초진    \uf06d (')) : ['']); rep('sum', String(m.sum || '').split('\n'));
  const mapPic = mapB ? pic(img(1, mapB), MW, MH, 48190, 23047, 0) : '';
  const cells = Math.max(2, pics.length + pics.length % 2); let rows = '';
  for (let i = 0; i < cells; i += 2) { let j = i; rows += row.replace(/rowAddr="0"/g, `rowAddr="${i / 2}"`).replace(/\{\{PIC\}\}/g, () => { const p = pics[j++]; return p ? pic(img(j + 1, p.b), 1128, 700, 24096, 14952, 1) : ''; }); }
  const nr = cells / 2; s = s.replace(/<hp:tbl (?:(?!<hp:tbl ).)*?\{\{ROWS\}\}/s, t => t.replace('rowCnt="1"', `rowCnt="${nr}"`).replace(/(<hp:sz [^>]*?height=")(\d+)/, (_, a, h) => a + h * nr)).replace('{{ROWS}}', () => rows).replace('{{MAP}}', () => mapPic);
  s = s.replace(/\{\{(\w+)\}\}/g, (_, k) => X(m[k]));
  z.file('Contents/section0.xml', s); z.file('Contents/content.hpf', hpf.replace('{{ITEMS}}', items.join(''))); z.remove('Contents/row.txt'); z.file('mimetype', 'application/hwp+zip', { compression: 'STORE' });
  return z.generateAsync({ type: 'blob', mimeType: 'application/hwp+zip', compression: 'DEFLATE' });
}
async function save() {
  try {
    const b = await hwpx(), a = document.createElement('a'), v = (S.f.addr || '').match(/\S+리/); a.href = URL.createObjectURL(b); a.download = `화재상황보고서_${(S.f.date || '').slice(2).replace(/-/g, '')}${v ? '_' + v[0] : ''}.hwpx`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4);
    const n = draw(); say('sst', n ? `받았습니다. 빈칸 ${n}개는 한글에서 채워 주세요` : '받았습니다');
  } catch (e) { console.error(e); say('sst', '파일을 만들지 못했습니다. 다시 눌러 주세요', 1); }
}

// ---------- 버튼 ----------
const go = v => { document.body.dataset.v = v; document.querySelectorAll('nav button').forEach(b => b.setAttribute('aria-pressed', b.dataset.go === v)); };
steps('ppl', PP, 'p'); steps('veh', VV, 'v'); $('add').innerHTML = OPT.map((o, i) => `<button type="button" data-add="${i}">+ ${o[1]}</button>`).join('');
$('unit').innerHTML = '<option value="">도착 순서대로 자동</option>' + ST.map(s => `<option value="${s.k}">${s.lb}</option>`).join('');
$('fill').onclick = read; $('find').onclick = lookup; $('save').onclick = save;
$('kf').onchange = e => { const f = e.target.files[0]; if (f) openChat(f); e.target.value = ''; };
$('pf').onchange = e => { addPics([...e.target.files]); e.target.value = ''; };
$('mf').onchange = async e => { const f = e.target.files[0]; if (!f) return; mapOwn = true; mseq++; setMap(await crop(f, MW, MH)); };
$('mk').onclick = () => { const m = make(), g = k => tm((S.a.find(a => a.x === k) || {}).t); S.f.sum = `${day(S.f.date)} ${m.t0}경 ${m.title.replace(/\s*(\S*)화재$/, (_, k) => (k ? ' ' + k + '에서' : '에서'))} 화재가 발생하여${firstArr() ? ` ${unit() ? unit().lb : '선착대'}가 ${tm(firstArr().t)} 도착,` : ''}${g('초진') ? ` ${g('초진')} 초진,` : ''}${g('완진') ? ` ${g('완진')} 완진한` : ' 진압한'} 사고임`; form(); };
let sure = 0; $('clr').onclick = e => { if (!sure) { sure = 1; e.target.textContent = '한 번 더 누르면 지워집니다'; setTimeout(() => { sure = 0; e.target.textContent = '모두 지우기'; }, 4000); return; } seq++; mseq++; S = fresh(); MSG = []; off.clear(); pics.forEach(p => URL.revokeObjectURL(p.u)); pics = []; mapOwn = false; buildings = []; $('chat').value = $('t9').value = ''; $('bpw').hidden = true; ['ast', 'wst', 'sst'].forEach(i => say(i, '')); setMap(null); showPics(); showMsgs(); form(); $('in').scrollTop = 0; };
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const D = b.dataset;
  if (D.go) go(D.go);
  if (D.s) { const [k, i, n] = D.s.split(','); S[k][i] = Math.max(0, S[k][i] + +n); draw(); }
  if (D.add) { S.a.push({ t: '', x: D.add === '1' ? `${town()} 남·여 의소대 크로샷 발송`.trim() : OPT[D.add][0] }); acts(); draw(); $('acts').lastElementChild.querySelector('input').focus(); }
  if (D.del) { S.a.splice(+D.del, 1); acts(); draw(); }
  if (D.ed) edOpen();
  if (D.pd) { URL.revokeObjectURL(pics[D.pd].u); pics.splice(+D.pd, 1); showPics(); draw(); }
  if (D.f) { go('in'); const t = $(D.f); t.scrollIntoView({ block: 'center' }); (D.f === 'acts' ? t.querySelector('.need') : D.f === 'pics' ? $('pf') : t.matches('input,select,textarea') ? t : t.querySelector('input'))?.focus(); }
});
$('in').addEventListener('input', e => { const t = e.target, D = t.dataset; if (F.includes(t.id)) S.f[t.id] = t.value; else if (D.n) { const [k, i] = D.n.split(','); S[k][i] = parseInt(t.value) || 0; } else if (D.a) { const [i, k] = D.a.split(','); S.a[i][k] = t.value; if (k === 't') t.classList.toggle('need', !tm(t.value)); } else return; draw(); });
$('in').addEventListener('change', async e => {
  const t = e.target, D = t.dataset;
  if (t.id === 't0' || t.id === 't9') { const v = tm(t.value); if (v) t.value = v; if (t.id === 't0' && v) { S.f.t0 = v; const o = S.a.find(a => /^신고접수/.test(a.x)); if (o) o.t = v; sortA(); acts(); } }
  if (['t0', 't9', 'date'].includes(t.id)) { showMsgs(); draw(); }
  if (['t0', 'date'].includes(t.id) && S.pos) { await weather(); form(); makeMap(); }
  if (D.m) { t.checked ? off.delete(+D.m) : off.add(+D.m); showMsgs(); }
  if (D.a?.endsWith(',t')) { const v = tm(t.value); if (v) S.a[+D.a.split(',')[0]].t = t.value = v; draw(); }
  if (t.id === 'bp' && t.value) { S.f.bld = S.bAuto = buildings[t.value].t; S.bOld = false; form(); }
  if (t.id === 'addr') { S.pos = null; S.f.road = S.f.km1 = S.f.km2 = ''; form(); lookup(); }
  if (t.id === 'unit' && S.pos) { freeMap(); try { await dists(); } catch (x) { say('ast', '도로거리를 받지 못했습니다', 1); } form(); makeMap(); }
  if (t.id === 'dir' && S.e.at) delete S.e.at.w;   // 풍향이 바뀌면 바람 표시도 그쪽으로
  if (['km1', 'km2', 'wind', 'dir'].includes(t.id)) makeMap();
  if (D.st) { try { await kakaoReady(); const g = await geo(t.value); if (g) { stn[D.st] = { x: +g.x, y: +g.y, a: g.address_name }; saveSt(); t.classList.remove('need'); if (S.pos) { await dists(); form(); makeMap(); } } else t.classList.add('need'); } catch (x) {} }
});
$('acts').addEventListener('focusout', e => { if (e.relatedTarget && $('acts').contains(e.relatedTarget)) return; setTimeout(() => { if ($('acts').contains(document.activeElement)) return; sortA(); acts(); draw(); }, 150); });

// ---------- 시작 ----------
(async () => {
  try { const d = JSON.parse(localStorage.getItem('report_draft') || 'null'); if (d?.v?.length === 7) d.v.splice(3, 0, 0, 0);   // 사다리, 굴절이 없던 때 적어 둔 것
    if (d?.f) S = { ...fresh(), ...d, p: PP.map((_, i) => d.p?.[i] || 0), v: VV.map((_, i) => d.v?.[i] || 0) }; } catch (e) {}
  form(); go('in'); showSt(); if (S.pos) { makeMap(); } stations().then(() => { if (S.pos && !mapB) makeMap(); }).catch(() => {});
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
  if (new URLSearchParams(location.search).get('shared')) {   // 카톡 공유 목록에서 이 앱을 골랐을 때
    history.replaceState(null, '', './'); const c = await caches.open('report-share'), im = [];
    for (const k of await c.keys()) { const r = await c.match(k), b = await r.blob(), n = decodeURIComponent(r.headers.get('X-Name') || ''); await c.delete(k); if (/^image\//.test(b.type)) im.push(b); else await openChat(new File([b], n)); }
    if (im.length) await addPics(im); else if (MSG.length && !tm(S.f.t0)) $('t0').focus();
  }
})();
