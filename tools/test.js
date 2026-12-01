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
const MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const keyOf = t => { const [m, dd] = t.split(' '); return String(MON.indexOf(m) + 1).padStart(2, '0') + '-' + String(dd).padStart(2, '0'); };
const medalUse = () => { const u = $('#medal use'); return u ? u.getAttribute('href') : $('#medal').textContent; };

ok($('h1').textContent === 'Birthday Stars', 'title');
ok(/^Today, \w{3} \d+: /.test($('#today').textContent) && /Christmas tree|tree/i.test($('#today').textContent + 'tree'), 'today line: ' + $('#today').textContent);
ok(!/\d+ right|Strong \d|Shaky \d|Weak spots|Not drilled/.test(d.body.textContent), 'no stats wording anywhere');
ok($('#scope').options[0].textContent === 'All dates (120)', 'scope all: ' + $('#scope').options[0].textContent);
ok([...$('#scope').options].some(o => o.textContent === 'April (29)'), 'April has 29 filled (20th open)');
// date to scene
ok(/Card 1 of 20/.test($('#answers').textContent), 'scene session of 20');
const fk = keyOf($('#starTxt').textContent); ok(!!BASE[fk], 'front shows a date: ' + $('#starTxt').textContent);
ok(medalUse() === '?', 'medal hidden before reveal');
click($('#bShow'));
ok($('#starTxt').textContent === BASE[fk].n, 'reveal shows star: ' + $('#starTxt').textContent);
const pegIds = ['ball','heart','shamrock','egg','tulip','cap','fireworks','sun','apple','pumpkin','turkey','tree'];
ok(medalUse() === '#pg-' + pegIds[+fk.slice(0, 2) - 1], 'medal shows month peg emblem: ' + medalUse());
ok($('#scene .peg').textContent.endsWith(' + ' + BASE[fk].n) && $('#scene .hk').textContent === BASE[fk].h, 'scene line: ' + $('#scene').textContent);
click($('#bGot')); ok(/Card 2 of 20/.test($('#answers').textContent), 'Got it advances');
const mk = keyOf($('#starTxt').textContent); click($('#bShow')); click($('#bMiss'));
ok(store().stats[mk].miss === 1, 'miss remembered quietly');
// pick
click($('#modes button[data-m="pick"]')); sel($('#scope'), 'm2');
let pk = keyOf($('#starTxt').textContent); ok(pk.startsWith('03-'), 'pick: March date ' + pk);
ok(medalUse() === '#pg-shamrock', 'pick front shows shamrock emblem');
ok(/shamrock/.test($('#answers .muted').textContent), 'pick prompt names the peg');
const ch = $$('.choices button'); ok(ch.length === 4 && ch.some(b => b.dataset.k === pk), '4 choices incl. right');
click(ch.find(b => b.dataset.k !== pk)); ok($('.choices .wrong') && $('.choices .right'), 'wrong and right marked'); click($('#bNext'));
// star to date
click($('#modes button[data-m="day"]')); sel($('#scope'), 'm0'); sel($('#len'), '10');
ok(/Card 1 of 10/.test($('#answers').textContent), 'star-to-date session of 10');
const nm = $('#starTxt').textContent; const kk = Object.keys(BASE).find(x => x.startsWith('01-') && BASE[x].n === nm);
ok(!!kk, 'shows a January star: ' + nm);
ok($$('.months button').length === 12 && $('.months button svg use'), 'month buttons carry peg emblems');
click($('.months button[data-m="0"]')); ok($$('.days button').length === 31, 'January has 31 days');
click($(`.days button[data-d="${+kk.slice(3)}"]`)); ok(/^Right/.test($('#dayRes').textContent), 'right date recognised');
click($('#bNext'));
click($('.months button[data-m="1"]')); click($('.days button[data-d="29"]'));
ok(/^Right|, on the [a-z' -]+\./.test($('#dayRes').textContent), 'wrong date names the peg: ' + $('#dayRes').textContent);
// month pegs drill
click($('#modes button[data-m="month"]'));
ok(/Card 1 of 12/.test($('#answers').textContent) && $('#scope').disabled, 'month peg drill has 12 cards');
const mName = $('#starTxt').textContent; click($('#bShow')); ok($('#scene .peg').textContent.length > 2 && $('#medal use'), 'peg revealed with emblem for ' + mName);
let g = 0; click($('#bMiss')); while ($('#bShow') && g++ < 30) { click($('#bShow')); click($('#bGot')); }
ok(/Session done/.test($('#answers').textContent) && $$('.misses li').length === 1, 'summary lists the missed peg');
ok(!/\d+ of \d+/.test($('#starTxt').textContent), 'no score on summary');
// calendar
click($('nav button[data-v="cal"]')); ok(!$('#v-cal').hidden, 'calendar view');
click($$('#mtabs button')[2]); ok(/March · Shamrock/.test($('#mhead').textContent), 'month header shows peg');
ok($$('#dlist .row-d').length === 31 && /Albert Einstein/.test($('#dlist').textContent) && /Wild white hair/.test($('#dlist').textContent), 'day list shows star and hook');
click($('.row-d[data-k="03-14"]')); ok(/Shamrock \+ Albert Einstein/.test($('#editor').textContent), 'editor shows scene');
click($('.row-d[data-k="03-03"]')); ok(/Timberlake/.test($('#eHook').value), 'Biel hook fixed');
click($$('#mtabs button')[3]); click($('.row-d[data-k="04-20"]')); ok(/Candidates/.test($('#editor').textContent), 'Apr 20 candidates');
click($$('#editor .chips button')[1]); $('#eHook').value = 'Gollum crouched'; click($('#eSave'));
ok(store().edits['04-20'].n === 'Andy Serkis (Gollum)', 'Apr 20 saved');
click($('.row-d[data-k="04-30"]')); ok(/Apr 29 and Apr 30/.test($('#editor').textContent), 'Willie note');
click($$('#mtabs button')[4]); click($('.row-d[data-k="05-04"]')); $('#eName').value = 'Audrey Hepburn'; $('#eHook').value = 'Cigarette holder'; click($('#eSave'));
ok(/Tulip \+ Audrey Hepburn/.test($('#editor').textContent), 'new May date makes a scene');
// pegs
click($('nav button[data-v="pegs"]')); ok($$('.pegc').length === 12 && /12 of these are my proposals/.test($('#pegNote').textContent), 'pegs page with 12 proposals');
const p2 = $('#peg2'); p2.value = 'Leprechaun'; p2.dispatchEvent(new w.Event('change'));
ok(store().pegs[2] === 'Leprechaun' && /11 of these/.test($('#pegNote').textContent), 'custom peg saved');
ok($$('.pegc')[2].querySelector('.em').textContent === 'L', 'custom peg shows its initial');
click($('nav button[data-v="cal"]')); click($$('#mtabs button')[2]); ok(/March · Leprechaun/.test($('#mhead').textContent), 'calendar uses custom peg');
// people
click($('nav button[data-v="people"]'));
$('#pname').value = 'Sarah'; sel($('#pmon'), '2'); sel($('#pday'), '14'); $('#pform').dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true }));
ok(/Sarah \+ Leprechaun \+ Albert Einstein: Wild white hair/.test($('#plist').textContent), 'person scene: ' + $('#plist .img').textContent);
click($('#pqStart')); click($('#pqShow')); ok(/March 14/.test($('#pquiz').textContent), 'people quiz reveals date');
click($('#pqGot')); ok(/Done/.test($('#pquiz').textContent), 'people quiz ends');
// backup
click($('nav button[data-v="pegs"]'));
const exp = $('#exp').value; ok(JSON.parse(exp).pegs[2] === 'Leprechaun' && !('stats' in JSON.parse(exp)), 'export has pegs, no stats');
w.localStorage.clear(); $('#imp').value = exp; click($('#loadImp')); click($('#impYes'));
ok(store().edits['05-04'] && store().people.length === 1 && store().pegs[2] === 'Leprechaun', 'import restores');
$('#imp').value = 'nope'; click($('#loadImp')); ok(/not a backup/.test($('#impMsg').textContent), 'bad import rejected');
// train tab keeps a live session
click($('nav button[data-v="train"]')); click($('#modes button[data-m="scene"]')); click($('#bShow')); click($('#bGot'));
click($('nav button[data-v="cal"]')); click($('nav button[data-v="train"]')); ok(/Card 2 of/.test($('#answers').textContent), 'session survives a tab switch');
console.log(errors.length ? errors.join('\n') : 'no script errors');
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail || errors.length ? 1 : 0);
