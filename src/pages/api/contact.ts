import {record} from '../../lib/metrics';
import type { APIRoute } from 'astro';
import { getSecret } from 'astro:env/server';
import { contactSource } from '../../data/tool-conversion';
import { normalizeContactInput, validateContactInput, isContactAccepted } from '../../utils/contact';

export const prerender = false;

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8' },
  });
}

export const POST: APIRoute = async ({ request }) => {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return json({ ok: false, message: '送信内容を確認してください。' }, 400);
  }

  const validation = validateContactInput(raw);
  if (!validation.ok) return json({ ok: false, message: '入力内容を確認してください。', errors: validation.errors }, 400);

  const input = validation.input;
  const origin = request.headers.get('origin');
  if (origin) {
    const requestOrigin = new URL(request.url).origin;
    if (origin !== requestOrigin) {
      console.warn('Rejected contact request from unexpected origin');
      return json({ ok: false, message: '送信内容を確認してください。' }, 403);
    }
  }

  const gasUrl = getSecret('CONTACT_GAS_URL');
  const sharedSecret = getSecret('CONTACT_SHARED_SECRET');

  if (!gasUrl || !sharedSecret) {
    console.error('Contact environment variables are not configured.');
    return json({ ok: false, message: '問い合わせ機能は現在設定中です。時間をおいてお試しください。' }, 503);
  }

  const normalized = normalizeContactInput(input);
  const payload = {
    _secret: sharedSecret,
    source: contactSource(input.toolSource),
    receivedAt: new Date().toISOString(),
    name: normalized.name ?? '',
    email: normalized.email,
    category: normalized.category ?? '',
    problem: normalized.problem,
    request: normalized.request ?? '',
    budget: normalized.budget ?? '',
    timing: normalized.timing ?? '',
  };

  let gasResponse: Response;
  try {
    gasResponse = await fetch(gasUrl, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch {
    console.error('Contact forwarding request failed');
    return json({ ok: false, message: '送信に失敗しました。時間をおいてもう一度お試しください。' }, 502);
  }

  let gasResult: unknown;
  try {
    gasResult = await gasResponse.json();
  } catch {
    console.error('Contact forwarding returned a non-JSON response', gasResponse.status);
    return json({ ok: false, message: '送信に失敗しました。時間をおいてもう一度お試しください。' }, 502);
  }

  if (!gasResponse.ok || !isContactAccepted(gasResult)) {
    console.error('Contact forwarding failed', gasResponse.status);
    return json({ ok: false, message: '送信に失敗しました。時間をおいてもう一度お試しください。' }, 502);
  }

  // 送信成功時のみ、固定の送信元分類を記録。名前・メール・相談内容・ファイルは記録しない。
  console.info('contact_accepted', payload.source);
  await Promise.race([record(request,'accepted').catch(()=>{}),new Promise(resolve=>setTimeout(resolve,600))]);
  return json({ ok: true, message: 'お問い合わせを受け付けました。' });
};
