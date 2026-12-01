// Play-through test: NODE_PATH=<dir with jsdom> node test.js
const { JSDOM, VirtualConsole } = require('jsdom');
const fs = require('fs');
const src = fs.readFileSync(__dirname + '/site/index.html', 'utf8');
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
const keyOf = t => { const [m, dd] = t.split(' '); return String(['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'].indexOf(m) + 1).padStart(2, '0') + '-' + String(dd).padStart(2, '0'); };

ok($('h1').textContent === 'Birthday Stars', 'title');
ok(/^Today, \w{3} \d+: /.test($('#today').textContent), 'today line: ' + $('#today').textContent);
ok($('#scope').options[0].textContent === 'All dates (120)', 'scope all: ' + $('#scope').options[0].textContent);
ok([...$('#scope').options].some(o => o.textContent === 'April (29)'), 'April has 29 filled (20th open)');
ok(/Card 1 of 20/.test($('#answers').textContent), 'session of 20 starts');
ok(/^[A-Z][a-z]{2} \d+$/.test($('#starTxt').textContent), 'flash front shows date: ' + $('#starTxt').textContent);
const fk = keyOf($('#starTxt').textContent);
click($('#bShow'));
ok($('#starTxt').textContent === BASE[fk].n, 'reveal shows right star: ' + $('#starTxt').textContent);
ok($('#hook').textContent.startsWith(BASE[fk].h), 'hook shown: ' + $('#hook').textContent);
click($('#bGot'));
ok(/Card 2 of 20/.test($('#answers').textContent), 'Got it advances');
ok(store().stats[fk].last === 'ok', 'got it saved');
const mk = keyOf($('#starTxt').textContent); click($('#bShow')); click($('#bMiss'));
ok(store().stats[mk].last === 'miss', 'miss saved');
// pick mode, April only
click($('#modes button[data-m="pick"]')); sel($('#scope'), 'm3');
ok(/Card 1 of 20/.test($('#answers').textContent), 'pick session restarts');
let pk = keyOf($('#starTxt').textContent); ok(pk.startsWith('04-'), 'pick front is April ' + pk);
const ch = $$('.choices button'); ok(ch.length === 4, '4 choices');
ok(ch.some(b => b.dataset.k === pk), 'right answer among choices'); ok(ch.every(b => b.dataset.k.startsWith('04-')), 'distractors from April');
const right = ch.find(b => b.dataset.k === pk); click(right); ok(right.classList.contains('right'), 'right marked');
ok($('#starTxt').textContent === BASE[pk].n, 'star shows answer'); click($('#bNext'));
ok(/Card 2 of 20/.test($('#answers').textContent), 'next after pick');
pk = keyOf($('#starTxt').textContent); const wrong = $$('.choices button').find(b => b.dataset.k !== pk);
click(wrong); ok(wrong.classList.contains('wrong'), 'wrong marked'); ok(store().stats[pk].last === 'miss', 'wrong pick saved as miss'); click($('#bNext'));
// day mode
click($('#modes button[data-m="day"]')); sel($('#scope'), 'm0'); sel($('#len'), '10');
ok(/Card 1 of 10/.test($('#answers').textContent), 'day session of 10');
const nm = $('#starTxt').textContent; const kk = Object.keys(BASE).find(x => x.startsWith('01-') && BASE[x].n === nm);
ok(!!kk, 'day card shows a January name: ' + nm);
click($('.months button[data-m="0"]')); ok($$('.days button').length === 31, 'January has 31 day buttons');
click($(`.days button[data-d="${+kk.slice(3)}"]`)); ok(/^Right/.test($('#dayRes').textContent), 'correct day recognised');
click($('#bNext'));
click($('.months button[data-m="1"]')); ok($$('.days button').length === 29, 'February has 29');
click($('.days button[data-d="29"]')); ok(/You picked Feb 29/.test($('#dayRes').textContent) || /^Right/.test($('#dayRes').textContent), 'wrong day explained: ' + $('#dayRes').textContent);
// finish a short flash session to see summary
click($('#modes button[data-m="flash"]'));
let g = 0; while ($('#bShow') && g++ < 40) { click($('#bShow')); click(g % 3 ? $('#bGot') : $('#bMiss')); }
ok(/Session done/.test($('#answers').textContent), 'summary shown after ' + g + ' cards (misses come back once)');
ok(g > 10, 'missed cards were requeued');
ok($('#bDrill'), 'drill misses offered'); click($('#bDrill')); ok(/Card 1 of/.test($('#answers').textContent), 'drill misses starts');
// mix mode runs
click($('#modes button[data-m="mix"]')); sel($('#scope'), 'all');
ok(/Card 1 of 10/.test($('#answers').textContent), 'mix starts');
// calendar
click($('nav button[data-v="cal"]')); ok(!$('#v-cal').hidden && $('#v-train').hidden, 'calendar view');
click($$('#mtabs button')[3]); const c20 = $('.cell[data-k="04-20"]'); ok(c20 && c20.classList.contains('open'), 'Apr 20 shown open');
click(c20); ok(/Candidates/.test($('#editor').textContent), 'candidates offered');
click($$('#editor .chips button')[1]); ok($('#eName').value === 'Andy Serkis (Gollum)', 'chip fills name');
$('#eHook').value = 'Gollum crouched, "my precious"'; click($('#eSave'));
ok(store().edits['04-20'].n === 'Andy Serkis (Gollum)', 'Apr 20 saved'); ok(!$('.cell[data-k="04-20"]').classList.contains('empty'), 'cell filled');
click($$('#mtabs button')[4]); click($('.cell[data-k="05-04"]')); $('#eName').value = 'Audrey Hepburn'; $('#eHook').value = 'Long cigarette holder'; click($('#eSave'));
ok(store().edits['05-04'].n === 'Audrey Hepburn', 'May date added');
click($$('#mtabs button')[2]); click($('.cell[data-k="03-03"]')); ok(/Timberlake/.test($('#eHook').value), 'Biel hook fixed');
click($$('#mtabs button')[3]); click($('.cell[data-k="04-30"]')); ok(/Apr 29 and Apr 30/.test($('#editor').textContent), 'Willie note');
click($('#eClear')); ok(store().edits['04-30'] === null, 'clear works'); click($('.cell[data-k="04-30"]'));
click([...$$('#editor button')].find(b => /Restore/.test(b.textContent))); ok(!('04-30' in store().edits), 'restore works');
click($('nav button[data-v="train"]')); ok($('#scope').options[0].textContent === 'All dates (122)', 'scope counts new dates: ' + $('#scope').options[0].textContent);
// people
click($('nav button[data-v="people"]'));
$('#pname').value = 'Sarah'; sel($('#pmon'), '2'); sel($('#pday'), '14'); $('#pform').dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true }));
ok(/Sarah \+ March peg \+ Albert Einstein/.test($('#plist').textContent), 'scene: ' + $('#plist .img').textContent);
click($('#pqStart')); click($('#pqShow')); ok(/Mar 14/.test($('#pquiz').textContent), 'people quiz reveals');
click($('#pqGot')); ok(/1 of 1 right/.test($('#pquiz').textContent), 'people quiz score');
// more
click($('nav button[data-v="more"]'));
const p2 = $('#peg2'); p2.value = 'Shamrock tree'; p2.dispatchEvent(new w.Event('change'));
ok(store().pegs[2] === 'Shamrock tree', 'peg saved');
ok(/122 of 366/.test($('#stats').textContent), 'progress count');
const exp = $('#exp').value; ok(JSON.parse(exp).app === 'birthday-stars', 'export json');
click($('#rst')); click($('#rstYes')); ok(Object.keys(store().stats).length === 0, 'reset stats');
w.localStorage.clear(); $('#imp').value = exp; click($('#loadImp')); click($('#impYes'));
ok(store().edits['05-04'] && store().people.length === 1 && store().pegs[2] === 'Shamrock tree', 'import restores');
$('#imp').value = 'nope'; click($('#loadImp')); ok(/not a backup/.test($('#impMsg').textContent), 'bad import rejected');
click($('nav button[data-v="people"]')); ok(/Sarah \+ Shamrock tree \+ Albert Einstein/.test($('#plist').textContent), 'peg used in scene');
console.log(errors.length ? errors.join('\n') : 'no script errors');
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail || errors.length ? 1 : 0);
