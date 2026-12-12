import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { TOOL_CONVERSION_CONFIG, parseToolSource, contactSource } from '../src/data/tool-conversion';
import { validateContactInput } from '../src/utils/contact';

const contactApiSource = readFileSync(new URL('../src/pages/api/contact.ts', import.meta.url), 'utf-8');
const contactPageSource = readFileSync(new URL('../src/pages/contact.astro', import.meta.url), 'utf-8');

describe('validateContactInput', () => {
  it('メールアドレスと相談内容を必須にする', () => {
    const result = validateContactInput({ email: '', problem: '', consent: false, website: '' });
    expect(result.ok).toBe(false);
    expect(result.errors.email).toBeTruthy();
    expect(result.errors.problem).toBeTruthy();
  });

  it('不正なメール形式を拒否する', () => {
    const result = validateContactInput({ email: 'not-an-email', problem: '相談内容です', consent: true, website: '' });
    expect(result.ok).toBe(false);
    expect(result.errors.email).toBeTruthy();
  });

  it('個人情報取扱いへの同意を必須にする', () => {
    const result = validateContactInput({ email: 'test@example.com', problem: '相談内容です', consent: false, website: '' });
    expect(result.ok).toBe(false);
    expect(result.errors.consent).toBeTruthy();
  });

  it('正常な入力を受け付ける', () => {
    const result = validateContactInput({ email: 'test@example.com', problem: '既存のExcel業務を自動化したいです。', consent: true, website: '' });
    expect(result.ok).toBe(true);
    expect(result.errors).toEqual({});
  });

  it('honeypotに値が入っている送信を拒否する', () => {
    const result = validateContactInput({
      email: 'bot@example.com',
      problem: 'spam',
      consent: true,
      website: 'https://spam.example.com',
    });
    expect(result.ok).toBe(false);
    expect(result.errors.website).toBeTruthy();
  });
});

describe('問い合わせAPIのGAS転送', () => {
  it('GAS共有シークレットをHTTPヘッダーではなくJSON本文に含める', () => {
    expect(contactApiSource).toContain('_secret: sharedSecret');
    expect(contactApiSource).not.toContain("'x-portfolio-secret'");
  });

  it('GASのJSON結果が失敗なら送信成功にしない', () => {
    expect(contactApiSource).toContain('gasResult.ok');
  });

  it('Turnstile APIやSecretに依存しない', () => {
    expect(contactApiSource).not.toContain('TURNSTILE_SECRET_KEY');
    expect(contactApiSource).not.toContain('challenges.cloudflare.com/turnstile');
    expect(contactPageSource).not.toContain('cf-turnstile');
    expect(contactPageSource).not.toContain('TURNSTILE_SITE_KEY');
  });

  it('フォームにhoneypotを持たせる', () => {
    expect(contactPageSource).toContain('name="website"');
    expect(contactPageSource).toContain('aria-hidden="true"');
  });
});

describe('問い合わせ画面のツール文脈', () => {
  it('送信元は既存の固定値と公開ツール4種だけに限定する', () => {
    for (const source of ['excel-diff', 'data-cleaner', 'dashboard-builder', 'automation-diagnosis']) {
      expect(contactSource(source)).toBe('ti-automation-studio:tool:' + source);
    }
    for (const value of [undefined, null, '', 'user@example.com', {source:'excel-diff'}, 'constructor']) {
      expect(contactSource(value)).toBe('ti-automation-studio');
    }
  });
  it('問い合わせの固定送信元を既存GAS形式で送信し成功時だけ記録する', () => {
    expect(contactPageSource).toContain('name="toolSource" value={toolSource}');
    expect(contactPageSource).toContain("toolSource: String(data.get('toolSource') ?? '')");
    expect(contactApiSource).toContain('source: contactSource(input.toolSource)');
    expect(contactApiSource.indexOf("console.info('contact_accepted', payload.source)")).toBeGreaterThan(contactApiSource.indexOf('if (!gasResponse.ok || gasResult.ok !== true)'));
  });
  it('問い合わせsourceは固定4値以外を無視する', () => {
    expect(parseToolSource('excel-diff')).toBe('excel-diff');
    expect(parseToolSource('javascript:alert(1)')).toBeNull();
  });

  it('問い合わせ画面はsource文脈を表示するがツール結果を引き継がない', () => {
    expect(contactPageSource).toContain("Astro.url.searchParams.get('source')");
    expect(contactPageSource).toContain('ツールに読み込んだファイルや結果は、この問い合わせ画面には引き継がれていません');
    expect(contactPageSource).toContain('sourceConfig?.category');
    expect(contactPageSource).not.toContain('fileName');
    expect(contactPageSource).not.toContain('annualHours');
    expect(contactPageSource).not.toContain('diagnosisScore');
    expect(TOOL_CONVERSION_CONFIG['data-cleaner'].category).toBe('Python・データ処理');
  });
});
