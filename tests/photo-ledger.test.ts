import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { photoLedgerStory as story } from '../src/data/photo-ledger-story';
import { parseCsvBytes } from '../src/lib/tools/data-cleaner/import';
import { findDuplicateGroups, duplicateRowsToDelete } from '../src/lib/tools/data-cleaner/duplicates';

it('工事写真の記事と配布CSVで、写真IDだけの候補と3列一致の候補を再現する', () => {
  const practice = story.blocks.find(b => b.type === 'practice');
  const table = story.blocks.find(b => b.type === 'table');
  if (!practice || !table) throw Error('練習用CSVと表が必要です');
  const file = readFileSync(new URL('../public' + practice.file, import.meta.url));
  const data = parseCsvBytes(file, 'utf-8');
  expect(data.columns.map(c => c.name)).toEqual(table.columns);
  expect(data.rows).toEqual(table.rows);
  const ids = data.columns.map(c => c.id);
  const byId = findDuplicateGroups(data, ids.slice(0, 1));
  const byAll = findDuplicateGroups(data, ids);
  expect(byId.map(g => g.rowIndexes.map(i => i + 2))).toEqual([[2, 3], [5, 6]]);
  expect(byAll.map(g => g.rowIndexes.map(i => i + 2))).toEqual([[2, 3]]);
  expect(byId.flatMap(g => duplicateRowsToDelete(g, 'first')).map(i => i + 2)).toEqual([3, 6]);
  const withExtra = { ...data, rows: [...data.rows, data.rows[3]] };
  expect(findDuplicateGroups(withExtra, ids).map(g => g.rowIndexes)).toEqual([[0, 1], [3, 6]]);
  expect(findDuplicateGroups(withExtra, ids.slice(0, 1))[1].rowIndexes).toEqual([3, 4, 6]);
  expect(story.relatedToolSlug).toBe('data-cleaner');
});
