import { env } from 'cloudflare:workers';
import { beforeAll, describe, expect, it } from 'vitest';
import { collectMissing, localizeHtml } from '../src/i18n';
import { callback, coreHooks, post, request, signIn } from './helpers';

/** Every page in Turkish, and nothing left in English (src/locales/tr.ts). */

const tr = { 'Accept-Language': 'tr-TR,tr;q=0.9' };

describe('Turkish', () => {
  let support = '';
  let admin = '';
  let old = '';
  let second = '';

  beforeAll(async () => {
    await coreHooks().testReset();
    await env.EVIDENCE.put('claims/cl-1/e-1', new Uint8Array([1]), {
      httpMetadata: { contentType: 'image/jpeg' },
    });
    support = await signIn('support-1!aal2');
    admin = await signIn('admin-1!aal2');
    old = await signIn('owner-1!old');
    second = await signIn('admin-2!aal2');
  });

  it('serves every page without an untranslated sentence', async () => {
    const missing = collectMissing();
    const get = async (path: string, cookie = '') => {
      const response = await request(path, {
        headers: { ...tr, ...(cookie ? { Cookie: cookie } : {}) },
      });
      expect(response.headers.get('Content-Language'), path).toBe('tr');
      return response.text();
    };
    const send = async (path: string, cookie: string, form: Record<string, string> = {}) =>
      (await post(path, cookie, form, tr)).text();

    await get('/');
    await get('/nope');
    await get('/', await signIn('outsider!aal2'));
    await (await callback('admin-1')).text();
    for (const cookie of [support, admin, old]) {
      for (const path of [
        '/',
        '/reviews',
        '/reviews?kind=delivery',
        '/reviews?kind=missing_vin',
        '/reviews?kind=plate_conflict',
        '/reviews/r-vin',
        '/reviews/r-plate',
        '/reviews/r-del',
        '/partners',
        '/partners/p-1',
        '/agents',
        '/agents?status=banned',
        '/agents/agent-1',
        '/money',
        '/money?partner=p-1',
        '/money/ledger',
        '/settings',
        '/readiness',
        '/search?q=ali',
        '/search?q=zz',
        '/money/accounting',
        '/money/accounting?month=2026-10',
        '/guide/documents',
        '/guide/readiness',
        '/guide/accounting',
        '/guide',
        '/guide/overview',
        '/guide/settings',
        '/guide/glossary',
        '/audit',
        '/privacy',
        '/privacy?q=34ABC123',
        '/privacy?q=ali@example.com',
        '/privacy?q=nobody@example.com',
        '/privacy?q=ab',
        '/system',
        '/audit?subject=case:c-1',
        '/audit?subject=nothing:here',
        '/audit?subject=%3Cx%3E',
      ]) {
        await get(path, cookie);
      }
    }
    for (const done of ['saved', 'activated', 'suspended'])
      await get(`/partners/p-1?done=${done}`, admin);
    for (const done of ['accepted', 'rejected', 'delivered', 'dismissed'])
      await get(`/reviews?done=${done}`, admin);
    for (const done of ['invoiced', 'received', 'approved', 'waiting', 'sent', 'numbered'])
      await get(`/money?done=${done}`, admin);
    for (const done of ['gp_mailed', 'gp_unsent'])
      await get(`/money/documents?done=${done}`, admin);
    for (const kind of ['missing', 'draft', 'e_fatura'])
      await get(`/money/documents?kind=${kind}&q=ay&month=2026-01`, admin);
    await get('/money/documents?done=document', admin);
    await get('/money/documents', old);
    await get('/money/payouts/po-gp/document', old);
    await get('/money/payouts/po-gp/document?done=gp_unsent', admin);
    await send('/money/payouts/po-esmm/document', admin, { back: 'archive', number: 'x' });
    await get('/settings?done=saved', admin);
    await get('/settings?done=reset', admin);
    for (const done of ['signed', 'unsigned']) await get(`/readiness?done=${done}`, admin);
    await send('/readiness/legal_privacy', admin, { signer: 'x' });
    await send('/agents/agent-1/documents/doc-2/decide', admin, { outcome: 'x' });
    await send('/agents/agent-1/documents/doc-2/decide', admin, { outcome: 'mismatch' });
    await get('/agents/agent-1?done=document_decided', admin);
    await send('/money/accounting/2026-11/close', admin);
    await get('/money/accounting?month=2026-10&done=month_closed', admin);
    const tax = { tax: 'vat', period: '2026-11', amount: '4791', paid_on: '2026-12-20' };
    await send('/money/taxes/paid', admin, { ...tax, amount: 'x' });
    await send('/money/taxes/paid', admin, { ...tax, period: '2026-12' });
    await send('/money/taxes/paid', admin, { ...tax, paid_on: '2027-02-01' });
    await send('/money/taxes/paid', admin, tax);
    await send('/money/taxes/paid', admin, tax);
    for (const done of ['tax_paid', 'tax_unpaid'])
      await get(`/money/accounting?done=${done}`, admin);
    await send('/settings', admin, { strike_limit: '99' });
    await send('/settings/reset', admin, { key: 'nope' });
    await send('/reviews/r-del/deliver', admin, { check_plate_matches: '1' });
    await get('/agents/agent-1?done=agent_returned', admin);
    await get('/agents?done=saved', admin);
    await get('/agents/agent-1?done=saved', admin);
    await get('/agents/agent-1', old);
    await send('/agents/agent-1/iban', admin, { iban: 'TR320010009999901234567890', checked: '1' });
    await send('/agents/agent-1/iban', admin, { iban: 'x' });

    // Errors shown on pages.
    await send('/reviews/r-vin/accept', support, { vin: 'x' });
    await send('/reviews/r-vin/reject', support, { reason: '' });
    await send('/reviews/r-del/deliver', support);
    await send('/reviews/r-del/dismiss', admin, { reason: '' });
    await send('/agents/agent-1/video-call', admin, {});
    await send('/agents/agent-1/video-call', admin, { seen: '1', result: 'failed' });
    await get('/agents/agent-1', admin);
    await get('/agents/agent-1?done=call_recorded', admin);
    await send('/privacy/evidence/e-1/erase', admin, { reason: '' });
    await send('/privacy/cases/c-5/erase', admin, { reason: 'x' });
    await send('/privacy/requests', admin, {});
    await send('/privacy/documents/d-1/erase', admin, { reason: 'x', q: 'ali@example.com' });
    await get('/privacy?q=ali@example.com', admin);
    for (const done of ['erased', 'redacted', 'request_opened', 'request_closed'])
      await get(`/privacy?done=${done}`, admin);
    await send('/partners/p-1/status', admin, { status: 'active' });
    await send('/money/invoices/i-1/number', admin, { number: '!' });
    await send('/money/invoices/i-1/number', admin, { number: 'EMA2026000000009' });
    await get('/money', admin);
    // Requests to an agent, erasure, the sealed archive.
    await send('/agents/agent-1/ask', admin, {});
    await send('/agents/agent-1/ask', admin, { what1: 'info:address', note1: 'x' });
    await send('/agents/agent-1/requests/ar-2/settle', admin, { status: 'accepted' });
    await send('/agents/agent-1/requests/ar-2/again', admin, { note: 'Yeniden yükleyin' });
    await send('/agents/agent-1/requests/ar-1/again', admin, { note: 'x' });
    for (const done of ['asked', 'request_settled'])
      await get(`/agents/agent-1?done=${done}`, admin);
    await get('/agents/agent-1/erase', admin);
    await get('/agents/agent-1/erase', old);
    await get('/agents/agent-1/erase', support);
    await send('/agents/agent-1/erase', admin, { reason: 'x', confirm: 'no' });
    await coreHooks().testPayoutsPending(2);
    await get('/agents/agent-1/erase', admin);
    await send('/agents/agent-1/erase', admin, { reason: 'talep', confirm: 'SİL' });
    await coreHooks().testPayoutsPending(0);
    await send('/agents/agent-1/erase/refuse', admin, { reason: 'x' });
    await get('/support', admin);
    await get('/support/tk-1', admin);
    await get('/support/tk-1?reply=payment-when', admin);
    await get('/support/replies', admin);
    await send('/support/replies', admin, {
      title_en: 'x',
      title_tr: 'y',
      audience: 'all',
      body: 'kısa',
    });
    await get('/support/replies?done=reply_saved', admin);
    await get('/privacy/holds', admin);
    await get('/privacy/retention', admin);
    await get('/privacy', admin);
    await get('/privacy/inventory', admin);
    await get('/privacy/destruction?month=2026-11', admin);
    await get('/privacy/breaches', admin);
    await send('/privacy/breaches', admin, { title: 'x', what: '' });
    await send('/privacy/breaches', admin, {
      title: 'Kayıp',
      what: 'Bir dizüstü kayboldu.',
      learned_at: '2026-11-29T08:00',
    });
    await get('/privacy/breaches/br-1?done=breach_recorded', admin);
    await send('/privacy/breaches/br-1', admin, { title: 'Kayıp', what: 'x', close: '1' });
    await send('/privacy/breaches/br-1', admin, {
      title: 'Kayıp',
      what: 'x',
      board_notified_at: '2026-11-29T09:00',
      close: '1',
    });
    await get('/privacy/breaches/br-1', admin);
    await get('/privacy/archive', admin);
    await get('/privacy/archive?q=nobody', admin);
    await get('/privacy/archive?done=erased_agent', admin);
    await get('/privacy/archive', support);
    await get('/privacy/archive/arch-1', admin);
    await get('/privacy/archive/arch-1', old);
    await get('/privacy/archive/arch-0', admin);
    await send('/privacy/archive/arch-1/download', admin, { reason: 'x' });
    await send('/privacy/archive/arch-0/download', admin, { reason: 'Mahkeme yazısı 2027/1' });
    await get('/privacy?done=erasure_refused', admin);
    await get('/guide/requests', admin);
    await get('/guide/erasure', admin);
    await get('/', admin);

    await send('/agents/agent-1/status', admin, { status: 'active', reason: 'x' });
    await send('/partners/p-1', admin, { legal_name: 'X', vkn: '1', reconfirm_days: '14' });
    await send('/partners/p-1', admin, { legal_name: 'X', vkn: '', reconfirm_days: '500' });
    await send('/partners/p-1/prices', admin, { default: '', rules: '' });
    await send('/partners/p-1/prices', admin, { default: '100', rules: 'a;b' });
    await send('/partners/p-1/fields', admin, { key: 'Bad Key', label_tr: 'a', label_en: 'b' });
    await send('/partners/p-1/fields', admin, { key: 'portfolio', label_tr: 'a', label_en: 'b' });
    await send('/partners/p-1/fields/f-9/retire', admin);
    await send('/agents/agent-1/status', admin, { status: 'active', reason: '' });
    await send('/agents/agent-1/status', admin, { status: 'nope', reason: 'x' });
    await send('/money/receipts', admin, { invoice_id: 'i-1', amount: 'x' });
    await send('/money/receipts', admin, { invoice_id: 'i-9', amount: '10' });
    await send('/money/receipts', admin, {
      invoice_id: 'i-1',
      amount: '10',
      value_date: '2026-11-01',
      bank_ref: 'A',
    });
    await send('/money/receipts', admin, {
      invoice_id: 'i-1',
      amount: '10',
      value_date: '2026-11-01',
      bank_ref: 'A',
    });
    await send('/money/receipts', admin, {
      invoice_id: 'i-1',
      amount: '10',
      value_date: 'x',
      bank_ref: 'B',
    });
    await send('/money/payouts/po-big/order', admin);
    await get('/money', admin);
    await send('/money/payouts/po-big/order', admin);
    await send('/money/payouts/po-small/sent', admin, { bank_ref: '' });
    await send('/money/payouts/po-nope/order', admin);
    await send('/money/payouts/po-big/sent', second, { bank_ref: 'x' });
    await send('/money/invoices', admin, { partner_id: 'p-1' });
    await send('/money/invoices', admin, { partner_id: 'p-1' });
    await get('/', admin);
    await send('/settings', admin, { claim_hours: 'x' });
    await send('/settings/payout-rule', admin, { share: '', fixed: '', min: '', max: '' });
    await send('/settings/payout-rule', admin, { share: 'x', fixed: '', min: '', max: '' });
    await send('/settings/payout-rule', admin, { share: '', fixed: 'x', min: '', max: '' });
    await send('/settings/payout-rule', admin, { share: '5', fixed: '', min: 'x', max: '' });
    await send('/settings/payout-rule', admin, { share: '5', fixed: '', min: '9', max: '1' });
    await send('/reviews/r-del/deliver', admin);
    await get('/reviews/r-del', admin);
    await post(
      '/partners/p-1/status',
      admin,
      { status: 'x' },
      { ...tr, Origin: 'https://evil.example' },
    ).then((r) => r.text());

    // Onboarding: every state, every action, and their errors.
    await get('/onboarding', admin);
    await get('/onboarding?status=signed', support);
    await get('/onboarding/ob-signed', admin);
    await get('/onboarding/ob-signed', old);
    await get('/onboarding/ob-signed', second);
    await get('/onboarding/ob-progress', admin);
    await get('/onboarding/ob-invited', support);
    await send('/onboarding', admin, {
      company: 'X',
      kind: 'bank',
      contact_name: 'Y',
      contact_email: 'ops@ornek.example',
      locale: 'tr',
      reconfirm_days: '14',
      default: '100',
      rules: '',
    });
    await send('/onboarding', admin, { company: 'X', default: 'x' });
    await send('/onboarding/ob-signed/approve', admin);
    await send('/onboarding/ob-signed/return', second, { reason: '' });
    for (const done of [
      'invited',
      'invited_unsent',
      'resent',
      'returned',
      'onboarded',
      'declined',
      'cancelled',
    ]) {
      await get(`/onboarding/ob-invited?done=${done}`, admin);
    }
    await send('/onboarding/ob-signed/approve', second);
    await get('/onboarding/ob-signed', second);
    await send('/onboarding/ob-progress/reject', second, { reason: 'Yetki yok' });
    await get('/onboarding/ob-progress', second);
    await send('/onboarding/ob-invited/cancel', second, { reason: 'x' });
    await get('/onboarding/ob-invited', second);
    await send('/onboarding/ob-invited/resend', second);
    await get('/onboarding?status=expired', admin);

    // Invitation requests: lists, a new one, a declined one, inviting from one, declining.
    await get('/onboarding/requests', admin);
    await get('/onboarding/requests?status=all', support);
    await get('/onboarding/requests?status=invited', admin);
    await get('/onboarding/requests/req-new', admin);
    await get('/onboarding/requests/req-new', support);
    await get('/onboarding/requests/req-old', admin);
    await get('/onboarding/requests/req-free', admin);
    await get('/onboarding?request=req-new', admin);
    await send('/onboarding/requests/req-old/decline', second, { note: '' });
    for (const done of ['request_declined', 'request_declined_quietly']) {
      await get(`/onboarding/requests/req-old?done=${done}`, admin);
    }
    await send('/onboarding', second, {
      company: 'Firma Varlık A.Ş.',
      kind: 'vys',
      contact_name: 'Zeynep Kaya',
      contact_email: 'zeynep@firma.example',
      locale: 'tr',
      reconfirm_days: '14',
      default: '100',
      rules: '',
      request_id: 'req-new',
    });
    await get('/onboarding/requests/req-new', admin);
    await get('/onboarding/requests', admin);
    await send('/settings/mail-route', second, { key: 'invitation_requests', address: 'nope' });
    await send('/settings/mail-route', second, { key: 'other', address: 'a@b.example' });
    await send('/settings/mail-route', second, {
      key: 'invitation_requests',
      address: 'ekip@emanet.dev',
    });
    await get('/settings?done=route_saved', second);

    // Payouts: one whose agent changed their IBAN after approval, one this admin confirmed.
    await coreHooks().testMovedPayout();
    await get('/money', admin);

    // 2earl's company details: missing, a wrong field, set, read only.
    await get('/settings', support);
    const company = {
      name: '2earl Teknoloji A.Ş.',
      address: 'Maslak Mah. Büyükdere Cad. No: 255, İstanbul',
      taxOffice: 'Maslak',
      vkn: '0123456789',
      mersis: '0012345678900015',
      kep: '2earl@hs01.kep.tr',
      email: 'legal@2earl.com',
    };
    await send('/settings/provider', second, { ...company, vkn: '1' });
    await send('/settings/provider', second, company);
    await get('/settings', support);
    await get('/settings', second);

    expect([...missing].sort()).toEqual([]);
  });

  it('translates the texts under each evidence photo', async () => {
    const page = await (
      await request('/reviews/r-del', { headers: { ...tr, Cookie: admin } })
    ).text();
    const gallery = /<ul class="evidence"[\s\S]*?<\/ul>/.exec(page)?.[0] ?? '';
    expect(gallery).toContain('<span>Yediemin teslim tutanağı</span>');
    expect(gallery).toContain('<span>Olay yerinde fotoğraf</span>');
    expect(gallery).toMatch(/<span class="hint">Çekildi <time[^>]*>[^<]*<\/time> · alındı <time/);
    expect(gallery).toContain('Üstlenmeden önce çekilmiş');
    expect(gallery).toContain('Dosya silindi');
    expect(page).toContain('5 dk');
    expect(gallery).not.toMatch(/Taken|received|receipt|Photo at|deleted/);
  });

  it('translates what stands beside a link that holds a picture or a block', () => {
    expect(
      localizeHtml(
        '<li><a href="/x"><img src="/x" alt="Evidence"></a> <span>Police report</span></li>',
        'tr',
      ),
    ).toBe('<li><a href="/x"><img src="/x" alt="Kanıtlar"></a> <span>Polis tutanağı</span></li>');
    expect(
      localizeHtml('<p>Evidence <a href="/x" title="Vehicle"><img src="/x"></a></p>', 'tr'),
    ).toBe('<p>Kanıtlar <a href="/x" title="Araç"><img src="/x"></a></p>');
  });
});
