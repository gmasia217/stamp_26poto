// ===== 여기만 수정하면 됩니다 =====
// 주연: key는 index.html의 cast1~4, 이름은 index.html과 똑같이 적어야 집계됩니다.
const MAIN = [
  [ // 첫째 줄
    { key:'cast1', ko:'오페라의 유령', en:'The Phantom of the Opera', actors:['최재림','전동석','박강현'], img:'phantom' },
    { key:'cast2', ko:'크리스틴', en:'Christine Daaé', actors:['이해원','최선호'], img:'christine' }
  ],
  [ // 둘째 줄
    { key:'cast3', ko:'라울', en:'Raoul, Vicomte de Chagny', actors:['송원근','김성식'], img:'raoul' },
    { key:'cast4', ko:'칼롯타', en:'Carlotta Giudicelli', actors:['에블린','한보라'], img:'carlotta' }
  ]
];
// 조연: name에 배우 이름을 넣으세요.
const SUPPORT = [
  { ko:'무슈 앙드레', en:'Monsieur André', name:'윤영석', img:'andre' },
  { ko:'무슈 피르맹', en:'Monsieur Firmin', name:'이상준', img:'firmin' },
  { ko:'마담 지리', en:'Madame Giry', name:'김아선', img:'giry' },
  { ko:'피앙지', en:'Ubaldo Piangi', name:'이상문', img:'piangi' },
  { ko:'멕 지리', en:'Meg Giry', name:'조하린', img:'meg' }
];

// ===== 좌석 배치 (index.html과 동일) =====
const range = (a,b) => Array.from({length:b-a+1}, (_,i) => a+i);
const gap = n => Array(Math.max(n,0)).fill(null);
const left = (arr,n) => [...gap(n-arr.length), ...arr];
const right = (arr,n) => [...arr, ...gap(n-arr.length)];
const tag = (arr,b) => arr.map(n => n === null || n === 'h' ? n : { b, n });
const row = (L,C,R) => [...tag(L,'A구역'), 'a', ...tag(C,'B구역'), 'a', ...tag(R,'C구역')];

const l1 = [8,7,6,6,6,4,3], r1 = [41,42,43,43,44,45,46];
const ZONES = [
  { name:'1층', label:'1F', rows: range(1,22).map(i => row(
      left(range(l1[i-1] || 1, 15), 15),
      i % 2 ? ['h', ...range(16,31)] : range(16,32),
      right(range(34, r1[i-1] || 48), 15))) },
  { name:'2층', label:'2F', rows: range(1,10).map(i => row(
      left(range(i >= 6 && i <= 9 ? 3 : 1, 15), 15),
      i <= 5 ? range(16,31) : i === 6 ? [null,'h',...range(16,29)] : i === 7 ? [null,'h',...range(16,28)] : [null,null,...range(16,28)],
      right(range(32, i <= 6 ? 46 : 44), 15))) },
  { name:'3층', label:'3F', rows: [[2,47],[2,47],[5,44],[1,47],[1,47],[1,48]].map(([s,e], i) => row(
      left(range(s,16), 16),
      i === 5 ? [...range(17,23), null, null, ...range(24,30)] : range(17,32),
      right(range(33,e), 16))) }
];

// ===== 데이터 (관극 기록 앱과 같은 저장소) =====
function readState() {
  try { return JSON.parse(localStorage.getItem('phantom_tracker_v1')) || {}; }
  catch (e) { return {}; }
}
// 같은 날짜·시간 기록은 좌석이 입력된 것 하나만 셉니다.
function validRecords(records) {
  const map = new Map();
  records.forEach(r => {
    const k = r.date + '_' + r.time;
    const prev = map.get(k);
    if (!prev || (!(prev.seatRow && prev.seatNum) && r.seatRow && r.seatNum)) map.set(k, r);
  });
  return [...map.values()];
}

// ===== 그리기 =====
const $ = id => document.getElementById(id);
const FRAME = (w,h) => {
  const path = (p,c) => `M${p+c} ${p}H${w-p-c}Q${w-p-c} ${p+c} ${w-p} ${p+c}V${h-p-c}Q${w-p-c} ${h-p-c} ${w-p-c} ${h-p}H${p+c}Q${p+c} ${h-p-c} ${p} ${h-p-c}V${p+c}Q${p+c} ${p+c} ${p+c} ${p}Z`;
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><path d="${path(1,11)}" fill="#04050a" stroke="#b9995f" stroke-width="1.5"/><path d="${path(6,9)}" fill="none" stroke="#7d6a45" stroke-width="1"/></svg>`;
};
const actorHtml = (name, file, small, count) => `
  <div class="actor">
    <div class="frame">${small ? FRAME(110,158) : FRAME(128,184)}
      <div class="photo" data-src="assets/${file}.jpg"></div>
      <div class="name">${name}</div>
    </div>${count || ''}
  </div>`;
const roleHtml = (role, inner) => `<div class="role"><h3>${role.ko}</h3><p>${role.en}</p><div class="actors">${inner}</div></div>`;

function render() {
  const state = readState();
  const records = validRecords(state.records || []);

  MAIN.forEach((roles, i) => {
    $('row' + (i+1)).innerHTML = roles.map(role => roleHtml(role, role.actors.map((name, j) => {
      const mine = records.filter(r => r[role.key] === name).length;
      const count = `<div class="count" data-key="${role.key}" data-name="${name}">${mine ? `<b>${mine}</b>` : ''}<span>/ 0</span></div>`;
      return actorHtml(name, `${role.img}_${j+1}`, false, count);
    }).join(''))).join('');
  });
  $('row3').innerHTML = SUPPORT.map(s => roleHtml(s, actorHtml(s.name, s.img, true))).join('');

  const seats = {};
  records.forEach(r => {
    if (!r.seatZone || !r.seatRow || !r.seatNum) return;
    const k = [r.seatZone, r.seatBlock || '', String(r.seatRow).toUpperCase(), r.seatNum].join('-');
    seats[k] = (seats[k] || 0) + 1;
  });
  $('seatMap').innerHTML = ZONES.map(z => `<div class="floor-label">${z.label}</div><div class="floor">${
    z.rows.map((cells, i) => `<div class="seat-row">${cells.map(c => {
      if (c === 'a') return '<i class="aisle"></i>';
      if (c === 'h') return '<i class="half"></i>';
      if (c === null) return '<i class="blank"></i>';
      const n = seats[[z.name, c.b, i+1, c.n].join('-')] || 0;
      return `<i class="seat${n ? ' v' + Math.min(n,4) : ''}"></i>`;
    }).join('')}</div>`).join('')
  }</div>`).join('');

  $('myTotal').textContent = records.length || '';
  renderTotals(state.schedule || []);
}

function renderTotals(schedule) {
  document.querySelectorAll('.count').forEach(el => {
    const n = schedule.filter(s => s[el.dataset.key] === el.dataset.name).length;
    el.querySelector('span').textContent = '/ ' + n;
  });
  $('allTotal').textContent = '/ ' + schedule.length;
}

// html2canvas는 object-fit을 지원하지 않아, 사진을 액자 비율에 맞춰 미리 자릅니다.
function loadPhoto(box) {
  return new Promise(done => {
    const img = new Image();
    img.onload = () => {
      const w = box.clientWidth * 3, h = box.clientHeight * 3;
      const cv = document.createElement('canvas');
      cv.width = w; cv.height = h;
      const ctx = cv.getContext('2d');
      const s = Math.max(w / img.width, h / img.height);
      ctx.drawImage(img, (w - img.width*s) / 2, (h - img.height*s) / 2, img.width*s, img.height*s);
      const out = new Image();
      out.onload = done;
      out.src = cv.toDataURL('image/jpeg', .92);
      box.appendChild(out);
    };
    img.onerror = done; // 사진이 없으면 빈 액자로 둡니다.
    img.src = box.dataset.src;
  });
}

function addCorners() {
  const art = '<path d="M8 104V8H104M16 62V16H62M16 16L48 48M30 16Q52 18 48 48Q18 52 16 30M8 78q22 0 14 14t-14 0M78 8q0 22 14 14t0-14" fill="none" stroke="#777f95" stroke-width="2"/>';
  [['top','left','1 1'],['top','right','-1 1'],['bottom','left','1 -1'],['bottom','right','-1 -1']].forEach(([v,h,s]) => {
    const img = new Image();
    img.className = 'corner';
    img.style[v] = img.style[h] = '14px';
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="110" height="110"><g transform="translate(55 55) scale(${s}) translate(-55 -55)">${art}</g></svg>`);
    $('capture-area').appendChild(img);
  });
}

async function save(btn) {
  btn.disabled = true;
  btn.textContent = '이미지 생성 중...';
  try {
    await document.fonts.ready;
    const canvas = await html2canvas($('capture-area'), { scale:2, backgroundColor:'#090e1d', windowWidth:1880, logging:false });
    const blob = await new Promise(r => canvas.toBlob(r, 'image/png'));
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = '오페라의유령_정산판.png';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  } catch (e) {
    console.error(e);
    alert('이미지 저장에 실패했습니다.');
  }
  btn.disabled = false;
  btn.textContent = '이미지로 저장하기';
}

addCorners();
render();
const photos = Promise.all([...document.querySelectorAll('[data-src]')].map(loadPhoto));
const captureBtn = document.querySelector('.btn-capture');
captureBtn.addEventListener('click', async () => { await photos; save(captureBtn); });
// 저장된 스케줄이 없거나 오래됐을 수 있어 최신 파일을 다시 읽습니다.
fetch('schedule.json?t=' + Date.now())
  .then(r => r.ok ? r.json() : Promise.reject())
  .then(renderTotals)
  .catch(() => {});
