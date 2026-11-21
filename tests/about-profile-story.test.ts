import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
const about = readFileSync(new URL('../src/pages/about.astro', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/styles/about-editorial.css', import.meta.url), 'utf8');
describe('運営者紹介の実績と仕事の考え方', () => {
  it('本人の公開情報と開発実績を使う', () => {
    expect(about).toContain('たく０６');
    expect(about).toContain('約10年');
    expect(about).toContain('ココナラ販売実績');
    expect(about).toContain('200件以上');
    expect(about).toContain('selectedWorks.map');
    expect(about).toContain('work.visual');
    expect(about).toContain('公開用に再構成した');
  });
  it('現行業務を先に見て技術を選ぶ姿勢を伝える', () => {
    expect(about).toContain('今のファイルと操作を見て');
    expect(about).toContain('Excelのまま直した方がいい');
    expect(about).toContain('Web化');
    expect(about).toContain('入力しやすさ');
    expect(about).toContain('間違えたときの戻しやすさ');
  });
  it('得意領域・納品後・相談先が分かる', () => {
    for (const term of ['Excel・VBA','GAS・Google Workspace','Python・データ処理','社内Webシステム','API連携','帳票・PDF','納品後の変更']) {
      expect(about).toContain(term);
    }
    expect(about).toContain('サイトから相談する');
    expect(about).toContain('ココナラから相談する');
  });
  it('確認されていない私生活の説明は書かず、軽量なレスポンシブCSSを使う', () => {
    expect(about).not.toContain('スポーツ観戦');
    expect(about).not.toContain('お酒');
    expect(about).not.toContain('<main class="about-v2">');
    expect(css).toContain('@media(max-width:650px)');
    expect(css).not.toContain('background-image:url(');
  });
});
