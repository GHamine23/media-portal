// اختبار الخادم في Node بمحاكاة خدمات جوجل: node muaysha/test/test_server.js
const fs = require('fs'), vm = require('vm'), crypto = require('crypto'), path = require('path');
const props = { BOT_TOKEN: '123:TEST', ADMIN_IDS: '9', SITE_URL: 'https://script/exec' }; let content = null; const sent = []; let NOW = Date.parse('2026-12-06T07:00:00Z'); // الأحد 10 صباحًا بمكة
const signed = b => Array.from(b).map(x => x > 127 ? x - 256 : x), unsigned = a => Buffer.from(a.map(x => x < 0 ? x + 256 : x));
const RealDate = Date; class FakeDate extends RealDate { constructor(...a) { if (!a.length) super(NOW); else super(...a); } static now() { return NOW; } }
const fmt = (d, tz, f) => { const x = new RealDate(+d + 3 * 3600e3); const p = n => String(n).padStart(2, '0'); const u = x.getUTCDay() || 7; return f.replace('yyyy', x.getUTCFullYear()).replace('MM', p(x.getUTCMonth() + 1)).replace('dd', p(x.getUTCDate())).replace('HH', p(x.getUTCHours())).replace('mm', p(x.getUTCMinutes())).replace(/\bu\b/, u); };
const ctx = {
  Date: FakeDate, JSON, Math, decodeURIComponent, String, Number, Object, Error, Array, encodeURIComponent,
  PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] || null, setProperty: (k, v) => { props[k] = v; } }) },
  Utilities: { newBlob: s => ({ getBytes: () => signed(Buffer.from(s, 'utf8')) }), computeHmacSha256Signature: (v, k) => signed(crypto.createHmac('sha256', unsigned(k)).update(unsigned(v)).digest()), formatDate: fmt, getUuid: () => crypto.randomUUID() },
  DriveApp: { createFile: (n, c) => { content = c; return { getId: () => 'F', getUrl: () => 'u' }; }, getFileById: () => ({ getBlob: () => ({ getDataAsString: () => content }), setContent: c => { content = c; }, getParents: () => ({ next: () => ({}) }), moveTo() {} }) },
  LockService: { getScriptLock: () => ({ waitLock() {}, tryLock: () => true, releaseLock() {} }) },
  ScriptApp: { getProjectTriggers: () => [], newTrigger: () => ({ timeBased: () => ({ everyMinutes: () => ({ create() {} }) }) }), getService: () => ({ getUrl: () => 'https://script/exec' }) },
  UrlFetchApp: { fetch: (url, o) => { const m = url.split('/').pop(); const p = JSON.parse(o.payload); sent.push([m, p]); return { getContentText: () => JSON.stringify({ ok: true, result: m === 'getUpdates' ? UPD.splice(0) : {} }) }; } },
  Logger: { log() {} }, HtmlService: { createHtmlOutput: t => t }, console
};
let UPD = [];
vm.createContext(ctx); vm.runInContext(fs.readFileSync(path.join(__dirname, '../server/Code.gs'), 'utf8'), ctx);
const key = id => ctx.keyFor_(id);
const call = (id, fn, ...args) => JSON.parse(ctx.api(key(id), fn, JSON.stringify(args)));
let ok = 0, bad = 0; const t = (name, c) => { if (c) ok++; else { bad++; console.log('✗', name); } };
ctx.setup();
t('admin boot', call(9, 'boot').result.me.role === 'admin');
t('bad key', !!JSON.parse(ctx.api('9.' + '0'.repeat(32), 'boot', '[]')).error);
t('unknown user', !!call(5, 'boot').error);
const im = call(9, 'importRows', 'mentors', [['المجموعة 1', 'محمد', '@mohd'], ['المجموعة 2', 'خالد', 'khaled']]).result;
t('import mentors', im.added === 2);
const is = call(9, 'importRows', 'students', [['يوسف', '@yusuf', 'المجموعة 1'], ['حمزة', 'hamza', 'المجموعة 1'], ['عمر', '', 'المجموعة 2']]).result;
t('import students', is.added === 3);
t('reimport updates', call(9, 'importRows', 'students', [['يوسف', 'yusuf', 'المجموعة 1']]).result.updated === 1);
// المربي يسجّل من البوت
UPD.push({ update_id: 1, message: { chat: { id: 5, type: 'private' }, from: { id: 5, first_name: 'محمد', username: 'Mohd' }, text: '/start' } });
ctx.tick();
t('join request to admin', sent.some(s => s[0] === 'sendMessage' && s[1].chat_id === 9 && /مسجّل في القائمة/.test(s[1].text)));
t('pending blocked', !!call(5, 'boot').error);
const uid = JSON.parse(content).users.find(u => u.tgId === 5).id;
UPD.push({ update_id: 2, callback_query: { id: 'c', from: { id: 9 }, data: 'ok:' + uid, message: { chat: { id: 9 }, message_id: 1 } } });
ctx.tick();
t('weekly message on approval tick', sent.some(s => s[1].chat_id === 5 && /بداية أسبوع جديد/.test(s[1].text || '') && /@hamza/.test(s[1].text)));
t('approved', call(5, 'boot').result.me.role === 'mentor');
t('mentor link sent', sent.some(s => s[1].chat_id === 5 && s[1].reply_markup && JSON.stringify(s[1].reply_markup).includes('?k=5.')));
const b = call(5, 'boot').result;
t('mentor sees own group only', b.students.length === 2);
const y = b.students.find(s => s.name === 'يوسف');
y.next = new FakeDate(NOW + 30 * 60e3).toISOString();
y.notes.push({ id: 'n1', f: 'salah', at: new FakeDate(NOW).toISOString(), text: 'محافظ', ch: 'محافظ عليها في وقتها' });
y.meets.push({ id: 'm1', at: new FakeDate(NOW).toISOString(), mode: 'مكالمة صوتية', dur: 30, sum: 'طيب' });
const before = sent.length;
t('mentor save', call(5, 'saveStudent', y).result === true);
t('admin got meeting update', sent.slice(before).some(s => s[1].chat_id === 9 && /تم لقاء/.test(s[1].text)));
const om = JSON.parse(content).students.find(s => s.name === 'عمر');
t('other group blocked', !!call(5, 'saveStudent', { ...om, name: 'x' }).error);
t('mentor cannot import', !!call(5, 'importRows', 'students', [['x']]).error);
sent.length = 0; ctx.tick();
t('hour reminder', sent.some(s => s[1].chat_id === 5 && /أقل من ساعة/.test(s[1].text)));
sent.length = 0; ctx.tick();
t('no duplicates', !sent.some(s => s[0] === 'sendMessage'));
NOW += 16 * 86400e3; sent.length = 0; ctx.tick();
t('strong alert after 14 days', sent.some(s => s[1].chat_id === 5 && /تنبيه مهم/.test(s[1].text)));
t('notif', call(9, 'sendNotif', { to: 'all', text: 'مرحبا' }).result && sent.some(s => s[1].chat_id === 5 && /مرحبا/.test(s[1].text || '')));
t('fields save admin only', !!call(5, 'saveFields', [], []).error);
const msg = (id, text) => UPD.push({ update_id: 900 + Math.floor(Math.random() * 1e6), message: { chat: { id, type: 'private' }, from: { id, first_name: 'x' }, text } });
sent.length = 0; msg(5, '/today'); ctx.tick();
t('/today for mentor', sent.some(s => s[1].chat_id === 5 && /أحق طلابك|لقاءاتك اليوم|ليس لك لقاء/.test(s[1].text || '')));
sent.length = 0; msg(5, '/week'); ctx.tick();
t('/week for mentor', sent.some(s => s[1].chat_id === 5 && /حصيلة الأسبوع/.test(s[1].text || '')));
sent.length = 0; msg(9, '/report'); ctx.tick();
t('/report for admin', sent.some(s => s[1].chat_id === 9 && /تقرير المجموعات/.test(s[1].text || '')));
sent.length = 0; msg(5, 'مرحبا'); ctx.tick();
t('help on free text', sent.some(s => s[1].chat_id === 5 && /المساعدة/.test(s[1].text || '')));
const r = call(9, 'importRows', 'roster', [['A@x.com', 'طالب جديد', 'ذكر', 'مصر', '', '01/01/2004', 'طليعة الإحياء'], ['', '', '', '', '', '', '']]).result;
t('roster import', r.added === 1 && JSON.parse(content).students.find(s => s.name === 'طالب جديد').info.email === 'a@x.com');
t('roster reimport updates', call(9, 'importRows', 'roster', [['a@x.com', 'طالب جديد', 'ذكر', 'تركيا', '', '', 'طليعة الإحياء']]).result.updated === 1);
const g1 = JSON.parse(content).groups[0];
const jb = call(9, 'boot').result.groups[0].join;
t('join link in boot', /start=j/.test(jb || '') || jb === '');
const code = ctx.joinCode_(g1.id);
sent.length = 0; UPD.push({ update_id: 5000, message: { chat: { id: 77, type: 'private' }, from: { id: 77, first_name: 'ط', username: 'stud77' }, text: '/start j' + g1.id + '_' + code } }); ctx.tick();
const intro = sent.find(s => s[1].chat_id === 77 && s[1].reply_markup && s[1].reply_markup.inline_keyboard);
t('join shows names', !!intro);
const pick = intro[1].reply_markup.inline_keyboard[0][0].callback_data;
UPD.push({ update_id: 5001, callback_query: { id: 'q', from: { id: 77, username: 'stud77' }, data: pick, message: { chat: { id: 77 }, message_id: 3 } } }); ctx.tick();
const reg = JSON.parse(content).students.find(s => s.tgId === 77);
t('student registered', reg && reg.tg === 'stud77');
t('student not a pending mentor', !JSON.parse(content).users.some(u => u.tgId === 77));
t('bad join code rejected', (() => { sent.length = 0; UPD.push({ update_id: 5002, message: { chat: { id: 78, type: 'private' }, from: { id: 78, first_name: 'x' }, text: '/start j' + g1.id + '_0000000000' } }); ctx.tick(); return sent.some(s => s[1].chat_id === 78 && /غير صالح/.test(s[1].text)); })());
t('saveBot admin', call(9, 'saveBot', { late: 'نص *جديد* {الطالب}' }, { lateDays: 10 }).result === true && JSON.parse(content).cfg.lateDays === 10);
t('mentor cannot saveBot', !!call(5, 'saveBot', {}, {}).error);
t('button text works', (() => { sent.length = 0; msg(5, '📊 حصيلة الأسبوع'); ctx.tick(); return sent.some(s => s[1].chat_id === 5 && /حصيلة الأسبوع/.test(s[1].text) && s[1].parse_mode === 'HTML'); })());
const mkInit = (uid, token = '123:TEST') => { const P = { auth_date: String(Math.floor(NOW / 1000)), query_id: 'Q', user: JSON.stringify({ id: uid, first_name: 'x' }) }; const dcs = Object.keys(P).sort().map(k => k + '=' + P[k]).join('\n'); const sec = crypto.createHmac('sha256', 'WebAppData').update(token).digest(); const h = crypto.createHmac('sha256', sec).update(dcs).digest('hex'); return Object.keys(P).map(k => k + '=' + encodeURIComponent(P[k])).join('&') + '&hash=' + h; };
t('initData login', JSON.parse(ctx.api('tg:' + mkInit(9), 'boot', '[]')).result.me.role === 'admin');
t('forged initData rejected', !!JSON.parse(ctx.api('tg:' + mkInit(9, '999:X'), 'boot', '[]')).error);
t('browser button', (() => { sent.length = 0; msg(5, '💻 فتح في المتصفح'); ctx.tick(); return sent.some(s => s[1].chat_id === 5 && JSON.stringify(s[1].reply_markup).includes('"url"')); })());
props.WEBHOOK = '1';
sent.length = 0; const hu = { update_id: 9e6, message: { chat: { id: 5, type: 'private' }, from: { id: 5, first_name: 'x' }, text: '/week' } };
ctx.doPost({ postData: { contents: JSON.stringify(hu) } }); ctx.doPost({ postData: { contents: JSON.stringify(hu) } });
t('webhook handles once', sent.filter(s => s[1].chat_id === 5 && /حصيلة/.test(s[1].text || '')).length === 1);
sent.length = 0; ctx.tick(); t('tick skips getUpdates in webhook mode', !sent.some(s => s[0] === 'getUpdates'));
console.log(`${ok} نجح، ${bad} فشل`); process.exit(bad ? 1 : 0);
