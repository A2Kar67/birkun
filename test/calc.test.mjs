import test from 'node:test';
import assert from 'node:assert/strict';
import { grossPay, median, netPay, rent, month, flatGoal, monthsToFlat, saved, verdict, visitDays, nextStep, summary } from '../js/calc.js';
import { SECTORS, ORGS, SEARCH } from '../js/data.js';
import { TEXT, plural } from '../js/text.js';
import { letter } from '../js/letter.js';
import { FIRST, adsCount, firstNet, firstGross } from '../js/first.js';
import { PEOPLE, stories } from '../js/people.js';
import { PLACES, STUDY } from '../js/study.js';
import { PATHS, heights, onHand } from '../js/paths.js';
import { ASK, clock, ready, report } from '../js/check.js';
import { parse, tally } from '../js/tally.js';
import { LESSON_TEXT } from '../js/lesson.js';

test('зарплата на руки совпадает с опубликованным примером: 300 000 → 250 575', () => {
  assert.equal(netPay(300000), 250575);
});
test('с маленькой зарплаты подоходный налог не берётся', () => {
  assert.equal(netPay(100000), 88000);
});
test('аренда: вдвоём вдвое дешевле, с семьёй ноль', () => {
  assert.equal(rent('ast', 'alone'), 219835);
  assert.equal(rent('koks', 'alone'), 135485);
  assert.equal(rent('koks', 'shared'), 67743);
  assert.equal(rent('koks', 'family'), 0);
});
test('остаток = на руки − аренда − жизнь', () => {
  const m = month('koks', 300000, 'alone');
  assert.equal(m.left, 250575 - 135485 - 69183);
});
test('первый взнос: 20% от квартиры 35 м² по цене перепродажи', () => {
  assert.equal(flatGoal('koks'), Math.round(400745 * 35 * 0.2));
  assert.equal(flatGoal('ast'), Math.round(735658 * 35 * 0.2));
});
test('срок: 1 000 000 по 300 000 в месяц это 4 месяца, без остатка накопить нельзя', () => {
  assert.equal(monthsToFlat(300000, 1000000), 4);
  assert.equal(monthsToFlat(0, 1000000), Infinity);
  assert.equal(monthsToFlat(-5000, 1000000), Infinity);
});
test('накоплено: от 0 до 1 и не больше, в минус не уходит', () => {
  assert.equal(saved(5, 100000, 1000000), 0.5);
  assert.equal(saved(60, 100000, 1000000), 1);
  assert.equal(saved(60, -100000, 1000000), 0);
});
test('вывод не подыгрывает Кокшетау: побеждает город, где срок короче', () => {
  assert.equal(verdict(40, 20), 'ast');
  assert.equal(verdict(20, 40), 'koks');
  assert.equal(verdict(39, 40), 'same');
  assert.equal(verdict(Infinity, 40), 'ast');
  assert.equal(verdict(40, Infinity), 'koks');
  assert.equal(verdict(Infinity, Infinity), 'none');
});
test('вывод говорит то же, что и цифры на экране, для каждой сферы и жилья', () => {
  for (const s of SECTORS) for (const h of ['alone', 'shared', 'family']) {
    const [k, a] = ['koks', 'ast'].map(c => monthsToFlat(month(c, s[c], h).left, flatGoal(c))), v = verdict(k, a);
    if (v === 'koks') assert.ok(k < a, s.id); if (v === 'ast') assert.ok(a < k, s.id);
  }
});
test('истории людей: только с согласием, из журнала разговоров, на двух языках и про разный выбор', () => {
  for (const p of PEOPLE) {
    assert.ok(p.consent && p.talk > 0 && ['stay', 'back2', 'left'].includes(p.choice) && SECTORS.some(s => s.id === p.sector));
    for (const l of ['ru', 'kk']) for (const k of ['who', 'good', 'bad', 'again']) assert.ok(p[l][k], k);
  }
  if (PEOPLE.length) assert.ok(PEOPLE.some(p => p.choice === 'left') && PEOPLE.some(p => p.choice !== 'left'));
  assert.equal(stories([{ consent: false }, { consent: true, sector: 'it' }, { consent: true, sector: 'edu' }], 'edu')[0].sector, 'edu');
  assert.equal(stories([{ consent: false }]).length, 0);
});
test('из зарплаты на руки получаем зарплату до вычетов и обратно', () => {
  for (const net of [50000, 100000, 129750, 200000, 305000, 900000]) assert.ok(Math.abs(netPay(grossPay(net)) - net) <= 1, net);
});
test('середина: одна огромная зарплата её не сдвигает', () => {
  assert.equal(median([200, 100, 5000]), 200);
  assert.equal(median([100, 200, 300, 5000]), 250);
});
test('первая работа: есть объявления в обоих городах и перевод, помощник фармацевта 100 и 180 тысяч', () => {
  for (const [id, job] of Object.entries(FIRST)) {
    assert.ok(SECTORS.some(s => s.id === id) && job.ru && job.kk && TEXT.ru[`exp${job.exp}`], id);
    for (const c of ['koks', 'ast']) assert.ok(adsCount(job[c]) > 0 && firstNet(job[c]) > 85000 && firstGross(job[c]) >= firstNet(job[c]), id + c);
  }
  assert.equal(firstNet(FIRST.health.koks), 100000);
  assert.equal(firstNet(FIRST.health.ast), 180000);
});
test('дни визита: только будни и не раньше чем через 3 дня', () => {
  const days = visitDays(new Date(2026, 11, 12));
  assert.equal(days.length, 5);
  assert.equal(days[0].getDate(), 15);
  assert.ok(days.every(d => d.getDay() !== 0 && d.getDay() !== 6));
});
test('подсказки: ждать, напомнить через 3 дня, другая организация через 7', () => {
  const now = Date.now(), ago = d => ({ status: 'sent', sentAt: now - d * 86400000 });
  assert.deepEqual([1, 3, 7].map(d => nextStep(ago(d), now)), ['wait', 'remind', 'another']);
  assert.equal(nextStep({ status: 'replied', sentAt: 0 }, now), 'prepare');
});
test('метрика считает запросы, ответы и встречи', () => {
  assert.deepEqual(summary([{ status: 'sent' }, { status: 'replied' }, { status: 'done' }]), { sent: 3, replied: 2, done: 1 });
});
test('все тексты есть на обоих языках', () => {
  assert.deepEqual(Object.keys(TEXT.kk).sort(), Object.keys(TEXT.ru).sort());
});
test('у каждой сферы есть цифры и поиск, у организаций есть сфера', () => {
  for (const s of SECTORS) assert.ok(s.koks > 0 && s.ast > 0 && s.ru && s.kk && SEARCH[s.id], s.id);
  for (const o of ORGS) assert.ok(SECTORS.some(s => s.id === o.sector), o.ru);
});
test('письмо на обоих языках содержит класс, сферу и взрослого и не содержит пустот', () => {
  for (const lang of ['ru', 'kk']) for (const kind of ['day', 'talk', 'tour']) for (const doubt of ['grow', 'pay', 'dull']) {
    const t = letter(lang, { kind, doubt, grade: 10, sector: SECTORS[0], date: new Date(2026, 11, 15) });
    assert.ok(t.includes('10') && t.includes('15') && !/undefined|null|\[/.test(t), t);
  }
});
test('учёба: у каждой сферы есть хотя бы два варианта, место известно, перевод есть', () => {
  for (const { id } of SECTORS) {
    assert.ok(STUDY[id].length >= 2, id);
    for (const s of STUDY[id]) assert.ok(PLACES[s.at]?.ru && PLACES[s.at].kk && s.ru && s.kk && [undefined, 9, 11].includes(s.after), s.ru);
  }
});
test('склонение: 1 год, 2 года, 5 лет, 11 лет, 21 год', () => {
  assert.deepEqual([1, 2, 5, 0, 11, 12, 21, 22].map(plural), ['one', 'few', 'many', 'many', 'many', 'many', 'one', 'few']);
});
test('рост: у каждой сферы 2–3 ступеньки, зарплата на руки растёт, есть номер вакансии и перевод', () => {
  for (const { id } of SECTORS) {
    const steps = PATHS[id];
    assert.ok(steps.length === 2 || steps.length === 3, id);
    steps.forEach((s, i) => {
      assert.ok(s.ru && s.kk && s.org && s.id > 1e8 && TEXT.ru[`exp${s.exp}`], s.ru);
      assert.ok(!s.to || s.to >= s.from, s.ru);
      if (i) assert.ok(onHand(s) > onHand(steps[i - 1]), s.ru);
    });
    assert.equal(Math.max(...heights(steps)), 1);
  }
});

test('проверка сайта: дальше пускает только с ответами на все вопросы', () => {
  const all = { know: 'no', live: 'other', go: 'maybe' };
  assert.equal(ready({}, false), false);
  assert.equal(ready({ know: 'no', live: 'other' }, false), false);
  assert.equal(ready(all, false), true);
  assert.equal(ready(all, true), false); // после сайта нужна ещё оценка
  assert.equal(ready({ ...all, clear: 4 }, true), true);
  for (const lang of ['ru', 'kk']) for (const [k, values] of Object.entries(ASK)) for (const v of values) assert.ok(TEXT[lang][`ask-${k}`] && TEXT[lang][`a-${v}`]);
});

test('проверка сайта: в итоге видно «до → после» и время до письма', () => {
  const base = { before: { know: 'no', live: 'other', go: 'no' }, after: { know: 'about', live: 'unsure', go: 'yes', clear: 4, note: ' ' }, startedAt: 0, endedAt: 250000, guess: false };
  const text = report({ ...base, letterAt: 185000 });
  assert.equal(clock(185000), '3:05'); assert.equal(clock(59700), '1:00');
  for (const line of ['До письма: 3:05', 'Всего: 4:10', 'Знаю зарплаты: нет → примерно', 'Где жить: другой город → не решил', 'Схожу на день: нет → да', 'Первая догадка: неверно', 'Понятно: 4 из 5']) assert.ok(text.includes(line), line);
  assert.ok(!text.includes('Что мешало') && !text.includes('undefined'));
  assert.ok(report(base).includes('До письма: не дошёл'));
});

test('в текстах нет двух одинаковых ключей: второй молча подменил бы первый', async () => {
  const { readFile } = await import('node:fs/promises');
  const [, ru, kk] = (await readFile(new URL('../js/text.js', import.meta.url), 'utf8')).split('\n};')[0].split(/\n  (?:ru|kk): \{/);
  for (const part of [ru, kk]) {
    const keys = [...part.matchAll(/'((?:[^'\\]|\\.)*)'(\s*:)?|(\w+):/g)].filter(m => m[2] || m[3]).map(m => m[3] ?? m[1]);
    assert.ok(keys.length > 100); assert.deepEqual(keys.filter((k, i) => keys.indexOf(k) !== i), []);
  }
});

test('итоги класса: берёт только наши сообщения из всей переписки и считает до и после', () => {
  const make = (know, go, letterAt, clear, note) => report({ before: { know: 'no', live: 'other', go: 'no' }, after: { know, live: 'unsure', go, clear, note }, startedAt: 0, letterAt, endedAt: 400000, guess: true });
  const chat = `[17.12, 10:01] Ученик: привет\n[17.12, 10:02] Ученик: ${make('yes', 'yes', 100000, 5, 'мелкий текст')}\n[17.12, 10:03] Другой: ок\n${make('about', 'no', 300000, 4)}\r\n${make('no', 'yes', undefined, 3)}\nБір күн, проверка сайта\nобрывок`;
  const r = tally(parse(chat.replace(/\n/g, '\r\n')));
  assert.deepEqual([r.n, r.reached, r.time, r.clear], [3, 2, 200, 4]);
  assert.deepEqual([r.know, r.go, r.koks, r.unsure], [[0, 2], [0, 2], [0, 0], [0, 3]]);
  assert.deepEqual(r.notes, ['мелкий текст']);
  assert.equal(tally(parse('просто текст')).n, 0);
  assert.deepEqual(Object.keys(LESSON_TEXT.ru), Object.keys(LESSON_TEXT.kk));
});
