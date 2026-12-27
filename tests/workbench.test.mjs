import { it, expect, describe } from "vitest";
import { jobs } from "../src/workbench/catalog.mjs";
import { calculate } from "../src/workbench/engine.mjs";
import { readFile, mapTables, workbook, csv } from "../src/workbench/files.mjs";
import * as X from "xlsx";
import { File } from "node:buffer";
function sample(i) {
  return jobs[i].inputs.map((t) =>
    t.rows.map((row, n) =>
      Object.fromEntries([
        ["ref", t.name + (n + 2)],
        ...t.cols.map((c, k) => [c, String(row[k])]),
      ]),
    ),
  );
}
const settings = {
  end: "2026-12-25",
  client: "A社",
  spec: jobs[2].inputs[2].cols.map((title) => ({ field: title, title })),
  now: "2026-12-26 13:00",
};
for (const [i, job] of jobs.entries())
  for (const ext of ["xlsx", "csv"]) {
    it(job.title + " " + ext + " 読込から再出力", async () => {
      const files = await Promise.all(
        job.inputs.map(async (t) => {
          const rows = [t.cols, ...t.rows],
            name = t.name + "." + ext;
          const file = new File(
            [ext === "xlsx" ? workbook([["台帳", rows]]) : csv(rows)],
            name,
          );
          return {
            name,
            data: await readFile(file),
            cfg: { head: 0, sheet: 0, map: {} },
          };
        }),
      );
      const result = calculate(i, mapTables(i, files), settings);
      expect(result.rows.map((r) => r.slice(0, -1))).toEqual(
        calculate(i, sample(i), settings).rows.map((r) => r.slice(0, -1)),
      );
      const wb = workbook([["結果", [result.cols, ...result.rows]]]);
      const rows = X.utils.sheet_to_json(X.read(wb).Sheets["結果"], {
        header: 1,
        defval: "",
      });
      expect(rows).toEqual([result.cols, ...result.rows]);
    });
  }
const testCase = (i, fn, options = {}) => {
  const data = sample(i);
  fn(data);
  return calculate(i, data, { ...settings, ...options });
};
describe("応援人数", () => {
  const run = (a, b) => {
    const assign = {};
    calculate(0, sample(0)).choices.forEach(
      (c, k) => (assign[c.id] = c.items[k ? b : a][0]),
    );
    return calculate(0, sample(0), { assign }).rows.map((r) => r[7]);
  };
  it("2人とも青葉", () => expect(run(0, 0)).toEqual([0, 2]));
  it("1人ずつ", () => expect(run(0, 1)).toEqual([1, 1]));
  it("2人とも港", () => expect(run(1, 1)).toEqual([2, 0]));
  it("IDが別なら別人", () =>
    expect(
      testCase(0, (x) => x[1].forEach((r, k) => (r.作業員ID = "同姓" + k)))
        .choices,
    ).toHaveLength(0));
  it("休暇を除く", () =>
    expect(testCase(0, (x) => (x[2][0].時間帯 = "終日")).rows[1][6]).toBe(0));
});
describe("請求", () => {
  it("請求超過", () =>
    expect(calculate(1, sample(1), settings).rows[0][13]).toBe(5));
  it("再納品", () =>
    expect(calculate(1, sample(1), settings).rows[0][14]).toBe(15));
  it("再納品なし", () =>
    expect(testCase(1, () => {}, { noReship: true }).rows[0][14]).toBe(10));
  it("赤伝控除", () =>
    expect(
      testCase(1, (x) =>
        x[2].push({ ...x[2][0], 種別: "赤伝", 数量: "5", 伝票ID: "B2" }),
      ).rows[0][13],
    ).toBe(0));
  it("翌日返品", () =>
    expect(
      testCase(1, (x) => (x[1][2].計上日 = "2026-12-26")).rows[0][13],
    ).toBe(0));
  it("重複", () =>
    expect(testCase(1, (x) => x[1].push(x[1][0])).rows[0][0]).toBe("保留"));
});
describe("CSV", () => {
  it("0012と24個", () =>
    expect(calculate(2, sample(2), settings).rows[1].slice(3, 8)).toEqual([
      "0012",
      24,
      "X-012",
      2,
      0,
    ]));
  it("箱のみ", () =>
    expect(
      testCase(2, (x) => (x[1][0].端数可否 = "不可")).delivery,
    ).toBeUndefined());
  it("バラあり", () =>
    expect(calculate(2, sample(2), settings).preview[1].slice(-2)).toEqual([
      "2",
      "1",
    ]));
  it("二重登録", () =>
    expect(testCase(2, (x) => x[1].push(x[1][0])).delivery).toBeUndefined());
  it("引用改行", async () =>
    expect(
      (
        await readFile(
          new File(
            [
              csv([
                ["a", "b"],
                ['x,"', "y\nz"],
              ]),
            ],
            "a.csv",
          ),
        )
      ).rows[1],
    ).toEqual(['x,"', "y\nz"]));
  it("数式を停止", () =>
    expect(
      testCase(2, (x) => (x[1][0].先方品番 = "＝3+4")).delivery,
    ).toBeUndefined());
  it("Shift_JIS", async () =>
    expect(
      (
        await readFile(
          new File(
            [
              testCase(2, (x) => (x[1][0].先方品番 = "あいう"), { sjis: true })
                .delivery,
            ],
            "a.csv",
          ),
        )
      ).rows[1][1],
    ).toBe("あいう"));
});
function column(out, name) {
  const i = out.cols.indexOf(name);
  expect(i).toBeGreaterThanOrEqual(0);
  return out.rows.map((row) => row[i]);
}
describe("仕込み", () => {
  it("7個を6個ずつ", () =>
    expect(column(calculate(3, sample(3), settings), "確認内容")[0]).toContain(
      "ロール × 2回",
    ));
  it("3包装", () =>
    expect(column(calculate(3, sample(3), settings), "発注数")[0]).toBe(3));
  it("後着は除外", () =>
    expect(column(calculate(3, sample(3), settings), "入荷反映")[0]).toBe(0));
  it("入荷は一度だけ", () =>
    expect(
      column(
        testCase(3, (x) => {
          x[2][0].入荷日時 = "2026-12-28 06:00";
          x[1][1].仕込日時 = "2026-12-28 11:00";
        }),
        "入荷反映",
      ),
    ).toEqual([400, 0]));
  it("単位違い", () =>
    expect(() => testCase(3, (x) => (x[0][1].単位 = "mL"))).toThrow(/単位/));
});
describe("清掃", () => {
  it("延泊", () =>
    expect(calculate(4, sample(4)).rows[0].at(-2)).toMatch(
      /延泊.*有効な手配なし/,
    ));
  it("移動", () =>
    expect(
      testCase(4, (x) => (x[1][0].部屋ID = "103")).rows[0].at(-2),
    ).toContain("部屋移動"));
  it("消失", () =>
    expect(testCase(4, (x) => x[1].shift()).rows[0][0]).toBe("保留"));
  it("次回不明", () =>
    expect(
      testCase(4, (x) => {
        x[1] = x[0];
      }).rows[0][0],
    ).toBe("時間未判定"));
  it("対応済み", () =>
    expect(
      testCase(4, (x) => {
        x[1][0] = x[0][0];
      }).rows[0][0],
    ).toBe("確認済み"));
});
