import csv
from pathlib import Path

base = Path(__file__).resolve().parent
columns = ["商品コード", "商品名", "数量"]
rows = []
total = 0

for name in ("a.csv", "b.csv"):
    with (base / name).open(encoding="utf-8-sig", newline="") as f:
        reader = csv.reader(f, strict=True)
        header = next(reader, [])
        if sorted(header) != sorted(columns):
            raise ValueError(f"{name}: 見出しを確認")
        order = [header.index(key) for key in columns]
        count = 0
        for row in reader:
            where = f"{name} {reader.line_num}行目"
            if len(row) != len(columns):
                raise ValueError(f"{where}: 列数を確認")
            code, item, qty = (row[i] for i in order)
            if not code.strip() or not item.strip():
                raise ValueError(f"{where}: コードか商品名が空欄")
            if not (qty.isascii() and qty.isdecimal()):
                raise ValueError(f"{where}: 数量を確認")
            rows.append([code, item, qty])
            total += int(qty)
            count += 1
        if not count:
            raise ValueError(f"{name}: 明細なし")
        print(name, count, "件")

with (base / "merged.csv").open("x", encoding="utf-8", newline="") as f:
    writer = csv.writer(f)
    writer.writerow(columns)
    writer.writerows(rows)
print(f"結合完了 {len(rows)}件 数量合計 {total}")
