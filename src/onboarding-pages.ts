import {
  type CompanyJourney,
  type CompanyPhase,
  type CompanyStepKey,
  ONBOARDING_STATUSES,
  type ApprovalChecklist,
  PARTNER_KINDS,
  REQUIRED_DOCUMENTS,
  type DocumentKind,
  type OnboardingDetail,
  type OnboardingRow,
  type OnboardingStatus,
  type InvitationRequest,
} from './core';
import { waitingRequests } from './request-pages';
import { pageHead, split, tabs } from './dash';
import { icon, scene } from './icons';
import {
  KIND_LABEL,
  attr,
  confirmFirst,
  copyBtn,
  crumbs,
  data,
  day,
  error,
  esc,
  layout,
  lira,
  moment,
  notice,
  L,
  type Nav,
} from './pages';

/** Companies joining Emanet (emanet-core docs/DESIGN.md §5, Onboarding), for 2earl staff. */

export const STATUS_LABEL: Record<OnboardingStatus, string> = {
  invited: 'Invited',
  in_progress: 'Filling in',
  signed: 'To approve',
  approved: 'Approved',
  rejected: 'Rejected',
  cancelled: 'Cancelled',
  expired: 'Expired',
};

export const DOCUMENT_LABEL: Record<DocumentKind, string> = {
  signature_circular: 'Signature circular',
  tax_certificate: 'Tax certificate',
  trade_registry: 'Trade Registry Gazette',
  signed_contract: 'Wet-signed agreement',
  other: 'Other document',
};

const DOCUMENT_LABEL_TR: Record<DocumentKind, string> = {
  signature_circular: 'İmza sirküleri',
  tax_certificate: 'Vergi levhası',
  trade_registry: 'Ticaret Sicil Gazetesi',
  signed_contract: 'Islak imzalı sözleşme',
  other: 'Diğer belge',
};

const status = (s: OnboardingStatus) => `<span class="status ${s}">${STATUS_LABEL[s]}</span>`;

// ---- The company's way in, as the six steps Kurumsal shows (emanet-core src/company-journey.ts) ----

const COMPANY_STEP: Record<CompanyStepKey, [string, string]> = {
  invite: ['Invitation', 'Davet'],
  org: ['Organization', 'Kuruluş'],
  details: ['Company details', 'Şirket bilgileri'],
  documents: ['Documents', 'Belgeler'],
  agreement: ['Agreement', 'Sözleşme'],
  approve: ['Approval', 'Onay'],
};

const COMPANY_PHASE: Partial<Record<CompanyPhase, [string, string]>> = {
  open_link: [
    'The contact hasn’t opened the invitation yet. Send a new link if it was lost.',
    'İrtibat kişisi daveti henüz açmadı. Kaybolduysa yeni bir bağlantı gönderin.',
  ],
  org: ['The company creates its organization.', 'Şirket kuruluşunu oluşturacak.'],
  details: ['The company gives its details.', 'Şirket bilgilerini girecek.'],
  documents: [
    'The company uploads the signature circular and the tax certificate.',
    'Şirket imza sirkülerini ve vergi levhasını yükleyecek.',
  ],
  agreement: [
    'The company reads and accepts the agreement.',
    'Şirket sözleşmeyi okuyup onaylayacak.',
  ],
  agreement_waits: [
    'Your move: the company is at the agreement, but 2earl’s company details are missing. Set them in Settings.',
    'Sıra sizde: şirket sözleşme adımında, ama 2earl’ün şirket bilgileri eksik. Ayarlar’dan girin.',
  ],
  approve: [
    'Your move: check and approve. Another admin than the inviter approves.',
    'Sıra sizde: kontrol edip onaylayın. Davet edenden başka bir yönetici onaylar.',
  ],
};

/** For the list: who acts, and on which step. */
function companyTurn(j: CompanyJourney | undefined): string {
  if (!j || j.turn === null) return '—';
  const now = j.steps.find((st) => st.state === 'now');
  const who = j.turn === 'staff' ? L('You', 'Sizde') : L('Company', 'Şirkette');
  return `<span class="turn ${j.turn === 'staff' ? 'yours' : 'theirs'}" translate="no">${esc(who)}</span> <span translate="no">${esc(now ? L(...COMPANY_STEP[now.key]) : '')}</span>`;
}

function companyStepBody(
  key: CompanyStepKey,
  o: OnboardingDetail,
  missing: DocumentKind[],
): string {
  switch (key) {
    case 'invite':
      return `${esc(L('Invited', 'Davet edildi'))} ${day(o.invited_at)} · ${esc(L('last link', 'son bağlantı'))} ${day(o.sent_at)}`;
    case 'org':
      return o.org_id
        ? data(o.org_id)
        : esc(
            L(
              'The contact creates it at login.2earl.com.',
              'İrtibat kişisi login.2earl.com’da oluşturur.',
            ),
          );
    case 'details':
      return o.details ? data(o.details.legalName) : esc(L('Not given yet.', 'Henüz girilmedi.'));
    case 'documents':
      return esc(
        missing.length === 0
          ? L(
              'The required documents are in. Read them below.',
              'Gerekli belgeler geldi. Aşağıda okuyun.',
            )
          : `${L('Missing:', 'Eksik:')} ${missing.map((k) => L(DOCUMENT_LABEL[k], DOCUMENT_LABEL_TR[k])).join(', ')}`,
      );
    case 'agreement':
      return o.signed_at !== null
        ? `${esc(L('Accepted by', 'Onaylayan:'))} ${data(o.signer_name ?? '')} · ${moment(o.signed_at)}`
        : esc(L('Not accepted yet.', 'Henüz onaylanmadı.'));
    case 'approve':
      return o.status === 'approved'
        ? esc(L('Approved.', 'Onaylandı.'))
        : `${esc(L('Before you approve, and the decision, are below.', 'Onaylamadan önce bölümü ve karar aşağıda.'))} <a href="#decide">${esc(L('Go there', 'Oraya git'))}</a>`;
  }
}

function companyJourneyPanel(o: OnboardingDetail, missing: DocumentKind[]): string {
  const j = o.journey;
  if (!j || j.phase === 'closed') return '';
  const banner = COMPANY_PHASE[j.phase];
  return `<section class="journey-panel" id="journey" translate="no">
      <h2>${esc(L('The way in', 'Katılım süreci'))}</h2>
      ${
        banner && j.turn
          ? `<p class="journey-turn ${j.turn === 'staff' ? 'yours' : 'theirs'}">${icon(j.turn === 'staff' ? 'arrow' : 'clock')}<span>${esc(L(...banner))}${j.phase === 'agreement_waits' ? ` <a href="/settings#g-company">${esc(L('Open Settings', 'Ayarları aç'))}</a>` : ''}</span></p>`
          : ''
      }
      <ol class="journey">${j.steps
        .map(
          (st) => `<li class="${st.state}"${st.state === 'now' ? ' aria-current="step"' : ''}>
          <div class="journey-head"><h3>${esc(L(...COMPANY_STEP[st.key]))}</h3><span class="journey-owner${st.owner === 'staff' ? ' yours' : ''}">${esc(st.owner === 'staff' ? L('You', 'Siz') : L('Company', 'Şirket'))}</span><span class="visually-hidden">${esc(st.state === 'done' ? L('Done', 'Tamam') : st.state === 'now' ? L('In hand', 'Şu an') : L('Later', 'Sonra'))}</span></div>
          <div class="journey-body"><p>${companyStepBody(st.key, o, missing)}</p></div>
        </li>`,
        )
        .join('')}</ol>
    </section>`;
}

export function onboardingList(
  nav: Nav,
  rows: OnboardingRow[],
  filter: OnboardingStatus | null,
  canChange: boolean,
  message: string | null,
  values: Record<string, string>,
  providerMissing: boolean,
  requests: InvitationRequest[] = [],
  fromRequest: InvitationRequest | null = null,
): string {
  const filters = tabs('Companies by status', [
    { href: '/onboarding', label: 'All', current: filter === null },
    ...ONBOARDING_STATUSES.map((st) => ({
      href: `/onboarding?status=${st}`,
      label: STATUS_LABEL[st],
      current: filter === st,
    })),
  ]);
  const table =
    rows.length === 0
      ? `<div class="panel empty">${scene('documents')}<p>No companies here.</p></div>`
      : `<table><thead><tr><th>Company</th><th>Kind</th><th>Contact</th><th>Status</th><th>Whose move</th><th>Invited</th><th>Link valid until</th></tr></thead><tbody>${rows
          .map(
            (o) => `<tr>
              <td><a href="/onboarding/${attr(o.id)}">${data(o.legal_name ?? o.company)}</a></td>
              <td>${KIND_LABEL[o.kind]}</td>
              <td>${data(o.contact_name)}</td>
              <td>${status(o.status)}</td>
              <td>${companyTurn(o.journey)}</td>
              <td>${day(o.invited_at)}</td>
              <td>${o.status === 'invited' || o.status === 'in_progress' ? day(o.expires_at) : '—'}</td>
            </tr>`,
          )
          .join('')}</tbody></table>`;
  const v = (key: string, fallback = '') => attr(values[key] ?? fallback);
  const form = canChange
    ? `<section class="card" id="invite"><div class="card-head"><h2>Invite a company</h2></div><div class="card-body">
       <p class="hint">Emanet emails the contact a link, valid for 14 days, with reminders after 3 and 7 days. They sign in with that address, create the company’s organization, give its details and documents, and accept the agreement with these fees. Another admin then approves it here.</p>
       ${fromRequest ? `<p class="notice">Filled in from the request for ${data(fromRequest.company)}, sent by ${data(fromRequest.contact_name)}. Check the name and address, add the fees, then send.</p>` : ''}
       ${error(message)}
       <form method="post" action="/onboarding" class="stack">
         ${fromRequest ? `<input type="hidden" name="request_id" value="${attr(fromRequest.id)}">` : ''}
         <div class="grid2">
           <label>Company <input name="company" required maxlength="200" value="${v('company')}"></label>
           <label>Kind <select name="kind">${PARTNER_KINDS.map(
             (k) =>
               `<option value="${k}"${values.kind === k ? ' selected' : ''}>${KIND_LABEL[k]}</option>`,
           ).join('')}</select></label>
           <label>Contact name <input name="contact_name" required maxlength="120" value="${v('contact_name')}"></label>
           <label>Contact email <input name="contact_email" type="email" required maxlength="254" autocomplete="off" value="${v('contact_email')}"></label>
           <label>Language of the emails <select name="locale"><option value="tr" translate="no"${values.locale === 'en' ? '' : ' selected'}>Türkçe</option><option value="en" translate="no"${values.locale === 'en' ? ' selected' : ''}>English</option></select></label>
           <label>Re-confirm cases every (days) <input name="reconfirm_days" type="number" min="1" max="90" required value="${v('reconfirm_days', '14')}"></label>
         </div>
         <fieldset><legend>Fees offered (Annex 2 of the agreement)</legend>
           <label>Default fee (₺) <input name="default" required inputmode="decimal" value="${v('default')}"></label>
           <label>Rules, one per line <textarea name="rules" rows="4" spellcheck="false" translate="no">${esc(values.rules ?? '')}</textarea></label>
           <p class="hint">Make;Model;From year;To year;Fee. Use * for any make or model and leave years empty for any year.</p>
         </fieldset>
         <label>Note for staff <input name="note" maxlength="500" value="${v('note')}"></label>
         <div><button type="submit">Send the invitation</button></div>
       </form></div></section>`
    : '';
  return layout(
    'Onboarding',
    { ...nav, current: 'onboarding' },
    `${pageHead({
      title: 'Onboarding',
      lede: 'Companies join by invitation: they accept the agreement, and a second staff member approves them.',
      ...(canChange
        ? {
            actions: `<a class="button secondary" href="/onboarding/requests">${icon('mail')}<span>Invitation requests</span>${requests.length ? ` <span class="count" translate="no">${String(requests.length)}</span>` : ''}</a><a class="button" href="#invite">${icon('plus')}<span>Invite a company</span></a>`,
          }
        : {}),
    })}
     ${providerMissing ? '<p class="error">Companies can’t accept the agreement until 2earl’s company details are set. <a href="/settings">Set them in Settings</a></p>' : ''}
     ${waitingRequests(requests)}
     <section class="card flush">${filters}<div class="card-body"><div class="table-wrap">${table}</div></div></section>${form}`,
  );
}

/** Formats stored plain-text contract (sections separated by blank lines) into structured HTML. */
function renderContractBody(text: string): string {
  const trimmed = text.trim();
  if (!trimmed) return '';
  if (trimmed.includes('\n\n\n')) {
    return trimmed
      .split(/\n{3,}/)
      .map((block) => {
        const parts = block
          .split(/\n{2,}/)
          .map((p) => p.trim())
          .filter(Boolean);
        if (parts.length === 0) return '';
        const [head = '', ...body] = parts;
        return `<section><h3>${esc(head)}</h3>${body.map((p) => `<p>${esc(p)}</p>`).join('')}</section>`;
      })
      .join('');
  }
  const paragraphs = trimmed
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);
  return `<section>${paragraphs.map((p) => `<p>${esc(p)}</p>`).join('')}</section>`;
}

export function onboardingDetail(
  nav: Nav,
  o: OnboardingDetail,
  staffId: string,
  canChange: boolean,
  fresh: boolean,
  done: string | null,
  message: string | null,
  checklist: ApprovalChecklist | null = null,
): string {
  const path = `/onboarding/${o.id}`;
  const d = o.details;
  const have = new Set(o.documents.map((x) => x.kind));
  const missing = REQUIRED_DOCUMENTS.filter((k) => !have.has(k));
  const open = o.status === 'invited' || o.status === 'in_progress' || o.status === 'signed';
  const facts = `<div class="panel"><dl class="facts">
      <dt>Status</dt><dd>${status(o.status)}</dd>
      <dt>Kind</dt><dd>${KIND_LABEL[o.kind]}</dd>
      <dt>Contact</dt><dd>${data(`${o.contact_name} <${o.contact_email}>`)}</dd>
      <dt>Invited</dt><dd>${moment(o.invited_at)}</dd>
      <dt>Last link sent</dt><dd>${moment(o.sent_at)}</dd>
      <dt>Link valid until</dt><dd>${day(o.expires_at)}</dd>
      <dt>Organization</dt><dd>${o.org_id ? `${data(o.org_id)}${copyBtn(o.org_id)}` : '—'}</dd>
      <dt>Re-confirm cases every</dt><dd><span translate="no">${String(o.reconfirm_days)}</span> days</dd>
      ${o.note ? `<dt>Note</dt><dd>${data(o.note)}</dd>` : ''}
      ${o.decision_reason ? `<dt>Reason given</dt><dd>${data(o.decision_reason)}</dd>` : ''}
      ${o.partner_id ? `<dt>Partner</dt><dd><a href="/partners/${attr(o.partner_id)}">Open the partner</a></dd>` : ''}
    </dl></div>`;
  const prices = o.price_list
    ? `<h2>Fees offered</h2><table><thead><tr><th>Vehicle</th><th class="num">Fee</th></tr></thead><tbody>
        <tr><td>Any vehicle</td><td class="num">${lira(o.price_list.default_kurus)}</td></tr>
        ${o.price_list.rules
          .map(
            (r) =>
              `<tr><td>${data([r.make ?? '*', r.model ?? '*', r.year_from === undefined && r.year_to === undefined ? '' : `${r.year_from === undefined ? '' : String(r.year_from)}–${r.year_to === undefined ? '' : String(r.year_to)}`].filter(Boolean).join(' '))}</td><td class="num">${lira(r.fee_kurus)}</td></tr>`,
          )
          .join('')}</tbody></table>`
    : '';
  const company = d
    ? `<h2>Company details</h2><div class="panel"><dl class="facts">
        <dt>Legal name</dt><dd>${data(d.legalName)}</dd>
        <dt>Address</dt><dd>${data(d.address)}</dd>
        <dt>Tax office and number</dt><dd>${data(`${d.taxOffice} · ${d.vkn}`)}${copyBtn(d.vkn)}</dd>
        <dt>MERSİS</dt><dd>${d.mersis ? `${data(d.mersis)}${copyBtn(d.mersis)}` : '—'}</dd>
        <dt>KEP</dt><dd>${d.kep ? `${data(d.kep)}${copyBtn(d.kep)}` : '—'}</dd>
        <dt>e-Fatura</dt><dd>${d.eInvoice ? 'Yes' : 'No'}</dd>
        <dt>Signatory</dt><dd>${data(`${d.signatoryName}, ${d.signatoryTitle}`)}</dd>
        <dt>Invoices to</dt><dd>${data(d.billingEmail)}</dd>
        <dt>Operations</dt><dd>${data(`${d.operationsName} · ${d.operationsEmail} · ${d.operationsPhone}`)}</dd>
      </dl></div>`
    : '<h2>Company details</h2><p class="panel">Not given yet.</p>';
  const showMissing = o.status !== 'approved' ? missing : [];
  const documents = `<h2>Documents</h2>
    ${
      o.documents.length || showMissing.length
        ? `<table><thead><tr><th>Document</th><th>File</th><th>Added</th><th>SHA-256</th></tr></thead><tbody>${o.documents
            .map(
              (x) =>
                `<tr><td>${DOCUMENT_LABEL[x.kind]}</td><td><a href="${path}/documents/${attr(x.id)}">${data(x.file_name)}</a></td><td>${moment(x.uploaded_at)}</td><td><code translate="no">${esc(x.sha256.slice(0, 16))}…</code></td></tr>`,
            )
            .join('')}${showMissing
            .map(
              (k) =>
                `<tr class="late"><td>${DOCUMENT_LABEL[k]}</td><td colspan="3"><strong>Missing</strong></td></tr>`,
            )
            .join('')}</tbody></table>`
        : '<p class="panel">No documents yet.</p>'
    }`;
  const agreement =
    o.signed_at !== null
      ? `<section class="card agreement-card">
           <div class="card-head">
             <h2>Agreement</h2>
             ${o.contract_version ? `<span class="agreement-version" translate="no">${esc(o.contract_version)}</span>` : ''}
           </div>
           <div class="card-body">
             <p class="agreement-summary">Accepted by ${data(o.signer_name ?? '')} (${data(o.signer_title ?? '')}) on ${moment(o.signed_at)}. Version ${data(o.contract_version ?? '')}.</p>
             <div class="agreement-hash">
               <p class="hint">SHA-256 <code translate="no">${esc(o.contract_sha256 ?? '')}</code></p>
               ${o.contract_sha256 ? `<button type="button" class="secondary copy-btn" data-copy="${attr(o.contract_sha256)}">Copy</button>` : ''}
             </div>
             ${d && o.signer_name && o.signer_name.trim().toLocaleLowerCase('tr-TR') !== d.signatoryName.trim().toLocaleLowerCase('tr-TR') ? `<p class="error">${icon('alert')}<span>The person who accepted isn’t the signatory named in the details. Check the signature circular.</span></p>` : ''}
             <details class="agreement-reader">
               <summary>${icon('file')}<span>Read the accepted text</span></summary>
               <article class="contract" lang="tr" translate="no">${renderContractBody(o.contract_text ?? '')}</article>
             </details>
           </div>
         </section>`
      : '';
  const history =
    (o.acceptances ?? []).length > 1 || (o.acceptances?.length === 1 && o.signed_at === null)
      ? `<h3>Earlier acceptances</h3><table><thead><tr><th>Accepted</th><th>By</th><th>Version</th><th>SHA-256</th><th>IP</th></tr></thead><tbody>${(
          o.acceptances ?? []
        )
          .map(
            (a) =>
              `<tr><td>${moment(a.signed_at)}</td><td>${data(`${a.signer_name}, ${a.signer_title}`)}</td><td>${data(a.contract_version)}</td><td><code translate="no">${esc(a.contract_sha256.slice(0, 16))}…</code></td><td>${a.signer_ip ? data(a.signer_ip) : '—'}</td></tr>`,
          )
          .join('')}</tbody></table>`
      : '';
  const reason = (action: string, label: string, button: string, secondary = true) =>
    `<form method="post" action="${path}/${action}" class="stack">
       <label>${label} <input name="reason" required maxlength="300"></label>
       <div><button${secondary ? ' class="secondary"' : ''} type="submit">${button}</button></div>
     </form>`;
  const blocked = checklist?.items.some((item) => item.key !== 'four_eyes' && !item.ok) ?? false;
  const fourEyesBlocked =
    checklist?.items.some((item) => item.key === 'four_eyes' && !item.ok) ??
    o.invited_by === staffId;
  const panel = checklist ? approvalPanel(checklist) : '';
  let actions = '';
  if (canChange && o.status === 'signed') {
    actions =
      panel +
      (blocked
        ? ''
        : fourEyesBlocked
          ? '<p class="panel">You invited this company, so another admin approves it.</p>'
          : fresh
            ? `<form method="post" action="${path}/approve" class="actions">
               <button type="submit">Approve and activate</button>
             </form>
             <p class="hint">Creates the partner, active, with these details and fees. The contact is emailed.</p>`
            : confirmFirst(path));
    actions += `<h3>Ask for a change</h3><p class="hint">The acceptance is cleared; they correct it and accept again.</p>${reason('return', 'What needs changing', 'Send back')}`;
  }
  if (canChange && (o.status === 'in_progress' || o.status === 'signed')) {
    actions += `<h3>Reject</h3>${reason('reject', 'Reason, sent to the contact', 'Reject')}`;
  }
  if (
    canChange &&
    (o.status === 'invited' || o.status === 'in_progress' || o.status === 'expired')
  ) {
    actions += `<h3>Send a new link</h3>
      <p class="hint">The old link stops working. The new one is valid for 14 days.</p>
      <form method="post" action="${path}/resend" class="actions"><button class="secondary" type="submit">Send a new link</button></form>`;
  }
  if (canChange && (open || o.status === 'expired')) {
    actions += `<h3>Cancel</h3>${reason('cancel', 'Reason, for staff', 'Cancel the invitation')}`;
  }
  return layout(
    'Onboarding',
    { ...nav, current: 'onboarding' },
    `${notice(done)}${error(message)}
     ${pageHead({
       above: crumbs(['<a href="/onboarding">All companies</a>', data(d?.legalName ?? o.company)]),
       title: data(d?.legalName ?? o.company),
       badge: status(o.status),
     })}
     ${
       actions
         ? split(
             `${companyJourneyPanel(o, missing)}${facts}${company}${documents}${agreement}${history}${prices}`,
             `<div class="panel decision" id="decide"><h2>Decide</h2>${actions}</div>`,
             false,
           )
         : `${companyJourneyPanel(o, missing)}${facts}${company}${documents}${agreement}${history}${prices}`
     }`,
  );
}

const APPROVAL_TEXT: Record<string, [string, string]> = {
  agreement: ['The company has accepted the agreement.', 'Şirket sözleşmeyi onayladı.'],
  details: [
    'The organization, company details and price list are in.',
    'Kuruluş, şirket bilgileri ve fiyat listesi tamam.',
  ],
  documents: [
    'The signature circular and the tax certificate are uploaded.',
    'İmza sirküleri ve vergi levhası yüklendi.',
  ],
  unique_vkn: [
    'No partner on Emanet already has this tax number.',
    'Emanet’te bu vergi numarasıyla başka bir iş ortağı yok.',
  ],
  signoffs: [
    'The sign-offs on the Readiness page are recorded.',
    'Hazırlık sayfasındaki onaylar kaydedildi.',
  ],
  four_eyes: [
    'Another admin, not the one who invited the company, approves.',
    'Şirketi davet eden değil, başka bir yönetici onaylar.',
  ],
};

/** What is done and what is missing before this company can be approved. */
function approvalPanel(list: ApprovalChecklist): string {
  const rows = list.items
    .map((item) => {
      const [en, tr] = APPROVAL_TEXT[item.key] ?? [item.key, item.key];
      const more =
        item.key === 'signoffs' && !item.ok
          ? ` <a href="/readiness">${esc(L('Open Readiness', 'Hazırlığı aç'))}</a>${
              item.detail?.length ? `: ${esc(item.detail.join(', '))}` : ''
            }`
          : '';
      return `<li class="${item.ok ? 'fact-line' : 'error'}">${icon(item.ok ? 'check' : 'alert')}<span>${esc(L(en, tr))}${more}</span></li>`;
    })
    .join('');
  return `<div class="panel" translate="no"><h3>${esc(L('Before you approve', 'Onaylamadan önce'))}</h3><ul class="plain">${rows}</ul>${
    list.items.some((item) => item.key === 'signoffs' && !item.ok)
      ? `<p class="hint">${esc(L('While you are only testing, an owner can switch on development mode in Settings.', 'Yalnızca deneme yapıyorsanız sahip, Ayarlar’dan geliştirme modunu açabilir.'))}</p>`
      : ''
  }</div>`;
}
