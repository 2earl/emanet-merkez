import {
  REQUEST_STATUSES,
  type InvitationRequest,
  type RequestMatches,
  type RequestStatus,
  type RequestVolume,
} from './core';
import { card, pageHead, split, tabs } from './dash';
import { icon } from './icons';
import {
  KIND_LABEL,
  attr,
  copyBtn,
  crumbs,
  data,
  day,
  error,
  esc,
  layout,
  moment,
  notice,
  type Nav,
} from './pages';

/**
 * People without an organization asking 2earl to invite theirs (emanet-core docs/DESIGN.md §21).
 * Staff invite from a request (the invitation form, filled in) or decline it.
 */

export const REQUEST_STATUS_LABEL: Record<RequestStatus, string> = {
  new: 'New',
  invited: 'Invited',
  declined: 'Declined',
};

/** The status pill's colour, borrowed from the onboarding statuses. */
const PILL: Record<RequestStatus, string> = {
  new: 'signed',
  invited: 'approved',
  declined: 'cancelled',
};

export const VOLUME_LABEL: Record<RequestVolume, string> = {
  small: 'Up to 100 a year',
  medium: '100 to 1,000 a year',
  large: 'More than 1,000 a year',
};

export const requestStatus = (s: RequestStatus) =>
  `<span class="status ${PILL[s]}">${REQUEST_STATUS_LABEL[s]}</span>`;

const volume = (v: RequestVolume | null) => (v ? VOLUME_LABEL[v] : 'Not said');

/** Addresses anyone can open: not evidence that the person works for the organization. */
const FREE_MAIL = new Set([
  'gmail.com',
  'googlemail.com',
  'hotmail.com',
  'hotmail.com.tr',
  'outlook.com',
  'outlook.com.tr',
  'live.com',
  'msn.com',
  'yahoo.com',
  'yahoo.com.tr',
  'icloud.com',
  'me.com',
  'yandex.com',
  'yandex.com.tr',
  'yandex.ru',
  'mail.ru',
  'proton.me',
  'protonmail.com',
  'gmx.de',
  'gmx.net',
  'gmx.com',
  'aol.com',
  'zoho.com',
  'mynet.com',
]);

export const isFreeMail = (email: string) =>
  FREE_MAIL.has(email.slice(email.lastIndexOf('@') + 1).toLowerCase());

/** What to check before inviting: who this may already be, and whose address it is. */
function checks(r: InvitationRequest, m: RequestMatches | undefined): string {
  const items: string[] = [];
  if (isFreeMail(r.contact_email)) {
    items.push(
      `<li>The address is a free email account, not the organization’s own domain. Confirm by phone, on a number you find yourself, that ${data(r.contact_name)} works there.</li>`,
    );
  }
  for (const p of m?.partners ?? []) {
    items.push(
      `<li>A partner with a similar name is already on Emanet: <a href="/partners/${attr(p.id)}">${data(p.legal_name)}</a>. Ask that partner’s administrator instead of making a second one.</li>`,
    );
  }
  for (const o of m?.onboardings ?? []) {
    items.push(
      `<li>An onboarding is open for a similar name or this address: <a href="/onboarding/${attr(o.id)}">${data(o.company)}</a>.</li>`,
    );
  }
  if ((m?.earlier ?? 0) > 0) {
    items.push(
      `<li>This account asked before: <span translate="no">${String(m?.earlier ?? 0)}</span> earlier requests.</li>`,
    );
  }
  return card({
    title: 'Before inviting',
    body: `${items.length ? `<ul class="warnings">${items.join('')}</ul>` : '<p>Nothing on Emanet looks like this organization, and the address isn’t a free email account.</p>'}
      <p class="hint">Anyone with a 2earl account can ask in any organization’s name. The invitation only goes to this person’s own address, and approval needs the company’s documents and agreement, but check who they are before you invite.</p>`,
  });
}

/** The table of requests, shared by the list page and the onboarding page's card. */
export function requestTable(rows: InvitationRequest[]): string {
  return `<table><thead><tr><th>Organization</th><th>Kind</th><th>Vehicles</th><th>Contact</th><th>Asked</th><th>Status</th></tr></thead><tbody>${rows
    .map(
      (r) => `<tr>
        <td><a href="/onboarding/requests/${attr(r.id)}">${data(r.company)}</a></td>
        <td>${KIND_LABEL[r.kind]}</td>
        <td>${volume(r.volume)}</td>
        <td>${data(r.contact_name)}</td>
        <td>${day(r.created_at)}</td>
        <td>${requestStatus(r.status)}</td>
      </tr>`,
    )
    .join('')}</tbody></table>`;
}

export function requestList(
  nav: Nav,
  rows: InvitationRequest[],
  filter: RequestStatus | null,
): string {
  const filters = tabs('Requests by status', [
    ...REQUEST_STATUSES.map((st) => ({
      href: `/onboarding/requests?status=${st}`,
      label: REQUEST_STATUS_LABEL[st],
      current: filter === st,
    })),
    { href: '/onboarding/requests?status=all', label: 'All', current: filter === null },
  ]);
  const body =
    rows.length === 0
      ? `<p class="panel">${filter === 'new' ? 'No new requests.' : 'No requests here.'}</p>`
      : `<div class="table-wrap">${requestTable(rows)}</div>`;
  return layout(
    'Invitation requests',
    { ...nav, current: 'onboarding' },
    `${pageHead({
      title: 'Invitation requests',
      above: crumbs(['<a href="/onboarding">Onboarding</a>', 'Invitation requests']),
      lede: 'People who signed in to Emanet Kurumsal without an organization and asked 2earl to invite theirs. Invite the ones that fit; decline the rest.',
    })}
    <section class="card flush">${filters}<div class="card-body">${body}</div></section>`,
  );
}

export function requestDetail(
  nav: Nav,
  r: InvitationRequest & { matches?: RequestMatches },
  canChange: boolean,
  done: string | null,
  message: string | null,
): string {
  const facts = `<dl class="facts">
      <dt>Organization</dt><dd>${data(r.company)}</dd>
      <dt>Kind</dt><dd>${KIND_LABEL[r.kind]}</dd>
      <dt>Vehicles</dt><dd>${volume(r.volume)}</dd>
      <dt>Contact</dt><dd>${data(r.contact_name)}${r.job_title ? `, ${data(r.job_title)}` : ''}</dd>
      <dt>Email</dt><dd><a href="mailto:${attr(r.contact_email)}">${data(r.contact_email)}</a>${copyBtn(r.contact_email)}</dd>
      <dt>Phone</dt><dd>${r.phone ? `${data(r.phone)}${copyBtn(r.phone)}` : '—'}</dd>
      <dt>Language</dt><dd translate="no">${r.locale === 'en' ? 'English' : 'Türkçe'}</dd>
      <dt>Asked</dt><dd>${moment(r.created_at)}</dd>
    </dl>`;
  const main = `${r.status === 'new' ? checks(r, r.matches) : ''}${card({ title: 'Who is asking', body: facts })}
    ${card({
      title: 'What they wrote',
      body: r.message
        ? `<p class="pre-wrap">${data(r.message)}</p>`
        : '<p class="hint">Nothing beyond the form.</p>',
    })}`;
  const handled =
    r.status === 'new'
      ? ''
      : card({
          title: 'Handled',
          body: `<dl class="facts">
            <dt>Status</dt><dd>${requestStatus(r.status)}</dd>
            <dt>Answered by</dt><dd>${r.handled_by ? data(r.handled_by) : '—'}</dd>
            <dt>Answered on</dt><dd>${moment(r.handled_at)}</dd>
            ${r.staff_note ? `<dt>Internal note</dt><dd>${data(r.staff_note)}</dd>` : ''}
            ${r.onboarding_id ? `<dt>Onboarding</dt><dd><a href="/onboarding/${attr(r.onboarding_id)}">Open the onboarding</a></dd>` : ''}
          </dl>`,
        });
  const actions =
    r.status === 'new' && canChange
      ? `${card({
          title: 'Invite',
          body: `<p class="hint">Opens the invitation form with this organization and contact filled in. Add the fees, then send it. The request is marked invited when the invitation goes out.</p>
            <p><a class="button" href="/onboarding?request=${attr(r.id)}#invite">${icon('plus')}<span>Invite this organization</span></a></p>`,
        })}
        ${card({
          title: 'Decline',
          body: `<form method="post" action="/onboarding/requests/${attr(r.id)}/decline" class="stack">
              <label>Internal note (optional) <textarea name="note" rows="3" maxlength="500"></textarea>
                <span class="hint">Only staff see it. The person is never told the reason.</span></label>
              <label class="check"><input type="checkbox" name="tell" value="1" checked> Email them that 2earl can’t go ahead now</label>
              <div><button class="secondary" type="submit">Decline the request</button></div>
            </form>`,
        })}`
      : r.status === 'new'
        ? card({ body: '<p class="hint">Only owners and admins invite or decline.</p>' })
        : '';
  return layout(
    r.company,
    { ...nav, current: 'onboarding' },
    `${pageHead({
      title: data(r.company),
      above: crumbs([
        '<a href="/onboarding">Onboarding</a>',
        '<a href="/onboarding/requests">Invitation requests</a>',
        data(r.company),
      ]),
      badge: requestStatus(r.status),
    })}
    ${notice(done)}${error(message)}
    ${split(main, `${actions}${handled}`, true)}`,
  );
}

/** On the onboarding page, above the companies: what is waiting to be looked at. */
export function waitingRequests(rows: InvitationRequest[]): string {
  if (rows.length === 0) return '';
  return card({
    title: 'New invitation requests',
    count: String(rows.length),
    flush: true,
    tools: `<a class="button secondary" href="/onboarding/requests">${esc('All requests')}</a>`,
    body: `<div class="table-wrap">${requestTable(rows.slice(0, 5))}</div>`,
  });
}
