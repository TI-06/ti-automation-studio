import {
  compare,
  csvText,
  excel,
  limit,
  readFreight,
  sample,
  selectLines,
  type Finding,
  type Line,
} from '../../lib/tools/freight';
import { countTool } from '../../lib/tool-events';
import { bindToolResultCta } from './result-cta';

const el = <T extends HTMLElement = HTMLElement>(selector: string, root: ParentNode = document) =>
  root.querySelector<T>(selector)!;
const button = (id: string) => el<HTMLButtonElement>('#' + id);
const agree = el<HTMLInputElement>('#agree');
const scope = el<HTMLSelectElement>('#scope');
const report = el('#report');
const message = el('#message');
const cta = bindToolResultCta('freight-audit');
const currency = (n: number) => n.toLocaleString('ja-JP') + '円';
const signed = (n: number) => (n > 0 ? '＋' : '') + currency(n);
const labels = ['出荷', '請求'];
const tip = el('#tip').textContent;
let demo = false;
let findings: Finding[] = [];
let selection: Finding[] = [];
let offset = 0;

function invalidate() {
  report.hidden = true;
  cta.hide();
  findings = [];
  selection = [];
  message.textContent = '';
  el('#details').replaceChildren();
  el('#save-state').textContent = '';
}

function setup(box: HTMLFieldSetElement, side: number) {
  const file = el<HTMLInputElement>('input', box);
  const encoding = el<HTMLSelectElement>('.encoding', box);
  const columns = el('.columns', box);
  const selectors = Array.from(columns.querySelectorAll('select'));
  const state = el('.state', box);
  const preview = el('.preview', box);
  let revision = 0;
  let data: string[][] = [];
  const edits = new Map<number, Line>();
  function clear() {
    revision++;
    data = [];
    edits.clear();
    state.classList.remove('error');
    columns.hidden = true;
    state.textContent = preview.textContent = '';
    selectors.forEach((s) => s.replaceChildren());
    invalidate();
    agree.checked = false;
  }
  function showPreview() {
    const [id, amount] = selectors.map((s) => s.value);
    const first = edits.get(2);
    if (first) {
      preview.textContent = '先頭の明細（修正後）　' + first.raw + ' ／ ' + first.cost;
      return;
    }
    preview.textContent =
      id && amount
        ? '先頭の明細　' + [id, amount].map((i) => data[1][Number(i)].slice(0, 60) || '空欄').join(' ／ ')
        : '番号と運賃の列を選んでください。';
  }
  function load(bytes: Uint8Array) {
    data = readFreight(bytes, encoding.value);
    selectors.forEach((s, i) => {
      s.add(new Option(i === 2 ? '印なし' : '選択してください', ''));
      data[0].forEach((v, j) => s.add(new Option(j + 1 + '列　' + v.slice(0, 60), String(j))));
      const expected = ['送り状番号', side ? '請求運賃' : '予定運賃', '保留印'][i];
      const matches = data[0].map((v, j) => (v.trim() === expected ? j : -1)).filter((j) => j >= 0);
      if (matches.length === 1) s.value = String(matches[0]);
    });
    columns.hidden = false;
    state.textContent =
      (demo ? '見本　' : '') +
      (data.length - 1).toLocaleString('ja-JP') +
      '行を読み込みました。列を確認してください。';
    showPreview();
  }
  async function read() {
    const src = file.files?.[0];
    if (demo) reset(file);
    clear();
    const current = revision;
    if (!src) return;
    try {
      if (!/\.csv$/i.test(src.name) || !src.size || src.size > limit)
        throw Error('空でない5MB以下のCSVを選択してください。');
      const bytes = new Uint8Array(await src.arrayBuffer());
      if (revision === current) load(bytes);
    } catch (error) {
      if (revision !== current) return;
      state.classList.add('error');
      state.textContent = error instanceof Error ? error.message : 'ファイルを読み直してください。';
    }
  }
  file.onchange = encoding.onchange = read;
  selectors.forEach(
    (s) =>
      (s.onchange = () => {
        invalidate();
        edits.clear();
        agree.checked = false;
        showPreview();
      }),
  );
  function values() {
    if (!data.length) throw Error(labels[side] + 'のCSVを読み込んでください。');
    const cols = selectors.map((s) => (s.value === '' ? -1 : Number(s.value)));
    try {
      return selectLines(data, cols[0], cols[1], cols[2]).map((l) => edits.get(l.row) ?? l);
    } catch (error) {
      throw Error(labels[side] + '　' + (error as Error).message);
    }
  }
  function update(line: Line, raw: string, cost: string, held: boolean) {
    edits.set(line.row, { row: line.row, raw, cost, flag: held ? '保留' : '' });
    showPreview();
  }
  return {
    values,
    update,
    load,
    canHold: () => !!selectors[2].value,
    reset(keep?: HTMLInputElement) {
      clear();
      if (file === keep) return;
      file.value = '';
      encoding.value = 'utf-8';
    },
  };
}
const panels = Array.from(document.querySelectorAll<HTMLFieldSetElement>('.studio fieldset'), setup);
function reset(keep?: HTMLInputElement) {
  panels.forEach((p) => p.reset(keep));
  demo = false;
  scope.value = 'issues';
  el('#tip').textContent = tip;
  if (location.hash === '#sample') history.replaceState(null, '', location.pathname + location.search);
}

const dialog = el<HTMLDialogElement>('#edit');
function edit(line: Line, side: number) {
  const [raw, cost, hold] = dialog.querySelectorAll('input');
  el('h3', dialog).textContent = labels[side] + ' ' + line.row + '行目の修正';
  raw.value = line.raw.replace(/[\r\n]/g, ' ');
  cost.value = line.cost.replace(/[\r\n]/g, ' ');
  hold.checked = !!line.flag.trim();
  hold.parentElement!.hidden = !panels[side].canHold();
  el('button[type=button]', dialog).onclick = () => dialog.close();
  el('form', dialog).onsubmit = (e) => {
    e.preventDefault();
    const keepBreaks = (v: string, original: string) =>
      v === original.replace(/[\r\n]/g, ' ') ? original : v;
    panels[side].update(
      line,
      keepBreaks(raw.value, line.raw),
      keepBreaks(cost.value, line.cost),
      hold.checked,
    );
    dialog.close();
    run();
  };
  dialog.showModal();
}
dialog.onclose = () => el<HTMLFormElement>('form', dialog).reset();

function renderPage() {
  const details = el('#details');
  details.replaceChildren();
  const end = Math.min(offset + 20, selection.length);
  for (const r of selection.slice(offset, end)) {
    const block = document.createElement('section');
    const heading = document.createElement('h3');
    heading.textContent =
      (r.id || '番号不明') + '　' + r.status + (r.diff === null ? '' : '　' + signed(r.diff));
    const hint = document.createElement('p');
    hint.textContent = r.reason;
    block.append(heading, hint);
    [r.left, r.right].forEach((lines, side) => {
      let shown = 0;
      const more = document.createElement('button');
      function chunk() {
        more.remove();
        for (const line of lines.slice(shown, shown + 10)) {
          const row = document.createElement('div');
          row.className = 'line';
          const text = document.createElement('span');
          text.textContent =
            labels[side] +
            ' ' +
            line.row +
            '行　' +
            (line.raw || '空欄') +
            ' ／ ' +
            (line.cost.trim() ? line.cost + ' 円' : '空欄') +
            (line.flag.trim() ? '（保留印）' : '');
          const fix = document.createElement('button');
          fix.textContent = '修正';
          fix.setAttribute('aria-label', labels[side] + line.row + '行目を修正');
          fix.onclick = () => edit(line, side);
          row.append(text, fix);
          block.append(row);
          shown++;
        }
        if (shown < lines.length) {
          more.textContent = labels[side] + 'の続きを表示（残り' + (lines.length - shown) + '行）';
          more.onclick = chunk;
          block.append(more);
        }
      }
      chunk();
    });
    details.append(block);
  }
  button('prev').disabled = !offset;
  button('next').disabled = end === selection.length;
  button('csv').disabled = button('excel').disabled = !selection.length;
  el('#page').textContent = end ? offset + 1 + '〜' + end + ' / ' + selection.length + '件' : '対象なし';
}

function filter() {
  selection = scope.value === 'all' ? findings : findings.filter((r) => r.diff !== 0);
  offset = 0;
  el('#save-state').textContent = '';
  renderPage();
}
function run() {
  invalidate();
  try {
    const { results, totals: t, net } = compare(panels[0].values(), panels[1].values(), agree.checked);
    findings = results;
    const issues = results.filter((r) => r.diff !== 0).length;
    el('#overview').textContent =
      (demo ? 'サンプル　' : '') +
      '番号 ' +
      t.keys +
      '件 ／ 番号エラー ' +
      t.errors +
      '行 ／ 要確認 ' +
      issues +
      '件（エラー行を含む）';
    const metrics = el('.metrics');
    metrics.replaceChildren();
    for (const [name, value] of [
      ['予定合計', currency(t.planned)],
      ['請求合計', currency(t.billed)],
      ['差額合計', signed(net ?? 0)],
    ]) {
      const box = document.createElement('div');
      const amount = document.createElement('strong');
      amount.textContent = net === null ? '算出不可' : value;
      box.append(name, amount);
      metrics.append(box);
    }
    el('#breakdown').textContent =
      '比較可 ' +
      t.count +
      '件 ／ 一致 ' +
      (t.count - t.over - t.under) +
      '件' +
      (t.count
        ? ' ／ 超過 ' + t.over + '件 ' + signed(t.plus) + ' ／ 未満 ' + t.under + '件 ' + signed(t.minus)
        : '');
    if (!issues) scope.value = 'all';
    filter();
    report.hidden = false;
    cta.show();
    countTool('freight-audit', demo ? 'sample' : 'result');
    el('h2', report).focus();
  } catch (error) {
    message.textContent = (error as Error).message;
    message.focus();
  }
}

async function save(asExcel: boolean) {
  const list = selection;
  const state = el('#save-state');
  const name = (demo ? 'sample-' : '') + 'freight-' + scope.value;
  button('csv').disabled = button('excel').disabled = true;
  state.textContent = '保存の準備中…';
  try {
    const blob = asExcel
      ? new Blob([await excel(list)], {
          type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        })
      : new Blob([csvText(list)], { type: 'text/csv;charset=utf-8' });
    if (list !== selection) return;
    const a = document.createElement('a');
    a.download = name + (asExcel ? '.xlsx' : '.csv');
    a.href = URL.createObjectURL(blob);
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    state.textContent = '保存先をご確認ください。';
  } catch {
    if (list === selection) state.textContent = '保存できません。件数を減らすか形式を変えてください。';
  } finally {
    if (list === selection) button('csv').disabled = button('excel').disabled = false;
  }
}

button('sample').onclick = () => {
  if (
    !demo &&
    Array.from(document.querySelectorAll<HTMLInputElement>('.studio input[type=file]')).some(
      (f) => f.files?.length,
    ) &&
    !confirm('入力を消してサンプルに替えますか？')
  )
    return;
  reset();
  demo = true;
  el('#tip').textContent = '架空のサンプルです。「最初から」で解除し、両方のCSVを選び直してください。';
  panels.forEach((p, i) => p.load(new TextEncoder().encode(sample[i])));
  agree.checked = true;
  run();
};
button('clear').onclick = () => reset();
button('run').onclick = run;
button('excel').onclick = () => save(true);
button('csv').onclick = () => save(false);
button('next').onclick = () => {
  offset += 20;
  renderPage();
  el('#details').focus();
};
button('prev').onclick = () => {
  offset -= 20;
  renderPage();
  el('#details').focus();
};
agree.onchange = invalidate;
scope.onchange = filter;
if (location.hash === '#sample') button('sample').click();
