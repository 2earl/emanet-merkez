import { env, exports } from 'cloudflare:workers';
import { beforeEach, describe, expect, it } from 'vitest';
import { ORIGIN, callback, callsOf, coreHooks, post, request, signIn } from './helpers';

beforeEach(async () => {
  await coreHooks().testReset();
});

describe('signed out', () => {
  it('offers one way to sign in on the start page, and the rail’s elsewhere', async () => {
    const home = await (await request('/')).text();
    expect(home.match(/href="\/signin"/g)).toHaveLength(1);
    expect(home).toContain('class="shell');
    expect(home).toMatch(/<body class="shell[^"]* bare"/);
    const missing = await (await request('/no-such-page')).text();
    expect(missing.match(/href="\/signin"/g) ?? []).toHaveLength(
      missing.includes('class="account"') ? 1 : 0,
    );
  });
});

describe('public pages', () => {
  it('serves the start page, robots.txt and the client metadata', async () => {
    const home = await request('/');
    expect(home.status).toBe(200);
    expect(await home.text()).toContain('href="/signin"><span>Sign in</span>');
    expect(home.headers.get('Content-Security-Policy')).toContain("default-src 'none'");
    expect(home.headers.get('X-Robots-Tag')).toBe('noindex, nofollow');
    expect(await (await request('/robots.txt')).text()).toContain('Disallow: /');
    const client = await (await request('/oauth/client.json')).json<Record<string, unknown>>();
    expect(client.client_id).toBe(`${ORIGIN}/oauth/client.json`);
    expect(client.scope).toBe('emanet:control');
  });

  it('always asks login for a second factor', async () => {
    const start = await request('/signin');
    const location = new URL(start.headers.get('Location') ?? '');
    expect(location.origin).toBe('https://login.2earl.com');
    expect(location.searchParams.get('acr_values')).toBe('urn:2earl:aal2');
    expect(location.searchParams.get('resource')).toBe(ORIGIN);
  });
});

describe('who gets in', () => {
  it('sends people who are not signed in to sign in', async () => {
    const response = await request('/money');
    expect(response.status).toBe(302);
    expect(response.headers.get('Location')).toBe('/signin?return=%2Fmoney');
  });

  it('closes every path that isn’t one of the few public ones, even one nobody added yet', async () => {
    for (const path of ['/not-a-page-yet', '/money/x', '/onboarding/requests/req-new']) {
      const response = await request(path);
      expect(response.status).toBe(302);
      expect(response.headers.get('Location')).toMatch(/^\/signin\?return=/);
    }
    const outsider = await signIn('outsider!aal2');
    const unknown = await request('/not-a-page-yet', { headers: { Cookie: outsider } });
    expect(unknown.status).toBe(403);
    // The public ones stay open.
    expect((await request('/app.css')).status).toBe(200);
    expect((await request('/signin')).status).not.toBe(403);
  });

  it('refuses a sign-in without a second factor', async () => {
    const response = await callback('admin-1');
    expect(response.status).toBe(403);
    expect(await response.text()).toContain('needs your second factor');
  });

  it('refuses people who are not staff', async () => {
    const cookie = await signIn('outsider!aal2');
    for (const path of ['/', '/reviews', '/money']) {
      const response = await request(path, { headers: { Cookie: cookie } });
      expect(response.status).toBe(403);
      expect(await response.text()).toContain('Staff only');
    }
  });

  it('lets in members of Emanet’s team in login, who aren’t 2earl staff', async () => {
    const authz = env.AUTHZ as unknown as {
      testGive(uid: string, permissions: string[]): Promise<void>;
    };
    await authz.testGive('teammate-1', ['emanet:control.review']);
    const cookie = await signIn('teammate-1!aal2');
    const home = await request('/', { headers: { Cookie: cookie } });
    expect(home.status).toBe(200);
    expect(await home.text()).toContain('Emanet team');
    await authz.testGive('teammate-1', []);
    expect((await request('/', { headers: { Cookie: cookie } })).status).toBe(403);
  });

  it('refuses forms from other sites', async () => {
    const cookie = await signIn('admin-1!aal2');
    const response = await post(
      '/partners/p-1/status',
      cookie,
      { status: 'suspended' },
      { Origin: 'https://evil.example' },
    );
    expect(response.status).toBe(403);
    expect(await callsOf('setPartnerStatus')).toEqual([]);
  });

  it('serves every staff page', async () => {
    const cookie = await signIn('support-1!aal2');
    for (const path of [
      '/',
      '/reviews',
      '/reviews?kind=delivery',
      '/reviews/r-vin',
      '/reviews/r-plate',
      '/reviews/r-del',
      '/partners',
      '/partners/p-1',
      '/agents',
      '/agents?status=kyc_pending',
      '/agents/agent-1',
      '/money',
      '/money?partner=p-1',
      '/money/ledger',
      '/settings',
    ]) {
      const response = await request(path, { headers: { Cookie: cookie } });
      expect(response.status, path).toBe(200);
      const html = await response.text();
      expect(html, path).toContain('Emanet Merkez');
      expect(html, path).toContain('Support');
    }
    const missing = await request('/reviews/nope', { headers: { Cookie: cookie } });
    expect(missing.status).toBe(404);
  });
});

describe('reviews', () => {
  it('lets support accept an identity review with a VIN', async () => {
    const cookie = await signIn('support-1!aal2');
    const response = await post('/reviews/r-vin/accept', cookie, { vin: 'vf1r ja00061234567' });
    expect(response.status).toBe(303);
    expect(response.headers.get('Location')).toBe('/reviews?done=accepted');
    expect(await callsOf('resolveIdentity')).toEqual([
      ['support-1', 'r-vin', { action: 'accept', vin: 'VF1RJA00061234567' }],
    ]);
  });

  it('names each review and links the next one for the n key', async () => {
    const cookie = await signIn('support-1!aal2');
    const page = await (await request('/reviews/r-vin', { headers: { Cookie: cookie } })).text();
    expect(page).toContain('<a href="/reviews">Reviews</a>');
    expect(page).toContain('href="/reviews/r-plate" rel="next" data-key="n"');
    const list = await (await request('/reviews', { headers: { Cookie: cookie } })).text();
    expect(list).toContain('href="/reviews/r-vin" data-row');
    expect(list).toContain('<kbd>j</kbd>');
  });

  it('shows the core’s error when the VIN is wrong', async () => {
    const cookie = await signIn('support-1!aal2');
    const response = await post('/reviews/r-vin/accept', cookie, { vin: 'nope' });
    expect(response.status).toBe(422);
    expect(await response.text()).toContain('17 letters and digits');
  });

  it('rejects with a reason', async () => {
    const cookie = await signIn('support-1!aal2');
    const response = await post('/reviews/r-plate/reject', cookie, { reason: 'Wrong vehicle' });
    expect(response.headers.get('Location')).toBe('/reviews?done=rejected');
  });

  it('follows what login says: support given deliveries may confirm', async () => {
    const authz = env.AUTHZ as unknown as {
      testGive(uid: string, permissions: string[]): Promise<void>;
    };
    await authz.testGive('support-1', ['emanet:control.review', 'emanet:control.deliveries']);
    const support = await signIn('support-1!aal2');
    const page = await (await request('/reviews/r-del', { headers: { Cookie: support } })).text();
    expect(page).toContain('Confirm the vehicle is in custody');
    await authz.testGive('support-1', []);
    const after = await (await request('/reviews/r-del', { headers: { Cookie: support } })).text();
    expect(after).not.toContain('Confirm the vehicle is in custody');
  });

  it('gives Merkez finance money and deliveries, not partners, agents or settings', async () => {
    const authz = env.AUTHZ as unknown as {
      testGive(uid: string, permissions: string[]): Promise<void>;
    };
    await authz.testGive('support-1', [
      'emanet:control.review',
      'emanet:control.money',
      'emanet:control.deliveries',
    ]);
    const finance = await signIn('support-1!aal2');
    const delivery = await (
      await request('/reviews/r-del', { headers: { Cookie: finance } })
    ).text();
    expect(delivery).toContain('Confirm the vehicle is in custody');
    // Settings, partners and an agent's status stay out of reach.
    expect((await post('/settings', finance, {})).status).toBe(403);
    expect((await post('/partners/p-1/status', finance, { status: 'paused' })).status).toBe(403);
    expect((await post('/agents/a-1/status', finance, { status: 'suspended' })).status).toBe(403);
    await authz.testGive('support-1', []);
  });

  it('lets only owners and admins confirm deliveries', async () => {
    const support = await signIn('support-1!aal2');
    expect((await post('/reviews/r-del/deliver', support)).status).toBe(403);
    const page = await (await request('/reviews/r-del', { headers: { Cookie: support } })).text();
    expect(page).not.toContain('Confirm the vehicle is in custody');
    // It creates money owed: a second factor from the last 15 minutes.
    const old = await signIn('admin-1!old');
    expect((await post('/reviews/r-del/deliver', old)).headers.get('Location')).toBe(
      '/signin?second_factor=1&return=%2Freviews%2Fr-del',
    );
    const oldPage = await (await request('/reviews/r-del', { headers: { Cookie: old } })).text();
    expect(oldPage).not.toContain('Confirm the vehicle is in custody');
    expect(oldPage).toContain('Confirm it’s you');
    expect(await callsOf('confirmDelivery')).toEqual([]);
    const admin = await signIn('admin-1!aal2');
    // Not without the checklist: every point ticked.
    const partly = await post('/reviews/r-del/deliver', admin, { check_plate_matches: '1' });
    expect(partly.status).toBe(422);
    expect(await partly.text()).toContain('Tick every point of the checklist');
    const checks = {
      check_plate_matches: '1',
      check_custody_receipt: '1',
      check_place_plausible: '1',
      check_photos_original: '1',
    };
    const response = await post('/reviews/r-del/deliver', admin, checks);
    expect(response.headers.get('Location')).toBe('/reviews?done=delivered');
    expect((await callsOf('confirmDelivery')).at(-1)).toEqual([
      'admin-1',
      'cl-1',
      ['plate_matches', 'custody_receipt', 'place_plausible', 'photos_original'],
    ]);
  });

  it('shows what to look at twice, and doesn’t accept a delivery with a reason', async () => {
    const support = await signIn('support-1!aal2');
    expect((await post('/reviews/r-del/dismiss', support, { reason: 'x' })).status).toBe(403);
    const admin = await signIn('admin-1!aal2');
    const page = await (await request('/reviews/r-del', { headers: { Cookie: admin } })).text();
    expect(page).toContain('Before you decide');
    expect(page).toContain('7.4 km');
    expect(page).toContain('Look twice');
    expect(page).toContain('Don’t accept this delivery');
    expect((await post('/reviews/r-del/dismiss', admin, { reason: '' })).status).toBe(422);
    expect((await post('/reviews/r-vin/dismiss', admin, { reason: 'x' })).status).toBe(404);
    const response = await post('/reviews/r-del/dismiss', admin, {
      reason: 'The receipt shows another plate',
      strike: '1',
    });
    expect(response.headers.get('Location')).toBe('/reviews?done=dismissed');
    expect((await callsOf('rejectDelivery')).at(-1)).toEqual([
      'admin-1',
      'cl-1',
      // The rule mistakes this key for String.prototype.strike.
      // eslint-disable-next-line @typescript-eslint/no-deprecated
      { reason: 'The receipt shows another plate', strike: true },
    ]);
  });

  it('serves evidence only for an open delivery review', async () => {
    const cookie = await signIn('support-1!aal2');
    await env.EVIDENCE.put('claims/cl-1/e-1', new Uint8Array([0xff, 0xd8, 0xff]), {
      httpMetadata: { contentType: 'image/jpeg' },
    });
    const image = await request('/reviews/r-del/evidence/e-1', { headers: { Cookie: cookie } });
    expect(image.status).toBe(200);
    expect(image.headers.get('Content-Type')).toBe('image/jpeg');
    expect(image.headers.get('Cache-Control')).toBe('private, no-store');
    expect(new Uint8Array(await image.arrayBuffer())).toEqual(new Uint8Array([0xff, 0xd8, 0xff]));
    expect(
      (await request('/reviews/r-vin/evidence/e-1', { headers: { Cookie: cookie } })).status,
    ).toBe(404);
    expect(
      (await request('/reviews/r-del/evidence/e-2', { headers: { Cookie: cookie } })).status,
    ).toBe(404);
    // Without staff access, nothing.
    expect((await request('/reviews/r-del/evidence/e-1')).status).toBe(302);
  });
});

describe('partners', () => {
  it('has no way to add a partner outside onboarding', async () => {
    const cookie = await signIn('admin-1!aal2');
    const page = await (await request('/partners', { headers: { Cookie: cookie } })).text();
    expect(page).not.toContain('name="org_id"');
    expect(page).toContain('href="/onboarding"');
    const posted = await post('/partners', cookie, {
      org_id: 'org-9',
      legal_name: 'Kestirme A.Ş.',
    });
    expect(posted.status).toBe(404);
  });

  it('keeps support from changing partners', async () => {
    const cookie = await signIn('support-1!aal2');
    expect((await post('/partners/p-1/status', cookie, { status: 'suspended' })).status).toBe(403);
  });

  it('saves a price list from the form, only with a fresh second factor', async () => {
    const old = await signIn('admin-1!old');
    const page = await (await request('/partners/p-1', { headers: { Cookie: old } })).text();
    expect(page).toContain('Confirm it’s you');
    const stale = await post('/partners/p-1/prices', old, { default: '10000', rules: '' });
    expect(stale.status).toBe(303);
    expect(stale.headers.get('Location')).toBe('/signin?second_factor=1&return=%2Fpartners%2Fp-1');

    const fresh = await signIn('admin-1!aal2');
    const saved = await post('/partners/p-1/prices', fresh, {
      default: '10.000,00',
      rules: 'Renault;*;;;12.500\nToyota;Corolla;2020;2024;15000,50\n',
    });
    expect(saved.headers.get('Location')).toBe('/partners/p-1?done=saved');
    expect(await callsOf('setPriceList')).toEqual([
      [
        'admin-1',
        'p-1',
        {
          default_kurus: 1_000_000,
          rules: [
            { fee_kurus: 1_250_000, make: 'Renault' },
            {
              fee_kurus: 1_500_050,
              make: 'Toyota',
              model: 'Corolla',
              year_from: 2020,
              year_to: 2024,
            },
          ],
        },
      ],
    ]);
    const bad = await post('/partners/p-1/prices', fresh, {
      default: '10000',
      rules: 'Renault;12500',
    });
    expect(bad.status).toBe(422);
    expect(await bad.text()).toContain('Line 1 isn’t Make;Model;From;To;Fee.');
  });

  it('activates, edits, and defines and retires fields', async () => {
    const cookie = await signIn('owner-1!old');
    expect(
      (await post('/partners/p-1/status', cookie, { status: 'suspended' })).headers.get('Location'),
    ).toBe('/partners/p-1?done=suspended');
    // Switching a company on and editing it need a recent second factor; suspending doesn't.
    expect(
      (await post('/partners/p-1/status', cookie, { status: 'active' })).headers.get('Location'),
    ).toMatch(/^\/signin\?second_factor=1/);
    expect(
      (await post('/partners/p-1', cookie, { legal_name: 'X' })).headers.get('Location'),
    ).toMatch(/^\/signin\?second_factor=1/);
    const fresh = await signIn('owner-1!aal2');
    const edited = await post('/partners/p-1', fresh, {
      legal_name: 'Test Bankası A.Ş.',
      vkn: '12',
      reconfirm_days: '14',
    });
    expect(edited.status).toBe(422);
    expect(await edited.text()).toContain('10 digits');
    const field = await post('/partners/p-1/fields', cookie, {
      entity: 'vehicle',
      key: 'branch',
      label_tr: 'Şube',
      label_en: 'Branch',
      type: 'enum',
      visibility: 'admin',
      enum_values: 'Kadıköy, Şişli',
      required: '1',
    });
    expect(field.headers.get('Location')).toBe('/partners/p-1?done=saved');
    expect((await callsOf('defineField'))[0]?.[1]).toEqual({
      partnerId: 'p-1',
      entity: 'vehicle',
      key: 'branch',
      labelTr: 'Şube',
      labelEn: 'Branch',
      type: 'enum',
      required: true,
      pii: false,
      visibility: 'admin',
      enumValues: ['Kadıköy', 'Şişli'],
    });
    expect((await post('/partners/p-1/fields/f-1/retire', cookie)).headers.get('Location')).toBe(
      '/partners/p-1?done=saved',
    );
  });
});

describe('agents', () => {
  it('shows an agent’s details and changes their status with a reason', async () => {
    // Activating lets the agent read addresses: a second factor from the last 15 minutes.
    const old = await signIn('admin-1!old');
    expect(
      (await post('/agents/agent-1/status', old, { status: 'active', reason: 'x' })).headers.get(
        'Location',
      ),
    ).toBe('/signin?second_factor=1&return=%2Fagents%2Fagent-1');
    const cookie = await signIn('admin-1!aal2');
    const page = await (await request('/agents/agent-1', { headers: { Cookie: cookie } })).text();
    expect(page).toContain('tel:+905321234567');
    expect(page).toContain('TR330006100519786457841326');
    expect(page).toContain('The way in');
    expect(
      (await post('/agents/agent-1/status', cookie, { status: 'active', reason: '' })).status,
    ).toBe(422);
    const response = await post('/agents/agent-1/status', cookie, {
      status: 'active',
      reason: 'KYC passed',
    });
    expect(response.headers.get('Location')).toBe('/agents/agent-1?done=saved');
    expect(await callsOf('setAgentStatus')).toEqual([
      ['admin-1', 'agent-1', 'active', 'KYC passed'],
    ]);
    expect((await request('/agents/nobody', { headers: { Cookie: cookie } })).status).toBe(404);
  });

  it('decides a change of IBAN or tax details the agent asked for', async () => {
    const path = '/agents/agent-1/payout-change';
    const change = { change: 'pc-1', decision: 'approve', checked: '1' };
    const old = await signIn('admin-1!old');
    expect((await post(path, old, change)).headers.get('Location')).toBe(
      '/signin?second_factor=1&return=%2Fagents%2Fagent-1',
    );
    const support = await signIn('support-1!aal2');
    expect((await post(path, support, change)).status).toBe(403);
    const cookie = await signIn('admin-1!aal2');
    const read = async (at: string) => (await request(at, { headers: { Cookie: cookie } })).text();
    expect(await read('/')).toContain('href="/agents/agent-1#payout-change"');
    const page = await read('/agents/agent-1');
    expect(page).toContain('Payment change to approve');
    expect(page).toContain('TR320010009999901234567890');
    // Not without saying it was checked, nor refused without a reason the agent can read.
    expect((await post(path, cookie, { change: 'pc-1', decision: 'approve' })).status).toBe(422);
    const bare = await post(path, cookie, { change: 'pc-1', decision: 'refuse', note: 'no' });
    expect(bare.status).toBe(422);
    expect(await bare.text()).toContain('5 to 300 characters');
    expect((await post(path, cookie, { change: 'pc-1' })).status).toBe(422);
    expect((await post(path, cookie, change)).headers.get('Location')).toBe(
      '/agents/agent-1?done=payout_change_approved',
    );
    const again = await post(path, cookie, change);
    expect(again.status).toBe(409);
    expect(await again.text()).toContain('already decided');
    expect(await callsOf('decidePayoutChange')).toEqual([
      ['admin-1', 'pc-1', { approve: false, note: 'no' }],
      ['admin-1', 'pc-1', { approve: true }],
      ['admin-1', 'pc-1', { approve: true }],
    ]);
    expect(await read('/')).not.toContain('payout-change"');
  });

  it('verifies the IBAN that was checked, with a fresh second factor', async () => {
    const old = await signIn('admin-1!old');
    expect(await (await request('/agents/agent-1', { headers: { Cookie: old } })).text()).toContain(
      'Confirm it’s you',
    );
    const stale = await post('/agents/agent-1/iban', old, {
      iban: 'TR330006100519786457841326',
      checked: '1',
    });
    expect(stale.headers.get('Location')).toBe(
      '/signin?second_factor=1&return=%2Fagents%2Fagent-1',
    );
    const support = await signIn('support-1!aal2');
    expect((await post('/agents/agent-1/iban', support, { iban: 'x', checked: '1' })).status).toBe(
      403,
    );
    const fresh = await signIn('admin-1!aal2');
    expect(
      (await post('/agents/agent-1/iban', fresh, { iban: 'TR330006100519786457841326' })).status,
    ).toBe(422);
    const changed = await post('/agents/agent-1/iban', fresh, {
      iban: 'TR320010009999901234567890',
      checked: '1',
    });
    expect(changed.status).toBe(409);
    expect(await changed.text()).toContain('changed their IBAN');
    const ok = await post('/agents/agent-1/iban', fresh, {
      iban: 'TR330006100519786457841326',
      checked: '1',
    });
    expect(ok.headers.get('Location')).toBe('/agents/agent-1?done=saved');
    expect(await callsOf('verifyIban')).toEqual([
      ['admin-1', 'agent-1', 'TR320010009999901234567890'],
      ['admin-1', 'agent-1', 'TR330006100519786457841326'],
    ]);
  });
});

describe('money', () => {
  it('asks for a fresh second factor before any money form', async () => {
    const old = await signIn('admin-1!old');
    const page = await (await request('/money', { headers: { Cookie: old } })).text();
    expect(page).toContain('Confirm it’s you');
    expect(page).not.toContain('Record payment');
    const response = await post('/money/payouts/po-small/order', old);
    expect(response.headers.get('Location')).toBe('/signin?second_factor=1&return=%2Fmoney');
    expect(await callsOf('orderPayout')).toEqual([]);
    const support = await signIn('support-1!aal2');
    expect((await post('/money/invoices', support, { partner_id: 'p-1' })).status).toBe(403);
  });

  it('orders a small payout in one step, and a large one with two admins', async () => {
    const first = await signIn('admin-1!aal2');
    expect((await post('/money/payouts/po-small/order', first)).headers.get('Location')).toBe(
      '/money?done=approved#payouts',
    );
    expect((await post('/money/payouts/po-big/order', first)).headers.get('Location')).toBe(
      '/money?done=waiting#payouts',
    );
    const page = await (await request('/money', { headers: { Cookie: first } })).text();
    expect(page).toContain('You ordered it: a second admin approves.');
    const twice = await post('/money/payouts/po-big/order', first);
    expect(twice.status).toBe(422);
    expect(await twice.text()).toContain('A second admin, not you');
    const second = await signIn('admin-2!aal2');
    expect((await post('/money/payouts/po-big/order', second)).headers.get('Location')).toBe(
      '/money?done=approved#payouts',
    );
    expect((await post('/money/payouts/po-big/sent', second, { bank_ref: '' })).status).toBe(422);
    expect(
      (await post('/money/payouts/po-big/sent', second, { bank_ref: 'EFT-123' })).headers.get(
        'Location',
      ),
    ).toBe('/money?done=sent#payouts');
  });

  it('needs no second admin while development mode is on', async () => {
    const owner = await signIn('owner-1!aal2');
    const read = async () =>
      (await request('/money', { headers: { Cookie: owner, 'Accept-Language': 'tr' } })).text();
    await post('/money/payouts/po-big/order', owner);
    expect(await read()).toContain('Başka bir yönetici bekleniyor');

    await post('/settings/dev-mode', owner, { on: '1' });
    const during = await read();
    expect(during).not.toContain('Başka bir yönetici bekleniyor');
    expect(during).toContain('Onayla: talimatı siz verdiniz');
    expect(during).toContain('ikinci yönetici gerekmez');

    await post('/settings/dev-mode', owner, { on: '0' });
    expect(await read()).toContain('Başka bir yönetici bekleniyor');

    await post('/settings/dev-mode', owner, { on: '1' });
    expect((await post('/money/payouts/po-big/order', owner)).headers.get('Location')).toBe(
      '/money?done=approved#payouts',
    );
    // The app remembers the switch for some seconds: leave it off for the tests after this one.
    await post('/settings/dev-mode', owner, { on: '0' });
  });

  it('says whether the gider pusulası reached the agent’s inbox', async () => {
    const cookie = await signIn('owner-1!aal2');
    const mail = (id: string) =>
      post(`/money/payouts/${id}/gider-pusulasi/send`, cookie, { back: 'archive' });
    expect((await mail('po-small')).headers.get('Location')).toBe(
      '/money/documents?done=gp_mailed',
    );
    const unsent = (await mail('po-big')).headers.get('Location') ?? '';
    expect(unsent).toBe('/money/documents?done=gp_unsent');
    const page = await (await request(unsent, { headers: { Cookie: cookie } })).text();
    expect(page).toContain('the email didn’t go out');
  });

  it('finds tax documents by agent, plate and kind', async () => {
    const cookie = await signIn('owner-1!aal2');
    const read = async (query: string) =>
      (await request(`/money/documents${query}`, { headers: { Cookie: cookie } })).text();
    const links = (html: string) =>
      [...html.matchAll(/href="\/money\/payouts\/([\w-]+)\/document"/g)].map((m) => m[1]);
    expect(links(await read('?kind=missing'))).toEqual(['po-esmm']);
    expect(links(await read('?kind=draft'))).toEqual(['po-gpl']);
    // Case and Turkish marks don't matter, nor do the spaces in a plate.
    expect(links(await read('?kind=missing&q=AYSE%20yilmaz'))).toEqual(['po-esmm']);
    expect(links(await read('?q=35%20kl%20789'))).toEqual(['po-small']);
    expect(links(await read('?month=2020-01'))).toEqual([]);
    // An unknown kind or month is left out, not an empty list.
    expect(links(await read('?kind=nope&month=x'))).toEqual(links(await read('')));
    // What was typed is shown as text.
    expect(await read('?q=%22%3E%3Cb%3E')).not.toContain('"><b>');
  });

  it('records an agent’s document from the documents page and comes back to the same list', async () => {
    const cookie = await signIn('owner-1!aal2');
    const back = { back: 'archive', kind: 'missing', q: 'ay', month: '' };
    const wrong = await post('/money/payouts/po-esmm/document', cookie, {
      ...back,
      number: 'ABC1',
      date: '2026-12-01',
    });
    expect(wrong.status).toBe(422);
    const page = await wrong.text();
    expect(page).toContain('role="alert"');
    expect(page).toContain('value="ABC1"');
    expect(page).toContain('value="2026-12-01"');
    const stale = await post('/money/payouts/po-esmm/document', await signIn('owner-1!old'), back);
    expect(stale.headers.get('Location')).toBe(
      `/signin?second_factor=1&return=${encodeURIComponent('/money/documents?kind=missing&q=ay')}`,
    );
    const right = await post('/money/payouts/po-esmm/document', cookie, {
      ...back,
      number: 'ABC2026000000001',
      date: '2026-12-01',
    });
    expect(right.headers.get('Location')).toBe('/money/documents?kind=missing&q=ay&done=document');
  });

  it('shows notices on the documents pages in Turkish', async () => {
    const cookie = await signIn('owner-1!old');
    const headers = { Cookie: cookie, 'Accept-Language': 'tr' };
    for (const path of ['/money/documents', '/money/payouts/po-gp/document']) {
      const html = await (await request(`${path}?done=gp_mailed`, { headers })).text();
      expect(html, path).not.toContain('confirm it’s you');
      expect(html, path).not.toContain('is prepared, archived');
    }
  });

  it('records a partner’s payment once', async () => {
    const cookie = await signIn('owner-1!aal2');
    // The open invoices are a searchable list (the combobox in app.js); the select still submits.
    const money = await (await request('/money', { headers: { Cookie: cookie } })).text();
    expect(money).toContain('<select name="invoice_id" required data-combo>');
    const form = {
      invoice_id: 'i-1',
      amount: '12.000,00',
      value_date: '2026-11-20',
      bank_ref: 'HVL-1',
    };
    expect((await post('/money/receipts', cookie, form)).headers.get('Location')).toBe(
      '/money?done=received',
    );
    expect(await callsOf('recordReceipt')).toEqual([
      [
        'owner-1',
        {
          partnerId: 'p-1',
          invoiceId: 'i-1',
          amountKurus: 1_200_000,
          valueDate: '2026-11-20',
          bankRef: 'HVL-1',
          source: 'manual',
        },
      ],
    ]);
    const again = await post('/money/receipts', cookie, form);
    expect(again.status).toBe(409);
    expect(await again.text()).toContain('already recorded');
    expect((await post('/money/receipts', cookie, { ...form, amount: 'abc' })).status).toBe(422);
  });

  it('issues an invoice', async () => {
    const cookie = await signIn('owner-1!aal2');
    expect(
      (
        await post('/money/invoices', cookie, { partner_id: 'p-1', number: 'GIB2026000000123' })
      ).headers.get('Location'),
    ).toBe('/money?done=invoiced');
    const page = await (
      await request('/money?done=invoiced', { headers: { Cookie: cookie } })
    ).text();
    expect(page).toContain('Next steps:');
    expect(page).toContain('GIB2026000000123');
    expect(page).toContain('Partner payment notices — verify in bank');
    expect(page).toContain('EFT-2026-555111');
    expect(page).toContain('Verify bank receipt &amp; mark Paid');
    const nothing = await post('/money/invoices', cookie, { partner_id: 'p-1' });
    expect(nothing.status).toBe(422);
    expect(await nothing.text()).toContain('Nothing to invoice');
  });

  it('records the e-invoice number on an invoice', async () => {
    const admin = await signIn('admin-1!aal2');
    const page = await (await request('/money', { headers: { Cookie: admin } })).text();
    expect(page).toContain('/money/invoices/i-1/number');
    expect((await post('/money/invoices/i-1/number', admin, { number: 'a b' })).status).toBe(422);
    expect(
      (await post('/money/invoices/i-9/number', admin, { number: 'EMA2026000000001' })).status,
    ).toBe(422);
    const saved = await post('/money/invoices/i-1/number', admin, { number: 'ema2026000000001' });
    expect(saved.headers.get('Location')).toBe('/money?done=numbered#invoices');
    const after = await (await request('/money', { headers: { Cookie: admin } })).text();
    expect(after).toContain('EMA2026000000001');
    const support = await signIn('support-1!aal2');
    expect((await post('/money/invoices/i-1/number', support, { number: 'X123' })).status).toBe(
      403,
    );
  });

  it('shows a balanced trial balance', async () => {
    const cookie = await signIn('support-1!aal2');
    const page = await (await request('/money/ledger', { headers: { Cookie: cookie } })).text();
    expect(page).toContain('Balanced');
  });
});

describe('settings', () => {
  it('saves only the settings that changed, in their stored units', async () => {
    const cookie = await signIn('admin-1!aal2');
    const response = await post('/settings', cookie, {
      claim_hours: '48',
      reporting_hours: '12',
      cooldown_hours: '72',
      max_active_claims: '3',
      kdv_bp: '20',
      dual_approval_kurus: '25.000,00',
      withholding_non_taxpayer_bp: '1,5',
      withholding_esnaf_exempt_bp: '10',
      withholding_professional_bp: '20',
      withholding_commercial_bp: '0',
      withholding_company_bp: '0',
      agent_kdv_bp: '20',
    });
    expect(response.headers.get('Location')).toBe('/settings?done=saved');
    expect(await callsOf('setSetting')).toEqual([
      ['admin-1', 'claim_hours', 48],
      ['admin-1', 'withholding_non_taxpayer_bp', 150],
    ]);
    const bad = await post('/settings', cookie, { claim_hours: '0' });
    expect(bad.status).toBe(422);
  });

  it('shows every setting with its explanation, default and range, grouped', async () => {
    const cookie = await signIn('admin-1!aal2');
    const page = await (await request('/settings', { headers: { Cookie: cookie } })).text();
    for (const group of [
      'search',
      'review',
      'agents',
      'partners',
      'money',
      'privacy',
      'operations',
    ])
      expect(page).toContain(`id="g-${group}"`);
    expect(page).toContain('id="s-strike_limit"');
    expect(page).toContain('Default: 24 hours · Allowed: 1 – 336 hours');
    expect(page).toContain('name="review_checklist"');
    // The legal ceiling is in the range the page shows.
    expect(page).toContain('Default: 30 days · Allowed: 1 – 30 days');
  });

  it('saves one group without touching the others, switches included, and resets to the default', async () => {
    const cookie = await signIn('admin-1!aal2');
    const saved = await post('/settings', cookie, { strike_limit: '5', agent_mail: '0' });
    expect(saved.headers.get('Location')).toBe('/settings?done=saved');
    expect(await callsOf('setSetting')).toEqual([
      ['admin-1', 'strike_limit', 5],
      ['admin-1', 'agent_mail', 0],
    ]);
    const page = await (await request('/settings', { headers: { Cookie: cookie } })).text();
    expect(page).toContain('form="reset-strike_limit"');
    const reset = await post('/settings/reset', cookie, { key: 'strike_limit' });
    expect(reset.headers.get('Location')).toBe('/settings?done=reset#s-strike_limit');
    expect(await callsOf('resetSetting')).toEqual([['admin-1', 'strike_limit']]);
    expect((await post('/settings/reset', cookie, { key: 'nope' })).status).toBe(422);
    // Out of range is refused with the setting's name.
    const high = await post('/settings', cookie, { privacy_request_days: '45' });
    expect(high.status).toBe(422);
    expect(await high.text()).toContain('Answer a data subject’s request within');
    // Support can read, not change.
    const support = await signIn('support-1!aal2');
    expect((await post('/settings/reset', support, { key: 'strike_limit' })).status).toBe(403);
  });
});

describe('the handbook', () => {
  it('lists its chapters and serves each in both languages with live values', async () => {
    const cookie = await signIn('support-1!aal2');
    const index = await (await request('/guide', { headers: { Cookie: cookie } })).text();
    const slugs = [...index.matchAll(/href="\/guide\/([a-z]+)"/g)].map((m) => m[1]);
    expect(new Set(slugs).size).toBeGreaterThanOrEqual(10);
    for (const slug of new Set(slugs)) {
      const en = await request(`/guide/${String(slug)}`, { headers: { Cookie: cookie } });
      expect(en.status, slug).toBe(200);
      const text = await en.text();
      // No placeholder left unfilled.
      expect(text, slug).not.toMatch(/\{\{[a-z_]+\}\}/);
      const tr = await request(`/guide/${String(slug)}`, {
        headers: { Cookie: cookie, 'Accept-Language': 'tr' },
      });
      expect(await tr.text(), slug).not.toMatch(/\{\{[a-z_]+\}\}/);
    }
    const agents = await (await request('/guide/agents', { headers: { Cookie: cookie } })).text();
    expect(agents).toContain('<strong class="live">24 hours</strong>');
    const reference = await (
      await request('/guide/settings', { headers: { Cookie: cookie } })
    ).text();
    expect(reference).toContain('<code>webhook_disable_after</code>');
    expect((await request('/guide/nope', { headers: { Cookie: cookie } })).status).toBe(404);
    // Staff only.
    expect((await request('/guide')).status).not.toBe(200);
  });
});

describe('work queues and applications', () => {
  it('shows where a payout goes, and stops one whose IBAN changed or that you confirmed', async () => {
    await coreHooks().testMovedPayout();
    const cookie = await signIn('admin-1!aal2');
    const page = await (await request('/money', { headers: { Cookie: cookie } })).text();
    expect(page).toContain('TR33 0006 1005 1978 6457 8413 26');
    expect(page).toContain('changed after approval');
    expect(page).not.toContain('action="/money/payouts/po-moved/sent"');
    expect(page).toContain('You confirmed this delivery');
    expect(page).not.toContain('action="/money/payouts/po-mine/order"');
  });

  it('shows each queue against its deadline on Today', async () => {
    const cookie = await signIn('support-1!aal2');
    const page = await (await request('/', { headers: { Cookie: cookie } })).text();
    expect(page).toContain('class="queue late"');
    expect(page).toContain('1 overdue');
    expect(page).toContain('class="queue soon"');
    expect(page).toContain('Nothing waiting');
    // Support waits on Today too, as a number at the top and a row in To do; rows with work come
    // before the empty ones, which are dimmed.
    expect(page).toMatch(/class="stat tone-wait" href="\/support\?status=open"/);
    expect(page).toMatch(
      /class="row-link" href="\/support\?status=open"[^]*?<span class="num" translate="no">1<\/span>/,
    );
    expect(page).toContain('class="is-quiet"');
  });

  it('sends an application back with what to correct', async () => {
    const cookie = await signIn('admin-1!aal2');
    expect((await post('/agents/agent-1/return', cookie, { reason: ' ' })).status).toBe(422);
    const response = await post('/agents/agent-1/return', cookie, {
      reason: 'The IBAN is not in your own name.',
    });
    expect(response.headers.get('Location')).toBe('/agents/agent-1?done=agent_returned');
    expect(await callsOf('returnApplication')).toEqual([
      ['admin-1', 'agent-1', 'The IBAN is not in your own name.'],
    ]);
    const page = await (await request('/agents/agent-1', { headers: { Cookie: cookie } })).text();
    expect(page).toContain('Sent back for correction:');
    const support = await signIn('support-1!aal2');
    expect((await post('/agents/agent-1/return', support, { reason: 'x' })).status).toBe(403);
  });

  it('saves a payout rule with a share or a fixed amount, not both', async () => {
    const cookie = await signIn('admin-1!aal2');
    const both = await post('/settings/payout-rule', cookie, {
      share: '50',
      fixed: '5000',
      min: '',
      max: '',
    });
    expect(both.status).toBe(422);
    const response = await post('/settings/payout-rule', cookie, {
      share: '45',
      fixed: '',
      min: '2.000',
      max: '20000',
    });
    expect(response.headers.get('Location')).toBe('/settings?done=saved');
    expect(await callsOf('setPayoutRule')).toEqual([
      ['admin-1', { share_bp: 4500, min_kurus: 200_000, max_kurus: 2_000_000 }],
    ]);
  });
});

describe('audit', () => {
  it('shows the log to staff only, filtered and paged', async () => {
    expect((await request('/audit')).headers.get('Location')).toBe('/signin?return=%2Faudit');
    const outsider = await signIn('outsider!aal2');
    expect((await request('/audit', { headers: { Cookie: outsider } })).status).toBe(403);
    const support = await signIn('support-1!aal2');
    const page = await (await request('/audit', { headers: { Cookie: support } })).text();
    expect(page).toContain('delivery.rejected');
    expect(page).toContain('/audit?actor=staff%3Aadmin-1');
    expect(page).toContain('Older');
    const filtered = await request('/audit?subject=case:c-1', { headers: { Cookie: support } });
    const text = await filtered.text();
    expect(text).toContain('case.created');
    expect(text).not.toContain('delivery.rejected');
    expect((await callsOf('audit')).at(-1)).toEqual([
      'support-1',
      { subject: 'case:c-1', limit: 100 },
    ]);
    expect(
      (await request('/audit?subject=%3Cscript%3E', { headers: { Cookie: support } })).status,
    ).toBe(422);
  });
});

describe('agents’ identity', () => {
  it('shows where each check stands and records the video call', async () => {
    const admin = await signIn('admin-1!aal2');
    const page = await (await request('/agents/agent-1', { headers: { Cookie: admin } })).text();
    expect(page).toContain('The way in');
    expect(page).toContain('ali@example.com');
    expect(page).toContain('The registry didn’t answer');
    expect((await post('/agents/agent-1/video-call', admin, { result: 'passed' })).status).toBe(
      422,
    );
    const recorded = await post('/agents/agent-1/video-call', admin, {
      seen: '1',
      result: 'passed',
    });
    expect(recorded.headers.get('Location')).toBe('/agents/agent-1?done=call_recorded');
    expect(await callsOf('recordVideoCall')).toEqual([['admin-1', 'agent-1', true]]);
    const activated = await post('/agents/agent-1/video-call', admin, {
      seen: '1',
      result: 'passed',
      activate: '1',
    });
    expect(activated.headers.get('Location')).toBe('/agents/agent-1?done=call_activated');
    await coreHooks().testActivateBlocked('documents_not_verified');
    const held = await post('/agents/agent-1/video-call', admin, {
      seen: '1',
      result: 'passed',
      activate: '1',
    });
    expect(held.status).toBe(200);
    const heldPage = await held.text();
    expect(heldPage).toContain('the agent was not activated');
    expect(heldPage).toContain('e-Devlet documents must be verified');
    await coreHooks().testActivateBlocked(null);
    const support = await signIn('support-1!aal2');
    expect((await post('/agents/agent-1/video-call', support, { seen: '1' })).status).toBe(403);
  });
});

describe('before activating an agent', () => {
  it('lists what is missing, points to Readiness and offers no button yet', async () => {
    await coreHooks().testJourney('agent-1', 'activate');
    const admin = await signIn('admin-1!aal2');
    const page = await (await request('/agents/agent-1', { headers: { Cookie: admin } })).text();
    expect(page).toContain('Before you activate');
    expect(page).toContain('Both e-Devlet documents are verified and clear.');
    expect(page).toContain('href="/readiness"');
    expect(page).toContain('Privacy arrangements reviewed, Accounting set up');
    expect(page).not.toContain('Make the agent active');
  });

  it('offers the button once everything that blocks is met', async () => {
    await coreHooks().testJourney('agent-1', 'activate');
    await coreHooks().testActivation({
      ready: true,
      items: [{ key: 'application', ok: true, blocking: true }],
    });
    const admin = await signIn('admin-1!aal2');
    const page = await (await request('/agents/agent-1', { headers: { Cookie: admin } })).text();
    expect(page).toContain('Make the agent active');
    expect(page).toContain('name="status" value="active"');
    await coreHooks().testReset();
  });

  it('turns Turkish with the page', async () => {
    await coreHooks().testJourney('agent-1', 'activate');
    const admin = await signIn('admin-1!aal2');
    const page = await (
      await request('/agents/agent-1', { headers: { Cookie: admin, 'Accept-Language': 'tr' } })
    ).text();
    expect(page).toContain('Etkinleştirmeden önce');
    expect(page).toContain('Başvuru süreci');
  });
});

describe('the way in, step by step', () => {
  const page = async (cookie: string, lang = 'en') =>
    (
      await request('/agents/agent-1', {
        headers: { Cookie: cookie, 'Accept-Language': lang },
      })
    ).text();

  it('opens the step in hand and says whose move it is', async () => {
    const admin = await signIn('admin-1!aal2');
    const review = await page(admin);
    expect(review).toContain('Your move: verify the documents at e-Devlet');
    expect(review).toMatch(
      /<li class="now" aria-current="step">\s*<div class="journey-head"><h3>Documents and answers checked/,
    );
    expect(review).toContain('/documents/doc-1/decide');
    // Steps not reached are one line, without their forms.
    expect(review).not.toContain('action="/agents/agent-1/call"');
    expect(review).not.toContain('action="/agents/agent-1/video-call"');
    expect(review).not.toContain('Identity checks');

    await coreHooks().testJourney('agent-1', 'email');
    const email = await page(admin);
    expect(email).toContain('The applicant confirms their email address with a code we email.');
    expect(email).toContain('class="journey-owner">Applicant');
  });

  it('books the call, shows the answer, and records the call with the IBAN', async () => {
    const admin = await signIn('admin-1!aal2');
    await coreHooks().testJourney('agent-1', 'book_call');
    expect(await page(admin)).toContain('action="/agents/agent-1/call"');
    expect((await post('/agents/agent-1/call', admin, { date: 'x', time: '10:00' })).status).toBe(
      422,
    );
    const later = new Date(Date.now() + 2 * 86_400_000);
    const date = later.toISOString().slice(0, 10);
    const booked = await post('/agents/agent-1/call', admin, { date, time: '14:30' });
    expect(booked.headers.get('Location')).toBe('/agents/agent-1?done=call_booked#journey');
    const [one] = await callsOf('bookCall');
    // 14:30 in Turkey is 11:30 UTC.
    expect(one?.[2]).toBe(Date.parse(`${date}T11:30:00Z`) / 1000);
    const support = await signIn('support-1!aal2');
    expect((await post('/agents/agent-1/call', support, { date, time: '14:30' })).status).toBe(403);

    const at = Math.floor(Date.now() / 1000) + 86_400;
    await coreHooks().testJourney('agent-1', 'rebook_call', {
      at,
      reply: 'another_time',
      reply_note: 'Akşam 19:00 sonrası',
    });
    expect(await page(admin)).toContain('Akşam 19:00 sonrası');

    await coreHooks().testJourney('agent-1', 'make_call', { at, reply: 'confirmed' });
    const make = await page(admin);
    expect(make).toContain('Confirmed by the applicant:');
    expect(make).toContain('name="iban_seen"');
    await post('/agents/agent-1/video-call', admin, {
      seen: '1',
      iban_seen: '1',
      result: 'passed',
    });
    expect(await callsOf('ibanSeen')).toEqual([['agent-1']]);
  });

  it('lists the applications waiting for the team, and counts them on Today', async () => {
    const admin = await signIn('admin-1!aal2');
    const yours = await (
      await request('/agents?turn=staff', { headers: { Cookie: admin } })
    ).text();
    expect(yours).toContain('href="/agents/agent-1"');
    expect(yours).toMatch(/aria-current="page"[^>]*>Waiting for you|Waiting for you<\/a>/);
    const today = await (await request('/', { headers: { Cookie: admin } })).text();
    expect(today).toContain('Applications waiting for you');
    expect(today).toContain('href="/agents?turn=staff"');
    await coreHooks().testJourney('agent-1', 'reply_call');
    const none = await (await request('/agents?turn=staff', { headers: { Cookie: admin } })).text();
    expect(none).toContain('No application waits for you.');
  });

  it('says in the list whose move it is', async () => {
    const admin = await signIn('admin-1!aal2');
    const list = await (await request('/agents', { headers: { Cookie: admin } })).text();
    expect(list).toContain('Whose move');
    expect(list).toContain('<span class="turn yours" translate="no">You</span>');
  });
});

describe('development mode', () => {
  it('is switched on by an owner with a fresh second factor, shows a banner, and ends when switched off', async () => {
    const admin = await signIn('admin-1!aal2');
    expect((await post('/settings/dev-mode', admin, { on: '1' })).status).toBe(403);
    const stale = await signIn('owner-1!old');
    expect(
      (await post('/settings/dev-mode', stale, { on: '1' })).headers.get('Location'),
    ).toContain('/signin?second_factor=1');

    const owner = await signIn('owner-1!aal2');
    const before = await (await request('/settings', { headers: { Cookie: owner } })).text();
    expect(before).not.toContain('Development mode is on.');
    expect(before).toContain('Switch on for twelve hours');
    // The core's extra setting isn't a row of the generic form.
    expect(before).not.toContain('name="dev_mode"');

    const on = await post('/settings/dev-mode', owner, { on: '1' });
    expect(on.headers.get('Location')).toBe('/settings?done=saved#g-dev');
    expect(await callsOf('setDevMode')).toEqual([['owner-1', true]]);
    const page = await (await request('/', { headers: { Cookie: admin } })).text();
    expect(page).toContain('Development mode is on.');
    expect(page).toContain('Use test data only.');

    await post('/settings/dev-mode', owner, { on: '0' });
    expect(await callsOf('setDevMode')).toEqual([
      ['owner-1', true],
      ['owner-1', false],
    ]);
    const after = await (await request('/', { headers: { Cookie: admin } })).text();
    expect(after).not.toContain('Development mode is on.');
  });

  it('turns Turkish with the page', async () => {
    const owner = await signIn('owner-1!aal2');
    await post('/settings/dev-mode', owner, { on: '1' });
    const page = await (
      await request('/settings', { headers: { Cookie: owner, 'Accept-Language': 'tr' } })
    ).text();
    expect(page).toContain('Geliştirme modu açık.');
    expect(page).toContain('Kapat');
    await post('/settings/dev-mode', owner, { on: '0' });
  });
});

describe('privacy', () => {
  it('finds what is held and deletes it with a reason and a fresh second factor', async () => {
    const admin = await signIn('admin-1!aal2');
    const found = await (
      await request('/privacy?q=34ABC123', { headers: { Cookie: admin } })
    ).text();
    expect(found).toContain('Shows a vehicle and its plate');
    expect(found).toContain('/privacy/evidence/e-1/erase');
    // An open case's addresses aren't ours to erase; a closed one's are.
    expect(found).toContain('/privacy/cases/c-1/erase');
    expect(found).not.toContain('/privacy/cases/c-5/erase');
    expect(
      (await post('/privacy/evidence/e-1/erase', admin, { reason: '', q: '34ABC123' })).status,
    ).toBe(422);
    const erased = await post('/privacy/evidence/e-1/erase', admin, {
      reason: 'KVKK 2026/3',
      q: '34ABC123',
    });
    expect(erased.headers.get('Location')).toBe('/privacy?done=erased&q=34ABC123');
    expect(await callsOf('eraseEvidence')).toContainEqual(['admin-1', 'e-1', 'KVKK 2026/3']);
    const old = await signIn('admin-1!old');
    expect(
      (await post('/privacy/documents/d-1/erase', old, { reason: 'x' })).headers.get('Location'),
    ).toBe('/signin?second_factor=1&return=%2Fprivacy');
    const support = await signIn('support-1!aal2');
    expect((await post('/privacy/cases/c-1/erase', support, { reason: 'x' })).status).toBe(403);
    expect((await request('/privacy?q=ab', { headers: { Cookie: support } })).status).toBe(422);
  });

  it('keeps the register of requests', async () => {
    const admin = await signIn('admin-1!aal2');
    const page = await (await request('/privacy', { headers: { Cookie: admin } })).text();
    expect(page).toContain('Overdue');
    const opened = await post('/privacy/requests', admin, {
      kind: 'erasure',
      subject_kind: 'vehicle',
      subject_ref: '34 ABC 123',
      channel: 'KEP',
      received_at: '2026-11-20',
    });
    expect(opened.headers.get('Location')).toBe('/privacy?done=request_opened');
    expect((await callsOf('openPrivacyRequest'))[0]?.[1]).toMatchObject({
      kind: 'erasure',
      subjectRef: '34 ABC 123',
      receivedAt: Date.parse('2026-11-20T09:00:00Z') / 1000,
    });
    expect(
      (await post('/privacy/requests/pr-1/close', admin, { status: 'done', outcome: '' })).status,
    ).toBe(422);
    const closed = await post('/privacy/requests/pr-1/close', admin, {
      status: 'done',
      outcome: 'Adresler silindi',
    });
    expect(closed.headers.get('Location')).toBe('/privacy?done=request_closed');
  });

  it('deletes queued files from both buckets and reports back', async () => {
    const { eraseDueFiles } = await import('../src/index');
    await env.EVIDENCE.put('claims/cl-1/e-9', new Uint8Array([1]));
    await env.DOCUMENTS.put('onboarding/ob-1/d-9', new Uint8Array([1]));
    expect(await eraseDueFiles(env)).toBe(2);
    expect(await env.EVIDENCE.get('claims/cl-1/e-9')).toBeNull();
    expect(await env.DOCUMENTS.get('onboarding/ob-1/d-9')).toBeNull();
    expect((await callsOf('filesErased')).at(-1)).toEqual([
      ['claims/cl-1/e-9', 'onboarding/ob-1/d-9'],
    ]);
    expect(await eraseDueFiles(env)).toBe(0);
  });
});

describe('system', () => {
  it('shows jobs, errors and queues to staff', async () => {
    const support = await signIn('support-1!aal2');
    const page = await (await request('/system', { headers: { Cookie: support } })).text();
    expect(page).toContain('core.notices');
    expect(page).toContain('Failing');
    expect(page).toContain('Not running');
    expect(page).toContain('webhook.disabled');
    expect(page).toContain('Places not in the list');
    expect(page).toContain('Atlantis');
    expect(page).toContain('Sealed and linked through <span translate="no">28 Nov 2026</span>');
    expect(page).toContain(`<code translate="no">${'ab'.repeat(32)}</code>`);
    expect(page).toContain('Email that couldn’t be sent');
    expect(page).toContain('ops@bank.example');
    expect(page).toContain('Suppressed by Cloudflare');
    expect((await request('/system')).headers.get('Location')).toBe('/signin?return=%2Fsystem');
  });

  it('reads Turkish unless English was chosen', async () => {
    const plain = await exports.default.fetch(new Request('https://merkez.emanet.dev/'));
    expect(plain.headers.get('Content-Language')).toBe('tr');
    const english = await exports.default.fetch(
      new Request('https://merkez.emanet.dev/', { headers: { 'Accept-Language': 'en-US' } }),
    );
    expect(english.headers.get('Content-Language')).toBe('tr');
    const chosen = await exports.default.fetch(new Request('https://merkez.emanet.dev/?lang=en'));
    expect(chosen.headers.get('Content-Language')).toBe('en');
  });
});

describe('vetting an applicant', () => {
  it('shows what was accepted and each document with how to verify it', async () => {
    const cookie = await signIn('admin-1!aal2');
    const page = await (await request('/agents/agent-1', { headers: { Cookie: cookie } })).text();
    expect(page).toContain('Accepted the agent agreement');
    expect(page).toContain('Barkodlu Belge Doğrulama');
    expect(page).toContain('turkiye.gov.tr/belge-dogrulama');
    expect(page).toContain('<code>ABC-123456</code>');
    expect(page).toContain('class="workspace"');
  });

  it('serves the document sandboxed, records the view, and deletes with the decision', async () => {
    await env.EVIDENCE.put(
      'agents/agent-1/criminal_record-1',
      new Uint8Array([0x25, 0x50, 0x44, 0x46]),
      {
        httpMetadata: { contentType: 'application/pdf' },
      },
    );
    const cookie = await signIn('admin-1!aal2');
    const file = await request('/agents/agent-1/documents/doc-1', { headers: { Cookie: cookie } });
    expect(file.status).toBe(200);
    expect(file.headers.get('Content-Type')).toBe('application/pdf');
    expect(file.headers.get('Content-Security-Policy')).toContain('sandbox');
    await file.arrayBuffer();
    expect(await callsOf('documentFile')).toEqual([['admin-1', 'doc-1']]);
    // Another agent's address doesn't open it.
    expect(
      (await request('/agents/agent-2/documents/doc-1', { headers: { Cookie: cookie } })).status,
    ).toBe(404);
    // A record that isn't clean needs a reason.
    const bare = await post('/agents/agent-1/documents/doc-1/decide', cookie, {
      outcome: 'has_record',
    });
    expect(bare.status).toBe(422);
    const done = await post('/agents/agent-1/documents/doc-1/decide', cookie, { outcome: 'clear' });
    expect(done.headers.get('Location')).toBe('/agents/agent-1?done=document_decided');
    const after = await (await request('/agents/agent-1', { headers: { Cookie: cookie } })).text();
    expect(after).toContain('The file has been deleted; only this result is kept.');
    expect(
      (await request('/agents/agent-1/documents/doc-1', { headers: { Cookie: cookie } })).status,
    ).toBe(404);
    const support = await signIn('support-1!aal2');
    expect(
      (await post('/agents/agent-1/documents/doc-2/decide', support, { outcome: 'clear' })).status,
    ).toBe(403);
  });
});

describe('readiness', () => {
  it('shows what is open, takes sign-offs with a name, and warns on Today', async () => {
    const cookie = await signIn('admin-1!aal2');
    const today = await (await request('/', { headers: { Cookie: cookie } })).text();
    expect(today).toContain('Not ready for the first customer yet.');
    const page = await (await request('/readiness', { headers: { Cookie: cookie } })).text();
    expect(page).toContain('Companies can’t be approved yet');
    expect(page).toContain('action="/readiness/accounting_setup"');
    // One lane per reviewer, each a line of steps with its own pack to print.
    expect(page).toContain('id="lawyer"');
    expect(page).toContain('id="accountant"');
    expect(page).toContain('href="/readiness/pack/lawyer"');
    expect(page).toContain('still marked as draft');
    const pack = await (
      await request('/readiness/pack/lawyer', { headers: { Cookie: cookie } })
    ).text();
    expect(pack).toContain('hukuki inceleme paketi');
    expect(pack).toContain('a'.repeat(64));
    expect(pack).toContain('Madde metni &lt;b&gt;');
    expect(pack).toContain('Bir soru mu?');
    const books = await (
      await request('/readiness/pack/accountant', { headers: { Cookie: cookie } })
    ).text();
    expect(books).toContain('GVK 94/2-b');
    expect(books).toContain('5/10');
    expect((await request('/readiness/pack/notary', { headers: { Cookie: cookie } })).status).toBe(
      404,
    );
    expect((await post('/readiness/legal_privacy', cookie, { signer: 'x' })).status).toBe(422);
    for (const key of [
      'legal_service_agreement',
      'legal_agent_agreement',
      'legal_privacy',
      'accounting_setup',
    ]) {
      const signed = await post(`/readiness/${key}`, cookie, {
        signer: 'Av. Ayşe Örnek',
        note: 'e-posta',
      });
      expect(signed.headers.get('Location')).toBe('/readiness?done=signed');
    }
    const ready = await (await request('/readiness', { headers: { Cookie: cookie } })).text();
    expect(ready).toContain('Companies can be approved');
    expect(ready).toContain('Av. Ayşe Örnek');
    expect(await (await request('/', { headers: { Cookie: cookie } })).text()).not.toContain(
      'Not ready for the first customer yet.',
    );
    const back = await post('/readiness/legal_privacy/withdraw', cookie);
    expect(back.headers.get('Location')).toBe('/readiness?done=unsigned');
    const support = await signIn('support-1!aal2');
    expect((await post('/readiness/legal_privacy', support, { signer: 'Av. X Y' })).status).toBe(
      403,
    );
  });
});

describe('the accountant’s month', () => {
  it('records an agent’s own document and prints a gider pusulası', async () => {
    const cookie = await signIn('admin-1!aal2');
    const money = await (await request('/money', { headers: { Cookie: cookie } })).text();
    expect(money).toContain('the agent’s document');
    expect(money).not.toContain('over the');
    await post('/settings', cookie, { unregistered_yearly_limit_kurus: '50.000,00' });
    const warned = await (await request('/money', { headers: { Cookie: cookie } })).text();
    expect(warned).toContain('This year on gider pusulası: 90.000 TL, over the 50.000 TL limit');
    await post('/settings', cookie, { unregistered_yearly_limit_kurus: '0' });
    expect(money).toContain('action="/money/payouts/po-esmm/document"');
    const bad = await post('/money/payouts/po-esmm/document', cookie, {
      number: '12',
      date: '2026-11-20',
    });
    expect(bad.status).toBe(422);
    const good = await post('/money/payouts/po-esmm/document', cookie, {
      number: 'abc2026000000007',
      date: '2026-11-20',
    });
    expect(good.status, await good.clone().text()).toBe(303);
    expect(good.headers.get('Location')).toBe('/money?done=document#payouts');
    const gp = await (
      await request('/money/payouts/po-gp/document', { headers: { Cookie: cookie } })
    ).text();
    expect(gp).toContain('GİDER PUSULASI');
    expect(gp).toContain('GP-2026-000001');
    expect(gp).toContain('10000000146');
    expect(gp).toContain('GVK 94/2-b');
    expect(
      (await request('/money/payouts/nope/document', { headers: { Cookie: cookie } })).status,
    ).toBe(404);
    const support = await signIn('support-1!aal2');
    expect(
      (await request('/money/payouts/po-gp/document', { headers: { Cookie: support } })).status,
    ).toBe(403);
  });

  it('shows totals, what is missing, and gives four files Excel can read', async () => {
    const cookie = await signIn('admin-1!aal2');
    const page = await (await request('/money/accounting', { headers: { Cookie: cookie } })).text();
    expect(page).toContain('The journal balances');
    expect(page).toContain('Missing details for a payment document');
    expect(page).not.toContain('10000000146');
    const csv = await request('/money/accounting/2026-11/payouts.csv', {
      headers: { Cookie: cookie },
    });
    expect(csv.headers.get('Content-Disposition')).toContain('emanet-2026-11-payouts.csv');
    const bytes = new Uint8Array(await csv.arrayBuffer());
    // A byte-order mark, so Excel reads the Turkish letters.
    expect([...bytes.slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
    const text = new TextDecoder().decode(bytes);
    expect(text.startsWith('Odeme Tarihi;Teslim Tarihi;Ad Soyad;TCKN;')).toBe(true);
    expect(text).toContain(';10000000146;');
    expect(text).toContain(';gider_pusulasi;GP-2026-000001;');
    expect(text).toContain('5000,00;0,00;10,00;GVK 94/2-b;500,00;4500,00');
    expect(page).toContain('Withholding return (muhtasar)');
    // 26 December 2026 is a Saturday: the core moves it to Monday (VUK 18).
    expect(page).toContain('2026-12-28');
    expect(page).toContain('KDV-1 for this month: declare and pay by 2026-12-28');
    expect(page).toContain('VAT to pay (this month alone)');
    expect(page).toContain('Waiting for the agent’s document');
    const muhtasar = await (
      await request('/money/accounting/2026-11/muhtasar.csv', { headers: { Cookie: cookie } })
    ).text();
    expect(muhtasar).toContain('2026-11;2026-12-28;GVK 94/2-b;non_taxpayer;10,00;1;5000,00;500,00');
    const kdv = await (
      await request('/money/accounting/2026-11/kdv.csv', { headers: { Cookie: cookie } })
    ).text();
    expect(kdv).toContain('Alicilarin tevkif ettigi KDV;1000,00');
    expect(kdv).toContain('Odenecek KDV (yalniz bu ay);1000,00');
    expect(kdv).toContain('Son beyan ve odeme;2026-12-28');
    // A quote is doubled, and a value that would run as a formula is kept as text.
    expect(text).toContain('"Örnek Mah. No:1 ""A"" Blok"');
    expect(text).toContain(";'=cmd;");
    for (const name of ['invoices', 'receipts', 'journal']) {
      const file = await request(`/money/accounting/2026-11/${name}.csv`, {
        headers: { Cookie: cookie },
      });
      expect(file.status, name).toBe(200);
      await file.text();
    }
    expect(
      (await request('/money/accounting/2026-11/x.csv', { headers: { Cookie: cookie } })).status,
    ).toBe(404);
    expect((await post('/money/accounting/2026-11/close', cookie)).status).toBe(422);
    expect((await post('/money/accounting/2026-10/close', cookie)).headers.get('Location')).toBe(
      '/money/accounting?month=2026-10&done=month_closed',
    );
    // ID numbers are for owners and admins.
    const support = await signIn('support-1!aal2');
    expect((await request('/money/accounting', { headers: { Cookie: support } })).status).toBe(403);
    expect(
      (await request('/money/accounting/2026-11/payouts.csv', { headers: { Cookie: support } }))
        .status,
    ).toBe(403);
  });
});

describe('what is owed', () => {
  it('shows the taxes, where to pay them and the agents’ fees, over all months', async () => {
    const cookie = await signIn('admin-1!aal2');
    const page = await (await request('/money/accounting', { headers: { Cookie: cookie } })).text();
    expect(page).toContain('What is owed now');
    expect(page).toContain('Last day passed');
    expect(page).toContain('Still adding up');
    expect(page).toContain('dijital.gib.gov.tr');
    expect(page).toContain('Waiting for the partner’s payment');
    expect(page).toContain('₺2,949.70');
    // Only a period that is over can be marked: two withholding returns and one of VAT.
    expect(page.match(/action="\/money\/taxes\/paid"/g)).toHaveLength(3);
    const old = await signIn('admin-1!old');
    const stale = await (await request('/money/accounting', { headers: { Cookie: old } })).text();
    expect(stale).not.toContain('action="/money/taxes/paid"');
    expect(stale).toContain('Confirm it’s you');
  });

  it('marks a tax as paid with the real amount, and takes the mark back', async () => {
    const cookie = await signIn('admin-1!aal2');
    const form = { tax: 'vat', period: '2026-11', amount: '4.700,50', paid_on: '2026-12-20' };
    expect((await post('/money/taxes/paid', cookie, { ...form, amount: 'x' })).status).toBe(422);
    expect((await post('/money/taxes/paid', cookie, { ...form, period: '2026-12' })).status).toBe(
      422,
    );
    const done = await post('/money/taxes/paid', cookie, { ...form, reference: 'TAH-1' });
    expect(done.headers.get('Location')).toBe('/money/accounting?done=tax_paid');
    expect((await callsOf('recordTaxPayment')).at(-1)).toEqual([
      'admin-1',
      {
        tax: 'vat',
        period: '2026-11',
        amount_kurus: 470050,
        paid_on: '2026-12-20',
        reference: 'TAH-1',
      },
    ]);
    const page = await (
      await request('/money/accounting?done=tax_paid', { headers: { Cookie: cookie } })
    ).text();
    expect(page).toContain('Marked as paid.');
    expect(page).toContain('₺4,700.50');
    const back = await post('/money/taxes/unpaid', cookie, { tax: 'vat', period: '2026-11' });
    expect(back.headers.get('Location')).toBe('/money/accounting?done=tax_unpaid');
    expect(
      (await post('/money/taxes/unpaid', cookie, { tax: 'vat', period: '2026-11' })).status,
    ).toBe(422);
    const support = await signIn('support-1!aal2');
    expect((await post('/money/taxes/paid', support, form)).status).toBe(403);
    expect((await post('/money/taxes/unpaid', support, form)).status).toBe(403);
  });

  it('shows the months without it while the live core doesn’t know it', async () => {
    await coreHooks().testDuesMissing();
    const cookie = await signIn('admin-1!aal2');
    const response = await request('/money/accounting', { headers: { Cookie: cookie } });
    expect(response.status).toBe(200);
    const page = await response.text();
    expect(page).not.toContain('What is owed now');
    expect(page).toContain('Files for the accountant');
  });
});

describe('search', () => {
  it('finds agents and partners by what staff know of them', async () => {
    const cookie = await signIn('support-1!aal2');
    const byName = await (await request('/search?q=ali', { headers: { Cookie: cookie } })).text();
    expect(byName).toContain('href="/agents/agent-1"');
    const byTax = await (
      await request('/search?q=1234567890', { headers: { Cookie: cookie } })
    ).text();
    expect(byTax).toContain('href="/partners/p-1"');
    const none = await (await request('/search?q=zzzz', { headers: { Cookie: cookie } })).text();
    expect(none).toContain('Nothing found among agents and partners.');
    expect((await request('/search?q=ali')).status).not.toBe(200);
  });
});

describe('asking an agent for more', () => {
  beforeEach(async () => {
    await coreHooks().testReset();
  });

  it('shows what was asked, lets any reviewer ask, and reads only filled rows', async () => {
    const support = await signIn('support-1!aal2');
    const page = await (await request('/agents/agent-1', { headers: { Cookie: support } })).text();
    expect(page).toContain('Requests to the agent');
    expect(page).toContain('Adresinizde daire numarası eksik.');
    expect(page).toContain('Düzelttim, No:4 D:2');
    expect(page).toContain('Late');
    expect(page).toContain('action="/agents/agent-1/ask"');
    expect(page).toContain('value="document:residence_record"');
    expect((await post('/agents/agent-1/ask', support, {})).status).toBe(422);
    expect(
      (await post('/agents/agent-1/ask', support, { what1: 'info:iban', note1: 'x' })).status,
    ).toBe(422);
    const sent = await post('/agents/agent-1/ask', support, {
      what1: 'info:iban',
      note1: 'IBAN kendi adınıza değil.',
      what2: '',
      note2: '',
      what3: 'document:driving_licence',
      note3: 'Sürücü belgenizin fotoğrafını yükleyin.',
    });
    expect(sent.headers.get('Location')).toBe('/agents/agent-1?done=asked#requests');
    expect((await callsOf('askAgent')).at(-1)).toEqual([
      'support-1',
      'agent-1',
      [
        { kind: 'info', subject: 'iban', note: 'IBAN kendi adınıza değil.' },
        {
          kind: 'document',
          subject: 'driving_licence',
          note: 'Sürücü belgenizin fotoğrafını yükleyin.',
        },
      ],
    ]);
    // Signed out: nothing is asked.
    await post('/agents/agent-1/ask', '', { what1: 'info:iban', note1: 'abcdef' });
    expect(await callsOf('askAgent')).toHaveLength(3);
  });

  it('accepts an answer, asks again, withdraws, and lists answers on Today', async () => {
    const support = await signIn('support-1!aal2');
    const today = await (await request('/', { headers: { Cookie: support } })).text();
    expect(today).toContain('Answers from agents');
    expect(today).toContain('/agents/agent-1#requests');
    expect(
      (await post('/agents/agent-1/requests/ar-2/settle', support, { status: 'accepted' })).status,
    ).toBe(422);
    expect(
      (
        await post('/agents/agent-1/requests/ar-1/again', support, {
          note: 'Kapı numarası da eksik.',
        })
      ).headers.get('Location'),
    ).toBe('/agents/agent-1?done=asked#requests');
    expect(
      (
        await post('/agents/agent-1/requests/ar-2/settle', support, { status: 'cancelled' })
      ).headers.get('Location'),
    ).toBe('/agents/agent-1?done=request_settled#requests');
    // A request that belongs to another agent is not settled through this page.
    expect(
      (await post('/agents/other/requests/ar-1/settle', support, { status: 'cancelled' })).status,
    ).not.toBe(303);
  });
});

describe('erasing an agent and the sealed archive', () => {
  beforeEach(async () => {
    await coreHooks().testReset();
  });

  it('erases only for an admin with a fresh second factor who typed the word', async () => {
    const support = await signIn('support-1!aal2');
    const old = await signIn('admin-1!old');
    const admin = await signIn('admin-1!aal2');
    const privacy = await (await request('/privacy', { headers: { Cookie: admin } })).text();
    expect(privacy).toContain('href="/agents/agent-1/erase"');
    expect(privacy).toContain('href="/privacy/archive"');
    expect(
      await (await request('/privacy', { headers: { Cookie: support } })).text(),
    ).not.toContain('href="/privacy/archive"');
    const page = await (
      await request('/agents/agent-1/erase', { headers: { Cookie: admin } })
    ).text();
    expect(page).toContain('What erasing does');
    expect(page).toContain('action="/agents/agent-1/erase/refuse"');
    expect(
      await (await request('/agents/agent-1/erase', { headers: { Cookie: old } })).text(),
    ).not.toContain('action="/agents/agent-1/erase"');
    expect(
      (await post('/agents/agent-1/erase', support, { reason: 'talep', confirm: 'SİL' })).status,
    ).toBe(403);
    expect(
      (await post('/agents/agent-1/erase', old, { reason: 'talep', confirm: 'SİL' })).headers.get(
        'Location',
      ),
    ).toContain('/signin?second_factor=1');
    expect(
      (await post('/agents/agent-1/erase', admin, { reason: 'talep', confirm: 'evet' })).status,
    ).toBe(422);
    expect(await callsOf('eraseAgent')).toEqual([]);
    await coreHooks().testPayoutsPending(1);
    const blocked = await (
      await request('/agents/agent-1/erase', { headers: { Cookie: admin } })
    ).text();
    expect(blocked).toContain('Payouts are waiting');
    expect(blocked).not.toContain('action="/agents/agent-1/erase" ');
    expect(
      (await post('/agents/agent-1/erase', admin, { reason: 'talep', confirm: 'SİL' })).status,
    ).toBe(422);
    await coreHooks().testPayoutsPending(0);
    const done = await post('/agents/agent-1/erase', admin, {
      reason: 'İlgili kişinin talebi',
      confirm: 'sil',
    });
    expect(done.headers.get('Location')).toBe('/privacy/archive/arch-1?done=erased_agent');
    expect((await callsOf('eraseAgent')).at(-1)).toEqual([
      'admin-1',
      'agent-1',
      { reason: 'İlgili kişinin talebi' },
    ]);
    const after = await (await request('/agents/agent-1', { headers: { Cookie: admin } })).text();
    expect(after).toContain('This person’s data was erased on');
    expect(after).not.toContain('action="/agents/agent-1/status"');
    expect(after).not.toContain('action="/agents/agent-1/ask"');
    expect((await request('/agents/agent-1/erase', { headers: { Cookie: admin } })).status).toBe(
      404,
    );
  });

  it('refuses a request with a reason the agent is told', async () => {
    const admin = await signIn('admin-1!aal2');
    expect((await post('/agents/agent-1/erase/refuse', admin, { reason: 'hayır' })).status).toBe(
      422,
    );
    const refused = await post('/agents/agent-1/erase/refuse', admin, {
      reason: 'Bekleyen ödemeniz gönderildikten sonra yeniden başvurun.',
    });
    expect(refused.headers.get('Location')).toBe('/privacy?done=erasure_refused#requests');
    expect((await callsOf('refuseErasure')).at(-1)).toEqual([
      'admin-1',
      'pr-5',
      'Bekleyen ödemeniz gönderildikten sonra yeniden başvurun.',
    ]);
  });

  it('keeps the archive to admins and never shows content on a page', async () => {
    const support = await signIn('support-1!aal2');
    const admin = await signIn('admin-1!aal2');
    for (const path of ['/privacy/archive', '/privacy/archive/arch-1']) {
      expect((await request(path, { headers: { Cookie: support } })).status, path).toBe(403);
      expect((await request(path)).status, path).toBe(302);
    }
    expect(
      (await post('/privacy/archive/arch-1/download', support, { reason: 'Mahkeme yazısı 2027/1' }))
        .status,
    ).toBe(403);
    const list = await (await request('/privacy/archive', { headers: { Cookie: admin } })).text();
    expect(list).toContain('href="/privacy/archive/arch-1"');
    expect(list).toContain('Destroyed');
    expect(list).not.toContain('Ali Veli');
    const detail = await (
      await request('/privacy/archive/arch-1', { headers: { Cookie: admin } })
    ).text();
    expect(detail).toContain('Nobody has opened this record.');
    expect(detail).not.toContain('Ali Veli');
    expect(detail).not.toContain('10000000146');
    expect(await callsOf('openArchive')).toEqual([]);
    expect((await request('/privacy/archive/nope', { headers: { Cookie: admin } })).status).toBe(
      404,
    );
  });

  it('downloads a record as plain text only with a reason and a fresh second factor', async () => {
    const old = await signIn('admin-1!old');
    const admin = await signIn('admin-1!aal2');
    const reason = 'İzmir 3. Asliye Hukuk 2027/123 sayılı yazı';
    expect(
      (await post('/privacy/archive/arch-1/download', old, { reason })).headers.get('Location'),
    ).toContain('/signin?second_factor=1');
    expect(await callsOf('openArchive')).toEqual([]);
    expect(
      (await post('/privacy/archive/arch-1/download', admin, { reason: 'bakmak' })).status,
    ).toBe(422);
    expect((await post('/privacy/archive/arch-0/download', admin, { reason })).status).toBe(422);
    const file = await post('/privacy/archive/arch-1/download', admin, { reason });
    expect(file.status).toBe(200);
    expect(file.headers.get('Content-Type')).toBe('text/plain; charset=utf-8');
    expect(file.headers.get('Content-Disposition')).toBe(
      'attachment; filename="emanet-arsiv-arch-1.txt"',
    );
    expect(file.headers.get('Cache-Control')).toBe('private, no-store');
    const bytes = new Uint8Array(await file.arrayBuffer());
    expect([...bytes.slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
    const text = new TextDecoder().decode(bytes);
    expect(text).toContain('Ali Veli');
    expect(text).toContain('10000000146');
    expect(text).toContain(reason);
    expect(text).toContain('admin-1');
    // One value, one line: a line break inside an address can't forge a new field.
    expect(text).toContain('Örnek Mah. No:1 Kadıköy');
    expect(text).not.toContain('<');
    expect((await callsOf('openArchive')).at(-1)).toEqual(['admin-1', 'arch-1', reason]);
    const detail = await (
      await request('/privacy/archive/arch-1', { headers: { Cookie: admin } })
    ).text();
    expect(detail).toContain(reason);
  });

  it('opens a sealed file through the core and only if the archive lists it', async () => {
    const admin = await signIn('admin-1!aal2');
    const reason = 'Savcılık yazısı 2027/9 için';
    await env.EVIDENCE.put('archive/arch-1/f-1', new Uint8Array([0x45, 0x25, 0x50, 0x44, 0x46]));
    await env.EVIDENCE.put('claims/cl-1/secret', new Uint8Array([1, 2, 3]));
    expect(
      (await post('/privacy/archive/arch-1/file', admin, { ref: 'claims/cl-1/secret', reason }))
        .status,
    ).toBe(404);
    expect(
      (
        await post('/privacy/archive/arch-1/file', admin, {
          ref: 'archive/arch-1/f-1',
          reason: 'x',
        })
      ).status,
    ).toBe(422);
    const file = await post('/privacy/archive/arch-1/file', admin, {
      ref: 'archive/arch-1/f-1',
      reason,
    });
    expect(file.status).toBe(200);
    expect(file.headers.get('Content-Disposition')).toBe(
      'attachment; filename="emanet-arsiv-arch-1-population_record.pdf"',
    );
    expect(file.headers.get('Content-Type')).toBe('application/octet-stream');
    expect([...new Uint8Array(await file.arrayBuffer())]).toEqual([0x25, 0x50, 0x44, 0x46]);
    expect((await callsOf('openArchiveFile')).at(-1)).toEqual([
      'admin-1',
      'arch-1',
      'archive/arch-1/f-1',
      reason,
      5,
    ]);
  });

  it('seals files bound for the archive, deletes the original only after, and leaves a failed one in place', async () => {
    const { archiveDueFiles } = await import('../src/index');
    await env.EVIDENCE.put('agents/a-1/population_record-1', new Uint8Array([1, 2, 3]), {
      httpMetadata: { contentType: 'application/pdf' },
    });
    await env.EVIDENCE.put('agents/a-1/refused-2', new Uint8Array([9]));
    await coreHooks().testArchiveDue([
      { file_ref: 'agents/a-1/population_record-1', bucket: 'evidence', archive_id: 'arch-1' },
      { file_ref: 'agents/a-1/refused-2', bucket: 'evidence', archive_id: 'arch-1' },
      { file_ref: 'agents/a-1/gone-3', bucket: 'evidence', archive_id: 'arch-1' },
    ]);
    expect(await archiveDueFiles(env)).toBe(1);
    expect(await env.EVIDENCE.get('agents/a-1/population_record-1')).toBeNull();
    expect(await env.EVIDENCE.get('agents/a-1/refused-2')).not.toBeNull();
    const [stored = ''] = await coreHooks().testArchiveStored();
    expect(stored.startsWith('archive/arch-1/')).toBe(true);
    const sealed = await env.EVIDENCE.get(stored);
    expect([...new Uint8Array((await sealed?.arrayBuffer()) ?? new ArrayBuffer(0))]).toEqual([
      0x45, 1, 2, 3,
    ]);
    expect((await callsOf('archiveFileStored')).at(-1)).toEqual([
      'arch-1',
      'agents/a-1/population_record-1',
      'application/pdf',
      4,
    ]);
    expect((await callsOf('filesErased')).at(-1)).toEqual([['agents/a-1/gone-3']]);
  });
});

describe('KVKK records', () => {
  it('shows the inventory and the register of destruction to those who handle privacy', async () => {
    const admin = await signIn('admin-1!aal2');
    const inv = await (await request('/privacy/inventory', { headers: { Cookie: admin } })).text();
    expect(inv).toContain('Destek talepleri');
    expect(inv).toContain('To confirm with the lawyer: legal pack');
    const file = await request('/privacy/inventory.csv', { headers: { Cookie: admin } });
    expect(file.headers.get('Content-Type')).toContain('text/csv');
    expect(await file.text()).toContain('Faaliyet;Rol;');
    const reg = await (
      await request('/privacy/destruction?month=2026-10', { headers: { Cookie: admin } })
    ).text();
    expect(reg).toContain('Old support tickets deleted');
    const [call] = (await callsOf('destructionRegister')).slice(-1);
    // October in Turkey time.
    expect(call?.slice(1)).toEqual([
      Date.UTC(2026, 9, 1) / 1000 - 10_800,
      Date.UTC(2026, 10, 1) / 1000 - 10_800,
    ]);
    const support = await signIn('support-1!aal2');
    expect((await request('/privacy/inventory', { headers: { Cookie: support } })).status).toBe(
      403,
    );
    expect((await request('/privacy/destruction', { headers: { Cookie: support } })).status).toBe(
      403,
    );
  });

  it('lets anyone record a breach and those who handle privacy keep it, against the 72 hours', async () => {
    const support = await signIn('support-1!aal2');
    const recorded = await post('/privacy/breaches', support, {
      title: 'Lost laptop',
      what: 'A support laptop was stolen.',
      learned_at: '2026-11-29T08:00',
    });
    expect(recorded.status).toBe(303);
    const page = recorded.headers.get('Location') ?? '';
    const [call] = (await callsOf('recordBreach')).slice(-1);
    expect(call?.[1]).toMatchObject({ learned_at: Date.parse('2026-11-29T08:00:00+03:00') / 1000 });
    const shown = await (await request(page, { headers: { Cookie: support } })).text();
    expect(shown).toContain('Lost laptop');
    expect(shown).not.toContain('name="board_notified_at"');
    // Support can't change it; an admin can, and can't close it before the Board is told.
    expect((await post(page.split('?')[0] ?? '', support, { title: 'x', what: 'y' })).status).toBe(
      403,
    );
    const admin = await signIn('admin-1!aal2');
    const edit = await (await request(page, { headers: { Cookie: admin } })).text();
    expect(edit).toContain('name="board_notified_at"');
    // Drafts for the Board's form and the people concerned, filled from the record.
    expect(edit).toContain('VERİ İHLALİ BİLDİRİMİ – TASLAK');
    expect(edit).toContain('A support laptop was stolen.');
    expect(edit).toContain('İhlalin öğrenildiği an: 29.11.2026 08:00 (TSİ)');
    expect(edit).toContain('Konu: Kişisel verilerinizle ilgili bir güvenlik olayı');
    expect(shown).not.toContain('VERİ İHLALİ BİLDİRİMİ');
    const early = await post(page.split('?')[0] ?? '', admin, {
      title: 'Lost laptop',
      what: 'x',
      close: '1',
    });
    expect(early.status).toBe(422);
    expect(await early.text()).toContain('Record when the Board was told');
    const list = await (
      await request('/privacy/breaches', { headers: { Cookie: support } })
    ).text();
    expect(list).toMatch(/Tell the Board within \d+ h|past the Board’s deadline/);
  });
});

describe('legal holds', () => {
  it('lets an admin place and lift a hold with a fresh second factor, and no one else', async () => {
    const admin = await signIn('admin-1!aal2');
    const empty = await (await request('/privacy/holds', { headers: { Cookie: admin } })).text();
    expect(empty).toContain('Legal holds');
    expect(empty).toContain('Nothing is held.');

    const stale = await signIn('admin-1!old');
    const redirected = await post('/privacy/holds', stale, {
      kind: 'agent',
      ref: 'agent-1',
      reason: 'Savcılık',
    });
    expect(redirected.headers.get('Location')).toContain('second_factor=1');

    const placed = await post('/privacy/holds', admin, {
      kind: 'agent',
      ref: 'agent-1',
      reason: 'Savcılık 2026/9',
    });
    expect(placed.headers.get('Location')).toBe('/privacy/holds?done=hold_placed');
    const twice = await post('/privacy/holds', admin, {
      kind: 'agent',
      ref: 'agent-1',
      reason: 'again',
    });
    expect(twice.status).toBe(422);
    expect(await twice.text()).toContain('already held');

    const listed = await (await request('/privacy/holds', { headers: { Cookie: admin } })).text();
    expect(listed).toContain('Savcılık 2026/9');
    expect(listed).toContain('agent-1');

    const lifted = await post('/privacy/holds/hold-1/release', admin, { reason: 'Dava kapandı' });
    expect(lifted.headers.get('Location')).toBe('/privacy/holds?done=hold_released');
    const after = await (await request('/privacy/holds', { headers: { Cookie: admin } })).text();
    expect(after).toContain('Dava kapandı');

    const support = await signIn('support-1!aal2');
    expect((await request('/privacy/holds', { headers: { Cookie: support } })).status).toBe(403);
    expect(
      (await post('/privacy/holds', support, { kind: 'agent', ref: 'x', reason: 'abc' })).status,
    ).toBe(403);
  });
});

describe('what is deleted when', () => {
  it('shows the rules and counts to an admin only', async () => {
    const admin = await signIn('admin-1!aal2');
    const page = await (await request('/privacy/retention', { headers: { Cookie: admin } })).text();
    expect(page).toContain('What is deleted when');
    expect(page).toContain('Debtors’ street addresses on closed cases');
    expect(page).toContain('30 days');
    const support = await signIn('support-1!aal2');
    expect((await request('/privacy/retention', { headers: { Cookie: support } })).status).toBe(
      403,
    );
  });

  it('puts a hold from the agent’s page and comes back to it', async () => {
    const admin = await signIn('admin-1!aal2');
    const before = await (await request('/agents/agent-1', { headers: { Cookie: admin } })).text();
    expect(before).toContain('Place a legal hold');
    const placed = await post('/privacy/holds', admin, {
      kind: 'agent',
      ref: 'agent-1',
      reason: 'Savcılık 2026/9',
      back: '/agents/agent-1',
    });
    expect(placed.headers.get('Location')).toBe('/agents/agent-1?done=hold_placed');
    const held = await (await request('/agents/agent-1', { headers: { Cookie: admin } })).text();
    expect(held).toContain('Lift the hold');
    expect(held).toContain('Savcılık 2026/9');
    const lifted = await post('/privacy/holds/hold-1/release', admin, {
      reason: 'Kapandı',
      back: 'https://evil.example/',
    });
    expect(lifted.headers.get('Location')).toBe('/privacy/holds?done=hold_released');
  });
});

describe('support inbox', () => {
  it('offers saved replies that fit who is asking and fills the reply box', async () => {
    const staff = await signIn('support-1!aal2');
    const agentTicket = await (
      await request('/support/tk-1', { headers: { Cookie: staff } })
    ).text();
    expect(agentTicket).toContain('?reply=payment-when#reply');
    expect(agentTicket).not.toContain('?reply=e-invoice');
    const filled = await (
      await request('/support/tk-1?reply=payment-when', { headers: { Cookie: staff } })
    ).text();
    expect(filled).toContain('alacaklı ödemesini yaptıktan sonra');
    const company = await (
      await request('/support/tk-2?reply=payment-when', { headers: { Cookie: staff } })
    ).text();
    expect(company).toContain('?reply=e-invoice#reply');
    expect(company).not.toContain('alacaklı ödemesini yaptıktan sonra');
  });

  it('shows a requester’s file and lets staff attach one to a reply', async () => {
    const staff = await signIn('support-1!aal2');
    const page = await (await request('/support/tk-1', { headers: { Cookie: staff } })).text();
    expect(page).toContain('href="/support/tk-1/files/f-1"');
    expect(page).toContain('240 KB');
    expect(page).toContain('enctype="multipart/form-data"');
    expect((await request('/support/tk-2/files/f-1', { headers: { Cookie: staff } })).status).toBe(
      404,
    );
    const form = new FormData();
    form.set('body', 'Ekteki adımları izleyin.');
    form.set('note', '');
    form.append(
      'files',
      new File([new TextEncoder().encode('%PDF-1.4 x')], 'adimlar.pdf', {
        type: 'application/pdf',
      }),
    );
    const sent = await request('/support/tk-1/reply', {
      method: 'POST',
      headers: { Cookie: staff, Origin: ORIGIN },
      body: form,
    });
    expect(sent.status).toBe(303);
    expect(await callsOf('supportReplyFiles')).toEqual([
      ['tk-1', [['adimlar.pdf', 'application/pdf']]],
    ]);
  });

  it('lets staff add, change and delete saved replies', async () => {
    const staff = await signIn('support-1!aal2');
    const page = await (await request('/support/replies', { headers: { Cookie: staff } })).text();
    expect(page).toContain('When a payment arrives');
    const bad = await post('/support/replies', staff, {
      title_en: 'x',
      title_tr: 'y',
      audience: 'all',
      body: 'Merhaba, teşekkürler.',
    });
    expect(bad.status).toBe(422);
    expect(await bad.text()).toContain('2 to 60 characters');
    const added = await post('/support/replies', staff, {
      title_en: 'Thanks',
      title_tr: 'Teşekkürler',
      audience: 'partner',
      body: 'Merhaba, teşekkür ederiz.',
      position: '5',
    });
    expect(added.headers.get('Location')).toBe('/support/replies?done=reply_saved');
    const offered = await (
      await request('/support/tk-2?reply=rp-4', { headers: { Cookie: staff } })
    ).text();
    expect(offered).toContain('?reply=rp-4#reply');
    expect(offered).toContain('Merhaba, teşekkür ederiz.');
    expect(offered).toContain('href="/support/replies"');
    const agentSide = await (await request('/support/tk-1', { headers: { Cookie: staff } })).text();
    expect(agentSide).not.toContain('?reply=rp-4');
    const changed = await post('/support/replies/rp-4', staff, {
      title_en: 'Thank you',
      title_tr: 'Teşekkür',
      audience: 'all',
      body: 'Merhaba, çok teşekkürler.',
    });
    expect(changed.headers.get('Location')).toBe('/support/replies?done=reply_saved');
    expect(await (await request('/support/tk-1', { headers: { Cookie: staff } })).text()).toContain(
      '?reply=rp-4#reply',
    );
    const gone = await post('/support/replies/rp-4/delete', staff, {});
    expect(gone.headers.get('Location')).toBe('/support/replies?done=reply_deleted');
    expect((await post('/support/replies/rp-4/delete', staff, {})).status).toBe(404);
  });

  it('lists tickets, answers, notes, assigns and closes', async () => {
    const staff = await signIn('support-1!aal2');
    const inbox = await (await request('/support', { headers: { Cookie: staff } })).text();
    expect(inbox).toContain('Oldest waiting');
    expect(inbox).toContain('Answer times, last 30 days');
    expect(inbox).toContain('under 1 h');
    expect(inbox).toContain('30 h');
    expect(inbox).toContain('88%');
    expect(inbox).toContain('3 of 4');
    expect(inbox).toContain('Ödemem gelmedi');
    expect(inbox).toContain('Fatura sorusu');
    const agentsOnly = await (
      await request('/support?kind=agent', { headers: { Cookie: staff } })
    ).text();
    expect(agentsOnly).toContain('Ödemem gelmedi');
    expect(agentsOnly).not.toContain('Fatura sorusu');

    const thread = await (await request('/support/tk-1', { headers: { Cookie: staff } })).text();
    expect(thread).toContain('IBAN’ıma ödeme yok.');
    expect(thread).toContain('Send to them');

    const empty = await post('/support/tk-1/reply', staff, { body: ' ' });
    expect(empty.status).toBe(422);
    const sent = await post('/support/tk-1/reply', staff, { body: 'IBAN’ınızı doğruluyoruz.' });
    expect(sent.headers.get('Location')).toBe('/support/tk-1?done=ticket_replied');
    const noted = await post('/support/tk-1/reply', staff, { body: 'İç not', note: '1' });
    expect(noted.headers.get('Location')).toBe('/support/tk-1?done=ticket_noted');
    expect((await post('/support/tk-1/assign', staff, { to: 'me' })).headers.get('Location')).toBe(
      '/support/tk-1?done=ticket_assigned',
    );
    expect((await post('/support/tk-1/close', staff, {})).headers.get('Location')).toBe(
      '/support/tk-1?done=ticket_closed',
    );
    const closed = await (await request('/support/tk-1', { headers: { Cookie: staff } })).text();
    expect(closed).toContain('Reopen');
    expect(closed).not.toContain('Send to them');
    expect((await request('/support/nope', { headers: { Cookie: staff } })).status).toBe(404);
  });
});

describe('vehicles and custody', () => {
  it('finds a vehicle by its plate and shows every creditor’s case on it', async () => {
    const cookie = await signIn('support-1!aal2');
    const list = await (
      await request('/vehicles?q=34 zz 900', { headers: { Cookie: cookie } })
    ).text();
    expect(list).toContain('href="/vehicles/v-7"');
    expect(list).toContain('In custody');
    // The lookup goes to the core with who asked (it is recorded there).
    expect(await callsOf('vehicles')).toEqual([['support-1', '34 zz 900', null]]);
    const page = await (await request('/vehicles/v-7', { headers: { Cookie: cookie } })).text();
    expect(page).toContain('No expiry (until the partner withdraws it)');
    expect(page).toContain('Test Bankası A.Ş.');
    expect(page).toContain('Diğer Varlık A.Ş.');
    expect(page).toContain('href="/reviews/r-cust"');
    // The global search finds it by plate too.
    const search = await (
      await request('/search?q=34ZZ900', { headers: { Cookie: cookie } })
    ).text();
    expect(search).toContain('href="/vehicles/v-7"');
  });

  it('lists vehicles by state, with how many are in each', async () => {
    const cookie = await signIn('support-1!aal2');
    const all = await (await request('/vehicles', { headers: { Cookie: cookie } })).text();
    expect(all).toContain('href="/vehicles?state=custody"');
    expect(all).toMatch(/In custody <span class="count" translate="no">1<\/span>/);
    expect(all).toMatch(/With agents <span class="count" translate="no">0<\/span>/);
    const custody = await (
      await request('/vehicles?state=custody', { headers: { Cookie: cookie } })
    ).text();
    expect(custody).toContain('href="/vehicles/v-7"');
    expect(custody).toMatch(/href="\/vehicles\?state=custody" aria-current="page"/);
    const agents = await (
      await request('/vehicles?state=agents', { headers: { Cookie: cookie } })
    ).text();
    expect(agents).not.toContain('href="/vehicles/v-7"');
    // An unknown state is ignored rather than sent on.
    await request('/vehicles?state=everything', { headers: { Cookie: cookie } });
    expect((await callsOf('vehicles')).map((call) => call[2])).toEqual([
      null,
      'custody',
      'agents',
      null,
    ]);
  });

  it('records that a vehicle left custody, with how staff know', async () => {
    const cookie = await signIn('admin-1!aal2');
    expect((await post('/vehicles/v-7/release', cookie, { reason: '' })).status).toBe(422);
    const done = await post('/vehicles/v-7/release', cookie, { reason: 'Sold at auction' });
    expect(done.headers.get('Location')).toBe('/vehicles/v-7?done=left_custody');
    expect(await callsOf('releaseCustody')).toContainEqual(['admin-1', 'v-7', 'Sold at auction']);
  });

  it('asks about a case for a vehicle already in custody without telling on another creditor', async () => {
    const cookie = await signIn('admin-1!aal2');
    const page = await (await request('/reviews/r-cust', { headers: { Cookie: cookie } })).text();
    expect(page).toContain('Already in custody');
    // Another partner's delivery put it there: the reason offered to this partner is neutral.
    expect(page).toContain('value="We can’t search for this vehicle at the moment."');
    expect(page).toContain('Don’t mention custody or another creditor');
    expect((await post('/reviews/r-cust/accept', cookie, {})).status).toBe(422);
    const accepted = await post('/reviews/r-cust/accept', cookie, { reason: 'Sold at auction' });
    expect(accepted.headers.get('Location')).toBe('/reviews?done=left_custody');
  });
});

describe('payouts by whose move it is', () => {
  it('groups them for the reader and orders several picked at once', async () => {
    const cookie = await signIn('admin-1!aal2');
    await coreHooks().testMovedPayout();
    const page = await (await request('/money', { headers: { Cookie: cookie } })).text();
    expect(page).toContain('Your turn: order or approve');
    // Each row is a target to pick; the one this admin confirmed isn't theirs to order.
    expect(page).toContain('<input type="checkbox" name="ids" value="po-small">');
    expect(page).not.toContain('name="ids" value="po-mine"');
    expect(page).toContain('Waiting for the partners’ payment');
    expect(page).toContain('Diğer Varlık A.Ş. · not paid yet');
    const body = new URLSearchParams([
      ['ids', 'po-small'],
      ['ids', 'po-big'],
    ]);
    const ordered = await request('/money/payouts/order', {
      method: 'POST',
      headers: {
        Cookie: cookie,
        Origin: ORIGIN,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: body.toString(),
    });
    expect(ordered.headers.get('Location')).toBe('/money?done=ordered_mixed#payouts');
    expect(await callsOf('orderPayout')).toEqual([
      ['admin-1', 'po-small'],
      ['admin-1', 'po-big'],
    ]);
    const none = await post('/money/payouts/order', cookie, {});
    expect(none.status).toBe(422);
  });
});

describe('review round', () => {
  it('shows each review’s plate in the queue, deliveries included', async () => {
    const cookie = await signIn('support-1!aal2');
    const page = await (await request('/reviews', { headers: { Cookie: cookie } })).text();
    expect(page).toContain('<span>35 KL 789</span>');
    expect(page).toContain('<span>34 ZZ 900</span>');
  });

  it('serves one script of its own, and a file picker on a reply', async () => {
    const cookie = await signIn('support-1!aal2');
    const response = await request('/support/tk-1', { headers: { Cookie: cookie } });
    expect(response.headers.get('Content-Security-Policy')).toContain("script-src 'self'");
    const page = await response.text();
    expect(page).toContain('<script src="/app.js" defer></script>');
    expect(page).toContain('data-picker="files"');
  });
});

describe('IAM policies and OIDC Back-Channel Logout', () => {
  it('enforces live IAM deny policies via checkMany', async () => {
    const cookie = await signIn('admin-1!aal2');
    expect((await request('/reviews', { headers: { Cookie: cookie } })).status).toBe(200);

    const authz = env.AUTHZ as unknown as {
      testDeny(uid: string, actions: string[]): Promise<void>;
    };
    await authz.testDeny('admin-1', ['emanet:control.review']);
    try {
      expect((await request('/reviews', { headers: { Cookie: cookie } })).status).toBe(403);
    } finally {
      await authz.testDeny('admin-1', []);
    }
    expect((await request('/reviews', { headers: { Cookie: cookie } })).status).toBe(200);
  });

  it('rejects invalid logout tokens and ends matching web sessions on a valid ES256 logout_token', async () => {
    const cookie = await signIn('admin-1!aal2');
    expect((await request('/reviews', { headers: { Cookie: cookie } })).status).toBe(200);

    const bad = await request('/oauth/backchannel-logout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ logout_token: 'invalid' }),
    });
    expect(bad.status).toBe(400);

    const authServer = env.AUTH_SERVER as unknown as {
      testLogoutToken(args: { sub: string; sid: string; aud: string }): Promise<string>;
    };
    const logoutToken = await authServer.testLogoutToken({
      sub: 'pair-admin-1!aal2',
      sid: 'sid-admin-1!aal2',
      aud: `${ORIGIN}/oauth/client.json`,
    });
    const ok = await request('/oauth/backchannel-logout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ logout_token: logoutToken }),
    });
    expect(ok.status).toBe(200);
    expect(ok.headers.get('Cache-Control')).toBe('no-store');

    const after = await request('/reviews', { headers: { Cookie: cookie } });
    expect(after.status).toBe(302);
    expect(after.headers.get('Location')).toMatch(/^\/signin\?return=/);
  });
});

describe('one language and one sign-out screen for every 2earl app', () => {
  it('signs out, then opens login’s sign-out screen', async () => {
    const cookie = await signIn('admin-1!aal2');
    const out = await post('/signout', cookie, {});
    expect(out.status).toBe(303);
    const next = new URL(out.headers.get('Location') ?? 'about:blank');
    expect(next.origin + next.pathname).toBe('https://login.2earl.com/oidc/logout');
    expect(next.searchParams.get('client_id')).toBe(`${ORIGIN}/oauth/client.json`);
    expect(next.searchParams.get('post_logout_redirect_uri')).toBe(`${ORIGIN}/`);
  });

  it('saves a language chosen here on the 2earl account, and follows it over the cookie', async () => {
    const cookie = await signIn('lang-admin!aal2');
    await request('/?lang=tr', { headers: { Cookie: cookie } });
    // The helpers' requests carry `__Host-lang=en`: the account's Turkish wins.
    const next = await request('/', { headers: { Cookie: cookie } });
    expect(next.headers.get('Content-Language')).toBe('tr');
    expect(next.headers.getSetCookie().join()).toContain('__Host-lang=tr');
  });
});

describe('comprehensive overhaul regressions and operator tools', () => {
  it('renders zero inline style attributes across core staff pages (strict CSP)', async () => {
    const cookie = await signIn('admin-1!aal2');
    for (const path of [
      '/',
      '/reviews',
      '/reviews/r-del',
      '/partners',
      '/partners/p-1',
      '/vehicles',
      '/agents',
      '/agents/agent-1',
      '/money',
      '/money/ledger',
      '/money/accounting',
      '/audit',
      '/privacy',
      '/privacy/breaches',
      '/support',
      '/support/tk-1',
      '/settings',
      '/system',
      '/guide/operations',
    ]) {
      const html = await (await request(path, { headers: { Cookie: cookie } })).text();
      expect(html, `inline style found on ${path}`).not.toMatch(/\sstyle="/);
    }
  });

  it('adds one-click copy buttons on key identifiers and documents keyboard shortcuts', async () => {
    const cookie = await signIn('admin-1!aal2');
    const partner = await (await request('/partners/p-1', { headers: { Cookie: cookie } })).text();
    expect(partner).toContain('data-copy=');

    const review = await (await request('/reviews/r-del', { headers: { Cookie: cookie } })).text();
    expect(review).toContain('data-copy=');

    const settings = await (await request('/settings', { headers: { Cookie: cookie } })).text();
    expect(settings.indexOf('id="g-pay"')).toBeGreaterThan(-1);
    const devPos = settings.indexOf('id="g-dev"');
    if (devPos !== -1) {
      expect(settings.indexOf('id="g-pay"')).toBeLessThan(devPos);
    }

    const guide = await (
      await request('/guide/operations', { headers: { Cookie: cookie } })
    ).text();
    expect(guide).toContain('Keyboard shortcuts and console tools');
    expect(guide).toContain('⌘K');
  });

  it('translates the agents list count footer in Turkish', async () => {
    const cookie = await signIn('admin-1!aal2');
    const html = await (
      await request('/agents', {
        headers: { Cookie: cookie, 'Accept-Language': 'tr-TR,tr;q=0.9' },
      })
    ).text();
    expect(html).toContain('gösteriliyor');
    expect(html).not.toMatch(/\d+ shown/);
  });
});
