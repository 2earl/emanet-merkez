import { env } from 'cloudflare:workers';
import { beforeEach, describe, expect, it } from 'vitest';
import { callsOf, coreHooks, post, request, signIn } from './helpers';

beforeEach(async () => {
  await coreHooks().testReset();
});

const invite = {
  company: 'Yeni Varlık',
  kind: 'vys',
  contact_name: 'Can Kaya',
  contact_email: 'can@yenivarlik.example',
  locale: 'tr',
  reconfirm_days: '14',
  default: '12500',
  rules: 'Ford;*;;;15000',
};

describe('onboarding', () => {
  it('lists companies, signed ones on today’s page', async () => {
    const cookie = await signIn('support-1!aal2');
    const list = await (await request('/onboarding', { headers: { Cookie: cookie } })).text();
    expect(list).toContain('Örnek Bank A.Ş.');
    // Support can read but not invite.
    expect(list).not.toContain('Send the invitation');
    const signed = await (
      await request('/onboarding?status=signed', { headers: { Cookie: cookie } })
    ).text();
    expect(signed.match(/href="\/onboarding\/ob-/g)).toHaveLength(1);
    const today = await (await request('/', { headers: { Cookie: cookie } })).text();
    expect(today).toContain('Companies to approve');
    expect((await post('/onboarding', cookie, invite)).status).toBe(403);
  });

  it('invites a company with its fees', async () => {
    const cookie = await signIn('admin-1!aal2');
    const response = await post('/onboarding', cookie, invite);
    expect(response.status).toBe(303);
    expect(response.headers.get('Location')).toMatch(
      /^\/onboarding\/ob-[0-9a-f]{8}\?done=invited$/,
    );
    const [call] = await callsOf('inviteCompany');
    expect(call?.[0]).toBe('admin-1');
    expect(call?.[1]).toMatchObject({
      company: 'Yeni Varlık',
      kind: 'vys',
      contactEmail: 'can@yenivarlik.example',
      locale: 'tr',
      priceList: { default_kurus: 1_250_000, rules: [{ make: 'Ford', fee_kurus: 1_500_000 }] },
    });
    const again = await post('/onboarding', cookie, invite);
    expect(again.status).toBe(409);
    expect(await again.text()).toContain('already has an open invitation');
    const badFees = await post('/onboarding', cookie, {
      ...invite,
      default: 'x',
      contact_email: 'b@x.example',
    });
    expect(badFees.status).toBe(422);
  });

  it('shows what the company gave, with a warning when someone else accepted', async () => {
    const cookie = await signIn('owner-1!aal2');
    const page = await (
      await request('/onboarding/ob-signed', { headers: { Cookie: cookie } })
    ).text();
    expect(page).toContain('Büyükdere Cad. 1, İstanbul');
    expect(page).toContain('Tax certificate');
    expect(page).toContain('isn’t the signatory named in the details');
    expect(page).toContain('Approve and activate');
    // The acceptance cleared by an earlier send-back is still listed.
    expect(page).toContain('Earlier acceptances');
    expect(page).toContain('efefefefefefefef');
    // The six steps: accepted, but the tax certificate is still the company's to upload.
    expect(page).toContain('The way in');
    expect(page).toContain('The company uploads the signature circular and the tax certificate.');
    expect(page).toMatch(
      /<li class="now" aria-current="step">\s*<div class="journey-head"><h3>Documents/,
    );
    expect(page).toContain('Missing: Tax certificate');
    expect(page).toContain('id="decide"');
    const list = await (await request('/onboarding', { headers: { Cookie: cookie } })).text();
    expect(list).toContain('Whose move');
    expect(list).toContain('<span class="turn theirs" translate="no">Company</span>');
  });

  it('lets someone other than the inviter approve, with a fresh second factor', async () => {
    const inviter = await signIn('admin-1!aal2');
    const own = await (
      await request('/onboarding/ob-signed', { headers: { Cookie: inviter } })
    ).text();
    expect(own).toContain('another admin approves it');
    expect(own).not.toContain('Approve and activate');
    expect((await post('/onboarding/ob-signed/approve', inviter, {})).status).toBe(409);

    const stale = await signIn('owner-1!old');
    const redirected = await post('/onboarding/ob-signed/approve', stale, {});
    expect(redirected.headers.get('Location')).toContain('second_factor=1');

    const owner = await signIn('owner-1!aal2');
    const approved = await post('/onboarding/ob-signed/approve', owner, {});
    expect(approved.headers.get('Location')).toBe('/onboarding/ob-signed?done=onboarded');
    // Emanet is turned on for the organization in login, as the person who approved.
    const authz = env.AUTHZ as unknown as { testEnrolled(): Promise<[string, string][]> };
    expect(await authz.testEnrolled()).toContainEqual(['org_ornek', 'owner-1']);
    expect(await callsOf('approveOnboarding')).toEqual([
      ['admin-1', 'ob-signed'],
      ['owner-1', 'ob-signed'],
    ]);
  });

  it('lets the inviter approve in development mode', async () => {
    const owner = await signIn('owner-1!aal2');
    await post('/settings/dev-mode', owner, { on: '1' });

    const inviter = await signIn('admin-1!aal2');
    const own = await (
      await request('/onboarding/ob-signed', { headers: { Cookie: inviter } })
    ).text();
    expect(own).toContain('Approve and activate');
    expect(own).not.toContain('another admin approves it');
    const approved = await post('/onboarding/ob-signed/approve', inviter, {});
    expect(approved.headers.get('Location')).toBe('/onboarding/ob-signed?done=onboarded');
  });

  it('lists what is missing before a company can be approved', async () => {
    const cookie = await signIn('owner-1!aal2');
    await coreHooks().testSignoffsOpen(['Legal', 'Accounting']);
    const page = await (
      await request('/onboarding/ob-signed', { headers: { Cookie: cookie } })
    ).text();
    expect(page).toContain('Before you approve');
    expect(page).toContain('The sign-offs on the Readiness page are recorded.');
    expect(page).toContain('href="/readiness"');
    expect(page).toContain('Legal, Accounting');
    expect(page).toContain('development mode');
    expect(page).not.toContain('Approve and activate');
    await coreHooks().testSignoffsOpen([]);
    const clear = await (
      await request('/onboarding/ob-signed', { headers: { Cookie: cookie } })
    ).text();
    expect(clear).toContain('Approve and activate');
  });

  it('sends back, rejects, cancels and resends, each with what it needs', async () => {
    const cookie = await signIn('admin-2!aal2');
    expect((await post('/onboarding/ob-signed/return', cookie, { reason: '' })).status).toBe(422);
    expect(
      (await post('/onboarding/ob-signed/return', cookie, { reason: 'Adres eksik' })).headers.get(
        'Location',
      ),
    ).toBe('/onboarding/ob-signed?done=returned');
    expect(
      (await post('/onboarding/ob-progress/reject', cookie, { reason: 'Yetki yok' })).headers.get(
        'Location',
      ),
    ).toBe('/onboarding/ob-progress?done=declined');
    expect((await post('/onboarding/ob-invited/resend', cookie, {})).headers.get('Location')).toBe(
      '/onboarding/ob-invited?done=resent',
    );
    expect(
      (await post('/onboarding/ob-invited/cancel', cookie, { reason: 'Yanlış adres' })).headers.get(
        'Location',
      ),
    ).toBe('/onboarding/ob-invited?done=cancelled');
    expect((await post('/onboarding/ob-invited/resend', cookie, {})).status).toBe(409);
  });

  it('streams a document only through its own onboarding, sandboxed', async () => {
    await env.DOCUMENTS.put('onboarding/ob-signed/d-1', new Uint8Array([0x25, 0x50, 0x44, 0x46]), {
      httpMetadata: { contentType: 'application/pdf' },
    });
    const cookie = await signIn('support-1!aal2');
    const doc = await request('/onboarding/ob-signed/documents/d-1', {
      headers: { Cookie: cookie },
    });
    expect(doc.status).toBe(200);
    expect(doc.headers.get('Content-Type')).toBe('application/pdf');
    expect(doc.headers.get('Content-Security-Policy')).toContain('sandbox');
    await doc.arrayBuffer();
    expect(await callsOf('recordView')).toEqual([
      ['support-1', 'onboarding:ob-signed', 'document d-1'],
    ]);
    expect(
      (await request('/onboarding/ob-progress/documents/d-1', { headers: { Cookie: cookie } }))
        .status,
    ).toBe(404);
    expect((await request('/onboarding/ob-signed/documents/d-1')).status).toBe(302);
  });
});

describe('2earl’s company details', () => {
  beforeEach(async () => {
    await coreHooks().testReset();
  });

  const details = {
    name: '2earl Teknoloji A.Ş.',
    address: 'Maslak Mah. Büyükdere Cad. No: 255, Sarıyer, İstanbul',
    taxOffice: 'Maslak',
    vkn: '0123456789',
    mersis: '0012345678900015',
    kep: '2earl@hs01.kep.tr',
    email: 'legal@2earl.com',
  };

  it('warns until they are set, and sets them with a fresh second factor', async () => {
    const owner = await signIn('owner-1!aal2');
    expect(await (await request('/onboarding', { headers: { Cookie: owner } })).text()).toContain(
      'Companies can’t accept the agreement until',
    );
    const settings = await (await request('/settings', { headers: { Cookie: owner } })).text();
    expect(settings).toContain('Not set yet');
    expect(settings).toContain('Save company details');

    const stale = await signIn('owner-1!old');
    const redirected = await post('/settings/provider', stale, details);
    expect(redirected.headers.get('Location')).toContain('second_factor=1');
    const support = await signIn('support-1!aal2');
    expect((await post('/settings/provider', support, details)).status).toBe(403);

    const bad = await post('/settings/provider', owner, { ...details, vkn: '12' });
    expect(bad.status).toBe(422);
    const page = await bad.text();
    expect(page).toContain('A company’s tax number has 10 digits.');
    // What was typed stays in the form.
    expect(page).toContain('Maslak Mah.');

    const saved = await post('/settings/provider', owner, details);
    expect(saved.headers.get('Location')).toBe('/settings?done=saved');
    expect((await callsOf('setProvider')).at(-1)).toEqual(['owner-1', details]);
    expect(
      await (await request('/onboarding', { headers: { Cookie: owner } })).text(),
    ).not.toContain('Companies can’t accept the agreement until');
    const readOnly = await (await request('/settings', { headers: { Cookie: support } })).text();
    expect(readOnly).toContain('2earl Teknoloji A.Ş.');
  });
});

describe('partner email notices', () => {
  beforeEach(async () => {
    await coreHooks().testReset();
  });

  it('shows the contact and turns notices off and on', async () => {
    const admin = await signIn('admin-1!aal2');
    const page = await (await request('/partners/p-1', { headers: { Cookie: admin } })).text();
    expect(page).toContain('ops@testbank.example');
    expect(page).toContain('Turn notices off');
    const off = await post('/partners/p-1/notices', admin, { on: '0' });
    expect(off.headers.get('Location')).toBe('/partners/p-1?done=saved');
    expect(await callsOf('setPartnerNotices')).toEqual([['admin-1', 'p-1', false]]);
    const after = await (await request('/partners/p-1', { headers: { Cookie: admin } })).text();
    expect(after).toContain('Turn notices on');
    const support = await signIn('support-1!aal2');
    expect((await post('/partners/p-1/notices', support, { on: '1' })).status).toBe(403);
  });

  it('lists invitation requests on today’s page and the onboarding page', async () => {
    const cookie = await signIn('support-1!aal2');
    const today = await (await request('/', { headers: { Cookie: cookie } })).text();
    expect(today).toContain('Invitation requests to answer');
    const list = await (await request('/onboarding', { headers: { Cookie: cookie } })).text();
    expect(list).toContain('New invitation requests');
    expect(list).toContain('href="/onboarding/requests/req-new"');
    const requests = await (
      await request('/onboarding/requests', { headers: { Cookie: cookie } })
    ).text();
    expect(requests).toContain('Firma Varlık A.Ş.');
    expect(requests).not.toContain('req-old');
    const detail = await (
      await request('/onboarding/requests/req-new', { headers: { Cookie: cookie } })
    ).text();
    expect(detail).toContain('zeynep@firma.example');
    expect(detail).toContain('Yaklaşık 300 dosyamız var.');
    // What to check first: a look-alike partner, an open onboarding, earlier requests.
    expect(detail).toContain('A partner with a similar name is already on Emanet');
    expect(detail).toContain('href="/partners/p-1"');
    expect(detail).toContain('earlier requests');
    expect(detail).not.toContain('free email account, not');
    const free = await (
      await request('/onboarding/requests/req-free', { headers: { Cookie: cookie } })
    ).text();
    expect(free).toContain('free email account, not');
    // Support reads; only owners and admins act.
    expect(detail).not.toContain('Decline the request');
    expect((await post('/onboarding/requests/req-new/decline', cookie, {})).status).toBe(403);
    expect(
      (await request('/onboarding/requests/nope', { headers: { Cookie: cookie } })).status,
    ).toBe(404);
  });

  it('invites from a request with the form filled in, and links them', async () => {
    const cookie = await signIn('admin-1!aal2');
    const form = await (
      await request('/onboarding?request=req-new', { headers: { Cookie: cookie } })
    ).text();
    expect(form).toContain('Filled in from the request');
    expect(form).toContain('name="request_id" value="req-new"');
    expect(form).toContain('value="zeynep@firma.example"');
    const sent = await post('/onboarding', cookie, {
      ...invite,
      company: 'Firma Varlık A.Ş.',
      contact_email: 'zeynep@firma.example',
      request_id: 'req-new',
    });
    expect(sent.status).toBe(303);
    const [call] = await callsOf('inviteCompany');
    expect(call?.[2]).toBe('req-new');
    const detail = await (
      await request('/onboarding/requests/req-new', { headers: { Cookie: cookie } })
    ).text();
    expect(detail).toContain('Open the onboarding');
    expect(detail).not.toContain('Decline the request');
    // A handled request no longer fills the form.
    const again = await (
      await request('/onboarding?request=req-new', { headers: { Cookie: cookie } })
    ).text();
    expect(again).not.toContain('Filled in from the request');
  });

  it('declines a request with an internal note, emailing them or not', async () => {
    const cookie = await signIn('admin-1!aal2');
    const declined = await post('/onboarding/requests/req-new/decline', cookie, {
      note: 'Not a creditor',
    });
    expect(declined.headers.get('Location')).toBe(
      '/onboarding/requests/req-new?done=request_declined_quietly',
    );
    expect(await callsOf('declineInvitationRequest')).toEqual([
      ['admin-1', 'req-new', { note: 'Not a creditor', tell: false }],
    ]);
    const twice = await post('/onboarding/requests/req-new/decline', cookie, { tell: '1' });
    expect(twice.status).toBe(409);
    expect(await twice.text()).toContain('already handled');
  });

  it('sets where invitation request emails go', async () => {
    const cookie = await signIn('admin-1!aal2');
    const page = await (await request('/settings', { headers: { Cookie: cookie } })).text();
    expect(page).toContain('kurumsal-ekip@emanet.dev');
    expect(page).toContain('action="/settings/mail-route"');
    const bad = await post('/settings/mail-route', cookie, {
      key: 'invitation_requests',
      address: 'nope',
    });
    expect(bad.status).toBe(422);
    expect(await bad.text()).toContain('isn’t an email address');
    const saved = await post('/settings/mail-route', cookie, {
      key: 'invitation_requests',
      address: ' Ekip@Emanet.dev ',
    });
    expect(saved.headers.get('Location')).toBe('/settings?done=route_saved#g-mail');
    expect(await callsOf('setMailRoute')).toContainEqual([
      'admin-1',
      'invitation_requests',
      'Ekip@Emanet.dev',
    ]);
  });
});
