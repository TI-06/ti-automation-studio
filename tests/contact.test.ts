import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { TOOL_CONVERSION_CONFIG, parseToolSource, contactSource } from '../src/data/tool-conversion';
import { validateContactInput, normalizeContactInput, isContactAccepted } from '../src/utils/contact';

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
    expect(contactApiSource).toContain('!isContactAccepted(gasResult)');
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
    expect(contactApiSource.indexOf("console.info('contact_accepted', payload.source)")).toBeGreaterThan(contactApiSource.indexOf('if (!gasResponse.ok || !isContactAccepted(gasResult))'));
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

describe('問い合わせの不正入力と応答', () => {
  const valid = { email: 'test@example.com', problem: '相談内容です', consent: true };
  it.each([null, [], 1, 'text', false])('JSONオブジェクト以外を拒否する: %j', value => {
    expect(validateContactInput(value).ok).toBe(false);
  });
  it.each(['email', 'problem', 'name', 'category', 'request', 'budget', 'timing', 'website'])('文字列でない項目を拒否する: %s', field => {
    for (const value of [123, {}, [], false]) {
      const result = validateContactInput({ ...valid, [field]: value });
      expect(result.ok).toBe(false);
      expect(result.errors[field]).toBeTruthy();
    }
  });
  it.each(['true', 'false', 1, {}, null, undefined])('同意は真偽値true以外を拒否する: %j', consent => {
    expect(validateContactInput({ ...valid, consent }).ok).toBe(false);
  });
  it('正常な入力は従来通り整形し、不明な送信元は安全な固定値へ戻す', () => {
    const result = validateContactInput({ ...valid, email: ' test@example.com ', name: ' 会社名 ', toolSource: { invalid: true } });
    expect(result.ok).toBe(true);
    if (!result.ok) throw new Error('Expected valid input');
    const normalized = normalizeContactInput(result.input);
    expect(normalized.email).toBe('test@example.com');
    expect(normalized.name).toBe('会社名');
    expect(contactSource(result.input.toolSource)).toBe('ti-automation-studio');
  });
  it.each([null, [], {}, false, {ok: false}, {ok: 'true'}, {ok: 1}])('異常応答を成功にしない: %j', value => {
    expect(isContactAccepted(value)).toBe(false);
  });
  it('明示的な成功だけを受け付ける', () => {
    expect(isContactAccepted({ok: true})).toBe(true);
  });
  it('APIは検証済み入力を使用し、転送エラーの詳細をログに残さない', () => {
    expect(contactApiSource).toContain('const input = validation.input');
    expect(contactApiSource).not.toContain('gasResult.message');
    expect(contactApiSource).not.toContain("console.error('Contact forwarding request failed',");
  });
  it('送信中のフォーム再送信を抑止する', () => {
    expect(contactPageSource).toContain('if (button.disabled) return;');
  });
});
