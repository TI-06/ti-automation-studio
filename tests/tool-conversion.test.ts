import { describe, expect, it } from 'vitest';
import {
  TOOL_CONVERSION_CONFIG,
  parseToolSource,
  toolContactHref,
} from '../src/data/tool-conversion';

describe('公開ツール相談導線設定', () => {
  it('許可した送信元だけを受け付ける', () => {
    expect(parseToolSource('monthly-stock')).toBe('monthly-stock');
    expect(parseToolSource('excel-diff')).toBe('excel-diff');
    expect(parseToolSource('data-cleaner')).toBe('data-cleaner');
    expect(parseToolSource('dashboard-builder')).toBe('dashboard-builder');
    expect(parseToolSource('automation-diagnosis')).toBe('automation-diagnosis');
    expect(parseToolSource('<script>alert(1)</script>')).toBeNull();
    expect(parseToolSource('unknown')).toBeNull();
    expect(parseToolSource(null)).toBeNull();
  });

  it('sourceだけを問い合わせURLへ渡す', () => {
    expect(toolContactHref('excel-diff')).toBe('/contact?source=excel-diff');
    expect(toolContactHref('dashboard-builder')).toBe('/contact?source=dashboard-builder');
  });

  it('各ツールに相談文脈と既存サービスURLを持つ', () => {
    expect(TOOL_CONVERSION_CONFIG['excel-diff'].serviceHref).toBe('/services/excel-automation/');
    expect(TOOL_CONVERSION_CONFIG['data-cleaner'].serviceHref).toBe('/services/python-data-processing/');
    expect(TOOL_CONVERSION_CONFIG['dashboard-builder'].serviceHref).toBe('/services/excel-automation/');
    expect(TOOL_CONVERSION_CONFIG['automation-diagnosis'].serviceHref).toBe('/services');
  });
});

import { contactContext, contactSource } from '../src/data/tool-conversion';
import { sectors } from '../src/data/industries';
import { tools } from '../src/lib/journey';

describe('フォームの記入例と相談元', () => {
  it.each([...sectors.map(s => s.slug), 'vba-repair', 'gas-repair'])('%s の相談をツールの利用として数えない', source => {
    const context = contactContext(source);
    expect(context?.isTool).toBe(false);
    expect(context?.category).toBeTruthy();
    expect(context?.example.length).toBeGreaterThan(20);
    expect(contactSource(source)).toBe('ti-automation-studio:page:' + source);
    expect(parseToolSource(source)).toBeNull();
  });
  it.each(tools)('%s の案内を引き継ぐ', source => {
    const context = contactContext(source);
    expect(context?.source).toBe(source);
    expect(context?.isTool).toBe(true);
    expect(context?.example.length).toBeGreaterThan(20);
    expect(contactSource(source)).toBe('ti-automation-studio:tool:' + source);
  });
  it.each(['constructor', '__proto__', 'toString', 'sales?order=123', 'test@example.com', '', null])('任意入力を表示・記録しない (%s)', value => {
    expect(contactContext(value)).toBeNull();
    expect(contactSource(value)).toBe('ti-automation-studio');
  });
});
