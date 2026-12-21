/* المعايشة التربوية — الواجهة (تُقدَّم من Google Apps Script) */
{
let K = window.MUAYSHA_K || '';
const GS = window.google && google.script && google.script.run;
const DAY = 864e5;
const MODES = ['مكالمة صوتية', 'مكالمة مرئية', 'رسائل مكتوبة'];
const DN = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const MN = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
let DB = null;

/* ---------- الاتصال بالخادم ---------- */
const call = (fn, ...args) => new Promise((res, rej) => {
  if (!GS) return rej(new Error('افتح التطبيق من زر البوت'));
  google.script.run.withSuccessHandler(r => { let j; try { j = JSON.parse(r); } catch (e) { return rej(new Error('ردّ غير متوقع من الخادم')); } j.error ? rej(new Error(j.error)) : res(j.result); }).withFailureHandler(e => rej(new Error(e && e.message || 'تعذّر الاتصال بالخادم'))).api(K, fn, JSON.stringify(args));
});
const save = async (fn, ...a) => { try { return await call(fn, ...a); } catch (e) { toast('لم يُحفظ: ' + e.message); throw e; } };
const saveStudent = s => save('saveStudent', s).catch(() => {});

/* ---------- أدوات ---------- */
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const now = () => new Date();
const iso = d => new Date(d).toISOString();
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
const weekStart = (d = now()) => { const x = D0(d); x.setDate(x.getDate() - x.getDay()); return x; };
const isAdmin = () => DB.me.role === 'admin';
const LATE = () => Math.max(1, Number((DB && DB.cfg || {}).lateDays) || 14);
const GOAL = () => Math.max(1, Number((DB && DB.cfg || {}).weekGoal) || 5);
const MQ = matchMedia('(min-width:1000px)');
let desk = MQ.matches;
const regCount = L => L.filter(s => s.tg).length;
const idsLine = L => `لهم معرّفات ${regCount(L)} من ${L.length}`;
const S = id => DB.students.find(s => s.id === id);
const F = id => DB.fields.find(f => f.id === id);
const G = id => DB.groups.find(g => g.id === id);
const U = id => DB.users.find(u => u.id === id);
const ageOf = s => { const b = (s.info || {}).birth || ''; const m = b.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/); if (!m || b === '01/01/2004') return ''; const d = new Date(+m[3], +m[2] - 1, +m[1]); let a = now().getFullYear() - d.getFullYear(); if (now() < new Date(now().getFullYear(), d.getMonth(), d.getDate())) a--; return a > 5 && a < 90 ? a : ''; };
const infoLine = s => { const I = s.info || {}, a = ageOf(s); return [I.country, a ? `${a} سنة` : ''].filter(Boolean).join(' · '); };
const fName = id => (F(id) || { name: 'خانة محذوفة' }).name;
const groupName = id => (G(id) || { name: 'بلا مجموعة' }).name;
const gm = g => (g && (Array.isArray(g.mentors) ? g.mentors : g.mentor ? [g.mentor] : [])) || [];
const mentorsOf = g => gm(g).map(U).filter(Boolean);
const mentorNamesOf = g => mentorsOf(g).map(u => u.name).join(' و');
const mentorsOfS = s => mentorsOf(G(s.group));
const myGroups = () => DB.groups.filter(g => gm(g).includes(DB.me.id));
const isAdminMentor = () => isAdmin() && myGroups().length > 0;
const myStudents = () => { const ids = myGroups().map(g => g.id); return DB.students.filter(s => ids.includes(s.group)); };
const mine = () => DB.students;
const visFields = s => { const ms = gm(G(s.group)); return DB.fields.filter(f => { const c = f.scope || {}; const okM = !c.m || c.m === 'all' || (c.m === 'only' ? ms.some(m => (c.ml || []).includes(m)) : !ms.some(m => (c.ml || []).includes(m))); const okS = !c.s || c.s === 'all' || (c.s === 'only' ? (c.sl || []).includes(s.id) : !(c.sl || []).includes(s.id)); return okM && okS; }); };
const notesOf = (s, f) => s.notes.filter(n => n.f === f).sort((a, b) => new Date(a.at) - new Date(b.at));
const lastCh = (s, f) => { let c = ''; notesOf(s, f).forEach(n => { if (n.ch) c = n.ch; }); return c; };
const chCls = (f, ch) => { if (!f || !ch) return ''; const i = f.opts.indexOf(ch), n = f.opts.length; if (i < 0 || n < 2) return 'c1'; const r = i / (n - 1); return r === 0 ? 'c0' : r < .5 ? 'c1' : r < 1 ? 'c2' : 'c3'; };
const chip = (f, ch) => ch ? `<span class="chip ${chCls(f, ch)}">${esc(ch)}</span>` : '';
const lastContact = s => { let t = 0; s.meets.forEach(m => { if (!m.cancel) t = Math.max(t, +new Date(m.at)); }); return t; };
const sinceDays = s => { const t = lastContact(s) || +new Date(s.created || now()); return Math.floor((now() - t) / DAY); };
const metIn = (s, a, b) => s.meets.some(m => !m.cancel && new Date(m.at) >= a && new Date(m.at) < b);
/* حالة الطالب هذا الأسبوع: [نص، صنف] الصنف: ok | plan | late | wait */
function wstat(s) {
  const ws = weekStart(), we = new Date(+ws + 7 * DAY);
  const met = s.meets.filter(m => !m.cancel && new Date(m.at) >= ws).sort((a, b) => new Date(b.at) - new Date(a.at))[0];
  if (met) return [`تم التواصل هذا الأسبوع، ${DN[new Date(met.at).getDay()]}`, 'ok'];
  const days = sinceDays(s), lc = lastContact(s);
  if (s.next && new Date(s.next) >= now() && new Date(s.next) < we) return [`موعده هذا الأسبوع: ${dd(s.next) === 0 ? 'اليوم' : dd(s.next) === 1 ? 'غدًا' : DN[new Date(s.next).getDay()]}، ${ft(s.next)}`, 'plan'];
  if (days > LATE()) return [lc ? `متأخر: لم يُتواصل معه منذ ${days} يومًا` : `متأخر: لم يُلتقَ به منذ أُضيف قبل ${days} يومًا`, 'late'];
  if (s.next && new Date(s.next) < now()) return [`فات موعده قبل ${-dd(s.next)} أيام ولم يُسجَّل اللقاء`, 'late'];
  return [`لم يُتواصل معه هذا الأسبوع${lc ? `، آخر تواصل قبل ${days} يومًا` : ''}`, 'wait'];
}
const I = {
  home: '<path d="M5 12l-2 0l9 -9l9 9l-2 0"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2 -2v-7"/><path d="M9 21v-6a2 2 0 0 1 2 -2h2a2 2 0 0 1 2 2v6"/>',
  users: '<path d="M9 7m-4 0a4 4 0 1 0 8 0a4 4 0 1 0 -8 0"/><path d="M3 21v-2a4 4 0 0 1 4 -4h4a4 4 0 0 1 4 4v2"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/><path d="M21 21v-2a4 4 0 0 0 -3 -3.85"/>',
  more: '<path d="M5 12m-1 0a1 1 0 1 0 2 0a1 1 0 1 0 -2 0"/><path d="M12 12m-1 0a1 1 0 1 0 2 0a1 1 0 1 0 -2 0"/><path d="M19 12m-1 0a1 1 0 1 0 2 0a1 1 0 1 0 -2 0"/>',
  board: '<path d="M3 3v18h18"/><path d="M20 18v3"/><path d="M16 16v5"/><path d="M12 13v8"/><path d="M8 16v5"/><path d="M3 11c6 0 5 -5 9 -5s4 3 9 3"/>',
  chev: '<path d="M9 6l6 6l-6 6"/>', back: '<path d="M9 6l6 6l-6 6"/>', fwd: '<path d="M15 6l-6 6l6 6"/>',
  cal: '<path d="M4 7a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2z"/><path d="M16 3v4"/><path d="M8 3v4"/><path d="M4 11h16"/>',
  send: '<path d="M10 14l11 -11"/><path d="M21 3l-6.5 18a.55 .55 0 0 1 -1 0l-3.5 -7l-7 -3.5a.55 .55 0 0 1 0 -1l18 -6.5"/>',
  play: '<path d="M7 4v16l13 -8z"/>', plus: '<path d="M12 5l0 14"/><path d="M5 12l14 0"/>',
  search: '<path d="M10 10m-7 0a7 7 0 1 0 14 0a7 7 0 1 0 -14 0"/><path d="M21 21l-6 -6"/>',
  bell: '<path d="M10 5a2 2 0 1 1 4 0a7 7 0 0 1 4 6v3a4 4 0 0 0 2 3h-16a4 4 0 0 0 2 -3v-3a7 7 0 0 1 4 -6"/><path d="M9 17v1a3 3 0 0 0 6 0v-1"/>',
  user: '<path d="M8 7a4 4 0 1 0 8 0a4 4 0 0 0 -8 0"/><path d="M6 21v-2a4 4 0 0 1 4 -4h4a4 4 0 0 1 4 4v2"/>',
  list: '<path d="M9 6l11 0"/><path d="M9 12l11 0"/><path d="M9 18l11 0"/><path d="M5 6l0 .01"/><path d="M5 12l0 .01"/><path d="M5 18l0 .01"/>',
  upload: '<path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2 -2v-2"/><path d="M7 9l5 -5l5 5"/><path d="M12 4l0 12"/>',
  sheet: '<path d="M14 3v4a1 1 0 0 0 1 1h4"/><path d="M17 21h-10a2 2 0 0 1 -2 -2v-14a2 2 0 0 1 2 -2h7l5 5v11a2 2 0 0 1 -2 2z"/><path d="M8 11h8v7h-8z"/><path d="M8 15h8"/><path d="M11 11v7"/>',
  moon: '<path d="M12 3c.132 0 .263 0 .393 0a7.5 7.5 0 0 0 7.92 12.446a9 9 0 1 1 -8.313 -12.454z"/>',
  book: '<path d="M3 19a9 9 0 0 1 9 0a9 9 0 0 1 9 0"/><path d="M3 6a9 9 0 0 1 9 0a9 9 0 0 1 9 0"/><path d="M3 6l0 13"/><path d="M12 6l0 13"/><path d="M21 6l0 13"/>',
  sun: '<path d="M12 12m-4 0a4 4 0 1 0 8 0a4 4 0 1 0 -8 0"/><path d="M3 12h1m8 -9v1m8 8h1m-9 8v1m-6.4 -15.4l.7 .7m12.1 -.7l-.7 .7m0 11.4l.7 .7m-12.1 -.7l-.7 .7"/>'
};
const ic = (n, c = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${c ? `class="${c}"` : ''} aria-hidden="true">${I[n]}</svg>`;
const row = o => `<${o.act ? 'button' : 'div'} class="row ${o.icon || o.av ? '' : 'ni'} ${o.cls || ''}" ${o.act ? `data-a="${o.act}"` : ''} ${o.data || ''}>${o.icon ? `<span class="ic ${o.ic || 'a'}">${ic(o.icon)}</span>` : ''}${o.av || ''}<span class="tx"><b>${o.t}</b>${o.s ? `<small class="${o.sc || ''}">${o.s}</small>` : ''}</span>${o.v ? `<span class="val ${o.vc || ''}">${o.v}</span>` : ''}${o.tail || ''}${o.act && !o.nochev ? ic('chev', 'chev') : ''}</${o.act ? 'button' : 'div'}>`;
const sec = (h, rows, o = {}) => rows.length ? `<section class="sec">${h ? `<div class="hd ${o.hc || ''}">${h}</div>` : ''}<div class="grp">${rows.join('')}</div>${o.f ? `<div class="ft">${o.f}</div>` : ''}</section>` : '';
const field = (label, html) => `<label class="row ni fld"><span class="tx lbl"><b>${label}</b></span>${html}</label>`;
const inp = (id, v, type = 'text', extra = '') => `<input class="fi" id="${id}" type="${type}" value="${esc(v)}" ${extra}>`;
const sel = (id, opts, v) => `<select class="fi" id="${id}">${opts.map(o => `<option value="${esc(o[0])}" ${o[0] === v ? 'selected' : ''}>${esc(o[1])}</option>`).join('')}</select>`;
const isDark = () => { const c = getComputedStyle(document.body).colorScheme; return c === 'dark' || (c.includes('light') && c.includes('dark') && matchMedia('(prefers-color-scheme: dark)').matches); };
const unread = () => isAdmin() ? 0 : DB.notifs.filter(n => !(n.read || []).includes(DB.me.id)).length;
const bellBtn = () => isAdmin() ? '' : `<button class="nb bell" data-a="notifs" aria-label="التنبيهات">${ic('bell')}${unread() ? `<span class="dot">${unread()}</span>` : ''}</button>`;
const themeBtn = () => `<button class="nb" data-a="theme" aria-label="${isDark() ? 'الوضع النهاري' : 'الوضع الليلي'}">${ic(isDark() ? 'sun' : 'moon')}</button>`;
const navbar = (title, o = {}) => `<header class="nav ${o.small ? 'small' : ''}" id="nav"><div class="bar"><span style="display:flex">${o.lead || ''}</span><span class="ttl">${esc(title)}</span><span style="display:flex">${o.trail || ''}${themeBtn()}</span></div>${o.small ? '' : `<div class="big">${esc(title)}</div>${o.sub ? `<div class="sub">${o.sub}</div>` : ''}`}</header>`;
const foot = () => `<div class="foot"><div class="bars" aria-hidden="true"><i></i><i></i><i></i><i></i></div>أكاديمية الجيل الصاعد</div>`;
const avatar = (s, cls = '') => `<span class="av ${cls}">${esc((s.name || '؟').replace(/^أ\.\s*/, '')[0])}</span>`;
const avCls = k => k === 'late' ? 'r' : k === 'ok' ? 'ok' : '';
const toast = t => { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(e._t); e._t = setTimeout(() => e.classList.remove('on'), 2800); };
const openLink = url => { const w = window.open(url, '_blank'); if (!w) location.href = url; };
const stRow = s => { const w = wstat(s); return row({ av: avatar(s, avCls(w[1])), t: esc(s.name), s: esc(w[0]), sc: w[1] === 'late' ? 'rd' : w[1] === 'ok' ? 'okc' : '', act: 'stu', data: `data-s="${s.id}"` }); };

/* ---------- الأوراق ---------- */
let onDone = null, actCb = null;
function sheet(title, body, o = {}) { onDone = o.done || null; $('#sheet').innerHTML = `<div class="grab"></div><div class="shd"><button class="nb" data-a="sx">${o.cancel || 'إلغاء'}</button><h3>${esc(title)}</h3>${o.done ? `<button class="nb b" data-a="sok">${o.doneT || 'حفظ'}</button>` : '<span></span>'}</div><div class="sbody">${body}</div>`; $('#sw').classList.add('on'); }
const resheet = (title, body, o) => { const sb = $('#sheet .sbody'), st = sb ? sb.scrollTop : 0; sheet(title, body, o); const n = $('#sheet .sbody'); if (n) n.scrollTop = st; };
const closeSheet = () => { $('#sw').classList.remove('on'); onDone = null; setTimeout(() => { if (!$('#sw').classList.contains('on')) $('#sheet').classList.remove('guide'); }, 350); };
function actions(title, opts, cb) { actCb = cb; $('#acts').innerHTML = `<div class="g">${title ? `<p>${esc(title)}</p>` : ''}${opts.map((o, i) => `<button data-a="actp" data-i="${i}" class="${o.d ? 'd' : ''}">${esc(o.t || o)}</button>`).join('')}</div><div class="g"><button class="c" data-a="actx">إلغاء</button></div>`; $('#acts').classList.add('on'); }
const confirmDel = (title, label, cb) => actions(title, [{ t: label, d: 1 }], () => cb());

/* ---------- الحالة ---------- */
let tab = 'home', stu = null, seg = 'fields', q = '', from = 'home', calV = 'week', calRef = now(), stView = 'list', stViewSet = false;
const curView = () => stViewSet ? stView : (desk ? 'table' : 'list');
const tabsFor = () => isAdmin() ? (isAdminMentor() ? [['mine', 'مجموعتي', 'home']] : []).concat([['board', 'اللوحة', 'board'], ['st', 'الطلاب', 'users'], ['cal', 'التقويم', 'cal'], ['more', 'الإدارة', 'more']]) : [['home', 'اليوم', 'home'], ['st', 'الطلاب', 'users'], ['cal', 'التقويم', 'cal'], ['more', 'المزيد', 'more']];

/* ---------- اليوم (المربي) ---------- */
function vHome(L0) {
  const L = L0 || mine(), ws = weekStart(), we = new Date(+ws + 7 * DAY);
  const today = L.filter(s => s.next && dd(s.next) === 0).sort((a, b) => new Date(a.next) - new Date(b.next));
  const tom = L.filter(s => s.next && dd(s.next) === 1);
  const late = L.filter(s => wstat(s)[1] === 'late').sort((a, b) => sinceDays(b) - sinceDays(a));
  const wait = L.filter(s => wstat(s)[1] === 'wait').sort((a, b) => sinceDays(b) - sinceDays(a));
  const done = L.filter(s => metIn(s, ws, we)).length, goal = Math.min(GOAL(), L.length);
  const nn = DB.notifs.filter(n => !(n.read || []).includes(DB.me.id));
  let h = navbar(L0 ? 'مجموعتي' : 'اليوم', { sub: `${fd(now())}${DB.sem ? ' · ' + esc(DB.sem) : ''}`, lead: bellBtn() }) + '<div class="body">';
  if (L.length && regCount(L) < L.length) h += `<div class="task"><div class="k">مهمتك الأولى: معرّفات طلابك</div><p>أدخلت معرّفات ${regCount(L)} من ${L.length} من طلابك.</p><div class="meter"><i style="width:${Math.round(100 * regCount(L) / L.length)}%"></i></div><button class="go" data-a="ids">أدخل المعرّفات</button></div>`;
  if (nn.length) h += sec('', nn.slice(-1).map(n => row({ icon: 'bell', ic: 'p', t: esc(n.text), s: `من ${esc(n.by)} · ${fd(n.at)}`, act: 'notifs' })));
  for (const s of today) h += `<div class="hero"><div class="k">لقاء اليوم</div><h2>${esc(s.name)}</h2><div class="t">${ft(s.next)}</div><button class="go" data-a="start" data-s="${s.id}">ابدأ اللقاء</button></div>`;
  if (L.length) h += `<section class="sec"><div class="hd">هذا الأسبوع</div><div class="grp"><div class="row ni goal"><span class="tx"><b>تواصلت مع ${done} من ${L.length} طلاب</b><small>${done >= goal ? 'أتممت هدف الأسبوع، بارك الله فيك.' : `بقي ${goal - done} لتصل إلى هدف الأسبوع: ${goal} طلاب.`}</small></span></div><div class="meter"><i style="width:${Math.round(100 * Math.min(done, goal) / Math.max(goal, 1))}%"></i></div></div></section>`;
  h += sec('غدًا', tom.map(s => row({ av: avatar(s), t: esc(s.name), s: ft(s.next), act: 'stu', nochev: 1, data: `data-s="${s.id}"`, tail: `<span class="pillb" data-a="remind" data-s="${s.id}" role="button">ذكّره</span>` })));
  h += sec(`متأخرون: أكثر من ${LATE()} يومًا بلا تواصل`, late.map(s => row({ av: avatar(s, 'r'), t: esc(s.name) + (s.tg ? ` <span class="tgu">@${esc(s.tg)}</span>` : ''), s: esc(wstat(s)[0]), sc: 'rd', act: 'stu', data: `data-s="${s.id}"` })), { hc: 'rd' });
  h += sec('لم تتواصل معهم هذا الأسبوع', wait.map(s => row({ av: avatar(s), t: esc(s.name), s: esc(wstat(s)[0]), act: 'stu', data: `data-s="${s.id}"` })));
  const up = L.filter(s => s.next && dd(s.next) > 1 && dd(s.next) < 14).sort((a, b) => new Date(a.next) - new Date(b.next));
  h += sec('المواعيد القادمة', up.map(s => row({ av: avatar(s), t: esc(s.name), s: `${fd(s.next)}، ${ft(s.next)}`, act: 'stu', data: `data-s="${s.id}"` })));
  if (!L.length) h += `<div class="empty">لم يُضف طلاب إلى مجموعتك بعد. يضيفهم مسؤول المسار، ثم يظهرون هنا.</div>`;
  return h + foot() + '</div>';
}

/* ---------- اللوحة (المسؤول) ---------- */
function groupStats(g) {
  const L = DB.students.filter(s => s.group === g.id), ws = weekStart(), we = new Date(+ws + 7 * DAY);
  const met = L.filter(s => metIn(s, ws, we)).length, late = L.filter(s => wstat(s)[1] === 'late').length, plan = L.filter(s => wstat(s)[1] === 'plan').length;
  const in14 = L.filter(s => lastContact(s) && now() - lastContact(s) <= LATE() * DAY).length;
  const r = L.length ? in14 / L.length : 1;
  const health = !L.length ? ['بلا طلاب', ''] : r >= .75 ? ['منتظمة', 'c0'] : r >= .4 ? ['تحتاج متابعة', 'c2'] : ['مقصّرة وتحتاج تدخلًا', 'c3'];
  return { L, met, late, plan, in14, health };
}
function vBoard() {
  const all = DB.students, ws = weekStart(), we = new Date(+ws + 7 * DAY);
  const met = all.filter(s => metIn(s, ws, we)).length, late = all.filter(s => wstat(s)[1] === 'late').length;
  const meetsW = all.reduce((n, s) => n + s.meets.filter(m => !m.cancel && new Date(m.at) >= ws).length, 0);
  const pend = DB.users.filter(u => u.role === 'pending');
  let h = navbar('اللوحة', { sub: `${DB.sem ? esc(DB.sem) + ' · ' : ''}الأسبوع من ${fd(ws)}` }) + '<div class="body">';
  h += `<div class="tiles"><div class="tile"><b>${all.length}</b><span>طالبًا</span></div><div class="tile ok"><b>${met}</b><span>تواصلوا هذا الأسبوع</span></div><div class="tile"><b>${meetsW}</b><span>لقاءً هذا الأسبوع</span></div><div class="tile bad"><b>${late}</b><span>متأخرًا أكثر من ${LATE()} يومًا</span></div></div>`;
  h += sec('طلبات الدخول', pend.map(u => row({ icon: 'user', ic: 'o', t: esc(u.name) + (u.tg ? ` <span class="tgu">@${esc(u.tg)}</span>` : ''), s: DB.groups.some(g => gm(g).includes(u.id)) ? `مسجّل في القائمة: ${esc(DB.groups.filter(g => gm(g).includes(u.id)).map(g => g.name).join('، '))}` : 'غير مسجّل في قائمة المربين', act: 'approve', data: `data-u="${u.id}"` })), { hc: 'rd' });
  const gsub = (g, st) => { const m = mentorNamesOf(g); return `${m ? esc(m) : 'بلا مربٍّ'} · تواصل مع ${st.met} من ${st.L.length} هذا الأسبوع${st.plan ? ` · ${st.plan} مواعيد قادمة` : ''}${st.late ? ` · ${st.late} متأخرون` : ''} · ${idsLine(st.L)}`; };
  const hfoot = `منتظمة: تواصل المربي مع ثلاثة أرباع طلابه فأكثر خلال ${LATE()} يومًا. تحتاج متابعة: من الخُمسين إلى ثلاثة الأرباع. مقصّرة: أقل من ذلك.`;
  if (desk && DB.groups.length) h += `<section class="sec"><div class="hd">المجموعات</div><div class="gcards">${DB.groups.map(g => { const st = groupStats(g); return `<div class="gcard"><button class="gh" data-a="grp" data-g="${g.id}"><span class="tx"><b>${esc(g.name)} <span class="chip ${st.health[1]}">${st.health[0]}</span></b><small>${gsub(g, st)}</small></span>${ic('chev', 'chev')}</button>${st.L.length ? wkTable(st.L) : '<div class="empty">لا طلاب في هذه المجموعة.</div>'}</div>`; }).join('')}</div><div class="ft">${hfoot}</div></section>`;
  else h += sec('المجموعات', DB.groups.map(g => { const st = groupStats(g), m = mentorNamesOf(g); return row({ t: `${esc(g.name)} <span class="chip ${st.health[1]}">${st.health[0]}</span>`, s: `${m ? esc(m) : 'بلا مربٍّ'} · تواصل مع ${st.met} من ${st.L.length} هذا الأسبوع${st.plan ? ` · ${st.plan} مواعيد قادمة` : ''}${st.late ? ` · ${st.late} متأخرون` : ''}`, act: 'grp', data: `data-g="${g.id}"` }); }), { f: `منتظمة: تواصل المربي مع ثلاثة أرباع طلابه فأكثر خلال ${LATE()} يومًا. تحتاج متابعة: من الخُمسين إلى ثلاثة الأرباع. مقصّرة: أقل من ذلك.` });
  if (!DB.groups.length) h += `<div class="empty">لا توجد مجموعات بعد. ابدأ من «الإدارة» بإضافة المجموعات والمربين والطلاب.</div>`;
  const choice = DB.fields.filter(f => f.opts && f.opts.length);
  if (all.length) h += `<section class="sec"><div class="hd">الخانات: آخر اختيار لكل طالب</div><div class="statg">${choice.map(f => { const cnt = {}; let n = 0; all.forEach(s => { const c = lastCh(s, f.id); if (c) { cnt[c] = (cnt[c] || 0) + 1; n++; } }); return `<div class="grp stat"><div class="row ni"><span class="tx"><b>${esc(f.name)}</b><small>${n ? `قُيِّم ${n} من ${all.length} طلاب` : 'لم يُقيَّم أحد بعد'}</small></span></div>${n ? f.opts.map(o => `<div class="bar2"><span>${esc(o)}</span><i class="${chCls(f, o)}" style="width:${Math.round(100 * (cnt[o] || 0) / n)}%"></i><b>${cnt[o] || 0}</b></div>`).join('') : ''}</div>`; }).join('')}</div></section>`;
  const nf = DB.fields.filter(f => !(f.opts && f.opts.length));
  if (all.length) h += sec('خانات الملاحظات: عدد الطلاب الذين كُتب عنهم', nf.map(f => { const n = all.filter(s => notesOf(s, f.id).length).length; return row({ t: esc(f.name), v: `${n} من ${all.length}` }); }));
  return h + foot() + '</div>';
}
function wkTable(L) {
  const ws = weekStart(), W = [3, 2, 1, 0].map(k => new Date(+ws - k * 7 * DAY));
  const cell = (s, w) => { const e = new Date(+w + 7 * DAY); if (metIn(s, w, e)) return '<td class="y">تم</td>'; if (s.next && new Date(s.next) >= w && new Date(s.next) < e) return new Date(s.next) >= now() ? '<td class="p">موعد</td>' : '<td class="n">فات</td>'; return '<td class="n">—</td>'; };
  return `<div class="grp tw"><table class="wk"><thead><tr><th>الطالب</th>${W.map((w, i) => `<th>${i === 3 ? 'هذا الأسبوع' : `${w.getDate()} ${MN[w.getMonth()]}`}</th>`).join('')}</tr></thead><tbody>${L.map(s => `<tr data-a="stu" data-s="${s.id}"><td>${esc(s.name)}</td>${W.map(w => cell(s, w)).join('')}</tr>`).join('')}</tbody></table></div>`;
}
function groupSheet(g) {
  const st = groupStats(g), m = mentorNamesOf(g);
  sheet(g.name, sec('', [row({ t: gm(g).length > 1 ? 'المربون' : 'المربي', v: m ? esc(m) : 'بلا مربٍّ' }), row({ t: 'الحالة', v: `<span class="chip ${st.health[1]}">${st.health[0]}</span>` }), row({ t: `تواصل خلال ${LATE()} يومًا`, v: `${st.in14} من ${st.L.length}` })]) +
    (st.L.length ? `<section class="sec"><div class="hd">التواصل في آخر أربعة أسابيع</div>${wkTable(st.L)}</section>` : '') +
    sec('الطلاب هذا الأسبوع', st.L.map(stRow)), { cancel: 'إغلاق' });
}

/* ---------- التقويم ---------- */
function events() { const E = []; for (const s of mine()) { for (const m of s.meets) E.push({ s, at: new Date(m.at), kind: m.cancel ? 'x' : 'done', m }); if (s.next) E.push({ s, at: new Date(s.next), kind: 'next' }); } return E.sort((a, b) => a.at - b.at); }
const evRow = e => row({ av: avatar(e.s, e.kind === 'done' ? 'ok' : e.kind === 'next' && e.at < now() ? 'r' : ''), t: esc(e.s.name) + (isAdmin() ? ` <span class="tgu">${esc(groupName(e.s.group))}</span>` : ''), s: `${ft(e.at)} · ${e.kind === 'next' ? (e.at < now() ? 'فات موعده' : 'موعد قادم') : e.kind === 'x' ? 'لم يتم' : 'تم اللقاء'}`, sc: e.kind === 'x' || (e.kind === 'next' && e.at < now()) ? 'rd' : '', act: e.kind === 'next' ? 'stu' : 'meetv', data: e.kind === 'next' ? `data-s="${e.s.id}"` : `data-s="${e.s.id}" data-m="${e.m.id}"` });
function vCal() {
  const E = events(), ref = D0(calRef); let title, body = '';
  const dayList = d => { const L = E.filter(e => +D0(e.at) === +d); return L.length ? `<div class="grp">${L.map(evRow).join('')}</div>` : ''; };
  if (calV === 'week') {
    const st = weekStart(ref), en = new Date(+st + 6 * DAY); title = `${st.getDate()} ${MN[st.getMonth()]} – ${en.getDate()} ${MN[en.getMonth()]}`;
    for (let i = 0; i < 7; i++) { const d = new Date(+st + i * DAY), L = dayList(d); body += `<section class="sec"><button class="hd daybtn ${dd(d) === 0 ? 'today' : ''}" data-a="calday" data-d="${+d}">${fd(d)}${dd(d) === 0 ? ' · اليوم' : ''}</button>${L || '<div class="grp"><div class="row ni"><span class="tx"><small>لا لقاءات</small></span></div></div>'}</section>`; }
  } else if (calV === 'month') {
    const f = new Date(ref.getFullYear(), ref.getMonth(), 1), days = new Date(ref.getFullYear(), ref.getMonth() + 1, 0).getDate(); title = `${MN[f.getMonth()]} ${f.getFullYear()}`;
    let g = ['أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'].map(n => `<div class="mh">${n}</div>`).join('') + '<div></div>'.repeat(f.getDay());
    for (let i = 1; i <= days; i++) { const d = new Date(f.getFullYear(), f.getMonth(), i); const n = E.filter(e => +D0(e.at) === +d).length; g += `<button class="mday ${dd(d) === 0 ? 'today' : ''} ${+ref === +d ? 'sel' : ''}" data-a="calsel" data-d="${+d}"><span>${i}</span>${n ? `<i>${n > 1 ? n : ''}</i>` : ''}</button>`; }
    body = `<div class="month">${g}</div><section class="sec"><div class="hd">${fd(ref)}</div>${dayList(ref) || '<div class="empty">لا لقاءات في هذا اليوم.</div>'}</section>`;
  } else { title = fdy(ref); body = `<section class="sec"><div class="hd">${fd(ref)}</div>${dayList(ref) || '<div class="empty">لا لقاءات في هذا اليوم.</div>'}</section>`; }
  return navbar('التقويم', { lead: bellBtn() }) + `<div class="body"><div class="seg">${[['day', 'يوم'], ['week', 'أسبوع'], ['month', 'شهر']].map(x => `<button class="${calV === x[0] ? 'on' : ''}" data-a="calv" data-v="${x[0]}">${x[1]}</button>`).join('')}</div>
<div class="calnav"><button class="nb" data-a="calmove" data-n="-1" aria-label="السابق">${ic('back')}</button><b>${title}</b><button class="nb" data-a="calmove" data-n="1" aria-label="التالي">${ic('fwd')}</button></div>${dd(calRef) !== 0 ? `<button class="pillb" style="align-self:center" data-a="caltoday">العودة إلى اليوم</button>` : ''}${body}</div>`;
}

/* ---------- الطلاب: قائمة وجدول ---------- */
function stTable(L) {
  const FS = DB.fields;
  const cell = (s, f) => { if (!visFields(s).includes(f)) return '<td class="na">—</td>'; const N = notesOf(s, f.id); if (!N.length) return '<td></td>'; const c = lastCh(s, f.id), t = [...N].reverse().find(n => n.text); return `<td>${chip(f, c)}${t ? `<span class="nt">${esc(t.text.length > 70 ? t.text.slice(0, 70) + '…' : t.text)}</span>` : ''}</td>`; };
  return `<div class="tw big"><table class="st"><thead><tr><th>الطالب</th>${isAdmin() ? '<th>المجموعة</th>' : ''}<th>الدولة</th><th>العمر</th><th>هذا الأسبوع</th><th>آخر تواصل</th><th>الموعد القادم</th><th>اللقاءات</th>${FS.map(f => `<th>${esc(f.name)}</th>`).join('')}</tr></thead><tbody>${L.map(s => { const w = wstat(s), lc = lastContact(s); return `<tr data-a="stu" data-s="${s.id}"><td class="nm">${esc(s.name)}${s.tg ? `<small dir="ltr">@${esc(s.tg)}</small>` : ''}</td>${isAdmin() ? `<td>${esc(groupName(s.group))}</td>` : ''}<td>${esc((s.info || {}).country || '—')}</td><td>${ageOf(s) || '—'}</td><td class="w-${w[1]}">${esc(w[0])}</td><td>${lc ? fdy(lc) : '—'}</td><td>${s.next ? `${fd(s.next)}، ${ft(s.next)}` : '—'}</td><td>${s.meets.filter(m => !m.cancel).length}</td>${FS.map(f => cell(s, f)).join('')}</tr>`; }).join('')}</tbody></table></div>`;
}
function vStudents() {
  const L = mine().filter(s => !q || s.name.includes(q) || (s.tg || '').includes(q));
  const adm = isAdmin();
  let body;
  if (curView() === 'table') body = L.length ? stTable(L) : '';
  else if (adm) body = DB.groups.map(g => { const gl = L.filter(s => s.group === g.id); const st = groupStats(g); return gl.length ? sec(`${esc(g.name)} · ${esc(mentorNamesOf(g) || 'بلا مربٍّ')} · تواصل مع ${st.met} من ${st.L.length} هذا الأسبوع`, gl.map(stRow)) : ''; }).join('') + sec('بلا مجموعة', L.filter(s => !G(s.group)).map(stRow));
  else body = sec('', L.map(stRow));
  return navbar('الطلاب', { sub: `${mine().length} طلاب`, lead: bellBtn(), trail: adm ? `<button class="nb" data-a="stnew" aria-label="إضافة طالب">${ic('plus')}</button>` : '' }) +
    `<div class="search">${ic('search')}<input id="q" type="search" placeholder="ابحث باسم الطالب أو معرّفه" value="${esc(q)}" aria-label="بحث"></div><div class="body ${curView() === 'table' ? 'wide' : ''}"><div class="seg">${[['list', 'قائمة'], ['table', 'جدول شامل']].map(x => `<button class="${curView() === x[0] ? 'on' : ''}" data-a="stv" data-v="${x[0]}">${x[1]}</button>`).join('')}</div>${body || '<div class="empty">لا يوجد طلاب.</div>'}</div>`;
}

/* ---------- صفحة الطالب ---------- */
function vStudent() {
  const s = S(stu); if (!s) { stu = null; return vStudents(); }
  const w = wstat(s), back = { home: 'اليوم', cal: 'التقويم', st: 'الطلاب', board: 'اللوحة' }[from] || 'رجوع';
  let h = navbar(s.name, { small: 1, lead: `<button class="nb" data-a="back">${ic('back')}${back}</button>`, trail: `<button class="nb" data-a="stedit" data-s="${s.id}">تعديل</button>` }) + `<div class="body"><div class="who">${avatar(s, avCls(w[1]))}<h1>${esc(s.name)}</h1>${s.tg ? `<p dir="ltr">@${esc(s.tg)}</p>` : ''}<p class="${w[1] === 'late' ? 'rdt' : w[1] === 'ok' ? 'okt' : ''}">${esc(w[0])}</p>${infoLine(s) ? `<p>${esc(infoLine(s))}</p>` : ''}<p>${esc(groupName(s.group))}${isAdmin() && mentorsOfS(s).length ? ' · ' + esc(mentorNamesOf(G(s.group))) : ''}${s.next ? ` · الموعد القادم: ${fd(s.next)}، ${ft(s.next)}` : ''}</p></div>`;
  h += `<div class="quick"><button data-a="start" data-s="${s.id}">${ic('play')}ابدأ لقاءً</button><button data-a="sched" data-s="${s.id}">${ic('cal')}الموعد</button><button data-a="msg" data-s="${s.id}">${ic('send')}راسله</button></div>`;
  h += `<div class="seg">${[['fields', 'الخانات'], ['all', 'العرض الشامل']].concat(desk ? [] : [['meets', 'اللقاءات']]).map(x => `<button class="${(desk && seg === 'meets' ? 'fields' : seg) === x[0] ? 'on' : ''}" data-a="seg" data-g="${x[0]}">${x[1]}</button>`).join('')}</div>`;
  const VF = visFields(s);
  const sg = desk && seg === 'meets' ? 'fields' : seg;
  const meetsHtml = () => { const M = [...s.meets].sort((a, b) => new Date(b.at) - new Date(a.at)); return (M.length ? sec(desk ? 'اللقاءات' : '', M.map(m => row({ t: fdy(m.at) + ' · ' + ft(m.at), s: m.cancel ? `لم يتم${m.sum ? ': ' + esc(m.sum) : ''}` : `${esc(m.mode)} · ${m.dur} دقيقة`, sc: m.cancel ? 'rd' : '', act: 'meetv', data: `data-s="${s.id}" data-m="${m.id}"` }))) : '<div class="empty">لم يُسجَّل أي لقاء بعد.</div>') + sec('', [row({ icon: 'plus', t: 'تسجيل لقاء سابق', cls: 'act', act: 'meetnew', nochev: 1, data: `data-s="${s.id}"` })]); };
  let main = '';
  if (sg === 'fields') main += DB.cats.map(c => sec(esc(c.name), VF.filter(f => f.c === c.id).map(f => { const N = notesOf(s, f.id), ch = lastCh(s, f.id), t = [...N].reverse().find(n => n.text); return row({ t: esc(f.name), s: t ? esc(t.text) : '', tail: (ch ? chip(f, ch) : '') + (N.length ? `<span class="cnt">${N.length}</span>` : ''), act: 'fld', data: `data-s="${s.id}" data-f="${f.id}"` }); }))).join('');
  else if (sg === 'all') {
    const empty = [];
    const body = DB.cats.map(c => { const parts = VF.filter(f => f.c === c.id).map(f => { const N = notesOf(s, f.id); if (!N.length) { empty.push(f.name); return ''; } return `<div class="ax1"><button class="axh" data-a="fld" data-s="${s.id}" data-f="${f.id}"><span>${esc(f.name)} ${chip(f, lastCh(s, f.id))}</span><span class="plus">${ic('plus')}</span></button>${N.map(n => `<button class="np" data-a="nedit" data-s="${s.id}" data-n="${n.id}"><span class="dt">${fdy(n.at)}${n.ch ? ' · ' + esc(n.ch) : ''}</span>${esc(n.text || '')}</button>`).join('')}</div>`; }).join(''); return parts ? `<section class="full"><h4>${esc(c.name)}</h4>${parts}</section>` : ''; }).join('');
    main += (body || '<div class="empty">لم يُكتب عن هذا الطالب شيء بعد.</div>') + (empty.length && body ? sec('خانات لم يُكتب فيها بعد', [`<div class="note"><p class="mut">${empty.map(esc).join('، ')}</p></div>`]) : '');
  } else main += meetsHtml();
  h += desk ? `<div class="two"><div class="c1">${main}</div><div class="c2">${meetsHtml()}</div></div>` : main;
  return h + '</div>';
}

/* ---------- المزيد / الإدارة ---------- */
function vMore() {
  const mode = document.documentElement.dataset.mode || 'auto', me = DB.me, adm = isAdmin();
  let h = navbar(adm ? 'الإدارة' : 'المزيد', { lead: bellBtn() }) + `<div class="body">${sec('', [row({ av: `<span class="av" style="width:56px;height:56px;font-size:22px">${esc((me.name || '؟').replace(/^أ\.\s*/, '')[0])}</span>`, t: esc(me.name), s: adm ? 'مسؤول المسار' : `مربي ${esc(DB.groups.map(g => g.name).join('، ') || '، ولم تُسند إليه مجموعة بعد')}`, act: 'meedit' })])}`;
  if (adm) {
    h += sec('البيانات', [row({ icon: 'users', t: 'المجموعات والمربون', s: `${DB.groups.length} مجموعات · ${DB.users.filter(u => u.role === 'mentor').length} مربين مفعّلين`, act: 'groups' }), row({ icon: 'user', ic: 'o', t: 'الطلاب', s: `${DB.students.length} طلاب · ${idsLine(DB.students)}`, act: 'stmgr' }), row({ icon: 'send', ic: 'p', t: 'معرّفات الطلاب', v: `${regCount(DB.students)}/${DB.students.length}`, act: 'ids' }), row({ icon: 'list', t: 'خانات اللقاء وخياراتها', s: `${DB.fields.length} خانة في ${DB.cats.length} مجموعات`, act: 'fieldsadm' }), row({ icon: 'cal', ic: 'g', t: 'الفصل الحالي', v: esc(DB.sem || 'لم يُحدد'), act: 'semedit' })]);
    h += sec('البوت', [row({ icon: 'send', ic: 'p', t: 'البوت: النصوص والإعدادات', act: 'bot' }), row({ icon: 'bell', ic: 'p', t: 'أرسل تنبيهًا للمربين', act: 'notifnew' })]);
    h += sec('', [row({ icon: 'sheet', ic: 'g', t: 'تصدير كل البيانات إلى جدول جوجل', act: 'export' }), row({ icon: 'upload', ic: 'g', t: 'استيراد جماعي من ملف التسجيل', act: 'import' })]);
    h += sec('', [row({ icon: 'book', ic: 'g', t: 'دليل المربي', act: 'guide' }), row({ icon: 'play', ic: 'g', t: 'الجولة التعريفية', act: 'tour' })]);
  } else {
    h += sec('تذكيرات تيليجرام', [['day', 'قبل اللقاء بيوم'], ['morning', 'صباح يوم اللقاء'], ['hour', 'قبل اللقاء بساعة']].map(([k, t]) => `<label class="row ni"><span class="tx"><b>${t}</b></span><input type="checkbox" class="msw" data-r="${k}" ${(me.remind || {})[k] !== false ? 'checked' : ''}></label>`), { f: `وتصلك كل أسبوع قائمة بالطلاب الذين يحتاجون تواصلًا هذا الأسبوع، وتنبيه خاص بكل طالب مضى على آخر تواصل معه أكثر من ${LATE()} يومًا.` });
    h += sec('', [row({ icon: 'send', ic: 'p', t: 'معرّفات طلابي في تيليجرام', v: `${regCount(mine())}/${mine().length}`, act: 'ids' }), row({ icon: 'bell', ic: 'p', t: 'التنبيهات', v: unread() ? `${unread()} جديدة` : '', act: 'notifs' })]);
    h += sec('', [row({ icon: 'book', ic: 'g', t: 'دليل المربي', act: 'guide' }), row({ icon: 'play', ic: 'g', t: 'الجولة التعريفية', act: 'tour' })]);
  }
  h += `<section class="sec"><div class="hd">المظهر</div><div class="seg"><button class="${mode === 'light' ? 'on' : ''}" data-a="mode" data-m="light">نهاري</button><button class="${mode === 'dark' ? 'on' : ''}" data-a="mode" data-m="dark">ليلي</button><button class="${mode === 'auto' ? 'on' : ''}" data-a="mode" data-m="auto">حسب الجهاز</button></div></section>`;
  return h + foot() + '</div>';
}

/* ---------- العرض ---------- */
function render() {
  if (tab === 'mine' && !(DB.me.role === 'admin' && myGroups().length)) tab = 'board';
  document.body.classList.toggle('desk', desk);
  $('#tabsin').innerHTML = tabsFor().map(t => `<button class="${tab === t[0] && !stu ? 'on' : ''}" data-a="tab" data-t="${t[0]}">${ic(t[2])}${t[1]}</button>`).join('');
  $('#app').innerHTML = stu ? vStudent() : tab === 'home' ? vHome() : tab === 'mine' ? vHome(myStudents()) : tab === 'board' ? vBoard() : tab === 'cal' ? vCal() : tab === 'st' ? vStudents() : vMore();
  const qi = $('#q'); if (qi) qi.addEventListener('input', () => { q = qi.value; const p = qi.selectionStart; render(); const n = $('#q'); n.focus(); n.setSelectionRange(p, p); });
}
MQ.addEventListener('change', e => { desk = e.matches; if (DB) render(); });
addEventListener('scroll', () => { const n = $('#nav'); if (n) n.classList.toggle('sc', scrollY > 30); }, { passive: true });

/* ---------- أوراق الطالب ---------- */
function schedSheet(s) {
  const def = s.next ? new Date(s.next) : (() => { const x = new Date(+now() + DAY); x.setHours(20, 0, 0, 0); return x; })();
  sheet(`موعد اللقاء مع ${s.name}`, sec('', [field('اليوم', inp('cd', dStr(def), 'date')), field('الساعة', inp('ct', tStr(def.getHours() * 60 + def.getMinutes()), 'time', 'step="300"'))], { f: 'تحديد الموعد اختياري. وتستطيع أن تبدأ لقاءً في أي وقت من صفحة الطالب دون موعد مسبق.' }) +
    sec('', [row({ icon: 'send', t: `راسل ${esc(s.name)} للاتفاق على الموعد`, cls: 'act', act: 'contact', nochev: 1, data: `data-s="${s.id}"` })].concat(s.next ? [row({ t: 'إلغاء الموعد الحالي', cls: 'dng', act: 'unsched', nochev: 1, data: `data-s="${s.id}"` })] : [])),
    { doneT: 'ثبّت', done: () => { const ds = $('#cd').value, ts = $('#ct').value; if (!ds || !ts) { toast('اختر اليوم والساعة'); return false; } s.next = iso(fromInputs(ds, ts)); saveStudent(s); render(); toast(`موعد ${s.name}: ${fd(s.next)}، ${ft(s.next)}`); } });
}
function tgSheet(s, txt, title) { sheet(title, `<textarea class="ta lg" id="tgt" aria-label="نص الرسالة">${esc(txt)}</textarea>` + (s.tg ? '' : '<div class="empty">لم يُسجَّل معرّف تيليجرام لهذا الطالب.</div>'), s.tg ? { doneT: 'إرسال', done: () => openLink(`https://t.me/${encodeURIComponent(s.tg)}?text=${encodeURIComponent($('#tgt').value)}`) } : { cancel: 'إغلاق' }); }
const optPick = (f, cur, name = 'och') => f.opts && f.opts.length ? `<section class="sec"><div class="hd">الاختيار</div><div class="grp">${f.opts.map(o => `<label class="row ni opt"><span class="tx"><b>${esc(o)}</b></span><input type="radio" name="${name}" value="${esc(o)}" ${o === cur ? 'checked' : ''}></label>`).join('')}<label class="row ni opt"><span class="tx"><small>بلا اختيار في هذه المرة</small></span><input type="radio" name="${name}" value="" ${!cur ? 'checked' : ''}></label></div></section>` : '';
const picked = (name = 'och') => { const r = document.querySelector(`input[name=${name}]:checked`); return r ? r.value : ''; };
const histList = (s, f, act = 'nedit') => { const N = [...notesOf(s, f)].reverse(); return N.length ? N.map(n => `<button class="note nbtn" data-a="${act}" data-s="${s.id}" data-n="${n.id}"><small>${fdy(n.at)}${n.ch ? ' · ' + esc(n.ch) : ''}</small><p>${esc(n.text || '')}</p></button>`) : [`<div class="note"><p class="mut">لم يُكتب شيء بعد.</p></div>`]; };
function fieldSheet(s, fid) {
  const f = F(fid);
  sheet(f.name, optPick(f, '') + sec('ملاحظة', [`<textarea class="ta" id="nn" aria-label="ملاحظة"></textarea>`]) + sec('السجل', histList(s, fid)),
    { done: () => { const t = $('#nn').value.trim(), ch = picked(); if (!t && !ch) { toast('اختر أو اكتب شيئًا'); return false; } s.notes.push({ id: uid('n'), f: fid, at: iso(now()), text: t, ch }); saveStudent(s); toast('حُفظ'); render(); } });
}
function noteSheet(s, n) {
  const d = new Date(n.at), f = F(n.f) || { opts: [] };
  sheet('تعديل', optPick(f, n.ch || '') + sec('الملاحظة', [`<textarea class="ta lg" id="ne" aria-label="الملاحظة">${esc(n.text || '')}</textarea>`]) +
    sec('', [`<label class="row ni fld"><span class="tx lbl"><b>الخانة</b></span><select class="fi" id="nfx">${DB.cats.map(c => `<optgroup label="${esc(c.name)}">${DB.fields.filter(x => x.c === c.id).map(x => `<option value="${x.id}" ${x.id === n.f ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</optgroup>`).join('')}</select></label>`, field('التاريخ', inp('nd', dStr(d), 'date'))]) +
    sec('', [row({ t: 'حذف', cls: 'dng', act: 'ndel', nochev: 1, data: `data-s="${s.id}" data-n="${n.id}"` })]),
    { done: () => { n.text = $('#ne').value.trim(); n.ch = picked(); if (!n.text && !n.ch) { toast('فارغة. احذفها إن أردت.'); return false; } n.f = $('#nfx').value; const nd = $('#nd').value; if (nd) n.at = iso(fromInputs(nd, tStr(d.getHours() * 60 + d.getMinutes()))); saveStudent(s); toast('عُدِّل'); render(); } });
}
function meetSheet(s, m, isNew) {
  const d = new Date(m.at), N = s.notes.filter(n => n.mid === m.id);
  sheet(isNew ? 'تسجيل لقاء سابق' : `لقاء ${fdy(m.at)}`, sec('', [field('اليوم', inp('md', dStr(d), 'date')), field('الساعة', inp('mt', tStr(d.getHours() * 60 + d.getMinutes()), 'time', 'step="300"')),
    `<label class="row ni fld"><span class="tx lbl"><b>الطريقة</b></span>${sel('mm', MODES.map(x => [x, x]), m.mode)}</label>`, field('المدة بالدقائق', inp('mdur', m.dur || 0, 'number', 'min="0" max="300" inputmode="numeric"')),
    `<label class="row ni"><span class="tx"><b>لم يتم اللقاء</b></span><input type="checkbox" class="msw" id="mx" ${m.cancel ? 'checked' : ''}></label>`]) +
    sec('الخلاصة أو السبب', [`<textarea class="ta" id="ms" aria-label="الخلاصة">${esc(m.sum || '')}</textarea>`]) +
    (isNew ? '' : sec('ما سُجِّل فيه', N.map(n => `<button class="note nbtn" data-a="nedit" data-s="${s.id}" data-n="${n.id}"><small>${esc(fName(n.f))}${n.ch ? ' · ' + esc(n.ch) : ''}</small><p>${esc(n.text || '')}</p></button>`)) + sec('', [row({ t: 'حذف اللقاء', cls: 'dng', act: 'mdel', nochev: 1, data: `data-s="${s.id}" data-m="${m.id}"` })])),
    { done: () => { const ds = $('#md').value, ts = $('#mt').value; if (ds) m.at = iso(fromInputs(ds, ts || '20:00')); m.mode = $('#mm').value; m.dur = +$('#mdur').value || 0; m.cancel = $('#mx').checked; m.sum = $('#ms').value.trim(); if (isNew) s.meets.push(m); N.forEach(n => n.at = m.at); saveStudent(s); toast(isNew ? 'سُجِّل اللقاء' : 'عُدِّل اللقاء'); render(); } });
}
let SMback = false;
function studentSheet(s, o = {}) {
  SMback = !!o.back; const isNew = !s; s = s || { id: uid('s'), name: '', tg: '', group: o.gid !== undefined ? o.gid : (DB.groups[0] || {}).id || null, notes: [], meets: [], next: null, created: iso(now()) };
  sheet(isNew ? 'طالب جديد' : 'بيانات الطالب', sec('', [field('الاسم', inp('sn', s.name)), field('تيليجرام', inp('stg', s.tg, 'text', 'dir="ltr" placeholder="username" autocapitalize="off"'))].concat(isAdmin() ? [field('البريد', inp('sem2', (s.info || {}).email || '', 'email', 'dir="ltr"')), field('الدولة', inp('sco', (s.info || {}).country || '')), field('الهاتف', inp('sph', (s.info || {}).phone || '', 'tel', 'dir="ltr"')), field('تاريخ الميلاد', inp('sbd', (s.info || {}).birth || '', 'text', 'dir="ltr" placeholder="dd/mm/yyyy"'))] : (s.info && (s.info.email || s.info.phone) ? [row({ t: 'البريد', v: esc(s.info.email || '—') }), row({ t: 'الهاتف', v: esc(s.info.phone || '—') }), row({ t: 'تاريخ الميلاد', v: esc(s.info.birth || '—') })] : [])).concat(isAdmin() ? [`<label class="row ni fld"><span class="tx lbl"><b>المجموعة</b></span>${sel('sgr', (G(s.group) ? [] : [['', 'بلا مجموعة']]).concat(DB.groups.map(g => [g.id, g.name])), s.group || '')}</label>`] : [])) +
    (isAdmin() && !isNew ? sec('', [row({ t: 'حذف الطالب', cls: 'dng', act: 'sdel', nochev: 1, data: `data-s="${s.id}"` })]) : ''),
    { done: () => { const n = $('#sn').value.trim(); if (!n) { toast('اكتب اسم الطالب'); return false; } s.name = n; s.tg = $('#stg').value.trim().replace(/^@/, ''); if ($('#sgr')) s.group = $('#sgr').value || null; if ($('#sem2')) s.info = Object.assign({}, s.info, { email: $('#sem2').value.trim().toLowerCase(), country: $('#sco').value.trim(), phone: $('#sph').value.trim(), birth: $('#sbd').value.trim() }); if (isNew) DB.students.push(s); saveStudent(s); toast(isNew ? 'أُضيف الطالب' : 'حُفظ'); render(); if (SMback) setTimeout(stmgrSheet, 380); } });
}

/* ---------- شاشة اللقاء ---------- */
let M = null, tick = null;
function startMeet(s) {
  M = { s, t0: Date.now(), e: {}, mode: MODES[0], next: null, sum: '' };
  $('#cover').classList.add('on'); document.body.style.overflow = 'hidden'; drawMeet(); clearInterval(tick);
  tick = setInterval(() => { const e = $('#tm'); if (e) { const t = Math.floor((Date.now() - M.t0) / 1000); e.textContent = `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`; } }, 1000);
}
const keep = () => { const m = $('#msum'); if (M && m) M.sum = m.value; };
function drawMeet() {
  keep(); const s = M.s, last = [...s.meets].filter(m => !m.cancel).sort((a, b) => new Date(b.at) - new Date(a.at))[0], VF = visFields(s);
  let h = `<div class="in"><header class="nav small"><div class="bar"><button class="nb" data-a="mcancel" style="color:var(--rd)">لم يتم</button><span class="ttl"><span class="clock"><b>${esc(s.name)}</b><span id="tm">00:00</span></span></span><button class="nb b" data-a="mend">إنهاء</button></div></header><div class="body">`;
  if (last && last.sum) h += sec(`آخر لقاء، ${fdy(last.at)}`, [`<div class="note"><p>${esc(last.sum)}</p></div>`]);
  h += DB.cats.map(c => sec(esc(c.name), VF.filter(f => f.c === c.id).map(f => { const e = M.e[f.id], prev = lastCh(s, f.id); return row({ t: esc(f.name), s: e && e.text ? esc(e.text) : '', tail: e ? (e.ch ? chip(f, e.ch) : '<span class="val new">ملاحظة جديدة</span>') : prev ? `<span class="prev">${esc(prev)}</span>` : '', act: 'mfld', data: `data-f="${f.id}"` }); }))).join('');
  h += sec('خلاصة اللقاء', [`<textarea class="ta lg" id="msum" aria-label="خلاصة اللقاء">${esc(M.sum)}</textarea>`]);
  h += sec('', [row({ t: 'طريقة اللقاء', v: esc(M.mode), act: 'mmode' }), row({ t: 'موعد اللقاء القادم', v: M.next ? `${fd(M.next)}، ${ft(M.next)}` : 'اختياري', act: 'mnext' })]);
  h += `<button class="btnL" data-a="mend">إنهاء اللقاء وحفظه</button></div></div>`;
  const sc = $('#cover').scrollTop; $('#cover').innerHTML = h; $('#cover').scrollTop = sc;
}
function closeMeet() { clearInterval(tick); $('#cover').classList.remove('on'); document.body.style.overflow = ''; M = null; }
function endMeet() {
  keep(); const s = M.s, mid = uid('m'), at = iso(new Date(M.t0));
  for (const [f, e] of Object.entries(M.e)) s.notes.push({ id: uid('n'), f, at, text: e.text, ch: e.ch, mid });
  s.meets.push({ id: mid, at, mode: M.mode, dur: Math.max(1, Math.round((Date.now() - M.t0) / 60000)), sum: M.sum, cancel: false });
  if (M.next) s.next = iso(M.next); else if (s.next && new Date(s.next) <= new Date(+now() + 12 * 3600e3)) s.next = null;
  saveStudent(s); const n = s.name; closeMeet(); if (!stu) from = tab; stu = s.id; seg = 'meets'; render(); scrollTo(0, 0); toast(`حُفظ لقاء ${n}`);
}

/* ---------- إدارة: المجموعات والمربون ---------- */
const roleText = u => !u ? '' : u.role === 'mentor' ? 'حسابه مفعّل' : u.role === 'pending' ? 'ينتظر موافقتك' : u.role === 'admin' ? 'مسؤول' : 'لم يدخل البوت بعد';
function groupsSheet() {
  resheet('المجموعات والمربون', sec('', DB.groups.map(g => { const ms = mentorsOf(g), L = DB.students.filter(s => s.group === g.id); return row({ t: esc(g.name), s: `${ms.length ? ms.map(m => `${esc(m.name)}${m.tg ? ' <span class="tgu">@' + esc(m.tg) + '</span>' : ''} · ${roleText(m)}`).join('<br>') : 'بلا مربٍّ'}<br>${idsLine(L)}`, act: 'gedit', data: `data-g="${g.id}"` }); }).concat([row({ icon: 'plus', t: 'إضافة مجموعة', cls: 'act', act: 'gedit', nochev: 1 })])) +
    sec('المسؤولون', DB.users.filter(u => u.role === 'admin').map(u => row({ t: esc(u.name), s: u.tg ? '@' + esc(u.tg) : '' }))), { cancel: 'إغلاق' });
}
function groupEdit(g) {
  const isNew = !g; g = g || { id: uid('g'), name: '', mentors: [] };
  const ms = isNew ? [] : mentorsOf(g);
  sheet(isNew ? 'مجموعة جديدة' : g.name, sec('', [field('اسم المجموعة', inp('gn', g.name))]) +
    (isNew ? sec('', [`<div class="note"><p class="mut">احفظ المجموعة أولًا، ثم أضف إليها مربيها من هذه الصفحة.</p></div>`]) :
      sec('المربون', ms.map(m => row({ t: esc(m.name), s: `${m.tg ? '<span class="tgu">@' + esc(m.tg) + '</span> · ' : ''}${roleText(m)}`, act: 'mrm', nochev: 1, data: `data-g="${g.id}" data-u="${m.id}"`, tail: '<span class="pillb" role="button">إزالة</span>' })).concat(ms.length ? [] : ['<div class="row ni"><span class="tx"><small>لا مربين في هذه المجموعة بعد.</small></span></div>']).concat([row({ icon: 'plus', t: 'إضافة مربٍّ', cls: 'act', act: 'madd', nochev: 1, data: `data-g="${g.id}"` })])) +
      ms.filter(m => m.role === 'pending').map(m => sec('', [row({ t: `وافق على دخول ${esc(m.name)}`, cls: 'act', act: 'uok', nochev: 1, data: `data-u="${m.id}"` })])).join('')) +
    (isNew ? '' : sec('', [row({ t: 'حذف المجموعة', cls: 'dng', act: 'gdel', nochev: 1, data: `data-g="${g.id}"` })])),
    { done: () => { const n = $('#gn').value.trim(); if (!n) { toast('اكتب اسم المجموعة'); return false; }
      (async () => { try { await save('saveGroup', { id: g.id, name: n, mentors: gm(g) }); await reload(); toast('حُفظ'); if (isNew) setTimeout(() => groupEdit(G(g.id)), 380); else setTimeout(groupsSheet, 380); } catch (_) {} })(); } });
}
function mentorAddSheet(g) {
  sheet('إضافة مربٍّ إلى ' + g.name, sec('', [field('الاسم', inp('mn', '')), field('معرّف تيليجرام', inp('mtg', '', 'text', 'dir="ltr" placeholder="username" autocapitalize="off"'))], { f: 'يدخل المربي بإرسال /start إلى البوت من حسابه، فيصلك طلبه للموافقة.' }),
    { done: () => { const mn = $('#mn').value.trim(), mt = $('#mtg').value.trim().replace(/^@/, ''); if (!mn && !mt) { toast('اكتب اسم المربي أو معرّفه'); return false; }
      (async () => { try { const id = await save('saveUser', { name: mn || mt, tg: mt }); await save('saveGroup', { id: g.id, name: g.name, mentors: gm(G(g.id)).concat(id) }); await reload(); toast('أُضيف المربي'); setTimeout(() => groupEdit(G(g.id)), 380); } catch (_) {} })(); } });
}
function approveSheet(u) {
  sheet('طلب دخول', sec('', [row({ t: esc(u.name), s: u.tg ? '@' + esc(u.tg) : '' })]) + `<section class="sec"><div class="hd">يدخل مربيًا لمجموعة</div><div class="grp"><label class="row ni fld">${sel('apg', [['', 'المجموعة المسجّل لها']].concat(DB.groups.map(g => [g.id, g.name + (gm(g).filter(x => x !== u.id).length ? ` (لها ${gm(g).filter(x => x !== u.id).length === 1 ? 'مربٍّ' : gm(g).filter(x => x !== u.id).length + ' مربين'})` : '')])), (DB.groups.find(g => gm(g).includes(u.id)) || {}).id || '')}</label></div></section>` + sec('', [row({ t: 'رفض الطلب', cls: 'dng', act: 'udel', nochev: 1, data: `data-u="${u.id}"` })]),
    { doneT: 'وافق', done: () => { (async () => { try { const gid = $('#apg') && $('#apg').value; if (gid) { const g = G(gid); await save('saveGroup', { id: g.id, name: g.name, mentors: gm(g).includes(u.id) ? gm(g) : gm(g).concat(u.id) }); } await save('saveUser', { id: u.id, role: 'mentor' }); await reload(); toast('تمت الموافقة، ووصلته رسالة من البوت'); } catch (_) {} })(); } });
}
/* ---------- إدارة: استيراد جماعي ---------- */
const impSeg = kind => `<div class="seg">${[['roster', 'ملف التسجيل'], ['mentors', 'المربون']].map(x => `<button class="${kind === x[0] ? 'on' : ''}" data-a="impk" data-k="${x[0]}">${x[1]}</button>`).join('')}</div>`;
function importSheet(kind = 'roster') {
  if (kind === 'roster') return resheet('استيراد جماعي', impSeg(kind) + `<section class="sec"><div class="hd">المجموعة</div><div class="grp"><label class="row ni fld">${sel('rg', DB.groups.map(g => [g.name, g.name]).concat([['__new', 'مجموعة جديدة…']]), (DB.groups[0] || {}).name || '__new')}</label>${field('اسم المجموعة الجديدة', inp('rgn', ''))}</div></section>` +
    sec('انسخ الصفوف من ملف تسجيل الطلاب كما هي: البريد، الاسم، الجنس، الدولة، الهاتف، تاريخ الميلاد', [`<textarea class="ta lg" id="imp" dir="auto" aria-label="القائمة"></textarea>`], { f: 'الطالب المسجّل من قبل في المجموعة نفسها تُحدَّث بياناته ولا يُضاف مرة ثانية.' }),
    { doneT: 'رفع', done: () => { const gn = $('#rg').value === '__new' ? $('#rgn').value.trim() : $('#rg').value; if (!gn) { toast('اختر المجموعة أو اكتب اسمها'); return false; } const rows = $('#imp').value.split(/\r?\n/).map(l => l.split(/\t/).map(x => x.trim())).filter(r => r.join('') && !/البريد/.test(r[0])).map(r => r.slice(0, 6).concat(Array(Math.max(0, 6 - r.length)).fill('')).concat([gn])); if (!rows.length) { toast('الصق الصفوف أولًا'); return false; } (async () => { try { const r = await save('importRows', 'roster', rows); await reload(); toast(`أُضيف ${r.added}، وحُدِّث ${r.updated}`); } catch (_) {} })(); } });
  resheet('استيراد جماعي', impSeg(kind) +
    sec('كل سطر: اسم المجموعة، ثم اسم المربي، ثم معرّفه في تيليجرام', [`<textarea class="ta lg" id="imp" dir="auto" placeholder="${esc('المجموعة 1  محمد أحمد  @mohammad')}" aria-label="القائمة"></textarea>`], { f: 'انسخ الأعمدة الثلاثة من جدول جوجل أو إكسل والصقها هنا مباشرة. ومن يتكرر اسمه أو معرّفه تُحدَّث بياناته ولا يُضاف مرة ثانية.' }),
    { doneT: 'رفع', done: () => { const rows = $('#imp').value.split(/\r?\n/).map(l => l.split(/\t|\||,|،/).map(x => x.trim())).filter(r => r.join('')); if (!rows.length) { toast('الصق القائمة أولًا'); return false; } (async () => { try { const r = await save('importRows', 'mentors', rows); await reload(); toast(`أُضيف ${r.added}، وحُدِّث ${r.updated}${r.skipped.length ? `، وتُركت أسطر ناقصة: ${r.skipped.join('، ')}` : ''}`); } catch (_) {} })(); } });
}
/* ---------- معرّفات الطلاب في تيليجرام ---------- */
const IDS = { g: null, draft: {}, bad: new Set() };
const TGBAD = 'المعرّف غير صحيح: يبدأ بحرف، ومن 4 إلى 32 حرفًا أو رقمًا أو شرطة سفلية.';
function idsScope() {
  if (!isAdmin()) return { tabs: null, L: mine() };
  if (!G(IDS.g)) IDS.g = (DB.groups[0] || {}).id || null;
  return { tabs: DB.groups.map(g => [g.id, g.name]), L: DB.students.filter(s => s.group === IDS.g) };
}
const idsCount = L => L.filter(s => !IDS.bad.has(s.id) && (IDS.draft[s.id] !== undefined ? IDS.draft[s.id] : s.tg || '').trim()).length;
const idsCounter = L => `أُدخل ${idsCount(L)} من ${L.length}`;
function idsSheet(g) {
  if (g) IDS.g = g;
  const { tabs, L } = idsScope();
  const rows = L.slice().sort((a, b) => (!!a.tg - !!b.tg) || a.name.localeCompare(b.name, 'ar'));
  const items = rows.map(s => { const bad = IDS.bad.has(s.id), v = IDS.draft[s.id] !== undefined ? IDS.draft[s.id] : s.tg || '', c = (s.info || {}).country;
    return `<div class="row ni idr ${bad ? 'bad' : ''}"><span class="tx"><b>${esc(s.name)}</b>${c ? `<small>${esc(c)}</small>` : ''}</span><input class="fi tgi" data-ids="${s.id}" dir="ltr" placeholder="username" autocapitalize="off" autocomplete="off" spellcheck="false" aria-label="معرّف ${esc(s.name)}" value="${esc(v)}">${bad ? `<small class="ierr">${TGBAD}</small>` : ''}</div>`; });
  resheet('معرّفات الطلاب', (tabs && tabs.length ? `<div class="seg scroll">${tabs.map(t => `<button class="${IDS.g === t[0] ? 'on' : ''}" data-a="idsg" data-g="${t[0]}">${esc(t[1])} <span class="mut">${DB.students.filter(s => s.group === t[0]).length}</span></button>`).join('')}</div>` : '') +
    `<div class="idsc" id="idsc">${idsCounter(L)}</div>` + (items.length ? `<section class="sec"><div class="grp">${items.join('')}</div></section>` : '<div class="empty">لا يوجد طلاب في هذه المجموعة بعد.</div>'),
    { doneT: 'حفظ', done: () => {
      const map = {}, sent = [];
      for (const id of Object.keys(IDS.draft)) { const s = S(id); if (s && IDS.draft[id].trim() !== (s.tg || '')) { map[id] = IDS.draft[id].trim(); sent.push(s); } }
      if (!sent.length) { toast('لم يتغيّر شيء'); return false; }
      (async () => { try {
        const r = await save('saveTgs', map);
        const badN = new Set(r.bad || []);
        IDS.bad = new Set(sent.filter(s => badN.has(s.name)).map(s => s.id));
        IDS.draft = Object.fromEntries(Object.entries(IDS.draft).filter(([id]) => IDS.bad.has(id)));
        await reload();
        if (r.saved) toast(`حُفظت ${r.saved} معرّفات`); else if (IDS.bad.size) toast('لم يُحفظ شيء، راجع الأسطر المعلَّمة');
        if (IDS.bad.size) idsSheet(); else closeSheet();
      } catch (_) {} })();
      return false; } });
}
/* ---------- إدارة: الطلاب ---------- */
let SM = { g: null, sel: false, picked: new Set() };
function stmgrSheet() {
  SMback = false;
  const none = DB.students.filter(s => !G(s.group));
  if (SM.g !== '__none' && !G(SM.g)) SM.g = (DB.groups[0] || {}).id || '__none';
  const L = (SM.g === '__none' ? none : DB.students.filter(s => s.group === SM.g)).sort((a, b) => a.name.localeCompare(b.name, 'ar'));
  SM.picked = new Set([...SM.picked].filter(id => L.some(s => s.id === id)));
  const tabs = DB.groups.map(g => [g.id, g.name]).concat(none.length || SM.g === '__none' ? [['__none', 'بلا مجموعة']] : []);
  const g = G(SM.g), n = SM.picked.size;
  const items = L.map(s => { const reg = !!s.tg, chp = `<span class="chip ${reg ? 'c1' : ''}">${reg ? 'له معرّف' : 'بلا معرّف'}</span>`;
    return SM.sel ? `<label class="row opt"><span class="tx"><b>${esc(s.name)}</b></span>${chp}<input type="checkbox" data-sm="${s.id}" ${SM.picked.has(s.id) ? 'checked' : ''}></label>` : row({ av: avatar(s), t: esc(s.name), s: s.tg ? `<span class="tgu">@${esc(s.tg)}</span>` : '', v: chp, act: 'smopen', data: `data-s="${s.id}"` }); });
  resheet('الطلاب', `<div class="seg scroll">${tabs.map(t => `<button class="${SM.g === t[0] ? 'on' : ''}" data-a="smg" data-g="${t[0]}">${esc(t[1])} <span class="mut">${t[0] === '__none' ? none.length : DB.students.filter(s => s.group === t[0]).length}</span></button>`).join('')}</div>` +
    sec('', [row({ icon: 'plus', t: 'إضافة طالب', cls: 'act', act: 'smadd', nochev: 1 })].concat(L.length ? [row({ icon: 'list', ic: 'g', t: SM.sel ? 'إنهاء التحديد' : 'تحديد عدة طلاب', act: 'smsel', nochev: 1 })] : [])) +
    (SM.sel ? sec('', [row({ t: n === L.length ? 'إلغاء تحديد الكل' : 'تحديد الكل', act: 'small', nochev: 1 }), row({ t: n ? `نقل ${n} إلى مجموعة…` : 'نقل إلى مجموعة…', cls: 'act', act: 'smmove', nochev: 1 }), row({ t: n ? `حذف ${n} من الطلاب` : 'حذف الطلاب المحددين', cls: 'dng', act: 'smdel', nochev: 1 })]) : '') +
    sec(g ? `${esc(g.name)}: ${idsLine(L)}` : `بلا مجموعة: ${L.length}`, items.length ? items : [], { f: '' }) + (L.length ? '' : '<div class="empty">لا يوجد طلاب في هذه المجموعة بعد.</div>'), { cancel: 'إغلاق' });
}
/* ---------- إدارة: نصوص البوت وإعداداته ---------- */
function botSheet() {
  const B = DB.bot; if (!B) return; const c = B.cfg;
  const num = (k, label, lo, hi) => `<label class="row ni fld"><span class="tx"><b>${label}</b></span><input class="fi num" id="bc-${k}" type="number" min="${lo}" max="${hi}" inputmode="numeric" value="${esc(c[k])}"></label>`;
  const chk = (k, label) => `<label class="row ni"><span class="tx"><b>${label}</b></span><input type="checkbox" class="msw" id="bc-${k}" ${c[k] ? 'checked' : ''}></label>`;
  resheet('البوت: النصوص والإعدادات', `<p class="hint">الكلمات التي بين قوسين مثل {الطالب} و{الموعد} و{الأيام} و{المجموعة} و{الاسم} و{الهدف} يستبدلها البوت تلقائيًا بالقيمة المناسبة، والنص الذي بين نجمتين مثل *نص* يظهر غامقًا.</p>` +
    B.texts.map(t => `<section class="sec"><div class="hd">${esc(t.t)}</div><div class="grp"><textarea class="ta" data-bt="${t.k}" style="min-height:${Math.min(300, 64 + 26 * String(t.v).split('\n').length + 8 * Math.floor(String(t.v).length / 38))}px" aria-label="${esc(t.t)}">${esc(t.v)}</textarea><div class="bt"><button class="lk" data-a="btreset" data-k="${t.k}">استرجاع الأصل</button><button class="pillb" data-a="bttest" data-k="${t.k}">جرّب</button></div></div></section>`).join('') +
    sec('الإعدادات', [num('lateDays', 'عدد أيام الانقطاع قبل التنبيه الشديد', 1, 60), num('weekGoal', 'هدف المربي من الطلاب كل أسبوع', 1, 30),
      `<label class="row ni fld"><span class="tx"><b>يوم رسالة بداية الأسبوع</b></span><select class="fi num w" id="bc-weeklyDow">${DN.map((d, i) => `<option value="${i}" ${+c.weeklyDow === i ? 'selected' : ''}>${d}</option>`).join('')}</select></label>`,
      num('weeklyHour', 'ساعة رسالة بداية الأسبوع بتوقيت مكة', 0, 23), num('morningHour', 'ساعة تذكير صباح يوم اللقاء', 0, 23), chk('adminReport', 'تقرير المجموعات الأسبوعي لك'), chk('meetUpdates', 'إشعار لك عن كل لقاء يُسجَّل')]),
    { done: () => { const r = botCollect(); if (!r) return false; save('saveBot', r.texts, r.cfg).then(reload).then(() => toast('حُفظت نصوص البوت وإعداداته')).catch(() => {}); } });
}
function botCollect() {
  const texts = {}, cfg = {};
  document.querySelectorAll('[data-bt]').forEach(x => texts[x.dataset.bt] = x.value);
  const lim = { lateDays: [1, 60], weekGoal: [1, 30], weeklyHour: [0, 23], morningHour: [0, 23] };
  for (const k of Object.keys(lim)) { const v = Number($('#bc-' + k).value); if (!Number.isFinite(v) || v < lim[k][0] || v > lim[k][1]) { toast(`القيمة المسموحة بين ${lim[k][0]} و${lim[k][1]}`); return null; } cfg[k] = Math.round(v); }
  cfg.weeklyDow = Number($('#bc-weeklyDow').value); cfg.adminReport = $('#bc-adminReport').checked; cfg.meetUpdates = $('#bc-meetUpdates').checked;
  return { texts, cfg };
}
/* ---------- إدارة: الخانات ---------- */
let FD = null;
const scopeText = f => { const c = f.scope || {}; const p = []; if (c.m === 'only') p.push(`لـ${c.ml.length} مربين فقط`); if (c.m === 'except') p.push(`مخفية عن ${c.ml.length} مربين`); if (c.s === 'only') p.push(`لـ${c.sl.length} طلاب فقط`); if (c.s === 'except') p.push(`مخفية عن ${c.sl.length} طلاب`); return p.length ? ' · ' + p.join(' · ') : ''; };
function fieldsAdm() { resheet('خانات اللقاء', DB.cats.map(c => sec(esc(c.name), [row({ t: 'اسم المجموعة', v: esc(c.name), act: 'cedit', data: `data-c="${c.id}"` })].concat(DB.fields.filter(f => f.c === c.id).map(f => row({ t: esc(f.name), s: (f.opts && f.opts.length ? `خيارات: ${f.opts.map(esc).join('، ')}` : 'ملاحظات فقط') + scopeText(f), act: 'fedit', data: `data-f="${f.id}"` }))).concat([row({ icon: 'plus', t: 'إضافة خانة', cls: 'act', act: 'fedit', nochev: 1, data: `data-c="${c.id}"` })]))).join('') + sec('', [row({ icon: 'plus', t: 'إضافة مجموعة خانات', cls: 'act', act: 'cedit', nochev: 1 })]), { cancel: 'إغلاق' }); }
function fieldEdit() {
  const f = FD, mentors = DB.users.filter(u => u.role !== 'admin'), sc = f.scope;
  const pickList = (kind, list) => list.map(x => `<label class="row ni opt"><span class="tx"><b>${esc(x.name)}</b>${kind === 's' ? `<small>${esc(groupName(x.group))}</small>` : ''}</span><input type="checkbox" data-sp="${kind}" value="${x.id}" ${(kind === 'm' ? sc.ml : sc.sl).includes(x.id) ? 'checked' : ''}></label>`);
  resheet(f._new ? 'خانة جديدة' : 'تعديل الخانة', sec('', [field('الاسم', inp('fn', f.name)), `<label class="row ni fld"><span class="tx lbl"><b>المجموعة</b></span>${sel('fc', DB.cats.map(c => [c.id, c.name]), f.c)}</label>`]) +
    `<section class="sec"><div class="hd">الخيارات</div><div class="grp">${f.opts.map((o, i) => `<div class="row ni" style="gap:8px"><input class="fi" data-op="${i}" value="${esc(o)}" aria-label="خيار"><button class="nb" style="color:var(--rd)" data-a="opdel" data-i="${i}" aria-label="احذف الخيار">✕</button></div>`).join('')}${row({ icon: 'plus', t: 'إضافة خيار', cls: 'act', act: 'opadd', nochev: 1 })}</div><div class="ft">رتّب الخيارات من الأفضل إلى الأضعف، فبهذا الترتيب تُلوَّن في الجدول والإحصاءات. وإن لم تضف خيارات تبقى الخانة للملاحظات فقط.</div></section>` +
    `<section class="sec"><div class="hd">تظهر للمربين</div><div class="seg">${[['all', 'الكل'], ['only', 'محددون فقط'], ['except', 'الكل إلا محددين']].map(x => `<button class="${(sc.m || 'all') === x[0] ? 'on' : ''}" data-a="scm" data-v="${x[0]}">${x[1]}</button>`).join('')}</div>${sc.m && sc.m !== 'all' ? `<div class="grp" style="margin-top:8px">${pickList('m', mentors).join('') || '<div class="row ni"><span class="tx"><small>لا يوجد مربون بعد.</small></span></div>'}</div>` : ''}</section>` +
    `<section class="sec"><div class="hd">تظهر للطلاب</div><div class="seg">${[['all', 'الكل'], ['only', 'محددون فقط'], ['except', 'الكل إلا محددين']].map(x => `<button class="${(sc.s || 'all') === x[0] ? 'on' : ''}" data-a="scs" data-v="${x[0]}">${x[1]}</button>`).join('')}</div>${sc.s && sc.s !== 'all' ? `<div class="grp" style="margin-top:8px">${pickList('s', DB.students).join('') || '<div class="row ni"><span class="tx"><small>لا يوجد طلاب بعد.</small></span></div>'}</div>` : ''}</section>` +
    (f._new ? '' : sec('', [row({ t: 'حذف الخانة', cls: 'dng', act: 'fdel', nochev: 1 })])),
    { done: () => { keepF(); if (!f.name) { toast('اكتب اسم الخانة'); return false; } f.opts = f.opts.map(x => x.trim()).filter(Boolean); const clean = { id: f.id, c: f.c, name: f.name, opts: f.opts, scope: f.scope }; const i = DB.fields.findIndex(x => x.id === f.id); if (i >= 0) DB.fields[i] = clean; else DB.fields.push(clean); save('saveFields', DB.cats, DB.fields).catch(() => {}); toast('حُفظت الخانة'); setTimeout(fieldsAdm, 380); } });
}
const keepF = () => { if (!FD) return; const n = $('#fn'); if (n) FD.name = n.value.trim(); const c = $('#fc'); if (c) FD.c = c.value; document.querySelectorAll('[data-op]').forEach(x => FD.opts[+x.dataset.op] = x.value); };

/* ---------- دليل المربي ---------- */
const GUIDE = [
  ['مقصد المعايشة', 'ليست المعايشة استمارة تُملأ، بل صحبة تربوية منتظمة لكل طالب. والمقصود أن تتكوّن عندك صورة صادقة متراكمة عن كل طالب في جوانبه كلها، تعينك وتعين مسؤول المسار على القرار التربوي المناسب له في وقته.'],
  ['إيقاع التواصل', ['اجعل لكل طالب لقاءً فرديًا مرة كل أسبوعين على الأقل.', 'وزّع طلابك على الأسابيع، فهدفك الأسبوعي يظهر في صفحة «اليوم».', 'اللقاء القصير المنتظم خير من اللقاء الطويل المنقطع.']],
  ['قبل اللقاء', ['اقرأ خلاصة آخر لقاء وما سجّلته في الخانات، ليتصل حديثك بما سبق.', 'اختر خانة أو خانتين تقصد فهمهما في هذا اللقاء، ولا تحاول تغطية الخانات كلها.', 'اتفق معه على الموعد، وذكّره به قبله.']],
  ['أثناء اللقاء', ['ابدأ بالسؤال عن حاله وما يشغله، وأنصت أكثر مما تتكلم.', 'لا تحوّل اللقاء إلى أسئلة متتابعة على الخانات، فالخانات لك أنت لا له.', 'استعمل الأسئلة المفتوحة: كيف وجدت…؟ ما الذي أعانك…؟ ما الذي صعب عليك…؟', 'اختم بأمر عملي واحد يتفقان عليه، وتسأله عنه في اللقاء القادم.']],
  ['بعد اللقاء مباشرة', ['سجّل الخلاصة وما ظهر لك قبل أن تنساه.', 'اكتب ما رأيت وسمعت، لا الأحكام العامة. فقولك «تأخر عن صلاة الفجر ثلاث مرات هذا الأسبوع بسبب السهر» أنفع من قولك «مقصر في الصلاة».', 'الاختيار في الخانة وصف لحاله الآن، وهو يتغير. فلا تختر إلا عن معرفة، وترك الاختيار خير من التخمين.']],
  ['الأمانة', ['ما يقوله الطالب أمانة عندك. لا يطّلع على المنصة إلا أنت ومسؤول المسار.', 'لا تكتب ما لا يليق أن يُقرأ، واكتب كل ملاحظة كأن الطالب سيقرؤها يومًا.']],
  ['متى ترفع الأمر إلى مسؤول المسار', ['إذا انقطع الطالب طويلًا ولم تستطع الوصول إليه.', 'إذا ظهرت مشكلة أسرية أو نفسية تحتاج نظرًا أوسع.', 'إذا رأيت تراجعًا واضحًا في دينه أو في إقباله على البرنامج.', 'إذا احتاج أمره قرارًا لا تملكه وحدك.']],
  ['أدواتك', ['البوت يذكّرك قبل اللقاء بيوم، وصباح يومه، وقبله بساعة، وتضبط ذلك من «المزيد».', 'وينبهك إذا طال انقطاع طالب، ويرسل لك في بداية كل أسبوع قائمة بأحق طلابك بالتواصل.', 'وفي البوت أزرار سريعة: مواعيد اليوم، وحصيلة الأسبوع، ورابط تسجيل طلابك، وفتح المنصة في المتصفح.']]
];
function guideSheet() {
  sheet('دليل المربي', GUIDE.map(([h, b]) => `<section class="sec gd"><div class="hd">${esc(h)}</div><div class="grp"><div class="gdb">${Array.isArray(b) ? `<ul>${b.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : `<p>${esc(b)}</p>`}</div></div></section>`).join(''), { cancel: 'إغلاق' });
  $('#sheet').classList.add('guide');
}

/* ---------- الجولة التعريفية ---------- */
const firstOf = (...q) => { for (const x of q) { const e = $(x); if (e) return e; } return null; };
const TOUR = [
  { tab: 'home', t: 'أهلًا بك في المعايشة التربوية', x: 'هذه الأداة تعينك على متابعة كل طالب في مجموعتك عبر لقاءات فردية متكررة، حتى تتكوّن لديك صورة تربوية متراكمة عن كل طالب لقاءً بعد لقاء.' },
  { tab: 'home', m: 1, t: 'اليوم', x: 'هنا ترى هدف الأسبوع: عدد من تواصلت معهم من هدفك، ومن تأخر عنهم التواصل، ومواعيد اليوم وغدًا.', el: () => { const g = $('#app .goal'); return (g && g.closest('.sec')) || firstOf('#app .body .sec'); } },
  { tab: 'st', t: 'الطلاب', x: 'قائمة طلاب مجموعتك، وتستطيع عرضهم في جدول شامل يجمع كل ما سُجّل عنهم.', el: () => firstOf('#app .body .seg') },
  { tab: 'st', stu: 1, t: 'صفحة الطالب', x: 'من صفحة الطالب تبدأ لقاءً، أو تحدد موعدًا (اختياري)، أو تراسله في تيليجرام.', el: () => firstOf('#app .quick') },
  { tab: 'st', stu: 1, t: 'الخانات', x: 'في كل خانة تختار وصف حاله الآن وتكتب ملاحظتك، وتتراكم الملاحظات بتاريخها، فترى تطوّره عبر الزمن.', el: () => firstOf('#app .quick + .seg', '#app .body .sec') },
  { tab: 'st', stu: 1, t: 'ابدأ لقاءً', x: 'عند «ابدأ لقاءً» يبدأ عدّاد الوقت، وتسجّل ما يظهر لك في الخانات أثناء اللقاء، ثم تكتب الخلاصة وتحدد الموعد القادم إن شئت.', el: () => firstOf('#app .quick button') },
  { tab: 'cal', t: 'التقويم', x: 'التقويم يجمع مواعيدك ولقاءاتك يومًا وأسبوعًا وشهرًا.', el: () => firstOf('#app .body .seg') },
  { tab: 'more', t: 'المزيد', x: 'هنا تضبط تذكيرات البوت، وتجد «دليل المربي». والبوت يذكّرك بمواعيدك، وينبهك إلى من طال انقطاعه، وفيه أزرار سريعة لمواعيد اليوم وحصيلة الأسبوع ورابط تسجيل طلابك.', el: () => { const m = $('#app .msw'); return (m && m.closest('.sec')) || firstOf('#app .body .sec:nth-of-type(2)'); } }
];
let TR = null;
function tourStart() {
  closeSheet(); $('#acts').classList.remove('on');
  TR = { i: 0, steps: TOUR.filter(s => !(isAdmin() && s.m)) };
  let o = $('#tour'); if (!o) { o = document.createElement('div'); o.id = 'tour'; o.innerHTML = '<div class="tspot" id="tspot"></div><div class="tcard" id="tcard" role="dialog" aria-live="polite"></div>'; document.body.appendChild(o); }
  document.body.style.overflow = 'hidden'; o.classList.add('on');
  tourGo(0);
}
function tourGo(i) {
  TR.i = i; const s = TR.steps[i], f = mine()[0];
  tab = s.tab === 'home' && isAdmin() ? 'board' : s.tab; stu = s.stu && f ? f.id : null; if (stu) { from = 'st'; seg = 'fields'; }
  render(); scrollTo(0, 0); $('#tcard').classList.remove('in'); setTimeout(tourPlace, 90);
}
function tourPlace() {
  if (!TR) return; const s = TR.steps[TR.i], n = TR.steps.length, last = TR.i === n - 1;
  let el = s.el ? s.el() : null; if (el && !el.getClientRects().length) el = null;
  if (el) { const r0 = el.getBoundingClientRect(); if (r0.top < 70 || r0.bottom > innerHeight - 20) { el.scrollIntoView({ block: 'center' }); } }
  const sp = $('#tspot'), card = $('#tcard'), vw = innerWidth, vh = innerHeight;
  card.innerHTML = `<div class="tn">${TR.i + 1} من ${n}</div><h3>${esc(s.t === 'المزيد' && isAdmin() ? 'الإدارة' : s.t)}</h3><p>${esc(s.x)}</p><div class="tbtn">${TR.i > 0 ? '<button class="tb" data-a="tprev">السابق</button>' : ''}<button class="tb p" data-a="tnext">${last ? 'إنهاء الجولة' : 'التالي'}</button></div>${last ? '' : '<button class="tskip" data-a="tend">إنهاء الجولة</button>'}`;
  card.style.cssText = '';
  if (el) {
    const r = el.getBoundingClientRect(), pad = 6;
    sp.style.cssText = `top:${r.top - pad}px;left:${r.left - pad}px;width:${r.width + pad * 2}px;height:${r.height + pad * 2}px`;
    const ch = card.offsetHeight || 230, below = vh - r.bottom, above = r.top;
    if (below >= ch + 24 || below >= above) card.style.top = Math.min(r.bottom + 16, vh - ch - 12) + 'px'; else card.style.top = Math.max(12, r.top - ch - 16) + 'px';
  } else { sp.style.cssText = `top:${vh / 2}px;left:${vw / 2}px;width:0;height:0`; card.style.top = Math.max(12, (vh - (card.offsetHeight || 230)) / 2) + 'px'; }
  requestAnimationFrame(() => card.classList.add('in'));
}
function tourEnd() {
  const o = $('#tour'); if (o) o.classList.remove('on'); document.body.style.overflow = ''; TR = null;
  if (!DB.me.tour) { DB.me.tour = true; } save('saveMe', { tour: true }).catch(() => {});
  tab = isAdmin() ? 'board' : 'home'; stu = null; render(); scrollTo(0, 0);
  if (window.MUAYSHA_DO === 'ids') { window.MUAYSHA_DO = ''; setTimeout(idsSheet, 400); }
}
addEventListener('resize', () => { if (TR) tourPlace(); });

/* ---------- الأحداث ---------- */
document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a; const s = b.dataset.s ? S(b.dataset.s) : null;
  switch (a) {
    case 'tab': tab = b.dataset.t; stu = null; render(); scrollTo(0, 0); break;
    case 'stu': if (!s) break; from = tab; stu = s.id; seg = 'fields'; closeSheet(); render(); scrollTo(0, 0); break;
    case 'back': stu = null; render(); break;
    case 'seg': seg = b.dataset.g; render(); break;
    case 'stv': stView = b.dataset.v; stViewSet = true; render(); break;
    case 'theme': { const m = isDark() ? 'light' : 'dark'; document.documentElement.dataset.mode = m; try { localStorage.setItem('mode', m); } catch (_) {} render(); break; }
    case 'mode': { const m = b.dataset.m; if (m === 'auto') delete document.documentElement.dataset.mode; else document.documentElement.dataset.mode = m; try { localStorage.setItem('mode', m); } catch (_) {} render(); break; }
    case 'sx': closeSheet(); if (SMback) { SMback = false; setTimeout(stmgrSheet, 380); } break;
    case 'sok': { const r = onDone && onDone(); if (r !== false) closeSheet(); break; }
    case 'actx': $('#acts').classList.remove('on'); break;
    case 'actp': { $('#acts').classList.remove('on'); const cb = actCb; actCb = null; cb && cb(+b.dataset.i); break; }
    case 'calv': calV = b.dataset.v; render(); break;
    case 'calmove': { const n = +b.dataset.n, d = new Date(calRef); if (calV === 'day') d.setDate(d.getDate() + n); else if (calV === 'week') d.setDate(d.getDate() + 7 * n); else d.setMonth(d.getMonth() + n, 1); calRef = d; render(); break; }
    case 'caltoday': calRef = now(); render(); break;
    case 'calday': calRef = new Date(+b.dataset.d); calV = 'day'; render(); break;
    case 'calsel': calRef = new Date(+b.dataset.d); render(); break;
    case 'grp': groupSheet(G(b.dataset.g)); break;
    case 'notifs': { const L = [...DB.notifs].sort((x, y) => new Date(y.at) - new Date(x.at)); sheet('التنبيهات', L.length ? sec('', L.map(n => `<div class="note"><small>من ${esc(n.by)} · ${fdy(n.at)}${(n.read || []).includes(DB.me.id) ? '' : ' · جديد'}</small><p>${esc(n.text)}</p></div>`)) : '<div class="empty">لا توجد تنبيهات.</div>', { cancel: 'إغلاق' }); const ids = L.filter(n => !(n.read || []).includes(DB.me.id)).map(n => n.id); if (ids.length) { L.forEach(n => { n.read = n.read || []; if (!n.read.includes(DB.me.id)) n.read.push(DB.me.id); }); save('readNotifs', ids).catch(() => {}); setTimeout(render, 50); } break; }
    case 'notifnew': sheet('تنبيه للمربين', `<section class="sec"><div class="hd">إلى</div><div class="grp"><label class="row ni fld">${sel('nto', [['all', 'كل المربين']].concat(DB.users.filter(u => u.role === 'mentor').map(u => [u.id, u.name])), 'all')}</label></div></section>` + sec('نص التنبيه', [`<textarea class="ta lg" id="ntx" aria-label="نص التنبيه"></textarea>`], { f: 'يظهر في التطبيق، ويصل للمربي رسالةً من البوت.' }), { doneT: 'إرسال', done: () => { const t = $('#ntx').value.trim(); if (!t) { toast('اكتب نص التنبيه'); return false; } const n = { id: uid('t'), to: $('#nto').value, text: t }; save('sendNotif', n).then(() => { DB.notifs.push({ ...n, by: DB.me.name, at: iso(now()), read: [] }); toast('أُرسل التنبيه'); }).catch(() => {}); } }); break;
    case 'start': closeSheet(); startMeet(s); break;
    case 'remind': e.stopPropagation(); tgSheet(s, `السلام عليكم ورحمة الله يا ${s.name}،\nأذكّرك بلقائنا ${dd(s.next) === 1 ? 'غدًا ' : ''}${fd(s.next)} الساعة ${ft(s.next)}.\nأسأل الله أن ييسر لنا لقاءً نافعًا.`, `تذكير ${s.name}`); break;
    case 'contact': tgSheet(s, `السلام عليكم ورحمة الله يا ${s.name}،\nأود أن نتفق على موعد للقائنا الفردي القادم. متى يناسبك هذا الأسبوع؟`, `رسالة إلى ${s.name}`); break;
    case 'msg': tgSheet(s, `السلام عليكم ورحمة الله يا ${s.name}،\n`, `رسالة إلى ${s.name}`); break;
    case 'sched': schedSheet(s); break;
    case 'unsched': confirmDel(`إلغاء موعد ${s.name} الحالي؟`, 'إلغاء الموعد', () => { s.next = null; saveStudent(s); closeSheet(); render(); toast('أُلغي الموعد'); }); break;
    case 'fld': fieldSheet(s, b.dataset.f); break;
    case 'nedit': { const n = s.notes.find(x => x.id === b.dataset.n); if (n) noteSheet(s, n); break; }
    case 'ndel': confirmDel('حذف هذا التسجيل؟ لا يمكن التراجع عن الحذف.', 'حذف', () => { s.notes = s.notes.filter(x => x.id !== b.dataset.n); saveStudent(s); closeSheet(); render(); toast('حُذف'); }); break;
    case 'meetv': { const m = s.meets.find(x => x.id === b.dataset.m); if (m) meetSheet(s, m); break; }
    case 'meetnew': meetSheet(s, { id: uid('m'), at: iso(now()), mode: MODES[0], dur: 30, sum: '', cancel: false }, true); break;
    case 'mdel': { const m = s.meets.find(x => x.id === b.dataset.m); const cnt = s.notes.filter(n => n.mid === m.id).length; actions(`حذف لقاء ${fdy(m.at)} مع ${s.name}؟ لا يمكن التراجع عن الحذف.`, cnt ? [{ t: `حذف اللقاء وما سُجِّل فيه (${cnt})`, d: 1 }, { t: 'حذف اللقاء وإبقاء ما سُجِّل فيه', d: 1 }] : [{ t: 'حذف اللقاء', d: 1 }], k => { if (cnt && k === 0) s.notes = s.notes.filter(n => n.mid !== m.id); else s.notes.forEach(n => { if (n.mid === m.id) n.mid = null; }); s.meets = s.meets.filter(x => x !== m); saveStudent(s); closeSheet(); render(); toast('حُذف اللقاء'); }); break; }
    case 'stnew': studentSheet(null); break;
    case 'stedit': studentSheet(s); break;
    case 'sdel': confirmDel(`حذف ${s.name} وكل ما سُجِّل عنه؟ لا يمكن التراجع عن الحذف.`, 'حذف الطالب', () => { DB.students = DB.students.filter(x => x !== s); save('delStudent', s.id).catch(() => {}); stu = null; closeSheet(); render(); toast('حُذف الطالب'); if (SMback) setTimeout(stmgrSheet, 380); }); break;
    case 'meedit': sheet('اسمك', sec('', [`<input class="in1" id="nm" value="${esc(DB.me.name)}" aria-label="الاسم">`]), { done: () => { const v = $('#nm').value.trim(); if (!v) return false; DB.me.name = v; save('saveMe', { name: v }).catch(() => {}); render(); } }); break;
    case 'semedit': sheet('الفصل الحالي', sec('', [`<input class="in1" id="nm" value="${esc(DB.sem || '')}" placeholder="مثلًا: الفصل السابع" aria-label="الفصل">`]), { done: () => { DB.sem = $('#nm').value.trim(); save('saveSem', DB.sem).catch(() => {}); render(); } }); break;
    case 'groups': groupsSheet(); break;
    case 'madd': mentorAddSheet(G(b.dataset.g)); break;
    case 'mrm': { const g = G(b.dataset.g), u = U(b.dataset.u); confirmDel(`إزالة ${u ? u.name : 'المربي'} من مجموعة ${g.name}؟ يبقى حسابه كما هو.`, 'إزالة من المجموعة', () => { save('saveGroup', { id: g.id, name: g.name, mentors: gm(g).filter(x => x !== b.dataset.u) }).then(reload).then(() => { toast('أُزيل من المجموعة'); setTimeout(() => groupEdit(G(g.id)), 380); }).catch(() => {}); }); break; }
    case 'gedit': groupEdit(b.dataset.g ? G(b.dataset.g) : null); break;
    case 'gdel': confirmDel('حذف المجموعة؟', 'حذف', () => { save('delGroup', b.dataset.g).then(reload).then(() => { toast('حُذفت'); setTimeout(groupsSheet, 380); }).catch(() => {}); }); break;
    case 'uok': save('saveUser', { id: b.dataset.u, role: 'mentor' }).then(reload).then(() => { toast('تمت الموافقة'); setTimeout(groupsSheet, 380); }).catch(() => {}); closeSheet(); break;
    case 'uadm': confirmDel('جعله مسؤولًا يرى كل المجموعات ويعدّل كل شيء؟', 'اجعله مسؤولًا', () => { save('saveUser', { id: b.dataset.u, role: 'admin' }).then(reload).then(() => toast('أصبح مسؤولًا')).catch(() => {}); closeSheet(); }); break;
    case 'udel': confirmDel('إيقاف هذا الحساب؟ يبقى الطلاب في مجموعتهم.', 'إيقاف الحساب', () => { save('delUser', b.dataset.u).then(reload).then(() => toast('أُوقف الحساب')).catch(() => {}); closeSheet(); }); break;
    case 'approve': approveSheet(U(b.dataset.u)); break;
    case 'import': importSheet('roster'); break;
    case 'bot': botSheet(); break;
    case 'stmgr': stmgrSheet(); break;
    case 'smg': SM.g = b.dataset.g; SM.picked = new Set(); stmgrSheet(); break;
    case 'smsel': SM.sel = !SM.sel; SM.picked = new Set(); stmgrSheet(); break;
    case 'small': { const L = DB.students.filter(x => SM.g === '__none' ? !G(x.group) : x.group === SM.g); SM.picked = SM.picked.size === L.length ? new Set() : new Set(L.map(x => x.id)); stmgrSheet(); break; }
    case 'smadd': studentSheet(null, { gid: SM.g === '__none' ? null : SM.g, back: 1 }); break;
    case 'smopen': if (s) studentSheet(s, { back: 1 }); break;
    case 'smmove': { if (!SM.picked.size) { toast('حدّد طالبًا واحدًا على الأقل'); break; } const ids = [...SM.picked]; actions(`نقل ${ids.length} من الطلاب إلى`, DB.groups.map(g => g.name), i => { const g = DB.groups[i]; (async () => { try { await Promise.all(ids.map(id => { const x = S(id); x.group = g.id; return save('saveStudent', x); })); await reload(); SM.picked = new Set(); SM.sel = false; SM.g = g.id; toast(`نُقل ${ids.length} إلى ${g.name}`); stmgrSheet(); } catch (_) { await reload(); stmgrSheet(); } })(); }); break; }
    case 'smdel': { if (!SM.picked.size) { toast('حدّد طالبًا واحدًا على الأقل'); break; } const ids = [...SM.picked]; confirmDel(`حذف ${ids.length} من الطلاب وكل ما سُجِّل عنهم؟ لا يمكن التراجع عن الحذف.`, 'حذف', () => { (async () => { try { await Promise.all(ids.map(id => save('delStudent', id))); } catch (_) {} await reload(); SM.picked = new Set(); SM.sel = false; toast('حُذف الطلاب المحددون'); stmgrSheet(); })(); }); break; }
    case 'ids': IDS.draft = {}; IDS.bad = new Set(); idsSheet(); break;
    case 'idsg': IDS.g = b.dataset.g; idsSheet(); break;
    case 'btreset': { const t = DB.bot.texts.find(x => x.k === b.dataset.k), ta = document.querySelector(`[data-bt="${b.dataset.k}"]`); if (t && ta) { ta.value = t.d; toast('استُرجع النص الأصلي، واضغط حفظ ليُعتمد'); } break; }
    case 'bttest': { const r = botCollect(); if (!r) break; (async () => { try { await save('saveBot', r.texts, r.cfg); DB.bot.texts.forEach(t => t.v = r.texts[t.k]); DB.bot.cfg = r.cfg; DB.cfg = r.cfg; await save('testBot', b.dataset.k); toast('أُرسلت التجربة إليك في تيليجرام'); } catch (_) {} })(); break; }
    case 'impk': importSheet(b.dataset.k); break;
    case 'fieldsadm': fieldsAdm(); break;
    case 'cedit': { const c = b.dataset.c ? DB.cats.find(x => x.id === b.dataset.c) : null; sheet(c ? 'اسم المجموعة' : 'مجموعة خانات جديدة', sec('', [`<input class="in1" id="nm" value="${esc(c ? c.name : '')}" aria-label="الاسم">`]) + (c && !DB.fields.some(f => f.c === c.id) ? sec('', [row({ t: 'حذف المجموعة', cls: 'dng', act: 'cdel', nochev: 1, data: `data-c="${c.id}"` })]) : ''), { done: () => { const v = $('#nm').value.trim(); if (!v) return false; if (c) c.name = v; else DB.cats.push({ id: uid('c'), name: v }); save('saveFields', DB.cats, DB.fields).catch(() => {}); setTimeout(fieldsAdm, 380); } }); break; }
    case 'cdel': DB.cats = DB.cats.filter(x => x.id !== b.dataset.c); save('saveFields', DB.cats, DB.fields).catch(() => {}); closeSheet(); setTimeout(fieldsAdm, 380); break;
    case 'fedit': { const f = b.dataset.f ? F(b.dataset.f) : null; FD = f ? JSON.parse(JSON.stringify(f)) : { id: uid('f'), c: b.dataset.c, name: '', opts: [], _new: 1 }; FD.scope = Object.assign({ m: 'all', ml: [], s: 'all', sl: [] }, FD.scope || {}); fieldEdit(); break; }
    case 'opadd': keepF(); FD.opts.push(''); fieldEdit(); setTimeout(() => { const L = document.querySelectorAll('[data-op]'); L.length && L[L.length - 1].focus(); }, 50); break;
    case 'opdel': keepF(); FD.opts.splice(+b.dataset.i, 1); fieldEdit(); break;
    case 'scm': keepF(); FD.scope.m = b.dataset.v; fieldEdit(); break;
    case 'scs': keepF(); FD.scope.s = b.dataset.v; fieldEdit(); break;
    case 'fdel': confirmDel('حذف الخانة؟ يبقى ما كُتب فيها محفوظًا في سجل الطلاب، لكنه لا يظهر.', 'حذف الخانة', () => { DB.fields = DB.fields.filter(x => x.id !== FD.id); save('saveFields', DB.cats, DB.fields).catch(() => {}); closeSheet(); setTimeout(fieldsAdm, 380); }); break;
    case 'guide': guideSheet(); break;
    case 'tour': tourStart(); break;
    case 'tnext': TR && (TR.i >= TR.steps.length - 1 ? tourEnd() : tourGo(TR.i + 1)); break;
    case 'tprev': TR && TR.i > 0 && tourGo(TR.i - 1); break;
    case 'tend': tourEnd(); break;
    case 'export': sheet('تصدير إلى جدول جوجل', '<div class="empty">جارٍ إنشاء الجدول في درايف…</div>', { cancel: 'إغلاق' }); call('exportSheet').then(url => resheet('تصدير إلى جدول جوجل', sec('', [`<a class="row ni act" href="${esc(url)}" target="_blank" rel="noopener"><span class="tx"><b>افتح الجدول</b><small>حُفظ في مجلد بيانات المعايشة على درايف</small></span></a>`]), { cancel: 'إغلاق' })).catch(er => resheet('تصدير إلى جدول جوجل', `<div class="empty">${esc(er.message)}</div>`, { cancel: 'إغلاق' })); break;
    /* اللقاء */
    case 'mcancel': keep(); sheet('لم يتم اللقاء', sec('السبب', [`<textarea class="ta" id="mr" aria-label="السبب"></textarea>`]), { cancel: 'رجوع', done: () => { const s2 = M.s; s2.meets.push({ id: uid('m'), at: iso(new Date(M.t0)), mode: M.mode, dur: 0, cancel: true, sum: $('#mr').value.trim() }); saveStudent(s2); closeMeet(); render(); setTimeout(() => schedSheet(s2), 380); } }); break;
    case 'mend': endMeet(); break;
    case 'mfld': { keep(); const fid = b.dataset.f, f = F(fid), cur = M.e[fid] || {}; sheet(f.name, optPick(f, cur.ch || '') + sec('ملاحظة هذا اللقاء', [`<textarea class="ta lg" id="nn" aria-label="ملاحظة">${esc(cur.text || '')}</textarea>`]) + sec('السجل', histList(M.s, fid, 'noop')), { done: () => { const t = $('#nn').value.trim(), ch = picked(); if (t || ch) M.e[fid] = { text: t, ch }; else delete M.e[fid]; drawMeet(); } }); break; }
    case 'mmode': keep(); actions('طريقة اللقاء', MODES, i => { M.mode = MODES[i]; drawMeet(); }); break;
    case 'mnext': { keep(); const def = M.next || (() => { const x = new Date(+now() + 7 * DAY); x.setHours(20, 0, 0, 0); return x; })(); sheet('موعد اللقاء القادم', sec('', [field('اليوم', inp('cd', dStr(def), 'date')), field('الساعة', inp('ct', tStr(def.getHours() * 60 + def.getMinutes()), 'time', 'step="300"'))]) + (M.next ? sec('', [row({ t: 'بلا موعد', cls: 'dng', act: 'mnoNext', nochev: 1 })]) : ''), { doneT: 'ثبّت', done: () => { const ds = $('#cd').value, ts = $('#ct').value; if (!ds || !ts) return false; M.next = fromInputs(ds, ts); drawMeet(); } }); break; }
    case 'mnoNext': M.next = null; closeSheet(); drawMeet(); break;
  }
});
document.addEventListener('input', e => { const t = e.target; if (t.dataset && t.dataset.ids) { IDS.draft[t.dataset.ids] = t.value; IDS.bad.delete(t.dataset.ids); const r = t.closest('.idr'); if (r) { r.classList.remove('bad'); const e2 = r.querySelector('.ierr'); if (e2) e2.remove(); } const c = $('#idsc'); if (c) c.textContent = idsCounter(idsScope().L); } });
document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.sp && FD) { const L = t.dataset.sp === 'm' ? FD.scope.ml : FD.scope.sl; const v = t.value; if (t.checked) { if (!L.includes(v)) L.push(v); } else L.splice(L.indexOf(v), 1); return; }
  if (t.dataset.sm) { if (t.checked) SM.picked.add(t.dataset.sm); else SM.picked.delete(t.dataset.sm); stmgrSheet(); return; }
  if (t.dataset.r) { DB.me.remind = DB.me.remind || {}; DB.me.remind[t.dataset.r] = t.checked; save('saveMe', { remind: DB.me.remind }).catch(() => {}); toast(t.checked ? 'فُعّل التذكير' : 'أُوقف التذكير'); }
});
$('#sw').addEventListener('click', e => { if (e.target.id === 'sw') { closeSheet(); SMback = false; } });
$('#acts').addEventListener('click', e => { if (e.target.id === 'acts') $('#acts').classList.remove('on'); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') { if ($('#acts').classList.contains('on')) $('#acts').classList.remove('on'); else { closeSheet(); SMback = false; } } });

/* ---------- التشغيل ---------- */
try { const m = localStorage.getItem('mode'); if (m && m !== 'auto') document.documentElement.dataset.mode = m; } catch (_) {}
async function reload() { DB = await call('boot'); render(); }
const tgFromHash = () => new Promise(res => {
  const u = window.google && google.script && google.script.url;
  if (!u || !u.getLocation) return res('');
  const t = setTimeout(() => res(''), 4000);
  try { u.getLocation(loc => { clearTimeout(t); try { const h = String((loc && loc.hash) || '').replace(/^#/, ''); res(new URLSearchParams(h).get('tgWebAppData') || ''); } catch (_) { res(''); } }); } catch (_) { clearTimeout(t); res(''); }
});
async function boot() {
  if (!K) { const d = await tgFromHash(); if (d) K = 'tg:' + d; }
  if (!K) { $('#tabs').style.display = 'none'; $('#app').innerHTML = `<div class="body" style="padding-top:22vh;text-align:center"><h2>المعايشة التربوية</h2><p class="mut">افتح التطبيق من زر «المعايشة» في البوت. وإن لم يظهر لك الزر فأرسل للبوت الأمر /start.</p></div>`; return; }
  $('#app').innerHTML = '<div class="empty" style="margin:40vh 16px 0">جارٍ التحميل…</div>';
  try { DB = await call('boot'); }
  catch (e) { $('#tabs').style.display = 'none'; $('#app').innerHTML = `<div class="body" style="padding-top:22vh;text-align:center"><h2>تعذّر الدخول</h2><p class="mut">${esc(e.message)}</p></div>`; return; }
  tab = isAdmin() ? 'board' : 'home'; render();
  if (DB.me.role === 'mentor' && !DB.me.tour) setTimeout(tourStart, 500);
  else if (window.MUAYSHA_DO === 'ids') { window.MUAYSHA_DO = ''; setTimeout(idsSheet, 300); }
}
boot();
}
