import { readFile, mapTables, workbook, csv } from "./files.mjs";
import { calculate } from "./engine.mjs";
self.onmessage = async ({ data: { op, args } }) => {
  try {
    const value = await {
      readFile,
      workbook,
      csv,
      run: (i, files, opts) => calculate(i, mapTables(i, files), opts),
    }[op](...args);
    self.postMessage({ value });
  } catch (e) {
    self.postMessage({ error: e.message || "処理できないファイルです" });
  }
};
