// Экраны и кнопки. Расчёты лежат в calc.js, рисует мир world/world.js или flat.js.
import { SECTORS, ORGS, SEARCH, YOUTH_CENTER } from './data.js';
import { month, flatGoal, monthsToFlat, saved, verdict, visitDays, nextStep, summary } from './calc.js';
import { letter, reminder, dateText } from './letter.js';
import { TEXT, plural } from './text.js';
import { PATHS, PATHS_DATE, heights, onHand } from './paths.js';
import { FIRST, adsCount, firstGross } from './first.js';
import { PEOPLE, stories } from './people.js';
import { PLACES, STUDY } from './study.js';
import { ASK, ready, report } from './check.js';
import { Flat } from './flat.js';

const $ = id => document.getElementById(id);
const CITY = ['koks', 'ast'], PARTS = ['rent', 'living', 'left'], LAST = 60, SHOW_SECONDS = 12; // LAST: 60 месяцев, это пять лет
const load = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };
const save = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* память телефона закрыта: сайт работает без сохранения */ } };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

const state = {
  lang: load('lang', 'ru'), mode: 'map', place: Math.max(0, SECTORS.findIndex(s => s.id === load('sector', 'build'))),
  pay: 'first', gross: {}, housing: { koks: 'shared', ast: 'shared' }, time: 0, playing: false, months: null, flat: null, intro: 1,
  visit: 0, org: 'search', kind: 'day', doubt: 'grow', grade: 9, letterLang: load('lang', 'ru'), requests: load('requests', []), lite: load('lite', false),
  run: 0, guess: null, // run: который раз подряд смотрим эту работу. Угадать просим только в первый
};
const visits = visitDays(new Date());
const sector = () => SECTORS[state.place];
const t = key => TEXT[state.lang][key];
const money = n => `${Math.round(n).toLocaleString('ru-RU')}\u00a0₸`;
let world = null, climb = 0;

// --- Экраны ---
const PANELS = { intro: 'p-intro', map: 'p-map', pick: 'p-pick', years: 'p-years', grow: 'p-grow', letter: 'p-letter', mine: 'p-mine', details: 'p-details', people: 'p-people', study: 'p-study', check: 'p-check' };
// Кнопка «назад» телефона возвращает на экран назад, а не выкидывает с сайта.
// Число: насколько глубоко экран от карты. PARENT: куда с него возвращаться.
const DEPTH = { check: 0, intro: 0, map: 0, pick: 1, mine: 1, years: 1, grow: 2, details: 2, letter: 3, study: 3, people: 3 };
const PARENT = { pick: 'map', mine: 'map', years: 'map', grow: 'years', details: 'years', letter: 'grow', study: 'grow', people: 'grow' };
function goBack(to) {
  if (!state.months) to = 'map';
  if (to === 'grow') return showGrow();
  if (to === 'years') drawYears();
  show(to); drawPins();
}
addEventListener('popstate', e => {
  const depth = e.state?.depth ?? 0; let to = state.mode;
  while (DEPTH[to] > depth) to = PARENT[to];
  if (to !== state.mode) goBack(to);
});
function show(mode) {
  const depth = history.state?.depth ?? 0;
  if (DEPTH[mode] > depth) history.pushState({ depth: DEPTH[mode] }, ''); else if (DEPTH[mode] < depth) history.go(DEPTH[mode] - depth);
  state.mode = document.body.dataset.mode = mode;
  for (const [key, id] of Object.entries(PANELS)) $(id).hidden = key !== mode;
  $('views').hidden = mode !== 'years'; clearInterval(climb);
  if (mode !== 'years') state.playing = false;
  syncWorld();
}
// Мир сдвигается, чтобы панель не закрывала героя.
function syncWorld() {
  const wide = innerWidth >= 800, panel = $(PANELS[state.mode]), sheet = panel.classList.contains('sheet');
  const bottom = sheet ? (wide ? 0 : innerHeight * 0.7) : state.mode === 'years' && innerWidth >= 900 && innerWidth > innerHeight ? 0 : innerHeight - panel.getBoundingClientRect().top + 8;
  document.documentElement.style.setProperty('--pad', `${bottom}px`);
  world?.setMode(state.mode === 'intro' ? 'map' : ['map', 'years', 'grow'].includes(state.mode) ? state.mode : 'letter', { bottom, right: sheet && wide ? 490 : 0 });
}

// --- Знакомство: четыре шага при первом входе, потом по кнопке «Бір күн» ---
const INTRO = 4;
function drawIntro() {
  $('intro-title').textContent = t(`intro${state.intro}`); $('intro-text').textContent = t(`introText${state.intro}`);
  $('intro-next').textContent = t(state.intro < INTRO ? 'more' : 'begin'); $('skip').style.visibility = state.intro < INTRO ? '' : 'hidden';
  $('dots').replaceChildren(...Array.from({ length: INTRO }, (_, i) => { const dot = document.createElement('i'); dot.className = i < state.intro ? 'on' : ''; return dot; }));
}
function openIntro() { state.intro = 1; drawIntro(); show('intro'); drawPins(); }
function nextIntro() {
  if (state.intro === INTRO) return closeIntro();
  state.intro++; drawIntro(); syncWorld(); world?.goTo((state.place + state.intro - 1) % SECTORS.length); // заодно показываем город
}
function closeIntro() { save('intro', true); world?.goTo(state.place); show('map'); drawPins(); }

// --- Город: выбор места ---
const orgName = () => ORGS.find(o => o.sector === sector().id)?.[state.lang] ?? t('koks');
function setPlace(i) {
  state.place = (i + SECTORS.length) % SECTORS.length;
  setPay('first'); state.months = null; state.run = 0; state.guess = null;
  save('sector', sector().id);
  drawName();
  world?.goTo(state.place); drawPins(); drawOrgs();
}
function drawName() {
  const name = sector()[state.lang];
  $('sector-name').textContent = name; $('org-name').textContent = orgName(); $('sector').setAttribute('aria-label', `${name}. ${t('choose')}`);
}
// Плитки со снимками зданий из нашего 3D-города. Картинки грузятся, только когда список открыли.
function openPick() {
  $('tiles').replaceChildren(...SECTORS.map((s, i) => {
    const b = document.createElement('button'), img = new Image(120, 100); img.src = `img/${s.id}.webp`; img.alt = '';
    b.append(img, s[state.lang]); b.setAttribute('aria-pressed', i === state.place);
    b.onclick = () => { show('map'); setPlace(i); $('sector').focus({ preventScroll: true }); }; return b;
  }));
  show('pick'); drawPins(); $('p-pick').scrollTop = 0; $('tiles').children[state.place].focus({ preventScroll: true });
}
function drawPins() {
  if (state.mode === 'grow') {
    $('pins').replaceChildren(...PATHS[sector().id].map((s, i) => { const el = document.createElement('span'); el.textContent = `${Math.round(onHand(s) / 1000)} ${t('thousand')}`; el.className = i === state.step ? 'on' : ''; return el; }));
    return;
  }
  $('pins').replaceChildren(...SECTORS.map((s, i) => { const el = document.createElement('span'); el.textContent = s[state.lang]; el.className = i === state.place ? 'on' : ''; el.hidden = true; return el; }));
}
// Подписи следуют за зданиями. Если две налезают друг на друга, остаётся главная.
function movePins() {
  const taken = [], pins = [...$('pins').children].map((el, i) => ({ el, i, at: state.mode === 'map' || state.mode === 'grow' ? world?.project(i) : null }));
  const main = state.mode === 'grow' ? state.step : state.place;
  pins.sort((a, b) => (b.i === main) - (a.i === main));
  for (const { el, at } of pins) {
    el.hidden = !at; if (!at) continue;
    const half = el.offsetWidth / 2, x = at.x, y = Math.max(80, at.y - 20);
    el.hidden = x - half < 4 || x + half > innerWidth - 4 || taken.some(o => Math.abs(o.x - x) < o.half + half + 5 && Math.abs(o.y - y) < 34);
    if (!el.hidden) { taken.push({ x, y, half }); el.style.transform = `translate(${x - half}px,${y - 15}px)`; }
  }
}

// --- Пять лет в двух городах: когда накопишь на первый взнос ---
// 'first': зарплата в начале пути, 'avg': средняя по сфере, 'own': школьник вписал свою.
// Если для новичка сравнить не с чем, остаётся средняя, и сайт об этом пишет.
function setPay(pay) {
  const s = sector(), job = FIRST[s.id];
  state.pay = pay === 'first' && !job ? 'avg' : pay;
  if (state.pay === 'first') state.gross = { koks: firstGross(job.koks), ast: firstGross(job.ast) };
  if (state.pay === 'avg') state.gross = { koks: s.koks, ast: s.ast };
}
function drawPay() {
  const job = FIRST[sector().id], net = c => Math.round(state.months[c].net / 1000);
  const what = { first: () => `${job[state.lang]}, ${t(`exp${job.exp}`).toLowerCase()}`, avg: () => t(job ? 'payAvg' : 'payNone'), own: () => t('payOwn') }[state.pay]();
  $('pay-note').textContent = `${what}. ${t(state.pay === 'first' ? 'aboutNet' : 'net')}: ${t('koks')} ${net('koks')}, ${t('ast')} ${net('ast')} ${t('thousand')}`;
  $('pay').setAttribute('aria-label', t('payPick'));
  $('pay').replaceChildren(...['first', 'avg', 'own'].filter(k => job || k !== 'first').map(k => {
    const b = document.createElement('button'); b.textContent = t(`pay-${k}`); b.setAttribute('aria-pressed', k === state.pay);
    b.onclick = () => { if (k === 'own') return openOwn(); setPay(k); startYears(); }; return b;
  }));
}
// Работы нет в списке? Можно вписать любую зарплату для двух городов.
function openOwn() { drawDetails(); show('details'); $('g-koks').scrollIntoView({ block: 'center' }); $('g-koks').focus({ preventScroll: true }); $('g-koks').select(); }
function startYears() {
  state.months = Object.fromEntries(CITY.map(c => [c, month(c, state.gross[c], state.housing[c])]));
  state.flat = Object.fromEntries(CITY.map(c => { const goal = flatGoal(c), { left } = state.months[c]; return [c, { goal, left, need: monthsToFlat(left, goal) }]; }));
  state.time = 0; $('result').hidden = true; state.run++; drawGuess();
  drawPay(); drawYears(); show('years');
  if (state.run > 1) playYears(); // в первый раз сначала спрашиваем догадку: бегущие проценты подсказали бы ответ
}
function playYears() {
  if (calm) { state.time = LAST; drawYears(); endYears(); } else state.playing = true;
}
// Сначала школьник угадывает, потом идёт показ. В конце видно, совпало ли с расчётом.
const GUESS = { koks: 'koks', ast: 'ast', same: 'guessSame' };
const result = () => verdict(state.flat.koks.need, state.flat.ast.need);
function drawGuess() {
  $('ask').hidden = state.run !== 1 || !!state.guess || !$('result').hidden; $('play').textContent = t($('ask').hidden ? 'play' : 'reveal');
  $('guess').replaceChildren(...Object.entries(GUESS).map(([k, key]) => {
    const b = document.createElement('button'); b.textContent = t(key);
    b.onclick = () => { state.guess = k; if (check) check.guess ??= k === result(); state.time = 0; drawGuess(); syncWorld(); playYears(); $('play').focus({ preventScroll: true }); }; return b;
  }));
  $('guessed').hidden = state.run !== 1 || !state.guess;
  if (state.guess) $('guessed').textContent = `${t('guessed').replace('{x}', t(GUESS[state.guess]))} ${t(state.guess === result() ? 'right' : 'wrong')}`;
}
// 17 → «1 год 5 мес»
function span(n) {
  const y = Math.floor(n / 12), m = n % 12;
  return [y && `${y} ${t(plural(y))}`, (m || !y) && `${m} ${t('mon')}`].filter(Boolean).join(' ');
}
const mln = n => `${(n / 1e6).toFixed(1).replace('.', ',')}`;
// Через сколько хватит на взнос, словами. Дальше 20 лет точное число ничего не значит.
const wait = need => need > 240 ? t('long') : span(need);
function drawYears() {
  const n = Math.floor(state.time), over = state.time >= LAST, cities = {};
  for (const el of document.querySelectorAll('.view')) {
    const c = el.dataset.city, { goal, left, need } = state.flat[c], part = cities[c] = saved(state.time, left, goal), done = n >= need;
    el.dataset.done = done;
    el.querySelector('.now').textContent = done || over && left > 0 ? wait(need) : `${Math.floor(part * 100)}%`;
    el.querySelector('.what').textContent = left <= 0 ? t('nothing') : done || over ? t('gotFlat') : t('savedOf').replace('{a}', mln(part * goal)).replace('{b}', mln(goal));
  }
  $('time').value = state.time; $('when').textContent = over ? t('after5') : t('yearN').replace('{n}', Math.floor(n / 12) + 1);
  world?.setYears({ playing: state.playing, cities });
}
function endYears() {
  $('verdict').textContent = t({ koks: 'flatKoks', ast: 'flatAst', same: 'flatSame', none: 'flatNone' }[result()]);
  $('result').hidden = false; drawGuess(); syncWorld();
}
function onFrame(dt) {
  if (state.mode === 'years' && state.playing) {
    state.time = Math.min(LAST, state.time + dt / SHOW_SECONDS * LAST);
    state.playing = state.time < LAST;
    drawYears(); if (!state.playing) endYears();
  }
  movePins();
}

// --- Куда расти: ступеньки из живых вакансий ---
function showGrow() {
  state.step = 0; show('grow'); world?.setSteps(heights(PATHS[sector().id])); drawGrow();
  // Герой сам поднимается до верха. Нажатие на стрелку останавливает показ.
  if (!calm) climb = setInterval(() => { if (state.step < PATHS[sector().id].length - 1) goStep(state.step + 1); else clearInterval(climb); }, 2600);
}
function goStep(i) { state.step = i; world?.setStep(i); drawGrow(); }
function drawGrow() {
  const steps = PATHS[sector().id], s = steps[state.step], [name, pay, who] = $('step').children;
  name.textContent = s[state.lang];
  pay.textContent = !s.to ? `${t('from')} ${money(s.from)}${t('fromAfter')}` : s.to === s.from ? money(s.from) : `${money(s.from).slice(0, -2)}–${money(s.to)}`;
  who.textContent = `${t(`exp${s.exp}`)}, ${t(s.net ? 'onHand' : 'before').replace('{x}', `${Math.round(onHand(s) / 1000)}\u00a0${t('thousand')}`)}. ${s.org}`;
  const left = month('koks', 0, state.housing.koks, onHand(s)).left;
  $('step-flat').textContent = left > 0 ? t('stepFlat').replace('{x}', wait(monthsToFlat(left, flatGoal('koks')))) : t('stepNone');
  $('down').disabled = !state.step; $('higher').disabled = state.step === steps.length - 1;
  $('job').href = `https://kokshetau.hh.kz/vacancy/${s.id}`;
  $('grow-note').textContent = t('growNote').replace('{date}', PATHS_DATE[state.lang]);
  drawPins(); syncWorld();
}

// --- Люди, которые уже выбрали. Текст только из настоящих разговоров ---
function drawPeople() {
  $('stories').replaceChildren(...stories(PEOPLE, sector().id).map(p => {
    const card = document.createElement('div'), add = (tag, text) => { const el = document.createElement(tag); el.textContent = text; card.append(el); }, s = p[state.lang];
    card.className = 'req'; add('b', `${t(p.choice)}. ${s.who}`);
    for (const k of ['good', 'bad', 'again']) { add('small', t(k)); add('p', s[k]); }
    return card;
  }));
}

// --- Где этому учиться в Кокшетау ---
function drawStudy() {
  $('study-place').textContent = sector()[state.lang];
  $('schools').replaceChildren(...STUDY[sector().id].map(s => {
    const card = document.createElement('div'), [name, who, link] = ['b', 'p', 'a'].map(x => document.createElement(x)), at = PLACES[s.at];
    card.className = 'req'; name.textContent = s[state.lang];
    who.textContent = [at[state.lang] + (at.street ? ` (${at.street})` : ''), s.after && t(`after${s.after}`)].filter(Boolean).join(', ');
    link.className = 'chip'; link.target = '_blank'; link.rel = 'noopener'; link.textContent = t(at.site ? 'site' : 'find'); link.setAttribute('aria-label', `${link.textContent}: ${at[state.lang]}`);
    link.href = at.site ?? `https://2gis.kz/kokshetau/search/${encodeURIComponent(at.find ?? at.ru)}`;
    card.append(name, who, link); return card;
  }));
}

// --- Откуда цифры ---
function drawDetails() {
  $('split').innerHTML = CITY.map(c => {
    const m = state.months[c], bar = PARTS.map(k => `<i class="${k}" style="flex:${Math.max(0, m[k])}"></i>`).join('');
    return `<div><b>${t(c)}</b>, ${t('net').toLowerCase()} ${money(m.net)}<div class="bar">${bar}</div><span class="small">${t('rent')} ${money(m.rent)}, ${t('living')} ${money(m.living)}, ${m.left < 0 ? `${t('short')} ${money(-m.left)}` : `${t('rest')} ${money(m.left)}`}. ${t('goal')} ${money(state.flat[c].goal)}</span></div>`;
  }).join('');
  const job = FIRST[sector().id];
  $('caveat').textContent = state.pay === 'first' ? t('firstNote').replace('{job}', job[state.lang]).replace('{k}', adsCount(job.koks)).replace('{a}', adsCount(job.ast)).replace('{date}', PATHS_DATE[state.lang]) : t('caveat');
  for (const c of CITY) $(`g-${c}`).value = state.gross[c];
}

// --- Письмо ---
function segments(id, items, current, pick) {
  $(id).setAttribute('aria-label', t(id));
  $(id).replaceChildren(...items.map(([value, label]) => { const b = document.createElement('button'); b.textContent = label; b.setAttribute('aria-pressed', value === current); b.onclick = () => { pick(value); drawLetter(); $(id).querySelector('[aria-pressed=true]').focus({ preventScroll: true }); }; return b; }));
}
function drawOrgs() {
  const own = ORGS.findIndex(o => o.sector === sector().id);
  state.org = own < 0 ? 'search' : own;
}
function drawLetter() {
  $('letter-place').textContent = sector()[state.lang]; $('days').setAttribute('aria-label', t('date'));
  $('days').replaceChildren(...visits.map((d, i) => {
    const b = document.createElement('button'), n = document.createElement('b'); n.textContent = d.getDate();
    b.append(n, dateText(state.lang, d).split(' ')[1].slice(0, state.lang === 'ru' ? 3 : 4)); b.setAttribute('aria-pressed', i === state.visit); b.onclick = () => { state.visit = i; drawLetter(); }; return b;
  }));
  segments('kind', ['day', 'talk', 'tour'].map(k => [k, t(k)]), state.kind, v => { state.kind = v; });
  segments('doubt', ['grow', 'dull', 'pay'].map(k => [k, t(k)]), state.doubt, v => { state.doubt = v; });
  segments('grade', [9, 10, 11, 12].map(g => [g, g]), state.grade, v => { state.grade = v; });
  const own = ORGS.map((o, i) => [i, o[state.lang]]).filter(([i]) => ORGS[i].sector === sector().id), { org } = state;
  segments('where', [...own, ['search', t('otherOrg')], ['youth', t('youth')]], org, v => { state.org = v; });
  $('find').href = org === 'youth' ? YOUTH_CENTER : `https://2gis.kz/kokshetau/search/${encodeURIComponent(org === 'search' ? SEARCH[sector().id] : ORGS[org].find)}`;
  $('letterLang').textContent = state.letterLang === 'ru' ? 'Қазақша' : 'Русский';
  $('letter').value = letter(state.letterLang, { kind: state.kind, doubt: state.doubt, grade: state.grade, sector: sector(), date: visits[state.visit] });
}
// Без согласия родителей письмо не копируется и не отправляется.
function allowed() { const ok = $('parent').checked; $('msg').textContent = ok ? '' : t('needParent'); return ok; }
async function copy(text, btn) {
  try { await navigator.clipboard.writeText(text); } catch { const a = document.createElement('textarea'); a.value = text; document.body.append(a); a.select(); document.execCommand('copy'); a.remove(); }
  const old = btn.textContent; btn.textContent = t('copied'); setTimeout(() => { btn.textContent = old; }, 1500);
}
function toast(text) { $('toast').textContent = text; $('toast').classList.add('show'); setTimeout(() => $('toast').classList.remove('show'), 3500); }

// --- Мои письма и флажки на карте ---
const FLAG = { sent: '#ffb81f', replied: '#35b3e6', done: '#3fbf74' }, RANK = ['sent', 'replied', 'done'];
function drawFlags() {
  const best = new Map();
  for (const r of state.requests) if (RANK.indexOf(r.status) >= RANK.indexOf(best.get(r.sector) ?? 'sent')) best.set(r.sector, r.status);
  world?.setFlags([...best].map(([id, status]) => ({ index: SECTORS.findIndex(s => s.id === id), status })));
}
function drawRequests() {
  save('requests', state.requests); $('count').textContent = state.requests.length || ''; drawFlags();
  const box = $('list'); box.replaceChildren();
  if (!state.requests.length) { box.textContent = t('empty'); return; }
  const button = (key, fn) => { const b = document.createElement('button'); b.className = 'chip'; b.textContent = t(key); b.onclick = fn; return b; };
  for (const r of state.requests) {
    const [card, title, tip, row] = ['div', 'b', 'p', 'div'].map(x => document.createElement(x)), step = nextStep(r, Date.now());
    card.className = 'req'; card.style.setProperty('--flag', FLAG[r.status]); row.className = 'row';
    title.textContent = `${SECTORS.find(s => s.id === r.sector)[state.lang]}: ${t(r.status)}`; tip.textContent = t(step === 'done' ? 'doneTip' : step);
    const set = status => () => { r.status = status; drawRequests(); };
    if (step === 'remind') row.append(button('copyRemind', e => copy(reminder(r.lang), e.target)));
    if (r.status === 'sent') row.append(button('markReplied', set('replied')));
    if (r.status === 'replied') row.append(button('markDone', set('done')));
    card.append(title, tip, row); box.append(card);
  }
  const foot = document.createElement('div'); foot.className = 'row req';
  foot.append(
    button('copySummary', e => copy(t('summary').replace(/\{(\w+)\}/g, (_, k) => summary(state.requests)[k]), e.target)),
    button('clear', () => { state.requests = []; drawRequests(); }));
  box.append(foot);
}

// --- Проверка со школьниками: страница с ?test ---
const check = new URLSearchParams(location.search).has('test') ? { step: 'before', before: {}, after: {}, guess: null } : null;
function drawCheck() {
  if (!check) return;
  const { step } = check, name = { before: 'checkBefore', after: 'checkAfter', done: 'checkDone' }[step], done = step === 'done', answers = check[step];
  $('check-title').textContent = t(name); $('check-text').textContent = t(`${name}Text`); $('check-msg').textContent = '';
  $('check-asks').hidden = $('check-next').hidden = done; $('check-done').hidden = !done; $('check-after').hidden = step !== 'after';
  $('check-next').textContent = t(step === 'before' ? 'checkStart' : 'checkReady');
  if (done) { $('check-report').value = report(check); return; }
  const choose = (box, key, items) => {
    box.setAttribute('aria-label', t(`ask-${key}`));
    box.replaceChildren(...items.map(([value, label]) => { const b = document.createElement('button'); b.textContent = label; b.setAttribute('aria-pressed', answers[key] === value); b.onclick = () => { answers[key] = value; $('check-msg').textContent = ''; for (const x of box.children) x.setAttribute('aria-pressed', x === b); }; return b; }));
  };
  $('check-asks').replaceChildren(...Object.entries(ASK).flatMap(([key, values]) => {
    const title = document.createElement('p'), box = document.createElement('div'); title.className = 'label'; title.textContent = t(`ask-${key}`); box.className = 'segs'; box.setAttribute('role', 'group');
    choose(box, key, values.map(v => [v, t(`a-${v}`)])); return [title, box];
  }));
  if (step === 'after') choose($('clear'), 'clear', [1, 2, 3, 4, 5].map(n => [n, n]));
}
function openCheck(step) { check.step = step; drawCheck(); $('finish').hidden = true; show('check'); drawPins(); $('p-check').scrollTop = 0; }
function finishCheck() { check.endedAt = Date.now(); openCheck('after'); }
function nextCheck() {
  if (!ready(check[check.step], check.step === 'after')) { $('check-msg').textContent = t('needAnswers'); return; }
  if (check.step === 'after') { check.after.note = $('note').value; return openCheck('done'); }
  check.startedAt = Date.now(); $('finish').hidden = false; openIntro(); // время идёт с этой минуты
}
if (check) document.body.dataset.check = '';

// --- Язык и запуск ---
function drawTexts() {
  document.documentElement.lang = state.lang;
  document.querySelectorAll('[data-t]').forEach(el => { el.textContent = t(el.dataset.t); });
  if (check) $('sent').textContent = t('finish');
  $('lang').textContent = state.lang === 'ru' ? 'Қазақша' : 'Русский'; $('lang').lang = state.lang === 'ru' ? 'kk' : 'ru'; $('lite').textContent = t(state.lite ? 'full' : 'lite');
  for (const [id, key] of [['prev', 'prev'], ['next', 'next'], ['time', 'drag'], ['down', 'down'], ['higher', 'higher']]) $(id).setAttribute('aria-label', t(key));
  for (const el of document.querySelectorAll('.view')) {
    const city = el.dataset.city, [head, list] = el.querySelector('.home').children; head.textContent = t(state.housing[city]);
    list.replaceChildren(...['alone', 'shared', 'family'].map(h => {
      const b = document.createElement('button'); b.textContent = t(h); b.setAttribute('aria-pressed', h === state.housing[city]);
      b.onclick = () => { state.housing[city] = h; list.parentNode.open = false; drawTexts(); startYears(); }; return b;
    }));
  }
  $('about').setAttribute('aria-label', `Бір күн. ${t('about')}`); drawIntro();
  drawName(); if (state.mode === 'pick') openPick();
  drawPins(); drawOrgs(); drawLetter(); drawRequests(); drawCheck();
  if (state.months) { drawPay(); drawYears(); drawDetails(); drawPeople(); drawStudy(); drawGuess(); if (!$('result').hidden) endYears(); }
  if (state.mode === 'grow') drawGrow();
  syncWorld();
}
function useWorld(make) {
  world?.stop();
  const old = $('world'), canvas = old.cloneNode(); old.replaceWith(canvas); // у холста нельзя сменить 2D на 3D, нужен новый
  world = make(canvas); world.goTo(state.place, true); drawFlags(); if (state.months) drawYears(); syncWorld(); if (state.mode === 'grow') { world.setSteps(heights(PATHS[sector().id])); world.setStep(state.step); }
}
async function start() {
  const flat = () => useWorld(canvas => new Flat(canvas, { onFrame }));
  if (state.lite) return flat();
  // Пока 3D загружается по медленному интернету, уже работает лёгкая версия.
  const timer = setTimeout(flat, 1200);
  try {
    const { World } = await import('./world/world.js'); clearTimeout(timer);
    if (!state.lite) useWorld(canvas => new World(canvas, { order: SECTORS.map(s => s.id), calm, onFrame, onSelect: setPlace, onSlow: () => toast(t('slow')), onLost: flat }));
  } catch (error) { console.warn('3D недоступно, включена лёгкая версия', error); clearTimeout(timer); $('lite').hidden = true; flat(); }
}

$('about').onclick = openIntro; $('intro-next').onclick = nextIntro; $('skip').onclick = closeIntro;
$('prev').onclick = () => setPlace(state.place - 1);
$('next').onclick = () => setPlace(state.place + 1);
$('sector').onclick = openPick;
$('live').onclick = startYears;
$('play').onclick = startYears;
$('time').oninput = e => {
  state.playing = false; state.time = +e.target.value; drawYears();
  if (state.time >= LAST) endYears(); else if (!$('result').hidden) { $('result').hidden = true; drawGuess(); syncWorld(); }
};
addEventListener('click', e => document.querySelectorAll('.home[open]').forEach(d => { if (!d.contains(e.target)) d.open = false; }));
$('up').onclick = showGrow;
$('down').onclick = () => { clearInterval(climb); goStep(state.step - 1); };
$('higher').onclick = () => { clearInterval(climb); goStep(state.step + 1); };
$('people').hidden = !stories(PEOPLE).length;
$('people').onclick = () => { drawPeople(); show('people'); };
$('study').onclick = () => { clearInterval(climb); drawStudy(); show('study'); $('p-study').scrollTop = 0; };
$('see').onclick = () => { drawOrgs(); drawLetter(); show('letter'); $('p-letter').scrollTop = 0; if (check) check.letterAt ??= Date.now(); };
$('other').onclick = () => { show('map'); drawPins(); };
$('details').onclick = () => { drawDetails(); show('details'); };
$('apply').onclick = () => { state.pay = 'own'; for (const c of CITY) state.gross[c] = Math.min(1700000, Math.max(0, +$(`g-${c}`).value || 0)); startYears(); };
$('mine').onclick = () => { show(state.mode === 'mine' ? 'map' : 'mine'); drawPins(); };
document.querySelectorAll('[data-back]').forEach(b => { b.onclick = () => goBack(b.dataset.back); });
$('lang').onclick = () => { state.lang = state.letterLang = state.lang === 'ru' ? 'kk' : 'ru'; save('lang', state.lang); drawTexts(); };
$('lite').onclick = () => { state.lite = !state.lite; save('lite', state.lite); drawTexts(); start(); };
$('letterLang').onclick = () => { state.letterLang = state.letterLang === 'ru' ? 'kk' : 'ru'; drawLetter(); };
$('parent').onchange = () => { $('msg').textContent = ''; };
$('copy').onclick = e => { if (allowed()) copy($('letter').value, e.target); };
$('wa').onclick = () => { if (allowed()) window.open(`https://wa.me/?text=${encodeURIComponent($('letter').value)}`, '_blank', 'noopener'); };
$('finish').onclick = finishCheck; $('check-next').onclick = nextCheck;
$('check-copy').onclick = e => copy($('check-report').value, e.target);
$('check-wa').onclick = () => window.open(`https://wa.me/?text=${encodeURIComponent($('check-report').value)}`, '_blank', 'noopener');
$('sent').onclick = () => {
  if (check) return finishCheck(); // при проверке письмо не отправляют
  if (!allowed()) return;
  state.requests.unshift({ sector: sector().id, kind: state.kind, lang: state.letterLang, status: 'sent', sentAt: Date.now() });
  drawRequests(); show('map'); drawPins(); toast(t('flag'));
};
// Сколько экрана видно на самом деле. На айфоне клавиатура и панели Safari закрывают низ, а страница об этом не знает.
// --vh: видимая высота, --kb: сколько закрыто снизу. На них стоят панели в style.css.
function fitScreen() {
  const v = window.visualViewport, root = document.documentElement.style;
  if (v && Math.abs(v.scale - 1) > 0.02) return; // человек увеличил страницу пальцами
  const full = $('world').getBoundingClientRect().height, seen = v ? v.height : innerHeight, hidden = Math.max(0, Math.round(full - seen - (v?.offsetTop ?? 0)));
  root.setProperty('--vh', `${Math.round(seen)}px`); root.setProperty('--kb', `${hidden}px`);
  const field = document.activeElement;
  if (hidden > 120 && /INPUT|TEXTAREA/.test(field?.tagName)) field.scrollIntoView({ block: 'center' });
  else if (!hidden && scrollY) scrollTo(0, 0); // Safari иногда оставляет страницу сдвинутой после клавиатуры
  syncWorld();
}
addEventListener('resize', fitScreen); window.visualViewport?.addEventListener('resize', fitScreen);
addEventListener('focusout', () => setTimeout(fitScreen, 300));
addEventListener('keydown', e => {
  if (e.key === 'Escape') { const menu = document.querySelector('.home[open]'); if (menu) { menu.open = false; menu.firstElementChild.focus(); } else document.querySelector('.sheet:not([hidden]) .close')?.click(); }
  if (state.mode !== 'map' || /INPUT|TEXTAREA/.test(e.target.tagName)) return;
  if (e.key === 'ArrowLeft') setPlace(state.place - 1);
  if (e.key === 'ArrowRight') setPlace(state.place + 1);
});

history.replaceState({ depth: 0 }, '');
setPlace(state.place); drawTexts(); show(check ? 'check' : load('intro', false) ? 'map' : 'intro'); fitScreen(); start();
