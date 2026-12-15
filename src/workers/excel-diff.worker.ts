/// <reference lib="webworker" />

import { compareWorkbooks } from '../lib/tools/excel-diff/compare';
import {
  EXCEL_DIFF_STAGES,
  type ExcelDiffWorkerRequest,
  type ExcelDiffWorkerResponse,
} from '../lib/tools/excel-diff/types';
import { inspectWorkbook, parseWorkbook } from '../lib/tools/excel-diff/workbook';

const worker = self as unknown as DedicatedWorkerGlobalScope;

function send(message: ExcelDiffWorkerResponse): void {
  worker.postMessage(message);
}

function progress(stage: number, current?: number, total?: number): void {
  send({
    type: 'progress',
    stage,
    label: EXCEL_DIFF_STAGES[stage - 1] ?? '処理しています',
    current,
    total,
  });
}

function japaneseError(error: unknown): ExcelDiffWorkerResponse {
  const raw = error instanceof Error ? error.message : String(error);
  const lower = raw.toLowerCase();

  if (lower.includes('password') || lower.includes('encrypt')) {
    return {
      type: 'error',
      title: 'このExcelは比較できません',
      message: 'パスワード保護されたExcelはこのツールでは比較できません。保護を解除したコピーでお試しください。',
    };
  }

  if (/空欄|重複|100,000行|200万セル|セル範囲|見つかりません/.test(raw)) {
    return { type: 'error', title: '比較条件を確認してください', message: raw };
  }

  return {
    type: 'error',
    title: 'Excelを処理できませんでした',
    message: 'ファイルが破損しているか、対応していない内容が含まれている可能性があります。別のExcelファイルでお試しください。',
  };
}

worker.addEventListener('message', (event: MessageEvent<ExcelDiffWorkerRequest>) => {
  try {
    const request = event.data;

    if (request.type === 'inspect') {
      progress(1);
      const inspection = inspectWorkbook(request.buffer, request.fileName);
      progress(2);
      send({ type: 'inspected', target: request.target, inspection });
      return;
    }

    progress(1);
    const before = parseWorkbook(request.before, request.beforeName);
    const after = parseWorkbook(request.after, request.afterName);
    progress(2);

    const result = compareWorkbooks(before, after, request.options, (current, total) => {
      // Cap worker messages at roughly 100 progress updates per comparison.
      if (current === 1 || current === total || current % Math.max(1, Math.ceil(total / 100)) === 0) {
        progress(3, current, total);
      }
    });

    progress(4);
    send({ type: 'complete', result });
  } catch (error) {
    send(japaneseError(error));
  }
});
