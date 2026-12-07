/** Малки помощни функции за форматиране на числа в интерфейса. */

/** Процент от дроб (0.4639 -> "46.39%"). */
export const pct = (v: number, digits = 2): string => (v * 100).toFixed(digits) + "%";

/** Процент от вече изчислено процентно число (46.39 -> "46.39%"). */
export const pctRaw = (v: number, digits = 2): string => v.toFixed(digits) + "%";

/** Процент със знак (+2.43% / -1.10%). */
export const signedPctRaw = (v: number, digits = 2): string =>
  (v >= 0 ? "+" : "") + v.toFixed(digits) + "%";

/** Число с фиксиран брой знаци. */
export const num = (v: number, digits = 2): string =>
  Number.isFinite(v) ? v.toFixed(digits) : "—";

/** Знак пред число (за печалба/загуба). */
export const signed = (v: number, digits = 2): string =>
  (v >= 0 ? "+" : "") + num(v, digits);

/** Кратка локализирана дата (dd.mm.yyyy). */
export const shortDate = (d: Date): string =>
  `${String(d.getDate()).padStart(2, "0")}.${String(d.getMonth() + 1).padStart(2, "0")}.${d.getFullYear()}`;
