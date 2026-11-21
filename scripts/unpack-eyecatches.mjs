import { readFileSync, readdirSync, mkdirSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const inputDir = fileURLToPath(new URL('../assets-bundles/eyecatches/', import.meta.url));
const outputDir = fileURLToPath(new URL('../public/eyecatches/', import.meta.url));
const archives = readdirSync(inputDir).filter((name) => name.endsWith('.tar.gz')).sort();
if (archives.length !== 9) throw new Error(`アイキャッチ画像のアーカイブが不足しています: ${archives.length}/9`);
let extracted = 0;
for (const archive of archives) {
  const bytes = gunzipSync(readFileSync(join(inputDir, archive)));
  let position = 0;
  while (position + 512 <= bytes.length) {
    const header = bytes.subarray(position, position + 512);
    const filename = header.subarray(0, 100).toString('utf8').split('\0')[0];
    if (!filename) break;
    const lengthText = header.subarray(124, 136).toString('ascii').replace(/\0/g, '').trim();
    const length = Number.parseInt(lengthText, 8);
    if (!Number.isSafeInteger(length) || length < 0 || position + 512 + length > bytes.length) throw new Error(`壊れた画像アーカイブ: ${archive}`);
    const type = String.fromCharCode(header[156]);
    if (type === '\0' || type === '0') {
      if (!/^(stories|works|guides)\/[a-z0-9-]+\.webp$/.test(filename)) throw new Error(`許可されていない画像ファイル名: ${filename}`);
      const target = join(outputDir, filename);
      mkdirSync(join(outputDir, filename.split('/')[0]), { recursive: true });
      writeFileSync(target, bytes.subarray(position + 512, position + 512 + length));
      extracted++;
    }
    position += 512 + Math.ceil(length / 512) * 512;
  }
}
if (extracted !== 41) throw new Error(`アイキャッチ画像の件数が一致しません: ${extracted}/41`);
console.info(`アイキャッチ画像 ${extracted} 点を展開しました`);
