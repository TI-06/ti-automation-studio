// CSV has no text-cell type. Quoting alone does not prevent spreadsheet formula interpretation.
export class CsvFormulaRiskError extends Error {
  constructor() {
    super('数式として解釈される可能性のある文字列が含まれています。Excel形式で保存することをおすすめします。');
    this.name = 'CsvFormulaRiskError';
  }
}
export function hasCsvFormulaRisk(value: unknown): boolean {
  if (typeof value !== 'string') return false;
  const normalized = value.normalize('NFKC');
  return /^[\t\r\n]/.test(normalized) || /^[=+\-@]/.test(normalized.replace(/^[\s\u0000-\u001f\u200b-\u200d\ufeff]+/u, ''));
}
export function assertCsvTextSafe(rows: Iterable<Iterable<unknown>>): void {
  for (const row of rows) for (const cell of row) {
    if (hasCsvFormulaRisk(cell)) throw new CsvFormulaRiskError();
  }
}
export const CSV_RAW_CONFIRMATION = '数式として解釈される可能性のある文字列があります。Excel形式（.xlsx）での保存をおすすめします。元の値を変更せずCSVで保存する場合は、表計算ソフトで直接開かず、文字列として取り込んでください。\n\n元の値のままCSVを保存しますか？';
