/* المعايشة التربوية — الخادم والواجهة (Google Apps Script على حساب الأكاديمية)
 * - الواجهة تُقدَّم من هذا السكربت نفسه (index.html)، وتُفتح من زر البوت برابط شخصي موقَّع لكل مستخدم.
 * - البوت يستقبل الرسائل بالاستعلام كل دقيقة، ويرسل التذكيرات والتنبيهات وتحديثات المسؤول.
 * - البيانات في ملف JSON واحد على درايف، وتُصدَّر عند الطلب إلى جدول جوجل.
 * التجهيز: خصائص السكربت BOT_TOKEN و ADMIN_IDS، ثم setup() مرة واحدة، ثم النشر تطبيق ويب
 * (يُنفَّذ باسمك، ويصل إليه أي أحد)، ثم setup() مرة ثانية ليضبط زر البوت على رابط النشر.
 */
var VERSION = '2.2.0';
var TZ = 'Asia/Riyadh';
var DAY = 864e5;
var DN = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
var MN = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

function props_() { return PropertiesService.getScriptProperties(); }
function prop_(k) { var v = props_().getProperty(k); if (!v) throw new Error('الخادم لم يُجهَّز: الخاصية ' + k + ' ناقصة'); return v; }
function admins_() { return String(props_().getProperty('ADMIN_IDS') || '').split(/[,\s]+/).filter(String).map(Number); }
function uid_(p) { return p + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36); }
function siteUrl_() { var u = props_().getProperty('SITE_URL'); if (u) return u; try { return ScriptApp.getService().getUrl(); } catch (e) { return ''; } }

/* ================= البيانات الافتراضية ================= */
function opts_(a) { return a; }
function defaults_() {
  var cats = [['c1', 'الإيماني'], ['c2', 'البرنامج'], ['c3', 'الجماعة'], ['c4', 'الشخصية'], ['c5', 'الرسالي والعملي'], ['c6', 'الحياة الشخصية']].map(function (x) { return { id: x[0], name: x[1] }; });
  var F = [
    ['c1', 'heart', 'المعاني القلبية', []],
    ['c1', 'salah', 'الصلاة', ['محافظ عليها في وقتها', 'محافظ مع تأخير أحيانًا', 'فيه تقصير', 'تقصير كبير']],
    ['c1', 'quran', 'الارتباط بالقرآن', ['ممتاز جدًّا', 'جيد', 'قليل', 'فيه تقصير']],
    ['c2', 'courses', 'المقررات: إنجازها وفهمها والتفاعل معها', []],
    ['c2', 'meet', 'التفاعل في اللقاءات والأنشطة', []],
    ['c3', 'merge', 'الاندماج مع المجموعة', ['مندمج تمامًا', 'مندمج', 'محدود الاندماج', 'منعزل']],
    ['c3', 'infl', 'تأثيره في أصحابه', ['مؤثر جدًّا', 'مؤثر', 'محدود التأثير', 'متأثر أكثر منه مؤثرًا']],
    ['c3', 'rel', 'العلاقة مع المشرف', ['قوية وقريبة', 'جيدة', 'رسمية', 'فيها فتور']],
    ['c4', 'clear', 'وضوح الشخصية', ['ممتاز', 'جيد', 'ليس واضحًا جدًّا', 'فيها غموض']],
    ['c4', 'eager', 'الإقبال على البرنامج', ['مقبل بقوة', 'مقبل', 'متذبذب', 'ضعيف الإقبال']],
    ['c4', 'amana', 'الأمانة', ['عالية', 'متوسطة', 'منخفضة']],
    ['c5', 'vision', 'وضوح الرؤية الإصلاحية', ['واضحة', 'تتشكل', 'غير واضحة']],
    ['c5', 'try', 'الرغبة في التجربة العملية', []],
    ['c5', 'time', 'الإتاحة من ناحية الوقت', []],
    ['c5', 'social', 'التفاعل في وسائل التواصل', ['متفاعل جدًّا', 'متفاعل', 'قليل التفاعل', 'غائب']],
    ['c6', 'home', 'بيئة المنزل ووضع الأسرة', ['مستقرة', 'مشجعة', 'محايدة', 'معارضة']],
    ['c6', 'hobby', 'الهوايات والاهتمامات', []],
    ['c6', 'skills', 'المهارات والتجارب العملية', []]];
  var fields = F.map(function (x) { return { id: x[1], c: x[0], name: x[2], opts: x[3], scope: { m: 'all', ml: [], s: 'all', sl: [] } }; });
  return { v: 2, sem: '', cats: cats, fields: fields, groups: [], users: [], students: [], notifs: [] };
}

/* ================= التخزين ================= */
var DBC = null;
function file_() { return DriveApp.getFileById(prop_('DATA_FILE')); }
function load_() { if (!DBC) { DBC = JSON.parse(file_().getBlob().getDataAsString('UTF-8')); if (!DBC.v || DBC.v < 2) DBC = migrate_(DBC); } return DBC; }
function store_() { file_().setContent(JSON.stringify(DBC)); }
function migrate_(old) { var d = defaults_(); d.sem = old.sem || ''; return d; }
function withLock_(fn, write) { var l = LockService.getScriptLock(); l.waitLock(25000); try { DBC = null; var db = load_(); var r = fn(db); if (write !== false) store_(); return r; } finally { l.releaseLock(); } }

/* ================= الهوية: رابط شخصي موقَّع ================= */
function hex_(bytes) { return bytes.map(function (b) { var v = (b < 0 ? b + 256 : b).toString(16); return v.length < 2 ? '0' + v : v; }).join(''); }
function sign_(tgId) { return hex_(Utilities.computeHmacSha256Signature(Utilities.newBlob(String(tgId)).getBytes(), Utilities.newBlob(prop_('KEY_SECRET')).getBytes())).slice(0, 32); }
function keyFor_(tgId) { return tgId + '.' + sign_(tgId); }
function linkFor_(tgId) { return siteUrl_() + '?k=' + keyFor_(tgId); }
/* رابط تسجيل الطلاب لكل مجموعة: يُشتق من المفتاح السري فلا يُخزَّن */
function joinCode_(gid) { return sign_('join:' + gid).slice(0, 10); }
function botUser_() { var p = props_(), u = p.getProperty('BOT_USER'); if (!u) { var me = tg_('getMe', {}); u = me && me.username || ''; if (u) p.setProperty('BOT_USER', u); } return u; }
function joinUrl_(gid) { var u = botUser_(); return u ? 'https://t.me/' + u + '?start=j' + gid + '_' + joinCode_(gid) : ''; }
/* الدخول من التطبيق المصغّر الرئيسي في تيليجرام: نتحقق من initData بتوقيع البوت */
function tgIdFromInit_(init) {
  var P = {}, hash = '';
  String(init || '').split('&').forEach(function (p) { var i = p.indexOf('='); if (i < 0) return; var k = decodeURIComponent(p.slice(0, i)), v = decodeURIComponent(p.slice(i + 1)); if (k === 'hash') hash = v; else P[k] = v; });
  var dcs = Object.keys(P).sort().map(function (k) { return k + '=' + P[k]; }).join('\n');
  var secret = Utilities.computeHmacSha256Signature(Utilities.newBlob(prop_('BOT_TOKEN')).getBytes(), Utilities.newBlob('WebAppData').getBytes());
  var h = hex_(Utilities.computeHmacSha256Signature(Utilities.newBlob(dcs).getBytes(), secret));
  if (!hash || h !== hash) throw new Error('تعذّر التحقق من حسابك. افتح التطبيق من البوت.');
  if (Date.now() / 1000 - Number(P.auth_date || 0) > 7 * 86400) throw new Error('انتهت صلاحية الجلسة. أغلق التطبيق وافتحه من جديد.');
  var u = JSON.parse(P.user || '{}'); if (!u.id) throw new Error('تعذّر التحقق من حسابك.');
  return Number(u.id);
}
function tgIdFromKey_(k) { if (String(k || '').indexOf('tg:') === 0) return tgIdFromInit_(String(k).slice(3)); return tgIdFromKey0_(k); }
function tgIdFromKey0_(k) { var m = String(k || '').match(/^(\d+)\.([0-9a-f]{32})$/); if (!m || sign_(m[1]) !== m[2]) throw new Error('الرابط غير صالح. افتح التطبيق من زر البوت.'); return Number(m[1]); }
function userByTg_(db, tgId) { return db.users.filter(function (u) { return u.tgId === tgId; })[0]; }
function ensureAdmin_(db, tgId, name, tg) {
  var u = userByTg_(db, tgId);
  if (!u) { u = { id: uid_('u'), tgId: tgId, tg: tg || '', name: name || 'المسؤول', role: 'admin' }; db.users.push(u); }
  u.role = 'admin'; return u;
}

/* ================= الواجهة ================= */
function doGet(e) {
  var t = HtmlService.createTemplateFromFile('index');
  t.K = (e && e.parameter && e.parameter.k) || '';
  t.D = String((e && e.parameter && e.parameter['do']) || '').replace(/[^a-z]/g, '');
  return t.evaluate().setTitle('المعايشة التربوية').addMetaTag('viewport', 'width=device-width, initial-scale=1, viewport-fit=cover').setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}
/** تستدعيها الواجهة: api(المفتاح، اسم الدالة، الوسائط بصيغة JSON) */
function api(k, fn, argsJson) {
  try {
    var f = API[fn]; if (!f) throw new Error('طلب غير معروف');
    var tgId = tgIdFromKey_(k);
    var res = withLock_(function (db) {
      var me = userByTg_(db, tgId);
      if (!me && admins_().indexOf(tgId) >= 0) me = ensureAdmin_(db, tgId);
      if (!me) throw new Error('حسابك غير مسجّل. أرسل /start للبوت.');
      if (admins_().indexOf(tgId) >= 0) me.role = 'admin';
      if (me.role !== 'admin' && me.role !== 'mentor') throw new Error('حسابك ينتظر موافقة مسؤول المسار.');
      return f.apply(null, [db, me].concat(JSON.parse(argsJson || '[]')));
    }, fn !== 'boot');
    return JSON.stringify({ result: res });
  } catch (err) { return JSON.stringify({ error: String(err && err.message || err) }); }
}

/* ================= أدوات ================= */
function isAdmin_(me) { return me.role === 'admin'; }
function adm_(me) { if (!isAdmin_(me)) throw new Error('هذا خاص بمسؤول المسار'); }
function gm_(g) { return g ? (g.mentors || (g.mentor ? [g.mentor] : [])) : []; }
function setGm_(g, L) { g.mentors = L.filter(function (x, i) { return x && L.indexOf(x) === i; }); g.mentor = g.mentors[0] || null; }
function myGroups_(db, me) { return db.groups.filter(function (g) { return isAdmin_(me) || gm_(g).indexOf(me.id) >= 0; }).map(function (g) { return g.id; }); }
function canSee_(db, me, s) { return isAdmin_(me) || myGroups_(db, me).indexOf(s.group) >= 0; }
function mentorsOf_(db, s) { var g = db.groups.filter(function (x) { return x.id === s.group; })[0]; var L = gm_(g); return db.users.filter(function (u) { return L.indexOf(u.id) >= 0; }); }
function mentorOf_(db, s) { return mentorsOf_(db, s)[0]; }
function mentorNames_(db, g) { var L = gm_(g); return db.users.filter(function (u) { return L.indexOf(u.id) >= 0; }).map(function (u) { return u.name; }).join(' و'); }
function lastContact_(s) { var t = 0; (s.meets || []).forEach(function (m) { if (!m.cancel) t = Math.max(t, new Date(m.at).getTime()); }); return t; }
function sinceDays_(s, now) { var t = lastContact_(s) || new Date(s.created || now).getTime(); return Math.floor((now - t) / DAY); }
function pub_(s) { var c = JSON.parse(JSON.stringify(s)); Object.keys(c).forEach(function (k) { if (k.charAt(0) === '_') delete c[k]; }); return c; }
function pubUser_(u, full) { return full ? { id: u.id, tgId: u.tgId || null, tg: u.tg || '', name: u.name, role: u.role, remind: u.remind, tour: !!u.tour } : { id: u.id, name: u.name, role: u.role }; }
function cleanTg_(t) { return String(t || '').trim().replace(/^https?:\/\/t\.me\//i, '').replace(/^@/, '').trim(); }
function mk_(d) { var s = Utilities.formatDate(d, TZ, 'yyyy-MM-dd HH u'); var p = s.split(' '); return { date: p[0], h: Number(p[1]), dow: Number(p[2]) % 7 }; }
function weekKey_(d) { var m = mk_(d); var x = new Date(m.date + 'T00:00:00Z'); x = new Date(x.getTime() - m.dow * DAY); return x.toISOString().slice(0, 10); }
function fmt_(d) { var s = Utilities.formatDate(d, TZ, 'yyyy-MM-dd HH mm u'); var p = s.split(' '); var x = p[0].split('-'), h = Number(p[1]); return DN[Number(p[3]) % 7] + ' ' + Number(x[2]) + ' ' + MN[Number(x[1]) - 1] + '، الساعة ' + ((h % 12) || 12) + ':' + p[2] + (h >= 12 ? ' مساءً' : ' صباحًا') + ' بتوقيت مكة المكرمة'; }

/* ================= الواجهة البرمجية ================= */
var API = {
  boot: function (db, me) {
    var adm = isAdmin_(me), gs = myGroups_(db, me);
    return { me: pubUser_(me, true), sem: db.sem, bot: adm ? { texts: Object.keys(TEXTS).map(function (k) { return { k: k, t: TEXTS[k].t, d: TEXTS[k].v, v: db.texts && db.texts[k] != null ? db.texts[k] : TEXTS[k].v }; }), cfg: cfg_(db) } : null, cfg: cfg_(db), cats: db.cats, fields: db.fields, v: VERSION,
      groups: db.groups.filter(function (g) { return adm || gs.indexOf(g.id) >= 0; }),
      users: db.users.map(function (u) { return pubUser_(u, adm || u.id === me.id); }),
      students: db.students.filter(function (s) { return adm || gs.indexOf(s.group) >= 0; }).map(pub_),
      notifs: db.notifs.filter(function (n) { return adm || n.to === 'all' || n.to === me.id; }) };
  },
  saveStudent: function (db, me, s) {
    if (!s || !s.id || !s.name) throw new Error('بيانات الطالب ناقصة');
    var i = -1; db.students.forEach(function (x, k) { if (x.id === s.id) i = k; });
    var old = i >= 0 ? db.students[i] : null;
    if (!isAdmin_(me)) { if (!old || !canSee_(db, me, old)) throw new Error('هذا الطالب ليس في مجموعتك'); s.group = old.group; }
    if (old) Object.keys(old).forEach(function (k) { if (k.charAt(0) === '_') s[k] = old[k]; });
    s.created = (old && old.created) || s.created || new Date().toISOString();
    var before = {}; ((old && old.meets) || []).forEach(function (m) { before[m.id] = 1; });
    var fresh = (s.meets || []).filter(function (m) { return !before[m.id]; });
    if (i >= 0) db.students[i] = s; else db.students.push(s);
    fresh.forEach(function (m) { meetingUpdate_(db, me, s, m); });
    return true;
  },
  delStudent: function (db, me, id) { adm_(me); db.students = db.students.filter(function (x) { return x.id !== id; }); return true; },
  saveMe: function (db, me, o) { ['name', 'remind', 'tour'].forEach(function (k) { if (o && o[k] != null) me[k] = o[k]; }); return true; },
  saveFields: function (db, me, cats, fields) { adm_(me); db.cats = cats; db.fields = fields; return true; },
  saveSem: function (db, me, sem) { adm_(me); db.sem = String(sem || ''); return true; },
  saveGroup: function (db, me, g) { adm_(me); var o = db.groups.filter(function (x) { return x.id === g.id; })[0]; var L = g.mentors || (g.mentor ? [g.mentor] : []); if (!o) { o = { id: g.id || uid_('g') }; db.groups.push(o); } o.name = g.name; setGm_(o, L); delete o.join; return true; },
  delGroup: function (db, me, id) { adm_(me); if (db.students.some(function (s) { return s.group === id; })) throw new Error('انقل طلاب المجموعة أو احذفهم أولًا'); db.groups = db.groups.filter(function (x) { return x.id !== id; }); return true; },
  saveUser: function (db, me, u) {
    adm_(me); var o = db.users.filter(function (x) { return x.id === u.id; })[0];
    if (!o) { o = { id: u.id || uid_('u'), tgId: null, role: 'invited' }; db.users.push(o); }
    o.name = u.name || o.name; o.tg = cleanTg_(u.tg != null ? u.tg : o.tg);
    if (u.role && u.role !== o.role) setRole_(db, o, u.role);
    return o.id;
  },
  delUser: function (db, me, id) { adm_(me); var u = db.users.filter(function (x) { return x.id === id; })[0]; if (!u) return true; if (u.tgId && admins_().indexOf(u.tgId) >= 0) throw new Error('لا يمكن حذف مسؤول مسجّل في إعدادات الخادم'); db.groups.forEach(function (g) { setGm_(g, gm_(g).filter(function (x) { return x !== id; })); }); db.users = db.users.filter(function (x) { return x !== u; }); if (u.tgId) tgSend_(u.tgId, 'أُوقف حسابك في «المعايشة التربوية».'); return true; },
  importRows: function (db, me, kind, rows) { adm_(me); return importRows_(db, kind, rows); },
  sendNotif: function (db, me, n) {
    adm_(me); n.id = n.id || uid_('t'); n.by = me.name; n.at = new Date().toISOString(); n.read = []; db.notifs.push(n);
    db.users.filter(function (u) { return u.role === 'mentor' && u.tgId && (n.to === 'all' || n.to === u.id); }).forEach(function (u) { tgSend_(u.tgId, '📣 <b>تنبيه من ' + h_(me.name) + '</b>\n\n' + h_(n.text), openKb_(u.tgId)); });
    return true;
  },
  readNotifs: function (db, me, ids) { db.notifs.forEach(function (n) { if (ids.indexOf(n.id) >= 0) { n.read = n.read || []; if (n.read.indexOf(me.id) < 0) n.read.push(me.id); } }); return true; },
  saveTgs: function (db, me, map) {
    var n = 0, bad = [];
    Object.keys(map || {}).forEach(function (sid) {
      var s = db.students.filter(function (x) { return x.id === sid; })[0]; if (!s || !canSee_(db, me, s)) return;
      var v = cleanTg_(map[sid]); if (v && !/^[A-Za-z][A-Za-z0-9_]{3,31}$/.test(v)) { bad.push(s.name); return; }
      if ((s.tg || '') !== v) { s.tg = v; n++; }
    });
    return { saved: n, bad: bad };
  },
  exportSheet: function (db, me) { adm_(me); return exportSheet_(db); },
  saveBot: function (db, me, texts, cfg) { adm_(me); db.texts = {}; Object.keys(TEXTS).forEach(function (k) { if (texts && texts[k] != null && texts[k] !== TEXTS[k].v) db.texts[k] = String(texts[k]); }); db.cfg = {}; Object.keys(CFG).forEach(function (k) { if (cfg && cfg[k] != null) db.cfg[k] = typeof CFG[k] === 'boolean' ? !!cfg[k] : Number(cfg[k]); }); return true; },
  testBot: function (db, me, key) { adm_(me); var v = { 'الاسم': h_(me.name), 'الطالب': '<b>طالب للتجربة</b>', 'المجموعة': 'مجموعة للتجربة', 'الموعد': fmt_(new Date()), 'الأيام': 15, 'الهدف': cfg_(db).weekGoal }; tgSend_(me.tgId, '🧪 تجربة نص: ' + h_(TEXTS[key].t) + '\n\n' + T_(db, key, v)); return true; }
};
function setRole_(db, u, role) {
  var was = u.role; u.role = role;
  if (role === 'mentor' && was !== 'mentor' && u.tgId) { tgSend_(u.tgId, T_(db, 'approved', { 'الاسم': h_(u.name) }), mainKb_(u)); setMenu_(u.tgId); if (missingIds_(db, u).length) tgSend_(u.tgId, T_(db, 'firstTask', {}) + '\n\n' + idsText_(db, u), idsKb_(u)); }
  if (role === 'admin' && u.tgId) { adminCmds_(u.tgId); tgSend_(u.tgId, 'أصبحت مسؤولًا في <b>المعايشة التربوية</b>.', mainKb_(u)); setMenu_(u.tgId); }
}

/* رفع القوائم: كل صف مصفوفة نصوص.
 * mentors: [اسم المجموعة، اسم المربي، معرف تيليجرام]
 * students: [اسم الطالب، معرف تيليجرام، اسم المجموعة] */
function importRows_(db, kind, rows) {
  var added = 0, updated = 0, skipped = [];
  var grp = function (name) { name = String(name || '').trim(); if (!name) return null; var g = db.groups.filter(function (x) { return x.name === name; })[0]; if (!g) { g = { id: uid_('g'), name: name, mentor: null, mentors: [] }; db.groups.push(g); } return g; };
  (rows || []).forEach(function (r, i) {
    r = (r || []).map(function (x) { return String(x == null ? '' : x).trim(); });
    if (!r.join('')) return;
    if (kind === 'mentors') {
      var g = grp(r[0]); if (!g || !r[1]) { skipped.push(i + 1); return; }
      var tg = cleanTg_(r[2]);
      var u = db.users.filter(function (x) { return (tg && x.tg && x.tg.toLowerCase() === tg.toLowerCase()) || x.name === r[1]; })[0];
      if (u) { u.name = r[1]; if (tg) u.tg = tg; updated++; } else { u = { id: uid_('u'), tgId: null, tg: tg, name: r[1], role: 'invited' }; db.users.push(u); added++; }
      setGm_(g, gm_(g).concat([u.id]));
    } else if (kind === 'roster') {
      // [البريد، الاسم، الجنس، الدولة، الهاتف، تاريخ الميلاد، المجموعة]
      if (!r[1]) { skipped.push(i + 1); return; }
      var g3 = grp(r[6]), em = r[0].toLowerCase();
      var info = { email: em, gender: r[2], country: r[3], phone: r[4], birth: r[5] };
      var s3 = db.students.filter(function (x) { return (em && x.info && x.info.email === em && x.group === (g3 && g3.id)) || (x.name === r[1] && (!g3 || x.group === g3.id)); })[0];
      if (s3) { s3.name = r[1]; s3.info = info; if (g3) s3.group = g3.id; updated++; }
      else { db.students.push({ id: uid_('s'), name: r[1], tg: '', info: info, group: g3 ? g3.id : null, notes: [], meets: [], next: null, created: new Date().toISOString() }); added++; }
    } else if (kind === 'students') {
      if (!r[0]) { skipped.push(i + 1); return; }
      var g2 = grp(r[2]);
      var tg2 = cleanTg_(r[1]);
      var s = db.students.filter(function (x) { return (tg2 && x.tg && x.tg.toLowerCase() === tg2.toLowerCase()) || (x.name === r[0] && (!g2 || x.group === g2.id)); })[0];
      if (s) { s.name = r[0]; if (tg2) s.tg = tg2; if (g2) s.group = g2.id; updated++; }
      else { db.students.push({ id: uid_('s'), name: r[0], tg: tg2, group: g2 ? g2.id : null, notes: [], meets: [], next: null, created: new Date().toISOString() }); added++; }
    }
  });
  return { added: added, updated: updated, skipped: skipped };
}

/* ================= البوت ================= */
/* نصوص البوت وإعداداته: يعدّلها المسؤول من التطبيق.
 * في النصوص: {اسم} يُستبدل بقيمته، و*نص* يصير عريضًا. */
var TEXTS = {
  welcome: { t: 'رسالة الترحيب للمربي والمسؤول', v: 'السلام عليكم ورحمة الله يا {الاسم}،\nأهلًا بك في *المعايشة التربوية*.\n\nافتح التطبيق من زر «📱 فتح المعايشة» أسفل المحادثة، واستعمل الأزرار الأخرى لترى مواعيدك وحصيلة أسبوعك دون فتح التطبيق.' },
  pending: { t: 'الرد على من يطلب الدخول', v: 'السلام عليكم ورحمة الله يا {الاسم}،\nوصل طلب دخولك إلى مسؤول المسار، وستصلك رسالة هنا عند الموافقة إن شاء الله.' },
  approved: { t: 'رسالة الموافقة على المربي', v: 'تمت الموافقة على دخولك مربيًا في *المعايشة التربوية*، بارك الله فيك.\n\nافتح التطبيق من زر «📱 فتح المعايشة» أسفل المحادثة.' },
  remindDay: { t: 'التذكير قبل اللقاء بيوم', v: '⏰ *تذكير*\nلقاؤك الفردي مع {الطالب} غدًا، {الموعد}.' },
  remindMorning: { t: 'التذكير صباح يوم اللقاء', v: '⏰ *تذكير*\nاليوم لقاؤك الفردي مع {الطالب}، {الموعد}.' },
  remindHour: { t: 'التذكير قبل اللقاء بساعة', v: '⏰ *تذكير*\nبعد أقل من ساعة لقاؤك الفردي مع {الطالب}، {الموعد}.' },
  late: { t: 'التنبيه الشديد عن الطالب المنقطع', v: '🔴 *تنبيه مهم*\nمضى {الأيام} يومًا دون تواصل مع الطالب {الطالب}. تواصل معه في أقرب وقت.' },
  weekly: { t: 'رسالة بداية الأسبوع للمربي (تُضاف بعدها قائمة الطلاب)', v: '🌱 *بداية أسبوع جديد، بارك الله فيك.*\nهدف هذا الأسبوع أن تتواصل مع {الهدف} طلاب، وهؤلاء أحقهم بالتواصل:' },
  firstTask: { t: 'المهمة الأولى للمربي: إدخال معرّفات طلابه', v: '📌 *مهمتك الأولى*\nأدخل معرّف تيليجرام لكل طالب من طلاب مجموعتك، لتصل إليهم بسهولة من التطبيق ومن التذكيرات.' }
};
var CFG = { lateDays: 14, weekGoal: 5, weeklyDow: 0, weeklyHour: 9, morningHour: 8, adminReport: true, meetUpdates: true };
function cfg_(db) { var c = {}; Object.keys(CFG).forEach(function (k) { c[k] = db.cfg && db.cfg[k] != null ? db.cfg[k] : CFG[k]; }); return c; }
function h_(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
function T_(db, key, vars) {
  var raw = (db.texts && db.texts[key] != null) ? db.texts[key] : TEXTS[key].v;
  var t = h_(raw).replace(/\*([^*\n]+)\*/g, '<b>$1</b>');
  Object.keys(vars || {}).forEach(function (k) { t = t.split('{' + k + '}').join(vars[k]); });
  return t;
}
var BTN = { bc: '📣 رسالة للمربين', ids: '👥 معرّفات طلابي', browser: '💻 فتح في المتصفح', open: '📱 فتح المعايشة', today: '📅 مواعيد اليوم', week: '📊 حصيلة الأسبوع', link: '🔗 رابط تسجيل طلابي', report: '📊 تقرير المجموعات', links: '🔗 روابط تسجيل الطلاب', help: '❓ المساعدة' };
function mainKb_(u) {
  var open = [{ text: BTN.open, web_app: { url: linkFor_(u.tgId) } }];
  var rows = u.role === 'admin' ? [open, [{ text: BTN.report }, { text: BTN.bc }], [{ text: BTN.browser }, { text: BTN.help }]] : [open, [{ text: BTN.today }, { text: BTN.week }], [{ text: BTN.ids }, { text: BTN.browser }], [{ text: BTN.help }]];
  return { keyboard: rows, resize_keyboard: true, is_persistent: true, input_field_placeholder: 'اختر من الأزرار' };
}
function tg_(method, payload) {
  var r = UrlFetchApp.fetch('https://api.telegram.org/bot' + prop_('BOT_TOKEN') + '/' + method, { method: 'post', contentType: 'application/json', payload: JSON.stringify(payload || {}), muteHttpExceptions: true });
  var j = JSON.parse(r.getContentText()); return j.ok ? j.result : null;
}
function openKb_(tgId) { return { inline_keyboard: [[{ text: '📱 افتح المعايشة التربوية', web_app: { url: linkFor_(tgId) } }]] }; }
function tgSend_(chat, text, kb, silent) { try { return tg_('sendMessage', { chat_id: chat, text: text, parse_mode: 'HTML', reply_markup: kb || undefined, disable_web_page_preview: true, disable_notification: !!silent }); } catch (e) { return null; } }
function setMenu_(tgId) { try { tg_('setChatMenuButton', { chat_id: tgId, menu_button: { type: 'web_app', text: 'المعايشة', web_app: { url: linkFor_(tgId) } } }); } catch (e) {} }
function adminCmds_(tgId) { try { tg_('setMyCommands', { scope: { type: 'chat', chat_id: tgId }, commands: [{ command: 'start', description: 'فتح التطبيق' }, { command: 'report', description: 'تقرير المجموعات هذا الأسبوع' }, { command: 'links', description: 'روابط تسجيل الطلاب' }, { command: 'help', description: 'المساعدة' }] }); } catch (e) {} }
function adminTgIds_(db) { var L = admins_().slice(); db.users.forEach(function (u) { if (u.role === 'admin' && u.tgId && L.indexOf(u.tgId) < 0) L.push(u.tgId); }); return L; }
function tgName_(f) { return [f.first_name, f.last_name].filter(String).join(' ') || f.username || ('مستخدم ' + f.id); }
function groupName_(db, gid) { var g = db.groups.filter(function (x) { return x.id === gid; })[0]; return g ? g.name : ''; }
function sName_(s) { return '<b>' + h_(s.name) + '</b>' + (s.tg ? ' @' + h_(s.tg) : ''); }
function bar_(n, d) { var k = d ? Math.round(10 * Math.min(n, d) / d) : 0; return '▰'.repeat(k) + '▱'.repeat(10 - k); }

function meetingUpdate_(db, me, s, m) {
  if (!cfg_(db).meetUpdates) return;
  var mentor = mentorOf_(db, s), who = h_((mentor && mentor.name) || me.name), g = groupName_(db, s.group);
  var t = m.cancel
    ? '⚪️ <b>لم يتم لقاء</b>\n' + who + ' مع ' + sName_(s) + (g ? ' — ' + h_(g) : '') + (m.sum ? '\n<blockquote>السبب: ' + h_(m.sum) + '</blockquote>' : '')
    : '🟢 <b>تم لقاء</b>\n' + who + ' مع ' + sName_(s) + (g ? ' — ' + h_(g) : '') + '\n' + h_(m.mode || '') + (m.dur ? '، ' + m.dur + ' دقيقة' : '') + '، ' + fmt_(new Date(m.at)) + (m.sum ? '\n<blockquote>' + h_(m.sum) + '</blockquote>' : '');
  adminTgIds_(db).forEach(function (a) { if (a !== me.tgId) tgSend_(a, t, null, true); });
}

function onStart_(db, from) {
  var u = userByTg_(db, from.id), uname = from.username || '';
  if (admins_().indexOf(from.id) >= 0) { u = u || (uname && db.users.filter(function (x) { return x.tg && x.tg.toLowerCase() === uname.toLowerCase(); })[0]); if (u) { u.tgId = from.id; u.role = 'admin'; } else u = ensureAdmin_(db, from.id, tgName_(from), uname); }
  if (!u && uname) { u = db.users.filter(function (x) { return !x.tgId && x.tg && x.tg.toLowerCase() === uname.toLowerCase(); })[0]; if (u) { u.tgId = from.id; u.role = 'pending'; notifyJoin_(db, u, true); } }
  if (!u) { u = { id: uid_('u'), tgId: from.id, tg: uname, name: tgName_(from), role: 'pending' }; db.users.push(u); notifyJoin_(db, u, false); }
  else if (u.role === 'invited') { u.role = 'pending'; notifyJoin_(db, u, true); }
  if (u.role === 'admin' || u.role === 'mentor') { setMenu_(from.id); if (u.role === 'admin') adminCmds_(from.id); tgSend_(from.id, T_(db, 'welcome', { 'الاسم': h_(u.name) }), mainKb_(u)); if (u.role === 'mentor' && missingIds_(db, u).length) tgSend_(from.id, T_(db, 'firstTask', {}) + '\n\n' + idsText_(db, u), idsKb_(u)); }
  else tgSend_(from.id, T_(db, 'pending', { 'الاسم': h_(tgName_(from)) }), { remove_keyboard: true });
}
/* موجّه رسائل البوت */
function onMessage_(db, msg) {
  var from = msg.from, text = String(msg.text || '').trim(), cmd = text.split(/[\s@]/)[0].toLowerCase();
  var u = userByTg_(db, from.id);
  var active = u && (u.role === 'admin' || u.role === 'mentor');
  if (cmd === '/start' || !active) return onStart_(db, from);
  var now = Date.now(), adm = u.role === 'admin', kb = mainKb_(u);
  if (cmd === '/report' || text === BTN.report || (adm && (cmd === '/today' || cmd === '/week' || text === BTN.today || text === BTN.week))) return tgSend_(from.id, adm ? reportText_(db, now) : 'هذا خاص بمسؤول المسار.', kb);
  if (cmd === '/today' || text === BTN.today) return tgSend_(from.id, todayText_(db, u, now), kb);
  if (cmd === '/week' || text === BTN.week) return tgSend_(from.id, weekText_(db, u, now), kb);
  if (adm && (cmd === '/msg' || text === BTN.bc)) { props_().setProperty('BC_' + from.id, '?'); return tgSend_(from.id, '📣 <b>رسالة للمربين</b>\nاكتب الآن نص الرسالة في رسالة واحدة، ثم تختار لمن ترسلها.', { inline_keyboard: [[{ text: 'إلغاء', callback_data: 'bc:x' }]] }); }
  if (adm && props_().getProperty('BC_' + from.id) === '?' && text && text.charAt(0) !== '/' && !Object.keys(BTN).some(function (k) { return BTN[k] === text; })) {
    props_().setProperty('BC_' + from.id, text);
    var ms = db.users.filter(function (x) { return x.role === 'mentor' && x.tgId; }), rows = [[{ text: '📣 أرسل لكل المربين (' + ms.length + ')', callback_data: 'bc:all' }]];
    ms.forEach(function (x) { var g = db.groups.filter(function (y) { return gm_(y).indexOf(x.id) >= 0; }).map(function (y) { return y.name; }).join('، '); rows.push([{ text: x.name + (g ? ' — ' + g : ''), callback_data: 'bc:' + x.id }]); });
    rows.push([{ text: 'إلغاء', callback_data: 'bc:x' }]);
    return tgSend_(from.id, '<b>معاينة الرسالة</b>\n<blockquote>' + h_(text) + '</blockquote>\nلمن ترسلها؟', { inline_keyboard: rows });
  }
  if (cmd === '/web' || text === BTN.browser) return tgSend_(from.id, '💻 <b>فتح المعايشة في المتصفح</b>\nهذا رابطك الشخصي، افتحه على الحاسوب لتعمل بالشاشة الكبيرة. لا تشاركه مع أحد، فهو يدخلك باسمك.\n\nإن ظهرت لك صفحة خطأ من جوجل فافتحه في نافذة خاصة، فالسبب أن في متصفحك أكثر من حساب جوجل.', { inline_keyboard: [[{ text: '💻 افتح في المتصفح', url: linkFor_(from.id) }]] });
  if (cmd === '/ids' || text === BTN.ids) return tgSend_(from.id, idsText_(db, u), idsKb_(u));
  return tgSend_(from.id, helpText_(u), kb);
}
function missingIds_(db, u) { return studentsOf_(db, u).filter(function (s) { return !s.tg; }); }
function idsKb_(u) { return { inline_keyboard: [[{ text: '✍️ أدخل معرّفات طلابك', web_app: { url: linkFor_(u.tgId) + '&do=ids' } }]] }; }
function idsText_(db, u) {
  var L = studentsOf_(db, u), miss = missingIds_(db, u);
  if (!L.length) return 'لم تُسند إليك مجموعة بعد.';
  if (!miss.length) return '✅ معرّفات طلابك كلهم مسجّلة (' + L.length + ' طالبًا). تستطيع تعديلها من التطبيق متى شئت.';
  return '👥 <b>معرّفات طلابك في تيليجرام</b>\n' + bar_(L.length - miss.length, L.length) + '  ' + (L.length - miss.length) + ' من ' + L.length + '\n\nبقي ' + miss.length + ' طالبًا بلا معرّف. أدخلها من الزر، فبها تراسل طلابك من التطبيق مباشرة، وتظهر في التذكيرات:\n' + miss.slice(0, 15).map(function (s) { return '• ' + h_(s.name); }).join('\n') + (miss.length > 15 ? '\n…' : '');
}
function linksText_(db, u) {
  var gs = db.groups.filter(function (g) { return u.role === 'admin' || gm_(g).indexOf(u.id) >= 0; });
  if (!gs.length) return 'لم تُسند إليك مجموعة بعد.';
  return '🔗 <b>روابط تسجيل الطلاب</b>\nأرسل رابط كل مجموعة في مجموعة طلابها. يفتحه الطالب ويضغط على اسمه، فيُسجَّل معرّفه في تيليجرام تلقائيًا.\n' + gs.map(function (g) {
    var L = db.students.filter(function (s) { return s.group === g.id; }), n = L.filter(function (s) { return s.tgId || s.tg; }).length;
    return '\n<b>' + h_(g.name) + '</b> — سجّل ' + n + ' من ' + L.length + '\n' + bar_(n, L.length) + '\n' + joinUrl_(g.id);
  }).join('\n');
}
function helpText_(u) {
  var t = '❓ <b>المساعدة</b>\n\n';
  if (u.role === 'admin') t += '📊 <b>تقرير المجموعات</b>: حال كل مجموعة هذا الأسبوع، ومن تأخر عنه مربيه.\n📣 <b>رسالة للمربين</b>: تكتب رسالة وتختار إرسالها لكل المربين أو لمربٍّ بعينه، فتصلهم في البوت وفي تنبيهات التطبيق.\n\nويصلك كل أحد تقرير بداية الأسبوع، وإشعار عن كل لقاء يُسجَّل.';
  else t += '📅 <b>مواعيد اليوم</b>: لقاءاتك اليوم وغدًا، والطلاب الأحق بالتواصل.\n📊 <b>حصيلة الأسبوع</b>: من تواصلت معهم هذا الأسبوع ومن تأخر.\n👥 <b>معرّفات طلابي</b>: كم بقي من طلابك بلا معرّف في تيليجرام، وزر لإدخالها.';
  return t + '\n\nوكل العمل نفسه (تسجيل اللقاءات والخانات والمواعيد) من التطبيق عبر زر «📱 فتح المعايشة».';
}
function studentsOf_(db, u) { var gs = db.groups.filter(function (g) { return gm_(g).indexOf(u.id) >= 0; }).map(function (g) { return g.id; }); return db.students.filter(function (s) { return gs.indexOf(s.group) >= 0; }); }
function sLine_(s, now) { var d = sinceDays_(s, now); return sName_(s) + ' — ' + (lastContact_(s) ? 'آخر تواصل قبل ' + d + ' يومًا' : 'لم يُلتقَ به بعد'); }
function metThisWeek_(s, now) { var wk = weekKey_(new Date(now)); return (s.meets || []).some(function (m) { return !m.cancel && weekKey_(new Date(m.at)) === wk; }); }
function todayText_(db, u, now) {
  var L = studentsOf_(db, u); if (!L.length) return 'لم تُسند إليك مجموعة بعد، أو لا طلاب فيها.';
  var today = mk_(new Date(now)).date, tom = mk_(new Date(now + DAY)).date;
  var ap = L.filter(function (s) { return s.next && new Date(s.next).getTime() > now - 3600e3; }).sort(function (a, b) { return new Date(a.next) - new Date(b.next); });
  var t1 = ap.filter(function (s) { return mk_(new Date(s.next)).date === today; }), t2 = ap.filter(function (s) { return mk_(new Date(s.next)).date === tom; });
  var t = '📅 <b>مواعيد اليوم</b>\n';
  t += t1.length ? t1.map(function (s) { return '• ' + sName_(s) + '\n   ' + fmt_(new Date(s.next)); }).join('\n') : 'ليس لك لقاء محدد اليوم.';
  if (t2.length) t += '\n\n<b>غدًا</b>\n' + t2.map(function (s) { return '• ' + sName_(s) + '\n   ' + fmt_(new Date(s.next)); }).join('\n');
  var need = L.filter(function (s) { return !metThisWeek_(s, now) && !(s.next && new Date(s.next).getTime() > now); }).sort(function (a, b) { return sinceDays_(b, now) - sinceDays_(a, now); }).slice(0, cfg_(db).weekGoal);
  if (need.length) t += '\n\n<b>أحق طلابك بالتواصل الآن</b>\n' + need.map(function (s, i) { return (i + 1) + '. ' + sLine_(s, now); }).join('\n');
  return t;
}
function weekText_(db, u, now) {
  var L = studentsOf_(db, u); if (!L.length) return 'لم تُسند إليك مجموعة بعد، أو لا طلاب فيها.';
  var c = cfg_(db), met = L.filter(function (s) { return metThisWeek_(s, now); }), rest = L.filter(function (s) { return !metThisWeek_(s, now); });
  var late = rest.filter(function (s) { return sinceDays_(s, now) > c.lateDays; }), goal = Math.min(c.weekGoal, L.length);
  var t = '📊 <b>حصيلة الأسبوع</b>\n' + bar_(met.length, goal) + '  ' + met.length + ' من ' + goal + '\n' + (met.length >= goal ? 'أتممت هدف الأسبوع، بارك الله فيك.' : 'بقي ' + (goal - met.length) + ' لتصل إلى هدف الأسبوع.');
  if (met.length) t += '\n\n<b>تواصلت معهم</b>\n' + met.map(function (s) { return '🟢 ' + h_(s.name); }).join('\n');
  if (late.length) t += '\n\n<b>متأخرون أكثر من ' + c.lateDays + ' يومًا</b> (' + late.length + ')\n' + late.map(function (s) { return '🔴 ' + sLine_(s, now); }).join('\n');
  return t;
}
function reportText_(db, now) {
  if (!db.groups.length) return 'لا توجد مجموعات بعد.';
  var c = cfg_(db), t = '📊 <b>تقرير المجموعات</b>\nالأسبوع الذي يبدأ ' + weekKey_(new Date(now)) + '\n';
  db.groups.forEach(function (g) {
    var L = db.students.filter(function (s) { return s.group === g.id; }), ms = db.users.filter(function (x) { return gm_(g).indexOf(x.id) >= 0; });
    var met = L.filter(function (s) { return metThisWeek_(s, now); }).length, in14 = L.filter(function (s) { var x = lastContact_(s); return x && now - x <= c.lateDays * DAY; }).length;
    var late = L.filter(function (s) { return sinceDays_(s, now) > c.lateDays; }).length, plan = L.filter(function (s) { return s.next && new Date(s.next).getTime() > now; }).length;
    var reg = L.filter(function (s) { return s.tg; }).length;
    var r = L.length ? in14 / L.length : 1, h = !L.length ? '⚪️ بلا طلاب' : r >= 0.75 ? '🟢 منتظمة' : r >= 0.4 ? '🟡 تحتاج متابعة' : '🔴 مقصّرة وتحتاج تدخلًا';
    t += '\n<b>' + h_(g.name) + '</b> — ' + h + '\n' + (ms.length > 1 ? 'المربيان: ' : 'المربي: ') + (ms.length ? ms.map(function (m) { return h_(m.name) + (m.role === 'mentor' || m.role === 'admin' ? '' : ' (لم يفعّل حسابه بعد)'); }).join(' و') : 'لم يُحدَّد') +
      '\n' + bar_(met, L.length) + '  تواصل مع ' + met + ' من ' + L.length + ' هذا الأسبوع\nمواعيد قادمة: ' + plan + ' · متأخرون: ' + late + ' · لهم معرّفات: ' + reg + '\n';
  });
  var pend = db.users.filter(function (u) { return u.role === 'pending'; });
  if (pend.length) t += '\n⏳ <b>طلبات دخول تنتظر موافقتك</b>: ' + pend.map(function (u) { return h_(u.name); }).join('، ');
  return t;
}
function notifyJoin_(db, u, listed) {
  var g = db.groups.filter(function (x) { return gm_(x).indexOf(u.id) >= 0; })[0];
  var t = '⏳ <b>' + (listed ? 'طلب دخول من مربٍّ مسجّل في القائمة' : 'طلب دخول من شخص غير مسجّل في قائمة المربين') + '</b>\n' + h_(u.name) + (u.tg ? ' (@' + h_(u.tg) + ')' : '') + (g ? '\nمجموعته: ' + h_(g.name) : '');
  adminTgIds_(db).forEach(function (a) { tgSend_(a, t, { inline_keyboard: [[{ text: '✅ وافق', callback_data: 'ok:' + u.id }, { text: '✖️ ارفض', callback_data: 'no:' + u.id }]] }); });
}

function handleUpdate_(db, up) {
  var dirty = false;
      if (up.message && up.message.from && !up.message.from.is_bot && up.message.chat && up.message.chat.type === 'private') { onMessage_(db, up.message); dirty = true; }
      if (up.callback_query) {
        var cq = up.callback_query, data = String(cq.data || '');
        var bc = data.match(/^bc:(.+)$/);
        if (bc && adminTgIds_(db).indexOf(cq.from.id) >= 0) {
          var draft = props_().getProperty('BC_' + cq.from.id) || '', ok2 = 'أُلغيت';
          if (bc[1] !== 'x' && draft && draft !== '?') {
            var me2 = userByTg_(db, cq.from.id) || { name: 'مسؤول المسار', id: '' };
            var to = bc[1] === 'all' ? 'all' : bc[1], n2 = 0;
            db.notifs.push({ id: uid_('t'), to: to, text: draft, by: me2.name, at: new Date().toISOString(), read: [] });
            db.users.filter(function (x) { return x.role === 'mentor' && x.tgId && (to === 'all' || x.id === to); }).forEach(function (x) { tgSend_(x.tgId, '📣 <b>رسالة من ' + h_(me2.name) + '</b>\n\n' + h_(draft), openKb_(x.tgId)); n2++; });
            ok2 = 'أُرسلت إلى ' + n2;
            tgSend_(cq.from.id, '✅ أُرسلت الرسالة إلى ' + n2 + ' ' + (n2 === 1 ? 'مربٍّ' : 'مربين') + '، وتظهر لهم أيضًا في تنبيهات التطبيق.');
          }
          props_().deleteProperty('BC_' + cq.from.id);
          tg_('answerCallbackQuery', { callback_query_id: cq.id, text: ok2 });
          tg_('editMessageReplyMarkup', { chat_id: cq.message.chat.id, message_id: cq.message.message_id, reply_markup: { inline_keyboard: [] } });
          return true;
        }
        var m = data.match(/^(ok|no):(.+)$/), done = false;
        if (m && adminTgIds_(db).indexOf(cq.from.id) >= 0) {
          var t = db.users.filter(function (x) { return x.id === m[2]; })[0];
          if (t && t.role === 'pending') {
            if (m[1] === 'ok') setRole_(db, t, 'mentor');
            else { tgSend_(t.tgId, 'نعتذر، لم تتم الموافقة على طلب دخولك.'); if (db.groups.some(function (g) { return gm_(g).indexOf(t.id) >= 0; })) { t.tgId = null; t.role = 'invited'; } else db.users = db.users.filter(function (x) { return x !== t; }); }
            done = true; dirty = true;
          }
          tg_('answerCallbackQuery', { callback_query_id: cq.id, text: done ? 'تم' : 'سبق التعامل مع هذا الطلب' });
          tg_('editMessageReplyMarkup', { chat_id: cq.message.chat.id, message_id: cq.message.message_id, reply_markup: { inline_keyboard: [] } });
        }
      }
  return dirty;
}

/* استقبال فوري من تيليجرام (webhook) */
function doPost(e) {
  try {
    var up = JSON.parse(e.postData.contents);
    var l = LockService.getScriptLock(); l.waitLock(20000);
    try {
      var last = Number(props_().getProperty('LAST_UPDATE') || 0);
      if (up.update_id > last) { props_().setProperty('LAST_UPDATE', String(up.update_id)); DBC = null; var db = load_(); if (handleUpdate_(db, up)) store_(); }
    } finally { l.releaseLock(); }
  } catch (err) { Logger.log(err); }
  return HtmlService.createHtmlOutput('ok');
}
function useWebhook() { var url = siteUrl_(); var r = tg_('setWebhook', { url: url, allowed_updates: ['message', 'callback_query'], drop_pending_updates: false }); props_().setProperty('WEBHOOK', '1'); Logger.log(JSON.stringify(r)); Logger.log(JSON.stringify(tg_('getWebhookInfo', {}))); }
function usePolling() { tg_('deleteWebhook', {}); props_().setProperty('WEBHOOK', '0'); Logger.log('polling'); }
function tick() {
  var l = LockService.getScriptLock(); if (!l.tryLock(5000)) return;
  try {
    DBC = null; var db = load_(), dirty = false, now = Date.now();
    var last = Number(props_().getProperty('LAST_UPDATE') || 0);
    var hook = props_().getProperty('WEBHOOK') === '1';
    var ups = hook ? [] : (tg_('getUpdates', { offset: last + 1, timeout: 0, allowed_updates: ['message', 'callback_query'] }) || []);
    ups.forEach(function (up) { last = Math.max(last, up.update_id); if (handleUpdate_(db, up)) dirty = true; });
    if (!hook) props_().setProperty('LAST_UPDATE', String(last));
    if (reminders_(db, now)) dirty = true;
    if (dirty) store_();
    props_().setProperty('LAST_TICK', new Date().toISOString());
  } finally { l.releaseLock(); }
}

/* التذكيرات والتنبيهات */
function reminders_(db, now) {
  var dirty = false, today = mk_(new Date(now)), wk = weekKey_(new Date(now)), c = cfg_(db);
  db.students.forEach(function (s) {
    var MS = mentorsOf_(db, s).filter(function (m) { return (m.role === 'mentor' || m.role === 'admin') && m.tgId; }); if (!MS.length) return;
    if (s.next) {
      var t = new Date(s.next).getTime(), diff = t - now;
      if (!s._r || s._r.next !== s.next) { s._r = { next: s.next }; dirty = true; }
      var v = { 'الطالب': sName_(s), 'الموعد': fmt_(new Date(t)) };
      var send = function (flag, key) { MS.forEach(function (m) { var R = m.remind || {}; if (R[flag] !== false) tgSend_(m.tgId, T_(db, key, v), openKb_(m.tgId)); }); };
      if (!s._r.d && diff > 20 * 3600e3 && diff <= 24 * 3600e3) { send('day', 'remindDay'); s._r.d = 1; dirty = true; }
      if (!s._r.m && mk_(new Date(t)).date === today.date && today.h >= c.morningHour && diff > 75 * 60e3) { send('morning', 'remindMorning'); s._r.m = 1; dirty = true; }
      if (!s._r.h && diff > 0 && diff <= 3600e3) { send('hour', 'remindHour'); s._r.h = 1; dirty = true; }
    }
    var days = sinceDays_(s, now);
    if (days > c.lateDays && s._late !== wk && today.h >= 9) {
      MS.forEach(function (m) { tgSend_(m.tgId, T_(db, 'late', { 'الطالب': sName_(s), 'الأيام': days }), openKb_(m.tgId)); });
      s._late = wk; dirty = true;
    }
  });
  if (today.dow === Number(c.weeklyDow) && today.h >= Number(c.weeklyHour)) db.users.forEach(function (u) {
    if ((u.role !== 'mentor' && u.role !== 'admin') || !u.tgId || u._w === wk) return;
    var L = studentsOf_(db, u).sort(function (a, b) { return sinceDays_(b, now) - sinceDays_(a, now); });
    if (!L.length) { u._w = wk; return; }
    var five = L.slice(0, c.weekGoal), late = L.filter(function (s) { return sinceDays_(s, now) > c.lateDays; });
    var t = T_(db, 'weekly', { 'الهدف': five.length, 'الاسم': h_(u.name) }) + '\n' + five.map(function (s, i) { return (i + 1) + '. ' + sLine_(s, now); }).join('\n');
    if (late.length) t += '\n\n🔴 <b>لم يُتواصل معهم منذ أكثر من ' + c.lateDays + ' يومًا</b> (' + late.length + ')\n' + late.map(function (s) { return '• ' + sLine_(s, now); }).join('\n');
    var miss = missingIds_(db, u); if (miss.length) t += '\n\n👥 بقي ' + miss.length + ' من طلابك بلا معرّف في تيليجرام، فأكملها من زر «معرّفات طلابي».';
    tgSend_(u.tgId, t, openKb_(u.tgId)); u._w = wk; dirty = true;
  });
  if (c.adminReport && today.dow === Number(c.weeklyDow) && today.h >= Number(c.weeklyHour) && db._aw !== wk && db.groups.length) { adminTgIds_(db).forEach(function (a) { tgSend_(a, reportText_(db, now - 1), openKb_(a)); }); db._aw = wk; dirty = true; }
  return dirty;
}

/* ================= التصدير إلى جدول جوجل ================= */
function exportSheet_(db) {
  var ss = SpreadsheetApp.create('المعايشة التربوية — ' + Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm'));
  ss.setSpreadsheetLocale('ar');
  var sh = ss.getSheets()[0]; sh.setName('الطلاب'); sh.setRightToLeft(true);
  var cats = db.cats, F = [];
  cats.forEach(function (c) { db.fields.filter(function (f) { return f.c === c.id; }).forEach(function (f) { F.push(f); }); });
  var gName = function (id) { var g = db.groups.filter(function (x) { return x.id === id; })[0]; return g ? g.name : ''; };
  var row1 = ['التعريف', '', '', '', '', '', '', '', 'اللقاءات', '', ''], row2 = ['اسم الطالب', 'معرّف التيليجرام', 'المجموعة', 'المربي', 'البريد الإلكتروني', 'الدولة', 'الهاتف', 'تاريخ الميلاد', 'عدد اللقاءات', 'آخر لقاء', 'اللقاء القادم'];
  var lastCat = '';
  F.forEach(function (f) { var c = cats.filter(function (x) { return x.id === f.c; })[0]; row1.push(c && c.name !== lastCat ? c.name : ''); lastCat = c ? c.name : ''; row2.push(f.name); });
  row1.push('عام'); row2.push('خلاصة آخر لقاء');
  var d = function (iso) { return iso ? Utilities.formatDate(new Date(iso), TZ, 'yyyy-MM-dd') : ''; };
  var rows = db.students.map(function (s) {
    var m = mentorOf_(db, s), done = (s.meets || []).filter(function (x) { return !x.cancel; }).sort(function (a, b) { return new Date(a.at) - new Date(b.at); });
    var I = s.info || {}; var r = [s.name, s.tg ? '@' + s.tg : '', gName(s.group), mentorNames_(db, db.groups.filter(function (x) { return x.id === s.group; })[0]), I.email || '', I.country || '', I.phone || '', I.birth || '', done.length, done.length ? d(done[done.length - 1].at) : '', s.next ? d(s.next) : ''];
    F.forEach(function (f) {
      var N = (s.notes || []).filter(function (n) { return n.f === f.id; }).sort(function (a, b) { return new Date(a.at) - new Date(b.at); });
      var lastCh = ''; N.forEach(function (n) { if (n.ch) lastCh = n.ch; });
      r.push((lastCh ? '[' + lastCh + ']\n' : '') + N.filter(function (n) { return n.text; }).map(function (n) { return d(n.at) + ': ' + n.text; }).join('\n'));
    });
    r.push(done.length ? (done[done.length - 1].sum || '') : '');
    return r;
  });
  var all = [row1, row2].concat(rows);
  sh.getRange(1, 1, all.length, row2.length).setValues(all).setWrap(true).setVerticalAlignment('top');
  sh.getRange(1, 1, 2, row2.length).setFontWeight('bold').setBackground('#e3f1ef');
  sh.setFrozenRows(2); sh.setFrozenColumns(1);
  sh.setColumnWidths(1, row2.length, 220);
  var sh2 = ss.insertSheet('اللقاءات'); sh2.setRightToLeft(true);
  var mr = [['الطالب', 'المجموعة', 'المربي', 'التاريخ', 'الطريقة', 'المدة بالدقائق', 'تم؟', 'الخلاصة']];
  db.students.forEach(function (s) { var m = mentorOf_(db, s); (s.meets || []).forEach(function (x) { mr.push([s.name, gName(s.group), mentorNames_(db, db.groups.filter(function (x) { return x.id === s.group; })[0]), Utilities.formatDate(new Date(x.at), TZ, 'yyyy-MM-dd HH:mm'), x.mode || '', x.dur || 0, x.cancel ? 'لم يتم' : 'تم', x.sum || '']); }); });
  sh2.getRange(1, 1, mr.length, mr[0].length).setValues(mr).setWrap(true).setVerticalAlignment('top');
  sh2.getRange(1, 1, 1, mr[0].length).setFontWeight('bold').setBackground('#e3f1ef'); sh2.setFrozenRows(1);
  try { var folder = file_().getParents().next(); DriveApp.getFileById(ss.getId()).moveTo(folder); } catch (e) {}
  return ss.getUrl();
}

/* ================= التجهيز ================= */
function setup() {
  var p = props_(), log = [];
  prop_('BOT_TOKEN'); prop_('ADMIN_IDS');
  if (!p.getProperty('KEY_SECRET')) { p.setProperty('KEY_SECRET', Utilities.getUuid() + Utilities.getUuid()); log.push('أُنشئ مفتاح التوقيع.'); }
  if (!p.getProperty('DATA_FILE')) { var f = DriveApp.createFile('muaysha-data.json', JSON.stringify(defaults_()), 'application/json'); p.setProperty('DATA_FILE', f.getId()); log.push('أُنشئ ملف البيانات: ' + f.getUrl()); }
  else { withLock_(function (db) { return db; }); log.push('ملف البيانات موجود، وحُدِّث إلى الإصدار ' + VERSION + ' إن لزم.'); }
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'tick') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('tick').timeBased().everyMinutes(1).create(); log.push('مؤقت كل دقيقة: رسائل البوت والتذكيرات.');
  if (props_().getProperty('WEBHOOK') !== '1') tg_('deleteWebhook', {});
  tg_('setChatMenuButton', { menu_button: { type: 'commands' } });
  tg_('setMyName', { name: 'المعايشة التربوية' });
  tg_('setMyShortDescription', { short_description: 'متابعة طلاب المجموعات التربوية في أكاديمية الجيل الصاعد باللقاءات الفردية.' });
  tg_('setMyDescription', { description: 'هذا بوت «المعايشة التربوية» في أكاديمية الجيل الصاعد، وهو خاص بمربي المجموعات التربوية ومسؤول المسار.\n\nيسجّل المربي فيه لقاءاته الفردية مع كل طالب، وما يلاحظه عليه في كل جانب، فتتراكم صورة الطالب لقاءً بعد لقاء. ويذكّره البوت بمواعيده، وينبّهه إلى من طال انقطاعه.\n\nاضغط «ابدأ» ليصل طلب دخولك إلى مسؤول المسار.' });
  tg_('setMyCommands', { commands: [{ command: 'start', description: 'فتح التطبيق' }, { command: 'today', description: 'مواعيدك اليوم والطلاب الأحق بالتواصل' }, { command: 'week', description: 'ما أنجزته هذا الأسبوع ومن بقي' }, { command: 'help', description: 'الأوامر' }] });
  var url = siteUrl_();
  if (url) { log.push('رابط الواجهة: ' + url); withLock_(function (db) { db.users.forEach(function (u) { if ((u.role === 'admin' || u.role === 'mentor') && u.tgId) setMenu_(u.tgId); }); }, false); }
  else log.push('لم يُنشر تطبيق الويب بعد: انشره ثم شغّل setup() مرة ثانية.');
  Logger.log(log.join('\n')); return log.join('\n');
}
/** يرسل لكل مسؤول في ADMIN_IDS رابطه الشخصي (بعد النشر) */
function sendAdminLinks() { return withLock_(function (db) { admins_().forEach(function (id) { var u = userByTg_(db, id) || ensureAdmin_(db, id); setMenu_(id); adminCmds_(id); tgSend_(id, T_(db, 'welcome', { 'الاسم': h_(u.name) }), mainKb_(u)); }); return 'ok'; }); }
