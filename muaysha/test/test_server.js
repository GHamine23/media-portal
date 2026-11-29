// اختبار الخادم في Node بمحاكاة خدمات جوجل: node muaysha/test/test_server.js
const fs = require('fs'), vm = require('vm'), crypto = require('crypto'), path = require('path');
const TOKEN = '123:TEST', props = { BOT_TOKEN: TOKEN, ADMIN_IDS: '9', SITE_URL: 'https://x/muaysha/' }; let content = null; const sent = [];
const signed = b => Array.from(b).map(x => x > 127 ? x - 256 : x), unsigned = a => Buffer.from(a.map(x => x < 0 ? x + 256 : x));
const ctx = {
  PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] || null, setProperty: (k, v) => { props[k] = v; } }) },
  Utilities: { newBlob: s => ({ getBytes: () => signed(Buffer.from(s, 'utf8')) }), computeHmacSha256Signature: (v, k) => signed(crypto.createHmac('sha256', unsigned(k)).update(unsigned(v)).digest()), formatDate: d => d.toISOString().slice(0, 19) },
  DriveApp: { createFile: (n, c) => { content = c; return { getId: () => 'F', getUrl: () => 'u' }; }, getFileById: () => ({ getBlob: () => ({ getDataAsString: () => content }), setContent: c => { content = c; } }) },
  LockService: { getScriptLock: () => ({ waitLock() {}, tryLock: () => true, releaseLock() {} }) },
  ContentService: { createTextOutput: t => ({ setMimeType: () => t }), MimeType: { JSON: 1 } },
  HtmlService: { createHtmlOutput: t => t },
  ScriptApp: { getProjectTriggers: () => [], newTrigger: () => ({ timeBased: () => ({ everyMinutes: () => ({ create() {} }) }) }) },
  UrlFetchApp: { fetch: (url, o) => { const m = url.split('/').pop(); const p = JSON.parse(o.payload); sent.push([m, p]); return { getContentText: () => JSON.stringify({ ok: true, result: m === 'getUpdates' ? [] : {} }) }; } },
  Logger: { log() {} }, console
};
vm.createContext(ctx); vm.runInContext(fs.readFileSync(path.join(__dirname, '../server/Code.gs'), 'utf8'), ctx);
const init = user => { const d = { auth_date: String(Math.floor(Date.now() / 1000)), query_id: 'q', user: JSON.stringify(user) }; const dcs = Object.keys(d).sort().map(k => k + '=' + d[k]).join('\n'); const sec = crypto.createHmac('sha256', 'WebAppData').update(TOKEN).digest(); const hash = crypto.createHmac('sha256', sec).update(dcs).digest('hex'); return Object.entries({ ...d, hash }).map(([k, v]) => k + '=' + encodeURIComponent(v)).join('&'); };
const call = (user, fn, ...args) => JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify({ fn, args, init: init(user) }) } }));
let ok = 0, bad = 0; const t = (name, c) => { if (c) ok++; else { bad++; console.log('✗', name); } };
ctx.setup();
const A = { id: 9, first_name: 'المشرف' }, M = { id: 5, first_name: 'محمد' }, X = { id: 6, first_name: 'خالد' };
t('admin boot', call(A, 'boot').result.me.role === 'admin');
t('new user pending', call(M, 'boot').result.me.role === 'pending');
t('pending cannot save', !!call(M, 'saveStudent', { id: 's1', name: 'يوسف', notes: [], meets: [] }).error);
t('join notified admin', sent.some(s => s[0] === 'sendMessage' && s[1].chat_id === 9));
t('approve', call(A, 'setUser', 5, 'mentor').result === true);
call(A, 'setUser', 6, 'mentor'); call(X, 'boot'); call(A, 'setUser', 6, 'mentor');
t('mentor save', call(M, 'saveStudent', { id: 's1', name: 'يوسف', notes: [{ id: 'n', ax: 'quran', at: new Date().toISOString(), text: 'x' }], meets: [], next: new Date(Date.now() + 30 * 60e3).toISOString() }).result === true);
t('mentor sees own', call(M, 'boot').result.students.length === 1);
t('other mentor blind', call(X, 'boot').result.students.length === 0);
t('other cannot edit', !!call(X, 'saveStudent', { id: 's1', name: 'هجوم', notes: [], meets: [] }).error);
t('admin sees all', call(A, 'boot').result.students.length === 1);
t('mentor not admin', !!call(M, 'saveSem', 'x').error);
t('bad hash', !!JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify({ fn: 'boot', init: init(M).replace(/hash=[0-9a-f]/, 'hash=0') }) } })).error);
const before = sent.length; ctx.tick(); t('hour reminder', sent.slice(before).some(s => s[0] === 'sendMessage' && s[1].chat_id === 5 && /أقل من ساعة/.test(s[1].text)));
const b2 = sent.length; ctx.tick(); t('no duplicate reminder', !sent.slice(b2).some(s => s[0] === 'sendMessage'));
t('notif', call(A, 'sendNotif', { id: 't1', to: 'all', text: 'مرحبا' }).result && sent.some(s => s[1].chat_id === 5 && /مرحبا/.test(s[1].text || '')));
t('del', call(M, 'delStudent', 's1').result && call(M, 'boot').result.students.length === 0);
console.log(`${ok} نجح، ${bad} فشل`); process.exit(bad ? 1 : 0);
