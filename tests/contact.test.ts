/**
 * api/contact.ts üçün testlər.
 * İşə salmaq:  node --test tests/contact.test.ts
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildMessage, handleContact, parseContact } from '../api/contact.ts';
import type { IMailSender, MailMessage } from '../api/contact.ts';

class FakeSender implements IMailSender {
  readonly sent: MailMessage[] = [];
  private readonly fail: boolean;
  constructor(fail = false) {
    this.fail = fail;
  }
  async send(message: MailMessage): Promise<void> {
    if (this.fail) throw new Error('boom');
    this.sent.push(message);
  }
}

const post = (body: unknown): Request =>
  new Request('https://www.webify.az/api/contact', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });

const contactBody = { fname: 'Aysel', lname: 'Məmmədova', email: 'aysel@example.com', phone: '+994 50 123 45 67', message: 'Sayt lazımdır' };
const callbackBody = { type: 'callback', fname: 'Rəşad', phone: '050 123 45 67', page: '/sayt-hazirlanmasi', lang: 'az' };

test('əlaqə formu e-poçt tələb edir', () => {
  assert.equal(parseContact(contactBody).ok, true);
  assert.equal(parseContact({ ...contactBody, email: '' }).ok, false);
  assert.equal(parseContact({ ...contactBody, email: 'yanlis' }).ok, false);
});

test('zəng sorğusu e-poçtsuz qəbul olunur', () => {
  const result = parseContact(callbackBody);
  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(result.data.kind, 'callback');
    assert.equal(result.data.email, '');
    assert.equal(result.data.lang, 'az');
  }
});

test('ad və ya telefon olmayan sorğu rədd edilir', () => {
  assert.equal(parseContact({ ...callbackBody, fname: '  ' }).ok, false);
  assert.equal(parseContact({ ...callbackBody, phone: '12' }).ok, false);
  assert.equal(parseContact({ ...callbackBody, phone: 'abc-defg' }).ok, false);
  assert.equal(parseContact(null).ok, false);
  assert.equal(parseContact([]).ok, false);
});

test('gizli website sahəsi doldurulubsa spam sayılır', () => {
  const result = parseContact({ ...callbackBody, website: 'http://spam.example' });
  assert.deepEqual(result, { ok: false, spam: true });
});

test('zəng sorğusunun məktubunda telefon başlıqdadır və cavab ünvanı yoxdur', () => {
  const parsed = parseContact({ ...callbackBody, message: 'Onlayn mağaza' });
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  const mail = buildMessage(parsed.data, 'info@example.com');
  assert.match(mail.subject, /zəng sorğusu/);
  assert.match(mail.subject, /050 123 45 67/);
  assert.equal(mail.replyTo, undefined);
  assert.match(mail.text, /Qeyd: Onlayn mağaza/);
  assert.match(mail.text, /Səhifə: \/sayt-hazirlanmasi/);
});

test('əlaqə formunun məktubunda cavab ünvanı var və HTML qaçırılır', () => {
  const parsed = parseContact({ ...contactBody, message: '<script>alert(1)</script>' });
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  const mail = buildMessage(parsed.data, 'info@example.com');
  assert.equal(mail.replyTo?.email, 'aysel@example.com');
  assert.ok(!mail.html.includes('<script>'));
  assert.match(mail.html, /&lt;script&gt;/);
});

test('handleContact: düzgün sorğu göndərilir, yanlışda göndərmə olmur', async () => {
  const sender = new FakeSender();
  const ok = await handleContact(post(callbackBody), sender, 'info@example.com');
  assert.equal(ok.status, 200);
  assert.equal(sender.sent.length, 1);

  const bad = await handleContact(post({ type: 'callback', fname: 'X', phone: '1' }), sender, 'info@example.com');
  assert.equal(bad.status, 400);
  const broken = await handleContact(post('{bu json deyil'), sender, 'info@example.com');
  assert.equal(broken.status, 400);
  assert.equal(sender.sent.length, 1);
});

test('handleContact: bot üçün 200 qaytarır, amma məktub göndərmir', async () => {
  const sender = new FakeSender();
  const res = await handleContact(post({ ...callbackBody, website: 'x' }), sender, 'info@example.com');
  assert.equal(res.status, 200);
  assert.equal(sender.sent.length, 0);
});

test('handleContact: göndərmə alınmasa 502', async () => {
  const res = await handleContact(post(callbackBody), new FakeSender(true), 'info@example.com');
  assert.equal(res.status, 502);
  assert.deepEqual(await res.json(), { ok: false, error: 'send_failed' });
});
