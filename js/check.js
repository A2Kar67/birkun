// Проверка сайта со школьниками. Открывается только по ссылке с ?test.
// Одни и те же вопросы до и после, время до письма считается само. Ответы никуда не уходят: школьник сам отправляет итог.
export const ASK = { know: ['yes', 'about', 'no'], live: ['koks', 'other', 'unsure'], go: ['yes', 'maybe', 'no'] };

export const clock = ms => { const s = Math.round(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

// Можно ли идти дальше: на все вопросы есть ответ.
export const ready = (answers, after) => Object.keys(ASK).every(k => answers[k]) && (!after || answers.clear > 0);

// Итог одним сообщением, всегда на русском и в одном порядке, чтобы команда могла сложить ответы.
const RU = { yes: 'да', about: 'примерно', no: 'нет', koks: 'Кокшетау', other: 'другой город', unsure: 'не решил', maybe: 'может быть' };
export function report({ before, after, startedAt, letterAt, endedAt, guess }) {
  const pair = k => `${RU[before[k]]} → ${RU[after[k]]}`;
  return [
    'Бір күн, проверка сайта',
    letterAt ? `До письма: ${clock(letterAt - startedAt)}` : 'До письма: не дошёл',
    `Всего: ${clock(endedAt - startedAt)}`,
    `Знаю зарплаты: ${pair('know')}`,
    `Где жить: ${pair('live')}`,
    `Схожу на день: ${pair('go')}`,
    `Первая догадка: ${guess === null ? 'не отвечал' : guess ? 'верно' : 'неверно'}`,
    `Понятно: ${after.clear} из 5`,
    after.note?.trim() && `Что мешало: ${after.note.trim()}`,
  ].filter(Boolean).join('\n');
}
