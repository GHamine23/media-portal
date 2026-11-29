/* المعايشة التربوية — الخادم (Google Apps Script على حساب الأكاديمية)
 * - واجهة برمجية للتطبيق المصغّر في تيليجرام: كل طلب يحمل initData ويُتحقق منه بمفتاح البوت.
 * - البوت: يستقبل الرسائل بالاستعلام كل دقيقة (لا webhook)، ويرسل التذكيرات والتنبيهات.
 * - التخزين: ملف JSON واحد في درايف.
 * التجهيز: ضع خصائص السكربت BOT_TOKEN و ADMIN_IDS و SITE_URL، ثم شغّل setup() مرة واحدة من المحرر، ثم انشر تطبيق ويب (يُنفَّذ باسمك، ويصل إليه أي أحد).
 */
var VERSION = '1.0.0';
var TZ = 'Asia/Riyadh';
var DN = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
var MN = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

function props_() { return PropertiesService.getScriptProperties(); }
function prop_(k) { var v = props_().getProperty(k); if (!v) throw new Error('الخادم لم يُجهَّز: الخاصية ' + k + ' ناقصة'); return v; }
function admins_() { return String(props_().getProperty('ADMIN_IDS') || '').split(/[,\s]+/).filter(String).map(Number); }

/* ================= التخزين ================= */
var DBC = null;
function defaults_() {
  var groups = [['g1', 'الإيماني'], ['g2', 'البرنامج'], ['g3', 'الجماعة'], ['g4', 'الشخصية'], ['g5', 'الرسالي والعملي'], ['g6', 'الحياة الشخصية']].map(function (x) { return { id: x[0], name: x[1] }; });
  var axes = [['g1', 'heart', 'المعاني القلبية'], ['g1', 'salah', 'الصلاة'], ['g1', 'quran', 'الارتباط بالقرآن'], ['g2', 'courses', 'المقررات: إنجازها وفهمها والتفاعل معها'], ['g2', 'meet', 'التفاعل في اللقاءات والأنشطة'],
    ['g3', 'merge', 'الاندماج مع المجموعة'], ['g3', 'infl', 'تأثيره في أصحابه'], ['g3', 'rel', 'العلاقة مع المشرف'], ['g4', 'clear', 'وضوح الشخصية'], ['g4', 'eager', 'الإقبال على البرنامج'], ['g4', 'amana', 'الأمانة'],
    ['g5', 'vision', 'وضوح الرؤية الإصلاحية'], ['g5', 'try', 'الرغبة في التجربة العملية'], ['g5', 'time', 'الإتاحة من ناحية الوقت'], ['g5', 'social', 'التفاعل في وسائل التواصل'],
    ['g6', 'home', 'بيئة المنزل ووضع الأسرة'], ['g6', 'hobby', 'الهوايات والاهتمامات'], ['g6', 'skills', 'المهارات والتجارب العملية']].map(function (x) { return { id: x[1], g: x[0], name: x[2] }; });
  return { v: 1, sem: '', groups: groups, axes: axes, users: [], students: [], notifs: [] };
}
function file_() { return DriveApp.getFileById(prop_('DATA_FILE')); }
function load_() { if (!DBC) DBC = JSON.parse(file_().getBlob().getDataAsString('UTF-8')); return DBC; }
function store_() { file_().setContent(JSON.stringify(DBC)); }
function withLock_(fn) { var l = LockService.getScriptLock(); l.waitLock(20000); try { DBC = null; var db = load_(); var r = fn(db); store_(); return r; } finally { l.releaseLock(); } }

/* ================= التحقق من تيليجرام ================= */
function hex_(bytes) { return bytes.map(function (b) { var v = (b < 0 ? b + 256 : b).toString(16); return v.length < 2 ? '0' + v : v; }).join(''); }
function verify_(init) {
  if (!init) throw new Error('افتح التطبيق من بوت تيليجرام');
  var pairs = String(init).split('&').map(function (p) { var i = p.indexOf('='); return [decodeURIComponent(p.slice(0, i)), decodeURIComponent(p.slice(i + 1).replace(/\+/g, ' '))]; });
  var hash = '', rest = [];
  pairs.forEach(function (p) { if (p[0] === 'hash') hash = p[1]; else rest.push(p); });
  rest.sort(function (a, b) { return a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0; });
  var dcs = rest.map(function (p) { return p[0] + '=' + p[1]; }).join('\n');
  var secret = Utilities.computeHmacSha256Signature(Utilities.newBlob(prop_('BOT_TOKEN')).getBytes(), Utilities.newBlob('WebAppData').getBytes());
  var calc = hex_(Utilities.computeHmacSha256Signature(Utilities.newBlob(dcs).getBytes(), secret));
  if (calc !== hash) throw new Error('تعذّر التحقق من هويتك. افتح التطبيق من البوت من جديد.');
  var o = {}; rest.forEach(function (p) { o[p[0]] = p[1]; });
  if (Date.now() / 1000 - Number(o.auth_date || 0) > 7 * 86400) throw new Error('انتهت الجلسة. أغلق التطبيق وافتحه من البوت من جديد.');
  return JSON.parse(o.user);
}
function me_(db, u) {
  var x = db.users.filter(function (y) { return y.id === u.id; })[0];
  if (!x && admins_().indexOf(u.id) >= 0) { x = { id: u.id, name: tgName_(u), role: 'admin' }; db.users.push(x); }
  if (!x) { x = { id: u.id, name: tgName_(u), role: 'pending', username: u.username || '' }; db.users.push(x); notifyAdminsJoin_(x); }
  if (admins_().indexOf(u.id) >= 0) x.role = 'admin';
  return x;
}
function tgName_(u) { return [u.first_name, u.last_name].filter(String).join(' ') || u.username || ('مستخدم ' + u.id); }

/* ================= الواجهة البرمجية ================= */
function doPost(e) {
  var out;
  try {
    var req = JSON.parse(e.postData.contents);
    var fn = API[req.fn]; if (!fn) throw new Error('طلب غير معروف');
    var u = verify_(req.init);
    out = { result: withLock_(function (db) { var me = me_(db, u); if (me.role === 'pending' && req.fn !== 'boot') throw new Error('طلبك ما زال عند المشرف العام'); return fn.apply(null, [db, me].concat(req.args || [])); }) };
  } catch (err) { out = { error: String(err && err.message || err) }; }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}
function doGet() { return HtmlService.createHtmlOutput('<meta charset="utf-8"><p style="font-family:sans-serif;direction:rtl">خادم «المعايشة التربوية» يعمل. الإصدار ' + VERSION + '</p>'); }

function pub_(s) { var c = JSON.parse(JSON.stringify(s)); delete c._r; return c; }
function canEdit_(me, s) { return me.role === 'admin' || s.mentor === me.id; }
var API = {
  boot: function (db, me) {
    var adm = me.role === 'admin';
    return { me: me, sem: db.sem, groups: db.groups, axes: db.axes,
      users: db.users.filter(function (u) { return adm || u.id === me.id || u.role !== 'pending'; }).map(function (u) { return adm || u.id === me.id ? u : { id: u.id, name: u.name, role: u.role }; }),
      students: db.students.filter(function (s) { return adm || s.mentor === me.id; }).map(pub_),
      notifs: db.notifs.filter(function (n) { return adm || n.to === 'all' || n.to === me.id; }) };
  },
  saveStudent: function (db, me, s) {
    if (!s || !s.id || !s.name) throw new Error('بيانات الطالب ناقصة');
    var i = -1; db.students.forEach(function (x, k) { if (x.id === s.id) i = k; });
    if (i >= 0 && !canEdit_(me, db.students[i])) throw new Error('هذا الطالب ليس في مجموعتك');
    if (me.role !== 'admin') s.mentor = me.id;
    var old = i >= 0 ? db.students[i] : null;
    s._r = old && old._r && old._r.next === s.next ? old._r : { next: s.next };
    if (i >= 0) db.students[i] = s; else db.students.push(s);
    return true;
  },
  delStudent: function (db, me, id) { db.students = db.students.filter(function (x) { if (x.id !== id) return true; if (!canEdit_(me, x)) throw new Error('هذا الطالب ليس في مجموعتك'); return false; }); return true; },
  saveMe: function (db, me, o) { ['name', 'dur', 'av', 'remind'].forEach(function (k) { if (o && o[k] != null) me[k] = o[k]; }); return true; },
  saveAxes: function (db, me, groups, axes) { adm_(me); db.groups = groups; db.axes = axes; return true; },
  saveSem: function (db, me, sem) { adm_(me); db.sem = String(sem || ''); return true; },
  setUser: function (db, me, id, role) {
    adm_(me); var u = db.users.filter(function (x) { return x.id === id; })[0]; if (!u) throw new Error('المستخدم غير موجود');
    if (role === 'removed') { db.users = db.users.filter(function (x) { return x !== u; }); tgSend_(u.id, 'أُوقف حسابك في «المعايشة التربوية».'); }
    else { var was = u.role; u.role = role; if (was === 'pending' && role === 'mentor') tgSend_(u.id, 'تمت الموافقة على دخولك مربيًا في «المعايشة التربوية». افتح التطبيق من الزر.', openKb_()); }
    return true;
  },
  sendNotif: function (db, me, n) {
    adm_(me); n.by = me.name; n.at = new Date().toISOString(); n.read = []; db.notifs.push(n);
    db.users.filter(function (u) { return u.role === 'mentor' && (n.to === 'all' || n.to === u.id); }).forEach(function (u) { tgSend_(u.id, 'تنبيه من ' + me.name + ':\n\n' + n.text, openKb_()); });
    return true;
  },
  readNotifs: function (db, me, ids) { db.notifs.forEach(function (n) { if (ids.indexOf(n.id) >= 0) { n.read = n.read || []; if (n.read.indexOf(me.id) < 0) n.read.push(me.id); } }); return true; }
};
function adm_(me) { if (me.role !== 'admin') throw new Error('هذا للمشرف العام'); }

/* ================= البوت ================= */
function tg_(method, payload) {
  var r = UrlFetchApp.fetch('https://api.telegram.org/bot' + prop_('BOT_TOKEN') + '/' + method, { method: 'post', contentType: 'application/json', payload: JSON.stringify(payload || {}), muteHttpExceptions: true });
  var j = JSON.parse(r.getContentText()); return j.ok ? j.result : null;
}
function openKb_() { return { inline_keyboard: [[{ text: 'افتح المعايشة التربوية', web_app: { url: prop_('SITE_URL') } }]] }; }
function tgSend_(chat, text, kb) { try { return tg_('sendMessage', { chat_id: chat, text: text, reply_markup: kb }); } catch (e) { return null; } }
function notifyAdminsJoin_(u) { admins_().forEach(function (a) { tgSend_(a, 'طلب انضمام جديد إلى «المعايشة التربوية»:\n' + u.name + (u.username ? ' (@' + u.username + ')' : ''), { inline_keyboard: [[{ text: 'وافق: يدخل مربيًا', callback_data: 'ok:' + u.id }, { text: 'ارفض', callback_data: 'no:' + u.id }]] }); }); }
function fmt_(d) { var x = new Date(Utilities.formatDate(d, TZ, "yyyy-MM-dd'T'HH:mm:ss")); var h = x.getHours(), m = x.getMinutes(); return DN[x.getDay()] + ' ' + x.getDate() + ' ' + MN[x.getMonth()] + '، الساعة ' + ((h % 12) || 12) + ':' + (m < 10 ? '0' : '') + m + (h >= 12 ? ' مساءً' : ' صباحًا') + ' بتوقيت مكة المكرمة'; }

function tick() {
  var l = LockService.getScriptLock(); if (!l.tryLock(5000)) return;
  try {
    DBC = null; var db = load_(), dirty = false;
    // الرسائل
    var last = Number(props_().getProperty('LAST_UPDATE') || 0);
    var ups = tg_('getUpdates', { offset: last + 1, timeout: 0, allowed_updates: ['message', 'callback_query'] }) || [];
    ups.forEach(function (up) {
      last = Math.max(last, up.update_id);
      if (up.message && up.message.from) {
        var from = up.message.from, u = db.users.filter(function (x) { return x.id === from.id; })[0];
        if (!u) { u = me_(db, from); dirty = true; }
        if (u.role === 'pending') tgSend_(from.id, 'السلام عليكم ' + tgName_(from) + '،\nوصل طلبك إلى المشرف العام، وستصلك رسالة هنا عند الموافقة.');
        else tgSend_(from.id, 'السلام عليكم ' + u.name + '،\nافتح «المعايشة التربوية» من الزر.', openKb_());
      }
      if (up.callback_query) {
        var cq = up.callback_query, m = String(cq.data || '').match(/^(ok|no):(\d+)$/);
        if (m && admins_().indexOf(cq.from.id) >= 0) {
          var t = db.users.filter(function (x) { return x.id === Number(m[2]); })[0];
          if (t && t.role === 'pending') {
            if (m[1] === 'ok') { t.role = 'mentor'; tgSend_(t.id, 'تمت الموافقة على دخولك مربيًا في «المعايشة التربوية». افتح التطبيق من الزر.', openKb_()); }
            else { db.users = db.users.filter(function (x) { return x !== t; }); tgSend_(t.id, 'نعتذر، لم تتم الموافقة على طلبك.'); }
            dirty = true;
          }
          tg_('answerCallbackQuery', { callback_query_id: cq.id, text: t ? 'تم' : 'سبق التعامل مع هذا الطلب' });
          tg_('editMessageReplyMarkup', { chat_id: cq.message.chat.id, message_id: cq.message.message_id, reply_markup: { inline_keyboard: [] } });
        }
      }
    });
    props_().setProperty('LAST_UPDATE', String(last));
    // التذكيرات
    var now = Date.now();
    db.students.forEach(function (s) {
      if (!s.next) return;
      var mentor = db.users.filter(function (u) { return u.id === s.mentor; })[0]; if (!mentor) return;
      var R = mentor.remind || { day: true, hour: true }, t = new Date(s.next).getTime(), diff = t - now;
      if (!s._r || s._r.next !== s.next) s._r = { next: s.next };
      if (R.day && !s._r.d && diff > 2 * 3600e3 && diff <= 24 * 3600e3) { tgSend_(mentor.id, 'تذكير: لقاؤك الفردي مع ' + s.name + ' غدًا، ' + fmt_(new Date(t)) + '.', openKb_()); s._r.d = 1; dirty = true; }
      if (R.hour && !s._r.h && diff > 0 && diff <= 3600e3) { tgSend_(mentor.id, 'تذكير: بعد أقل من ساعة لقاؤك الفردي مع ' + s.name + '، ' + fmt_(new Date(t)) + '.', openKb_()); s._r.h = 1; dirty = true; }
    });
    if (dirty) store_();
    props_().setProperty('LAST_TICK', new Date().toISOString());
  } finally { l.releaseLock(); }
}

/* ================= التجهيز ================= */
function setup() {
  var p = props_(), log = [];
  prop_('BOT_TOKEN'); prop_('ADMIN_IDS'); prop_('SITE_URL');
  if (!p.getProperty('DATA_FILE')) { var f = DriveApp.createFile('muaysha-data.json', JSON.stringify(defaults_()), 'application/json'); p.setProperty('DATA_FILE', f.getId()); log.push('أُنشئ ملف البيانات: ' + f.getUrl()); }
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'tick') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('tick').timeBased().everyMinutes(1).create(); log.push('أُنشئ مؤقت كل دقيقة: رسائل البوت والتذكيرات.');
  tg_('deleteWebhook', {});
  tg_('setChatMenuButton', { menu_button: { type: 'web_app', text: 'المعايشة', web_app: { url: prop_('SITE_URL') } } }); log.push('ضُبط زر القائمة في البوت.');
  tg_('setMyCommands', { commands: [{ command: 'start', description: 'فتح المعايشة التربوية' }] });
  tg_('setMyDescription', { description: 'المعايشة التربوية: متابعة الطلاب في المجموعات التربوية بلقاءات فردية متراكمة — أكاديمية الجيل الصاعد.' });
  Logger.log(log.join('\n')); return log.join('\n');
}
