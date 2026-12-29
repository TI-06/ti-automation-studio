import { jobs } from "./catalog.mjs";
import { prepare } from "./mapping.mjs";
import { countTool } from "../lib/tool-events.ts";
import { fields } from "./engine.mjs";
const root = document.querySelector("[data-studio]"),
  i = Number(root.dataset.studio),
  job = jobs[i];
const related = root.querySelector("[data-related]");
const desk = root.querySelector("#desk"),
  feedback = root.querySelector("#feedback");
const esc = (v) =>
  String(v ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
const btn = (a, label, j = "", cl = "") =>
  '<button class="' +
  cl +
  '" data-act="' +
  a +
  '" data-j="' +
  j +
  '">' +
  esc(label) +
  "</button>";
const select = (attrs, choices, val) =>
  "<select " +
  attrs +
  ">" +
  choices
    .map((x) => {
      const [k, label] = Array.isArray(x) ? x : [x, x];
      return (
        '<option value="' +
        esc(k) +
        '" ' +
        (String(k) === String(val) ? "selected" : "") +
        ">" +
        esc(label) +
        "</option>"
      );
    })
    .join("") +
  "</select>";
const table = (cols, rows) =>
  '<div class="scroll" tabindex="0"><table><thead><tr>' +
  cols.map((c) => '<th scope="col">' + esc(c) + "</th>").join("") +
  "</tr></thead><tbody>" +
  rows
    .map(
      (row) =>
        "<tr>" +
        cols
          .map(
            (c, j) => '<td data-col="' + esc(c) + '">' + esc(row[j]) + "</td>",
          )
          .join("") +
        "</tr>",
    )
    .join("") +
  "</tbody></table></div>";
const localTime = () =>
  new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16)
    .replace("T", " ");
const defaults = () => ({
  end: localTime().slice(0, 10),
  duration: 60,
  assign: {},
  spec: [],
  client: "",
  now: localTime(),
});
let files = [],
  opt = defaults(),
  result,
  example = false,
  active = 0,
  filter = "",
  page = 0,
  busy = false,
  cancel,
  query = "";
const config = () => ({ map: {}, head: 0, sheet: 0, encoding: "", sep: "," });
function feedbackText(s) {
  feedback.textContent = s;
}
function task(op, ...args) {
  return new Promise((resolve, reject) => {
    const w = new Worker(new URL("./worker.mjs", import.meta.url), {
      type: "module",
    });
    const done = () => {
      w.terminate();
      cancel = null;
    };
    cancel = () => {
      done();
      reject(Error("処理を中止しました。"));
    };
    feedback.innerHTML = "処理中です　" + btn("cancel", "中止");
    w.onerror = () => {
      done();
      reject(
        Error("処理できませんでした。ファイルを分割して再度お試しください。"),
      );
    };
    w.onmessage = ({ data }) => {
      done();
      data.error ? reject(Error(data.error)) : resolve(data.value);
    };
    w.postMessage({ op, args });
  });
}
function save(bytes, name) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([bytes], { type: "application/octet-stream" }),
  );
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
function reset() {
  files = [];
  result = null;
  opt = defaults();
  example = false;
  active = page = 0;
  filter = query = "";
}
function headers(f) {
  return prepare(f.data, f.cfg);
}
function updateSpec() {
  if (i !== 2) return;
  const sample = files[2];
  if (sample)
    opt.spec = headers(sample).map((title) => ({
      title,
      field: fields.includes(title) ? title : "",
      fixed: "",
      limit: "",
      required: false,
    }));
}
function clientList() {
  const f = files[1];
  if (!f) return [];
  const k = headers(f).indexOf(f.cfg.map.取引先ID ?? "取引先ID");
  return [
    ...new Set(
      f.data.rows
        .slice(f.cfg.head + 1)
        .map((r) => String(r[k] ?? "").trim())
        .filter(Boolean),
    ),
  ];
}
function conditions() {
  const checkbox = (k, s) =>
    '<label class="tick"><input type="checkbox" data-opt="' +
    k +
    '" ' +
    (opt[k] ? "checked" : "") +
    ">" +
    s +
    "</label>";
  if (i === 1)
    return (
      '<label>締日（当日を含む）<input type="date" data-opt="end" value="' +
      esc(opt.end) +
      '"></label>' +
      checkbox("noReship", "返品分は再納品しない（全注文共通）")
    );
  if (i === 3)
    return (
      checkbox("sameTime", "仕込みと同時刻に届く材料を使用可能とする") +
      "<p>発注予定分の余りは次の仕込みに繰り越します。納期と発注締切は別途確認してください。</p>"
    );
  if (i === 4)
    return (
      '<label>清掃に必要な分数<input type="number" min="1" data-opt="duration" value="' +
      esc(opt.duration) +
      '"></label><p>施設の現地時刻で比較します。新しい予約表から消えた行は手動で確認してください。</p>'
    );
  if (i === 2) {
    const list = clientList();
    return (
      "<label>取引先" +
      select(
        'data-opt="client"',
        [["", "選択してください"], ...list],
        opt.client,
      ) +
      "</label>" +
      checkbox("sjis", "納品用CSVをShift_JISにする（標準はUTF-8 BOM付き）") +
      "<h3>納品CSVの列順</h3>" +
      opt.spec
        .map(
          (s, j) =>
            '<div class="spec"><label>' +
            esc(s.title) +
            select(
              'data-target="field" data-n="' + j + '"',
              [["", "選択"], ...fields],
              s.field,
            ) +
            '</label><label>固定値<input data-target="fixed" data-n="' +
            j +
            '" value="' +
            esc(s.fixed) +
            '" ' +
            (s.field === "固定値" ? "" : "disabled") +
            '></label><label>最大文字数<input type="number" min="1" data-target="limit" data-n="' +
            j +
            '" value="' +
            esc(s.limit) +
            '"></label><label class="tick"><input type="checkbox" data-target="required" data-n="' +
            j +
            '" ' +
            (s.required ? "checked" : "") +
            ">必須</label></div>",
        )
        .join("")
    );
  }
  return "<p>重複があれば、結果画面で作業員の配置先を選べます。休暇表を省略すると全員出勤として扱います。</p>";
}
function source(t, j) {
  const f = files[j];
  let ui =
    '<article data-drop="' +
    j +
    '"><small>資料 0' +
    (j + 1) +
    "</small><h3>" +
    t.name +
    "</h3><p>" +
    esc(f ? f.name : t.cols.join(" ・ ")) +
    '</p><label class="pick">' +
    (f ? "差し替える" : "ファイルを選択") +
    '<input type="file" data-file="' +
    j +
    '" accept="' +
    (i === 2 && j === 2 ? ".csv" : ".xlsx,.xlsm,.csv") +
    '"></label>' +
    btn("template", "見本を保存", j);
  if (!f) return ui + "</article>";
  ui += btn("remove", "外す", j);
  return ui + "</article>";
}
function mapping(t, j) {
  const f = files[j];
  if (!f) return "";
  const { data, cfg } = f;
  let h = [],
    error = "";
  try {
    h = headers(f);
  } catch (e) {
    error = e.message;
  }
  const csv = /\.csv$/i.test(f.name);
  return (
    "<details " +
    (j === active || error ? "open" : "") +
    "><summary>" +
    esc(t.name) +
    "　／　見出し以降 " +
    Math.max(0, data.rows.length - cfg.head - 1) +
    ' 行</summary><div class="row">' +
    (csv
      ? "<label>文字コード" +
        select(
          'data-cfg="encoding" data-j="' + j + '"',
          [
            ["", "自動"],
            ["utf-8", "UTF-8"],
            ["shift_jis", "Shift_JIS"],
          ],
          cfg.encoding,
        ) +
        "</label><label>区切り" +
        select(
          'data-cfg="sep" data-j="' + j + '"',
          [
            [",", "カンマ"],
            ["\t", "タブ"],
            [";", "セミコロン"],
          ],
          cfg.sep,
        ) +
        "</label>"
      : "<label>シート" +
        select(
          'data-cfg="sheet" data-j="' + j + '"',
          data.names.map((s, k) => [k, s]),
          cfg.sheet,
        ) +
        "</label>") +
    '<label>見出し行<input type="number" min="1" max="' +
    data.rows.length +
    '" data-cfg="head" data-j="' +
    j +
    '" value="' +
    (cfg.head + 1) +
    '"></label></div><p>' +
    esc(data.info) +
    "　" +
    esc(error) +
    "</p>" +
    (h.length
      ? (i === 2 && j === 2
          ? ""
          : '<div class="mapping">' +
            t.cols
              .map(
                (col) =>
                  "<label>" +
                  esc(col) +
                  select(
                    'data-map="' + esc(col) + '" data-j="' + j + '"',
                    [["", "選択してください"], ...h],
                    cfg.map[col] ?? col,
                  ) +
                  "</label>",
              )
              .join("") +
            "</div>") + table(h, data.rows.slice(cfg.head + 1, cfg.head + 6))
      : "") +
    "</details>"
  );
}
function render() {
  const loaded = job.inputs.some((_, j) => files[j]);
  let extra = "";
  try {
    extra = conditions();
  } catch {
    extra = "見出しを指定してください";
  }
  desk.innerHTML =
    (example
      ? '<div class="notice">サンプルを表示中。手元のファイルを使うには「最初から」を押してください。</div>'
      : "") +
    '<h2><em>01</em>資料を選ぶ</h2><div class="sources">' +
    job.inputs.map(source).join("") +
    "</div>" +
    (loaded
      ? "<h2><em>02</em>列と条件を確認</h2>" +
        job.inputs.map(mapping).join("") +
        '<div class="conditions">' +
        extra +
        '</div><div class="row">' +
        btn("run", "結果を確認　→", "", "solid") +
        btn("settings", "列設定を保存") +
        '<label class="pick">設定を読込<input type="file" data-settings accept=".json"></label></div>'
      : '<p class="guide">各欄へファイルをドロップできます。「見本を保存」で入力例をダウンロードできます。</p>') +
    '<div id="results" tabindex="-1"></div>';
  if (result) show();
  related.hidden = !result;
}
function show() {
  const { summary, choices, rows } = result;
  const area = desk.querySelector("#results");
  area.innerHTML =
    '<h2><em>03</em>結果を確認</h2><div class="metrics">' +
    summary
      .map(
        ([k, v]) => "<div>" + esc(k) + "<strong>" + esc(v) + "</strong></div>",
      )
      .join("") +
    "</div>" +
    (choices.length
      ? '<h3>掛け持ちの配置先</h3><div class="mapping">' +
        choices
          .map(
            ({ id, label, items }, j) =>
              "<label>" +
              esc(label) +
              select(
                'data-person="' + j + '"',
                [["", "未確定"], ...items],
                opt.assign[id],
              ) +
              "</label>",
          )
          .join("") +
        "</div>"
      : "") +
    '<div class="row"><label>判定' +
    select(
      "data-filter",
      [["", "すべて"], ...new Set(rows.map((r) => r[0]))],
      filter,
    ) +
    '</label><label>明細内検索<input data-search value="' +
    esc(query) +
    '" placeholder="品番や管理番号など"></label></div><div id="lines"></div>' +
    '<h2><em>04</em>ファイルを保存</h2><div class="row">' +
    btn("excel", "確認用Excel（全件）", "", "solid") +
    btn("csv", "絞り込み結果のCSV") +
    (result.delivery ? btn("delivery", "納品用CSV（全件）", "", "solid") : "") +
    (i === 4 ? btn("copy", "表示対象の連絡文をコピー") : "") +
    "</div>" +
    (i === 2 && !result.delivery
      ? "<p>保留があるため納品用CSVを停止しています。対応表または注文を修正してください。</p>"
      : "");
  if (result.preview) {
    const details = document.createElement("details");
    details.innerHTML =
      "<summary>納品用CSVの先頭5件を確認</summary>" +
      table(result.preview[0], result.preview.slice(1, 6));
    area.querySelector("#lines").after(details);
  }
  lines();
}
function visible() {
  return result.rows.filter(
    (r) =>
      (!filter || r[0] === filter) &&
      (!query ||
        r.some((v) => String(v).toLowerCase().includes(query.toLowerCase()))),
  );
}
function lines() {
  const rows = visible();
  desk.querySelector("#lines").innerHTML =
    "<p>" +
    rows.length +
    "件中 " +
    (rows.length ? page * 30 + 1 : 0) +
    "〜" +
    Math.min(rows.length, (page + 1) * 30) +
    "件</p>" +
    table(result.cols, rows.slice(page * 30, page * 30 + 30)) +
    (page ? btn("prev", "前へ") : "") +
    ((page + 1) * 30 < rows.length ? btn("next", "次へ") : "");
}
async function loadFile(j, file, cfg = config()) {
  if (example)
    throw Error("サンプルを終了するには「最初から」を押してください。");
  if (i === 2 && j === 2 && !/\.csv$/i.test(file.name))
    throw Error("見本はCSVを選択してください");
  if (i === 2 && j === 1) opt.client = "";
  active = j;
  result = null;
  files[j] = null;
  opt.assign = {};
  if (i === 2 && j === 2) opt.spec = [];
  render();
  const data = await task("readFile", file, cfg);
  files[j] = { name: file.name, file, data, cfg };
  if (i === 2 && j === 2)
    try {
      updateSpec();
    } catch {}
  render();
}
async function run() {
  result = null;
  related.hidden = true;
  desk.querySelector("#results")?.replaceChildren();
  page = 0;
  filter = query = "";
  opt.now = localTime();
  result = await task("run", i, files, opt);
  countTool(job.slug, example ? "sample" : "result");
  render();
  desk.inert = false;
  desk.querySelector("#results").focus();
}
async function action(a, j) {
  if (a === "clear") {
    reset();
    render();
  }
  if (a === "demo") {
    if (
      files.some(Boolean) &&
      !example &&
      !confirm("読込中の資料を外して見本に切り替えますか？")
    )
      return;
    reset();
    example = true;
    opt.end = "2026-12-25";
    opt.client = "A社";
    files = job.inputs.map((t) => ({
      name: t.name + ".csv",
      data: { names: ["CSV"], rows: [t.cols, ...t.rows], info: "架空データ" },
      cfg: config(),
    }));
    updateSpec();
    render();
    await run();
  }
  if (a === "remove") {
    files[j] = null;
    result = null;
    opt.assign = {};
    if (i === 2 && j === 2) opt.spec = [];
    render();
  }
  if (a === "template") {
    const t = job.inputs[j];
    save(await task("csv", [t.cols, ...t.rows]), t.name + ".csv");
  }
  if (a === "settings") {
    if (!job.inputs.every((t, j) => files[j] || t.name.includes("任意")))
      throw Error("必要なファイルをすべて選択してください。");
    const settings = files.map((f) =>
      f ? { headers: headers(f), map: f.cfg.map } : null,
    );
    save(
      JSON.stringify({
        job: job.slug,
        version: 1,
        settings,
        spec: opt.spec.map(({ title, field, required, limit }) => ({
          title,
          field,
          required,
          limit,
        })),
      }),
      "列設定.json",
    );
  }
  if (a === "run") await run();
  if (a === "excel") {
    const { cols, rows, summary } = result;
    const conditions = [
      ["項目", "内容"],
      ["ツール", job.title],
      ["資料", example ? "サンプル" : "取込ファイル"],
      ...summary,
      ...Object.entries(opt)
        .filter(([k]) =>
          [
            ["now"],
            ["end", "noReship"],
            ["client", "sjis"],
            ["sameTime", "now"],
            ["duration"],
          ][i].includes(k),
        )
        .map(([k, v]) => [
          {
            end: "締日",
            noReship: "再納品なし",
            sameTime: "同時入荷使用",
            client: "取引先",
            duration: "必要分数",
            now: "判定日時",
            sjis: "Shift_JIS",
          }[k],
          String(v),
        ]),
    ];
    const sheets = [
      ["確認明細", [cols, ...rows]],
      ["条件", conditions],
      ["保留", [cols, ...rows.filter((r) => r[0] === "保留")]],
    ];
    if (i === 0 && !rows.some((r) => r[0] === "保留"))
      sheets.unshift([
        "応援依頼",
        [
          cols.slice(1, 8),
          ...rows.filter((r) => r[0] === "要応援").map((r) => r.slice(1, 8)),
        ],
      ]);
    if (i === 2 && result.delivery)
      sheets.push(["納品プレビュー", result.preview]);
    save(await task("workbook", sheets), job.title + ".xlsx");
  }
  if (a === "csv") {
    const rows = visible();
    if (!rows.length) throw Error("対象行がありません");
    save(await task("csv", [result.cols, ...rows]), job.title + ".csv");
  }
  if (a === "delivery" && result.delivery)
    save(result.delivery, (example ? "見本_" : "") + "納品.csv");
  if (a === "copy") {
    const entries = visible()
      .map((r) => Object.fromEntries(result.cols.map((c, j) => [c, r[j]])))
      .filter((r) => ["要確認", "未手配"].includes(r.判定));
    if (
      !entries.length ||
      new Set(entries.map((r) => r.担当)).size > 1 ||
      entries.some((r) => r.担当.includes("、"))
    )
      throw Error("担当者を1人に絞り、未手配・要確認の行を選んでください");
    await navigator.clipboard.writeText(
      "以下の清掃予定をご確認ください。\n" +
        entries
          .map(
            (r) =>
              r.施設 +
              " " +
              (r.新室 || r.旧室) +
              "号室　旧退室 " +
              (r.旧退室 || "なし") +
              " → " +
              r.新退室 +
              "　" +
              r.確認内容,
          )
          .join("\n"),
    );
    return "連絡文をコピーしました。送信前に内容と宛先をご確認ください。";
  }
  if (a === "next" || a === "prev") {
    page += a === "next" ? 1 : -1;
    lines();
  }
}
async function change(e) {
  const el = e.target,
    d = el.dataset,
    j = Number(d.j ?? d.file),
    v = el.type === "checkbox" ? el.checked : el.value;
  if (d.search !== undefined) return;
  if (d.filter !== undefined) {
    filter = v;
    page = 0;
    lines();
    return;
  }
  if (d.person !== undefined) {
    opt.assign[result.choices[+d.person].id] = v;
    await run();
    return;
  }
  result = null;
  related.hidden = true;
  desk.querySelector("#results")?.replaceChildren();
  if (d.file !== undefined && el.files[0]) return loadFile(j, el.files[0]);
  if (d.settings !== undefined && el.files[0]) {
    const file = el.files[0];
    if (file.size > 500000) throw Error("列設定は500KBまでです");
    const p = JSON.parse(await file.text());
    if (
      p.job !== job.slug ||
      p.version !== 1 ||
      !files.every(
        (f, k) =>
          !f ||
          JSON.stringify(headers(f)) === JSON.stringify(p.settings[k]?.headers),
      )
    )
      throw Error("設定の対象または見出しが一致しません");
    const mapped = files.map(
      (f, k) =>
        f &&
        Object.fromEntries(
          job.inputs[k].cols.map((c) => [c, String(p.settings[k].map[c] ?? c)]),
        ),
    );
    const proposed = opt.spec.map((s, k) => ({
      ...s,
      field: String(p.spec[k].field),
      required: !!p.spec[k].required,
      limit: String(p.spec[k].limit || ""),
      fixed: "",
    }));
    files.forEach((f, k) => {
      if (f) f.cfg.map = mapped[k];
    });
    opt.spec = proposed;
    opt.client = "";
    opt.assign = {};
  }
  if (d.opt) opt[d.opt] = d.opt === "duration" ? +v : v;
  if (d.target) opt.spec[d.n][d.target] = v;
  if (d.map) {
    if (i === 2 && j === 1) opt.client = "";
    files[j].cfg.map[d.map] = v;
    opt.assign = {};
  }
  if (d.cfg) {
    if (i === 2 && j === 1) opt.client = "";
    const f = files[j];
    f.cfg[d.cfg] =
      d.cfg === "sheet" ? +v : d.cfg === "head" ? Math.max(0, +v - 1) : v;
    f.cfg.map = {};
    opt.assign = {};
    if (d.cfg !== "head" && !example) return loadFile(j, f.file, f.cfg);
    if (i === 2 && j === 2) {
      opt.spec = [];
      try {
        updateSpec();
      } catch {}
    }
  }
  if (d.opt || (d.target && d.target !== "field")) return;
  render();
}
async function guard(fn) {
  if (busy) return;
  busy = true;
  desk.inert = true;
  feedbackText("");
  try {
    feedbackText((await fn()) || "");
  } catch (e) {
    feedbackText(e.message);
    feedback.focus();
  } finally {
    busy = false;
    desk.inert = false;
  }
}
root.addEventListener("click", (e) => {
  const b = e.target.closest("[data-act]");
  if (!b) return;
  if (b.dataset.act === "cancel") return cancel?.();
  guard(() => action(b.dataset.act, Number(b.dataset.j)));
});
desk.addEventListener("change", (e) => guard(() => change(e)));
desk.addEventListener("input", (e) => {
  if (e.target.hasAttribute("data-search")) {
    query = e.target.value;
    page = 0;
    lines();
  }
});
desk.ondragover = (e) => e.preventDefault();
desk.ondrop = (e) => {
  e.preventDefault();
  const card = e.target.closest("[data-drop]");
  if (card && e.dataTransfer.files.length === 1)
    guard(() => loadFile(+card.dataset.drop, e.dataTransfer.files[0]));
};
render();
if (location.hash === "#sample") guard(() => action("demo"));
