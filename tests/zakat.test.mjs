import assert from 'node:assert/strict';
import { calculate, goldValue, num, parseAmount, GOLD_NISAB_G } from '../site/zakat.js';
let pass = 0; const t = (name, fn) => { fn(); pass++; console.log('ok', name); };

t('nisab gold = 85 g x price21', () => {
  const r = calculate({ goldPrice21: 4000, cash: 0 });
  assert.equal(r.nisab, 340000);
});
t('below nisab -> no zakat', () => {
  const r = calculate({ goldPrice21: 4000, cash: 339999 });
  assert.equal(r.reached, false); assert.equal(r.due, 0);
});
t('exactly nisab -> zakat 2.5%', () => {
  const r = calculate({ goldPrice21: 4000, cash: 340000 });
  assert.equal(r.reached, true); assert.equal(r.due, 8500);
});
t('debts reduce net', () => {
  const r = calculate({ goldPrice21: 4000, cash: 400000, debts: 100000 });
  assert.equal(r.net, 300000); assert.equal(r.reached, false);
});
t('gold 18k valued proportionally', () => {
  assert.equal(goldValue(21, 18, 4000), 21 * 4000 * 18 / 21);
  const r = calculate({ goldPrice21: 4200, gold: [{ karat: 24, grams: 10 }, { karat: 18, grams: 21 }] });
  assert.equal(Math.round(r.goldTotal), Math.round(10*4200*24/21 + 21*4200*18/21));
});
t('silver basis uses 595 g', () => {
  const r = calculate({ basis: 'silver', silverPrice: 50, cash: 29750 });
  assert.equal(r.nisab, 29750); assert.equal(r.reached, true); assert.equal(r.due, 743.75);
});
t('missing price -> flagged, no zakat', () => {
  const r = calculate({ cash: 1e9 });
  assert.equal(r.priceMissing, true); assert.equal(r.due, 0);
});
t('arabic digits and comma decimal', () => {
  assert.equal(num('١٢٣٫٥'), 123.5);
  assert.equal(num('-5'), 0); assert.equal(num('abc'), 0);
});
t('constants', () => assert.equal(GOLD_NISAB_G, 85));

t('group separators', () => {
  for (const [v, x] of [['1,000', 1000], ['1,000,000', 1000000], ['١٬٠٠٠', 1000], ['1 000', 1000], ['1,000.50', 1000.5], ['1٫5', 1.5], ['1\u00a0000', 1000]]) assert.equal(parseAmount(v).value, x, v);
});
t('invalid input is an error not silent zero', () => {
  for (const v of ['abc', '-5', '1.2.3', '12k']) assert.equal(parseAmount(v).error, true, v);
  assert.deepEqual(calculate({ goldPrice21: 4000, cash: 'xx' }).invalid, ['cash']);
});
t('debts >= assets flagged', () => { const r = calculate({ goldPrice21: 4000, cash: 100, debts: 500 }); assert.equal(r.netNonPositive, true); });
t('adornment gold excluded', () => {
  const r = calculate({ goldPrice21: 4000, gold: [{ karat: 21, grams: 100, use: 'adorn' }, { karat: 21, grams: 90 }] });
  assert.equal(r.goldTotal, 360000); assert.equal(r.adornGrams, 100);
});
console.log(pass + ' tests passed');
