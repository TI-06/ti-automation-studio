import { hasCsvFormulaRisk } from "../lib/tools/csv-safety.ts";
import Encoding from "encoding-japanese";
const key = (...a) => JSON.stringify(a);
function check(valid, message) {
  if (!valid) throw Error(message);
}
function requireRow(r, valid, message) {
  check(valid, r.ref + "　" + message);
}
function num(r, col, zero = false, decimal = false) {
  const s = r[col],
    v = Number(s);
  requireRow(
    r,
    /^\d+(\.\d{1,3})?$/.test(s) &&
      v <= 1000000000 &&
      (zero || v > 0) &&
      (decimal || Number.isInteger(v)),
    col +
      "を" +
      (zero ? "0以上" : "正") +
      "の" +
      (decimal ? "数値（小数3桁まで）" : "整数") +
      "に修正してください",
  );
  return v;
}
function date(r, col, time = false) {
  const value = r[col].replaceAll("/", "-").replace("T", " ");
  const m = /^(\d{4})-(\d{1,2})-(\d{1,2})(?: (\d{1,2}):(\d{2})(?::00)?)?$/.exec(
    value,
  );
  requireRow(
    r,
    m && (!time ? !m[4] || Number(m[4]) + Number(m[5]) === 0 : !!m[4]),
    col + "は" + (time ? "年-月-日 時:分" : "年-月-日") + "で指定してください",
  );
  const [, y, mo, d, h = 0, n = 0] = m;
  const s =
    [y, mo.padStart(2, "0"), d.padStart(2, "0")].join("-") +
    " " +
    String(h).padStart(2, "0") +
    ":" +
    String(n).padStart(2, "0");
  const dt = new Date(s.replace(" ", "T") + ":00Z");
  requireRow(
    r,
    !isNaN(dt) && dt.toISOString().slice(0, 16) === s.replace(" ", "T"),
    col + "の日付・時刻を確認してください",
  );
  return time ? s : s.slice(0, 10);
}
function group(list, by) {
  const map = new Map();
  for (const row of list) {
    const k = by(row);
    if (!map.has(k)) map.set(k, []);
    map.get(k).push(row);
  }
  return map;
}
const refs = (rows) => rows.map((r) => r.ref).join(" / ");
function unique(rows, by, name) {
  const map = new Map();
  for (const r of rows) {
    const k = by(r);
    if (map.has(k))
      requireRow(r, false, name + "が重複（" + map.get(k).ref + "）");
    map.set(k, r);
  }
  return map;
}
function result(cols) {
  return {
    cols: ["判定", ...cols, "確認内容", "元の行"],
    rows: [],
    summary: [],
    choices: [],
  };
}
function crew([need, staff, off], o) {
  const out = result([
    "日付",
    "時間帯",
    "現場",
    "工種",
    "必要",
    "配置",
    "不足",
    "作業員ID",
  ]);
  const expand = (rows) =>
    rows.flatMap((r) => {
      requireRow(
        r,
        ["午前", "午後", "終日"].includes(r.時間帯),
        "午前・午後・終日を指定",
      );
      return (r.時間帯 === "終日" ? ["午前", "午後"] : [r.時間帯]).map((t) => ({
        ...r,
        時間帯: t,
        日付: date(r, "日付"),
      }));
    });
  const slot = (r) => key(r.日付, r.時間帯, r.現場ID, r.工種ID),
    person = (r) => key(r.日付, r.時間帯, r.作業員ID);
  const seats = unique(expand(need), slot, "必要人数"),
    leave = group(expand(off), person);
  const states = new Map(
    [...seats].map(([k, r]) => [
      k,
      { r, ids: [], notes: [], pending: false, source: [r] },
    ]),
  );
  const people = group(expand(staff), person);
  for (const [id, all] of people) {
    const options = group(all, slot),
      r = all[0];
    const conflict = options.size > 1 && !leave.has(id);
    const pick = conflict ? o.assign?.[id] : undefined;
    if (conflict)
      out.choices.push({
        id,
        label: [r.日付, r.時間帯, r.作業員ID].join(" "),
        items: [...options].map(([k, [x]]) => [k, x.現場ID + " / " + x.工種ID]),
      });
    for (const [k, rs] of options) {
      const s = states.get(k);
      requireRow(rs[0], s, "必要人数表に該当の現場・工種・時間帯がありません");
      s.source.push(...rs);
      if (rs.length > 1) s.notes.push(r.作業員ID + "は重複行を統合");
      if (leave.has(id)) {
        s.notes.push(r.作業員ID + "は休暇");
        s.source.push(...leave.get(id));
        continue;
      }
      if (conflict && !options.has(pick)) {
        s.pending = true;
        s.notes.push(r.作業員ID + "の配置先を選択");
        continue;
      }
      if (!conflict || pick === k) s.ids.push(r.作業員ID);
    }
  }
  let lack = 0,
    total = 0,
    pending = false;
  for (const { r, ids, notes, pending: p, source } of states.values()) {
    const n = num(r, "人数", true),
      delta = Math.max(0, n - ids.length);
    total += n;
    pending ||= p;
    if (!p) lack += delta;
    out.rows.push([
      p ? "保留" : delta ? "要応援" : notes.length ? "要確認" : "充足",
      r.日付,
      r.時間帯,
      r.現場ID,
      r.工種ID,
      n,
      ids.length,
      p ? "未確定" : delta,
      ids.join("、"),
      notes.join(" / "),
      refs(source),
    ]);
  }
  out.summary = [
    ["必要な延べ枠", total],
    ["掛け持ち", out.choices.length],
    ["不足する延べ枠", pending ? "未確定" : lack],
  ];
  return out;
}
function audit([orders, ships, bills], o) {
  const end = date({ ref: "条件", 締日: o.end || "" }, "締日"),
    out = result([
      "取引先",
      "注文",
      "行",
      "品番",
      "単位",
      "受注",
      "出荷",
      "返品",
      "請求",
      "赤伝",
      "正味出荷",
      "正味請求",
      "請求差",
      "納品残",
    ]);
  const by = (r) => key(r.取引先ID, r.注文ID, r.行ID);
  const lists = [orders, ships, bills].map((rows, i) =>
    rows.filter(
      (r) => (r.day = date(r, ["受注日", "計上日", "請求日"][i])) <= end,
    ),
  );
  for (let i = 1; i <= 2; i++)
    for (const r of lists[i])
      requireRow(
        r,
        (i === 1 ? ["出荷", "返品"] : ["請求", "赤伝"]).includes(r.種別),
        "種別を確認してください",
      );
  const duplicates = new Set();
  for (const list of lists.slice(1))
    for (const a of group(list, (r) =>
      key(r.取引先ID, r.伝票ID, r.伝票行),
    ).values())
      if (a.length > 1) a.forEach((r) => duplicates.add(by(r)));
  const maps = lists.map((a) => group(a, by));
  for (const k of new Set(maps.flatMap((m) => [...m.keys()]))) {
    const [a, b, c] = maps.map((m) => m.get(k) || []),
      all = [...a, ...b, ...c],
      r = all[0],
      prefix = [r.取引先ID, r.注文ID, r.行ID, r.品番, r.単位];
    const reason = !a.length
      ? "受注なし"
      : a.length > 1
        ? "受注行が重複"
        : duplicates.has(k)
          ? "伝票行が重複"
          : all.some((x) => x.品番 !== r.品番 || x.単位 !== r.単位)
            ? "品番・単位が不一致"
            : all.some((x) => x.day < r.day)
              ? "受注前の伝票"
              : "";
    const [ship, ret, bill, credit] = ["出荷", "返品", "請求", "赤伝"].map(
      (t, j) =>
        (j < 2 ? b : c)
          .filter((x) => x.種別 === t)
          .reduce((s, x) => s + num(x, "数量"), 0),
    );
    const stop =
      reason ||
      (ret > ship
        ? "返品が出荷を超過"
        : credit > bill
          ? "赤伝が請求を超過"
          : "");
    const src = all
      .map((x) => x.ref + (x.伝票ID ? " " + x.伝票ID + "/" + x.伝票行 : ""))
      .join(" / ");
    if (stop) {
      out.rows.push(["保留", ...prefix, ...Array(9).fill(""), stop, src]);
      continue;
    }
    const qty = num(r, "確定数量"),
      net = ship - ret,
      diff = bill - credit - net,
      left = qty - net - (o.noReship ? ret : 0);
    out.rows.push([
      diff > 0
        ? "請求超過候補"
        : diff < 0
          ? "請求不足候補"
          : left < 0
            ? "過出荷候補"
            : "一致",
      ...prefix,
      qty,
      ship,
      ret,
      bill,
      credit,
      net,
      bill - credit,
      diff,
      left,
      [diff ? "計上日と赤伝を確認" : "", left < 0 ? "納品残が負です" : ""]
        .filter(Boolean)
        .join(" / "),
      src,
    ]);
  }
  out.summary = ["請求超過候補", "請求不足候補", "保留"].map((x) => [
    x + "（行）",
    out.rows.filter((r) => r[0] === x).length,
  ]);
  return out;
}
export const fields = [
  "注文ID",
  "行ID",
  "自社品番",
  "注文数",
  "先方品番",
  "箱数",
  "バラ数",
  "入数",
  "取引先ID",
  "固定値",
];
export function sjis(text) {
  const data = new Uint8Array(
    Encoding.convert(Encoding.stringToCode(text), {
      to: "SJIS",
      from: "UNICODE",
    }),
  );
  check(
    new TextDecoder("shift_jis", { fatal: true }).decode(data) === text,
    "Shift_JISに変換できない文字があります。UTF-8に変更してください。",
  );
  return data;
}
function convert([orders, items], o) {
  const out = result([
    "注文ID",
    "行ID",
    "自社品番",
    "注文数",
    "先方品番",
    "箱数",
    "バラ数",
  ]);
  const spec = o.spec || [];
  check(
    o.client && items.some((x) => x.取引先ID === o.client),
    "取引先を選んでください",
  );
  for (const f of ["先方品番", "箱数"])
    check(
      spec.some((x) => x.field === f),
      f + "の出力先が必要です",
    );
  check(
    spec.every(
      (x) => fields.includes(x.field) && x.title && !hasCsvFormulaRisk(x.title),
    ),
    "見本の列名と対応を確認してください",
  );
  check(
    spec.every((x) => !x.limit || /^[1-9]\d*$/.test(x.limit)),
    "最大文字数を正の整数にしてください",
  );
  const master = group(
      items.filter((x) => x.取引先ID === o.client),
      (x) => x.自社品番,
    ),
    by = (r) => key(r.注文ID, r.行ID),
    idx = group(orders, by);
  const delivery = [spec.map((x) => x.title)];
  let blocked = 0;
  for (const r of orders) {
    const ms = master.get(r.自社品番) || [],
      x = ms[0],
      q = num(r, "注文数");
    let why =
      idx.get(by(r)).length > 1
        ? "注文行が重複"
        : !x
          ? "未登録品番"
          : ms.length > 1
            ? "品番が重複"
            : "";
    let boxes = "",
      loose = "";
    if (!why) {
      const size = num(x, "入数");
      boxes = Math.floor(q / size);
      loose = q % size;
      requireRow(
        x,
        ["可", "不可"].includes(x.端数可否),
        "端数可否は可・不可で指定",
      );
      if (
        loose &&
        (x.端数可否 === "不可" || !spec.some((f) => f.field === "バラ数"))
      )
        why = "端数の出荷条件とバラ数列を確認";
      const vals = { ...r, ...x, 箱数: boxes, バラ数: loose };
      const line = spec.map((f) => {
        const v = String(
          f.field === "固定値" ? f.fixed || "" : (vals[f.field] ?? ""),
        );
        if (
          hasCsvFormulaRisk(v) ||
          (f.required && !v.trim()) ||
          (Number(f.limit) > 0 && [...v].length > Number(f.limit))
        )
          why = f.title + "の必須・文字数・数式の可能性を確認";
        return v;
      });
      if (!why) delivery.push(line);
    }
    if (why) blocked++;
    out.rows.push([
      why ? "保留" : "変換可",
      r.注文ID,
      r.行ID,
      r.自社品番,
      q,
      x?.先方品番 || "",
      boxes,
      loose,
      why,
      refs([r, ...ms]),
    ]);
  }
  if (!blocked) {
    out.preview = delivery;
    const csv =
      delivery
        .map((row) =>
          row.map((v) => '"' + v.replaceAll('"', '""') + '"').join(","),
        )
        .join("\r\n") + "\r\n";
    out.delivery = o.sjis
      ? sjis(csv)
      : new TextEncoder().encode("\ufeff" + csv);
  }
  out.summary = [
    ["注文行", orders.length],
    ["保留", blocked],
    ["納品用CSV", blocked ? "停止" : "出力可"],
  ];
  return out;
}
function bakery([recipes, plan, stock], o) {
  const out = result([
    "仕込日時",
    "仕入先",
    "材料",
    "単位",
    "必要量",
    "入荷反映",
    "使用可能（見込）",
    "不足",
    "包装量",
    "発注数",
    "見込残",
    "発注締切",
  ]);
  const units = new Map([
    ["g", ["重さ", 1000]],
    ["kg", ["重さ", 1000000]],
    ["mL", ["体積", 1000]],
    ["L", ["体積", 1000000]],
    ["個", ["個", 1000]],
  ]);
  function unit(r) {
    const u = units.get(r.単位);
    requireRow(r, u, "単位は g・kg・mL・L・個 を指定");
    return u;
  }
  const scaled = (r, k, z = false) => {
    const n = num(r, k, z, true);
    requireRow(r, r.単位 !== "個" || Number.isInteger(n), "個は整数で指定");
    return Math.round(n * unit(r)[1]);
  };
  const inventory = new Map();
  for (const [id, rows] of group(stock, (x) => x.材料ID)) {
    const r = rows[0],
      arrivals = [];
    for (const x of rows) {
      requireRow(
        x,
        ["現在庫", "単位", "発注単位", "仕入先", "発注締切"].every(
          (f) => r[f] === x[f],
        ),
        "同じ材料の在庫情報が不一致",
      );
      if (x.入荷日時 || (x.入荷量 && x.入荷量 !== "0"))
        arrivals.push({
          at: date(x, "入荷日時", true),
          qty: scaled(x, "入荷量"),
          ref: x.ref,
        });
    }
    unique(arrivals, (x) => x.at, "同時刻の入荷はまとめてください");
    inventory.set(id, {
      r,
      remain: scaled(r, "現在庫", true),
      pack: scaled(r, "発注単位"),
      due: date(r, "発注締切", true),
      arrivals: arrivals.sort((a, b) => a.at.localeCompare(b.at)),
      pos: 0,
    });
  }
  unique(recipes, (r) => key(r.商品ID, r.材料ID), "レシピ材料");
  const menu = group(recipes, (r) => r.商品ID);
  for (const r of plan) r.at = date(r, "仕込日時", true);
  const times = group(plan, (r) => r.at);
  let packs = 0;
  for (const at of [...times.keys()].sort()) {
    const use = new Map();
    for (const [name, rows] of group(times.get(at), (r) => r.商品ID)) {
      const parts = menu.get(name);
      requireRow(rows[0], parts, "レシピがありません");
      const timesNeeded = Math.ceil(
        rows.reduce((s, r) => s + num(r, "必要個数"), 0) /
          num(parts[0], "出来数"),
      );
      for (const r of parts) {
        const id = r.材料ID,
          inv = inventory.get(id);
        requireRow(r, inv, "在庫表に材料がありません");
        requireRow(
          r,
          num(r, "出来数") === num(parts[0], "出来数"),
          "出来数が不一致",
        );
        requireRow(r, unit(r)[0] === unit(inv.r)[0], "単位を換算できません");
        const item = use.get(id) || { qty: 0, src: [], batch: [] };
        item.qty += scaled(r, "使用量") * timesNeeded;
        requireRow(r, Number.isSafeInteger(item.qty), "仕込量が大きすぎます");
        item.src.push(r, ...rows);
        item.batch.push(name + " × " + timesNeeded + "回");
        use.set(id, item);
      }
    }
    for (const [id, item] of use) {
      const inv = inventory.get(id),
        { r, arrivals, pack, due } = inv;
      let received = 0;
      while (
        inv.pos < arrivals.length &&
        (arrivals[inv.pos].at < at ||
          (o.sameTime && arrivals[inv.pos].at === at))
      ) {
        const a = arrivals[inv.pos++];
        received += a.qty;
        item.src.push(a);
      }
      const available = inv.remain + received,
        short = Math.max(0, item.qty - available),
        count = Math.ceil(short / pack);
      inv.remain = available + count * pack - item.qty;
      requireRow(
        r,
        [available, inv.remain, count * pack].every(Number.isSafeInteger),
        "在庫の計算範囲を超過",
      );
      const show = (v) => v / unit(r)[1];
      packs += count;
      out.rows.push([
        !count ? "充足" : due >= at || due < o.now ? "手配要確認" : "発注候補",
        at,
        r.仕入先,
        id,
        r.単位,
        show(item.qty),
        show(received),
        show(available),
        show(short),
        show(pack),
        count,
        show(inv.remain),
        due,
        item.batch.join(" / "),
        refs([r, ...item.src]),
      ]);
    }
  }
  out.summary = [
    ["仕込時刻", times.size],
    ["発注する包装数", packs],
    ["手配要確認", out.rows.filter((r) => r[0] === "手配要確認").length],
  ];
  return out;
}
function stay([before, after, tasks], o) {
  const out = result([
    "施設",
    "予約",
    "明細",
    "旧室",
    "新室",
    "旧退室",
    "新退室",
    "次の入室",
    "空き分",
    "指示",
    "担当",
  ]);
  const by = (r) => key(r.施設ID, r.予約ID, r.明細ID),
    room = (r) => key(r.施設ID, r.部屋ID);
  const old = unique(before, by, "変更前予約"),
    now = unique(after, by, "変更後予約");
  for (const r of [...before, ...after]) {
    requireRow(
      r,
      ["取消", "確定"].includes(r.予約状態),
      "予約状態は確定・取消を指定",
    );
    r.start = date(r, "入室日時", true);
    r.end = date(r, "退室日時", true);
    requireRow(r, r.start < r.end, "入退室の順序が不正です");
  }
  unique(tasks, (r) => key(r.施設ID, r.指示ID), "清掃指示");
  const clean = group(
    tasks.filter((r) => {
      requireRow(
        r,
        ["退室", "定期"].includes(r.種別) &&
          ["予定", "完了", "取消"].includes(r.状態),
        "清掃種別・状態を確認",
      );
      if (r.種別 === "定期" || r.状態 === "取消") return false;
      r.start = date(r, "開始", true);
      r.end = date(r, "終了", true);
      requireRow(r, r.start < r.end, "清掃時間を確認");
      return true;
    }),
    by,
  );
  const next = new Map(),
    collision = new Set();
  for (const rooms of group(
    after.filter((r) => r.予約状態 === "確定"),
    room,
  ).values()) {
    rooms.sort((a, b) => a.start.localeCompare(b.start));
    rooms.forEach((r, j) => {
      const n = rooms[j + 1];
      if (n) {
        next.set(r, n);
        if (n.start < r.end) {
          collision.add(n);
          collision.add(r);
        }
      }
    });
  }
  const minutes = (a, b) =>
    (Date.parse(b.replace(" ", "T") + "Z") -
      Date.parse(a.replace(" ", "T") + "Z")) /
    60000;
  for (const id of new Set([...old.keys(), ...now.keys(), ...clean.keys()])) {
    const a = old.get(id),
      b = now.get(id),
      c = clean.get(id) || [],
      r = b || a || c[0],
      n = next.get(b),
      gap = n ? minutes(b.end, n.start) : "";
    let status = "確認済み",
      note = "";
    if (!b || !b.部屋ID || b.部屋ID === "未定" || collision.has(b)) {
      status = "保留";
      note = !b
        ? "新表に記載なし。抽出範囲・取消記録を確認"
        : "部屋未定または予約重複";
    } else if (b.予約状態 === "取消") {
      status = c.length ? "要確認" : "取消";
      note = c.length ? "取消後の指示・作業履歴を確認" : "";
    } else {
      const invalid = c.filter(
        (x) =>
          x.部屋ID !== b.部屋ID ||
          x.start < b.end ||
          (n && x.end > n.start) ||
          minutes(x.start, x.end) < o.duration,
      );
      const notes = [];
      if (a && a.部屋ID !== b.部屋ID) notes.push("部屋移動");
      if (a && a.end !== b.end) notes.push(a.end < b.end ? "延泊" : "短縮");
      if (invalid.length) notes.push("旧指示・時間外・作業時間を確認");
      if (invalid.some((x) => x.状態 === "完了"))
        notes.push("完了済みにつき再依頼前に確認");
      if (c.length - invalid.length > 1) notes.push("指示重複");
      if (c.length === invalid.length) notes.push("有効な手配なし");
      if (!n) notes.push("次回入室不明");
      if (n && gap < o.duration) notes.push("清掃時間不足");
      status =
        invalid.length || c.length > 1 || (n && gap < o.duration)
          ? "要確認"
          : !c.length
            ? "未手配"
            : !n
              ? "時間未判定"
              : "確認済み";
      note = notes.join(" / ");
    }
    out.rows.push([
      status,
      r.施設ID,
      r.予約ID,
      r.明細ID,
      a?.部屋ID || "",
      b?.部屋ID || "",
      a?.end || "",
      b?.end || "",
      n?.start || "",
      gap,
      c.map((x) => x.指示ID).join("、"),
      c.map((x) => x.担当ID).join("、"),
      note,
      refs([a, b, n, ...c].filter(Boolean)),
    ]);
  }
  out.summary = [
    ["予約・指示", out.rows.length],
    [
      "有効な手配なし",
      out.rows.filter((r) => r.at(-2).includes("有効な手配なし")).length,
    ],
    [
      "要確認・保留",
      out.rows.filter((r) => ["要確認", "保留", "時間未判定"].includes(r[0]))
        .length,
    ],
  ];
  return out;
}
export function calculate(index, rows, options = {}) {
  const o = {
    duration: 60,
    now: new Date().toISOString().slice(0, 16).replace("T", " "),
    ...options,
  };
  check(
    Number.isInteger(o.duration) && o.duration > 0,
    "清掃時間を分で入力してください",
  );
  const out = [crew, audit, convert, bakery, stay][index](rows, o);
  check(
    out.rows.length,
    "条件に合う明細がありません。対象期間を確認してください。",
  );
  return out;
}
