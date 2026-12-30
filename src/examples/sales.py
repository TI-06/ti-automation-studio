from pathlib import Path
from openpyxl import Workbook, load_workbook

folder = Path(__file__).resolve().parent
out = Workbook()
sheet = out.active
sheet.title = "集計"
sheet.append(["店舗", "件数", "合計円"])
total = count = 0

for name in ("東店", "西店"):
    book = load_workbook(folder / f"{name}.xlsx", read_only=True)
    try:
        rows = book["売上"].values
        if next(rows, None) != ("金額",):
            raise ValueError(f"{name}：A1に金額だけを指定")
        amounts = []
        for i, (value,) in enumerate(rows, 2):
            if type(value) is not int or value < 0:
                raise ValueError(f"{name} A{i}：0以上の整数が必要")
            amounts.append(value)
        if not amounts:
            raise ValueError(f"{name}：明細なし")
        sheet.append([name, len(amounts), sum(amounts)])
        count += len(amounts)
        total += sum(amounts)
    finally:
        book.close()

sheet.append(["全店", count, total])
with (folder / "集計.xlsx").open("xb") as file:
    out.save(file)
print(f"{count}件・{total:,}円")
