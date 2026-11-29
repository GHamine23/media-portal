/* المعايشة التربوية — واجهة المربي والمشرف العام (تطبيق تيليجرام المصغّر) */
{
const CFG = window.MUAYSHA_CFG || { api: '' };
const TG = window.Telegram && Telegram.WebApp && Telegram.WebApp.initData ? Telegram.WebApp : null;
const DEMO = !CFG.api || !TG;
const DAY = 864e5;
const MODES = ['مكالمة صوتية', 'مكالمة مرئية', 'رسائل مكتوبة'];
const DN = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const MN = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

/* ---------- البيانات ---------- */
let DB = null; // {me, users, students, groups, axes, notifs, sem}
const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const now = () => new Date();
const iso = d => new Date(d).toISOString();
function seed() {
  const base = new Date(); base.setHours(0, 0, 0, 0);
  const at = (days, h, m = 0) => { const x = new Date(+base + days * DAY); x.setHours(h, m, 0, 0); return iso(x); };
  const groups = [['g1', 'الإيماني'], ['g2', 'البرنامج'], ['g3', 'الجماعة'], ['g4', 'الشخصية'], ['g5', 'الرسالي والعملي'], ['g6', 'الحياة الشخصية']].map(([id, name]) => ({ id, name }));
  const A = [['g1', 'heart', 'المعاني القلبية'], ['g1', 'salah', 'الصلاة'], ['g1', 'quran', 'الارتباط بالقرآن'], ['g2', 'courses', 'المقررات: إنجازها وفهمها والتفاعل معها'], ['g2', 'meet', 'التفاعل في اللقاءات والأنشطة'],
    ['g3', 'merge', 'الاندماج مع المجموعة'], ['g3', 'infl', 'تأثيره في أصحابه'], ['g3', 'rel', 'العلاقة مع المشرف'], ['g4', 'clear', 'وضوح الشخصية'], ['g4', 'eager', 'الإقبال على البرنامج'], ['g4', 'amana', 'الأمانة'],
    ['g5', 'vision', 'وضوح الرؤية الإصلاحية'], ['g5', 'try', 'الرغبة في التجربة العملية'], ['g5', 'time', 'الإتاحة من ناحية الوقت'], ['g5', 'social', 'التفاعل في وسائل التواصل'],
    ['g6', 'home', 'بيئة المنزل ووضع الأسرة'], ['g6', 'hobby', 'الهوايات والاهتمامات'], ['g6', 'skills', 'المهارات والتجارب العملية']].map(([g, id, name]) => ({ id, g, name }));
  const me = { id: 1, name: 'أ. محمد', role: 'mentor', dur: 60, av: { 0: [[1200, 1320]], 1: [[1200, 1320]], 2: [[1200, 1320]], 3: [[1200, 1320]], 4: [[1200, 1320]] }, remind: { day: true, hour: true } };
  const mk = (id, name, tg, avail, next, meets, notes) => ({ id, mentor: 1, name, tg, avail, next, meets: meets.map((m, i) => ({ id: id + 'm' + i, ...m })), notes: notes.map((n, i) => ({ id: id + 'n' + i, ax: n[0], at: n[1], text: n[2], mid: n[3] != null ? id + 'm' + n[3] : null })) });
  const S = [
    mk('yusuf', 'يوسف', 'yusuf_ithmar', [{ d: 0, m: 1200 }, { d: 2, m: 1200 }], at(0, 20), [
      { at: at(-20, 20), mode: 'مكالمة مرئية', dur: 42, sum: 'تحدثنا عن انقطاعه عن الورد، وكان صريحًا في أن السبب ضغط الاختبارات. اتفقنا على نصف حزب يوميًّا.' },
      { at: at(-40, 20), mode: 'مكالمة صوتية', dur: 30, sum: 'لقاء تعارف أول، تعرفت فيه على ظروفه الدراسية وأسرته.' }],
      [['quran', at(-40, 20), 'انقطع عن ورده أكثر من أسبوعين بسبب الاختبارات.', 1], ['quran', at(-20, 20), 'عاد إلى الورد لكنه غير منتظم. اتفقنا على نصف حزب يوميًّا مهما كان الضغط.', 0],
        ['heart', at(-20, 20), 'يشعر بجفاف في قلبه منذ بدأت الاختبارات، ويحتاج عناية بهذا الجانب.', 0], ['infl', at(-40, 20), 'أصحابه في المجموعة يرجعون إليه ويثقون برأيه.', 1],
        ['home', at(-40, 20), 'يعيش مع أهله، وهو الأكبر بين إخوته، وعلاقته بوالده قوية.', 1], ['skills', at(-40, 20), 'عنده مهارة جيدة في التصميم، وشارك في تنظيم فعاليات طلابية في جامعته.', 1]]),
    mk('hamza', 'حمزة', 'hamza_ith', [{ d: 1, m: 1260 }, { d: 3, m: 1260 }], at(1, 21), [{ at: at(-13, 21), mode: 'مكالمة صوتية', dur: 35, sum: 'تحدثنا عن قلة مشاركته في اللقاءات.' }],
      [['meet', at(-13, 21), 'قليل المشاركة في اللقاءات، وذكر أنه يستحيي من الحديث أمام المجموعة.', 0]]),
    mk('salem', 'سالم', 'salem_99', [{ d: 2, m: 1260 }, { d: 4, m: 1200 }], at(4, 20), [{ at: at(-12, 20), mode: 'مكالمة صوتية', dur: 50, sum: 'اتضح أنه يسهر على العمل حتى الفجر.' }],
      [['salah', at(-27, 20), 'محافظ على الصلوات في وقتها.'], ['salah', at(-12, 20), 'ترك صلاة الفجر في وقتها أكثر من أسبوع بسبب سهره على العمل.', 0]]),
    mk('abdullah', 'عبد الله', 'abdullah_k', [{ d: 0, m: 1260 }, { d: 3, m: 1200 }], at(-10, 21), [{ at: at(-28, 21), mode: 'رسائل مكتوبة', dur: 20, sum: 'لقاء قصير بالرسائل لأنه كان مسافرًا.' }],
      [['eager', at(-28, 21), 'إقباله على البرنامج ضعف بعد سفره.', 0]]),
    mk('omar', 'عمر', 'omar_ith', [{ d: 3, m: 1200 }], at(3, 20), [{ at: at(-11, 20), mode: 'مكالمة مرئية', dur: 38, sum: 'لقاء جيد.' }], [['courses', at(-11, 20), 'متميز في المقررات، ويلخص كل مقرر بعد إنهائه.', 0]]),
    mk('anas', 'أنس', 'anas_ith', [{ d: 1, m: 1200 }, { d: 4, m: 1260 }], null, [], []),
    mk('bilal', 'بلال', 'bilal_ith', [{ d: 2, m: 1200 }, { d: 3, m: 1260 }], null, [], [])];
  return { me, users: [me, { id: 2, name: 'أ. خالد', role: 'mentor' }, { id: 9, name: 'المشرف العام', role: 'admin' }, { id: 7, name: 'أ. عبد الرحمن', role: 'pending' }], students: S, groups, axes: A,
    notifs: [{ id: 'n1', to: 'all', by: 'المشرف العام', at: iso(new Date(+base - DAY)), text: 'بارك الله فيكم. نرجو أن ينهي كل مربٍّ لقاءً فرديًّا مع كل طالب قبل نهاية الأسبوع القادم.', read: [] }], sem: 'الفصل السابع' };
}
const demoKey = 'muaysha-demo-v1';
const loadDemo = () => { let d = null; try { const j = localStorage.getItem(demoKey); if (j) d = JSON.parse(j); } catch (_) {} d = d || seed(); d.me = d.users.find(u => u.id === d.me.id) || d.users[0]; return d; };
const saveDemo = () => { try { localStorage.setItem(demoKey, JSON.stringify(DB)); } catch (_) {} };
async function call(fn, ...args) {
  if (DEMO) { saveDemo(); return null; }
  const r = await fetch(CFG.api, { method: 'POST', body: JSON.stringify({ fn, args, init: TG.initData }), redirect: 'follow', credentials: 'omit' });
  const j = await r.json(); if (j.error) throw new Error(j.error); return j.result;
}
const save = async (fn, ...a) => { try { await call(fn, ...a); } catch (e) { toast('لم يُحفظ التعديل: ' + e.message); } };
const saveStudent = s => save('saveStudent', s);

/* ---------- أدوات ---------- */
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const D0 = d => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
const dd = x => Math.round((D0(x) - D0(now())) / DAY);
const fd = x => { x = new Date(x); return `${DN[x.getDay()]} ${x.getDate()} ${MN[x.getMonth()]}`; };
const fdy = x => { x = new Date(x); return `${x.getDate()} ${MN[x.getMonth()]} ${x.getFullYear()}`; };
const hm = (h, m) => `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h >= 12 ? 'مساءً' : 'صباحًا'}`;
const ft = x => { x = new Date(x); return hm(x.getHours(), x.getMinutes()); };
const tStr = m => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const tNum = v => { const [h, m] = String(v || '0:0').split(':').map(Number); return h * 60 + (m || 0); };
const dStr = d => { d = new Date(d); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const fromInputs = (ds, ts) => { const [y, mo, da] = ds.split('-').map(Number); const t = tNum(ts); return new Date(y, mo - 1, da, Math.floor(t / 60), t % 60); };
const S = id => DB.students.find(s => s.id === id);
const axName = id => (DB.axes.find(a => a.id === id) || { name: 'محور محذوف' }).name;
const mine = () => DB.me.role === 'admin' ? DB.students : DB.students.filter(s => s.mentor === DB.me.id);
const mentorName = id => (DB.users.find(u => u.id === id) || { name: '' }).name;
const I = {
  home: '<path d="M5 12l-2 0l9 -9l9 9l-2 0"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2 -2v-7"/><path d="M9 21v-6a2 2 0 0 1 2 -2h2a2 2 0 0 1 2 2v6"/>',
  users: '<path d="M9 7m-4 0a4 4 0 1 0 8 0a4 4 0 1 0 -8 0"/><path d="M3 21v-2a4 4 0 0 1 4 -4h4a4 4 0 0 1 4 4v2"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/><path d="M21 21v-2a4 4 0 0 0 -3 -3.85"/>',
  more: '<path d="M5 12m-1 0a1 1 0 1 0 2 0a1 1 0 1 0 -2 0"/><path d="M12 12m-1 0a1 1 0 1 0 2 0a1 1 0 1 0 -2 0"/><path d="M19 12m-1 0a1 1 0 1 0 2 0a1 1 0 1 0 -2 0"/>',
  board: '<path d="M4 4h6v8h-6z"/><path d="M4 16h6v4h-6z"/><path d="M14 12h6v8h-6z"/><path d="M14 4h6v4h-6z"/>',
  chev: '<path d="M9 6l6 6l-6 6"/>', back: '<path d="M9 6l6 6l-6 6"/>', fwd: '<path d="M15 6l-6 6l6 6"/>',
  cal: '<path d="M4 7a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2z"/><path d="M16 3v4"/><path d="M8 3v4"/><path d="M4 11h16"/>',
  clock: '<path d="M3 12a9 9 0 1 0 18 0a9 9 0 0 0 -18 0"/><path d="M12 7v5l3 3"/>',
  send: '<path d="M10 14l11 -11"/><path d="M21 3l-6.5 18a.55 .55 0 0 1 -1 0l-3.5 -7l-7 -3.5a.55 .55 0 0 1 0 -1l18 -6.5"/>',
  play: '<path d="M7 4v16l13 -8z"/>', plus: '<path d="M12 5l0 14"/><path d="M5 12l14 0"/>', check: '<path d="M5 12l5 5l10 -10"/>',
  search: '<path d="M10 10m-7 0a7 7 0 1 0 14 0a7 7 0 1 0 -14 0"/><path d="M21 21l-6 -6"/>',
  bell: '<path d="M10 5a2 2 0 1 1 4 0a7 7 0 0 1 4 6v3a4 4 0 0 0 2 3h-16a4 4 0 0 0 2 -3v-3a7 7 0 0 1 4 -6"/><path d="M9 17v1a3 3 0 0 0 6 0v-1"/>',
  user: '<path d="M8 7a4 4 0 1 0 8 0a4 4 0 0 0 -8 0"/><path d="M6 21v-2a4 4 0 0 1 4 -4h4a4 4 0 0 1 4 4v2"/>',
  edit: '<path d="M4 20h4l10.5 -10.5a2.828 2.828 0 1 0 -4 -4l-10.5 10.5v4"/><path d="M13.5 6.5l4 4"/>',
  list: '<path d="M9 6l11 0"/><path d="M9 12l11 0"/><path d="M9 18l11 0"/><path d="M5 6l0 .01"/><path d="M5 12l0 .01"/><path d="M5 18l0 .01"/>',
  moon: '<path d="M12 3c.132 0 .263 0 .393 0a7.5 7.5 0 0 0 7.92 12.446a9 9 0 1 1 -8.313 -12.454z"/>',
  sun: '<path d="M12 12m-4 0a4 4 0 1 0 8 0a4 4 0 1 0 -8 0"/><path d="M3 12h1m8 -9v1m8 8h1m-9 8v1m-6.4 -15.4l.7 .7m12.1 -.7l-.7 .7m0 11.4l.7 .7m-12.1 -.7l-.7 .7"/>'
};
const ic = (n, c = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${c ? `class="${c}"` : ''} aria-hidden="true">${I[n]}</svg>`;
const row = o => `<${o.act ? 'button' : 'div'} class="row ${o.icon || o.av ? '' : 'ni'} ${o.cls || ''}" ${o.act ? `data-a="${o.act}"` : ''} ${o.data || ''}>${o.icon ? `<span class="ic ${o.ic || 'a'}">${ic(o.icon)}</span>` : ''}${o.av || ''}<span class="tx"><b>${o.t}</b>${o.s ? `<small class="${o.sc || ''}">${o.s}</small>` : ''}</span>${o.v ? `<span class="val ${o.vc || ''}">${o.v}</span>` : ''}${o.tail || ''}${o.act && !o.nochev ? ic('chev', 'chev') : ''}</${o.act ? 'button' : 'div'}>`;
const sec = (h, rows, o = {}) => rows.length ? `<section class="sec">${h ? `<div class="hd ${o.hc || ''}">${h}</div>` : ''}<div class="grp">${rows.join('')}</div>${o.f ? `<div class="ft">${o.f}</div>` : ''}</section>` : '';
const field = (label, html) => `<label class="row ni fld"><span class="tx" style="flex:none;min-width:5.5em"><b>${label}</b></span>${html}</label>`;
const inp = (id, v, type = 'text', extra = '') => `<input class="fi" id="${id}" type="${type}" value="${esc(v)}" ${extra}>`;
const isDark = () => { const c = getComputedStyle(document.body).colorScheme; return c === 'dark' || (c.includes('light') && c.includes('dark') && matchMedia('(prefers-color-scheme: dark)').matches); };
const unread = () => DB.notifs.filter(n => !(n.read || []).includes(DB.me.id) && (n.to === 'all' || n.to === DB.me.id) && DB.me.role !== 'admin').length;
const bellBtn = () => DB.me.role === 'admin' ? '' : `<button class="nb bell" data-a="notifs" aria-label="التنبيهات">${ic('bell')}${unread() ? `<span class="dot">${unread()}</span>` : ''}</button>`;
const themeBtn = () => `<button class="nb" data-a="theme" aria-label="${isDark() ? 'الوضع النهاري' : 'الوضع الليلي'}">${ic(isDark() ? 'sun' : 'moon')}</button>`;
const navbar = (title, o = {}) => `<header class="nav ${o.small ? 'small' : ''}" id="nav"><div class="bar"><span style="display:flex">${o.lead || ''}</span><span class="ttl">${esc(title)}</span><span style="display:flex">${o.trail || ''}${themeBtn()}</span></div>${o.small ? '' : `<div class="big">${esc(title)}</div>${o.sub ? `<div class="sub">${o.sub}</div>` : ''}`}</header>`;
const foot = () => `<div class="foot"><div class="bars" aria-hidden="true"><i></i><i></i><i></i><i></i></div>أكاديمية الجيل الصاعد</div>`;
const avatar = (s, r) => `<span class="av ${r ? 'r' : ''}">${esc((s.name || '؟')[0])}</span>`;
const toast = t => { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(e._t); e._t = setTimeout(() => e.classList.remove('on'), 2600); };
const status = s => !s.next ? ['لم يُحدد موعد لقائه بعد', 1] : dd(s.next) < 0 ? [`تأخر اللقاء ${-dd(s.next)} أيام عن موعده المحدد`, 1] : [`اللقاء القادم ${dd(s.next) === 0 ? 'اليوم' : dd(s.next) === 1 ? 'غدًا' : fd(s.next)}، ${ft(s.next)}`, 0];
const openLink = url => { if (TG && /^https:\/\/t\.me\//.test(url)) TG.openTelegramLink(url); else { const a = document.createElement('a'); a.href = url; a.target = '_blank'; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove(); } };

/* أوقات المربي */
const slots = (u = DB.me) => { const L = []; for (const [d, R] of Object.entries(u.av || {})) for (const [a, b] of R) for (let m = a; m + (u.dur || 60) <= b; m += (u.dur || 60)) L.push({ d: +d, m }); return L.sort((x, y) => x.d - y.d || x.m - y.m); };
const slotDate = (sl, w) => { const x = now(); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() + ((sl.d - x.getDay() + 7) % 7) + 7 * w); x.setHours(Math.floor(sl.m / 60), sl.m % 60, 0, 0); return x; };
const upcomingSlots = n => [0, 1, 2, 3].flatMap(w => slots().map(x => ({ x, d: slotDate(x, w) }))).filter(o => o.d > now()).sort((a, b) => a.d - b.d).slice(0, n);
const fits = (s, sl) => (s.avail || []).some(a => a.d === sl.d && a.m >= sl.m && a.m < sl.m + (DB.me.dur || 60));
const availText = s => (s.avail || []).length ? s.avail.map(a => `${DN[a.d]} ${hm(Math.floor(a.m / 60), a.m % 60)}`).join('، ') : 'لم تُحدد';

/* ---------- الأوراق ---------- */
let onDone = null, actCb = null;
function sheet(title, body, o = {}) { onDone = o.done || null; $('#sheet').innerHTML = `<div class="grab"></div><div class="shd"><button class="nb" data-a="sx">${o.cancel || 'إلغاء'}</button><h3>${esc(title)}</h3>${o.done ? `<button class="nb b" data-a="sok">${o.doneT || 'حفظ'}</button>` : '<span></span>'}</div><div class="sbody">${body}</div>`; $('#sw').classList.add('on'); }
const resheet = (title, body, o) => { const sb = $('#sheet .sbody'), st = sb ? sb.scrollTop : 0; sheet(title, body, o); const n = $('#sheet .sbody'); if (n) n.scrollTop = st; };
const closeSheet = () => { $('#sw').classList.remove('on'); onDone = null; };
function actions(title, opts, cb) { actCb = cb; $('#acts').innerHTML = `<div class="g">${title ? `<p>${esc(title)}</p>` : ''}${opts.map((o, i) => `<button data-a="actp" data-i="${i}" class="${o.d ? 'd' : ''}">${esc(o.t || o)}</button>`).join('')}</div><div class="g"><button class="c" data-a="actx">إلغاء</button></div>`; $('#acts').classList.add('on'); }
const confirmDel = (title, label, cb) => actions(title, [{ t: label, d: 1 }], () => cb());

/* ---------- الحالة ---------- */
let tab = 'home', stu = null, seg = 'notes', q = '', from = 'home', calV = 'week', calRef = now();
const tabsFor = () => DB.me.role === 'admin' ? [['board', 'اللوحة', 'board'], ['cal', 'التقويم', 'cal'], ['st', 'الطلاب', 'users'], ['more', 'المزيد', 'more']] : [['home', 'اليوم', 'home'], ['cal', 'التقويم', 'cal'], ['st', 'الطلاب', 'users'], ['more', 'المزيد', 'more']];

/* ---------- اليوم ---------- */
function vHome() {
  const L = mine(), nowM = L.filter(s => s.next && dd(s.next) === 0), tom = L.filter(s => s.next && dd(s.next) === 1), need = L.filter(s => !s.next || dd(s.next) < 0);
  const up = L.filter(s => s.next && dd(s.next) > 1 && dd(s.next) < 14).sort((a, b) => new Date(a.next) - new Date(b.next));
  const nn = DB.notifs.filter(n => !(n.read || []).includes(DB.me.id) && (n.to === 'all' || n.to === DB.me.id));
  let h = navbar('اليوم', { sub: `${fd(now())}${DB.sem ? ' · ' + esc(DB.sem) : ''}`, lead: bellBtn() }) + '<div class="body">';
  if (nn.length) h += sec('', nn.slice(0, 1).map(n => row({ icon: 'bell', ic: 'p', t: esc(n.text), s: `من ${esc(n.by)} · ${fd(n.at)}`, act: 'notifs' })));
  for (const s of nowM) h += `<div class="hero"><div class="k">لقاء اليوم</div><h2>${esc(s.name)}</h2><div class="t">${ft(s.next)}</div><button class="go" data-a="start" data-s="${s.id}">ابدأ اللقاء</button></div>`;
  h += sec('غدًا', tom.map(s => row({ av: avatar(s), t: esc(s.name), s: ft(s.next), act: 'stu', nochev: 1, data: `data-s="${s.id}"`, tail: `<span class="pillb" data-a="remind" data-s="${s.id}" role="button">ذكّره</span>` })));
  h += sec('تحتاج موعدًا', need.map(s => row({ av: avatar(s, 1), t: esc(s.name), s: status(s)[0], sc: 'rd', act: 'sched', data: `data-s="${s.id}"` })));
  h += sec('اللقاءات القادمة', up.map(s => row({ av: avatar(s), t: esc(s.name), s: `${fd(s.next)}، ${ft(s.next)}`, act: 'stu', data: `data-s="${s.id}"` })));
  if (!L.length) h += `<div class="empty">لا يوجد طلاب في مجموعتك بعد.</div>` + sec('', [row({ icon: 'plus', t: 'إضافة طالب', cls: 'act', act: 'stnew', nochev: 1 })]);
  else if (!nowM.length && !tom.length && !need.length && !up.length) h += '<div class="empty">لا توجد لقاءات في الأسبوعين القادمين.</div>';
  return h + foot() + '</div>';
}

/* ---------- التقويم ---------- */
function events() {
  const E = [];
  for (const s of mine()) {
    for (const m of s.meets) E.push({ s, at: new Date(m.at), kind: m.cancel ? 'x' : 'done', m });
    if (s.next) E.push({ s, at: new Date(s.next), kind: 'next' });
  }
  return E.sort((a, b) => a.at - b.at);
}
const evRow = e => row({ av: avatar(e.s, e.kind === 'next' && dd(e.at) < 0), t: esc(e.s.name), s: `${ft(e.at)} · ${e.kind === 'next' ? (dd(e.at) < 0 ? 'متأخر عن موعده' : 'لقاء قادم') : e.kind === 'x' ? 'لم يتم' : 'تم اللقاء'}`, sc: e.kind === 'x' || (e.kind === 'next' && dd(e.at) < 0) ? 'rd' : '', act: e.kind === 'next' ? 'stu' : 'meetv', data: e.kind === 'next' ? `data-s="${e.s.id}"` : `data-s="${e.s.id}" data-m="${e.m.id}"` });
function vCal() {
  const E = events(), ref = D0(calRef);
  let title, body = '';
  if (calV === 'week') {
    const st = new Date(ref); st.setDate(st.getDate() - st.getDay());
    const en = new Date(+st + 6 * DAY);
    title = `${st.getDate()} ${MN[st.getMonth()]} – ${en.getDate()} ${MN[en.getMonth()]}`;
    for (let i = 0; i < 7; i++) { const d = new Date(+st + i * DAY); const L = E.filter(e => D0(e.at) - d === 0); body += `<section class="sec"><button class="hd daybtn ${dd(d) === 0 ? 'today' : ''}" data-a="calday" data-d="${+d}">${fd(d)}${dd(d) === 0 ? ' · اليوم' : ''}</button>${L.length ? `<div class="grp">${L.map(evRow).join('')}</div>` : `<div class="grp"><div class="row ni"><span class="tx"><small>لا لقاءات</small></span></div></div>`}</section>`; }
  } else if (calV === 'month') {
    const f = new Date(ref.getFullYear(), ref.getMonth(), 1), days = new Date(ref.getFullYear(), ref.getMonth() + 1, 0).getDate();
    title = `${MN[f.getMonth()]} ${f.getFullYear()}`;
    let g = ['أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'].map(n => `<div class="mh">${n}</div>`).join('') + '<div></div>'.repeat(f.getDay());
    for (let i = 1; i <= days; i++) { const d = new Date(f.getFullYear(), f.getMonth(), i); const n = E.filter(e => D0(e.at) - d === 0); g += `<button class="mday ${dd(d) === 0 ? 'today' : ''} ${D0(calRef) - d === 0 ? 'sel' : ''}" data-a="calsel" data-d="${+d}"><span>${i}</span>${n.length ? `<i>${n.length > 1 ? n.length : ''}</i>` : ''}</button>`; }
    body = `<div class="month">${g}</div>`;
    const L = E.filter(e => D0(e.at) - ref === 0);
    body += `<section class="sec"><div class="hd">${fd(ref)}</div>${L.length ? `<div class="grp">${L.map(evRow).join('')}</div>` : '<div class="empty">لا لقاءات في هذا اليوم.</div>'}</section>`;
  } else {
    title = fdy(ref);
    const L = E.filter(e => D0(e.at) - ref === 0);
    body = `<section class="sec"><div class="hd">${fd(ref)}</div>${L.length ? `<div class="grp">${L.map(evRow).join('')}</div>` : '<div class="empty">لا لقاءات في هذا اليوم.</div>'}</section>`;
  }
  return navbar('التقويم', { lead: bellBtn() }) + `<div class="body"><div class="seg">${[['day', 'يوم'], ['week', 'أسبوع'], ['month', 'شهر']].map(x => `<button class="${calV === x[0] ? 'on' : ''}" data-a="calv" data-v="${x[0]}">${x[1]}</button>`).join('')}</div>
<div class="calnav"><button class="nb" data-a="calmove" data-n="-1" aria-label="السابق">${ic('back')}</button><b>${title}</b><button class="nb" data-a="calmove" data-n="1" aria-label="التالي">${ic('fwd')}</button></div>
${dd(calRef) !== 0 ? `<button class="pillb" style="align-self:center" data-a="caltoday">العودة إلى اليوم</button>` : ''}${body}</div>`;
}

/* ---------- الطلاب ---------- */
function vStudents() {
  const L = mine().filter(s => !q || s.name.includes(q));
  const adm = DB.me.role === 'admin';
  let rows;
  if (adm) { const ms = [...new Set(L.map(s => s.mentor))]; rows = ms.map(m => sec(`مجموعة ${esc(mentorName(m))}`, L.filter(s => s.mentor === m).map(s => { const st = status(s); return row({ av: avatar(s, st[1]), t: esc(s.name), s: esc(st[0]), sc: st[1] ? 'rd' : '', act: 'stu', data: `data-s="${s.id}"` }); }))).join(''); }
  else rows = sec('', L.map(s => { const st = status(s); return row({ av: avatar(s, st[1]), t: esc(s.name), s: esc(st[0]), sc: st[1] ? 'rd' : '', act: 'stu', data: `data-s="${s.id}"` }); }));
  return navbar('الطلاب', { sub: `${mine().length} طلاب`, lead: bellBtn(), trail: `<button class="nb" data-a="stnew" aria-label="إضافة طالب">${ic('plus')}</button>` }) + `<div class="search">${ic('search')}<input id="q" type="search" placeholder="ابحث باسم الطالب" value="${esc(q)}" aria-label="بحث"></div><div class="body">${rows || '<div class="empty">لا يوجد طلاب بعد.</div>'}</div>`;
}

/* ---------- صفحة الطالب ---------- */
function vStudent() {
  const s = S(stu); if (!s) { stu = null; return vStudents(); }
  const st = status(s);
  const back = { home: 'اليوم', cal: 'التقويم', st: 'الطلاب', board: 'اللوحة' }[from] || 'رجوع';
  let h = navbar(s.name, { small: 1, lead: `<button class="nb" data-a="back">${ic('back')}${back}</button>`, trail: `<button class="nb" data-a="stedit" data-s="${s.id}">تعديل</button>` }) + `<div class="body"><div class="who">${avatar(s, st[1])}<h1>${esc(s.name)}</h1><p style="${st[1] ? 'color:var(--rd)' : ''}">${esc(st[0])}</p>${DB.me.role === 'admin' ? `<p>مجموعة ${esc(mentorName(s.mentor))}</p>` : ''}</div>`;
  h += `<div class="quick"><button data-a="start" data-s="${s.id}">${ic('play')}ابدأ لقاءً</button><button data-a="sched" data-s="${s.id}">${ic('cal')}حدد موعدًا</button><button data-a="msg" data-s="${s.id}">${ic('send')}راسله</button></div>`;
  h += `<div class="seg" role="tablist">${[['notes', 'المحاور'], ['all', 'العرض الشامل'], ['meets', 'اللقاءات']].map(x => `<button class="${seg === x[0] ? 'on' : ''}" data-a="seg" data-g="${x[0]}">${x[1]}</button>`).join('')}</div>`;
  if (seg === 'notes') h += DB.groups.map(g => sec(esc(g.name), DB.axes.filter(a => a.g === g.id).map(a => { const N = s.notes.filter(n => n.ax === a.id).sort((x, y) => new Date(x.at) - new Date(y.at)); return row({ t: esc(a.name), s: N.length ? esc(N[N.length - 1].text) : '', tail: N.length ? `<span class="cnt">${N.length}</span>` : '', act: 'axis', data: `data-s="${s.id}" data-x="${a.id}"` }); }))).join('');
  else if (seg === 'all') {
    const empty = [];
    const body = DB.groups.map(g => { const parts = DB.axes.filter(a => a.g === g.id).map(a => { const N = s.notes.filter(n => n.ax === a.id).sort((x, y) => new Date(x.at) - new Date(y.at)); if (!N.length) { empty.push(a.name); return ''; } return `<div class="ax1"><button class="axh" data-a="axis" data-s="${s.id}" data-x="${a.id}">${esc(a.name)}<span>${ic('plus')}</span></button>${N.map(n => `<button class="np" data-a="nedit" data-s="${s.id}" data-n="${n.id}"><span class="dt">${fdy(n.at)}</span>${esc(n.text)}</button>`).join('')}</div>`; }).join(''); return parts ? `<section class="full"><h4>${esc(g.name)}</h4>${parts}</section>` : ''; }).join('');
    h += (body || '<div class="empty">لم تُكتب أي ملاحظة عن هذا الطالب بعد.</div>') + (empty.length && body ? sec('محاور لم تُكتب فيها ملاحظات بعد', [`<div class="note"><p style="color:var(--l2)">${empty.map(esc).join('، ')}</p></div>`]) : '');
  } else {
    const M = [...s.meets].sort((a, b) => new Date(b.at) - new Date(a.at));
    h += (M.length ? sec('', M.map(m => row({ t: fdy(m.at), s: m.cancel ? `لم يتم${m.sum ? ': ' + esc(m.sum) : ''}` : `${esc(m.mode)} · ${m.dur} دقيقة`, sc: m.cancel ? 'rd' : '', act: 'meetv', data: `data-s="${s.id}" data-m="${m.id}"` }))) : '<div class="empty">لم يُسجل أي لقاء بعد.</div>') + sec('', [row({ icon: 'plus', t: 'تسجيل لقاء سابق', cls: 'act', act: 'meetnew', nochev: 1, data: `data-s="${s.id}"` })]);
  }
  return h + '</div>';
}

/* ---------- المزيد ---------- */
function vMore() {
  const mode = document.documentElement.dataset.mode || 'auto', me = DB.me, adm = me.role === 'admin';
  let h = navbar('المزيد', { lead: bellBtn() }) + `<div class="body">${sec('', [row({ av: `<span class="av" style="width:56px;height:56px;font-size:22px">${esc((me.name || '؟')[0])}</span>`, t: esc(me.name), s: adm ? 'المشرف العام' : 'مربي مجموعة', act: 'meedit' })])}
<section class="sec"><div class="hd">المظهر</div><div class="seg"><button class="${mode === 'light' ? 'on' : ''}" data-a="mode" data-m="light">نهاري</button><button class="${mode === 'dark' ? 'on' : ''}" data-a="mode" data-m="dark">ليلي</button><button class="${mode === 'auto' ? 'on' : ''}" data-a="mode" data-m="auto">حسب الجهاز</button></div></section>`;
  if (!adm) h += sec('تذكيرات تيليجرام', [['day', 'ذكّرني قبل اللقاء بيوم'], ['hour', 'ذكّرني قبل اللقاء بساعة']].map(([k, t]) => `<label class="row ni"><span class="tx"><b>${t}</b></span><input type="checkbox" class="msw" data-r="${k}" ${(me.remind || {})[k] ? 'checked' : ''}></label>`))
    + sec('', [row({ icon: 'clock', t: 'أوقاتي المتاحة', s: `${Object.keys(me.av || {}).length} أيام في الأسبوع · ${slots().length} مواعيد · اللقاء ${me.dur || 60} دقيقة`, act: 'slots' }), row({ icon: 'bell', ic: 'p', t: 'التنبيهات', v: unread() ? `${unread()} جديدة` : '', act: 'notifs' })]);
  if (adm) h += sec('الإدارة', [row({ icon: 'list', t: 'المحاور', s: `${DB.groups.length} مجموعات · ${DB.axes.length} محورًا`, act: 'axadmin' }), row({ icon: 'users', t: 'المربون', s: `${DB.users.filter(u => u.role === 'mentor').length} مربين${DB.users.filter(u => u.role === 'pending').length ? ` · ${DB.users.filter(u => u.role === 'pending').length} طلبات انضمام` : ''}`, act: 'users' }), row({ icon: 'bell', ic: 'p', t: 'أرسل تنبيهًا للمربين', act: 'notifnew' }), row({ icon: 'cal', ic: 'g', t: 'الفصل الحالي', v: esc(DB.sem || ''), act: 'semedit' })]);
  if (DEMO) h += sec('', [row({ t: 'هذه نسخة تجربة ببيانات مثال', s: 'تُحفظ التعديلات في هذا المتصفح وحده. افتح التطبيق من بوت تيليجرام لتعمل على بياناتك.' }), row({ t: adm ? 'عرض التطبيق كما يراه المربي' : 'عرض التطبيق كما يراه المشرف العام', cls: 'act', act: 'role', nochev: 1 }), row({ t: 'إعادة بيانات المثال', cls: 'dng', act: 'reset', nochev: 1 })]);
  return h + foot() + '</div>';
}

/* ---------- لوحة المشرف العام ---------- */
function vBoard() {
  const ms = DB.users.filter(u => u.role === 'mentor'), pend = DB.users.filter(u => u.role === 'pending');
  const line = m => { const L = DB.students.filter(s => s.mentor === m.id); const done = L.reduce((n, s) => n + s.meets.filter(x => !x.cancel && now() - new Date(x.at) < 14 * DAY).length, 0); const none = L.filter(s => !s.next || dd(s.next) < 0).length; if (!L.length) return 'لم يُضف له طلاب بعد'; return [`${L.length} طلاب`, `${done} لقاءات في آخر أسبوعين`, none ? `${none} بلا موعد` : 'كل الطلاب لهم مواعيد'].join(' · '); };
  return navbar('اللوحة', { sub: esc(DB.sem || '') }) + `<div class="body">${sec('طلبات الانضمام', pend.map(u => row({ icon: 'user', ic: 'o', t: esc(u.name), s: 'يطلب الدخول مربيًا', act: 'useract', data: `data-u="${u.id}"` })), { hc: 'rd' })}
${sec('المجموعات', ms.map(m => row({ av: `<span class="av">${esc((m.name || '؟').replace(/^أ\.\s*/, '')[0])}</span>`, t: esc(m.name), s: line(m), act: 'tabst' })))}
${sec('', [row({ icon: 'bell', ic: 'p', t: 'أرسل تنبيهًا للمربين', act: 'notifnew' })])}${foot()}</div>`;
}

/* ---------- العرض ---------- */
function render() {
  $('#tabsin').innerHTML = tabsFor().map(t => `<button class="${tab === t[0] ? 'on' : ''}" data-a="tab" data-t="${t[0]}">${ic(t[2])}${t[1]}${t[0] === 'more' && unread() ? `<span class="badge">${unread()}</span>` : ''}</button>`).join('');
  $('#app').innerHTML = stu ? vStudent() : tab === 'home' ? vHome() : tab === 'cal' ? vCal() : tab === 'st' ? vStudents() : tab === 'board' ? vBoard() : vMore();
  const qi = $('#q'); if (qi) qi.addEventListener('input', () => { q = qi.value; const p = qi.selectionStart; render(); const n = $('#q'); n.focus(); n.setSelectionRange(p, p); });
  if (TG) { if (stu) TG.BackButton.show(); else TG.BackButton.hide(); }
}
addEventListener('scroll', () => { const n = $('#nav'); if (n) n.classList.toggle('sc', scrollY > 30); }, { passive: true });

/* ---------- أوراق الطالب ---------- */
function schedSheet(s) {
  const opts = upcomingSlots(40), fit = opts.filter(o => fits(s, o.x)).slice(0, 6), rest = opts.filter(o => !fits(s, o.x)).slice(0, 12);
  const r = o => row({ t: `${fd(o.d)}، ${ft(o.d)}`, act: 'pick', nochev: 1, data: `data-s="${s.id}" data-t="${+o.d}"` });
  const def = s.next ? new Date(s.next) : new Date(+now() + DAY);
  sheet(`موعد لقاء ${s.name}`, sec('أوقات تناسبه حسب الاستمارة', fit.map(r)) + sec('أوقات أخرى متاحة لك', rest.map(r)) +
    sec('موعد آخر', [field('اليوم', inp('cd', dStr(def), 'date')), field('الساعة', inp('ct', tStr(def.getHours() * 60 + def.getMinutes()), 'time', 'step="300"')), row({ t: 'ثبّت هذا الموعد', cls: 'act', act: 'pickc', nochev: 1, data: `data-s="${s.id}"` })]) +
    sec('', [row({ icon: 'send', t: `راسل ${esc(s.name)} للاتفاق على الموعد`, cls: 'act', act: 'contact', nochev: 1, data: `data-s="${s.id}"` })].concat(s.next ? [row({ t: 'إلغاء الموعد الحالي', cls: 'dng', act: 'unsched', nochev: 1, data: `data-s="${s.id}"` })] : [])));
}
function tgSheet(s, txt, title) { sheet(title, `<textarea class="ta lg" id="tgt" aria-label="نص الرسالة">${esc(txt)}</textarea>` + (s.tg ? '' : '<div class="empty">لم يُكتب معرّف تيليجرام لهذا الطالب. أضفه من «تعديل» في صفحته.</div>'), s.tg ? { doneT: 'إرسال', done: () => openLink(`https://t.me/${encodeURIComponent(s.tg.replace(/^@/, ''))}?text=${encodeURIComponent($('#tgt').value)}`) } : { cancel: 'إغلاق' }); }
const notesOf = (s, ax) => s.notes.filter(n => n.ax === ax).sort((a, b) => new Date(b.at) - new Date(a.at));
const noteBtn = (s, n, showAx) => `<button class="note nbtn" data-a="nedit" data-s="${s.id}" data-n="${n.id}"><small>${showAx ? esc(axName(n.ax)) + ' · ' : ''}${fdy(n.at)}</small><p>${esc(n.text)}</p></button>`;
function axisSheet(s, x) {
  const N = notesOf(s, x);
  sheet(axName(x), sec('ملاحظة جديدة', [`<textarea class="ta" id="nn" aria-label="ملاحظة جديدة"></textarea>`]) + sec('الملاحظات السابقة', N.length ? N.map(n => noteBtn(s, n)) : [`<div class="note"><p style="color:var(--l2)">لا توجد ملاحظات سابقة.</p></div>`], { f: N.length ? 'اضغط على أي ملاحظة لتعديلها أو حذفها.' : '' }),
    { done: () => { const t = $('#nn').value.trim(); if (!t) return; s.notes.push({ id: uid('n'), ax: x, at: iso(now()), text: t, mid: null }); saveStudent(s); toast('حُفظت الملاحظة'); render(); } });
}
function noteSheet(s, n, after) {
  const d = new Date(n.at);
  sheet('تعديل الملاحظة', sec('', [`<textarea class="ta lg" id="ne" aria-label="نص الملاحظة">${esc(n.text)}</textarea>`]) +
    sec('', [`<label class="row ni fld"><span class="tx" style="flex:none;min-width:5.5em"><b>المحور</b></span><select class="fi" id="nax">${DB.groups.map(g => `<optgroup label="${esc(g.name)}">${DB.axes.filter(a => a.g === g.id).map(a => `<option value="${a.id}" ${a.id === n.ax ? 'selected' : ''}>${esc(a.name)}</option>`).join('')}</optgroup>`).join('')}</select></label>`, field('التاريخ', inp('nd', dStr(d), 'date'))]) +
    sec('', [row({ t: 'حذف الملاحظة', cls: 'dng', act: 'ndel', nochev: 1, data: `data-s="${s.id}" data-n="${n.id}"` })]),
    { done: () => { const t = $('#ne').value.trim(); if (!t) { toast('الملاحظة فارغة. احذفها إن أردت.'); return false; } n.text = t; n.ax = $('#nax').value; const nd = $('#nd').value; if (nd) n.at = iso(fromInputs(nd, tStr(d.getHours() * 60 + d.getMinutes()))); saveStudent(s); toast('عُدّلت الملاحظة'); render(); after && after(); } });
}
function meetSheet(s, m) {
  const d = new Date(m.at), N = s.notes.filter(n => n.mid === m.id);
  sheet(`لقاء ${fdy(m.at)}`, sec('', [field('اليوم', inp('md', dStr(d), 'date')), field('الساعة', inp('mt', tStr(d.getHours() * 60 + d.getMinutes()), 'time', 'step="300"')),
    `<label class="row ni fld"><span class="tx" style="flex:none;min-width:5.5em"><b>الطريقة</b></span><select class="fi" id="mm">${MODES.map(x => `<option ${x === m.mode ? 'selected' : ''}>${x}</option>`).join('')}</select></label>`,
    field('المدة بالدقائق', inp('mdur', m.dur || 0, 'number', 'min="0" max="300" inputmode="numeric"')),
    `<label class="row ni"><span class="tx"><b>لم يتم اللقاء</b></span><input type="checkbox" class="msw" id="mx" ${m.cancel ? 'checked' : ''}></label>`]) +
    sec(m.cancel ? 'السبب' : 'الخلاصة', [`<textarea class="ta" id="ms" aria-label="الخلاصة">${esc(m.sum || '')}</textarea>`]) +
    sec('الملاحظات المسجلة فيه', N.map(n => noteBtn(s, n, 1)).concat([row({ icon: 'plus', t: 'إضافة ملاحظة لهذا اللقاء', cls: 'act', act: 'mnadd', nochev: 1, data: `data-s="${s.id}" data-m="${m.id}"` })])) +
    sec('', [row({ t: 'حذف اللقاء', cls: 'dng', act: 'mdel', nochev: 1, data: `data-s="${s.id}" data-m="${m.id}"` })]),
    { done: () => { const ds = $('#md').value, ts = $('#mt').value; if (ds) m.at = iso(fromInputs(ds, ts || '20:00')); m.mode = $('#mm').value; m.dur = +$('#mdur').value || 0; m.cancel = $('#mx').checked; m.sum = $('#ms').value.trim(); N.forEach(n => { if (ds) n.at = m.at; }); saveStudent(s); toast('عُدّل اللقاء'); render(); } });
}
function studentSheet(s) {
  const isNew = !s; s = s || { id: uid('s'), mentor: DB.me.id, name: '', tg: '', avail: [], next: null, meets: [], notes: [] };
  const A = JSON.parse(JSON.stringify(s.avail || []));
  const draw = () => resheet(isNew ? 'طالب جديد' : 'بيانات الطالب', sec('', [field('الاسم', inp('sn', $('#sn') ? $('#sn').value : s.name)), field('تيليجرام', inp('stg', $('#stg') ? $('#stg').value : s.tg, 'text', 'dir="ltr" placeholder="username" autocapitalize="off"'))]) +
    `<section class="sec"><div class="hd">أوقاته المناسبة حسب الاستمارة</div><div class="grp">${A.map((a, i) => `<div class="row ni" style="gap:8px"><select class="fi" data-sa="${i}|d" style="flex:1">${DN.map((n, k) => `<option value="${k}" ${k === a.d ? 'selected' : ''}>${n}</option>`).join('')}</select><input class="fi" type="time" step="900" data-sa="${i}|m" value="${tStr(a.m)}" style="flex:1"><button class="nb" style="color:var(--rd)" data-a="sadel" data-i="${i}" aria-label="احذف الوقت">✕</button></div>`).join('')}${row({ icon: 'plus', t: 'إضافة وقت', cls: 'act', act: 'saadd', nochev: 1 })}</div></section>` +
    (DB.me.role === 'admin' ? sec('', [`<label class="row ni fld"><span class="tx" style="flex:none;min-width:5.5em"><b>المربي</b></span><select class="fi" id="smen">${DB.users.filter(u => u.role === 'mentor').map(u => `<option value="${u.id}" ${u.id === s.mentor ? 'selected' : ''}>${esc(u.name)}</option>`).join('')}</select></label>`]) : '') +
    (isNew ? '' : sec('', [row({ t: 'حذف الطالب', cls: 'dng', act: 'sdel', nochev: 1, data: `data-s="${s.id}"` })])),
    { done: () => { const n = $('#sn').value.trim(); if (!n) { toast('اكتب اسم الطالب'); return false; } s.name = n; s.tg = $('#stg').value.trim().replace(/^@/, ''); s.avail = A; if ($('#smen')) s.mentor = +$('#smen').value; if (isNew) DB.students.push(s); saveStudent(s); toast(isNew ? 'أُضيف الطالب' : 'حُفظت البيانات'); if (isNew) { stu = s.id; seg = 'notes'; } render(); } });
  studentSheet.A = A; studentSheet.draw = draw; draw();
}

/* ---------- شاشة اللقاء ---------- */
let M = null, tick = null;
function startMeet(s) {
  const o = upcomingSlots(40).filter(a => a.d > new Date(+now() + DAY));
  M = { s, t0: Date.now(), notes: {}, mode: MODES[0], next: (o.find(a => fits(s, a.x)) || o[0] || { d: new Date(+now() + 7 * DAY) }).d, sum: '' };
  $('#cover').classList.add('on'); document.body.style.overflow = 'hidden'; drawMeet(); clearInterval(tick);
  tick = setInterval(() => { const e = $('#tm'); if (e) { const t = Math.floor((Date.now() - M.t0) / 1000); e.textContent = `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`; } }, 1000);
}
const keep = () => { const m = $('#msum'); if (M && m) M.sum = m.value; };
function drawMeet() {
  keep(); const s = M.s, last = [...s.meets].filter(m => !m.cancel).sort((a, b) => new Date(b.at) - new Date(a.at))[0];
  let h = `<div class="in"><header class="nav small"><div class="bar"><button class="nb" data-a="mcancel" style="color:var(--rd)">لم يتم</button><span class="ttl"><span class="clock"><b>${esc(s.name)}</b><span id="tm">00:00</span></span></span><button class="nb b" data-a="mend">إنهاء</button></div></header><div class="body">`;
  if (last && last.sum) h += sec(`آخر لقاء، ${fdy(last.at)}`, [`<div class="note"><p>${esc(last.sum)}</p></div>`]);
  h += DB.groups.map(g => sec(esc(g.name), DB.axes.filter(a => a.g === g.id).map(a => { const N = s.notes.filter(n => n.ax === a.id); return row({ t: esc(a.name), v: M.notes[a.id] ? 'ملاحظة جديدة' : '', vc: 'new', tail: !M.notes[a.id] && N.length ? `<span class="cnt">${N.length}</span>` : '', act: 'mnote', data: `data-x="${a.id}"` }); }))).join('');
  h += sec('خلاصة اللقاء', [`<textarea class="ta lg" id="msum" aria-label="خلاصة اللقاء">${esc(M.sum)}</textarea>`]);
  h += sec('', [row({ t: 'طريقة اللقاء', v: esc(M.mode), act: 'mmode' }), row({ t: 'اللقاء القادم', v: `${fd(M.next)}، ${ft(M.next)}`, act: 'mnext' })]);
  h += `<button class="btnL" data-a="mend">إنهاء اللقاء وحفظه</button></div></div>`;
  const sc = $('#cover').scrollTop; $('#cover').innerHTML = h; $('#cover').scrollTop = sc;
}
function closeMeet() { clearInterval(tick); $('#cover').classList.remove('on'); document.body.style.overflow = ''; M = null; }
function endMeet() {
  keep(); const s = M.s, mid = uid('m'), at = iso(new Date(M.t0));
  for (const [k, t] of Object.entries(M.notes)) s.notes.push({ id: uid('n'), ax: k, at, text: t, mid });
  s.meets.push({ id: mid, at, mode: M.mode, dur: Math.max(1, Math.round((Date.now() - M.t0) / 60000)), sum: M.sum, cancel: false }); s.next = iso(M.next);
  saveStudent(s); const n = s.name; closeMeet(); if (!stu) from = tab; stu = s.id; seg = 'meets'; render(); scrollTo(0, 0); toast(`حُفظ لقاء ${n}، واللقاء القادم ${fd(s.next)}`);
}

/* ---------- الأوقات المتاحة ---------- */
let AV = null;
function avSheet() {
  const n = (() => { let c = 0; for (const R of Object.values(AV.av)) for (const [a, b] of R) c += Math.max(0, Math.floor((b - a) / AV.dur)); return c; })();
  resheet('أوقاتي المتاحة', `<section class="sec"><div class="hd">مدة اللقاء الواحد</div><div class="seg">${[30, 45, 60, 90].map(m => `<button class="${AV.dur === m ? 'on' : ''}" data-a="avdur" data-m="${m}">${m} دقيقة</button>`).join('')}</div><div class="ft">تتسع أوقاتك لـ${n} لقاءات في الأسبوع.</div></section>` +
    [0, 1, 2, 3, 4, 5, 6].map(d => { const R = AV.av[d]; return sec(DN[d], [`<label class="row ni"><span class="tx"><b>متاح في هذا اليوم</b></span><input type="checkbox" class="msw" data-avday="${d}" ${R ? 'checked' : ''}></label>`].concat(R ? R.map((r, i) => `<div class="row ni" style="gap:8px"><span class="tx" style="flex:none"><b>من</b></span><input type="time" class="fi" data-avt="${d}|${i}|0" value="${tStr(r[0])}" step="900" aria-label="من" style="flex:1"><span class="tx" style="flex:none"><b>إلى</b></span><input type="time" class="fi" data-avt="${d}|${i}|1" value="${tStr(r[1])}" step="900" aria-label="إلى" style="flex:1">${R.length > 1 ? `<button class="nb" style="color:var(--rd)" data-a="avdel" data-k="${d}|${i}" aria-label="احذف الفترة">✕</button>` : ''}</div>`).concat([row({ icon: 'plus', t: 'إضافة فترة أخرى', cls: 'act', act: 'avadd', nochev: 1, data: `data-d="${d}"` })]) : [])); }).join(''),
    { done: () => { for (const [d, R] of Object.entries(AV.av)) for (const r of R) if (r[1] <= r[0]) { toast(`في يوم ${DN[d]} وقت النهاية قبل وقت البداية`); return false; } DB.me.dur = AV.dur; DB.me.av = AV.av; save('saveMe', { dur: AV.dur, av: AV.av, remind: DB.me.remind }); toast('حُفظت أوقاتك'); render(); } });
}

/* ---------- إدارة المحاور ---------- */
function axAdmin() {
  resheet('المحاور', DB.groups.map(g => sec(esc(g.name), [row({ t: 'اسم المجموعة', v: esc(g.name), act: 'gedit', data: `data-g="${g.id}"` })].concat(DB.axes.filter(a => a.g === g.id).map(a => row({ t: esc(a.name), act: 'axedit', data: `data-x="${a.id}"` }))).concat([row({ icon: 'plus', t: 'إضافة محور', cls: 'act', act: 'axadd', nochev: 1, data: `data-g="${g.id}"` })]))).join('') + sec('', [row({ icon: 'plus', t: 'إضافة مجموعة محاور', cls: 'act', act: 'gadd', nochev: 1 })]), { cancel: 'إغلاق' });
}
const saveAxes = () => save('saveAxes', DB.groups, DB.axes);
function nameSheet(title, val, onSave, onDel) {
  sheet(title, sec('', [`<input class="in1" id="nm" value="${esc(val)}" aria-label="الاسم">`]) + (onDel ? sec('', [row({ t: 'حذف', cls: 'dng', act: 'nmdel', nochev: 1 })]) : ''), { done: () => { const v = $('#nm').value.trim(); if (!v) return false; onSave(v); setTimeout(axAdmin, 360); } });
  nameSheet.del = onDel;
}

/* ---------- الأحداث ---------- */
document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a; const s = b.dataset.s ? S(b.dataset.s) : null;
  switch (a) {
    case 'tab': tab = b.dataset.t; stu = null; render(); scrollTo(0, 0); break;
    case 'tabst': tab = 'st'; stu = null; render(); break;
    case 'stu': from = tab; stu = s.id; seg = 'notes'; closeSheet(); render(); scrollTo(0, 0); break;
    case 'back': stu = null; render(); break;
    case 'seg': seg = b.dataset.g; render(); break;
    case 'theme': { const m = isDark() ? 'light' : 'dark'; document.documentElement.dataset.mode = m; try { localStorage.setItem('mode', m); } catch (_) {} render(); break; }
    case 'mode': { const m = b.dataset.m; if (m === 'auto') delete document.documentElement.dataset.mode; else document.documentElement.dataset.mode = m; try { localStorage.setItem('mode', m); } catch (_) {} render(); break; }
    case 'sx': closeSheet(); break;
    case 'sok': { const r = onDone && onDone(); if (r !== false) closeSheet(); break; }
    case 'actx': $('#acts').classList.remove('on'); break;
    case 'actp': { $('#acts').classList.remove('on'); const cb = actCb; actCb = null; cb && cb(+b.dataset.i); break; }
    case 'calv': calV = b.dataset.v; render(); break;
    case 'calmove': { const n = +b.dataset.n, d = new Date(calRef); if (calV === 'day') d.setDate(d.getDate() + n); else if (calV === 'week') d.setDate(d.getDate() + 7 * n); else d.setMonth(d.getMonth() + n, 1); calRef = d; render(); break; }
    case 'caltoday': calRef = now(); render(); break;
    case 'calday': calRef = new Date(+b.dataset.d); calV = 'day'; render(); break;
    case 'calsel': calRef = new Date(+b.dataset.d); render(); break;
    case 'notifs': { const L = DB.notifs.filter(n => n.to === 'all' || n.to === DB.me.id).sort((x, y) => new Date(y.at) - new Date(x.at)); sheet('التنبيهات', L.length ? sec('', L.map(n => `<div class="note"><small>من ${esc(n.by)} · ${fdy(n.at)}${(n.read || []).includes(DB.me.id) ? '' : ' · جديد'}</small><p>${esc(n.text)}</p></div>`)) : '<div class="empty">لا توجد تنبيهات.</div>', { cancel: 'إغلاق' }); const ids = L.filter(n => !(n.read || []).includes(DB.me.id)).map(n => n.id); if (ids.length) { L.forEach(n => { n.read = n.read || []; if (!n.read.includes(DB.me.id)) n.read.push(DB.me.id); }); save('readNotifs', ids); setTimeout(render, 50); } break; }
    case 'notifnew': sheet('تنبيه للمربين', sec('إلى', [`<label class="row ni fld"><select class="fi" id="nto" style="flex:1"><option value="all">كل المربين</option>${DB.users.filter(u => u.role === 'mentor').map(u => `<option value="${u.id}">${esc(u.name)}</option>`).join('')}</select></label>`]) + sec('نص التنبيه', [`<textarea class="ta lg" id="ntx" aria-label="نص التنبيه"></textarea>`], { f: 'يظهر التنبيه في التطبيق، ويصل للمربي رسالةً من البوت.' }), { doneT: 'إرسال', done: () => { const t = $('#ntx').value.trim(); if (!t) { toast('اكتب نص التنبيه'); return false; } const to = $('#nto').value; const n = { id: uid('t'), to: to === 'all' ? 'all' : +to, by: DB.me.name, at: iso(now()), text: t, read: [] }; DB.notifs.push(n); save('sendNotif', n); toast('أُرسل التنبيه'); } }); break;
    case 'start': closeSheet(); startMeet(s); break;
    case 'remind': e.stopPropagation(); tgSheet(s, `السلام عليكم ورحمة الله يا ${s.name}،\nأذكّرك بلقائنا ${dd(s.next) === 1 ? 'غدًا' : ''} ${fd(s.next)} الساعة ${ft(s.next)}.\nأسأل الله أن ييسر لنا لقاءً نافعًا.`, `تذكير ${s.name}`); break;
    case 'contact': { const o = upcomingSlots(40).find(x => fits(s, x.x)); tgSheet(s, `السلام عليكم ورحمة الله يا ${s.name}،\nأود أن نتفق على موعد للقائنا الفردي القادم. ${o ? `هل يناسبك ${fd(o.d)} الساعة ${ft(o.d)}؟ ` : ''}وإن لم يناسبك فاقترح وقتًا آخر.`, `رسالة إلى ${s.name}`); break; }
    case 'msg': tgSheet(s, `السلام عليكم ورحمة الله يا ${s.name}،\n`, `رسالة إلى ${s.name}`); break;
    case 'sched': schedSheet(s); break;
    case 'pick': s.next = iso(new Date(+b.dataset.t)); saveStudent(s); closeSheet(); render(); toast(`ثُبّت موعد ${s.name}: ${fd(s.next)}، ${ft(s.next)}`); break;
    case 'pickc': { const ds = $('#cd').value, ts = $('#ct').value; if (!ds || !ts) { toast('اختر اليوم والساعة'); break; } s.next = iso(fromInputs(ds, ts)); saveStudent(s); closeSheet(); render(); toast(`ثُبّت موعد ${s.name}: ${fd(s.next)}، ${ft(s.next)}`); break; }
    case 'unsched': confirmDel(`إلغاء موعد ${s.name} الحالي؟`, 'إلغاء الموعد', () => { s.next = null; saveStudent(s); closeSheet(); render(); toast('أُلغي الموعد'); }); break;
    case 'axis': axisSheet(s, b.dataset.x); break;
    case 'nedit': { const n = s.notes.find(x => x.id === b.dataset.n); if (n) noteSheet(s, n); break; }
    case 'ndel': confirmDel('حذف هذه الملاحظة؟ لا يمكن التراجع عن الحذف.', 'حذف الملاحظة', () => { s.notes = s.notes.filter(x => x.id !== b.dataset.n); saveStudent(s); closeSheet(); render(); toast('حُذفت الملاحظة'); }); break;
    case 'meetv': { const m = s.meets.find(x => x.id === b.dataset.m); if (m) meetSheet(s, m); break; }
    case 'meetnew': { const m = { id: uid('m'), at: iso(now()), mode: MODES[0], dur: 30, sum: '', cancel: false }; s.meets.push(m); meetSheet(s, m); const cancel = () => { if (!m.sum && !s.notes.some(n => n.mid === m.id) && !$('#ms').value.trim()) s.meets = s.meets.filter(x => x !== m); }; $('#sheet [data-a=sx]').addEventListener('click', cancel, { once: true }); break; }
    case 'mnadd': { const m = s.meets.find(x => x.id === b.dataset.m); sheet('ملاحظة لهذا اللقاء', `<section class="sec"><div class="grp"><label class="row ni fld"><span class="tx" style="flex:none;min-width:5.5em"><b>المحور</b></span><select class="fi" id="nax">${DB.groups.map(g => `<optgroup label="${esc(g.name)}">${DB.axes.filter(a => a.g === g.id).map(a => `<option value="${a.id}">${esc(a.name)}</option>`).join('')}</optgroup>`).join('')}</select></label></div></section>` + sec('الملاحظة', [`<textarea class="ta lg" id="ne" aria-label="الملاحظة"></textarea>`]), { done: () => { const t = $('#ne').value.trim(); if (!t) return false; s.notes.push({ id: uid('n'), ax: $('#nax').value, at: m.at, text: t, mid: m.id }); saveStudent(s); render(); setTimeout(() => meetSheet(s, m), 360); } }); break; }
    case 'mdel': { const m = s.meets.find(x => x.id === b.dataset.m); const cnt = s.notes.filter(n => n.mid === m.id).length; actions(`حذف لقاء ${fdy(m.at)} مع ${s.name}؟ لا يمكن التراجع عن الحذف.`, cnt ? [{ t: `حذف اللقاء وملاحظاته (${cnt})`, d: 1 }, { t: 'حذف اللقاء وإبقاء ملاحظاته', d: 1 }] : [{ t: 'حذف اللقاء', d: 1 }], k => { if (cnt && k === 0) s.notes = s.notes.filter(n => n.mid !== m.id); else s.notes.forEach(n => { if (n.mid === m.id) n.mid = null; }); s.meets = s.meets.filter(x => x !== m); saveStudent(s); closeSheet(); render(); toast('حُذف اللقاء'); }); break; }
    case 'stnew': studentSheet(null); break;
    case 'stedit': studentSheet(s); break;
    case 'saadd': studentSheet.A.push({ d: 0, m: 1200 }); studentSheet.draw(); break;
    case 'sadel': studentSheet.A.splice(+b.dataset.i, 1); studentSheet.draw(); break;
    case 'sdel': confirmDel(`حذف ${s.name} وكل ملاحظاته ولقاءاته؟ لا يمكن التراجع عن الحذف.`, 'حذف الطالب', () => { DB.students = DB.students.filter(x => x !== s); save('delStudent', s.id); stu = null; closeSheet(); render(); toast('حُذف الطالب'); }); break;
    case 'meedit': sheet('اسمك', sec('', [`<input class="in1" id="nm" value="${esc(DB.me.name)}" aria-label="الاسم">`]), { done: () => { const v = $('#nm').value.trim(); if (!v) return false; DB.me.name = v; save('saveMe', { name: v }); render(); } }); break;
    case 'slots': AV = { dur: DB.me.dur || 60, av: JSON.parse(JSON.stringify(DB.me.av || {})) }; sheet('أوقاتي المتاحة', ''); avSheet(); break;
    case 'avdur': AV.dur = +b.dataset.m; avSheet(); break;
    case 'avadd': { const R = AV.av[b.dataset.d]; const last = R[R.length - 1][1]; R.push([Math.min(last + 60, 1380), Math.min(last + 180, 1439)]); avSheet(); break; }
    case 'avdel': { const [d, i] = b.dataset.k.split('|'); AV.av[d].splice(+i, 1); avSheet(); break; }
    case 'axadmin': sheet('المحاور', ''); axAdmin(); break;
    case 'gedit': { const g = DB.groups.find(x => x.id === b.dataset.g); nameSheet('اسم المجموعة', g.name, v => { g.name = v; saveAxes(); }, DB.axes.some(a => a.g === g.id) ? null : () => { DB.groups = DB.groups.filter(x => x !== g); saveAxes(); }); break; }
    case 'axedit': { const x = DB.axes.find(y => y.id === b.dataset.x); nameSheet('اسم المحور', x.name, v => { x.name = v; saveAxes(); }, () => { DB.axes = DB.axes.filter(y => y !== x); saveAxes(); }); break; }
    case 'axadd': nameSheet('محور جديد', '', v => { DB.axes.push({ id: uid('a'), g: b.dataset.g, name: v }); saveAxes(); }); break;
    case 'gadd': nameSheet('مجموعة محاور جديدة', '', v => { DB.groups.push({ id: uid('g'), name: v }); saveAxes(); }); break;
    case 'nmdel': { const f = nameSheet.del; confirmDel('حذف المحور؟ تبقى الملاحظات المكتوبة فيه محفوظة في سجل الطالب.', 'حذف', () => { f(); closeSheet(); setTimeout(axAdmin, 360); }); break; }
    case 'users': { const U = DB.users.filter(u => u.role !== 'admin'); sheet('المربون', sec('', U.map(u => row({ t: esc(u.name), s: u.role === 'pending' ? 'ينتظر الموافقة' : `${DB.students.filter(s2 => s2.mentor === u.id).length} طلاب`, sc: u.role === 'pending' ? 'rd' : '', act: 'useract', data: `data-u="${u.id}"` }))) || '<div class="empty">لا يوجد مربون بعد. يدخل المربي بفتح البوت، ثم يظهر طلبه هنا.</div>', { cancel: 'إغلاق' }); break; }
    case 'useract': { const u = DB.users.find(x => x.id === +b.dataset.u); const opts = u.role === 'pending' ? [{ t: 'وافق: يدخل مربيًا' }, { t: 'ارفض الطلب', d: 1 }] : [{ t: 'اجعله مشرفًا عامًّا' }, { t: 'أوقف حسابه', d: 1 }]; actions(u.name, opts, i => { if (u.role === 'pending') u.role = i ? 'removed' : 'mentor'; else u.role = i ? 'removed' : 'admin'; if (u.role === 'removed') DB.users = DB.users.filter(x => x !== u); save('setUser', u.id, u.role); closeSheet(); render(); toast('حُفظ'); }); break; }
    case 'semedit': sheet('الفصل الحالي', sec('', [`<input class="in1" id="nm" value="${esc(DB.sem || '')}" aria-label="الفصل">`]), { done: () => { DB.sem = $('#nm').value.trim(); save('saveSem', DB.sem); render(); } }); break;
    case 'role': DB.me = DB.users.find(u => u.id === (DB.me.role === 'admin' ? 1 : 9)); tab = DB.me.role === 'admin' ? 'board' : 'home'; stu = null; saveDemo(); render(); scrollTo(0, 0); break;
    case 'reset': confirmDel('إعادة بيانات المثال كما كانت؟ تُمسح تعديلاتك في نسخة التجربة.', 'إعادة البيانات', () => { DB = seed(); DB.me = DB.users[0]; saveDemo(); tab = 'home'; stu = null; render(); }); break;
    case 'mcancel': keep(); sheet('لم يتم اللقاء', sec('السبب', [`<textarea class="ta" id="mr" aria-label="السبب"></textarea>`]), { cancel: 'رجوع', done: () => { const s2 = M.s; s2.meets.push({ id: uid('m'), at: iso(new Date(M.t0)), mode: '—', dur: 0, cancel: true, sum: $('#mr').value.trim() }); s2.next = null; saveStudent(s2); closeMeet(); render(); setTimeout(() => schedSheet(s2), 360); } }); break;
    case 'mend': endMeet(); break;
    case 'mnote': { keep(); const x = b.dataset.x; const N = notesOf(M.s, x); sheet(axName(x), sec('ملاحظة هذا اللقاء', [`<textarea class="ta lg" id="nn" aria-label="ملاحظة هذا اللقاء">${esc(M.notes[x] || '')}</textarea>`]) + sec('الملاحظات السابقة', N.length ? N.map(n => `<div class="note"><small>${fdy(n.at)}</small><p>${esc(n.text)}</p></div>`) : [`<div class="note"><p style="color:var(--l2)">لا توجد ملاحظات سابقة.</p></div>`]), { done: () => { const t = $('#nn').value.trim(); if (t) M.notes[x] = t; else delete M.notes[x]; drawMeet(); } }); setTimeout(() => { const n = $('#nn'); n && n.focus(); }, 400); break; }
    case 'mmode': keep(); actions('طريقة اللقاء', MODES, i => { M.mode = MODES[i]; drawMeet(); }); break;
    case 'mnext': { keep(); const s2 = M.s; const all = upcomingSlots(40).filter(a => a.d > new Date(+now() + 3600e3)).sort((x, y) => (fits(s2, y.x) ? 1 : 0) - (fits(s2, x.x) ? 1 : 0) || x.d - y.d).slice(0, 8); actions('موعد اللقاء القادم', all.map(o => `${fd(o.d)}، ${ft(o.d)}${fits(s2, o.x) ? ' (يناسبه)' : ''}`), i => { M.next = all[i].d; drawMeet(); }); break; }
  }
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.avday != null) { const d = t.dataset.avday; if (t.checked) AV.av[d] = [[1200, 1320]]; else delete AV.av[d]; avSheet(); return; }
  if (t.dataset.avt) { const [d, i, k] = t.dataset.avt.split('|'); AV.av[d][+i][+k] = tNum(t.value); return; }
  if (t.dataset.sa) { const [i, k] = t.dataset.sa.split('|'); studentSheet.A[+i][k] = k === 'd' ? +t.value : tNum(t.value); return; }
  if (t.dataset.r) { DB.me.remind = DB.me.remind || {}; DB.me.remind[t.dataset.r] = t.checked; save('saveMe', { remind: DB.me.remind }); toast(t.checked ? 'فُعّل التذكير' : 'أُوقف التذكير'); }
});
$('#sw').addEventListener('click', e => { if (e.target.id === 'sw') closeSheet(); });
$('#acts').addEventListener('click', e => { if (e.target.id === 'acts') $('#acts').classList.remove('on'); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') { if ($('#acts').classList.contains('on')) $('#acts').classList.remove('on'); else closeSheet(); } });

/* ---------- التشغيل ---------- */
try { const m = localStorage.getItem('mode'); if (m && m !== 'auto') document.documentElement.dataset.mode = m; } catch (_) {}
async function boot() {
  if (TG) { TG.ready(); TG.expand(); try { TG.setHeaderColor('secondary_bg_color'); } catch (_) {} TG.BackButton.onClick(() => { if ($('#sw').classList.contains('on')) closeSheet(); else { stu = null; render(); } }); if (!localStorage.getItem('mode') && TG.colorScheme) document.documentElement.dataset.mode = TG.colorScheme; }
  if (DEMO) { DB = loadDemo(); }
  else {
    $('#app').innerHTML = '<div class="empty" style="margin:40vh 16px 0">جارٍ التحميل…</div>';
    try { DB = await call('boot'); }
    catch (e) { $('#app').innerHTML = `<div class="body" style="padding-top:30vh"><div class="empty">${esc(e.message)}</div></div>`; return; }
    if (DB.me.role === 'pending') { $('#tabs').style.display = 'none'; $('#app').innerHTML = `<div class="body" style="padding-top:25vh;text-align:center"><h2>طلبك وصل إلى المشرف العام</h2><p style="color:var(--l2)">ستصلك رسالة من البوت عند الموافقة، ثم تفتح التطبيق من جديد.</p></div>`; return; }
  }
  tab = DB.me.role === 'admin' ? 'board' : 'home'; render();
}
boot();
}
