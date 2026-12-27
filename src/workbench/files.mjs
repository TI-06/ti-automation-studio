import * as X from "xlsx";
import { ZipReader, Uint8ArrayReader } from "@zip.js/zip.js";
import {
  checkedWorkbookArea,
  checkedRowWidth,
} from "../lib/tools/sheet-range.ts";
import { assertCsvTextSafe } from "../lib/tools/csv-safety.ts";
export { mapTables } from "./mapping.mjs";
const fail = (m) => {
  throw Error(m);
};
function parseCsv(text, sep) {
  if (!text.trim() || text.includes("\0"))
    fail("空のファイルまたは非対応形式です");
  const rows = [];
  let row = [],
    v = "",
    quoted = false,
    closed = false;
  const push = () => {
    row.push(v);
    v = "";
    closed = false;
    if (row.length > 256) fail("256列までです");
  };
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c !== '"') v += c;
      else if (text[i + 1] === '"') {
        v += c;
        i++;
      } else {
        quoted = false;
        closed = true;
      }
    } else if (c === sep) push();
    else if (c === "\r" || c === "\n") {
      push();
      rows.push(row);
      row = [];
      if (c === "\r" && text[i + 1] === "\n") i++;
    } else if (closed) fail("引用符の後に不正な文字があります");
    else if (c === '"') {
      if (v) fail("引用符の位置を確認してください");
      quoted = true;
    } else v += c;
    if (rows.length > 50000) fail("見出しを含め50,000行までです");
  }
  if (quoted) fail("閉じていない引用符があります");
  if (row.length || v || closed) {
    push();
    rows.push(row);
  }
  if (rows.length > 50000) fail("見出しを含め50,000行までです");
  checkedRowWidth(rows);
  return rows;
}
export async function readFile(file, cfg = {}) {
  if (!file.size || file.size > 20 * 1024 * 1024)
    fail("空ファイルまたは20MBを超えています");
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (/\.csv$/i.test(file.name)) {
    let encoding = cfg.encoding || "utf-8",
      s;
    try {
      s = new TextDecoder(encoding, { fatal: true }).decode(bytes);
    } catch {
      if (cfg.encoding) fail("文字コードを確認してください");
      encoding = "shift_jis";
      s = new TextDecoder(encoding, { fatal: true }).decode(bytes);
    }
    return {
      names: ["CSV"],
      rows: parseCsv(s, cfg.sep || ","),
      info: encoding,
    };
  }
  if (!/\.xls[mx]$/i.test(file.name) || bytes[0] !== 80 || bytes[1] !== 75)
    fail("通常のxlsx・xlsm・CSVを選んでください。暗号化には対応しません");
  const zip = new ZipReader(new Uint8ArrayReader(bytes), {
    useWebWorkers: false,
  });
  let size = 0,
    count = 0;
  try {
    for await (const e of zip.getEntriesGenerator())
      if (
        e.encrypted ||
        ++count > 4000 ||
        (size += e.uncompressedSize) > 120 * 1024 * 1024
      )
        fail("暗号化、内部4,000件超、展開後120MB超は対象外です");
  } finally {
    await zip.close();
  }
  const names = X.read(bytes, { bookSheets: true }).SheetNames;
  const index = cfg.sheet || 0;
  if (!names[index]) fail("シートを選び直してください");
  const wb = X.read(bytes, {
    sheets: index,
    cellNF: true,
    cellFormula: true,
    sheetStubs: true,
    cellHTML: false,
  });
  const sh = wb.Sheets[names[index]];
  if (!sh?.["!ref"]) return { names, rows: [], info: "空シート" };
  checkedWorkbookArea([sh]);
  const end = X.utils.decode_range(sh["!ref"]).e;
  if (end.r >= 50000 || end.c >= 256)
    fail("見出し込み50,000行・256列まで。不要な書式や列を除いてください");
  const rows = [],
    invalid = [],
    formulas = [],
    numeric = [];
  for (let i = 0; i <= end.r; i++) {
    const line = [];
    for (let j = 0; j <= end.c; j++) {
      const cell = sh[X.utils.encode_cell({ r: i, c: j })];
      const coord = i + ":" + j;
      if (cell?.f) formulas.push(coord);
      if (cell?.t === "e" || (cell?.f && cell.v == null))
        fail(
          i +
            1 +
            "行目にエラーまたは未計算の数式があります。Excelで再計算し保存してください。",
        );
      let v = cell?.v ?? "";
      if (cell?.t === "n") {
        if (X.SSF.is_date(cell.z || "")) {
          const d = X.SSF.parse_date_code(v, {
            date1904: !!wb.Workbook?.WBProps?.date1904,
          });
          if (!d) fail("日付の値が不正です");
          v =
            d.y +
            "-" +
            d.m +
            "-" +
            d.d +
            " " +
            d.H +
            ":" +
            String(d.M).padStart(2, "0") +
            ":" +
            String(d.S).padStart(2, "0");
        } else {
          numeric.push(coord);
          if (/^0+$/.test(cell.z || "")) v = cell.w ?? v;
        }
      }
      line.push(String(v));
    }
    rows.push(line);
  }
  return {
    names,
    rows,
    invalid,
    info:
      "Excel ／ 非表示行も対象" +
      (formulas.length
        ? " ／ 数式 " +
          formulas.length +
          "件は保存値を使用。元の表で再計算・保存してから確認"
        : "") +
      (numeric.length ? " ／ 数値の品番は先頭ゼロを確認" : ""),
  };
}
export function workbook(sheets) {
  const wb = X.utils.book_new();
  for (const [name, rows] of sheets) {
    for (const r of rows)
      for (const v of r)
        if (String(v).length > 32767)
          fail("Excelの1セル上限を超えます。資料を分割してください。");
    const s = X.utils.aoa_to_sheet(rows);
    s["!cols"] = rows[0].map((_, i) => ({
      wch: Math.min(
        55,
        Math.max(
          14,
          ...rows.slice(0, 80).map((r) => String(r[i] ?? "").length * 1.7),
        ),
      ),
    }));
    X.utils.book_append_sheet(wb, s, name);
  }
  return new Uint8Array(
    X.write(wb, { type: "array", bookType: "xlsx", compression: true }),
  );
}
export function csv(rows) {
  assertCsvTextSafe(rows);
  return new TextEncoder().encode(
    "\ufeff" +
      rows
        .map((r) =>
          r.map((v) => '"' + String(v).replaceAll('"', '""') + '"').join(","),
        )
        .join("\r\n") +
      "\r\n",
  );
}
