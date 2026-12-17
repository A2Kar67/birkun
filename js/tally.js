// Складывает итоги проверки (их печатает report из check.js) в одну таблицу «до и после» для класса.
import { median } from './calc.js';

const HEAD = 'Бір күн, проверка сайта';
const seconds = text => { const m = /(\d+):(\d\d)/.exec(text ?? ''); return m ? +m[1] * 60 + +m[2] : null; };

// Можно вставить сразу всю переписку: берём только наши итоги, имена и чужие сообщения пропускаем.
export function parse(text) {
  return text.split(HEAD).slice(1).map(part => {
    const line = name => part.match(new RegExp(`^${name}: (.+)$`, 'm'))?.[1].trim();
    const pair = name => { const p = line(name)?.split(' → '); return p?.length === 2 ? p : null; };
    return { letter: seconds(line('До письма')), know: pair('Знаю зарплаты'), live: pair('Где жить'), go: pair('Схожу на день'), clear: parseInt(line('Понятно')), note: line('Что мешало') };
  }).filter(r => r.know && r.live && r.go && r.clear >= 1 && r.clear <= 5);
}

export function tally(rows) {
  const count = (key, values) => [0, 1].map(i => rows.filter(r => values.includes(r[key][i])).length);
  const times = rows.map(r => r.letter).filter(t => t !== null);
  return {
    n: rows.length, reached: times.length, time: times.length ? median(times) : null,
    know: count('know', ['да', 'примерно']), go: count('go', ['да']), koks: count('live', ['Кокшетау']), unsure: count('live', ['не решил']),
    clear: rows.length ? rows.reduce((s, r) => s + r.clear, 0) / rows.length : null,
    notes: rows.map(r => r.note).filter(Boolean),
  };
}
