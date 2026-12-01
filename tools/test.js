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
ok($('#scope').options[0].textContent === 'All dates (244)', 'scope all: ' + $('#scope').options[0].textContent);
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
click($('.row-d[data-k="04-30"]')); ok(/Apr 29 and Apr 30/.test($('#editor').textContent), 'Willie note');
click($$('#mtabs button')[4]); ok($$('#dlist .row-d').length === 31 && $$('#dlist .row-d .n').filter(n => n.textContent.trim()).length === 31, 'May has all 31 loaded');
click($('.row-d[data-k="05-15"]')); ok(/Mayo jar \+ Towel \+ L\. Frank Baum/.test($('#editor').textContent), 'May 15 scene: Mayo jar + Towel + L. Frank Baum');
click($('.row-d[data-k="05-31"]')); ok(/Clint Eastwood/.test($('#editor').textContent) && /Make my day/.test($('#eHook').value), 'May 31 Clint Eastwood with hook');
click($$('#mtabs button')[5]); ok($$('#dlist .row-d').length === 30 && $$('#dlist .row-d .n').filter(n => n.textContent.trim()).length === 30, 'June has all 30 loaded');
click($('.row-d[data-k="06-26"]')); ok(/Jungle gym \+ Nacho \+ Nick Offerman/.test($('#editor').textContent) && /Ron Swanson/.test($('#eHook').value), 'June 26 scene: Jungle gym + Nacho + Nick Offerman');
click($$('#mtabs button')[6]); ok($$('#dlist .row-d').length === 31 && $$('#dlist .row-d .n').filter(n => n.textContent.trim()).length === 31, 'July has all 31 loaded');
click($('.row-d[data-k="07-11"]')); ok(/Jewel \+ Teddy bear \+ Lil' Kim/.test($('#editor').textContent) && /VMAs/.test($('#eHook').value), "July 11 scene: Jewel + Teddy bear + Lil' Kim");
click($$('#mtabs button')[7]); ok($$('#dlist .row-d').length === 31 && $$('#dlist .row-d .n').filter(n => n.textContent.trim()).length === 31, 'August has all 31 loaded');
click($('.row-d[data-k="08-12"]')); ok(/Ice auger \+ Dino \+ Cara Delevingne/.test($('#editor').textContent) && /eyebrows/.test($('#eHook').value), 'August 12 scene: Ice auger + Dino + Cara Delevingne');
click($$('#mtabs button')[4]); click($('.row-d[data-k="05-04"]')); $('#eName').value = 'Audrey Hepburn'; $('#eHook').value = 'Cigarette holder'; click($('#eSave'));
ok(/Mayo jar \+ Arrow \+ Audrey Hepburn/.test($('#editor').textContent), 'new May date makes a scene');
// pegs and progress
click($('nav button[data-v="pegs"]'));
ok(/of 366 dates/.test($('#progress').textContent) && /Missed last time/.test($('#progress').textContent), 'progress panel: ' + $('#progress .muted').textContent);
ok($$('#pegs .pegc').length === 12 && $$('#dpegs .pegc').length === 31 && $$('#v-pegs .pegc svg use').length === 43, 'pegs page: 12 month and 31 day pegs, all drawn');
ok(/Major: t\/d \+ r/.test($$('#dpegs .pegc')[13].textContent) && $('#dpeg14').value === 'Deer', 'day 14 is Deer, t/d + r');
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
console.log(errors.length ? errors.join('\n') : 'no script errors');
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail || errors.length ? 1 : 0);
