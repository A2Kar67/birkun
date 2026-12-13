// Расчёты и правила. Здесь нет ничего про экран, поэтому всё проверяется тестами.
import { CITIES, DOWN, FLAT_M2, TAX } from './data.js';

// Зарплата на руки: вычитаем пенсионный взнос, медстраховку и подоходный налог.
export function netPay(gross) {
  const pension = gross * TAX.pension;
  const medical = gross * TAX.medical;
  const taxable = Math.max(0, gross - pension - medical - TAX.deduction);
  return Math.round(gross - pension - medical - taxable * TAX.income);
}

// Обратный расчёт: сколько надо получать до вычетов, чтобы на руки вышло net.
export function grossPay(net) {
  const kept = 1 - TAX.pension - TAX.medical;
  return Math.round(net <= TAX.deduction ? net / kept : (net - TAX.deduction * TAX.income) / (kept * (1 - TAX.income)));
}

// Число посередине: половина зарплат ниже него, половина выше.
export function median(list) {
  const s = [...list].sort((a, b) => a - b), i = s.length >> 1;
  return s.length % 2 ? s[i] : (s[i - 1] + s[i]) / 2;
}

// housing: 'alone' снимает один, 'shared' вдвоём, 'family' живёт с семьёй.
export function rent(city, housing) {
  const full = CITIES[city].rentM2 * FLAT_M2;
  return Math.round({ alone: full, shared: full / 2, family: 0 }[housing]);
}

export function month(city, gross, housing, net = netPay(gross)) {
  const r = rent(city, housing), living = CITIES[city].living;
  return { net, rent: r, living, left: net - r - living };
}

// Первый взнос за квартиру: сколько денег надо накопить в этом городе.
export const flatGoal = city => Math.round(CITIES[city].flatM2 * FLAT_M2 * DOWN);

// Через сколько полных месяцев хватит на взнос, если откладывать всё, что остаётся.
// Если не остаётся ничего, ответа нет: Infinity.
export const monthsToFlat = (left, goal) => left > 0 ? Math.ceil(goal / left) : Infinity;

// Какая часть взноса накоплена через n месяцев: от 0 до 1.
export const saved = (n, left, goal) => Math.min(1, Math.max(0, n * left) / goal);

// Где своя квартира ближе. Разница меньше 10% срока считается «почти одинаково»: цифры примерные.
export function verdict(koks, ast) {
  if (koks === Infinity && ast === Infinity) return 'none';
  if (koks !== Infinity && ast !== Infinity && Math.abs(koks - ast) < 0.1 * Math.max(koks, ast)) return 'same';
  return koks < ast ? 'koks' : 'ast';
}

// Ближайшие будние дни, не раньше чем через 3 дня: организации нужно время ответить.
export function visitDays(today, count = 5) {
  const out = [], d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 3);
  while (out.length < count) {
    if (d.getDay() !== 0 && d.getDay() !== 6) out.push(new Date(d));
    d.setDate(d.getDate() + 1);
  }
  return out;
}

// Что посоветовать по отправленному запросу.
export function nextStep(request, now) {
  if (request.status === 'done') return 'done';
  if (request.status === 'replied') return 'prepare';
  const days = (now - request.sentAt) / 86400000;
  if (days >= 7) return 'another';
  return days >= 3 ? 'remind' : 'wait';
}

// Метрика проекта: сколько реальных контактов у пользователя.
export function summary(requests) {
  return {
    sent: requests.length,
    replied: requests.filter(r => r.status !== 'sent').length,
    done: requests.filter(r => r.status === 'done').length,
  };
}
