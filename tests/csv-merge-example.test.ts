import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { expect, it } from 'vitest';
import { inspectCsv } from '../src/lib/checks/csv';

it('掲載例の列順・先頭ゼロ・引用符を保ち、上書きと列ずれを防ぐ', () => {
  const article = readFileSync('src/components/CsvMergeExample.astro', 'utf8');
  const [a, b, expected] = [...article.matchAll(/<pre[^>]*><code>([^<]+)<\/code>/g)]
    .map(match => match[1]).filter(value => value !== '{sample}');
  const dir = mkdtempSync(join(tmpdir(), 'csv-guide-'));
  const output = join(dir, 'merged.csv');
  const run = () => spawnSync('python3', [join(dir, 'merge_csv.py')], { encoding: 'utf8' });
  try {
    writeFileSync(join(dir, 'merge_csv.py'), readFileSync(resolve('src/examples/merge_csv.py')));
    writeFileSync(join(dir, 'a.csv'), a);
    writeFileSync(join(dir, 'b.csv'), '\uFEFF' + b);
    const result = run();
    expect(result.status, result.stderr).toBe(0);
    expect(result.stdout).toContain('結合完了 3件 数量合計 9');
    expect(run().stderr).toContain('FileExistsError');
    expect(readFileSync(output, 'utf8').trim().replaceAll('\r\n', '\n')).toBe(expected);
    rmSync(output);
    const broken = a.replaceAll('"', '');
    expect(inspectCsv(Buffer.from(broken)).details[0]).toMatch(/2行目.*3列.*4列/);
    expect(inspectCsv(Buffer.from(a)).details).toEqual([]);
    writeFileSync(join(dir, 'a.csv'), broken);
    expect(run().stderr).toContain('a.csv 2行目: 列数を確認');
    expect(existsSync(output)).toBe(false);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
