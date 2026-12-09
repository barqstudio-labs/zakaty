import { calculate, num, GOLD_NISAB_G, SILVER_NISAB_G } from './zakat.js';

const KEY = 'zakaty:v1';
const $ = (id) => document.getElementById(id);
const fields = ['goldPrice21', 'silverPrice', 'cash', 'trade', 'receivable', 'silverGrams', 'debts'];
const arNum = (v) => String(v).replace(/[0-9]/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
const fmt = (v) => new Intl.NumberFormat('ar-EG', { maximumFractionDigits: 2, minimumFractionDigits: 0 }).format(v);
const egp = (v) => fmt(v) + ' جنيه';

let state = { basis: 'gold', gold: [] };
try { state = { ...state, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { /* ignore corrupt storage */ }
if (!Array.isArray(state.gold)) state.gold = [];

function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage may be blocked */ } }

function renderGoldRows() {
  const box = $('goldRows');
  box.textContent = '';
  state.gold.forEach((g, i) => {
    const row = document.createElement('div');
    row.className = 'goldrow';
    const l1 = document.createElement('label');
    l1.append('العيار');
    const sel = document.createElement('select');
    [24, 21, 18, 14].forEach((k) => { const o = document.createElement('option'); o.value = k; o.textContent = 'عيار ' + arNum(k); if (Number(g.karat) === k) o.selected = true; sel.append(o); });
    sel.addEventListener('change', () => { state.gold[i].karat = Number(sel.value); save(); update(); });
    l1.append(sel);
    const l2 = document.createElement('label');
    l2.append('الجرامات');
    const inp = document.createElement('input');
    inp.setAttribute('inputmode', 'decimal'); inp.setAttribute('autocomplete', 'off'); inp.placeholder = '٠';
    inp.value = g.grams || '';
    inp.addEventListener('input', () => { state.gold[i].grams = inp.value; save(); update(); });
    l2.append(inp);
    const l3 = document.createElement('label');
    l3.append('النية');
    const use = document.createElement('select');
    [['saving', 'ادخار (يُحسب)'], ['adorn', 'زينة (لا يُحسب)']].forEach(([v, t]) => { const o = document.createElement('option'); o.value = v; o.textContent = t; if ((g.use || 'saving') === v) o.selected = true; use.append(o); });
    use.addEventListener('change', () => { state.gold[i].use = use.value; save(); update(); });
    l3.append(use);
    const del = document.createElement('button');
    del.type = 'button'; del.textContent = '✕'; del.setAttribute('aria-label', 'حذف سطر الذهب');
    del.addEventListener('click', () => { state.gold.splice(i, 1); save(); renderGoldRows(); update(); });
    row.append(l1, l2, l3, del);
    box.append(row);
  });
}

function summaryText(r) {
  const lines = ['حساب الزكاة (زكاتي)'];
  lines.push('إجمالي المال: ' + egp(r.gross));
  if (r.debts) lines.push('ديون حالّة: ' + egp(r.debts));
  lines.push('الصافي: ' + egp(r.net));
  lines.push('النصاب: ' + egp(r.nisab) + (r.basis === 'silver' ? ' (٥٩٥ جرام فضة)' : ' (٨٥ جرام ذهب عيار ٢١)'));
  lines.push(r.reached ? 'الزكاة الواجبة (٢٫٥٪): ' + egp(r.due) : 'لم يبلغ النصاب، لا زكاة الآن.');
  lines.push('أداة حسابية مش فتوى، والحول لازم تتأكد منه بنفسك.');
  return lines.join('\n');
}

let lastResult = null;
function update() {
  const input = { basis: state.basis, gold: state.gold };
  fields.forEach((f) => { input[f] = $(f).value; });
  const r = calculate(input);
  lastResult = r;
  const body = $('resultBody');
  body.textContent = '';
  const add = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; e.textContent = text; body.append(e); return e; };
  if (r.priceMissing) {
    add('div', 'warn', r.basis === 'silver' ? 'اكتب سعر جرام الفضة عشان النصاب يتحسب.' : 'اكتب سعر جرام الذهب عيار ٢١ عشان النصاب يتحسب.');
  }
  if (r.invalid.length) add('div', 'warn', 'في خانة قيمتها مش مفهومة (اكتب أرقام موجبة بس، والفاصلة للآلاف مسموحة). الحساب تحت ما بيحسبش الخانة دي.');
  if (!r.priceMissing) {
    if (r.netNonPositive) add('div', 'big no', 'الصافي صفر أو أقل، فلا زكاة مستحقة');
    else if (r.reached) add('div', 'big', 'الزكاة: ' + egp(r.due));
    else add('div', 'big no', r.net > 0 ? 'لم يبلغ النصاب' : 'أدخل بياناتك');
  }
  const need = [];
  const hasGold = state.gold.some((g) => num(g.grams) > 0);
  if (hasGold && num($('goldPrice21').value) <= 0) need.push('ذهبك محتاج سعر عيار ٢١.');
  if (num($('silverGrams').value) > 0 && num($('silverPrice').value) <= 0) need.push('فضتك محتاجة سعر الجرام.');
  need.forEach((m) => add('div', 'warn', m));
  const tbl = document.createElement('table');
  [['نقود', r.cash], ['ذهب', r.goldTotal], ['فضة', r.silverTotal], ['عروض تجارة', r.trade], ['ديون ليك', r.receivable], ['الإجمالي', r.gross], ['ديون عليك', -r.debts], ['الصافي', r.net], ['النصاب', r.nisab]].forEach(([k, v]) => {
    const tr = document.createElement('tr'); const a = document.createElement('td'); const b = document.createElement('td');
    a.textContent = k; b.textContent = (v < 0 ? '-' : '') + fmt(Math.abs(v)); tr.append(a, b); tbl.append(tr);
  });
  body.append(tbl);
  add('p', 'hint', 'النصاب = ' + (r.basis === 'silver' ? arNum(SILVER_NISAB_G) + ' جرام فضة' : arNum(GOLD_NISAB_G) + ' جرام ذهب عيار ٢١') + ' × سعر الجرام اللي كتبته. المعدل ٢٫٥٪.');
}

fields.forEach((f) => {
  $(f).value = state[f] || '';
  $(f).addEventListener('input', () => { state[f] = $(f).value; save(); update(); });
});
document.querySelectorAll('input[name=basis]').forEach((r) => {
  r.checked = r.value === state.basis;
  r.addEventListener('change', () => { if (r.checked) { state.basis = r.value; save(); update(); } });
});
$('addGold').addEventListener('click', () => { state.gold.push({ karat: 21, grams: '', use: 'saving' }); save(); renderGoldRows(); update(); });
const status = (m) => { $('status').textContent = m; };
$('copy').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(summaryText(lastResult)); status('اتنسخ الملخص.'); } catch { status('المتصفح منع النسخ. حدّد النص بإيدك.'); }
});
$('share').addEventListener('click', () => {
  window.open('https://wa.me/?text=' + encodeURIComponent(summaryText(lastResult)), '_blank', 'noopener');
});
const confirmDialog = $('confirmDialog');
function askConfirm(text, onYes) {
  $('confirmText').textContent = text;
  const run = () => {
    confirmDialog.removeEventListener('close', run);
    if (confirmDialog.returnValue === 'yes') onYes();
  };
  confirmDialog.addEventListener('close', run);
  if (typeof confirmDialog.showModal === 'function') confirmDialog.showModal();
  else confirmDialog.setAttribute('open', '');
}
$('confirmNo').addEventListener('click', () => {
  if (typeof confirmDialog.close === 'function') confirmDialog.close('no');
  else confirmDialog.removeAttribute('open');
});

$('reset').addEventListener('click', () => {
  askConfirm('تمسح كل البيانات المحفوظة على الجهاز؟', () => {
    state = { basis: 'gold', gold: [] }; try { localStorage.removeItem(KEY); } catch { /* ignore */ }
    fields.forEach((f) => { $(f).value = ''; });
    document.querySelectorAll('input[name=basis]').forEach((r) => { r.checked = r.value === 'gold'; });
    renderGoldRows(); update(); status('اتمسحت البيانات.');
  });
});

renderGoldRows();
update();
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').then((reg) => {
    const show = () => {
      if ($('updateBar')) return;
      const bar = document.createElement('div');
      bar.id = 'updateBar'; bar.setAttribute('role', 'status');
      bar.style.cssText = 'position:fixed;left:8px;right:8px;bottom:8px;z-index:9999;background:#0f5c4a;color:#fff;padding:10px 12px;border-radius:10px;display:flex;gap:10px;align-items:center;justify-content:space-between';
      const m = document.createElement('span'); m.textContent = 'نسخة جديدة متاحة';
      const b = document.createElement('button'); b.type = 'button'; b.textContent = 'حدّث';
      b.style.cssText = 'padding:8px 14px;border:0;border-radius:8px;background:#fff;color:#0f5c4a;font:inherit';
      b.onclick = () => { if (reg.waiting) reg.waiting.postMessage('skipWaiting'); else location.reload(); };
      bar.append(m, b); document.body.append(bar);
    };
    if (reg.waiting && navigator.serviceWorker.controller) show();
    reg.addEventListener('updatefound', () => {
      const w = reg.installing;
      if (w) w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) show(); });
    });
  }).catch(() => {});
  let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (reloaded) return; reloaded = true; location.reload(); });
}
