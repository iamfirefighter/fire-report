// 화재상황보고서 앱. 적은 내용과 사진은 이 기기 안에만 있음(주소, 위치, 신고 시각만 지도와 날씨를 찾을 때 씀)
const KAKAO_KEY = '2e312668c20f308bb346d95aba4d13ec';
const API = 'https://fire-report.misty-mode-cd77.workers.dev';                          // 거리, 기상, 건축물대장 서버(이 앱 전용 워커). 워커 이름이 다르면 여기만 바꾸기
const TILE = 'https://mxm4qpy3brd0bl1f.cx7.lambda-web.ap-northeast-2.on.aws/';          // 브이월드 위성사진 서버
// 소방서 목록 (n: 이름, sg: 시군, reg: 기상청 특보구역 번호. 둘로 나뉜 곳은 [기본, 다른 쪽, 다른 쪽인 읍면리], st: 센터들이고 첫 줄은 본서로 보는 센터, a: 이름으로 안 찾아지는 곳의 주소, tg: 본서 출동대가 지휘팀과 늘 같이 다님)
// hq(이름, 시군, 특보구역, [[센터, 0 안전센터 1 지역대, 경도, 위도], ...])
const hq = (n, sg, reg, L) => ({ n: n + '소방서', sg, reg, tg: 1, st: L.map(([k, z, x, y]) => k === '소방정' ? { k, n: '소방정대', lb: '소방정대', p: [x, y] } : { k, n: `${k}119${z ? '지역대' : '안전센터'}`, lb: k + (z ? '지역대' : '센터'), p: [x, y] }) });
const HQS = {
  geumsan: { n: '금산소방서', sg: '금산군', reg: 'L1030600', tg: 1, st: [
    { k: '금산', n: '금산소방서', lb: '금산센터', b: [127.480112, 36.099937] },
    { k: '추부', n: '추부119안전센터', lb: '추부센터', b: [127.468253, 36.193959] },
    { k: '복진', n: '복진119안전센터', lb: '복진센터', b: [127.368363, 36.143199] },
    { k: '제원', n: '제원119지역대', lb: '제원지역대', b: [127.548935, 36.112618], a: '충남 금산군 제원면 제원리 265-6' },
    { k: '남이', n: '남이119지역대', lb: '남이지역대', b: [127.437786, 36.05026], a: '충남 금산군 남이면 하금리 384-7' }
  ] },
  cheonandn: hq('천안동남', '천안시 동남구', 'L1030200', [['구성', 0, 127.164994, 36.799937], ['독립', 0, 127.230398, 36.781872], ['병천', 0, 127.300898, 36.764249], ['청당', 0, 127.156147, 36.785817], ['풍세', 0, 127.119765, 36.722543], ['성남', 1, 127.232435, 36.743522], ['북면', 1, 127.273263, 36.827469]]),
  cheonansb: hq('천안서북', '천안시 서북구', 'L1030200', [['차암', 0, 127.116122, 36.862579], ['성거', 0, 127.207872, 36.883291], ['서부', 0, 127.138785, 36.812270], ['두정', 0, 127.146280, 36.827842], ['성환', 0, 127.131170, 36.927661], ['쌍용', 0, 127.118316, 36.797597], ['입장', 0, 127.227266, 36.909037], ['직산', 0, 127.165678, 36.896530], ['불당', 0, 127.107730, 36.817826]]),
  gongju: hq('공주', '공주시', 'L1030300', [['웅진', 0, 127.107969, 36.459264], ['유구', 0, 126.945955, 36.539950], ['신관', 0, 127.129808, 36.474875], ['동학사', 0, 127.253993, 36.363735], ['계룡', 0, 127.141429, 36.361332], ['정안', 0, 127.122657, 36.608683], ['이인', 1, 127.061766, 36.363370], ['우성', 1, 127.049693, 36.470095], ['탄천', 1, 127.028632, 36.331126]]),
  boryeong: hq('보령', '보령시', ['L1031910', 'L1031920', /외연도리|녹도리|삽시도리|원산도리|효자도리/], [['명천', 0, 126.608391, 36.333380], ['신흑', 0, 126.514327, 36.316749], ['웅천', 0, 126.597142, 36.235155], ['오천', 0, 126.530361, 36.437152], ['주포', 0, 126.587586, 36.415287], ['청라', 1, 126.672729, 36.389907], ['천북', 1, 126.523895, 36.473888]]),
  asan: hq('아산', '아산시', 'L1030400', [['모종', 0, 127.025752, 36.786052], ['둔포', 0, 127.042773, 36.931269], ['신창', 0, 126.935350, 36.771128], ['인주', 0, 126.910010, 36.880494], ['배방', 0, 127.053887, 36.773869], ['탕정', 0, 127.060002, 36.798488], ['장재', 0, 127.090531, 36.789043], ['음봉', 1, 127.012735, 36.848763], ['선장', 1, 126.861271, 36.791261]]),
  seosan: hq('서산', '서산시', 'L1031300', [['예천', 0, 126.445340, 36.773095], ['대산', 0, 126.439536, 36.940861], ['동부', 0, 126.459621, 36.789909], ['해미', 0, 126.542802, 36.709807], ['부석', 0, 126.393684, 36.717494], ['성연', 0, 126.446922, 36.826014], ['음암', 1, 126.517786, 36.800703], ['운산', 1, 126.581690, 36.812562]]),
  nonsan: hq('논산', '논산시', 'L1030500', [['내동', 0, 127.100382, 36.178259], ['강경', 0, 127.018227, 36.157821], ['연무', 0, 127.128255, 36.126522], ['반월', 0, 127.084240, 36.204559], ['연산', 0, 127.182778, 36.212472], ['상월', 1, 127.139485, 36.298430], ['양촌', 1, 127.232507, 36.138230], ['벌곡', 1, 127.264862, 36.205983]]),
  gyeryong: hq('계룡', '계룡시', 'L1031700', [['엄사', 0, 127.233136, 36.274363], ['두마', 0, 127.274440, 36.261975]]),
  dangjin: hq('당진', '당진시', 'L1031200', [['당진', 0, 126.617936, 36.885648], ['석문', 0, 126.588749, 36.985204], ['합덕', 0, 126.766654, 36.812820], ['송악', 0, 126.768307, 36.960165], ['신평', 0, 126.777149, 36.881074], ['기지시', 0, 126.690828, 36.908494], ['소방정', 0, 126.746051, 36.985413], ['대호지', 1, 126.504431, 36.899308], ['순성', 1, 126.714024, 36.844455], ['면천', 1, 126.663838, 36.816445], ['송산', 1, 126.676467, 36.931457]]),
  buyeo: hq('부여', '부여군', 'L1030800', [['백제', 0, 126.882229, 36.275034], ['사비', 0, 126.926956, 36.285892], ['홍산', 0, 126.755400, 36.218228], ['임천', 0, 126.896509, 36.184163], ['외산', 0, 126.705834, 36.302018]]),
  seocheon: hq('서천', '서천군', 'L1031500', [['장항', 0, 126.683026, 36.013498], ['서천', 0, 126.688608, 36.076911], ['비인', 0, 126.605219, 36.138288], ['서면', 0, 126.531592, 36.163148], ['한산', 0, 126.806212, 36.083115], ['판교', 0, 126.689819, 36.157916]]),
  cheongyang: hq('청양', '청양군', 'L1030900', [['청양', 0, 126.792200, 36.451062], ['정산', 0, 126.947868, 36.416618], ['장평', 1, 126.892250, 36.344180], ['운곡', 1, 126.845940, 36.523385]]),
  hongseong: hq('홍성', '홍성군', ['L1032010', 'L1032020', /(은하|결성|서부|갈산|구항)면/], [['구룡', 0, 126.695920, 36.585101], ['옥암', 0, 126.657560, 36.588825], ['광천', 0, 126.622489, 36.514048], ['갈산', 0, 126.554205, 36.599920], ['내포', 0, 126.677099, 36.647365], ['장곡', 1, 126.695458, 36.500431], ['서부', 1, 126.515450, 36.584567]]),
  yesan: hq('예산', '예산군', 'L1031000', [['오가', 0, 126.801810, 36.686677], ['금오', 0, 126.827138, 36.678525], ['삽교', 0, 126.738360, 36.688980], ['덕산', 0, 126.673197, 36.704841], ['신양', 1, 126.869913, 36.603384]]),
  taean: hq('태안', '태안군', 'L1031100', [['태안', 0, 126.286116, 36.758023], ['안면', 0, 126.348105, 36.515897], ['원북', 0, 126.272391, 36.835651], ['근흥', 0, 126.147120, 36.682627], ['고남', 1, 126.407017, 36.424705], ['남면', 1, 126.297634, 36.671942], ['소원', 1, 126.195759, 36.760688]])
};
// 고른 소방서는 이 기기에 기억하고, 쓰던 내용과 센터 자리도 소방서마다 따로 둠. si: 시군, ct: 짧은 이름
let hqId = ''; try { hqId = localStorage.getItem('report_hq') || ''; } catch (e) {}
const HK = HQS[hqId] ? hqId : 'geumsan', HQ = HQS[HK], ST = HQ.st, SI = HQ.sg.split(' ')[0], CT = SI.slice(0, -1), KEY = k => k + (HK === 'geumsan' ? '' : '_' + HK);
let MAIN = ST[0].k; try { const k = localStorage.getItem(KEY('report_main')); if (ST.some(s => s.k === k)) MAIN = k; } catch (e) {}   // 직할 센터
const $ = i => document.getElementById(i), E = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const NEED = { no: '보고서 번호', law: '법정/비법정', date: '신고 날짜', t0: '신고 시각', calls: '신고 건수', kind: '사고 종류', addr: '주소', target: '대상', bld: '건물구조', own: '소유자', occ: '점유자', cause: '원인', sum: '사고개요', hurt: '인명피해', loss: '재산피해', sky: '날씨', temp: '기온', hum: '습도', wind: '풍속', dir: '풍향', alert: '기상특보', ins: '화재보험', press: '언론보도', fac: '소방시설', writer: '작성자', boss: '보고책임자' };
const F = [...Object.keys(NEED), 'road', 'km1', 'km2', 'unit', 'rdate', 'spot', 'to'];
const PP = ['소방', '의소대', '경찰', '한전', '산림재난대응단', '기타'], VV = ['지휘/조사', '펌프', '탱크', '사다리', '굴절', '구조', '구급', '경찰', '한전', '산불진화차', '화학', '제독'], VO = [0, 1, 2, 3, 4, 5, 6, 10, 11, 7, 8, 9];   // VO: 장비를 보여 주는 차례 (자리 번호는 쓰던 보고서 때문에 그대로 둠)
const p2 = n => String(n).padStart(2, '0');
const local = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
// 조치사항 기본 순서 [버튼 글자, 문구, 이미 있는지 찾는 말]. 새 보고서에 미리 적어 두고 시각만 넣음
const TPL = [
  ['신고접수', '신고접수 및 출동지령', /^신고접수/],
  ['상황전파', '유관기관 상황전파 및 현장대응단장 현장활동 안전유의 지시', /상황전파/],
  ['의소대 크로샷', '남·여 의소대 크로샷 발송', /크로샷/],
  ['선착대 도착', '선착대 현장 도착 / 지휘권 선언 및 현장안전점검관 지정', { test: x => /^(?!.*지휘 현장).* 현장 도착/.test(x) && !xk({ x }) && !isO(x) }],
  ['초진', '초진', /^초진/],
  ['완진', '완진', /^완진/],
  ['지휘팀 도착', HQ.n.slice(0, -3) + '지휘 현장 도착 / 지휘권 선언 및 현장안전점검관 재지정', /지휘 현장 도착/],
  ['비철', '잔화 정리 및 화재조사 후 비철', /비철/]
];
// 구조, 구급일 때 바뀌는 것 (S.ty: '' 화재, 'r' 구조, 'e' 구급)
const TPF = TPL.slice(), GO = ['병원이송완료', '병원이송완료', /병원\s*이송/], TPN = {
  r: { 4: ['구조완료', '구조대상자 구조완료', /구조\s*완료/], 5: GO, 7: ['귀소', '귀소 완료', /귀소/] },
  e: { 4: ['환자 접촉', '환자 접촉(의식·호흡·맥박 확인)', /환자 접촉/], 5: GO, 7: ['상황종료', '상황종료', /상황\s*종료/] }
}, tpl = k => TPN[k] || TPF;
// 구조, 구급은 지휘팀만 지휘권 선언을 적음
for (const k in TPN) { TPN[k][3] = [TPF[3][0], '선착대 현장 도착', TPF[3][2]]; TPN[k][6] = [TPF[6][0], TPF[6][1].replace(/재지정$/, '지정'), TPF[6][2]]; }
const KINDS = { '': ['창고화재', '주택화재', '공장화재', '차량화재', '비닐하우스화재', '산불', '기타화재'], r: ['교통사고', '산악사고', '수난사고', '승강기사고', '추락사고', '끼임사고', '기타 구조'], e: ['교통사고', '심정지', '추락사고', '낙상사고', '다수사상자 발생', '기타 구급'] };
const NONE = ['no', 'law', 'target', 'bld', 'own', 'occ', 'cause', 'loss', 'ins', 'fac'], TYN = { '': '화재', r: '구조', e: '구급' };
const NP = () => Array(8).fill('');   // 한 사람. 0 성명, 1 성별/나이, 2 거주지, 3 상태, 4 비고, 5 부상정도, 6 이송병원, 7 이송구급대
const fresh = () => ({ f: { date: local(new Date()), rdate: local(new Date()) + 'T' + p2(new Date().getHours()) + ':' + p2(new Date().getMinutes()), unit: '' }, p: PP.map(() => 0), v: VV.map(() => 0), a: TPF.map(q => ({ t: '', x: q[1] })), vic: [NP()], e: {}, pos: null });
let S = fresh(), pics = [], mapB = null, mapOwn = false;
// 1130, 11:30, 11.30, 11시30분, 오후 1시 5분, １１３０ 을 모두 읽음
const tm = s => {
  const t = String(s ?? '').normalize('NFKC').trim(), m = /^(\d{1,2})[:.;]?(\d{2})$/.exec(t) || /^(\d{1,2})\s*[:.;]\s*(\d{2})$/.exec(t); if (m) return +m[1] < 24 && +m[2] < 60 ? p2(+m[1]) + ':' + m[2] : '';
  const k = /^(오전|오후)?\s*(\d{1,2})\s*(?:시\s*(?:(\d{1,2})\s*분?)?|[:.]\s*(\d{2}))$/.exec(t); if (!k) return '';
  let h = +k[2]; const n = +(k[3] || k[4] || 0); if (k[1] && (h < 1 || h > 12) || h > 23 || n > 59) return ''; if (k[1] === '오후' && h < 12) h += 12; if (k[1] === '오전' && h === 12) h = 0; return p2(h) + ':' + p2(n);
};
const tBad = v => String(v ?? '').trim() && !tm(v), tMsg = L => L.length ? `${L.map(v => `"${v}"`).join(', ')} 시각을 읽지 못했습니다. 1130처럼 숫자 네 개로 치세요` : '';
// 날짜가 이상하면 알려만 줌 (막지 않음)
const dMsg = () => { const d = S.f.date, t = tm(S.f.t0), n = new Date(); if (!d) return ''; return d > local(n) ? '신고 날짜가 오늘보다 뒤입니다. 날짜를 확인해 주세요' : t && new Date(`${d}T${t}`) - n > 6e5 ? '신고 시각이 지금보다 뒤입니다. 어제 신고가 아닌지 확인해 주세요' : ''; };
const rMsg = () => { const d = S.f.date, t = tm(S.f.t0), r = S.f.rdate; return d && r && (t ? r < `${d}T${t}` : r.slice(0, 10) < d) ? '보고 일시가 신고보다 빠릅니다. 확인해 주세요' : ''; };
const tChk = () => { say('t0st', tMsg([S.f.t0].filter(tBad)) || dMsg(), 1); say('rdst', rMsg(), 1); say('tst', tMsg(S.a.map(a => a.t).filter(tBad)), 1); };
const mins = t => t ? +t.slice(0, 2) * 60 + +t.slice(3) : NaN;
const since = t => (mins(tm(t)) - mins(tm(S.f.t0)) + 1440) % 1440;           // 신고부터 몇 분 뒤인지 (자정 넘어도 맞음)
const sortA = () => { const L = S.a.filter(a => tm(a.t)), k = a => isNaN(since(a.t)) ? mins(tm(a.t)) : since(a.t); L.sort((a, b) => k(a) - k(b)); let n = 0; S.a = S.a.map(a => tm(a.t) ? L[n++] : a); command(); };   // 시각이 있는 줄끼리만 차례를 맞추고, 빈 줄은 제자리에 둠
const say = (id, t, bad) => { $(id).textContent = t; $(id).classList.toggle('bad', !!bad); };
const keep = () => { try { localStorage.setItem(KEY('report_draft'), JSON.stringify({ ...S })); } catch (e) {} };

const town = () => { const m = (S.f.addr || '').match(/(\S+[읍면동])(?= |$)/); return m ? m[1] : ''; };
// ---------- 카카오 주소, 거리, 건물, 기상 ----------
let kk;
const kakaoReady = () => kk || (kk = new Promise((ok, no) => {
  const s = document.createElement('script'); s.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${KAKAO_KEY}&autoload=false&libraries=services`;
  s.onload = () => window.kakao && kakao.maps ? kakao.maps.load(ok) : no(new Error('kakao')); s.onerror = () => no(new Error('kakao')); document.head.appendChild(s);
}).catch(e => { kk = null; throw e; }));
const geo = q => new Promise(r => new kakao.maps.services.Geocoder().addressSearch(q, (d, s) => r(s === 'OK' && d[0] || null)));
const near = (x, y) => new Promise(r => new kakao.maps.services.Geocoder().coord2Address(x, y, (d, s) => r(s === 'OK' && d[0] || null)));
const place = q => new Promise(r => new kakao.maps.services.Places().keywordSearch(q, (d, s) => r(s === 'OK' ? d : [])));
const get = async u => { const r = await fetch(u, { signal: AbortSignal.timeout(25000) }); const d = await r.json(); if (!r.ok || d.ok === false) throw new Error(d.error || r.status); return d; };
let stn = {}; try { stn = JSON.parse(localStorage.getItem(KEY('report_st')) || '{}'); } catch (e) {}
const saveSt = () => { try { localStorage.setItem(KEY('report_st'), JSON.stringify(stn)); } catch (e) {} };
async function stations() {
  await kakaoReady();
  // 직할은 소방서와 같은 자리(300m 안에서 가장 가까운)에 있는 센터. 못 찾으면 목록 첫 줄
  let hqp = null, mk = ''; try { mk = localStorage.getItem(KEY('report_main')) || ''; } catch (e) {}
  if (ST[0].p && (!mk || !stn[MAIN])) {
    hqp = (await place(HQ.n)).find(p => p.address_name.includes(SI) && p.place_name.replace(/\s/g, '').endsWith(HQ.n)) || null;
    const far = s => Math.hypot((s.p[0] - hqp.x) * 89, (s.p[1] - hqp.y) * 111), n = hqp && [...ST].sort((a, b) => far(a) - far(b))[0];
    if (n && far(n) < .3) { if (n.k !== MAIN) { delete stn[MAIN]; delete stn[n.k]; } MAIN = n.k; try { localStorage.setItem(KEY('report_main'), MAIN); } catch (e) {} }
  }
  await Promise.all(ST.filter(s => !stn[s.k]).map(async s => {
    if (s.p) { stn[s.k] = s.k === MAIN && hqp ? { x: +hqp.x, y: +hqp.y, a: hqp.road_address_name || hqp.address_name } : { x: s.p[0], y: s.p[1], a: s.n }; return; }
    const g = s.a && await geo(s.a); if (g) { stn[s.k] = { x: +g.x, y: +g.y, a: g.address_name }; return; }
    let p; for (const q of s.k === MAIN ? [s.n] : [CT + ' ' + s.n, HQ.n + ' ' + s.k, s.n, `${s.k}119안전센터`, `${s.k}119지역대`]) {
      const L = (await place(q)).filter(p => p.address_name.includes(HQ.sg) && p.place_name.replace(HQ.n, s.k === MAIN ? HQ.n : '').includes(s.k) && /소방서|119|안전센터|지역대/.test(p.place_name));
      if (p = L.find(q => q.place_name.replace(/\s/g, '').endsWith(s.n)) || L[0]) break;
    }
    if (p) stn[s.k] = { x: +p.x, y: +p.y, a: p.road_address_name || p.address_name, n: p.place_name }; else if (s.b) stn[s.k] = { x: s.b[0], y: s.b[1], a: s.n };   // 카카오에서 못 찾으면 적어 둔 자리
  }));
  saveSt();
}
const regOf = a => Array.isArray(HQ.reg) ? HQ.reg[HQ.reg[2].test(a || '') ? 1 : 0] : HQ.reg;
// 더 온 센터: 조치사항에 "추부대 현장 도착"처럼 선착대가 아닌 센터의 도착 줄이 있으면 더 온 것으로 봄
const xk = a => { const m = /^(\S+?)(?:출동)?대 현장 도착\s*$/.exec(a.x); return m && m[1] !== S.f.unit && ST.some(s => s.k === m[1]) ? m[1] : ''; };
// 다른 소방서, 중앙119구조본부처럼 밖에서 온 곳의 "○○ 현장 도착" 줄. 우리 선착대나 지휘팀 도착으로 보지 않음
const isO = x => { const m = /^(.+?) 현장 도착\s*$/.exec(x || ''); if (!m) return false; const q = m[1]; return Object.values(HQS).some(h => h !== HQ && q.startsWith(h.n)) || !(/^(선착대|지휘|출동대|소방대|○)/.test(q) || q.startsWith(HQ.n.slice(0, -3)) || ST.some(s => q.startsWith(s.k))); };
const extras = () => ST.filter(s => S.a.some(a => xk(a) === s.k)).sort((a, b) => (S.km?.[a.k] || 999) - (S.km?.[b.k] || 999));
const ukey = () => [unit()?.k || '', ...extras().map(s => s.k).sort()].join();
const firstArr = () => { const L = S.a.filter(a => /현장 도착/.test(a.x) && !xk(a) && !isO(a.x)); return L.find(a => !/지휘/.test(a.x.split(' 현장 도착')[0])) || null; };
const cmdArr = () => S.a.find(a => /지휘.* 현장 도착/.test(a.x) && !isO(a.x));
const unit = () => ST.find(s => s.k === S.f.unit) || (firstArr() && ST.find(s => firstArr().x.split(' 현장 도착')[0].includes(s.k))) || null;
let seq = 0, buildings = [];
let PK = [];   // 장소 이름으로 찾았을 때 고를 곳들
const isAddr = q => /([읍면동리가로길])\s*(산\s*)?\d/.test(q) || /[군읍면동리]$/.test(q);
async function places(q) {   // 관할 안에 있으면 관할 것만, 없으면 다른 지역까지
  const L = [...await place(`${CT} ${q}`), ...await place(q)].filter((p, i, a) => a.findIndex(x => x.place_name === p.place_name && x.address_name === p.address_name) === i);
  const N = L.filter(p => p.address_name.includes(HQ.sg)); return (N.length ? N : L).slice(0, 6);
}
// 새 주소를 찾기 전에는 앞 주소의 위치도, 거리, 건물이 보고서에 남지 않게 지움
function noPos() { S.pos = null; S.km = {}; S.kp = ''; S.f.road = S.f.km1 = S.f.km2 = ''; if (S.f.bld && S.f.bld === S.bAuto) { S.f.bld = S.bAuto = ''; buildings = []; $('bpw').hidden = true; } if (!mapOwn) { mseq++; setMap(null); } }
// 뒤에서 하고 있는 일. 한글 파일을 받을 때 끝나기를 기다림
const JOBS = new Map(), job = (n, p) => { const k = {}; JOBS.set(k, [n, p]); const z = () => JOBS.delete(k); p.then(z, z); return p; };
const lookup = pk => job('주소', lookup0(pk));
async function lookup0(pk) {
  if (!pk?.place_name) pk = null; const id = ++seq, q = (S.f.addr || '').trim(); $('pk').innerHTML = ''; if (!q) { say('ast', '주소를 먼저 넣어 주세요', 1); return; }
  say('ast', '주소를 찾는 중입니다'); const note = [];
  try { await stations(); } catch (e) { if (id === seq) say('ast', '카카오에 연결하지 못했습니다. 거리와 위치도는 직접 넣어 주세요', 1); return; }
  if (!pk && !isAddr(q)) {
    PK = await places(q); if (id !== seq) return; const same = PK.filter(p => p.place_name.replace(/\s/g, '') === q.replace(/\s/g, ''));
    if (PK.length === 1 || same.length === 1) pk = same[0] || PK[0];
    else if (PK.length) { noPos(); form(); $('pk').innerHTML = PK.map((p, i) => `<button type="button" data-pk="${i}"><b>${E(p.place_name)}</b><br>${E(p.address_name)}</button>`).join(''); say('ast', '여러 곳이 나왔습니다. 맞는 곳을 눌러 주세요'); draw(); return; }
  }
  const g = pk ? { ...(await geo(pk.address_name) || { address_name: pk.address_name }), x: pk.x, y: pk.y } : await geo(/충남|충청/.test(q) || SIDO.test(q) || q.includes(CT) ? q : `충남 ${HQ.sg} ${q}`); if (id !== seq) return;
  if (!g) { noPos(); form(); say('ast', '카카오에서 찾지 못했습니다. 지번이나 장소 이름을 확인해 주세요', 1); draw(); return; }
  const n = await near(g.x, g.y), strip = s => (s || '').replace(/^(충남|충청남도)\s*/, ''), J = g.address || n?.address, R = g.road_address || n?.road_address;
  if (id !== seq) return;
  S.pos = { x: +g.x, y: +g.y }; S.e = {}; S.f.addr = strip(J?.address_name || g.address_name); S.f.road = strip(pk ? pk.road_address_name : R?.address_name); if (pk) note.push(`찾은 곳: ${pk.place_name}`); if (!S.f.road) note.push('도로명 주소가 없는 곳입니다');
  S.a.forEach(a => { if (/의소대 크로샷/.test(a.x)) a.x = `${town()} 남·여 의소대 크로샷 발송`.trim(); });
  form(); say('ast', '거리, 기상, 건물을 찾는 중입니다');
  if (S.uAd !== S.f.addr) { S.uMan = false; S.uAd = S.f.addr; S.km = {}; S.kp = ''; }   // 새 주소면 다시 가까운 곳으로
  const r = await Promise.allSettled([dists(), weather(), building(J)]); if (id !== seq) return;
  if (r[0].status === 'rejected') note.push('도로거리를 받지 못했습니다. 거리를 직접 넣어 주세요');
  if (!S.uMan && byKm().length) { const x = ST.filter(s => !S.km[s.k]).map(s => s.k + '대'), n = byKm()[0]; note.push(`가장 가까운 곳: ${n.k}대 ${S.km[n.k].toFixed(1)}km${x.length ? `. ${x.join(', ')}는 거리를 못 구해 빼고 골랐습니다` : ''}`); }
  if (isV()) { /* 건물 안내 없음 */ } else if (r[2].status === 'rejected') note.push('건축물대장을 받지 못했습니다'); else if (!buildings.length && !S.ty) note.push('건축물대장에 없는 곳입니다(미등재 건물일 수 있음)');
  if (S.bOld && !isV()) note.push('주소가 바뀌었습니다. 직접 쓴 대상과 건물구조를 확인해 주세요');
  form(); await makeMap(); if (id !== seq) return;
  if (!mapB) note.push('위성사진을 받지 못했습니다. 위치도를 직접 넣어 주세요');
  say('ast', note.length ? note.join(' / ') : '다 찾았습니다. 보고서에서 확인해 주세요', note.some(x => /못했|못 구해|바뀌었/.test(x)));
}
// 다섯 곳의 도로거리를 모두 구해 가장 가까운 곳을 선착대로 고름. 손으로 고른 뒤(S.uMan)에는 바꾸지 않음
async function dists() {
  const key = [S.pos.x, S.pos.y].join(), id = seq;
  if (S.kp !== key) {
    const K = {}; await Promise.allSettled(ST.filter(s => stn[s.k]).map(async s => { const o = stn[s.k], r = await get(`${API}/route?origin=${o.x},${o.y}&destination=${key}`); K[s.k] = r.distance / 1000; }));
    if (id !== seq || !S.pos || [S.pos.x, S.pos.y].join() !== key) return; S.km = K; S.kp = Object.keys(K).length === ST.length ? key : '';
  }
  useKm(); if (!S.km[MAIN]) throw new Error('km');
}
const byKm = () => ST.filter(s => S.km?.[s.k]).sort((a, b) => S.km[a.k] - S.km[b.k]);
function useKm() {
  const L = byKm(), f = k => S.km?.[k] ? S.km[k].toFixed(1) : ''; if (!S.uMan) setUnit(L[0]?.k || '');
  const u = unit(); S.uk = ukey(); S.f.km1 = u ? f(u.k) : ''; S.f.km2 = f(MAIN);
}
function reUnit() { const k = ukey(); if (!S.pos || k === S.uk && S.f.unit) return; if (k.split(',')[0] !== (S.uk || '').split(',')[0] || !S.f.unit) useKm(); S.uk = k; freeMap(); form(); makeMap(); }
const DIR = ['북', '북동', '동', '남동', '남', '남서', '서', '북서'];
// 기상청 특보 서버가 가끔 답을 안 해서, 못 받으면 뒤에서 몇 번 더 물어보고 오는 대로 채움. 그 사이 직접 쓰면 그만둠
const AT = () => (S.f.date || '').replace(/-/g, '') + (tm(S.f.t0) || '').replace(':', ''), AW = [3, 8, 15, 20, 30, 30, 45, 60];
let aT = 0, aN = 0, wMsg = '';
const aSay = (t, bad) => say('wst', [wMsg, t].filter(Boolean).join(' / '), bad);
function alertAgain(n = 0) {
  clearTimeout(aT); const at = AT(), addr = S.f.addr, id = ++aN, live = () => id === aN && at === AT() && addr === S.f.addr, mine = () => S.f.alert || S.own?.alert;
  if (n >= AW.length) { S.wr = ''; aSay('기상특보를 받지 못했습니다. 기상청이 답하지 않습니다. 직접 적어 주세요', 1); return; }
  S.wr = at + addr; aSay('기상특보를 다시 찾는 중입니다. 다른 칸을 쓰고 계시면 저절로 채워집니다');
  aT = setTimeout(async () => {
    if (!live()) return; if (mine()) { S.wr = ''; aSay(''); return; }
    let d; try { d = await get(`${API}/alert?reg=${regOf(addr)}&at=${at}`); } catch (e) { if (live()) mine() ? (S.wr = '', aSay('')) : alertAgain(n + 1); return; }
    if (!live()) return; S.wr = ''; const now = d.list.join(', ') || '해당 없음'; if (mine()) { aSay(`직접 쓴 특보를 그대로 두었습니다. 기상청 자료는 ${now}입니다`); return; }
    S.f.alert = S.wAuto = $('alert').value = now; aSay(`기상특보: ${now}`); draw();
  }, AW[n] * 1000);
}
async function weather() {
  clearTimeout(aT); aN++; S.wr = '';
  const t = tm(S.f.t0); if (!S.pos) return; if (!t || !S.f.date) { say('wst', '신고 날짜와 시각을 넣으면 날씨를 찾습니다', 1); return; }
  const at = S.f.date.replace(/-/g, '') + t.replace(':', ''), own = S.f.alert && S.f.alert !== S.wAuto;   // own: 특보를 직접 쓴 경우
  if (!own) S.f.alert = ''; S.wAuto = '';
  const [w, a] = await Promise.allSettled([
    get(`${API}/weather?lat=${S.pos.y.toFixed(4)}&lng=${S.pos.x.toFixed(4)}&at=${at}`),
    (S.f.addr || '').includes(SI) ? get(`${API}/alert?reg=${regOf(S.f.addr)}&at=${at}`) : Promise.reject(new Error('out'))
  ]);
  if (at !== S.f.date.replace(/-/g, '') + tm(S.f.t0).replace(':', '')) return;   // 찾는 사이에 시각이 바뀌면 버림
  const was = S.f.dir, d = w.value || {}, bad = !!(w.reason || a.reason);
  Object.assign(S.f, { temp: d.temp ?? '', hum: d.hum ?? '', wind: d.wind ?? '', dir: d.dir != null ? DIR[Math.round(+d.dir / 45) % 8] : '', sky: +d.pty > 0 ? ([3, 7].includes(+d.pty) ? '눈' : '비') : ({ 1: '맑음', 3: '구름많음', 4: '흐림' })[d.sky] || '' });
  if (was !== S.f.dir && S.e.at) delete S.e.at.w;
  const now = a.value && (a.value.list.join(', ') || '해당 없음'); if (now && !own) S.f.alert = S.wAuto = now;
  wMsg = w.value ? '신고 시각의 기상청 관측값입니다' : w.reason.message === 'no_data' ? '기상청에 그 시각 날씨가 없습니다. 직접 넣어 주세요' : '날씨를 받지 못했습니다. 직접 넣어 주세요';
  aSay(now ? (own && now !== S.f.alert ? `직접 쓴 특보를 그대로 두었습니다. 기상청 자료는 ${now}입니다` : `기상특보: ${now}`) : a.reason.message === 'out' ? `기상특보를 ${SI} 밖이라 찾지 못했습니다. 직접 확인해 주세요` : own ? '직접 쓴 특보를 그대로 두었습니다' : '', bad);
  if (!now && !own && a.reason.message !== 'out') alertAgain();
}
// 층별 면적: "(지하1층 50㎡, 1층 80㎡, 2층 75.76㎡)". 면적이 같은 층이 이어지면 "3~15층 각 80㎡"로 줄임
function floorText(F) {
  const nm = n => n < 0 ? `지하${-n}층` : n >= 1000 ? '옥탑' : `${n}층`, G = [];
  for (const f of F || []) { const g = G[G.length - 1]; if (g && f.n < 1000 && f.a === g.a && f.n === g.z + 1 && (f.n < 0) === (g.z < 0)) g.z = f.n; else G.push({ s: f.n, z: f.n, a: f.a }); }
  return (F || []).length < 2 ? '' : `(${G.map(g => g.s === g.z ? `${nm(g.s)} ${g.a}㎡` : g.z - g.s === 1 ? `${nm(g.s)} ${g.a}㎡, ${nm(g.z)} ${g.a}㎡` : g.s < 0 ? `지하${-g.s}~${-g.z}층 각 ${g.a}㎡` : `${g.s}~${g.z}층 각 ${g.a}㎡`).join(', ')})`;
}
async function building(J) {
  if (S.ty) { buildings = []; $('bpw').hidden = true; return; }   // 구조, 구급 보고서에는 건물 칸이 없음
  if (S.f.bld && S.f.bld === S.bAuto && S.bLot !== S.f.addr) S.f.bld = '';   // 옛 주소의 대장에서 넣은 값은 지움
  const same = S.f.bld && S.f.bld === S.bAuto, was = S.bAuto; if (S.bLot !== S.f.addr) S.use = ''; S.bAuto = ''; S.bOld = !!(S.f.bld && S.bLot && S.bLot !== S.f.addr && S.f.bld !== '해당 없음'); S.bLot = S.f.addr;
  buildings = []; $('bpw').hidden = true; if (!J?.b_code || !J.main_address_no) return;
  const d = await get(`${API}/building?sigunguCd=${J.b_code.slice(0, 5)}&bjdongCd=${J.b_code.slice(5)}&bun=${J.main_address_no}&ji=${J.sub_address_no || 0}&platGbCd=${J.mountain_yn === 'Y' ? 1 : 0}`);
  buildings = d.items.map(b => ({ u: String(b.mainPurpsCdNm || ''), l: [b.bldNm, b.dongNm, b.mainPurpsCdNm, b.totArea + '㎡'].map(x => String(x ?? '').trim()).filter(Boolean).join(' / '), t: `${String(b.strctCdNm || '').trim() || '구조 미상'} 1동, 지상${b.grndFlrCnt || 1}층${+b.ugrndFlrCnt ? `/지하${b.ugrndFlrCnt}층` : ''}, 연면적 ${b.totArea}㎡${floorText(b.flr)}` }));
  $('bp').innerHTML = `<option value="">건물 ${buildings.length}개 중 불난 건물 고르기</option>` + buildings.map((b, i) => `<option value="${i}">${E(b.l)}</option>`).join('');
  if (buildings.length === 1) S.use = buildings[0].u;
  $('bpw').hidden = !buildings.length; if (buildings.length === 1 && (!S.f.bld || same)) S.f.bld = S.bAuto = buildings[0].t; else if (same) S.bAuto = was;
}

// ---------- 위치도 (브이월드 위성사진 위에 그림) ----------
let MW = 1446, MH = 692, mapT = 0, mapP = null;   // MH: 보고서에 남은 자리에 맞춘 그림 높이
// 2쪽이 넘치지 않게, 늘어난 줄만큼 빈 줄을 빼고 위치도 칸 높이를 줄임
function lay(m) {
  if (S.ty) { const p = plan(m); return { px: p.px, mw: p.pw }; }
  const ln = t => Math.ceil([...t].reduce((n, c) => n + (c.charCodeAt(0) > 255 ? 1 : .5), 0) / 38), L = [`  가. 인원: ${m.ppl}`, `  나. 장비: ${m.veh}`, ...m.acts.map(t => '    ' + t), `    화재보험: ${m.ins} / 언론보도: ${m.press}`, `    소방시설설치 및 작동유무: ${m.fac}`, `    기상: ${m.wx}`];
  const over = Math.max(0, L.reduce((n, t) => n + ln(t), 0) - 12), h = Math.max(12000, 23047 - Math.max(0, over - 1) * 1860); return { over, h, mw: 1446, px: Math.round(692 * h / 23047) };
}
const refit = () => { clearTimeout(mapT); mapT = 0; return makeMap(); };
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
const FIRE = [['M376 126c6 20 34 32 34 60a35 35 0 0 1-70 2c-1-16 8-25 11-37 8 5 10 11 11 18 11-11 16-25 14-43Z', '#f0160c'], ['M377 158c4 12 21 20 21 38a23 23 0 0 1-46 0c0-12 7-16 9-24 6 3 8 7 9 11 6-6 8-14 7-25Z', '#ff8a00'], ['M376 182c4 9 12 13 12 22a13 13 0 0 1-26 0c0-9 10-12 14-22Z', '#ffe45c']];
const flame = (g, x, y, k) => { g.save(); g.translate(x, y); g.scale(.62 * k, .62 * k); g.translate(-375, -178); g.lineJoin = 'round'; FIRE.forEach(([q, col], i) => { const h = new Path2D(q); if (!i) { g.strokeStyle = '#fff'; g.lineWidth = 9; g.stroke(h); } g.fillStyle = col; g.fill(h); }); g.restore(); };   // 불꽃 표시
// 구조(둥근 RESCUE 패치)와 구급(생명의 별) 표시. r: 흰 동그라미 반지름
const TC = { '': '255,70,30', r: '23,102,214', e: '18,146,74' }, HEL = ['M20 58c0-24 12-38 30-38s30 14 30 38z', 'M12 58c22-8 54-8 76 0 3 8-3 11-8 9-18-7-42-7-60 0-5 2-11-1-8-9z', 'M50 27l11 5v9c0 7-5 11-11 14-6-3-11-7-11-14v-9z', 'M26 70c2 10 9 16 24 16s22-6 24-16'];
function badge(g, x, y, r) {
  const c = `rgb(${TC[S.ty]})`, ci = (q, col) => { g.beginPath(); g.arc(50, 50, q, 0, 7); g.fillStyle = col; g.fill(); }, st = (d, col, w) => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.stroke(new Path2D(d)); };
  g.save(); g.translate(x, y); g.beginPath(); g.arc(0, 0, r, 0, 7); g.fillStyle = '#fff'; g.fill();
  if (S.ty === 'r') {
    g.scale(r / 56, r / 56); g.translate(-50, -50); ci(52, c); ci(27, '#fff'); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const arc = (t, z, R, a0, da, up) => { g.font = `900 ${z}px Arial,"Noto Sans KR",sans-serif`; [...t].forEach((h, i) => { const a = a0 + (i - (t.length - 1) / 2) * da; g.save(); g.translate(50 + Math.cos(a) * R, 50 + Math.sin(a) * R); g.rotate(a + (up ? 1 : -1) * Math.PI / 2); g.fillText(h, 0, 0); g.restore(); }); };
    arc('RESCUE', 20, 39.5, -Math.PI / 2, .41, true); arc('119', 16, 39.5, Math.PI / 2, -.25, false);
    g.translate(50, 50); g.scale(.5, .5); g.translate(-50, -53); HEL.slice(0, 3).forEach((d, i) => { g.fillStyle = i > 1 ? '#fff' : c; g.fill(new Path2D(d)); }); st(HEL[3], c, 5);
  } else {
    g.scale(r / 62, r / 62); g.translate(-50, -50); g.fillStyle = c; for (const a of [0, 60, 120]) { g.save(); g.translate(50, 50); g.rotate(a * Math.PI / 180); g.fillRect(-11.5, -45, 23, 90); g.restore(); }
    st('M50 19v63', '#fff', 4.5); st('M43 27c4-5 17-4 17 4 0 9-20 7-20 16 0 8 18 7 18 15 0 7-14 6-14 12 0 3 3 5 6 6', '#fff', 4.2); for (const [a, b, q] of [[50, 17, 4], [42, 28, 3.6]]) { g.beginPath(); g.arc(a, b, q, 0, 7); g.fillStyle = '#fff'; g.fill(); }
  }
  g.restore();
}
let mseq = 0, HIT = {}, LC = {};   // HIT: 끌 수 있는 것들의 자리, LC: 받아 둔 위성사진 (끄는 동안 다시 받지 않게)
async function layer(nm, key, w, h, paint) {
  if (LC[nm]?.key === key) return LC[nm];
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = '#33452f'; g.fillRect(0, 0, w, h);
  const o = { key, c, ok: await paint(g) }; if (o.ok >= .8) LC[nm] = o; return o;
}
let fr; const fonts = () => fr || (fr = Promise.race([Promise.all([500, 700, 900].map(w => document.fonts.load(w + ' 24px "Noto Sans KR"', HQ.n + ST.map(s => s.lb).join('') + '센터지역대 선착대지휘팀도로거리 동서남북풍 현장확대 위성영상브이월드 0123456789.km/s'))), new Promise(r => setTimeout(r, 2500))]).catch(() => {}));   // 글꼴을 받은 뒤에 그림
function makeMap(live) { return mapP = drawMap(live); }   // mapP: 맨 나중에 그리는 그림. 저장할 때 끝날 때까지 기다림
async function drawMap(live) {   // S.e: 손으로 고친 것 (at: 옮긴 자리, zm: 지도 배율, pan: 지도 옮김, iz: 확대 사진 배율)
  const FK = (1 + (S.e.fs || 0)) * (S.ty === 'r' ? 1.5 : S.ty ? 1.25 : 1), TK = TC[S.ty || ''];   // 불꽃 크기
  if (mapOwn) return; const id = ++mseq; if (!S.pos || !stn[MAIN]) { mapB = null; draw(); return; }
  const ed = S.e || (S.e = {}), at = ed.at || {}, hit = {}, u = unit(), fp = u && u.k !== MAIN && stn[u.k], XS = extras().filter(s => s.k !== MAIN && stn[s.k]), P = [S.pos, stn[MAIN], ...(fp ? [fp] : []), ...XS.map(s => stn[s.k])];
  const xs = P.map(p => gx(p.x, 0)), ys = P.map(p => gy(p.y, 0)), sx = Math.max(...xs) - Math.min(...xs), sy = Math.max(...ys) - Math.min(...ys);
  const zf = Math.min(17, Math.log2(Math.min((MW - 480) / Math.max(sx, 1e-9), Math.max(110, MH - (XS.length ? 160 : 230)) / Math.max(sy, 1e-9))) + (ed.zm || 0)), z = Math.min(17, Math.round(zf)), k = 2 ** (zf - z);
  const pan = ed.pan || [0, 0], cx = ((Math.max(...xs) + Math.min(...xs)) / 2 + pan[0]) * 2 ** z, cy = ((Math.max(...ys) + Math.min(...ys)) / 2 + pan[1]) * 2 ** z;
  const m = p => ({ x: MW / 2 + (gx(p.x, z) - cx) * k, y: MH / 2 + 10 + (gy(p.y, z) - cy) * k });
  const c = document.createElement('canvas'); c.width = MW; c.height = MH; const g = c.getContext('2d');
  const base = await layer('map', [cx, cy, z, k, MW, MH].join(), MW, MH, q => tiles(q, cx, cy - 10 / k, z, k, 0, 0, MW, MH, true)); if (id !== mseq) return;
  if (base.ok < .8) { mapB = null; draw(); edSay('위성사진을 받지 못했습니다. 처음대로를 눌러 주세요'); return; }
  await fonts(); if (id !== mseq) return;
  g.drawImage(base.c, 0, 0); mapV = { z, k };
  g.globalCompositeOperation = 'saturation'; g.fillStyle = 'rgba(128,128,128,.4)'; g.fillRect(0, 0, MW, MH); g.globalCompositeOperation = 'source-over'; g.fillStyle = 'rgba(6,12,28,.3)'; g.fillRect(0, 0, MW, MH);   // 지도를 차분하게 눌러 표시가 잘 보이게
  const YL = '#ffd23e', NV = 'rgba(13,26,54,.94)', FT = 'px "Noto Sans KR","Malgun Gothic",sans-serif';
  const put = (n, b) => { if (at[n]) b = [Math.max(0, Math.min(MW - b[2], at[n][0])), Math.max(0, Math.min(MH - b[3], at[n][1])), b[2], b[3]]; keepOut.push(b); return hit[n] = b; };
  const a = m(S.pos), s = m(stn[MAIN]), f = fp && m(fp), X2 = XS.map(e => ({ ...m(stn[e.k]), e })), R = 31 * FK;   // a: 불난 곳, s: 소방서, f: 센터
  // 점이 불 밖에 있으면 화살표는 점에서 바로 나감. 점이 불꽃에 붙거나 가려 화살표 자리가 없을 때만(q.t: 실제 자리와 거리) 이름표에서 시작해 이름표를 따라다님
  const G0 = R * 1.6 + 5, G1 = R * 1.12 + 4, NEAR = G1 + 62;
  for (const q of [s, ...(f ? [f] : []), ...X2]) { const L = Math.hypot(q.x - a.x, q.y - a.y); if (L < R + 26) q.t = [q.x, q.y, L, L > 1 ? (q.x - a.x) / L : .7, L > 1 ? (q.y - a.y) / L : .7]; }
  const line = q => Array.from({ length: 40 }, (_, i) => ({ x: a.x + (q.x - a.x) * i / 39, y: a.y + (q.y - a.y) * i / 39 })), pts = [s, ...(f ? [f] : []), ...X2].filter(q => !q.t).flatMap(line);
  const keepOut = [[a.x - R * 1.6, a.y - R * 1.6, R * 3.2, R * 3.2], [MW - 112, 0, 112, 116], [MW - 170, MH - 34, 170, 34]], over = (p, q) => p[0] < q[0] + q[2] && q[0] < p[0] + p[2] && p[1] < q[1] + q[3] && q[1] < p[1] + p[3];
  const cost = b => pts.filter(p => p.x > b[0] - 14 && p.x < b[0] + b[2] + 14 && p.y > b[1] - 14 && p.y < b[1] + b[3] + 14).length + keepOut.filter(o => over(o, b)).length * 100;
  const best = (n, L) => put(n, L.map(b => [cost(b), b]).sort((p, q) => p[0] - q[0])[0][1]);
  const sh = o => { g.shadowColor = o ? `rgba(0,8,25,${o})` : 'transparent'; g.shadowBlur = o ? 14 : 0; g.shadowOffsetY = o ? 4 : 0; };
  const wid = (t, z, w = 700) => { g.font = w + ' ' + z + FT; return g.measureText(t).width; };
  const text = (t, x, y, z, col, w = 700, al = 'left') => { g.font = w + ' ' + z + FT; g.fillStyle = col; g.textAlign = al; g.textBaseline = 'alphabetic'; g.fillText(t, x, y); };
  const box = (x, y, w, h, r, col) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = col; g.fill(); };
  const dot = (x, y, r, col, st, lw) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = col; g.fill(); if (st) { g.strokeStyle = st; g.lineWidth = lw; g.stroke(); } };
  // 센터에서 불난 곳으로 곧은 화살표
  const arrow = (q, tie) => {
    const L = Math.hypot(a.x - q.x, a.y - q.y), nr = tie || L < G0 + 70, gap = nr ? tie ? G1 : Math.max(R + 2, Math.min(G1, L - 50)) : G0; const ux = (a.x - q.x) / L, uy = (a.y - q.y) / L, T = [a.x - ux * gap, a.y - uy * gap];
    // 센터에서 가늘고 옅게 시작해 불난 곳으로 갈수록 굵고 붉어짐
    const w1 = X2.length ? 9 : 12, hl = Math.min(tie ? 27 : w1 * 3.1, (L - gap) * (L < NEAR ? .6 : .55)), hw = Math.min(w1 * 1.45, hl * .5), B = [T[0] - ux * hl * .85, T[1] - uy * hl * .85], G = g.createLinearGradient(q.x, q.y, ...T); G.addColorStop(0, nr ? '#ffb52e' : 'rgba(255,210,62,.35)'); G.addColorStop(nr ? .3 : .7, nr ? '#ff9a2c' : '#ffb52e'); G.addColorStop(1, '#ff5a2a');
    const shaft = e => { const p0 = (nr ? 2.5 : 1) + e, p1 = w1 / 2 + e; g.beginPath(); g.moveTo(q.x - uy * p0, q.y + ux * p0); g.lineTo(B[0] - uy * p1, B[1] + ux * p1); g.lineTo(B[0] + uy * p1, B[1] - ux * p1); g.lineTo(q.x + uy * p0, q.y - ux * p0); g.closePath(); g.fill(); };
    g.fillStyle = 'rgba(0,0,0,.4)'; shaft(1.5);
    g.beginPath(); g.moveTo(...T); g.lineTo(T[0] - ux * hl - uy * hw, T[1] - uy * hl + ux * hw); g.lineTo(...B); g.lineTo(T[0] - ux * hl + uy * hw, T[1] - uy * hl - ux * hw); g.closePath(); g.lineJoin = 'round'; g.lineWidth = 3; g.strokeStyle = 'rgba(0,0,0,.45)'; g.stroke(); g.fillStyle = G; g.fill(); shaft(0);
  };
  for (const q of [...X2, ...(f ? [f] : []), s]) if (!q.t) arrow(q);
  // 이름표 b 의 가장자리에서 불난 곳을 보는 자리와 거기까지의 거리. 이름표가 불에 너무 붙으면 화살표 자리(MINL)만큼 물러남
  const MINL = G1 + 40, edge = b => { const x = b[0] + b[2] / 2, y = b[1] + b[3] / 2, dx = a.x - x, dy = a.y - y, k = Math.min(1, b[2] / 2 / Math.max(Math.abs(dx), 1e-6), b[3] / 2 / Math.max(Math.abs(dy), 1e-6)); return { x: x + dx * k, y: y + dy * k, d: Math.hypot(dx, dy) * (1 - k) }; };
  const clampB = (x, y, w, h) => [Math.max(6, Math.min(MW - w - 6, x)), Math.max(6, Math.min(MH - h - 6, y)), w, h];
  const tied = (n, p, w, h) => {
    const t0 = Math.atan2(p.t[4], p.t[3]), C = [0, .35, -.35, .7, -.7, 1.1, -1.1, 1.6, -1.6, 2.2, -2.2, 3.1].flatMap((o, i) => [34, 14, 65].map((e, j) => {
      const ux = Math.cos(t0 + o), uy = Math.sin(t0 + o), d = NEAR + e + Math.min(w / 2 / Math.max(Math.abs(ux), 1e-6), h / 2 / Math.max(Math.abs(uy), 1e-6)), b = clampB(a.x + ux * d - w / 2, a.y + uy * d - h / 2, w, h), q = edge(b);
      return [cost(b) + i * 3 + j + (q.d < MINL ? 200 : 0) + line(q).filter(v => Object.values(hit).some(o => v.x > o[0] - 8 && v.x < o[0] + o[2] + 8 && v.y > o[1] - 8 && v.y < o[1] + o[3] + 8)).length * 5, b]; }));
    const b = put(n, C.sort((x, y) => x[0] - y[0])[0][1]);
    for (let i = 0; i < 60 && edge(b).d < MINL; i++) { const x = b[0] + w / 2 - a.x, y = b[1] + h / 2 - a.y, L = Math.hypot(x, y), [ux, uy] = L > 1 ? [x / L, y / L] : [p.t[3], p.t[4]], c = clampB(b[0] + ux * 5, b[1] + uy * 5, w, h); b[0] = c[0]; b[1] = c[1]; }
    const q = edge(b); pts.push(...line(q)); arrow(q, true); return b;
  };
  // 이름과 거리 카드. 더 온 센터가 있으면 모두 같은 크기의 한 줄, 없으면 선착대와 지휘팀을 두 줄로 크게
  const Z = X2.length ? 1.1 : 1.35;   // 한 줄 카드 크기
  const card = (n, p, t, role, v) => {
    const mini = !role || X2.length > 0, h = mini ? 44 * Z : v ? 84 : 54, kw = v ? wid(v, mini ? 22 * Z : 30, 900) + wid('km', mini ? 14 * Z : 17) + 5 : 0, w = mini ? wid(t, 21 * Z) + (v ? kw + 10 * Z : 0) + 30 * Z : Math.max(wid(t, 27), v ? wid(role, 17, 500) + 18 + kw : 0) + 40, cl = ([x, y]) => [Math.max(6, Math.min(MW - w - 6, x)), Math.max(6, Math.min(MH - h - 6, y)), w, h];
    const [x, y] = p.t ? tied(n, p, w, h) : best(n, [[p.x + 22, p.y - h / 2], [p.x - w - 22, p.y - h / 2], [p.x - w / 2, p.y + 22], [p.x - w / 2, p.y - h - 22], [p.x + 16, p.y + 16], [p.x - w - 16, p.y + 16], [p.x + 16, p.y - h - 16], [p.x - w - 16, p.y - h - 16], ...[34, 52, 72].flatMap(d => [[p.x + d, p.y - h / 2], [p.x + 10, p.y + d], [p.x - w - 10, p.y + d], [p.x + 10, p.y - h - d], [p.x - w - 10, p.y - h - d], [p.x - w - d, p.y - h / 2]])].map(cl));
    if (mini) {
      if (!p.t) dot(p.x, p.y, 9 * Z, YL, '#fff', 3 * Z); sh(.55); box(x, y, w, h, 12 * Z, NV); sh(0); box(x, y + 11 * Z, 4 * Z, h - 22 * Z, 2, YL); text(t, x + 15 * Z, y + 30 * Z, 21 * Z, '#fff');
      if (v) { text('km', x + w - 14 * Z, y + 30 * Z, 14 * Z, YL, 700, 'right'); text(v, x + w - 14 * Z - 4 - wid('km', 14 * Z), y + 30 * Z, 22 * Z, YL, 900, 'right'); } return;
    }
    if (!p.t) dot(p.x, p.y, 11, YL, '#fff', 4); sh(.55); box(x, y, w, h, 14, NV); sh(0); box(x, y + 14, 5, h - 28, 3, YL); text(t, x + 20, y + 36, 27, '#fff');
    if (v) { text(role, x + 20, y + 68, 17, '#b9c5de', 500); text('km', x + w - 20, y + 68, 17, YL, 700, 'right'); text(v, x + w - 25 - wid('km', 17), y + 68, 30, YL, 900, 'right'); }
  };
  if (!s.t) keepOut.push([s.x - 13, s.y - 13, 26, 26]); for (const q of X2) if (!q.t) keepOut.push([q.x - 13, q.y - 13, 26, 26]);
  if (f) { if (!f.t) keepOut.push([f.x - 13, f.y - 13, 26, 26]); card('f', f, u.lb, '선착대', S.f.km1); } card('s', s, HQ.n, f ? '지휘팀' : '', S.f.km2);
  for (const q of X2) card('x' + q.e.k, q, q.e.lb, '', S.km?.[q.e.k]?.toFixed(1));
  // 바람 표시는 불어오는 쪽에 놓음 (서풍은 서쪽, 북풍은 북쪽)
  const wt = `${S.f.dir}풍`, wv = `${S.f.wind || '-'}`, vw = wid(wv, 25) + 6 + wid('m/s', 16), tw = Math.max(wid(wt, 26, 900), vw), ww = 126 + tw, WH = 88;
  const LX = 20, RX = MW - ww - 20, TY = 20, BY = MH - WH - 20, CX = (MW - ww) / 2, CY = (MH - WH) / 2, xs2 = [0, -150, 150, -300, 300].map(d => CX + d), ys2 = [0, -90, 90, -180, 180].map(d => CY + d);
  const WP = { 북: xs2.map(x => [x, TY]), 남: xs2.map(x => [x, BY]), 서: ys2.map(y => [LX, y]), 동: ys2.map(y => [RX, y]), 북서: [[LX, TY], [LX + 130, TY], [LX, TY + 90]], 남서: [[LX, BY], [LX + 130, BY], [LX, BY - 90]], 북동: [[RX - 105, TY], [RX, 124], [RX - 230, TY]], 남동: [[RX, BY - 22], [RX - 180, BY], [RX, BY - 100]] };
  const wd = S.f.dir && best('w', (WP[S.f.dir] || WP.서).map(p => [...p, ww, WH]));
  // 확대 사진
  const IH = Math.min(260, Math.round(MH * .46)), IW = Math.round(IH * 350 / 260), ins = best('ins', [[MW - IW - 130, 20], [(MW - IW) / 2, 20], [20, 20], [MW - IW - 20, MH - IH - 40], [20, MH - IH - 20], [MW - IW - 20, 124]].map(p => [...p, IW, IH]));
  const izf = 18.68 + (ed.iz || 0), iz = Math.min(19, Math.ceil(izf)), near2 = await layer('ins', [S.pos.x, S.pos.y, izf, IH].join(), IW, IH, q => tiles(q, gx(S.pos.x, iz), gy(S.pos.y, iz), iz, 2 ** (izf - iz), 0, 0, IW, IH, false)); if (id !== mseq) return;
  sh(.6); box(ins[0], ins[1], IW, IH, 18, '#fff'); sh(0); g.save(); g.beginPath(); g.roundRect(ins[0] + 4, ins[1] + 4, IW - 8, IH - 8, 14); g.clip(); g.drawImage(near2.c, ins[0], ins[1]); g.restore();
  if (S.ty) badge(g, ins[0] + IW / 2, ins[1] + IH / 2, 28 * FK); else flame(g, ins[0] + IW / 2, ins[1] + IH / 2, FK); box(ins[0] + 14, ins[1] + 14, wid('현장 확대', 18) + 24, 32, 16, NV); text('현장 확대', ins[0] + 26, ins[1] + 37, 18, '#fff');
  // 주소 상자: 사고 난 곳 표시 바로 곁의 빈 자리에 놓음. 화재 빨강, 구조 파랑, 구급 초록
  const ad = String(S.f.addr || '').trim(); if (ad) {
    const az = Math.min(25, 25 * 520 / wid(ad, 25)), w = wid(ad, az) + 36, h = 46, r = R * 2 + 8, B = [[a.x - w / 2, a.y + r], [a.x - w / 2, a.y - r - h], [a.x + r, a.y - h / 2], [a.x - w - r, a.y - h / 2], [a.x + r * .7, a.y + r * .7], [a.x - w - r * .7, a.y + r * .7], [a.x + r * .7, a.y - r * .7 - h], [a.x - w - r * .7, a.y - r * .7 - h], ...[30, 60, 95].flatMap(d => [[a.x - w / 2, a.y + r + d], [a.x - w / 2, a.y - r - h - d], [a.x + r + d, a.y - h / 2], [a.x - w - r - d, a.y - h / 2], [a.x + r * .7 + d, a.y + r * .7 + d], [a.x - w - r * .7 - d, a.y + r * .7 + d], [a.x + r * .7 + d, a.y - r * .7 - h - d], [a.x - w - r * .7 - d, a.y - r * .7 - h - d]])];
    const [x, y] = best('ad', B.map(p => clampB(...p, w, h))), col = { r: '#1766d6', e: '#12924a' }[S.ty] || '#e5202b'; sh(.55); box(x, y, w, h, 12, col); sh(0); box(x, y + 11, 5, h - 22, 3, '#fff'); text(ad, x + 20, y + 32, az, '#fff');
  }
  // 불난 곳. 가까운 센터의 점은 불꽃을 가리지 않을 만큼 떨어졌으면 위에, 아니면 불꽃 밑에
  const nd = on => { for (const q of [...X2, ...(f ? [f] : []), s]) if (q.t && q.t[2] >= R * .9 === on) dot(q.t[0], q.t[1], 8.5, YL, '#fff', 3.5); };
  dot(a.x, a.y, R * 2, `rgba(${TK},${S.ty ? .28 : .18})`); dot(a.x, a.y, R * 1.5, `rgba(${TK},${S.ty ? .45 : .32})`); nd(false); sh(.6); dot(a.x, a.y, R, '#fff'); sh(0); if (S.ty) badge(g, a.x, a.y, R); else flame(g, a.x, a.y - 1, .82 * FK); nd(true);
  if (S.f.dir) {
    // 흰 바탕에 파란 동그라미. 화살촉만 바람이 부는 쪽으로 돌아감
    const [x, y] = wd, BL2 = '#1668d8', tx = x + 94 + tw / 2; sh(.45); box(x, y, ww, WH, 44, '#fff'); sh(0); dot(x + 44, y + 44, 34, BL2);
    g.save(); g.translate(x + 44, y + 44); g.rotate((DIR.indexOf(S.f.dir) * 45 + 90) * Math.PI / 180); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(21, 0); g.lineTo(-14, -17); g.lineTo(-6, 0); g.lineTo(-14, 17); g.closePath(); g.fill(); g.restore();
    text(wt, tx, y + 39, 26, '#0d1a36', 900, 'center'); text(wv, tx - vw / 2, y + 70, 25, BL2); text('m/s', tx + vw / 2, y + 70, 16, BL2, 700, 'right');
  }
  { const x = MW - 60, y = 62; sh(.45); dot(x, y, 40, NV); sh(0); g.beginPath(); g.moveTo(x, y - 10); g.lineTo(x + 11, y + 24); g.lineTo(x, y + 16); g.lineTo(x - 11, y + 24); g.closePath(); g.fillStyle = YL; g.fill(); text('북', x, y - 15, 17, '#fff', 900, 'center'); }
  g.shadowColor = '#000'; g.shadowBlur = 5; text('위성영상: 브이월드', MW - 10, MH - 12, 17, '#fff', 500, 'right'); g.shadowBlur = 0;
  HIT = hit; if (EC) { EC.getContext('2d').drawImage(c, 0, 0); if (live) return; }
  let blob = null; try { blob = await new Promise(r => c.toBlob(r, 'image/jpeg', .9)); } catch (e) {} if (id !== mseq) return;
  setMap(blob);
}
let mapU = ''; const setMap = b => { mapB = b; if (mapU) URL.revokeObjectURL(mapU); mapU = b ? URL.createObjectURL(b) : ''; draw(); };
// ---------- 위치도 고치기 ----------
let EC = null, mapV = null, PIN = null, DG = null, raf = 0;   // EC: 고치는 중인 그림판, PIN: 불난 곳을 옮기는 중
const NM = { s: '소방서 이름표', f: '센터 이름표', ins: '확대 사진', w: '바람', ad: '주소' };
const edSay = t => { $('edh').textContent = t; }, edTip = () => edSay('이름표, 바람, 확대 사진을 끌어서 옮기세요. 빈 곳을 끌면 지도가 움직입니다');
const edMode = () => { $('edb').hidden = !!PIN; $('edp').hidden = !PIN; EC.height = PIN && innerHeight > innerWidth ? 1500 : MH; };
const freeMap = () => { const a = S.e.at || {}; S.e.at = { ...(a.ins && { ins: a.ins }), ...(a.w && { w: a.w }) }; };   // 지도가 바뀌면 이름과 거리는 다시 자동 자리로
function edOpen() { const w = S.ty ? ['표시', '사고 난 곳'] : ['불꽃', '불난 곳']; $('ed').querySelector('[data-e=fin]').textContent = w[0] + ' 크게'; $('ed').querySelector('[data-e=fout]').textContent = w[0] + ' 작게'; $('ed').querySelector('[data-e=pin]').textContent = w[1] + ' 옮기기'; EC = $('edc'); EC.width = MW; EC.height = MH; PIN = null; edMode(); edTip(); $('ed').showModal(); makeMap(); }
$('ed').addEventListener('close', () => { EC = PIN = DG = null; makeMap(); });
async function drawPin() {   // 불난 곳 둘레를 크게 보여 줌
  const P = PIN, z = 19, PH = EC.height, X = gx(P.cx, z), Y = gy(P.cy, z), o = await layer('pin', [X, Y, MW, PH].join(), MW, PH, q => tiles(q, X, Y, z, 1, 0, 0, MW, PH, true)); if (P !== PIN || !EC || P.cx !== PIN.cx) return;
  const g = EC.getContext('2d'); g.drawImage(o.c, 0, 0); if (o.ok < .8) edSay('위성사진을 받지 못했습니다. 잠시 뒤 다시 해 주세요');
  const x = MW / 2 + gx(P.x, z) - X, y = PH / 2 + gy(P.y, z) - Y; g.strokeStyle = '#fff'; g.lineWidth = 12; g.strokeRect(x - 34, y - 34, 68, 68); g.strokeStyle = '#f00'; g.lineWidth = 7; g.strokeRect(x - 34, y - 34, 68, 68); g.fillStyle = '#f00'; g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill();
}
const edXY = e => { const b = EC.getBoundingClientRect(); return [(e.clientX - b.left) * MW / b.width, (e.clientY - b.top) * EC.height / b.height, MW / b.width]; };
$('edc').addEventListener('pointerdown', e => {
  if (DG) return; const [x, y] = edXY(e); let n = null, d0 = 45;
  if (!PIN) for (const k in HIT) { const b = HIT[k], d = Math.hypot(Math.max(b[0] - x, 0, x - b[0] - b[2]), Math.max(b[1] - y, 0, y - b[1] - b[3])); if (d < d0 || (d === d0 && k !== 'ins')) { d0 = d; n = k; } }
  DG = { n, x, y, o: n && HIT[n].slice(), id: e.pointerId, mv: 0 }; EC.setPointerCapture(e.pointerId); if (n) edSay((NM[n] || '센터 이름표') + ' 옮기는 중');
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
  if (k === 'fin' || k === 'fout') st('fs', k === 'fin' ? .25 : -.25, -.5, 1);
  if (k === 'pin') { PIN = { cx: S.pos.x, cy: S.pos.y, x: S.pos.x, y: S.pos.y }; edMode(); edSay((S.ty ? '사고 난 곳을' : '불난 건물을') + ' 누르세요. 끌면 지도가 움직입니다'); return drawPin(); }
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
async function addPics(files) {
  let bad = 0, n = 0, cut = 0; say('pst', '사진을 넣는 중입니다');
  for (const f of files) if (pics.length > 7) cut++; else try { const b = await crop(f, 1128, 700); if (!b) throw 0; pics.push({ b, u: URL.createObjectURL(b) }); n++; if (S.ty && pics.length + 1 > (+S.cl || 2)) S.cl = 3; } catch (e) { bad++; }
  showPics(); draw();
  say('pst', [bad ? `${bad}장은 열 수 없어 뺐습니다. 아이폰 사진(HEIC)이면 JPG로 바꿔서 넣어 주세요` : '', cut ? `사진은 8장까지 들어갑니다. ${cut}장은 넣지 않았습니다` : ''].filter(Boolean).join(' / ') || `${n}장을 넣었습니다`, bad || cut);
}
const cellUI = () => { const c = Math.min(3, +S.cl || 2); for (const b of $('cls').children) b.setAttribute('aria-pressed', +b.dataset.cl === c); say('clst', S.ty && pics.length > c - 1 ? `사진 ${pics.length}장 가운데 앞의 ${c - 1}장만 들어갑니다` : ''); };
const showPics = () => { cellUI(); $('pl').innerHTML = pics.map((p, i) => `<button type="button" data-pd="${i}">사진 ${i + 1} 빼기</button>`).join(''); keepPics(); };
// 사진은 이 기기 안에만 따로 적어 둠. 새로 열어도 남고, 모두 지우기를 누르면 같이 지워짐
const idb = f => new Promise((ok, no) => { const q = indexedDB.open('report_pics', 1); q.onupgradeneeded = () => q.result.createObjectStore('p'); q.onerror = no; q.onsuccess = () => { const d = q.result, t = d.transaction('p', 'readwrite'), r = f(t.objectStore('p')); t.oncomplete = () => { d.close(); ok(r.result); }; t.onerror = t.onabort = () => { d.close(); no(t.error); }; }; });
let picQ = Promise.resolve();
const keepPics = () => { S.pn = pics.length; S.mo = mapOwn ? 1 : 0; const v = { p: pics.map(p => p.b), m: mapOwn ? mapB : null }; picQ = picQ.then(() => idb(o => v.p.length || v.m ? o.put(v, KEY('report_pics')) : o.delete(KEY('report_pics')))).catch(() => {}); };
async function loadPics() {
  if (!S.pn && !S.mo) return; const S0 = S; let v = null; try { v = await idb(o => o.get(KEY('report_pics'))); } catch (e) {} if (S !== S0) return;
  if (v?.m && !mapOwn) { mapOwn = true; mseq++; setMap(v.m); } if (v?.p?.length && !pics.length) pics = v.p.map(b => ({ b, u: URL.createObjectURL(b) }));
  if (pics.length < (S.pn || 0) || S.mo && !mapOwn) say('pst', '넣었던 사진이 남아 있지 않습니다. 다시 넣어 주세요', 1); showPics(); draw();
}

// ---------- 보고서 글 ----------
const day = s => { if (!s) return ''; const d = new Date(s.slice(0, 10) + 'T00:00'); return `${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}.(${'일월화수목금토'[d.getDay()]})`; };
// 주소 맨 앞의 도 이름. 다른 도나 광역시면 그대로 두고, 충남이면 떼었다가 보고서에 한 번만 붙임
const SIDO = /^(서울|부산|대구|인천|광주|대전|울산|세종|경기|강원|충북|전북|전남|경북|경남|제주|충청북도|전라[남북]도|경상[남북]도)(특별시|광역시|특별자치시|특별자치도|도|시)?(?=\s)/;
const noCN = s => String(s || '').trim().replace(/^(충남|충청남도)\s*/, ''), withDo = s => SIDO.test(s) ? s : '충청남도 ' + s;
function make() {
  const f = S.f, t0 = tm(f.t0), [fin, done] = { r: [4], e: [7, 5] }[S.ty]?.map(i => [tpl(S.ty)[i][0], tm((S.a.find(a => tpl(S.ty)[i][2].test(a.x)) || {}).t)]).find(q => q[1]) || ['완진', S.ty ? '' : tm((S.a.find(a => a.x === '완진') || {}).t)], cnt = (L, a) => { const n = a.reduce((x, y) => x + y, 0); return [n, (L === VV ? VO.map(i => [L[i], i]) : L.map((k, i) => [k, i])).map(([k, i]) => a[i] ? `${k.replace('/', '·')} ${a[i]}` : '').filter(Boolean).join(', ')]; };
  const u = unit(), ca = cmdArr(), fa = firstArr() || (S.mg ? ca : null), mi = a => { const s = a ? since(a.t) : NaN; return isNaN(s) ? '' : `(${s}분)`; }, bare = noCN(f.addr);
  const lot = bare.match(/(\S+리\s*(?:산\s*)?\d+(?:-\d+)?)$/), P = cnt(PP, S.p), V = cnt(VV, S.v), acts = [];
  for (const a of S.a) { const s = `(${tm(a.t) || '  :  '}) ${a.x}`; if (a.x === '완진' && acts.length && / 초진$/.test(acts[acts.length - 1])) acts[acts.length - 1] += '     ' + s; else acts.push(s); }
  const tw = bare.match(/^(.*?[읍면동](?:\s\S+리)?)(?=\s|$)/);
  return {
    rdate: f.rdate ? `${day(f.rdate)} ${f.rdate.slice(11, 16)}` : '', writer: f.writer, boss: f.boss, t0, calls: f.calls, title: [tw && tw[1], f.kind, S.ty ? '' : `[${(f.date || f.rdate || '').slice(0, 4)}-제${f.no || '○○'}호 / ${f.law || '법정 OR 비법정'}]`].filter(Boolean).join(' '),
    when: `${day(f.date)} ${t0}(신고) ~ ${done ? `${done}(${fin})` : ''}`,
    first: [u || fa ? `선착대${u ? ' ' + u.lb : fa.x.split(' 현장 도착')[0].replace(/^선착대\s*/, '').replace(/^(?=.)/, ' ')} ${f.km1 ? f.km1 + 'km' : ''}${mi(fa)}` : '', ca || f.km2 ? `지휘팀 ${f.km2 ? f.km2 + 'km' : ''}${mi(ca)}` : ''].filter(Boolean).map(x => x.trim()).join(', '),
    place: (f.road ? `${withDo(noCN(f.road))}(${lot ? lot[1] : bare})` : bare ? withDo(bare) : '') + (S.ty && f.spot && bare ? ' ' + f.spot : ''),
    target: f.target, bld: f.bld, own: f.own, occ: f.occ, cause: f.cause, sum: f.sum, hurt: f.hurt, loss: f.loss, ppl: S.pu ? '조사 중' : `${P[0]}명${P[1] ? `(${P[1]})` : ''}`, veh: `${V[0]}대${V[1] ? `(${V[1]})` : ''}`,
    acts, ins: f.ins, press: f.press, fac: f.fac, wx: [f.sky, f.temp !== '' && f.temp != null ? f.temp + '℃' : '', f.hum ? f.hum + '%' : '', f.dir, f.wind !== '' && f.wind != null ? f.wind + '㎧' : '', '기상특보: ' + (f.alert || '')].filter(Boolean).join(' / ')
  };
}
// 사고개요 기본 문구. 화재마다 다른 말은 ○○으로 비워 둠
const BL = /○+|남\/여|듣고\/보고/g, isBL = (x, i, t) => x[0] !== '○' || !/[가-힣]/.test(t[i - 1] || ''), blanks = t => [...t.matchAll(BL)].filter(m => isBL(m[0], m.index, t));   // 김○○처럼 글자 바로 뒤의 ○는 가린 이름이라 빈칸으로 안 봄
const BODY = `- 최초 신고자 ○○○(남/여, ○○년생)은 ○○에서 ○○ 중 ○○을 듣고/보고 밖으로 나와 확인한바, ○○에서 불꽃과 연기를 목격하여 119에 신고하였으며, 소화기 ○개를 사용하여 초기 진화를 시도하였다고 진술함.
- 선착대(○○출동대) 현장 도착 당시 ○○에서 화재가 발생한 상황으로 건물 내 인명피해 여부를 확인하고 주수 및 연소 확대 방지 활동을 실시함.`;
const BODN = { r: `- 신고자 ○○○은 ○○에서 ○○ 중 ○○ 상황을 발견하여 119에 신고함.
- 선착대(○○출동대) 현장 도착 당시 구조대상자 ○명이 ○○ 상태인 것을 확인하고 안전조치 후 구조함.`, e: `- 신고자 ○○○은 ○○에서 ○○ 중 ○○ 상황을 발견하여 119에 신고함.
- 선착대(○○출동대) 현장 도착 당시 환자 ○명이 ○○ 상태인 것을 확인하고 응급처치 후 ○○병원으로 이송함.` };
const body = k => BODN[k] || BODY, unn = t => t.replace(/선착대\([^)]*\)/, '선착대()').replace('차량 내 인명피해', '건물 내 인명피해');
// 화재, 구조, 구급 바꾸기. 손으로 고친 줄과 글은 그대로 두고, 기본으로 들어 있던 것만 바꿈
// 인적사항 칸 [자리, 이름, 보기]
const VCS = { r: [[0, '성명', '김○○'], [1, '성별/나이', '남/45세'], [2, '거주지', '금산읍'], [3, '현재상태', '양호'], [7, '이송구급대', ''], [4, '비고', '가족 인계']], e: [[0, '성명', '김○○'], [1, '성별/나이', '여/72세'], [5, '부상정도', '의식 있음'], [6, '이송병원', '○○병원'], [7, '이송구급대', '추부구급대'], [4, '비고', '']] }, VC = () => VCS[S.ty] || VCS.r, vicR = () => S.vic.map(r => VC().map(q => r[q[0]] || '')), vicT = () => (S.ty === 'e' ? '환자' : '구조대상자') + ' 인적사항';
// 인적사항을 보고서에서 뺌 (구조, 구급에서 체크를 끈 경우)
const noV = () => !!(S.ty && S.vn);
const showVic = () => $('vic').innerHTML = S.vic.map((r, i) => `<div class="vp"><b>${i + 1}</b><div class="g">${VC().map(([j, n, h]) => `<label>${n}<input data-vc="${i},${j}" value="${E(r[j])}" class="${j || r[0] ? '' : 'need'}" placeholder="${h}" autocomplete="off"></label>`).join('')}${S.vic.length > 1 ? `<button type="button" data-vd="${i}" aria-label="${i + 1}번 지우기">✕ 지우기</button>` : ''}</div></div>`).join('');
const vicOn = () => { $('von').checked = !S.vn; $('vbox').hidden = !!S.vn; };
const tyUI = () => { for (const i of [3, 4, 5, 6, 7]) TPL[i] = tpl(S.ty)[i]; $('kindS').innerHTML = '<option value="">고르기' + KINDS[S.ty || ''].map(k => `<option>${k}`).join('') + '<option value="*">직접 쓰기'; $('kind').placeholder = S.ty ? '예: 고립사고' : '예: 축사화재'; document.body.dataset.ty = S.ty || ''; $('h2t').textContent = S.ty ? '사고개요' : '대상과 피해'; $('vch').textContent = vicT(); vicOn(); cellUI(); showVic(); for (const b of $('tys').children) b.setAttribute('aria-pressed', b.dataset.ty === (S.ty || '')); };
function cmdTxt() {   // 종류에 맞게 도착 줄 끝의 지휘권 문구를 넣고 뺌
  S.cut = 0;
  const re = / \/ 지휘권 선언 및 현장안전점검관 (재)?지정$/;
  if (S.ty) { for (const a of S.a) if (/ 현장 도착 /.test(a.x)) a.x = /지휘 현장 도착/.test(a.x) ? a.x.replace(/점검관 재지정$/, '점검관 지정') : a.x.replace(re, ''); return; }
  const l = firstArr(), c = cmdArr(); if (!l) return;
  if (/ 현장 도착$/.test(l.x)) l.x += ' / 지휘권 선언 및 현장안전점검관 지정'; if (c) c.x = c.x.replace(/점검관 지정$/, '점검관 재지정'); command();
}
function setTy(k) {
  const o = S.ty || ''; if (k === o) return; const free = (a, t) => a.x === t && !tm(a.t);
  if (KINDS[o].includes(S.f.kind) && !S.own?.kind) S.f.kind = '';
  if (unn(S.f.sum || '') === unn(body(o))) { S.f.sum = ''; delete S.sl; }
  S.ty = k; forest();
  const T = tpl(o), N = tpl(k), D = { '': [4, 5], r: [4], e: [4, 5] }, at = S.a.findIndex(a => free(a, T[4][1]) || free(a, T[5][1]));
  if (at >= 0) { S.a = S.a.filter(a => !free(a, T[4][1]) && !free(a, T[5][1])); S.a.splice(at, 0, ...D[k].filter(i => !S.a.some(a => N[i][2].test(a.x))).map(i => ({ t: '', x: N[i][1] }))); }
  const z = S.a.find(a => free(a, T[7][1])); if (z) z.x = N[7][1];
  if (!o || !k) {   // 화재와 구조/구급 사이
    if (k) S.a = S.a.filter(a => tm(a.t) || !/남·여 의소대 크로샷 발송$/.test(a.x));
    else { const j = S.a.findIndex(a => TPF[1][2].test(a.x)); if (j >= 0 && !S.a.some(a => TPF[2][2].test(a.x))) S.a.splice(j + 1, 0, { t: '', x: `${town()} ${TPF[2][1]}`.trim() }); }
  }
  cmdTxt(); tyUI(); form(); if (S.pos) makeMap();
}
// 선착대 이름만 따라 바뀌고, 손으로 고친 말은 그대로 둠
function syncSum() {
  const u = unit(); let t = S.f.sum || '';
  if (typeof S.sl === 'string') { t = t.replace(S.sl + '\n', ''); S.sl = 1; }   // 앞 판에서 넣던 첫 줄은 뺌
  if (!t && !S.sl) { t = body(S.ty); S.sl = 1; S.sv = 0; }
  if (!S.ty && !!S.sv !== isV()) { S.sv = isV() ? 1 : 0; const w = ['건물 내 인명피해', '차량 내 인명피해']; t = t.replace(w[1 - S.sv], w[S.sv]); }   // 차량화재로 바꾸거나 되돌릴 때만 바꿈. 그 뒤 손으로 고친 말은 그대로 둠
  t = t.replace(new RegExp(`선착대\\((?:○○|${ST.map(s => s.k).join('|')})(?:출동)?대\\)`), `선착대(${u ? u.k : '○○'}출동대)`);
  if (t !== S.f.sum) { S.f.sum = t; if ($('sum') !== document.activeElement) $('sum').value = t; }
}
// 차량화재는 건축물대장(건물구조) 칸과 줄이 없음. 찾은 값은 지우지 않고 감춰 두어 다른 종류로 바꾸면 다시 나옴
const isV = () => !S.ty && S.f.kind === '차량화재';
const NOT = [...NONE, 'calls', 'hurt', 'press', 'sky', 'temp', 'hum', 'wind', 'dir', 'alert'];   // 구조, 구급 서식에는 없는 칸
// 소유자, 점유자: 체크한 것만 보고서에 넣음 (처음에는 둘 다 뺌). 빼면 뒤의 가나다를 당김
const OW = ['own', 'occ'], onW = k => !!S.ow?.[k], ga = () => { const L = [...OW.filter(onW), 'cause', 'sum']; return k => '라마바사'[L.indexOf(k)]; };
const owUI = () => { for (const k of OW) { document.querySelector(`[data-on=${k}]`).checked = onW(k); $(k).classList.toggle('dim', !onW(k)); } };
const empty = k => !(k === 'bld' && isV()) && !(OW.includes(k) && !onW(k)) && !(S.ty && NOT.includes(k)) && (S.f[k] == null || S.f[k] === '' || k === 'sum' && blanks(S.f.sum).length > 0);
const missing = () => Object.keys(NEED).filter(empty);

// ---------- 화면 ----------
const steps = (id, L, k) => $(id).innerHTML = L.map((n, i) => `<div><span>${n}</span><div class="step"><button type="button" data-s="${k},${i},-1" aria-label="${n} 줄이기">−</button><input id="${k}${i}" data-n="${k},${i}" inputmode="numeric" aria-label="${n}"><button type="button" data-s="${k},${i},1" aria-label="${n} 늘리기">+</button></div></div>`).join('');
// 화재: 선착대가 먼저면 선착대 지정, 지휘팀 재지정. 지휘팀이 먼저면 지휘팀 지정으로 끝이고 뒤에 온 선착대는 도착만 적음
const CMX = / \/ 지휘권 선언 및 현장안전점검관 (재)?지정$/;
function command() {
  const l = firstArr(), c = cmdArr(); if (S.ty || !l || !c || !tm(l.t) || !tm(c.t)) return;
  if (S.a.indexOf(c) < S.a.indexOf(l)) { c.x = c.x.replace(/점검관 재지정$/, '점검관 지정'); if (CMX.test(l.x)) { l.x = l.x.replace(CMX, ''); S.cut = 1; } }
  else { if (S.cut && / 현장 도착$/.test(l.x)) l.x += ' / 지휘권 선언 및 현장안전점검관 지정'; S.cut = 0; l.x = l.x.replace(/점검관 재지정$/, '점검관 지정'); c.x = c.x.replace(/점검관 지정$/, '점검관 재지정'); }
}
// 사고 종류가 산불이면 산림재난대응단 줄을 넣고, 다른 것으로 바꾸면 시각이나 글을 안 고친 줄만 뺌
const FT = (SI.endsWith('군') ? '군청' : '시청') + ' 산림재난대응단 출동요청', isF = () => /산불/.test(S.f.kind || '');
function addForest() { if (S.a.some(a => /산림재난대응단/.test(a.x))) return; const i = S.a.findLastIndex(a => TPL[0][2].test(a.x) || TPL[1][2].test(a.x)); S.a.splice(i + 1, 0, { t: '', x: FT }); }
function forest() { const f = isF(); if (f === !!S.fo) return; S.fo = f; if (f) addForest(); else S.a = S.a.filter(a => a.x !== FT || tm(a.t)); acts(); }
// 선착대를 고르면 도착 줄의 이름도 바뀜
// 금산은 지휘팀과 늘 같이 다녀서, 선착대가 금산이면 선착대 도착 줄 없이 지휘 도착 줄 하나만 그 자리에 둠. 다른 곳으로 바꾸면 되돌림
function merge(on) {
  const c = cmdArr(), i = S.a.findIndex(a => TPL[3][2].test(a.x)), a = S.a[i];
  if (on) {
    if (!a || !/대 현장 도착( \/ 지휘권 선언 및 현장안전점검관 (재)?지정)?$/.test(a.x) || (tm(a.t) && c && tm(c.t) && a.t !== c.t)) return;   // 손으로 고친 줄이나 시각이 서로 다른 줄은 지우지 않음
    S.a[i] = { t: tm(a.t) ? a.t : c?.t || '', x: (c?.x || TPL[6][1]).replace(/재지정$/, '지정') }; S.a = S.a.filter(q => q !== c); S.mg = 1;
  } else if (S.mg) {
    S.mg = 0; if (a) return; const n = c ? S.a.indexOf(c) : S.a.length, x = TPL[3][1].replace(/^선착대/, S.f.unit ? S.f.unit + '출동대' : '선착대'); S.a.splice(n, 0, { t: '', x });
    if (c) { if (!S.ty) c.x = c.x.replace(/점검관 지정$/, '점검관 재지정'); if (!tm(c.t)) { S.a = S.a.filter(q => q !== c); const e = S.a.findLastIndex(q => TPL[4][2].test(q.x) || TPL[5][2].test(q.x)); S.a.splice(e < 0 ? n + 1 : e + 1, 0, c); } }
  }
}
// 다른 곳: 조치사항에 도착 줄만 넣음 (거리와 위치도에는 안 들어감)
const isArr = a => xk(a) || isO(a.x) || TPL[3][2].test(a.x) || (S.mg && a === cmdArr());
const afterArr = () => { const i = S.a.findLastIndex(isArr); return i < 0 ? S.a.length : i + 1; };
function showOt() {
  const b = (x, t) => `<button type="button" data-ot="${x}" aria-pressed="${S.a.some(a => a.x === x + ' 현장 도착')}">${t}</button>`;
  $('otl').innerHTML = b('중앙119구조본부', '중앙119구조본부') + Object.values(HQS).filter(h => h !== HQ).sort((a, b) => a.n.localeCompare(b.n, 'ko')).map(h => b(h.n + ' 출동대', h.n.slice(0, -3))).join('');
  $('ott').value = ''; $('otd').showModal();
}
function addOt(q) {
  q = q.replace(/\s+/g, ' ').replace(/\s*현장\s*도착\s*$/, '').trim(); if (!q) return $('ott').focus();
  const x = q + ' 현장 도착'; let n = S.a.findIndex(a => a.x === x); if (n < 0) { n = afterArr(); S.a.splice(n, 0, { t: '', x }); }
  $('otd').close(); acts(); draw(); reUnit(); $('acts').children[n].querySelector('input').focus();
}
function setUnit(k) { if (k) S.a = S.a.filter(a => xk(a) !== k); const a = S.a.find(a => TPL[3][2].test(a.x)); S.f.unit = k; if (a && k) a.x = a.x.replace(/^.*?(?= 현장 도착)/, k + '출동대'); merge(!!HQ.tg && k === MAIN); }
function showQk() {
  const u = unit()?.k, L = byKm(); $('uns').innerHTML = [...L, ...ST.filter(s => !L.includes(s))].map(s => `<button type="button" data-un="${s.k}" aria-pressed="${s.k === u}">${s.k}대${S.km?.[s.k] ? `<small>${S.km[s.k].toFixed(1)}km</small>` : ''}</button>`).join('');
  const X = extras().map(s => s.k), R = [...L, ...ST.filter(s => !L.includes(s))].filter(s => s.k !== u && (!HQ.tg || s.k !== MAIN || X.includes(MAIN)));   // 금산은 지휘팀과 늘 같이 다녀서 버튼에서 뺌 (이미 적힌 줄이 있으면 지울 수 있게 보임)
  $('xns').innerHTML = R.map(s => `<button type="button" data-xn="${s.k}" aria-pressed="${X.includes(s.k)}">${X.includes(s.k) ? '' : '+ '}${s.k}대</button>`).join('') + (X.length < R.length ? '<button type="button" data-xn="*">모두</button>' : '') + '<button type="button" data-oa="">+ 다른 곳</button>';
  $('add').innerHTML = TPL.map((q, i) => S.a.some(a => q[2].test(a.x)) || (i === 3 && S.mg && cmdArr()) ? '' : `<button type="button" data-q="${i}">+ ${q[0]}</button>`).join('') + (isF() && !S.a.some(a => /산림재난대응단/.test(a.x)) ? '<button type="button" data-q="forest">+ 산림재난대응단</button>' : '') + '<button type="button" data-q="new">+ 줄 추가</button>';
}
const acts = () => { $('acts').innerHTML = S.a.map((a, i) => `<div class="act"><input data-a="${i},t" value="${E(a.t)}" class="${tm(a.t) ? '' : 'need'}" placeholder="시각" inputmode="numeric" aria-label="시각"><textarea rows="1" data-a="${i},x" aria-label="내용">${E(a.x)}</textarea><button type="button" data-del="${i}" aria-label="줄 지우기">✕</button></div>`).join(''); tChk(); showQk(); };
// 법정/비법정: 화재발생대상 분류표에서 건축물대장 용도나 사고 종류로 찾아 골라 둠. 못 찾으면 비워 두고, 손으로 바꾼 것은 그대로 둠
const LAW = [['위험물', '위험물,가스제조소등'], ['공동주택', '공동주택'], ['판매시설', '판매시설'], ['업무시설', '업무시설'], ['운수시설', '운수시설'], ['장례', '장례식장'], ['발전시설', '발전시설'], ['종교시설', '종교시설'], ['의료시설', '의료시설'], ['위락시설', '위락시설'], ['숙박시설', '숙박시설'], ['교정', '교정 및 군사시설'], ['공장', '공장시설'], ['교육연구', '교육연구시설'], ['창고', '창고시설'], ['동물및식물', '동물 및 식물관련시설'], ['분뇨', '분뇨 및 쓰레기 처리시설'], ['근린생활', '근린생활시설'], ['운동시설', '운동시설'], ['문화재', '문화재'], ['관광휴게', '관광 휴게시설'], ['자동차관련', '항공기 및 자동차 관련시설'], ['문화및집회', '문화 및 집회시설'], ['수련시설', '수련시설'], ['노유자', '노유자시설'], ['묘지', '묘지 관련시설']];
function lawOf() {
  const k = (S.f.kind || '').replace(/\s/g, ''), u = (S.use || '').replace(/[^가-힣0-9]/g, '');
  if (/산불|들불|임야화재/.test(k) || /^(차량|자동차|승용차|화물차|트럭|버스|오토바이|농기계|농업기계|경운기|트랙터|건설기계|굴삭기|굴착기|지게차|철도차량|선박|항공기|도로|야외|쓰레기)화재$/.test(k)) return ['비법정', `사고 종류가 ${S.f.kind}라서`.replace(/불라서$/, '불이라서')];
  if (/^단독주택/.test(u)) return ['비법정', '건축물대장 용도가 단독주택이라서'];
  const m = u && LAW.find(q => u.includes(q[0])); return m ? ['법정', `건축물대장 용도가 ${m[1]}${(m[1].charCodeAt(m[1].length - 1) - 44032) % 28 ? '이' : ''}라서`] : null;
}
function autoLaw() {
  const a = lawOf(), man = S.f.law && S.f.law !== S.lawA;
  if (!man) S.f.law = $('law').value = a ? a[0] : ''; S.lawA = a ? a[0] : '';
  $('lawwhy').textContent = !a ? (S.f.law ? '' : '용도를 알 수 없으면 직접 골라 주세요') : S.f.law === a[0] ? `${a[1]} ${a[0]}으로 골랐습니다. 다르면 바꿔 주세요` : `${a[1]} 분류표로는 ${a[0]}입니다`;
}
// 목록에서 고르거나, "직접 쓰기"를 고르면 쓰는 칸이 나옴 (S.own). 목록에 없는 자동 값은 목록에 잠깐 끼워 보여 줌
function syncOwn() {
  for (const e of document.querySelectorAll('[data-own]')) {
    const k = e.dataset.own, v = S.f[k] || '', own = !!S.own?.[k]; e.querySelector('[data-tmp]')?.remove();
    if (!own && v && ![...e.options].some(o => o.value === v)) { const o = new Option(v, v); o.dataset.tmp = 1; e.add(o, 1); }
    e.value = own ? '*' : v; $(k).hidden = !own; e.classList.toggle('need', !own && !v);
  }
}
function form() { for (const k of F) $(k).value = S.f[k] ?? ''; acts(); draw(); }
// 받는 곳: 구조, 구급은 우리 소방서(기본)와 충청남도지사 가운데 고름
const toUs = () => !!S.ty && S.f.to !== 'do';
// ---------- 구조, 구급 서식 (template2.hwpx, 한 장짜리) ----------
const noDo = s => SIDO.test(s) ? s : '충남 ' + s, pB = s => s.split('\n').map(t => t.trim().replace(/^-\s*/, '')).filter(Boolean).join(' ');
const big = () => { const w = noCN(S.f.addr).match(/^(.*?[읍면동])(?=\s|\d|$)/); return [w ? noDo(w[1]) : '', S.f.kind].filter(Boolean).join(' '); };
const tNo = () => noV() ? [0, 2, 3, 4] : [2, 3, 4, 5];   // 인적사항을 빼면 번호를 하나씩 당김
// 본문 한 줄씩: [문단 모양, [글자 모양, 글]...]. 번호는 template2.hwpx의 것
function rowsT(m) {
  const n = tNo(), gap = [40, [28, '']];
  return [[39, [41, '1. 발생개요']], [39, [38, '  가. 일시: ' + m.when.replace('(신고)', '(신고접수)')]], ...(m.first ? [[40, [45, '     - ' + m.first]]] : []), [41, [38, '  나. 장소: '], [46, m.place]], [41, [38, '  다. 개요: '], [46, pB(m.sum || '')]], gap,
    ...(noV() ? [] : [[40, [17, `${n[0]}. ${vicT()}`]], 'vic', gap]), [44, [17, `${n[1]}. 동원상황`]], [44, [15, '  가. 인  원: ' + m.ppl]], [44, [15, '  나. 장  비: ' + m.veh]], gap,
    [40, [17, `${n[2]}. 조치사항`]], ...m.acts.map(t => [45, [15, ' ○ ' + t]]), gap, [31, [17, `${n[3]}. 위치도 및 현장사진`]]];
}
const CH2 = { 28: 500, 45: 1000 }, VW = [3380, 6329, 11696, 8762, 7727, 8212], VH = () => S.vic.length > 2 ? 1700 : 2354, FULL = 47058;
const wdT = (t, h) => [...String(t)].reduce((n, c) => n + (c.charCodeAt(0) > 255 ? 1 : c === ' ' ? .5 : .56), 0) * h;
const vicH = () => vicR().map(r => Math.max(VH(), 282 + 1300 * Math.max(...r.map((t, j) => Math.ceil(wdT(t, 1000) / (VW[j] - 282)))) - 300));
// 한 장에 딱 차게: 줄 간격(155%)과 글자 크기(12pt), 그림 칸 높이를 맞춤. 그래도 넘치면 보통 크기로 두고 그림이 다음 쪽으로 감
function plan(m) {
  const R = rowsT(m), BODY = 58000 - 1948, tb = noV() ? 0 : 1282 + vicH().reduce((a, b) => a + b, 0) + 832;   // BODY: 1쪽 본문 칸에서 그림 칸이 쓸 수 있는 끝 (받은 서식과 같은 높이)
  const sum = k => R.reduce((y, r) => { if (r === 'vic') return y; let h = 0, w = 0; for (const [c, t] of r.slice(1)) { const q = (CH2[c] || 1200) * k; h = Math.max(h, q); w += wdT(t, q); } const W = 47512 * .98; return y + h * (w > W ? 1 + Math.ceil((w - W) / (W - 2400)) : 1); }, 0);
  const PM = 14600;   // 그림 칸은 여기까지만 커짐. 인적사항을 빼서 자리가 남으면 위치도를 늘리지 않고 줄 간격(180%까지)으로 채움
  let k = 1, sp = 155, P = 13552, one = false;
  for (const q of [1, 11 / 12, 10 / 12]) {
    const t = sum(q), at = v => BODY - tb - t * v / 100; if (at(130) < 11500) continue;
    k = q; one = true; sp = at(155) < 13552 ? Math.max(130, Math.floor((BODY - tb - 13552) / t * 100)) : at(155) > PM ? Math.min(180, Math.floor((BODY - tb - PM) / t * 100)) : 155; P = Math.min(PM, Math.floor(at(sp))); break;
  }
  // 위치도와 현장사진을 같은 너비로 나란히 놓음 (2칸이면 반반). 칸이 좁을수록 그림도 작게 그려 글자가 작아 보이지 않게 함
  const c = Math.min(3, Math.max(2, +S.cl || 2)), w = Math.floor(FULL / c), pw = [1080, 900][c - 2];
  return { R, k, sp, P, one, c, w, pw, px: Math.round(pw * (P - 200) / (w - 85)) };
}
function paperT(m, btn, V) {
  const p = plan(m), n = tNo(), us = toUs();
  return `<div class="nt">공공기관의 정보공개에 관한 법률 제9조제1항제6호(개인정보)에 의한 비공개 대상 정보임</div><h3 class="bt">${S.f.addr ? '' : btn('addr') + ' '}${E(big())}${S.f.kind ? '' : ' ' + btn('kind')} 상황보고서</h3>
<div class="box"><div class="to"><div>${us ? `수신: ${HQ.n}장<br>발신: ${HQ.n} 현장대응단장` : `수신: 충청남도지사<br>참조: 119종합상황실장<br>발신: ${HQ.n}장`}</div><div>보 고 일 시: ${E(m.rdate) || btn('rdate', '보고 일시')}<br><span class="fl">작 &nbsp;성 &nbsp;자: ${V('writer')}</span><br><span class="fl">보고책임자: ${V('boss')}</span></div></div>
<table><tr class="c"><td>발신지</td><td>${HQ.n} 현장대응단</td><td>관할소방서</td><td>${HQ.n}</td><td>접수시간</td><td>${V('t0')}</td></tr><tr><td class="c">제목</td><td colspan="5"><b>${E(tit(m))}</b></td></tr></table>
<div class="bd"><h4>1. 발생개요</h4><div class="i">가. 일시: ${E(m.when.replace('(신고)', '(신고접수)'))}</div>${m.first ? `<div class="n">- ${E(m.first)}</div>` : ''}<div class="i">나. 장소: ${E(m.place) || btn('addr')}</div>
<div class="i ds2">다. 개요: ${m.sum ? E(pB(m.sum)).replace(BL, (x, i, t) => isBL(x, i, t) ? `<button type="button" data-f="sum">${x}</button>` : x) : btn('sum')}</div>
${noV() ? '' : `<h4>${n[0]}. ${vicT()}</h4><table class="vt"><tr>${VC().map(q => `<th>${q[1]}</th>`).join('')}</tr>${vicR().map(r => `<tr>${r.map((t, j) => `<td>${E(t) || (j ? '' : btn('vic', '성명'))}</td>`).join('')}</tr>`).join('')}</table>`}
<h4>${n[1]}. 동원상황</h4><div class="i">가. 인 &nbsp;원: ${E(m.ppl)} ${m.ppl === '0명' ? btn('ppl', '인원') : ''}</div><div class="i">나. 장 &nbsp;비: ${E(m.veh)} ${m.veh === '0대' ? btn('veh', '장비') : ''}</div>
<h4>${n[2]}. 조치사항</h4>${m.acts.map(a => `<div class="i pre">○ ${E(a)}${/\(  :  \)/.test(a) ? ' ' + btn('acts', '시각') : ''}</div>`).join('')}
<h4>${n[3]}. 위치도 및 현장사진</h4><div class="duo" style="grid-template-columns:repeat(${p.c},1fr);--h:${p.w}/${p.P}"><div class="dm">${mapU ? `<img class="mp" src="${mapU}" alt="위치도">` : btn('addr', '주소')}</div>${Array.from({ length: p.c - 1 }, (_, i) => `<div class="dp">${pics[i] ? `<img src="${pics[i].u}" alt="현장사진">` : btn('pics', '사진')}</div>`).join('')}<div class="dc">위치도</div><div class="dc" style="grid-column:2/-1">현장사진</div></div></div></div>${mapU && !mapOwn ? '<button type="button" class="edb" data-ed="1">위치도 고치기</button>' : ''}`;
}
const tit = m => [m.title && S.f.addr ? noDo(m.title) : m.title, '상황보고'].filter(Boolean).join(' ');
function draw() {
  ckSoon();
  $('to').options[0].textContent = HQ.n;
  $('pun').setAttribute('aria-pressed', !!S.pu); $('ppl').classList.toggle('off', !!S.pu);
  $('bld').closest('label').hidden = isV(); $('bpw').hidden = !!S.ty || isV() || !buildings.length;
  autoLaw(); forest();
  syncSum(); const Y = lay(make()), H = Y.px; if (H !== MH || Y.mw !== MW) { MH = H; MW = Y.mw; if (S.pos && !mapOwn) { if (mapB) freeMap(); clearTimeout(mapT); mapT = setTimeout(refit, 400); } }
  for (const k in NEED) $(k).classList.toggle('need', empty(k)); syncOwn(); owUI(); rosUI();
  for (const [k, i] of [['p', PP.indexOf('산림재난대응단')], ['v', VV.indexOf('산불진화차')]]) $(k + i).closest('.step').parentElement.hidden = !isF() && !S[k][i];   // 산불일 때만 보이는 칸
  for (const [k, a] of [['p', S.p], ['v', S.v]]) a.forEach((n, i) => { const e = $(k + i); if (document.activeElement !== e) e.value = n; });
  const m = make(), btn = (k, t) => `<button type="button" data-f="${k}">${t || NEED[k]} 입력</button>`, V = k => m[k] ? E(m[k]) : btn(k), wm = ['sky', 'temp', 'hum', 'wind', 'dir', 'alert'].filter(k => S.f[k] == null || S.f[k] === '');
  const L = t => `<span class="lb">${[...t].join(' ')}</span>: `, B = '❍ ', ax = m.acts.map(a => E(a).replace('초진     (', '초진 &nbsp; &nbsp;❍ ('));
  if (S.ty) $('paper').innerHTML = paperT(m, btn, V); else {
  const mob = `<h4>3. 동원상황</h4><div class="i">가. 인원: ${E(m.ppl)} ${m.ppl === '0명' ? btn('ppl', '인원') : ''}</div><div class="i">나. 장비: ${E(m.veh)} ${m.veh === '0대' ? btn('veh', '장비') : ''}</div>`;
  const tail = `<h4>4. 조치사항</h4>${ax.map(a => `<div class="i pre">${B}${a}${/\(  :  \)/.test(a) ? ' ' + btn('acts', '시각') : ''}</div>`).join('')}
<h4>5. 그 밖의 사항</h4><div class="i">${B}화재보험: ${V('ins')} / 언론보도: ${V('press')}</div><div class="i">${B}소방시설설치 및 작동유무: ${V('fac')}</div><div class="i">${B}기상: ${E(m.wx)} ${wm.map(k => btn(k)).join(' ')}</div>`;
  $('paper').innerHTML = `<div class="box"><div class="law"><span>■ 소방기본법 시행규칙 [별지 제1호서식] <i>&lt;개정 2016.1.27.&gt;</i></span><b>대외유출금지</b></div>
<h3>화재 등 사고상황보고서</h3>
<div class="to"><div>수신: 충청남도지사<br>참조: 119종합상황실장<br>발신: ${HQ.n}장</div><div>보고 일시: ${E(m.rdate) || btn('rdate', '보고 일시')}<br><span class="fl">작 &nbsp;성 &nbsp;자: ${V('writer')}</span><br><span class="fl">보고책임자: ${V('boss')}</span></div></div>
<table><tr class="c"><td>발신지</td><td>${HQ.n} 현장대응단</td><td>관할소방서</td><td>${HQ.n}</td><td>접수시간</td><td>${V('t0')}</td></tr><tr><td class="c">제목</td><td colspan="5">${S.f.addr ? '' : btn('addr') + ' '}${S.f.kind ? '' : btn('kind') + ' '}<b>${E(m.title).replace('○○', btn('no', '번호')).replace('법정 OR 비법정', btn('law', '법정/비법정'))}</b></td></tr></table>
<div class="bd p1"><h4><span>1. 발생개요</span><span class="r">&lt;신고 건수: ${S.f.calls ? E(m.calls) + '건' : btn('calls')}&gt;</span></h4>
<div class="i">가. ${L('일시')}${E(m.when)}</div><div class="n">※ ${E(m.first)}</div><div class="i">나. ${L('장소')}${E(m.place) || btn('addr')}</div><div class="i">다. ${L('대상')}${V('target')}</div>${isV() ? '' : `<div class="n">※ 건물구조: ${V('bld')}</div>`}
${OW.filter(onW).map(k => `<div class="i">${ga()(k)}. ${L(NEED[k])}${V(k)}</div>`).join('')}<div class="i">${ga()('cause')}. ${L('원인')}<b>${V('cause')}</b></div><div class="i">${ga()('sum')}. 사고개요</div>${m.sum ? m.sum.split('\n').map(t => `<div class="i sm${/^\s*-/.test(t) ? ' ds' : ''}">${E(t.trim()).replace(BL, (x, i, t) => isBL(x, i, t) ? `<button type="button" data-f="sum">${x}</button>` : x)}</div>`).join('') : `<div class="i">${btn('sum')}</div>`}
<h4>2. 피해상황</h4><div class="i">가. 인명피해: ${V('hurt')}</div><div class="i">나. 재산피해: ${V('loss')}</div></div>
<div class="ft">210mm×297mm[백상지(80g/㎡) 또는 중질지(80g/㎡)]</div></div>
<div class="box bd">${mob}${tail}</div>
<h4 class="big">□ 위치도</h4>${mapU ? `<img class="mp" src="${mapU}" alt="위치도">${mapOwn ? '' : '<button type="button" class="edb" data-ed="1">위치도 고치기</button>'}` : `<div class="i">${btn('addr', '주소를 넣고 찾기를 누르면 그려집니다 / 주소')}</div>`}
<h4 class="big">□ 현장사진</h4><div class="ph">${(pics.length ? pics : [0, 0]).concat(pics.length % 2 ? [0] : []).map(p => `<div>${p ? `<img src="${p.u}" alt="현장사진">` : btn('pics', '사진')}</div>`).join('')}</div>`;
  }
  fitOut();
  const n = missing().length + S.a.filter(a => !tm(a.t)).length + (mapB ? 0 : 1) + (pics.length ? 0 : 1) + (m.ppl === '0명') + (m.veh === '0대') + (S.ty && !S.vn ? S.vic.filter(r => !r[0]).length : 0);
  document.querySelector('[data-go=out]').textContent = n ? `보고서 (빈칸 ${n})` : '보고서'; keep(); return n;
}

// ---------- 한글 파일 ----------
const X = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, '');
let pid = 1279851430;
const pic = (ref, w, h, W, H, chr) => { const id = pid++, ow = w * 75, oh = h * 75; return `<hp:pic id="${id}" zOrder="${id % 1000}" numberingType="PICTURE" textWrap="TOP_AND_BOTTOM" textFlow="BOTH_SIDES" lock="0" dropcapstyle="None" href="" groupLevel="0" instid="${id - 1e9}" reverse="0"><hp:offset x="0" y="0"/><hp:orgSz width="${ow}" height="${oh}"/><hp:curSz width="${W}" height="${H}"/><hp:flip horizontal="0" vertical="0"/><hp:rotationInfo angle="0" centerX="${W >> 1}" centerY="${H >> 1}" rotateimage="1"/><hp:renderingInfo><hc:transMatrix e1="1" e2="0" e3="0" e4="0" e5="1" e6="0"/><hc:scaMatrix e1="${(W / ow).toFixed(6)}" e2="0" e3="0" e4="0" e5="${(H / oh).toFixed(6)}" e6="0"/><hc:rotMatrix e1="1" e2="0" e3="0" e4="0" e5="1" e6="0"/></hp:renderingInfo><hc:img binaryItemIDRef="${ref}" bright="0" contrast="0" effect="REAL_PIC" alpha="0"/><hp:imgRect><hc:pt0 x="0" y="0"/><hc:pt1 x="${ow}" y="0"/><hc:pt2 x="${ow}" y="${oh}"/><hc:pt3 x="0" y="${oh}"/></hp:imgRect><hp:imgClip left="0" right="${ow}" top="0" bottom="${oh}"/><hp:inMargin left="0" right="0" top="0" bottom="0"/><hp:imgDim dimwidth="${ow}" dimheight="${oh}"/><hp:effects/><hp:sz width="${W}" widthRelTo="ABSOLUTE" height="${H}" heightRelTo="ABSOLUTE" protect="0"/><hp:pos treatAsChar="${chr}" affectLSpacing="0" flowWithText="1" allowOverlap="0" holdAnchorAndSO="0" vertRelTo="PARA" horzRelTo="COLUMN" vertAlign="TOP" horzAlign="LEFT" vertOffset="0" horzOffset="0"/><hp:outMargin left="0" right="0" top="0" bottom="0"/></hp:pic>`; };
// 작성자와 보고책임자: 두 명을 써도 한 줄에 들어가게 자간을 좁힘. 자간으로 모자라면 장평(글자 폭)도 줄임. [자간, 장평]
const LW = 23616 * .92 / 1200;   // 칸 너비(글자 12pt 기준 글자 수), 8%는 여유
const fitW = t => { const w = [...t].reduce((n, c) => n + (c.charCodeAt(0) > 255 ? 1 : c === ' ' ? .5 : /[A-Za-z0-9]/.test(c) ? .6 : .5), 0), k = LW / w, sp = Math.max(-15, Math.min(-3, Math.floor((k - 1) * 100))); return [sp, k >= .85 ? 100 : Math.max(75, Math.floor(k / .85 * 100))]; };
const fitL = { writer: () => fitW('작  성  자: ' + (S.f.writer || '')), boss: () => fitW('보고책임자: ' + (S.f.boss || '')) };
// 화면의 보고서도 같은 두 줄의 자간을 칸 너비에 맞춤. 휴대폰처럼 칸이 좁아 자간만으로 안 되면 두 줄로 둠
function fitOut() { for (const f of document.querySelectorAll('#out .fl')) { f.style.cssText = 'white-space:nowrap'; const p = f.parentNode, w = p.clientWidth - 12, o = f.getBoundingClientRect().width; if (!p.clientWidth || o <= w) continue; const n = [...f.textContent].length, ls = (w - o) / n - .05, em = parseFloat(getComputedStyle(f).fontSize); f.style.cssText = ls > -.16 * em ? `white-space:nowrap;letter-spacing:${ls.toFixed(2)}px` : ''; } }
// 작성자, 보고책임자 줄에 한글의 "한 줄로 입력"도 켬. 글꼴이 달라 계산보다 길어져도 한글이 자간을 더 좁혀 한 줄로 둠
function oneLine(s, hd) {
  for (const k of ['writer', 'boss']) {
    const b = s.lastIndexOf('<hp:p ', s.indexOf(`{{${k}}}`)), o = /paraPrIDRef="(\d+)"/.exec(s.slice(b))[1], n = +/<hh:paraProperties itemCnt="(\d+)"/.exec(hd)[1], q = new RegExp(`<hh:paraPr id="${o}"[\\s\\S]*?</hh:paraPr>`).exec(hd)[0].replace(`id="${o}"`, `id="${n}"`).replace('lineWrap="BREAK"', 'lineWrap="SQUEEZE"');
    hd = hd.replace(/(<hh:paraProperties itemCnt=")\d+/, `$1${n + 1}`).replace('</hh:paraProperties>', () => q + '</hh:paraProperties>'); s = s.slice(0, b) + s.slice(b).replace(/paraPrIDRef="\d+"/, `paraPrIDRef="${n}"`);
  }
  return [s, hd];
}
// 구조, 구급 한글 파일
async function hwpxT() {
  const z = await JSZip.loadAsync(await (await fetch('template2.hwpx')).arrayBuffer()), rd = f => z.file(f).async('string'), items = [];
  for (let q; q !== mapP || mapT;) { if (mapT) refit(); q = mapP; await q; }   // 줄 수가 막 바뀌었으면 위치도를 다 그린 뒤에 담음
  const m = make(), p = plan(m); let s = await rd('Contents/section0.xml'), hd = await rd('Contents/header.xml'); const hpf = await rd('Contents/content.hpf');
  const img = (n, b) => { items.push(`<opf:item id="image${n}" href="BinData/image${n}.jpg" media-type="image/jpg" isEmbeded="1"/>`); z.file(`BinData/image${n}.jpg`, b, { compression: 'STORE' }); return 'image' + n; };
  // 모양을 하나 베껴 고친 것을 더함
  const more = (tag, list, id, f) => { const n = +new RegExp(`<hh:${list} itemCnt="(\\d+)"`).exec(hd)[1], q = f(new RegExp(`<hh:${tag} id="${id}"[\\s\\S]*?</hh:${tag}>`).exec(hd)[0].replace(`id="${id}"`, `id="${n}"`)); hd = hd.replace(new RegExp(`(<hh:${list} itemCnt=")\\d+`), `$1${n + 1}`).replace(`</hh:${list}>`, () => q + `</hh:${list}>`); return n; };
  const mc = {}, mp = {}, cid = c => p.k === 1 ? c : mc[c] ??= more('charPr', 'charProperties', c, q => q.replace(/height="(\d+)"/, (_, h) => `height="${Math.round(h * p.k / 50) * 50}"`)), pid2 = i => p.sp === 155 ? i : mp[i] ??= more('paraPr', 'paraProperties', i, q => q.replace(/(<hh:lineSpacing type="PERCENT" value=")\d+/g, `$1${p.sp}`));
  const run = (c, t) => `<hp:run charPrIDRef="${c}">${t}</hp:run>`, par = (i, r) => `<hp:p id="0" paraPrIDRef="${i}" styleIDRef="0" pageBreak="0" columnBreak="0" merged="0">${r}</hp:p>`, tx = t => `<hp:t>${X(t)}</hp:t>`;
  const tc = (b, r, c, w, h, body, rs = 1, cs = 1) => `<hp:tc name="" header="0" hasMargin="0" protect="0" editable="0" dirty="0" borderFillIDRef="${b}"><hp:subList id="" textDirection="HORIZONTAL" lineWrap="BREAK" vertAlign="CENTER" linkListIDRef="0" linkListNextIDRef="0" textWidth="0" textHeight="0" hasTextRef="0" hasNumRef="0">${body}</hp:subList><hp:cellAddr colAddr="${c}" rowAddr="${r}"/><hp:cellSpan colSpan="${cs}" rowSpan="${rs}"/><hp:cellSz width="${w}" height="${h}"/><hp:cellMargin left="141" right="141" top="141" bottom="141"/></hp:tc>`;
  const tbl = (id, R, cols, w, h, im) => `<hp:tbl id="${id}" zOrder="${id % 10}" numberingType="TABLE" textWrap="TOP_AND_BOTTOM" textFlow="BOTH_SIDES" lock="0" dropcapstyle="None" pageBreak="CELL" repeatHeader="1" rowCnt="${R.length}" colCnt="${cols}" cellSpacing="0" borderFillIDRef="10" noAdjust="1"><hp:sz width="${w}" widthRelTo="ABSOLUTE" height="${h}" heightRelTo="ABSOLUTE" protect="0"/><hp:pos treatAsChar="1" affectLSpacing="0" flowWithText="1" allowOverlap="0" holdAnchorAndSO="0" vertRelTo="PARA" horzRelTo="COLUMN" vertAlign="TOP" horzAlign="LEFT" vertOffset="0" horzOffset="0"/><hp:outMargin left="141" right="141" top="141" bottom="141"/><hp:inMargin left="${im}" right="${im}" top="${im}" bottom="${im}"/>${R.map(r => `<hp:tr>${r.join('')}</hp:tr>`).join('')}</hp:tbl><hp:t/>`;
  const vic = () => { const H = [1282, ...vicH()], L = [VC().map(q => q[1]), ...vicR()], e = L.length - 1; return tbl(2100315381, L.map((r, i) => r.map((t, j) => tc(!i ? j ? j < 5 ? 14 : 15 : 13 : i < e ? 10 : j ? j < 5 ? 17 : 18 : 16, i, j, VW[j], H[i], par(i ? 26 : 25, run(i ? 34 : 33, tx(t)))))), 6, 46106, H.reduce((a, b) => a + b), 141); };
  const pc = (n, b, w, h, W, H) => pic(img(n, b), w, h, W, H, 1), cell = t => par(24, run(31, t + '<hp:t/>')), iw = p.w - 85, ih = p.P - 200, ph = Math.round(1128 * ih / iw);   // 그림은 칸에 꽉 차는 크기. 현장사진은 칸 모양대로 가운데를 잘라 넣음
  const mapC = mapB ? pc(1, mapOwn ? await crop(mapB, MW, MH) : mapB, MW, MH, iw, ih) : '';
  const G = [[tc(10, 0, 0, p.w, p.P, cell(mapC))], [tc(10, 1, 0, p.w, 1666, par(19, run(29, tx('위치도')))), tc(10, 1, 1, p.w * (p.c - 1), 1666, par(19, run(29, tx('현장사진'))), 1, p.c - 1)]];
  for (let i = 1; i < p.c; i++) { const q = pics[i - 1]; G[0].push(tc(10, 0, i, p.w, p.P, cell(q ? pc(i + 1, await crop(q.b, 1128, ph) || q.b, 1128, ph, iw, ih) : ''))); }
  const body = p.R.map(r => r === 'vic' ? par(40, run(33, vic())) : par(pid2(r[0]), r.slice(1).map(([c, t]) => run(cid(c), tx(t))).join(''))).join('') + par(33, run(20, tbl(2100315387, G, p.c, p.w * p.c, p.P + 1666, 0)));
  const to = toUs() ? [`수신: ${HQ.n}장`, `발신: ${HQ.n} 현장대응단장`] : ['수신: 충청남도지사', '참조: 119종합상황실장', `발신: ${HQ.n}장`];
  s = s.replace(/<hp:p (?:(?!<hp:p ).)*?\{\{to\}\}.*?<\/hp:p>/s, q => to.map(t => q.replace('{{to}}', () => X(t))).join('')).replaceAll('금산소방서', HQ.n);
  for (const k of ['writer', 'boss']) { const [a, b] = fitL[k](); if (a === -3 && b === 100) continue; const id = more('charPr', 'charProperties', 38, q => q.replace(/<hh:spacing [^>]*>/, x => x.replace(/"-?\d+"/g, `"${a}"`)).replace(/<hh:ratio [^>]*>/, x => x.replace(/"\d+"/g, `"${b}"`))), i = s.indexOf(`{{${k}}}`), j = s.lastIndexOf('<hp:run ', i); s = s.slice(0, j) + s.slice(j).replace(/charPrIDRef="\d+"/, `charPrIDRef="${id}"`); }
  [s, hd] = oneLine(s, hd);
  const H = Math.round(p.one ? 58322 : 51303); s = s.replace('height="51303"', `height="${H}"`).replace('height="72408"', `height="${72408}"`);
  const all = { ...m, big: [big(), '상황보고서'].filter(Boolean).join(' '), title: tit(m), BODY: 0 }; s = s.replace(/\{\{(\w+)\}\}/g, (_, k) => k === 'BODY' ? body : X(all[k]));
  z.file('Contents/section0.xml', s); z.file('Contents/header.xml', hd); z.file('Contents/content.hpf', hpf.replace('{{ITEMS}}', items.join(''))); z.file('mimetype', 'application/hwp+zip', { compression: 'STORE' });
  return z.generateAsync({ type: 'blob', mimeType: 'application/hwp+zip', compression: 'DEFLATE' });
}
async function hwpx() {
  if (S.ty) return hwpxT();
  const z = await JSZip.loadAsync(await (await fetch('template.hwpx')).arrayBuffer()), rd = f => z.file(f).async('string'), m = make();
  // 작성자와 보고책임자 줄은 자간 -3 글자 모양(서식의 21번)으로. 이름이 두 줄로 넘어가지 않게
  const look = (t, k, c) => { const e = t.indexOf(`{{${k}}}`), b = t.lastIndexOf('<hp:p ', e); return t.slice(0, b) + t.slice(b, e).replace(/charPrIDRef="\d+"/g, `charPrIDRef="${c}"`) + t.slice(e); };
  let s = await rd('Contents/section0.xml'), row = await rd('Contents/row.txt'), hpf = await rd('Contents/content.hpf'); const items = [];
  const img = (n, b) => { items.push(`<opf:item id="image${n}" href="BinData/image${n}.jpg" media-type="image/jpg" isEmbeded="1"/>`); z.file(`BinData/image${n}.jpg`, b, { compression: 'STORE' }); return 'image' + n; };
  const rep = (k, L) => s = s.replace(new RegExp(`<hp:p [^>]*>(?:(?!<hp:p ).)*?\\{\\{${k}\\}\\}.*?</hp:p>`, 's'), p => L.map(t => p.replace(`{{${k}}}`, () => X(t))).join(''));
  let hd = await rd('Contents/header.xml');
  for (const k of ['writer', 'boss']) {
    const [sp, wr] = fitL[k](); if (sp === -3 && wr === 100) { s = look(s, k, 21); continue; }
    const id = +/<hh:charProperties itemCnt="(\d+)"/.exec(hd)[1], q = /<hh:charPr id="21"[\s\S]*?<\/hh:charPr>/.exec(hd)[0].replace('id="21"', `id="${id}"`).replace(/<hh:spacing [^>]*>/, x => x.replace(/"-?\d+"/g, `"${sp}"`)).replace(/<hh:ratio [^>]*>/, x => x.replace(/"\d+"/g, `"${wr}"`));
    hd = hd.replace(/(<hh:charProperties itemCnt=")\d+/, `$1${id + 1}`).replace('</hh:charProperties>', () => q + '</hh:charProperties>'); s = look(s, k, id);
  }
  [s, hd] = oneLine(s, hd);
  // 사고개요(41번 문단 모양): 양쪽 맞춤이면 "-" 뒤 빈칸이 줄마다 다르게 늘어나 첫 글자가 어긋나므로 왼쪽 맞춤, 내어쓰기는 "   - "의 실제 폭(30pt)
  const flat = t => t.replace(/<hh:paraPr id="41"[\s\S]*?<\/hh:paraPr>/, q => q.replace('horizontal="JUSTIFY"', 'horizontal="LEFT"').replace('value="-3107"', 'value="-3000"').replace('value="-6214"', 'value="-6000"'));
  z.file('Contents/header.xml', flat(hd));
  // ※ 두 줄(선착대, 건물구조)을 같은 글꼴(32번, HY그래픽)과 같은 자리(빈칸 4개)로
  s = s.replace(/<hp:run charPrIDRef="\d+"><hp:t> +<\/hp:t><\/hp:run><hp:run charPrIDRef="\d+"><hp:t>(※ (?:\{\{first|건물구조))/g, '<hp:run charPrIDRef="30"><hp:t>    </hp:t></hp:run><hp:run charPrIDRef="32"><hp:t>$1');
  s = s.replaceAll('금산소방서', HQ.n);
  if (isV()) rep('bld', []);
  const gn = ga(); for (const k of OW) if (!onW(k)) rep(k, []);
  s = s.replace(/<hp:t>  [라마바사]\. (?=(소 유 자|점 유 자|원 +인|사고개요))/g, (_, w) => `<hp:t>  ${gn(w[0] === '소' ? 'own' : w[0] === '점' ? 'occ' : w[0] === '원' ? 'cause' : 'sum')}. `);
  rep('first', [m.first]);
  rep('act', m.acts.length ? m.acts.map(t => t.replace('초진     (', '초진    \uf06d (')) : ['']); // 사고개요: "- "로 시작하는 줄은 원래 서식의 내어쓰기(41번 문단 모양)로 둘째 줄부터 글자에 맞추고, 줄은 단어 단위로 바뀜 (서식의 BREAK_WORD가 한글에서는 어절 단위)
  const SL = String(m.sum || '').split('\n').map(t => t.trim()); rep('sum', SL.map((_, i) => `{{sum${i}}}`));
  SL.forEach((t, i) => { const k = s.indexOf(`{{sum${i}}}`), b = s.lastIndexOf('<hp:p ', k), d = /^-\s*/.test(t); s = s.slice(0, b) + s.slice(b).replace(/paraPrIDRef="\d+"/, `paraPrIDRef="${d ? 41 : 36}"`).replace(new RegExp(`\\s*\\{\\{sum${i}\\}\\}`), () => X(d ? '   - ' + t.replace(/^-\s*/, '') : '     ' + t)); });
  const { over, h: mh } = lay(m);
  if (over) { const i = s.lastIndexOf('<hp:p ', s.indexOf('그 밖의')), h = s.lastIndexOf('<hp:p ', i - 1); if (!/<hp:t>[^<]/.test(s.slice(h, i))) s = s.slice(0, h) + s.slice(i); }
  s = s.replaceAll('height="22905"', `height="${mh - 142}"`).replaceAll('height="23047"', `height="${mh}"`);
  if (mapT) refit(); for (let q; q !== mapP;) { q = mapP; await q; }   // 줄 수가 막 바뀌었으면 위치도를 다 그린 뒤에 담음
  const mapPic = mapB ? pic(img(1, mapOwn ? await crop(mapB, MW, MH) : mapB), MW, MH, 48190, mh, 0) : '';
  const cells = Math.max(2, pics.length + pics.length % 2); let rows = '';
  for (let i = 0; i < cells; i += 2) { let j = i; rows += row.replace(/rowAddr="0"/g, `rowAddr="${i / 2}"`).replace(/\{\{PIC\}\}/g, () => { const p = pics[j++]; return p ? pic(img(j + 1, p.b), 1128, 700, 24096, 14952, 1) : ''; }); }
  const nr = cells / 2; s = s.replace(/<hp:tbl (?:(?!<hp:tbl ).)*?\{\{ROWS\}\}/s, t => t.replace('rowCnt="1"', `rowCnt="${nr}"`).replace(/(<hp:sz [^>]*?height=")(\d+)/, (_, a, h) => a + h * nr)).replace('{{ROWS}}', () => rows).replace('{{MAP}}', () => mapPic);
  s = s.replace(/\{\{(\w+)\}\}/g, (_, k) => X(m[k]));
  z.file('Contents/section0.xml', s); z.file('Contents/content.hpf', hpf.replace('{{ITEMS}}', items.join(''))); z.remove('Contents/row.txt'); z.file('mimetype', 'application/hwp+zip', { compression: 'STORE' });
  return z.generateAsync({ type: 'blob', mimeType: 'application/hwp+zip', compression: 'DEFLATE' });
}
let now = null;   // 기다리는 중에 한 번 더 누르면 바로 받음
async function save() {
  if (now) return now();
  sortA(); acts(); draw(); reUnit();   // 시각 칸에서 바로 눌러도 조치사항을 시간순으로
  if (JOBS.size) {
    say('sst', `${[...new Set([...JOBS.values()].map(j => j[0]))].join(', ')} 작업이 끝나면 저절로 받아집니다. 지금 바로 받으려면 한 번 더 누르세요`);
    await Promise.race([(async () => { while (JOBS.size) await Promise.allSettled([...JOBS.values()].map(j => j[1])); })(), new Promise(r => { now = r; setTimeout(r, 45000); })]); now = null;
  }
  try {
    const b = await hwpx(), a = document.createElement('a'), v = (S.f.addr || '').match(/\S+리/); a.href = URL.createObjectURL(b); a.download = `${TYN[S.ty || '']}상황보고서_${(S.f.date || '').slice(2).replace(/-/g, '')}${v ? '_' + v[0] : ''}.hwpx`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4);
    const n = draw(); say('sst', n ? `받았습니다. 빈칸 ${n}개는 한글에서 채워 주세요` : '받았습니다');
  } catch (e) { console.error(e); say('sst', '파일을 만들지 못했습니다. 다시 눌러 주세요', 1); }
}

// ---------- 버튼 ----------
const go = v => { document.body.dataset.v = v; document.querySelectorAll('nav button').forEach(b => b.setAttribute('aria-pressed', b.dataset.go === v)); fitOut(); };
// 인원 수를 아직 모를 때: 보고서에 "조사 중"으로 나옴. 숫자를 고치면 저절로 꺼짐
const t0u = e => { if (!e.target.closest('#pun')) return false; S.pu = S.pu ? 0 : 1; draw(); return true; };
steps('ppl', PP, 'p'); $('ppl').insertAdjacentHTML('beforeend', '<div class="pu"><span aria-hidden="true">&nbsp;</span><button type="button" id="pun" aria-pressed="false">조사 중</button></div>'); steps('veh', VV, 'v'); { const d = [...$('veh').children]; $('veh').append(...VO.map(i => d[i])); } 
$('unit').innerHTML = '<option value="">가까운 순서로 자동</option>' + ST.map(s => `<option value="${s.k}">${s.lb}</option>`).join('');
$('find').onclick = lookup; $('save').onclick = save;
$('pf').onchange = e => { const L = [...e.target.files]; e.target.value = ''; if (L.length) job('사진', addPics(L)); };
// 주소를 바꾸면 직접 넣은 위치도는 빼고 새 주소로 다시 그림. 주소보다 위치도를 먼저 넣은 경우(S.mA가 빈 것)는 그대로 둠
function dropOwn() { if (!mapOwn) return; if (!S.mA) { S.mA = S.f.addr; return; } mapOwn = false; S.mA = ''; $('mf').value = ''; keepPics(); say('pst', '주소가 바뀌어 직접 넣은 위치도를 뺐습니다'); }
async function ownMap(f) { let b = null; try { b = await crop(f, MW, MH); } catch (e) {} if (!b) { $('mf').value = ''; say('pst', '위치도로 넣은 사진을 열 수 없습니다. JPG로 바꿔서 넣어 주세요', 1); return; } mapOwn = true; S.mA = S.f.addr || ''; mseq++; setMap(b); keepPics(); draw(); say('pst', '위치도를 넣은 사진으로 바꿨습니다'); }
$('mf').onchange = e => { const f = e.target.files[0]; if (f) job('사진', ownMap(f)); };
$('mk').onclick = () => { S.f.sum = ''; delete S.sl; draw(); form(); };
$('sum').addEventListener('click', e => { const t = e.target, c = t.selectionStart; if (c !== t.selectionEnd) return; for (const m of blanks(t.value)) if (c >= m.index && c <= m.index + m[0].length) return t.setSelectionRange(m.index, m.index + m[0].length); });   // 빈칸을 누르면 통째로 골라져 바로 고쳐 쓸 수 있음
// ---------- 편성표로 인원과 장비 채우기 (금산) ----------
// 편성표(hwpx)는 이 기기에서만 읽음. 이름은 겹치는 사람을 가리려고 번호로만 바꾼 뒤 버리고, 차량별 번호와 대수만 남김
const ROK = HK === 'geumsan', RKEY = KEY('report_ros'), CAR = [[/화학/, 10], [/제독/, 11], [/지휘|조사/, 0], [/굴절/, 4], [/사다리/, 3], [/탱크/, 2], [/펌|카프/, 1], [/구급|급차|음압/, 6], [/구조/, 5]];
let ros = null; if (ROK) try { ros = JSON.parse(localStorage.getItem(RKEY)); } catch (e) {}
async function readRos(file) {
  const z = await JSZip.loadAsync(file), fs = Object.keys(z.files).filter(f => /Contents\/section\d+\.xml$/.test(f)).sort(), id = new Map(), U = []; let date = null;
  const kids = (e, n) => [...e.children].filter(c => c.localName === n), all = (e, n) => [...e.getElementsByTagNameNS('*', n)], txt = e => all(e, 'p').map(p => all(p, 't').map(t => t.textContent).join('')).join(' ').trim();
  const who = s => (s.match(/[가-힣]+/g) || []).filter(w => w.length > 1 && w.length < 5 && !/^(공석|결원|없음|주간|야간|연가|휴가|병가|교육|출장|지원)$/.test(w)).map(w => { if (!id.has(w)) id.set(w, id.size + 1); return id.get(w); });
  for (const f of fs) {
    const X = new DOMParser().parseFromString(await z.file(f).async('string'), 'text/xml');
    if (!date) { const m = /(20\d\d)\s*\.\s*(\d{1,2})\s*\.\s*(\d{1,2})\s*\./.exec(all(X, 't').map(t => t.textContent).join('')); if (m) date = `${m[1]}-${p2(+m[2])}-${p2(+m[3])}`; }
    for (const tb of all(X, 'tbl')) {
      const g = []; for (const c of all(tb, 'tc')) { if (c.closest('tbl') !== tb && [...function* (e) { while ((e = e.parentElement)) if (e.localName === 'tbl') yield e; }(c)][0] !== tb) continue; const a = kids(c, 'cellAddr')[0], s = kids(c, 'cellSpan')[0], v = txt(c); for (let i = 0; i < +s.getAttribute('rowSpan'); i++) for (let j = 0; j < +s.getAttribute('colSpan'); j++) (g[+a.getAttribute('rowAddr') + i] ||= [])[+a.getAttribute('colAddr') + j] = v; }
      const n = s => String(s || '').replace(/\s/g, ''), h = g[0]?.map(n) || [], h2 = g[1]?.map(n) || [], cu = h.findIndex(s => /^대별/.test(s)), ct = h.findIndex(s => /^차종/.test(s)), cc = h.findIndex(s => /^호출/.test(s)), cr = h.findIndex(s => /^임무/.test(s)), cd = h2.findIndex(s => /^주간/.test(s)), cn = h2.findIndex(s => /^야간/.test(s));
      if ([cu, ct, cc, cr, cd, cn].some(i => i < 0)) continue;
      for (const q of g.slice(2)) {
        if (!q) continue; const un = n(q[cu]).replace(/\(.*$/, ''), m = /\((\d+)\/(\d+)\)/.exec(n(q[cu])), call = n(q[cc]) || n(q[ct]); if (!un || !call) continue;
        let u = U.find(x => x.n === un); if (!u) U.push(u = { n: un, w: m ? [+m[1], +m[2]] : null, V: [] });
        let v = u.V.find(x => x.c === call); if (!v) u.V.push(v = { c: call, t: n(q[ct]), k: [], P: [[], []] });
        v.k.push(n(q[cr])); [cd, cn].forEach((c, i) => v.P[i].push(...who(q[c] || '')));
      }
    }
  }
  if (!U.length) throw new Error('편성표가 아님');
  const uq = L => [...new Set(L)], odd = [];
  for (const u of U) {
    if (u.w) [0, 1].forEach(i => { const c = uq(u.V.flatMap(v => v.P[i])).length; if (c !== u.w[i]) odd.push(`${u.n} ${i ? '야간' : '주간'} ${u.w[i]}명인데 ${c}명으로 읽음`); });
    u.V = u.V.filter(v => !/관제/.test(v.c + v.t));   // 상황관제는 출동 인원에서 뺌
    // 운전원 한 줄, 진압대원 한 줄로 나뉜 두 차(금산소펌, 카프)는 한 조. 먼저 나가는 소펌은 모두, 두 대가 나가면 반씩 나눠 탐 (s: 나중에 나가는 차)
    u.V.forEach((v, i) => { const w = u.V[i + 1]; if (w && v.k.length === 1 && w.k.length === 1 && /^운전/.test(v.k[0]) && !/^운전/.test(w.k[0]) && w.k[0]) { w.s = 1; [0, 1].forEach(d => { const c = uq([...v.P[d], ...w.P[d]]); v.P[d] = c; w.P[d] = c.slice(Math.ceil(c.length / 2)); }); } });
    // 예비 구급차 줄에만 사람이 있으면 앞의 구급차 인원으로 봄
    u.V.forEach(v => { const m = /^(.+?)\/예비$/.exec(v.c), b = m && u.V.find(x => x.c === m[1]); if (b && !b.P.flat().length) { b.P = v.P; v.x = 1; } });
  }
  const sh = c => { const s = c.replace(new RegExp(`^(${CT}|${ST.map(s => s.k).join('|')})`), ''); return s || c; };
  return { d: date, odd, U: U.map(u => ({ n: u.n, V: u.V.filter(v => !v.x).map(v => ({ c: sh(v.c).replace('/예비', ' 예비'), k: (CAR.find(q => q[0].test(v.c)) || CAR.find(q => q[0].test(v.t)) || [, -1])[1], P: v.P.map(uq), ...(v.s && { s: 1 }) })) })) };
}
const dayOf = (d, n) => { const x = new Date(d + 'T12:00'); x.setDate(x.getDate() + n); return local(x); };
// 주간은 09시부터 18시 앞까지. 09시 앞의 신고는 전날 편성표의 야간
const rosT = () => { const m = mins(tm(S.f.t0)), d = new Date(); return isNaN(m) || !S.f.date ? [local(d), d.getHours() * 60 + d.getMinutes()] : [S.f.date, m]; };   // 신고 시각을 아직 안 넣었으면 지금 시각
const rosN = () => { const m = rosT()[1]; return S.rn ?? (m >= 540 && m < 1080 ? 0 : 1); }, rosD = () => { const [d, m] = rosT(); return m < 540 ? dayOf(d, -1) : d; };
setInterval(() => { if (ros && !tm(S.f.t0)) { rosSum(); draw(); } }, 6e4);   // 켜 둔 채 09시가 지나면 새 편성표를 올리라고 알림
function rosSum() {   // 고른 차의 인원(겹치는 사람은 한 번)과 대수. 손으로 더한 숫자는 그대로 두고 달라진 만큼만 더하고 뺌
  const n = rosN(), on = ros ? ros.U.flatMap((u, i) => u.V.filter((_, j) => S.rs?.includes(i + ',' + j))) : [], now = { p: new Set(on.flatMap(v => v.P[n])).size, v: VV.map((_, i) => on.filter(v => v.k === i).length) }, old = S.rc || { p: 0, v: [] };
  if (now.p === old.p && now.v.every((x, i) => x === (old.v[i] || 0))) return now;
  S.pu = 0; S.p[0] = Math.max(0, S.p[0] + now.p - old.p); now.v.forEach((x, i) => { S.v[i] = Math.max(0, S.v[i] + x - (old.v[i] || 0)); }); S.rc = now; return now;
}
// 단추에 보이는 인원. 한 조가 두 대로 나가면 나눠 보임: 소펌/카프는 반씩, 지역대(펌프와 급차가 같은 3명)는 화재면 펌프 2명/급차 1명, 구조와 구급이면 급차 2명/펌프 1명
function rosN1(i, j, n) {
  const V = ros.U[i].V, v = V[j], c = v.P[n].length, on = k => !!S.rs?.includes(i + ',' + k), b = V[j + 1]; if (!on(j)) return c;
  if (b?.s && on(j + 1)) return c - b.P[n].length;
  const w = V.find((x, k) => k !== j && on(k) && (x.k === 6) !== (v.k === 6) && c > 1 && x.P[n].length === c && x.P[n].every(q => v.P[n].includes(q)));
  return w ? ((v.k === 6) === !!S.ty ? Math.ceil(c / 2) : Math.floor(c / 2)) : c;
}
function rosUI() {
  if (!ROK) return; const b = $('ros'); b.hidden = false; if (!ros) { b.innerHTML = '<b>편성표로 채우기</b><p>그날 편성표 한글 파일을 고르면, 출동한 차량만 눌러 인원과 장비를 채웁니다. 파일은 이 기기에서만 읽고 이름은 저장하지 않습니다.</p><button type="button" class="rbig" data-rf="1">편성표 고르기</button>'; return; }
  const n = rosN(), s = rosSum(), wd = d => d ? `${+d.slice(5, 7)}. ${+d.slice(8)}.(${'일월화수목금토'[new Date(d + 'T12:00').getDay()]})` : '날짜 모름', want = rosD(), late = !!(ros.d && (tm(S.f.t0) ? ros.d !== want : ros.d < want)), c = s.v.reduce((a, x) => a + x, 0), w = [late ? `${wd(want)} 편성표가 아닙니다. 지금 것은 ${wd(ros.d)} 편성표입니다` : '', ros.odd.length ? '편성표에 적힌 인원과 다르게 읽은 곳이 있습니다. 확인하세요: ' + ros.odd.join(' / ') : ''].filter(Boolean);
  if (late && !S.ro && !S.rs?.length) { b.innerHTML = `<b class="rlt">${wd(want)} 편성표를 올려 주세요</b><p>지금 있는 것은 ${wd(ros.d)} 편성표입니다. 편성표는 아침 9시에 바뀝니다.</p><button type="button" class="rbig" data-rf="1">편성표 고르기</button><button type="button" class="rbig rol" data-ro="1">${wd(ros.d)} 편성표 그대로 쓰기</button>`; return; }
  b.innerHTML = `<div class="rtop"><b>${wd(ros.d)} 편성표</b>${['주간', '야간'].map((t, i) => `<button type="button" data-rn="${i}" aria-pressed="${n === i}">${t}</button>`).join('')}<button type="button" data-rx="1">편성표 삭제</button></div>${w.map(t => `<p class="rw">${E(t)}</p>`).join('')}<p>출동한 차량만 누르세요. 숫자는 타는 인원입니다.</p>${ros.U.map((u, i) => u.V.length ? `<div class="ru">${E(u.n)}</div><div class="rv">${u.V.map((v, j) => `<button type="button" data-rv="${i},${j}" aria-pressed="${!!S.rs?.includes(i + ',' + j)}">${E(v.c)}<small>${rosN1(i, j, n)}</small></button>`).join('')}</div>` : '').join('')}<div class="rsum">${c ? `소방 ${s.p}명 / 장비 ${c}대<span>아래 칸에 채웠습니다. 다르면 − + 로 고치세요</span>` : '아직 고른 차량이 없습니다'}</div>`;
}
// 둘 중 하나만 나가는 차 (추부 탱크/화학, 금산 사다리/굴절): 같은 센터에서 타는 사람이 똑같은 두 차. 급차가 낀 지역대는 두 대가 같이 나갈 수 있어 뺌
const rosOr = (a, b) => { const [i, j] = a.split(','), [x, y] = b.split(','), v = ros.U[i]?.V[j], w = ros.U[x]?.V[y]; return i === x && j !== y && v && w && v.k !== 6 && w.k !== 6 && v.P[0].length + v.P[1].length > 0 && [0, 1].every(n => v.P[n].length === w.P[n].length && v.P[n].every(q => w.P[n].includes(q))); };
const rosClick = D => {
  if (D.rf) { $('rosf').value = ''; $('rosf').click(); }
  // 삭제: 이미 채운 인원과 장비 숫자는 그대로 둠. 다시 올려 차량을 고르면 예전에 채운 만큼은 빼고 셈 (S.rc)
  if (D.rx) { ros = null; S.rs = []; delete S.rn; delete S.ro; try { localStorage.removeItem(RKEY); } catch (e) {} say('rost', '편성표를 지웠습니다. 채워 둔 숫자는 그대로입니다'); draw(); }
  if (D.ro) { S.ro = 1; draw(); }
  if (D.rn) { S.rn = +D.rn; rosSum(); draw(); }
  if (D.rv) { S.rs = S.rs?.includes(D.rv) ? S.rs.filter(k => k !== D.rv) : [...(S.rs || []).filter(k => !rosOr(k, D.rv)), D.rv]; rosSum(); draw(); }
};
$('rosf').onchange = async e => {
  const f = e.target.files[0]; if (!f) return;
  try { const q = await readRos(f); S.rs = []; rosSum(); delete S.rn; delete S.ro; ros = q; try { localStorage.setItem(RKEY, JSON.stringify(q)); } catch (x) {} say('rost', ''); draw(); }
  catch (x) { say('rost', /\.hwp$/i.test(f.name) ? '한글에서 hwpx로 저장한 파일을 골라 주세요' : '편성표를 읽지 못했습니다. 일일 출동대 편성표 한글 파일(hwpx)인지 확인해 주세요', 1); }
};
function wipe() { seq++; mseq++; S = fresh(); tyUI(); pics.forEach(p => URL.revokeObjectURL(p.u)); pics = []; mapOwn = false; $('mf').value = ''; buildings = []; $('bpw').hidden = true; ['ast', 'wst', 'sst', 'pst'].forEach(i => say(i, '')); $('pk').innerHTML = ''; setMap(null); showPics(); form(); $('in').scrollTop = 0; }
let sure = 0; $('clr').onclick = e => { if (!sure) { sure = 1; e.target.textContent = '한 번 더 누르면 지워집니다'; setTimeout(() => { sure = 0; e.target.textContent = '모두 지우기'; }, 4000); return; } wipe(); };
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const D = b.dataset;
  if (D.go) go(D.go);
  if (t0u(e)) return;
  if (D.rf || D.rx || D.ro || D.rn || D.rv) return rosClick(D);
  if (D.s) { const [k, i, n] = D.s.split(','); if (k === 'p') S.pu = 0; S[k][i] = Math.max(0, S[k][i] + +n); draw(); }
  if (D.xn) {   // 더 온 센터를 넣거나 뺌
    const X = extras().map(s => s.k), k = D.xn, add = k === '*' ? [...$('xns').querySelectorAll('[data-xn]')].map(b => b.dataset.xn).filter(q => q !== '*' && !X.includes(q)) : X.includes(k) ? [] : [k];
    if (add.length) { S.a.splice(afterArr(), 0, ...add.map(q => ({ t: '', x: q + '출동대 현장 도착' }))); } else S.a = S.a.filter(a => xk(a) !== k);
    acts(); draw(); reUnit();
  }
  if (D.ty !== undefined) setTy(D.ty);
  if (D.vd) { S.vic.splice(+D.vd, 1); showVic(); draw(); }
  if (D.va && S.vic.length < 12) { S.vic.push(NP()); showVic(); draw(); $('vic').lastElementChild.querySelector('input').focus(); }
  if (D.oa !== undefined) showOt();
  if (D.ot) addOt(D.ot);
  if (D.un) { S.uMan = true; setUnit(D.un); form(); reUnit(); }
  if (D.q === 'forest') { addForest(); acts(); draw(); return; }
  if (D.q) {   // 지웠던 줄은 원래 자리에 다시 넣고 시각 칸으로
    const q = TPL[D.q], o = { t: q && D.q === '0' ? tm(S.f.t0) : '', x: q ? q[1] : '' }; let n = S.a.length;
    if (q) { const L = TPL.slice(+D.q + 1), i = S.a.findIndex(a => L.some(z => z[2].test(a.x))); if (i >= 0) n = i; }
    S.a.splice(n, 0, o); if (D.q === '6' && HQ.tg && S.f.unit === MAIN && !firstArr()) o.x = o.x.replace(/재지정$/, '지정'); if (D.q === '3' && S.f.unit) setUnit(S.f.unit); if (D.q === '2') o.x = `${town()} ${o.x}`.trim();
    acts(); draw(); $('acts').children[n].querySelector(q ? 'input' : 'textarea').focus();
  }
  if (D.del) { S.a.splice(+D.del, 1); sortA(); acts(); draw(); reUnit(); }
  if (D.ed) edOpen();
  if (D.pk) lookup(PK[+D.pk]);
  if (D.pd) { URL.revokeObjectURL(pics[D.pd].u); pics.splice(+D.pd, 1); showPics(); draw(); }
  if (D.f) { go('in'); const t = $(D.f); (t.hidden ? $(D.f + 'S') : t).scrollIntoView({ block: 'center' }); (t.hidden ? $(D.f + 'S') : D.f === 'acts' ? t.querySelector('.need') : D.f === 'pics' ? $('pf') : t.matches('input,select,textarea') ? t : t.querySelector('input'))?.focus(); }
});
// 숫자 칸에는 숫자만 들어감. 거리/습도/풍속은 점, 기온은 점과 빼기까지
const NUM = { no: 0, calls: 0, km1: 1, km2: 1, hum: 1, wind: 1, temp: 2 };
const dig = (v, k) => { let t = String(v ?? '').normalize('NFKC').replace(/[−–]/g, '-'); const neg = k === 2 && /^\s*-/.test(t); t = t.replace(k ? /[^\d.]/g : /\D/g, ''); const i = t.indexOf('.'); if (i >= 0) t = t.slice(0, i + 1) + t.slice(i + 1).replace(/\./g, ''); return (neg ? '-' : '') + t; };
const numK = t => t.id in NUM ? NUM[t.id] : t.dataset.n ? 0 : null, numFix = t => { const k = numK(t); if (k === null) return; const v = dig(t.value, k); if (v !== t.value) t.value = v; };
// 재산피해는 천원 단위. 1000 → 1,000천원, 100만원 → 1,000천원. 조사 중 같은 말은 그대로 둠
const won = v => { const m = /^(\d[\d,]*)\s*(천원|만원|원)?\s*(\(?추정\)?)?$/.exec(String(v ?? '').normalize('NFKC').trim()); if (!m) return v; let n = +m[1].replace(/,/g, ''); if (m[2] === '만원') n *= 10; if (m[2] === '원') { if (n % 1000) return v; n /= 1000; } return n.toLocaleString('en-US') + '천원' + (m[3] ? '(추정)' : ''); };
$('in').addEventListener('compositionend', e => { const t = e.target; if (numK(t) !== null) { numFix(t); t.dispatchEvent(new Event('input', { bubbles: true })); } });
$('in').addEventListener('input', e => { const t = e.target, D = t.dataset; if (!e.isComposing) numFix(t); if (t.id in NUM) S.f[t.id] = dig(t.value, NUM[t.id]); else if (F.includes(t.id)) { S.f[t.id] = t.value; if (OW.includes(t.id) && t.value) (S.ow ||= {})[t.id] = 1; } else if (D.n) { const [k, i] = D.n.split(','); if (k === 'p') S.pu = 0; S[k][i] = parseInt(t.value) || 0; } else if (D.a) { const [i, k] = D.a.split(','); S.a[i][k] = t.value.replace(/\n/g, ' '); if (k === 't') { t.classList.toggle('need', !tm(t.value)); if (/^\d{4}$/.test(t.value) && tm(t.value)) { S.a[i].t = t.value = tm(t.value); nextT(t); } } else if (/ 현장 도착/.test(t.value)) { const s = TPL[3][2].test(t.value) && ST.find(s => t.value.split(' 현장 도착')[0].includes(s.k)); if (s && S.a.find(a => TPL[3][2].test(a.x)) === S.a[i]) { S.f.unit = s.k; S.uMan = true; } else if (S.ty && !S.mg && !firstArr() && xk(S.a[i])) { S.f.unit = xk(S.a[i]); S.uMan = true; } } } else return; draw(); });
$('in').addEventListener('change', async e => {
  const t = e.target, D = t.dataset;
  if (t.id === 't0') { const v = tm(t.value); if (v) t.value = v; if (t.id === 't0' && v) { S.f.t0 = v; const o = S.a.find(a => /^신고접수/.test(a.x)); if (o) o.t = v; sortA(); acts(); } }
  if (D.own) { const k = D.own, o = t.value === '*', tmp = t.querySelector('[data-tmp]')?.value === S.f[k]; (S.own ||= {})[k] = o ? 1 : 0; S.f[k] = $(k).value = o ? (tmp ? S.f[k] : '') : t.value; draw(); if (o) $(k).focus(); }
  if (['t0', 'date', 'rdate'].includes(t.id) || D.a?.endsWith(',t')) tChk();
  if (t.id === 'loss' && won(t.value) !== t.value) { t.value = S.f.loss = won(t.value); draw(); }
  if (['t0', 'date'].includes(t.id)) draw();
  if (['t0', 'date'].includes(t.id) && S.pos) { await job('날씨', weather()); form(); makeMap(); }
  if (D.a?.endsWith(',t')) { const v = tm(t.value); if (v) S.a[+D.a.split(',')[0]].t = t.value = v; draw(); }
  if (t.id === 'bp' && t.value) { S.use = buildings[t.value].u; S.f.bld = S.bAuto = buildings[t.value].t; S.bOld = false; form(); }
  if (t.id === 'addr') { dropOwn(); noPos(); form(); lookup(); }
  if (t.id === 'unit') { S.uMan = !!t.value; if (t.value) setUnit(t.value); form(); reUnit(); }
  if (t.id === 'dir' && S.e.at) delete S.e.at.w;   // 풍향이 바뀌면 바람 표시도 그쪽으로
  if (['km1', 'km2', 'wind', 'dir'].includes(t.id)) makeMap();
});
$('acts').addEventListener('focusout', e => { if (e.relatedTarget && $('acts').contains(e.relatedTarget)) return; setTimeout(() => { if ($('acts').contains(document.activeElement)) return; sortA(); acts(); draw(); reUnit(); }, 150); });
// 숫자 네 개를 치면 다음 빈 시각 칸으로 넘어감
const nextT = t => { const L = [...$('acts').querySelectorAll('input[data-a$=",t"]')], n = L.slice(L.indexOf(t) + 1).find(x => !tm(x.value)); if (n) n.focus(); else t.blur(); };
$('acts').addEventListener('keydown', e => { if (e.key !== 'Enter' || e.isComposing) return; e.preventDefault(); /,t$/.test(e.target.dataset.a) ? nextT(e.target) : e.target.blur(); });

// ---------- 소방서 고르기 ----------
{
  const L = Object.entries(HQS).sort((a, b) => a[1].n.localeCompare(b[1].n, 'ko'));
  $('hqb').firstChild.data = HQ.n; $('hql').innerHTML = L.map(([k, h]) => `<button type="button" data-hq="${k}" aria-pressed="${k === hqId}">${h.n.slice(0, -3)}</button>`).join('');
  const show = () => { $('hqx').hidden = !hqId; if (!$('hqd').open) $('hqd').showModal(); };
  $('hqb').onclick = show; $('hqx').onclick = () => $('hqd').close(); $('hqd').addEventListener('cancel', e => { if (!hqId) e.preventDefault(); });
  $('hql').onclick = e => { const k = e.target.dataset.hq; if (!k) return; if (k === hqId) return $('hqd').close(); keep(); hqId = k; try { localStorage.setItem('report_hq', k); } catch (x) {} if (k === HK) $('hqd').close(); else location.reload(); };
  if (!HQS[hqId]) { hqId = ''; show(); }
}
$('cls').onclick = e => { const c = e.target.dataset.cl; if (c) { S.cl = +c; cellUI(); draw(); } };
for (const e of document.querySelectorAll('[data-on]')) e.onchange = () => { (S.ow ||= {})[e.dataset.on] = e.checked ? 1 : 0; draw(); if (e.checked && !S.f[e.dataset.on]) $(e.dataset.on).focus(); };
$('von').onchange = e => { S.vn = e.target.checked ? 0 : 1; vicOn(); draw(); };
$('vic').addEventListener('input', e => { const [i, j] = e.target.dataset.vc.split(','); S.vic[i][j] = e.target.value; if (j === '0') e.target.classList.toggle('need', !e.target.value); draw(); });
// 오타 찾기: 보고서 화면에 파란 글씨로 표시함. 한글 파일에는 색이 안 들어가고, 글은 앱 밖으로 보내지 않음
const TY = [[/됬/g, '됐'], [/됌/g, '됨'], [/않(?=되|된|됨|돼|됐)/g, '안 '], [/몇일/g, '며칠'], [/웬지/g, '왠지'], [/심페/g, '심폐'], [/제새동|재새동|재세동/g, '제세동'], [/병윈/g, '병원'], [/현쟝|헌장(?= ?(?:도착|확인|활동))/g, '현장'], [/구조대상쟈|구조데상자|구조대싱자/g, '구조대상자'], [/화제(?=가 발생|발생| 발생| ?진압| ?현장|경보)/g, '화재'], [/피헤/g, '피해'], [/쳐치/g, '처치'], [/이숑/g, '이송'], [/부주위/g, '부주의'], [/폭팔/g, '폭발'], [/찰가상/g, '찰과상'], [/휘발류/g, '휘발유'], [/쓰래기/g, '쓰레기'], [/베터리|밧데리/g, '배터리'], [/콘샌트/g, '콘센트'], [/스프링쿨러/g, '스프링클러'], [/엘레베이터|앨리베이터/g, '엘리베이터'], [/역활/g, '역할'], [/갯수/g, '개수'], [/금새/g, '금세'], [/일일히/g, '일일이'], [/부딛/g, '부딪'], [/뒤짚/g, '뒤집'], [/잠궈/g, '잠가'], [/잠궜/g, '잠갔'], [/치뤘/g, '치렀'], [/할께/g, '할게'], [/되요/g, '돼요']];
// 한글로 칠 것을 영어로 친 말: ghkwo → 화재. 글자가 딱 맞아떨어질 때만
const koKey = w => {
  const C = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ', V = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ', T = ' ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ', K = Object.fromEntries([...'rRseEfaqQtTdwWczxvg'].map((k, i) => [k, C[i]]).concat([...'koiOjpuPhynbml'].map((k, i) => [k, 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅛㅜㅠㅡㅣ'[i]]))), D = { ㅗㅏ: 'ㅘ', ㅗㅐ: 'ㅙ', ㅗㅣ: 'ㅚ', ㅜㅓ: 'ㅝ', ㅜㅔ: 'ㅞ', ㅜㅣ: 'ㅟ', ㅡㅣ: 'ㅢ', ㄱㅅ: 'ㄳ', ㄴㅈ: 'ㄵ', ㄴㅎ: 'ㄶ', ㄹㄱ: 'ㄺ', ㄹㅁ: 'ㄻ', ㄹㅂ: 'ㄼ', ㄹㅅ: 'ㄽ', ㄹㅎ: 'ㅀ', ㅂㅅ: 'ㅄ' };
  const J = [...w].map(c => K[c]); if (J.includes(undefined)) return ''; const isV = c => V.includes(c); let o = '', i = 0;
  while (i < J.length) { if (isV(J[i]) || !J[i + 1] || !isV(J[i + 1])) return ''; const c = J[i++]; let v = J[i++], t = ' '; if (J[i] && D[v + J[i]]) v = D[v + J[i++]];
    if (J[i] && !isV(J[i]) && !(J[i + 1] && isV(J[i + 1])) && T.includes(J[i])) { t = J[i++]; if (J[i] && !isV(J[i]) && !(J[i + 1] && isV(J[i + 1])) && D[t + J[i]]) t = D[t + J[i++]]; }
    o += String.fromCharCode(0xAC00 + (C.indexOf(c) * 21 + V.indexOf(v)) * 28 + T.indexOf(t)); }
  return o;
};
let okH = null;   // 보통 쓰는 한글 2350자. 여기에 없는 글자(홪, 쟣 등)는 잘못 친 것으로 봄
const odd = c => { if (!okH) { try { const b = []; for (let a = 0xB0; a <= 0xC8; a++) for (let z = 0xA1; z <= 0xFE; z++) b.push(a, z); okH = new Set(new TextDecoder('euc-kr').decode(new Uint8Array(b))); } catch (e) { okH = new Set(); } } return okH.size > 2000 && !okH.has(c) && c !== '찟'; };
// [자리, 길이, 고친 말]. 고친 말이 없으면 표시만 함
// 띄어쓰기 단어장. DA: 뒤에 하다/되다가 붙는 말, DN: 그 밖의 이름, DJ: 붙여 쓴 채로 두는 말
const DA = new Set('확인 발견 발생 신고 구조 구급 이송 진압 진화 투입 사용 요청 통제 실시 추락 인계 대피 조치 도착 출동 완료 처치 접수 전파 지시 지정 재지정 선언 활동 작업 이동 주행 운전 정차 주차 대기 수색 보행 등산 하산 취침 조사 치료 측정 고립 충돌 추돌 전도 전복 낙상 실족 익수 침수 붕괴 폭발 누출 연소 확대 전소 소실 파손 훼손 절단 골절 출혈 호소 의심 추정 판단 시도 제거 개방 파괴 차단 배연 주수 방수 살수 급수 지원 협조 협의 보고 연락 통보 안내 설명 진술 목격 접촉 평가 시행 유보 중단 재개 유지 관리 점검 정리 철수 귀소 복귀 배치 편성 동원 설치 작동 미작동 가동 해제 고정 결박 인양 견인 운반 하차 승차 탑승 동승 후송 전원 입원 퇴원 사망 부상 생존 회복 상실 소생 호흡 흡입 투여 주입 압박 지혈 세척 감시 경계 우회 진입 접근 탈출 탐색 검색 인명검색 구출 보호 격리 인솔 유도 요구 거부 동의 서명 기록 작성 촬영 종료 시작 시동 과열 합선 단락 발화 착화 점화 소각 취급 부주의 방치 조리 용접 절단 벌목 예초 정비 수리 공사 철거 이용 물놀이 수영 낚시 산행 채취 음주 졸음 이탈 침범 역주행 신호위반 미끄러짐 비철 잔화정리 응급처치 안전조치 초기진화 자체진화 인명대피 환자이송 교통통제 현장활동 상황전파 신고접수 출동요청 출동지령 화재조사 화재진압 연소확대 연소방지 심폐소생 구조완료 이송완료 진압완료 병원이송 자택이송 현장지휘 의료지도 지휘 유입 유출 배출 회수 확보 예상 예정 필요 가능 불가 불가능 관찰 재출동 추가 변경 통화 문의 상담 권고 조정 처리 분리 해체 결정 임무 수행'.split(' '));
const DN = new Set('현장 화재 사고 상황 신고자 신고인 환자 구조대상자 요구조자 부상자 사망자 사상자 운전자 동승자 탑승자 보행자 등산객 작업자 목격자 관계자 관계인 거주자 소유자 점유자 보호자 가족 부모 자녀 아들 배우자 남편 아내 친구 동료 일행 주민 이웃 직원 경찰 경찰관 군청 시청 도청 한전 병원 응급실 구급대 구조대 소방대 진압대 지휘팀 선착대 후착대 출동대 의소대 의용소방대 소방서 소방관 대원 구급대원 구조대원 구급차 구조차 펌프차 물탱크차 사다리차 굴절차 지휘차 소방차 헬기 소방헬기 닥터헬기 차량 승용차 화물차 트럭 버스 승합차 오토바이 이륜차 자전거 경운기 트랙터 굴착기 지게차 농기계 전동차 건물 주택 단독주택 공동주택 아파트 빌라 상가 공장 창고 축사 비닐하우스 컨테이너 사무실 식당 주방 거실 안방 화장실 욕실 계단 복도 옥상 옥탑 지하 지상 지붕 외벽 내벽 벽면 천장 천정 바닥 출입문 현관 현관문 창문 방화문 승강기 엘리베이터 보일러실 전기실 기계실 주차장 도로 고속도로 국도 지방도 갓길 차로 차선 중앙선 교차로 횡단보도 터널 교량 다리 교각 하천 저수지 계곡 호수 바다 해변 수심 제방 농로 임야 야산 산림 등산로 정상 능선 절벽 비탈길 논두렁 농수로 배수로 맨홀 우물 정화조 불꽃 화염 연기 불씨 잔불 잔화 화원 화점 담뱃불 담배꽁초 쓰레기 가스 가스레인지 도시가스 부탄가스 전기 전선 배선 콘센트 멀티탭 분전반 배전반 차단기 전기장판 전기히터 난로 화목보일러 보일러 에어컨 실외기 냉장고 세탁기 배터리 리튬배터리 기름 휘발유 경유 등유 식용유 유류 위험물 유해물질 화학물질 소화기 소화전 옥내소화전 옥외소화전 스프링클러 감지기 경보기 단독경보형감지기 자동화재탐지설비 비상벨 완강기 유도등 소방시설 호스 관창 들것 로프 구명환 구명조끼 구명보트 유압장비 유압스프레더 장비 인원 의식 호흡 맥박 혈압 체온 산소포화도 활력징후 심전도 심정지 심폐소생술 제세동 제세동기 통증 두통 흉통 복통 요통 어지러움 구토 경련 마비 발열 오한 저혈당 저체온증 열사병 화상 찰과상 열상 타박상 골절상 자상 창상 외상 출혈량 머리 이마 얼굴 가슴 복부 허리 척추 경추 골반 어깨 손목 손가락 발목 발가락 무릎 다리 허벅지 종아리 양손 왼쪽 오른쪽 좌측 우측 전방 후방 측면 정면 전면 후면 내부 외부 상부 하부 상단 하단 중앙 입구 출구 부근 인근 근처 주변 일대 지점 방향 방면 장소 위치 주소 시각 시간 원인 결과 상태 경위 내용 사항 이상 피해 인명피해 재산피해 인적사항 개요 당시 직후 직전 도중 최초 추가 유관기관 관계기관 응급의료센터 보건소 현장대응단 현장대응단장 현장안전점검관 지휘권 상황실 종합상황실 산림재난대응단 활동 안전 산소 산소마스크 기도 정맥로 부목 경추보호대 척추고정판 지혈대 붕대 거즈 약물 농약 음독 벌집 멧돼지 고양이 말벌 벌쏘임 여부 유무 정도 이유 목적 신원 연락처 나이 이름 구간 구역 사이 이후 이전 이내 열쇠 산책로 물 불 문 벽 산 태풍 호우 강풍 낙뢰 폭설 결빙 빙판길 눈길 빗길 안개 시야 신체 남성 여성 남자 여자 노인 어린이 학생 외국인 성인 영아 유아 임산부 치매 지병 고혈압 당뇨 뇌졸중 심근경색 처음 마지막 이용객 손님 업주 사장 인부 근로자 노동자 일부 전체 전부 다수 자택 본인 스스로 도움 물건 물품 집기 집기류 가재도구 가구 침대 이불 옷가지 비닐 플라스틱 목재 합판 샌드위치패널 판넬 철골 철근콘크리트 벽돌 구조물 적재물 낙하물 나무 가지 바위 토사 낙석 언론 보도 언론보도 화재보험 기상 특보 기상특보 온도 습도 풍향 풍속 오전 오후 새벽 저녁 야간 주간 사람 물체 상대방 상대차량 길 냄새 냄비 음식 음식물 전기난로 연통 불길 불티 어머니 아버지 할머니 할아버지 동생 아이 의사 휴대폰 텔레비전 건물주 집주인 열화상카메라 공기호흡기 무전기 물탱크 사다리 안전모 마스크 폭포 전망대 쉼터 이정표 표지판 호이스트 개활지 소방용수조사 지리조사 화재안전조사 옆집 뒷집 앞집'.split(' '));
const DJ = new Set('신고접수 출동지령 출동요청 상황전파 현장활동 현장지휘 안전유의 안전조치 응급처치 구조완료 병원이송 병원이송완료 이송완료 상황종료 진압완료 화재진압 화재조사 화재원인 사고원인 사고개요 피해상황 동원상황 상황보고 상황보고서 사고상황 화재상황 교통사고 산악사고 수난사고 승강기사고 추락사고 끼임사고 안전사고 고립사고 전도사고 추돌사고 충돌사고 폭발사고 창고화재 주택화재 공장화재 차량화재 축사화재 비닐하우스화재 기타화재 산불화재 발생개요 신체훼손 심정지유보 병원도착 출동인원 동원인원 동원장비 소방장비 소방차량 소방인력 구조인원 구조장비 구급활동 구조활동 진압활동 진화작업 구조작업 수색작업 복구작업 벌목작업 용접작업 인명검색 인명구조 인명대피 교통통제 연소확대 연소방지 초기진화 자체진화 의료지도 이송병원 이송구급대 환자이송 사고차량 피해차량 가해차량 지휘차량 구급차량 전기합선 전기공사 담배꽁초 지하주차장 지상주차장 운전부주의 차량운전자 의식상실 의식저하 의식장애 호흡곤란 호흡정지 산소투여 기도확보 기도유지 활력징후측정 정맥로확보 현장도착시각 신고시각 신고시간 도착시간 도착시각 발생시간 발생시각 출동시간 출동시각 신고내용 출동차량 전기차량 화물차량 승용차량 안전관리 안전점검 안전관리자 시설관리 관리사무소 관리실 작업현장 사고현장 화재현장 공사현장 공사장 작업장 사고지점 사고장소 화재장소 사고당시 화재당시 현장상황 현장사진 도로통제 차량통제 접근통제 정상작동 이상유무 작동유무 인명피해 부상정도 구조상황 구조대장 구급대장 소방서장 안전센터 지역대 산림청 산림과 재산피해 조치사항 건물구조 접수시간 상황보고서 사고상황보고서 화재상황보고서 구조상황보고서 구급상황보고서 낙상사고 접촉사고 다수사상자 소방시설설치 가스보일러 기름보일러 개인 개개인 구조조정 남자친구 여자친구 도중하차 바다낚시 바로바로 밭머리 보호관찰 보호조치 새벽같이 우물우물 우회전 좌회전 음주운전 졸음운전 전원주택 정면충돌 측면충돌 후면추돌 지하상가 화재경보기 가지가지 빠짐없이 불가피해 결정전 탐색전 평가전 가스등 전기전도 금산분리 주변머리 저녁내 조리개 필요시 현장안전 현장조치'.split(' '));
const DX = '있음 있어 있고 있으나 있으며 있었음 있었으나 있다 있습니다 있던 있는 있을 없음 없어 없고 없이 없으나 없으며 없었음 없었으나 없다 없습니다 없던 없는 없을 인한 인해 인하여 위한 위해 위하여 대한 대해 대하여 관한 의한 의해 의하여 따른 따라 통해 통하여 함께 모두 다시 바로 즉시 계속 이미 같이 먼저 직접 크게 심하게 급히 빠진 빠져 빠짐 넘어진 넘어져 넘어짐 쓰러진 쓰러져 쓰러짐 떨어진 떨어져 떨어짐 끼인 끼어 끼임 끼여 갇힌 갇혀 갇힘 다친 다쳐 다침 깔린 깔려 깔림 물린 물려 물림 쏘인 쏘여 쏘임 보이는 보이고 보임 보여 옮긴 옮겨 옮김 들어간 들어가 나온 나와 나옴 나는 타는 불타는 걸려 걸린 막힌 막혀 부딪힌 부딪혀 부딪힘 미끄러진 미끄러져 않은 않는 않고 않아 않음 않았음 못한 못하고 못함 입음 입은 입어 입고 마신 마셔 마심 번진 번져 번짐 꺼진 꺼짐 꺼져 잃은 잃고 잃어 올라간 올라가 내려온 내려와 내려가 누워 앉아 숨진 숨져 열어 열고 열린 닫힌 잠긴 잠겨 찾아 찾음 묶인 묶여 빠졌음 넘어졌음 쓰러졌음 떨어졌음 다쳤음 갇혔음 입었음 받은 받던 검은 휩쓸린 타던 놓인 쌓인 세워진 부러진 멈춘 고인 새는 받고 받아 받음 받았음 받았으나 휩쓸려 휩쓸림 새어 새고 번지고 번지는 놓고 멈춰 멈춤 부러져 부러짐 꺼내 꺼냄 끄고 끔 나가 나감 알고 모르고'.split(' ');
const DV = ['한바 하였던바 했던바 하고 하여 하며 하면서 하지 하기 하는 하던 하였다 하였음 하였으나 하였으며 하였고 하였던 하자 하도록 하려고 하려 하면 하다 하다가 하거나 하나 하므로 하여서 하지만 함 한 할 합니다 했다 했음 했으나 했으며 했고 했던 했습니다 해 해서 해야 한다 하였습니다 하였을 했을 함에 함을 함이 하기에 하기로', '된바 되고 되어 되며 되면서 되지 되기 되는 되던 되었다 되었음 되었으나 되었으며 되었고 되었던 되도록 되면 되다 되거나 되어서 되지만 되므로 되었습니다 됨 된 될 됐다 됐음 됐으나 됐으며 됐고 됐던 됐습니다 된다 돼 됨에 됨을', '시킴 시키고 시켜 시킨 시켰음 시킬 시키는'].join(' ').split(' ').sort((a, b) => b.length - a.length);
const DP = '에게서 으로서 으로써 으로부터 로부터 에서는 에서도 에서의 까지는 들에게 들이 들을 들은 들의 들과 들도 은 는 이 가 을 를 에 에서 에게 의 와 과 도 만 로 으로 로서 로써 부터 까지 보다 처럼 마다 이나 이며 이고 인 임 이다 이었음 였음 이었던 이던 에는 에도 하에 측 측에 측에서 측이 들 별 별로 용'.split(' ').sort((a, b) => b.length - a.length);
const jong = w => (w.charCodeAt(w.length - 1) - 0xAC00) % 28, bat = (w, p) => { const j = jong(w); return /^(은|을|이|과|이나|이며|이고|이다|이었음|이었던|이던)$/.test(p) ? j > 0 : /^(는|를|가|와|였음)$/.test(p) ? !j : /^으로/.test(p) ? j > 0 && j !== 8 : /^로/.test(p) ? !j || j === 8 : true; };
const isMod = w => /(한|할|하는|하던|하였던|했던|하였을|했을|된|될|되는|되던|되었던|됐던|시킨|시킬|시키는)$/.test(w), XM = new Set('있던 있는 있을 없던 없는 없을 빠진 넘어진 쓰러진 떨어진 끼인 갇힌 다친 깔린 물린 쏘인 보이는 옮긴 들어간 나온 나는 타는 불타는 걸린 막힌 부딪힌 미끄러진 않은 않는 못한 입은 마신 번진 꺼진 잃은 올라간 내려온 숨진 열린 닫힌 잠긴 묶인 번지는 받은 받던 검은 휩쓸린 타던 놓인 쌓인 세워진 부러진 멈춘 고인 새는'.split(' '));
const dRe = /^[가-힣]{1,4}(소방서|소방서장|119안전센터|안전센터|지역대|센터|구급대|구조대|출동대|지휘|지휘팀|의소대|군청|시청|경찰서|병원)$/, dN = w => DN.has(w) || DA.has(w) || DJ.has(w) || dPl.has(w) || dRe.test(w) && dPl.has(w.replace(/(소방서장?|119안전센터|안전센터|지역대|센터|구급대|구조대|출동대|지휘팀?|의소대|군청|시청|경찰서|병원)$/, ''));
let DNN; const DL = new Set('내부 외부 부근 인근 근처 주변 일대 당시 직후 직전 도중 여부 입구 출구 방향 방면 이후 이전 사이 상태 지점 상부 하부 전체 일부'.split(' '));
// 어절 하나를 읽음: [끝난 뒤 상태]. n 이름, m 꾸미는 말, e 끝난 말, p 조사 붙음
function dUnit(w, st) {
  const R = new Set(), N = dN(w); if (N && w.length > 1) R.add(DA.has(w) || [...DA].some(a => a.length > 1 && w.endsWith(a) && DJ.has(w)) ? 'a' : 'n');
  if (st === 'n' || st === 'a') { let b = w; for (const p of DP) if (w.endsWith(p) && dN(w.slice(0, -p.length))) { b = w.slice(0, -p.length); break; } DNN = !DA.has(b) && !DL.has(b) && !DJ.has(b); } else DNN = false;
  if (DNN) R.clear();
  if (DX.includes(w)) R.add(XM.has(w) ? 'm' : 'e');
  if (!DNN) for (const p of DP) if (w.endsWith(p)) { const b = w.slice(0, -p.length); if (dN(b) && bat(b, p) && (b.length > 1 || /^(은|는|이|을|를|에|에서|으로|로)$/.test(p))) R.add(p === '인' || p === '이던' || p === '이었던' ? 'm' : 'p'); }
  for (const v of DV) if (w.endsWith(v)) { const b = w.slice(0, -v.length); if (DA.has(b) || DJ.has(b) && [...DA].some(a => b.endsWith(a))) R.add(isMod(v) ? 'm' : 'e'); }
  let m; if (st === 'm' && w !== '바' && /^(것|바|때|곳|채|뒤|후|중|수|점)(은|는|이|가|을|를|에|에서|으로|로|도|의|과|와)?$/.test(w)) R.add('p');
  if (st === 'a' && /^(중|후|시|전|뒤)(에|에는|에도|부터|까지|인|이던|임|이었음)?$/.test(w)) R.add(/(인|이던)$/.test(w) ? 'm' : 'p');
  if ((st === 'n' || st === 'a') && /^(위|안|앞|옆|밖|뒤|밑|속)(에|에서|으로|로|의|에는|쪽|쪽에|쪽으로|쪽에서)$/.test(w)) R.add('p');
  if ((st === 'n' || st === 'a') && /^(내|외|등|및)$/.test(w)) R.add('e');
  if (st === '#' && (m = /^(명|대|건|층|차|분|회|개|동|세|마리|미터)(.*)$/.exec(w)) && (!m[2] || DP.includes(m[2]) && bat(m[1], m[2]))) R.add('p');
  return R;
}
let dPl = new Set();
const dMemo = new Map();
// 붙여 쓴 덩어리를 아는 말로만 남김없이 나눌 수 있으면 나눈 것을 돌려줌
function dSplit(t, num) {
  const key = (num ? '#' : '') + t; if (dMemo.has(key)) return dMemo.get(key);
  const n = t.length, B = Array.from({ length: n + 1 }, () => ({})); B[0][num ? '#' : 's'] = [0, []];
  for (let i = 0; i < n; i++) for (const [st, [c, L]] of Object.entries(B[i])) for (let j = Math.min(n, i + 12); j > i; j--) { const w = t.slice(i, j); for (const r of dUnit(w, st)) { const k = c + 100 - (w.length ** 2) / 10 + (w.length === 1 ? 8 : 0); if (!B[j][r] || k < B[j][r][0]) B[j][r] = [k, [...L, w]]; } }
  const E1 = Object.values(B[n]).sort((a, b) => a[0] - b[0])[0], o = E1 && E1[1].length > 1 ? E1[1].join(' ') : ''; dMemo.set(key, o); return o;
}
const dPlaces = () => { const q = [...new Set([...(((S.f.addr || '') + ' ' + ST.map(s => s.k + ' ' + s.lb).join(' ')).match(/[가-힣]{2,}/g) || []), ...'대전 세종 서울 무주 영동 옥천 전주 청주 익산 완주'.split(' '), ...Object.values(HQS).map(h => h.n.slice(0, -3))])]; if (q.join() !== [...dPl].join()) { dPl = new Set(q); dMemo.clear(); } };
const dFind = t => { const L = []; for (const m of t.matchAll(/[가-힣]{3,}/g)) { const o = dSplit(m[0], /[\d○]$/.test(t.slice(0, m.index))); if (o) L.push({ i: m.index, n: m[0].length, r: o }); } for (const m of t.matchAll(/(^|[^가-힣])(옆)(건물|주택|창고|차량|공장|상가|세대|비닐하우스)/g)) { const i = m.index + m[1].length; if (!L.some(f => i < f.i + f.n && f.i < i + 1 + m[3].length)) L.push({ i, n: 1 + m[3].length, r: '옆 ' + m[3] }); } return L.sort((a, b) => a.i - b.i); };
// sp: 직접 쓴 글이면 띄어쓰기도 봄
function typos(t, sp) {
  const L = [], add = (i, n, r) => { if (!L.some(q => i < q.i + q.n && q.i < i + n)) L.push({ i, n, r }); };
  for (const [re, to] of TY) for (const m of t.matchAll(re)) add(m.index, m[0].length, to);
  for (const m of t.matchAll(/[A-Za-z]{4,}/g)) { if (!/^[a-z]/.test(m[0])) continue; const k = koKey(m[0]); if (k.length > 1 && !/^wifi$/i.test(m[0]) && ![...k].some(odd)) add(m.index, m[0].length, k); }
  for (const m of t.matchAll(/([가-힣]{2,}) +\1(?![가-힣])/g)) if (!/[가-힣]/.test(t[m.index - 1] || '') && !/^(바로|계속|점점|서로|매우|아주)$/.test(m[1])) add(m.index, m[0].length, m[1]);
  for (const m of t.matchAll(/[ㄱ-ㅎㅏ-ㅣ]+/g)) if (!/^ㅇ+$/.test(m[0])) add(m.index, m[0].length);   // ㅇㅇ은 이름을 가린 것으로 봄
  for (const m of t.matchAll(/[가-힣]/g)) if (odd(m[0])) add(m.index, 1);
  if (sp) for (const f of dFind(t)) add(f.i, f.n, f.r);
  return L.sort((a, b) => a.i - b.i);
}
const ckAll = () => [...['spot', 'kind', 'target', 'cause', 'sum', 'hurt', 'loss', 'ins', 'fac', 'press'].filter(k => S.f[k] && !(S.ty && NOT.includes(k)) && !(k === 'spot' && !S.ty)).map(k => [S.f, k, () => $(k)]), ...S.a.map((a, i) => [a, 'x', () => document.querySelector(`[data-a="${i},x"]`)]), ...(S.ty && !S.vn ? S.vic.flatMap((r, i) => VC().filter(q => q[0]).map(q => [r, q[0], () => document.querySelector(`[data-vc="${i},${q[0]}"]`)])) : [])];
let CK = [], ckT = 0;
const SPK = ['spot', 'cause', 'sum', 'hurt', 'loss', 'press', 'x'];
function ckShow() {
  dPlaces();
  CK = ckAll().flatMap(([o, k, el]) => { const t = String(o[k] || ''); return typos(t, SPK.includes(k)).map(f => ({ ...f, o, k, t, el })); });
  const own = ckAll().filter(q => SPK.includes(q[1])).map(([o, k]) => String(o[k] || ''));
  const w = document.createTreeWalker($('paper'), 4), N = []; while (w.nextNode()) if (!w.currentNode.parentElement.closest('button,.tyb')) N.push(w.currentNode);
  for (const n of N) { const t = n.data, L = typos(t, t.trim().length > 2 && own.some(x => x.includes(t.trim()))); if (!L.length) continue; const h = document.createElement('span'); let p = 0; for (const f of L) { h.append(t.slice(p, f.i)); const b = document.createElement('b'); b.className = 'tyb'; b.textContent = t.substr(f.i, f.n); h.append(b); p = f.i + f.n; } h.append(t.slice(p)); n.replaceWith(...h.childNodes); }
  $('ckl').innerHTML = CK.map((f, i) => { const a = f.t.slice(0, f.i).match(/[^\s]{0,8}$/)[0], b = f.t.slice(f.i + f.n).match(/^[^\s]{0,8}/)[0]; return `<div class="ck"><span>${E(a)}<b class="tyb">${E(f.t.substr(f.i, f.n))}</b>${E(b)}${f.r ? ` → ${E(a + f.r + b)}` : ''}</span><button type="button" data-ck="${i}">${f.r ? '고치기' : '가서 보기'}</button></div>`; }).join('');
  say('cks', CK.length ? `오타나 띄어쓰기를 볼 곳이 ${CK.length}곳 있습니다. 보고서의 파란 글씨입니다` : '');
}
const ckSoon = () => { clearTimeout(ckT); ckT = setTimeout(ckShow, 700); };   // 치는 동안에는 기다림
$('ckl').onclick = e => { const f = CK[e.target.dataset.ck]; if (!f) return; if (f.o[f.k] !== f.t) return ckShow(); if (f.r) { f.o[f.k] = f.t.slice(0, f.i) + f.r + f.t.slice(f.i + f.n); form(); showVic(); ckShow(); return; } go('in'); const el = f.el(); if (el) { el.focus(); el.setSelectionRange?.(f.i, f.i + f.n); el.scrollIntoView({ block: 'center' }); } };
$('otx').onclick = () => $('otd').close(); $('otf').onsubmit = e => { e.preventDefault(); addOt($('ott').value); };
// 쓰던 보고서가 남아 있고 마지막으로 쓴 지 30분이 넘었으면, 이어 쓸지 새로 쓸지 물어봄 (여럿이 쓰는 PC에서 앞사람 것이 섞이지 않게)
for (const n of ['input', 'change', 'click']) $('in').addEventListener(n, () => { S.ts = Date.now(); }, true);
function askOld() {
  const f = S.f, used = f.addr || f.writer || f.t0 || f.kind || S.pn || S.a.some(a => tm(a.t)); if (!hqId || !used || Date.now() - (S.ts || 0) < 18e5) return;
  $('olt').textContent = [`${TYN[S.ty || '']} 보고서`, f.date && day(f.date), f.addr, f.writer && `작성자 ${f.writer}`].filter(Boolean).join(' / '); $('old').showModal();
}
$('oly').onclick = () => $('old').close(); $('oln').onclick = () => { wipe(); $('old').close(); }; $('old').addEventListener('close', () => { S.ts = Date.now(); keep(); });
// ---------- 시작 ----------
(async () => {
  try { const d = JSON.parse(localStorage.getItem(KEY('report_draft')) || 'null'); if (d?.v?.length === 7) d.v.splice(3, 0, 0, 0);   // 사다리, 굴절이 없던 때 적어 둔 것
    if (d?.a?.length === 1 && !tm(d.a[0].t)) delete d.a;   // 조치사항을 안 쓴 옛 내용은 새 기본 순서로
    for (const a of d?.a || []) a.x = a.x.replace(new RegExp(`^(${ST.map(s => s.k).join('|')})대(?= 현장 도착)`), '$1출동대');   // 앞 판에서 쓰던 이름
    if (d?.p?.length === 5) d.p.splice(4, 0, 0);   // 산림재난대응단이 없던 때 적어 둔 것
    if (d?.ty && !d.vic) for (const k of NONE) if (d.f?.[k] === '해당 없음') d.f[k] = '';   // 앞 판에서 채워 둔 것
    if (d?.f) S = { ...fresh(), ...d, p: PP.map((_, i) => d.p?.[i] || 0), v: VV.map((_, i) => d.v?.[i] || 0), ow: d.ow || { own: d.f.own ? 1 : 0, occ: d.f.occ ? 1 : 0 } }; if (HQ.tg && S.f.unit === MAIN) merge(true); if (S.ty) cmdTxt(); else command(); } catch (e) {}
  tyUI(); form(); go('in'); loadPics(); askOld(); if (S.wr && S.wr === AT() + S.f.addr && !S.f.alert) alertAgain(); if (S.pos) { makeMap(); } stations().then(() => { if (S.pos && !mapB) makeMap(); }).catch(() => {});
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
