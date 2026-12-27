import { jobs } from "./catalog.mjs";
const fail = (m) => {
  throw Error(m);
};
export function prepare(data, cfg = {}) {
  const start = cfg.head || 0,
    raw = data.rows[start] || [];
  const headers = raw.map((v) => String(v).trim());
  while (headers.length && !headers.at(-1)) headers.pop();
  if (
    !headers.length ||
    headers.some((v) => !v) ||
    new Set(headers).size !== headers.length
  )
    fail("空欄・重複のない見出し行を指定してください");
  return headers;
}
export function mapTables(index, files) {
  return jobs[index].inputs.map((t, i) => {
    const f = files[i];
    if (!f && t.name.includes("任意")) return [];
    if (!f) fail(t.name + "を選んでください");
    const { data, cfg, name } = f,
      headers = prepare(data, cfg);
    if (index === 2 && i === 2) return [];
    const ids = t.cols.map((c) => headers.indexOf(cfg.map?.[c] ?? c));
    if (ids.includes(-1) || new Set(ids).size !== ids.length)
      fail(t.name + "の列対応に空欄または重複があります");
    const bad = new Set(data.invalid),
      out = [];
    for (let n = cfg.head + 1; n < data.rows.length; n++) {
      const row = data.rows[n];
      if (!row.some((x) => String(x).trim())) continue;
      const ref = name + " / " + data.names[cfg.sheet] + " " + (n + 1) + "行";
      if (row.slice(headers.length).some((v) => String(v).trim()))
        fail(ref + "　見出しのない列に値があります");
      const r = { ref };
      t.cols.forEach((c, j) => {
        const v = String(row[ids[j]] ?? "").trim();
        if (
          bad.has(n + ":" + ids[j]) ||
          (!v && !["入荷日時", "入荷量"].includes(c))
        )
          fail(ref + "　" + c + "の空欄・エラーを確認してください");
        r[c] = v;
      });
      out.push(r);
    }
    if (
      !out.length &&
      !t.name.includes("任意") &&
      !((index === 1 && i > 0) || (index === 4 && i !== 0))
    )
      fail(t.name + "に明細がありません");
    return out;
  });
}
