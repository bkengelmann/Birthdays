// Play-through test: NODE_PATH=<dir with jsdom> node test.js [path/to/index.html]
const { JSDOM, VirtualConsole } = require('jsdom');
const fs = require('fs');
const src = fs.readFileSync(process.argv[2] || __dirname + '/site/index.html', 'utf8');
const html = '<!doctype html><html><head></head><body>' + src.replace(/<link[^>]+fonts[^>]+>/g, '') + '</body></html>';
const vc = new VirtualConsole(); const errors = [];
vc.on('jsdomError', e => { if (!/Not implemented/.test(e.message)) errors.push('jsdomError: ' + e.message); });
vc.on('error', e => errors.push('console.error: ' + e));
const dom = new JSDOM(html, { url: 'https://example.test/', runScripts: 'dangerously', pretendToBeVisual: true, virtualConsole: vc });
const w = dom.window, d = w.document, $ = s => d.querySelector(s), $$ = s => [...d.querySelectorAll(s)];
const click = el => { if (!el) throw new Error('missing element'); el.dispatchEvent(new w.MouseEvent('click', { bubbles: true })); };
let pass = 0, fail = 0; const ok = (c, m) => { if (c) { pass++; console.log('  ok  ', m); } else { fail++; console.log('  FAIL', m); } };
const store = () => JSON.parse(w.localStorage.getItem('birthday-stars-v1') || '{}');
const sel = (el, v) => { el.value = v; el.dispatchEvent(new w.Event('change', { bubbles: true })); };
const BASE = JSON.parse(/const BASE = (\{.*?\});\n/.exec(src)[1]);
const LONG = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const keyL = t => { const [m, dd] = t.split(' '); return String(LONG.indexOf(m) + 1).padStart(2, '0') + '-' + String(dd).padStart(2, '0'); };
const pegUse = () => { const u = $('#pegArt use'); return u ? u.getAttribute('href') : $('#pegArt').textContent; };
const when = () => $('#pWhen').textContent, star = () => $('#pStar').textContent;
const pegIds = ['mop','fez','marsh','ape','mayo','gym','jewel','auger','scepter','octo','orange','deck'];
const dUse = () => { const u = $('#dArt use'); return u ? u.getAttribute('href') : $('#dArt').textContent; };

ok($('h1').textContent === 'Birthday Stars', 'title');
ok(/^Today, \w{3} \d+: /.test($('#today').textContent), 'today line: ' + $('#today').textContent);
ok(!$('.tile') && $('#plaque .mcell') && $('#plaque .dcell') && $('#plaque .dateside'), 'plaque has month peg, day peg and celebrity');
ok(/Deck of cards \+ Tie/.test($('#today').textContent) || !/^Today, Dec 1:/.test($('#today').textContent), 'today line has both pegs');
ok($('#scope').options[0].textContent === 'All dates (366)', 'scope all: ' + $('#scope').options[0].textContent);
ok([...$('#scope').options].some(o => o.textContent === 'April (30)'), 'April has all 30');
// date to scene
ok(/Card 1 of 20/.test($('#answers').textContent) && /0 right/.test($('.prog').textContent), 'scene session of 20 with right counter');
const fk = keyL(when()); ok(!!BASE[fk], 'front shows a date: ' + when());
ok(pegUse() === '?' && dUse() === '?' && star() === '?', 'both pegs and celebrity hidden before reveal');
click($('#bShow'));
ok(star() === BASE[fk].n, 'reveal shows celebrity: ' + star());
ok(pegUse() === '#pg-' + pegIds[+fk.slice(0, 2) - 1] && dUse() === '#dp-' + (+fk.slice(3)), 'month and day peg emblems: ' + pegUse() + ' ' + dUse());
ok($('#dName').textContent.length > 1 && /Day peg · \d+/.test($('#dTag').textContent), 'day peg named: ' + $('#dName').textContent);
ok($('#pegName').textContent.length > 2 && $('#pHook').textContent.startsWith(BASE[fk].h), 'peg name and hook: ' + $('#pegName').textContent + ' / ' + $('#pHook').textContent);
click($('#bGot')); ok(/Card 2 of 20/.test($('#answers').textContent) && /1 right/.test($('.prog').textContent), 'Got it advances and counts');
ok(store().stats[fk].n === 1 && store().stats[fk].ok === 1 && store().stats[fk].ms >= 0, 'stats recorded');
const mk = keyL(when()); click($('#bShow')); click($('#bMiss'));
ok(store().stats[mk].miss === 1 && store().stats[mk].last === 'miss', 'miss recorded');
// pick
click($('#modes button[data-m="pick"]'));
ok([...$('#scope').options].some(o => o.value === 'weak' && /Weak spots \(2\)/.test(o.textContent)), 'weak spots scope appears (one shaky, one missed)');
sel($('#scope'), 'm2');
let pk = keyL(when()); ok(pk.startsWith('03-'), 'pick: March date ' + pk);
ok(pegUse() === '#pg-marsh' && dUse() === '#dp-' + (+pk.slice(3)) && star() === '?', 'pick front shows marshmallow and day peg, celebrity hidden');
ok(/marshmallow and the /.test($('#answers .muted').textContent), 'pick prompt names both pegs: ' + $('#answers .muted').textContent);
const ch = $$('.choices button'); ok(ch.length === 4 && ch.some(b => b.dataset.k === pk), '4 choices incl. right');
click(ch.find(b => b.dataset.k !== pk)); ok($('.choices .wrong') && $('.choices .right') && star() === BASE[pk].n, 'wrong and right marked, celebrity shown'); click($('#bNext'));
// celebrity to date
click($('#modes button[data-m="day"]')); sel($('#scope'), 'm0'); sel($('#len'), '10');
ok(/Card 1 of 10/.test($('#answers').textContent), 'celebrity-to-date session of 10');
ok(pegUse() === '?' && dUse() === '?' && when() === '?', 'date and both pegs hidden');
const nm = star(); const kk = Object.keys(BASE).find(x => x.startsWith('01-') && BASE[x].n === nm);
ok(!!kk, 'shows a January celebrity: ' + nm);
ok($$('.months button').length === 12 && $('.months button svg use'), 'month buttons carry peg emblems');
click($('.months button[data-m="0"]')); ok($$('.days button').length === 31, 'January has 31 days');
click($(`.days button[data-d="${+kk.slice(3)}"]`)); ok(/^Right/.test($('#dayRes').textContent) && pegUse() === '#pg-mop' && dUse() === '#dp-' + (+kk.slice(3)), 'right date recognised, pegs shown');
click($('#bNext'));
click($('.months button[data-m="1"]')); click($('.days button[data-d="29"]'));
ok(/^Right|: the [a-z' -]+ and the [a-z ]+\./.test($('#dayRes').textContent), 'wrong date names the peg: ' + $('#dayRes').textContent);
// month pegs drill
click($('#modes button[data-m="month"]'));
ok(/Card 1 of 43/.test($('#answers').textContent) && $('#scope').options.length === 3, 'peg drill has 43 cards and peg sets');
sel($('#scope'), 'pd'); ok(/Card 1 of 31/.test($('#answers').textContent) && /^The \d+(st|nd|rd|th)$/.test(when()) && dUse() === '?' && $('#plaque').classList.contains('only-d'), 'day peg drill: ' + when());
const dn = parseInt(when().slice(4)); ok($('#answers .muted').textContent.includes(['s/z','t/d','n','m','r','l','j/sh/ch','k/g','f/v','p/b'][dn % 10]), 'Major hint shown');
click($('#bShow')); ok(dUse() === '#dp-' + dn && /^Major: /.test($('#dSub').textContent), 'day peg revealed: ' + $('#dName').textContent + ' / ' + $('#dSub').textContent);
click($('#bGot'));
sel($('#scope'), 'pm');
const mName = when(); ok(LONG.includes(mName) && pegUse() === '?' && $('#plaque').classList.contains('only-m'), 'month card hides peg: ' + mName);
click($('#bShow')); ok($('#pegArt use') && $('#pegName').textContent.length > 2 && /^Sounds like/.test($('#mSub').textContent), 'peg revealed for ' + mName + ': ' + $('#pegName').textContent);
let g = 0; click($('#bMiss')); while ($('#bShow') && g++ < 30) { click($('#bShow')); click($('#bGot')); }
ok(/Session done/.test($('#answers').textContent) && $$('.misses li').length === 1, 'summary lists the missed peg');
ok(/^\d+ of \d+ right$/.test(star()) && when() === 'Done', 'summary score: ' + star());
// calendar
click($('nav button[data-v="cal"]')); ok(!$('#v-cal').hidden, 'calendar view');
click($$('#mtabs button')[2]); ok(/March · Marshmallow/.test($('#mhead').textContent), 'month header shows peg');
ok($$('#dlist .di').length === 31, 'each day row shows its day peg');
ok($$('#dlist .row-d').length === 31 && /Albert Einstein/.test($('#dlist').textContent) && /Wild white hair/.test($('#dlist').textContent), 'day list shows celebrity and hook');
ok($$('#dlist .dot').length === 31 && $$('#v-cal .legend').length === 1, 'status dots and one legend');
click($('.row-d[data-k="03-14"]')); ok(/Marshmallow \+ Deer \+ Albert Einstein/.test($('#editor').textContent) && $('#eDrill'), 'editor shows scene and drill line');
ok($$('#v-cal .legend').length === 1, 'still one legend after rerender');
click($('.row-d[data-k="03-03"]')); ok(/Timberlake/.test($('#eHook').value), 'Biel hook fixed');
click($$('#mtabs button')[3]); click($('.row-d[data-k="04-20"]')); ok($('#eName').value === 'Adolf Hitler' && /Toothbrush mustache/.test($('#eHook').value) && !$('#editor .chips'), 'Apr 20 locked with hook');
$('#eHook').value = 'Toothbrush mustache, side part'; click($('#eSave'));
ok(store().edits['04-20'].h === 'Toothbrush mustache, side part', 'Apr 20 hook edit saved');
click($('.row-d[data-k="04-30"]')); ok(/Kirsten Dunst/.test($('#editor').textContent) && !/Willie/.test($('#editor').textContent), 'Apr 30 is Kirsten Dunst');
click($$('#mtabs button')[4]); ok($$('#dlist .row-d').length === 31 && $$('#dlist .row-d .n').filter(n => n.textContent.trim()).length === 31, 'May has all 31 loaded');
click($('.row-d[data-k="05-15"]')); ok(/Mayo jar \+ Towel \+ L\. Frank Baum/.test($('#editor').textContent), 'May 15 scene: Mayo jar + Towel + L. Frank Baum');
click($('.row-d[data-k="05-31"]')); ok(/Clint Eastwood/.test($('#editor').textContent) && /Make my day/.test($('#eHook').value), 'May 31 Clint Eastwood with hook');
click($$('#mtabs button')[5]); ok($$('#dlist .row-d').length === 30 && $$('#dlist .row-d .n').filter(n => n.textContent.trim()).length === 30, 'June has all 30 loaded');
click($('.row-d[data-k="06-26"]')); ok(/Jungle gym \+ Nacho \+ Nick Offerman/.test($('#editor').textContent) && /Ron Swanson/.test($('#eHook').value), 'June 26 scene: Jungle gym + Nacho + Nick Offerman');
click($$('#mtabs button')[6]); ok($$('#dlist .row-d').length === 31 && $$('#dlist .row-d .n').filter(n => n.textContent.trim()).length === 31, 'July has all 31 loaded');
click($('.row-d[data-k="07-11"]')); ok(/Jewel \+ Teddy bear \+ Lil' Kim/.test($('#editor').textContent) && /VMAs/.test($('#eHook').value), "July 11 scene: Jewel + Teddy bear + Lil' Kim");
click($$('#mtabs button')[7]); ok($$('#dlist .row-d').length === 31 && $$('#dlist .row-d .n').filter(n => n.textContent.trim()).length === 31, 'August has all 31 loaded');
click($('.row-d[data-k="08-12"]')); ok(/Ice auger \+ Dino \+ Cara Delevingne/.test($('#editor').textContent) && /eyebrows/.test($('#eHook').value), 'August 12 scene: Ice auger + Dino + Cara Delevingne');
click($$('#mtabs button')[8]); ok($$('#dlist .row-d').length === 30 && $$('#dlist .row-d .n').filter(n => n.textContent.trim()).length === 30, 'September has all 30 loaded');
click($('.row-d[data-k="09-11"]')); ok(/Scepter \+ Teddy bear \+ Moby/.test($('#editor').textContent) && /keyboard/.test($('#eHook').value), 'September 11 scene: Scepter + Teddy bear + Moby');
click($$('#mtabs button')[9]); ok($$('#dlist .row-d').length === 31 && $$('#dlist .row-d .n').filter(n => n.textContent.trim()).length === 31, 'October has all 31 loaded');
click($('.row-d[data-k="10-06"]')); ok(/Octopus \+ Shoe \+ Brett Gelman/.test($('#editor').textContent) && /Stranger Things/.test($('#eHook').value), 'October 6 scene: Octopus + Shoe + Brett Gelman');
click($$('#mtabs button')[10]); ok($$('#dlist .row-d').length === 30 && $$('#dlist .row-d .n').filter(n => n.textContent.trim()).length === 30, 'November has all 30 loaded');
click($('.row-d[data-k="11-10"]')); ok(/Navel orange \+ Dice \+ Tracy Morgan/.test($('#editor').textContent) && /30 Rock/.test($('#eHook').value), 'November 10 scene: Navel orange + Dice + Tracy Morgan');
click($$('#mtabs button')[11]); ok($$('#dlist .row-d').length === 31 && $$('#dlist .row-d .n').filter(n => n.textContent.trim()).length === 31, 'December has all 31 loaded');
click($('.row-d[data-k="12-10"]')); ok(/Deck of cards \+ Dice \+ Bobby Flay/.test($('#editor').textContent) && /flame/.test($('#eHook').value), 'December 10 scene: Deck of cards + Dice + Bobby Flay');
click($$('#mtabs button')[4]); click($('.row-d[data-k="05-04"]')); $('#eName').value = 'Audrey Hepburn'; $('#eHook').value = 'Cigarette holder'; click($('#eSave'));
ok(/Mayo jar \+ Arrow \+ Audrey Hepburn/.test($('#editor').textContent), 'new May date makes a scene');
// pegs and progress
click($('nav button[data-v="pegs"]'));
ok(/of 366 dates/.test($('#progress').textContent) && /Missed last time/.test($('#progress').textContent), 'progress panel: ' + $('#progress .muted').textContent);
ok($$('#pegs .pegc').length === 12 && $$('#dpegs .pegc').length === 31 && $$('#v-pegs .pegc svg use').length === 43, 'pegs page: 12 month and 31 day pegs, all drawn');
ok(/Major: t\/d \+ r/.test($$('#dpegs .pegc')[13].textContent) && $('#dpeg14').value === 'Deer', 'day 14 is Deer, t/d + r');
ok(/Major: k\/g/.test($$('#dpegs .pegc')[6].textContent) && $('#dpeg7').value === 'Key' && $$('#dpegs .pegc')[6].querySelector('use').getAttribute('href') === '#dp-7', 'day 7 is Key, k/g, with its emblem');
ok(/Major: n \+ k\/g/.test($$('#dpegs .pegc')[26].textContent) && $('#dpeg27').value === 'Nuke' && $$('#dpegs .pegc')[26].querySelector('use').getAttribute('href') === '#dp-27', 'day 27 is Nuke, n + k/g, with its emblem');
const p2 = $('#peg2'); p2.value = 'Leprechaun'; p2.dispatchEvent(new w.Event('change'));
ok(store().mp[2] === 'Leprechaun' && /1 changed by you/.test($('#pegNote').textContent), 'custom peg saved');
const d14 = $('#dpeg14'); d14.value = 'Doghouse'; d14.dispatchEvent(new w.Event('change')); ok(store().dp[14] === 'Doghouse', 'custom day peg saved');
ok($$('#pegs .pegc')[2].querySelector('.em').textContent === 'L' && $$('#dpegs .pegc')[13].querySelector('.em').textContent === 'D', 'custom pegs show their initial');
click($('nav button[data-v="cal"]')); click($$('#mtabs button')[2]); ok(/March · Leprechaun/.test($('#mhead').textContent), 'calendar uses custom peg');
// people
click($('nav button[data-v="people"]'));
$('#pname').value = 'Sarah'; sel($('#pmon'), '2'); sel($('#pday'), '14'); $('#pform').dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true }));
ok(/Sarah \+ Leprechaun \+ Doghouse \+ Albert Einstein: Wild white hair/.test($('#plist').textContent), 'person scene: ' + $('#plist .img').textContent);
click($('#pqStart')); click($('#pqShow')); ok(/March 14/.test($('#pquiz').textContent), 'people quiz reveals date');
click($('#pqGot')); ok(/Done/.test($('#pquiz').textContent), 'people quiz ends');
// backup with stats
click($('nav button[data-v="pegs"]'));
const exp = $('#exp').value; ok(JSON.parse(exp).mp[2] === 'Leprechaun' && JSON.parse(exp).dp[14] === 'Doghouse' && Object.keys(JSON.parse(exp).stats).length >= 2, 'export has pegs and stats');
w.localStorage.clear(); $('#imp').value = exp; click($('#loadImp')); click($('#impYes'));
ok(store().edits['05-04'] && store().people.length === 1 && store().mp[2] === 'Leprechaun' && store().dp[14] === 'Doghouse' && Object.keys(store().stats).length >= 2, 'import restores incl. stats');
$('#imp').value = 'nope'; click($('#loadImp')); ok(/not a backup/.test($('#impMsg').textContent), 'bad import rejected');
click($('#resetStats')); ok($('#resetYes') && Object.keys(store().stats).length >= 2, 'reset asks first');
click($('#resetYes')); ok(Object.keys(store().stats).length === 0 && /Not drilled/.test($('#progress').textContent), 'reset clears drill progress');
// train tab keeps a live session
click($('nav button[data-v="train"]')); click($('#modes button[data-m="scene"]')); click($('#bShow')); click($('#bGot'));
click($('nav button[data-v="cal"]')); click($('nav button[data-v="train"]')); ok(/Card 2 of/.test($('#answers').textContent), 'session survives a tab switch');
ok(/user-scalable=no/.test(src) && /touch-action:manipulation/.test(src), 'zoom fix kept');
// backup: banner, share-sheet save, later, file load, old data, monthly reminder
const tick = () => new Promise(r => setTimeout(r, 20));
const mkDom = preset => new JSDOM(html, { url: 'https://example.test/', runScripts: 'dangerously', pretendToBeVisual: true, virtualConsole: vc,
  beforeParse(win) { if (preset) win.localStorage.setItem('birthday-stars-v1', JSON.stringify(preset)); } });
(async () => {
  ok($('#bkbar').hidden && store().bk && store().bk.sig, 'after loading a backup, no banner and backup marked');
  click($('nav button[data-v="pegs"]'));
  const d5 = $('#dpeg5'); d5.value = 'Oil'; d5.dispatchEvent(new w.Event('change'));
  ok(!$('#bkbar').hidden && /changed celebrities, pegs or people/.test($('#bkbar').textContent) && /changes since then/.test($('#bkLast').textContent), 'change shows the backup banner');
  let shared = null; w.navigator.canShare = o => !!(o && o.files && o.files.length); w.navigator.share = o => { shared = o.files[0]; return Promise.resolve(); };
  click($('#bkNow')); await tick();
  const txt = shared ? await shared.text() : '{}';
  ok(shared && /^birthday-stars-backup-\d{4}-\d\d-\d\d\.json$/.test(shared.name) && JSON.parse(txt).dp[5] === 'Oil', 'Save backup opens the share sheet with a dated .json file: ' + (shared && shared.name));
  ok($('#bkbar').hidden && store().bk.last > Date.now() - 60000 && /Last backup saved/.test($('#bkLast').textContent), 'after saving, banner gone and date shown');
  w.navigator.share = () => Promise.reject(Object.assign(new Error('x'), { name: 'AbortError' }));
  const e5 = $('#dpeg5'); e5.value = 'Ale'; e5.dispatchEvent(new w.Event('change')); const lastBefore = store().bk.last;
  click($('#saveFile')); await tick();
  ok(!$('#bkbar').hidden && store().bk.last === lastBefore, 'cancelled share sheet does not count as a backup');
  click($('#bkLater')); ok($('#bkbar').hidden && store().bk.snooze > Date.now() + 2 * 864e5, 'Later hides the banner for 3 days');
  ok(!('bk' in JSON.parse($('#exp').value)), 'backup file has no reminder bookkeeping');
  // old data from before this update: celebrities kept, banner shows, Day 7 is Key
  const old = { edits: { '03-07': { n: 'Test Star', h: 'Test hook' } }, stats: {}, people: [{ name: 'Erin', m: 2, d: 7 }], mp: Array(12).fill(''), dp: Array(32).fill('') };
  const d2 = mkDom(old), w2 = d2.window, q2 = s => w2.document.querySelector(s);
  ok(!q2('#bkbar').hidden && /changed/.test(q2('#bkbar').textContent), 'old data without a backup gets the banner');
  w2.document.querySelector('nav button[data-v="cal"]').dispatchEvent(new w2.MouseEvent('click', { bubbles: true })); const mar = [...w2.document.querySelectorAll('#mtabs button')][2]; if (mar) mar.dispatchEvent(new w2.MouseEvent('click', { bubbles: true }));
  ok(/Test Star/.test(w2.document.body.textContent) && JSON.parse(w2.localStorage.getItem('birthday-stars-v1')).edits['03-07'].n === 'Test Star', 'your own celebrities survive the update');
  // no share sheet and no file saving: falls back to copy box
  q2('#saveFile').dispatchEvent(new w2.MouseEvent('click', { bubbles: true }));
  ok(q2('#bkMore').open && /Copy the backup below/.test(q2('#impMsg').textContent), 'without file saving it opens the copy box');
  // load a backup file
  const file = new w2.File([txt], 'birthday-stars-backup.json', { type: 'application/json' });
  Object.defineProperty(q2('#bkFile'), 'files', { value: [file], configurable: true });
  q2('#bkFile').dispatchEvent(new w2.Event('change')); await tick();
  ok(q2('#impYes') && /Replace everything here with this backup from \d{4}-/.test(q2('#bkAsk').textContent), 'Load backup file asks before replacing');
  q2('#impYes').dispatchEvent(new w2.MouseEvent('click', { bubbles: true }));
  const s2 = JSON.parse(w2.localStorage.getItem('birthday-stars-v1'));
  ok(s2.dp[5] === 'Oil' && !s2.edits['03-07'] && q2('#bkbar').hidden && /Backup loaded/.test(q2('#impMsg').textContent), 'backup file loaded, banner gone');
  q2('#bkFile').dispatchEvent(new w2.Event('change'));
  Object.defineProperty(q2('#bkFile'), 'files', { value: [new w2.File(['hello'], 'x.json')], configurable: true });
  q2('#bkFile').dispatchEvent(new w2.Event('change')); await tick();
  ok(/not a backup/.test(q2('#impMsg').textContent), 'wrong file rejected');
  // monthly reminder when nothing changed
  const sigOf = o => JSON.stringify([o.edits, o.people, o.mp, o.dp]);
  const mon = { edits: old.edits, stats: {}, people: old.people, mp: old.mp, dp: old.dp };
  mon.bk = { last: Date.now() - 40 * 864e5, sig: sigOf(mon), snooze: 0, since: Date.now() - 90 * 864e5 };
  const d3 = mkDom(mon);
  ok(!d3.window.document.querySelector('#bkbar').hidden && /a month since your last backup/.test(d3.window.document.querySelector('#bkbar').textContent), 'monthly reminder after 30 days');
  mon.bk.last = Date.now() - 5 * 864e5; const d4 = mkDom(mon);
  ok(d4.window.document.querySelector('#bkbar').hidden, 'no reminder when backed up recently');
  const d6 = mkDom(null); ok(d6.window.document.querySelector('#bkbar').hidden, 'fresh install shows no banner');
  console.log(errors.length ? errors.join('\n') : 'no script errors');
  console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail || errors.length ? 1 : 0);
})().catch(e => { console.log('TEST CRASH', e); process.exit(1); });
