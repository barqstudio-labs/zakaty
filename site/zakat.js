// Pure calculation logic. No DOM. Tested in tests/zakat.test.mjs.
export const RATE = 0.025;          // ربع العشر
export const GOLD_NISAB_G = 85;     // جرام ذهب عيار 21 (فتوى دار الإفتاء المصرية)
export const SILVER_NISAB_G = 595;  // جرام فضة

// Parse a user-typed amount. Commas, Arabic thousands separators (٬), spaces and thin spaces are group separators.
// Arabic decimal separator (٫) and a dot are decimals. Returns {value, error}. Empty text is value 0, no error.
export function parseAmount(v) {
  let t = String(v ?? '').trim();
  if (t === '') return { value: 0, error: false };
  t = t.replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d));
  t = t.replace(/[,٬\s\u00a0\u2009\u202f]/g, '').replace(/٫/g, '.');
  if (!/^\d*\.?\d+$|^\d+\.$/.test(t)) return { value: 0, error: true };
  const x = parseFloat(t);
  return Number.isFinite(x) ? { value: x, error: false } : { value: 0, error: true };
}
const n = (v) => parseAmount(v).value;
export const num = n;

// gold value: grams of karat K are priced as grams * price21 * K/21
export function goldValue(grams, karat, price21) {
  return n(grams) * n(price21) * (n(karat) / 21);
}

export function calculate(input) {
  const price21 = n(input.goldPrice21);
  const priceSilver = n(input.silverPrice);
  const goldItems = (input.gold || []).map(g => ({ karat: n(g.karat), grams: n(g.grams), adorn: g.use === 'adorn', value: g.use === 'adorn' ? 0 : goldValue(g.grams, g.karat, price21) }));
  const adornGrams = goldItems.filter(g => g.adorn).reduce((a, g) => a + g.grams, 0);
  const goldTotal = goldItems.reduce((s, g) => s + g.value, 0);
  const silverTotal = n(input.silverGrams) * priceSilver;
  const cash = n(input.cash);
  const trade = n(input.trade);
  const receivable = n(input.receivable);
  const debts = n(input.debts);
  const invalid = [];
  for (const k of ['goldPrice21', 'silverPrice', 'cash', 'trade', 'receivable', 'silverGrams', 'debts']) if (parseAmount(input[k]).error) invalid.push(k);
  if ((input.gold || []).some(g => parseAmount(g.grams).error)) invalid.push('gold');
  const gross = cash + goldTotal + silverTotal + trade + receivable;
  const net = Math.max(0, gross - debts);
  const netNonPositive = gross > 0 && gross - debts <= 0;
  const basis = input.basis === 'silver' ? 'silver' : 'gold';
  const nisab = basis === 'silver' ? SILVER_NISAB_G * priceSilver : GOLD_NISAB_G * price21;
  const priceMissing = nisab <= 0;
  const reached = !priceMissing && net >= nisab;
  const due = reached ? net * RATE : 0;
  return { adornGrams, invalid, netNonPositive, gross, net, debts, nisab, basis, priceMissing, reached, due, goldTotal, silverTotal, cash, trade, receivable };
}
