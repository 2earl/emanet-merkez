/**
 * Vetting an applicant, readiness for the first customer, the accountant's month, and search.
 * Explanation-heavy pages: their words are written in both languages here (L) and the blocks are
 * marked translate="no".
 */
import type {
  ActivationChecklist,
  Acceptance,
  AccountingMonth,
  AgentDocument,
  AgentRow,
  PartnerRow,
  PayoutDocument,
  PayoutRow,
  Readiness,
  ReadinessCheck,
  ReviewPack,
  VehicleRow,
} from './core';
import { card, pageHead, stat, stats } from './dash';
import { icon, scene } from './icons';
import { DOCUMENT_KIND, TAX_CLASS } from './tax-labels';
import { DOCUMENT_NAME } from './pages-requests';
import {
  L,
  attr,
  confirmFirst,
  copyBtn,
  day,
  error,
  esc,
  layout,
  lira,
  moment,
  notice,
  type Nav,
  crumbs,
} from './pages';

// ---- An applicant's documents and acceptance --------------------------------------------------------

const DOC_NAME: Record<string, [string, string]> = DOCUMENT_NAME;
const E_DEVLET: readonly string[] = ['criminal_record', 'population_record', 'residence_record'];

const OUTCOME: Record<string, [string, string, string]> = {
  clear: ['Clear', 'Temiz', 'active'],
  has_record: ['Has a record', 'Kaydı var', 'rejected'],
  mismatch: ['Doesn’t match', 'Eşleşmiyor', 'rejected'],
  invalid: ['Not valid', 'Geçersiz', 'rejected'],
};

/** The vetting part of an agent's page: what they accepted, and each document with how to check it. */
export function vettingPanel(
  agent: AgentRow,
  documents: AgentDocument[],
  accepted: Acceptance | null,
  act: boolean,
  /** Inside a step of the way in: no heading of its own. */
  bare = false,
): string {
  const path = `/agents/${agent.user_id}`;
  const acceptance = accepted
    ? `<p class="${accepted.current ? 'fact-line' : 'error'}">${icon(accepted.current ? 'check' : 'alert')}<span>${esc(
        accepted.current
          ? L(
              `Accepted the agent agreement, the privacy notice and the explicit consent, version ${accepted.version}, on`,
              `Saha görevlisi sözleşmesini, aydınlatma metnini ve açık rızayı onayladı; sürüm ${accepted.version}, tarih`,
            )
          : L(
              `Accepted an older version (${accepted.version}); must accept the current text. Accepted on`,
              `Eski bir sürümü (${accepted.version}) onayladı; güncel metni onaylamalı. Onay tarihi`,
            ),
      )} ${moment(accepted.accepted_at)}</span></p>
       <p class="hint">${esc(L('Digest of the accepted text:', 'Onaylanan metnin özeti:'))} <code>${esc(accepted.sha256.slice(0, 16))}…</code></p>`
    : `<p class="hint">${esc(L('Nothing accepted yet: the application hasn’t been sent with the current agreement.', 'Henüz onay yok: başvuru güncel sözleşmeyle gönderilmedi.'))}</p>`;
  const one = (kind: AgentDocument['kind'], given?: AgentDocument) => {
    const doc = given ?? documents.find((d) => d.kind === kind);
    const name = L(...(DOC_NAME[kind] ?? [kind, kind]));
    const barcoded = E_DEVLET.includes(kind);
    if (!doc) {
      return `<li><div class="doc-head"><strong>${icon('file')}${esc(name)}</strong><span class="status pending">${esc(L('Not uploaded', 'Yüklenmedi'))}</span></div></li>`;
    }
    const outcome = doc.outcome ? OUTCOME[doc.outcome] : null;
    const state = outcome
      ? `<span class="status ${outcome[2]}">${esc(L(outcome[0], outcome[1]))}</span>`
      : `<span class="status kyc_pending">${esc(L('To verify', 'Doğrulanacak'))}</span>`;
    const decided =
      doc.status === 'uploaded'
        ? ''
        : `<p class="hint">${esc(L('Decided', 'Karar'))} ${day(doc.decided_at ?? null)}${doc.note ? ` · ${esc(doc.note)}` : ''} · ${esc(L('The file has been deleted; only this result is kept.', 'Dosya silindi; yalnızca bu sonuç saklanıyor.'))}</p>`;
    const work =
      doc.status === 'uploaded' && doc.file_ref
        ? `<div class="doc-work">
             <p><a class="button secondary" href="${path}/documents/${attr(doc.id)}" target="_blank" rel="noopener">${icon('file')}<span>${esc(L('Open the document', 'Belgeyi aç'))}</span></a>
               ${doc.barcode ? `<span class="barcode">${esc(L('Barcode', 'Barkod'))}: <code>${esc(doc.barcode)}</code>${copyBtn(doc.barcode)}</span>` : ''}</p>
             ${
               barcoded
                 ? `<ol class="steps">
               <li>${L('Phone: open the <strong>e-Devlet</strong> app → <strong>Barkodlu Belge Doğrulama</strong> → scan the QR code on the opened document.', 'Telefon: <strong>e-Devlet</strong> uygulaması → <strong>Barkodlu Belge Doğrulama</strong> → açtığınız belgedeki karekodu okutun.')}</li>
               <li>${L('Or computer: <a href="https://www.turkiye.gov.tr/belge-dogrulama" target="_blank" rel="noopener noreferrer">turkiye.gov.tr/belge-dogrulama</a> → enter the barcode number above (and the ID number, if asked: get it from the applicant on the call).', 'Ya da bilgisayar: <a href="https://www.turkiye.gov.tr/belge-dogrulama" target="_blank" rel="noopener noreferrer">turkiye.gov.tr/belge-dogrulama</a> → yukarıdaki barkod numarasını girin (istenirse kimlik numarasını görüşmede başvurandan alın).')}</li>
               <li>${esc(L(`Compare what e-Devlet shows with the upload: the name is “${agent.legal_name ?? '—'}”, the document is a ${name}, issued in the last 30 days, and the content is identical.`, `e-Devlet’in gösterdiğini yüklenenle karşılaştırın: ad “${agent.legal_name ?? '—'}”, belge türü ${name}, son 30 gün içinde verilmiş ve içerik birebir aynı.`))}</li>
             </ol>`
                 : `<ol class="steps">
               <li>${esc(L(`Open the document and read it against this page: the name is “${agent.legal_name ?? '—'}”, and it shows what you asked for.`, `Belgeyi açın ve bu sayfayla karşılaştırın: ad “${agent.legal_name ?? '—'}” ve istediğiniz şeyi gösteriyor.`))}</li>
               <li>${esc(kind === 'bank_proof' ? L(`The IBAN on it is the one on this page, letter for letter, and the account holder is this person. Then mark the IBAN verified below.`, `Üzerindeki IBAN bu sayfadakiyle harfi harfine aynı ve hesap sahibi bu kişi. Ardından aşağıda IBAN’ı doğrulanmış olarak işaretleyin.`) : kind === 'tax_certificate' ? L('The tax number on it is the one on this page; you can check a vergi levhası by its code at ivd.gib.gov.tr.', 'Üzerindeki vergi numarası bu sayfadakiyle aynı; vergi levhasını ivd.gib.gov.tr’de kodu ile doğrulayabilirsiniz.') : L('It is readable, complete and not visibly altered. If in doubt, ask to see the original on the video call.', 'Okunaklı, eksiksiz ve gözle görülür bir değişiklik yok. Şüphe varsa aslını görüntülü görüşmede isteyin.'))}</li>
             </ol>`
             }
             ${
               act
                 ? `<form method="post" action="${path}/documents/${attr(doc.id)}/decide" class="stack">
                      <div class="grid2">
                        <label>${esc(barcoded ? L('What e-Devlet showed', 'e-Devlet ne gösterdi') : L('What you found', 'Ne buldunuz'))} <select name="outcome" required>
                          <option value="">${esc(L('Choose', 'Seçin'))}</option>
                          <option value="clear">${esc(L('Clear: valid, this person, nothing against them', 'Temiz: geçerli, bu kişiye ait, engel yok'))}</option>
                          ${kind === 'criminal_record' ? `<option value="has_record">${esc(L('Has a record', 'Kaydı var'))}</option>` : ''}
                          <option value="mismatch">${esc(L('Doesn’t match: another person, or altered', 'Eşleşmiyor: başka kişi ya da değiştirilmiş'))}</option>
                          <option value="invalid">${esc(L('Not valid: barcode not found, old or unreadable', 'Geçersiz: barkod bulunamadı, eski ya da okunamıyor'))}</option>
                        </select></label>
                        <label>${esc(L('Reason (needed unless clear)', 'Gerekçe (temiz değilse zorunlu)'))} <input name="note" maxlength="200"></label>
                      </div>
                      <p class="hint">${esc(kind === 'criminal_record' ? L('Never write what a criminal record says. With your decision the file is deleted; only the outcome stays.', 'Adli sicil kaydında ne yazdığını asla not etmeyin. Kararınızla birlikte dosya silinir; yalnızca sonuç kalır.') : L('With your decision the file is deleted; only the outcome stays.', 'Kararınızla birlikte dosya silinir; yalnızca sonuç kalır.'))}</p>
                      <div><button type="submit">${esc(L('Record the result', 'Sonucu kaydet'))}</button></div>
                    </form>`
                 : ''
             }
           </div>`
        : '';
    return `<li><div class="doc-head"><strong>${icon('file')}${esc(name)}</strong>${state}</div>${decided}${work}</li>`;
  };
  return `<section class="vetting" translate="no">
      ${bare ? '' : `<h2>${esc(L('Agreement and documents', 'Sözleşme ve belgeler'))}</h2>`}
      ${acceptance}
      <ul class="docs-list">${one('criminal_record')}${one('population_record')}${documents
        .filter((d) => d.kind !== 'criminal_record' && d.kind !== 'population_record')
        .map((d) => one(d.kind, d))
        .join('')}</ul>
      <p class="hint"><a href="/guide/documents">${esc(L('How to verify an e-Devlet document, step by step', 'e-Devlet belgesi adım adım nasıl doğrulanır'))}</a></p>
    </section>`;
}

// ---- Readiness -------------------------------------------------------------------------------------

const CHECK_TEXT: Record<string, { en: [string, string]; tr: [string, string]; href?: string }> = {
  company_details: {
    en: [
      'Our company details are set',
      'The agreement names the company with them. Settings → Company details.',
    ],
    tr: [
      'Şirket bilgilerimiz girildi',
      'Sözleşme şirketi bu bilgilerle tanımlar. Ayarlar → Şirket bilgileri.',
    ],
    href: '/settings#g-company',
  },
  payout_rule: {
    en: [
      'A payout rule is set',
      'Without one no delivery can be confirmed. Settings → Agents’ pay.',
    ],
    tr: ['Ödeme kuralı tanımlı', 'Tanımlı değilse teslim onaylanamaz. Ayarlar → Görevli ödemesi.'],
    href: '/settings#g-pay',
  },
  encryption_key: {
    en: [
      'The encryption key is in place',
      'Personal fields and ID numbers are sealed with it. The deploy creates it.',
    ],
    tr: [
      'Şifreleme anahtarı yerinde',
      'Kişisel alanlar ve kimlik numaraları bununla şifrelenir. Dağıtım sırasında oluşturulur.',
    ],
  },
  service_agreement_final: {
    en: [
      'The service agreement is no longer a draft',
      'Its version still says draft. When the lawyer has finished, the developer sets the final version.',
    ],
    tr: [
      'Hizmet sözleşmesi artık taslak değil',
      'Sürümü hâlâ taslak. Avukat işini bitirince geliştirici nihai sürümü tanımlar.',
    ],
  },
  agent_agreement_final: {
    en: [
      'The agent agreement is no longer a draft',
      'Its version still says draft. When the lawyer has finished, the developer sets the final version.',
    ],
    tr: [
      'Saha görevlisi sözleşmesi artık taslak değil',
      'Sürümü hâlâ taslak. Avukat işini bitirince geliştirici nihai sürümü tanımlar.',
    ],
  },
  legal_service_agreement: {
    en: [
      'Service agreement reviewed',
      'The text companies accept: scope, fees, liability, confidentiality, the outsourcing clauses banks need.',
    ],
    tr: [
      'Hizmet sözleşmesi incelendi',
      'Kurumların onayladığı metin: kapsam, ücret, sorumluluk, gizlilik, bankaların aradığı destek hizmeti hükümleri.',
    ],
  },
  legal_agent_agreement: {
    en: [
      'Agent agreement reviewed',
      'The agreement, the privacy notice and the explicit consent an agent accepts (saha.emanet.dev/agreement).',
    ],
    tr: [
      'Saha görevlisi sözleşmesi incelendi',
      'Görevlinin onayladığı sözleşme, aydınlatma metni ve açık rıza (saha.emanet.dev/agreement).',
    ],
  },
  legal_privacy: {
    en: [
      'Privacy arrangements reviewed',
      'The notices on emanet.dev, the VERBİS assessment, the standard contract for storage in the EU and its notification, the retention periods in Settings.',
    ],
    tr: [
      'Gizlilik düzeni incelendi',
      'emanet.dev’deki aydınlatma metinleri, VERBİS değerlendirmesi, AB’de saklama için standart sözleşme ve bildirimi, Ayarlar’daki saklama süreleri.',
    ],
  },
  accounting_setup: {
    en: [
      'Accounting set up',
      'The VAT rate, the three withholding rates, which document is issued for which payment, and the chart-of-accounts mapping.',
    ],
    tr: [
      'Muhasebe düzeni kuruldu',
      'KDV oranı, üç stopaj oranı, hangi ödemeye hangi belgenin düzenleneceği ve hesap planı eşlemesi.',
    ],
  },
};

function checkRow(check: ReadinessCheck, act: boolean): string {
  const l = L('en', 'tr') as 'en' | 'tr';
  const text = CHECK_TEXT[check.key]?.[l] ?? [check.key, ''];
  const href = CHECK_TEXT[check.key]?.href;
  const who =
    check.kind === 'signoff'
      ? `<span class="who-signs">${esc(check.by === 'accountant' ? L('Accountant', 'Mali müşavir') : L('Lawyer', 'Avukat'))}</span>`
      : '';
  const record =
    check.kind !== 'signoff'
      ? ''
      : check.ok
        ? `<p class="hint">${esc(L('Signed by', 'Onaylayan'))} <strong>${esc(check.signer ?? '')}</strong> · ${day(check.signed_at ?? null)} · ${esc(L('version', 'sürüm'))} <code>${esc(check.version ?? '')}</code>${check.note ? ` · ${esc(check.note)}` : ''}</p>`
        : check.signer
          ? `<p class="error">${esc(L(`Signed for an older version (${check.signed_version ?? ''}) by ${check.signer}. The text has changed: it needs signing again for`, `${check.signer} tarafından eski bir sürüm (${check.signed_version ?? ''}) için onaylanmış. Metin değişti: şu sürüm için yeniden onay gerekir:`))} <code>${esc(check.version ?? '')}</code></p>`
          : `<p class="hint">${esc(L('To be signed for version', 'Onaylanacak sürüm'))} <code>${esc(check.version ?? '')}</code></p>`;
  const form =
    check.kind === 'signoff' && act
      ? check.ok
        ? `<form method="post" action="/readiness/${check.key}/withdraw"><button class="link" type="submit">${esc(L('Withdraw this sign-off', 'Bu onayı geri al'))}</button></form>`
        : `<form method="post" action="/readiness/${check.key}" class="signoff-form">
             <label>${esc(L('Who confirmed it (name and title)', 'Kim onayladı (ad ve unvan)'))} <input name="signer" required minlength="3" maxlength="120"></label>
             <label>${esc(L('Note (how, when; optional)', 'Not (nasıl, ne zaman; isteğe bağlı)'))} <input name="note" maxlength="300"></label>
             <button type="submit">${esc(L('Record the sign-off', 'Onayı kaydet'))}</button>
           </form>`
      : '';
  return `<li class="check-row ${check.ok ? 'ok' : 'open'}">
      <span class="check-mark">${icon(check.ok ? 'check' : check.kind === 'signoff' ? 'scale' : 'alert')}</span>
      <div><h3>${esc(text[0])}${who}</h3><p>${esc(text[1])}${href && !check.ok ? ` <a href="${href}">${esc(L('Open', 'Aç'))}</a>` : ''}</p>${record}${form}</div>
    </li>`;
}

export function readinessPage(
  nav: Nav,
  r: Readiness,
  canChange: boolean,
  fresh: boolean,
  noticeText: string | null,
  errorText: string | null,
  packs: ReviewPack[] | null = null,
): string {
  const act = canChange && fresh;
  const auto = r.checks.filter((c) => c.kind === 'auto');
  const signs = r.checks.filter((c) => c.kind === 'signoff');
  const open = r.checks.filter((c) => !c.ok).length;
  const verdict = (ready: boolean, yes: string, no: string) =>
    `<div class="verdict ${ready ? 'ok' : 'open'}">${icon(ready ? 'check' : 'lock')}<strong>${esc(ready ? yes : no)}</strong></div>`;
  return layout(
    'Readiness',
    { ...nav, current: 'readiness' },
    `${notice(noticeText)}<div translate="no">
       <header class="page-head"><div><h1>${esc(L('Ready for the first customer', 'İlk müşteriye hazırlık'))}</h1>
         <p class="lede">${esc(open === 0 ? L('Every check has passed.', 'Bütün kontroller tamam.') : L(`${String(open)} of ${String(r.checks.length)} checks are still open.`, `${String(r.checks.length)} kontrolden ${String(open)} tanesi açık.`))} ${esc(r.enforced ? L('While they are open, companies can’t be approved and agents can’t be activated.', 'Açık kaldıkları sürece kurum onaylanamaz, görevli etkinleştirilemez.') : L('The gate is switched off in Settings: nothing is blocked.', 'Kapı Ayarlar’da kapatılmış: hiçbir şey engellenmiyor.'))}</p></div>
         <a class="button secondary" href="/guide/readiness">${icon('guide')}<span>${esc(L('The map of the law', 'Mevzuat haritası'))}</span></a></header>
       ${error(errorText)}
       <div class="verdicts">
         ${verdict(r.partners_ready, L('Companies can be approved', 'Kurumlar onaylanabilir'), L('Companies can’t be approved yet', 'Kurumlar henüz onaylanamaz'))}
         ${verdict(r.agents_ready, L('Agents can be activated', 'Görevliler etkinleştirilebilir'), L('Agents can’t be activated yet', 'Görevliler henüz etkinleştirilemez'))}
       </div>
       ${canChange && !fresh ? confirmFirst('/readiness') : ''}
       <h2>${esc(L('What the system checks itself', 'Sistemin kendi kontrol ettikleri'))}</h2>
       <ul class="checks-list">${auto.map((c) => checkRow(c, false)).join('')}</ul>
       <h2>${esc(L('Sign-offs', 'Onaylar'))}</h2>
       <p class="hint">${esc(L('Each reviewer gets a pack to print: the texts or the set-up in force, with versions, digests and the open questions. Record a sign-off only when they have signed the pack for the version shown; a changed text needs a new pack and a new sign-off. Each is written to the audit log with your name.', 'Her inceleyene yazdırılacak bir paket verilir: yürürlükteki metinler ya da kurulum, sürümleri, özetleri ve açık sorularla. Onayı yalnızca paketi gösterilen sürüm için imzaladığında kaydedin; değişen metin yeni paket ve yeni onay ister. Her biri adınızla denetim kaydına işlenir.'))}</p>
       ${
         packs
           ? `<div class="reviewers">${packs.map((pack) => reviewerLane(pack, act)).join('')}</div>`
           : `<ul class="checks-list">${signs.map((c) => checkRow(c, act)).join('')}</ul>`
       }
     </div>`,
  );
}

// ---- The accountant's month ------------------------------------------------------------------------

const PROFILE: Record<string, [string, string]> = {
  individual: ['Individual', 'Gerçek kişi'],
  sole_trader: ['Sole trader', 'Şahıs işletmesi'],
  company: ['Company', 'Şirket'],
};

const classLabel = (taxClass: string | null | undefined, profile: string) =>
  taxClass
    ? L(...(TAX_CLASS[taxClass] ?? [taxClass, taxClass]))
    : L(...(PROFILE[profile] ?? [profile, profile]));

const MISSING: Record<string, [string, string]> = {
  name: ['name', 'ad soyad'],
  tckn: ['national ID number', 'T.C. kimlik no'],
  vkn: ['tax number', 'vergi no'],
  address: ['address', 'adres'],
  document: ['the agent’s document', 'görevlinin belgesi'],
};

export function accountingPage(
  nav: Nav,
  months: { month: string; entries: number; closed: boolean }[],
  m: AccountingMonth | null,
  canChange: boolean,
  noticeText: string | null,
  /** What is owed now, for all months (src/pages-dues.ts); empty when it isn't known. */
  owed = '',
): string {
  const picker =
    months.length === 0
      ? ''
      : `<nav class="tabs">${months
          .map(
            (x) =>
              `<a href="/money/accounting?month=${x.month}"${m?.month === x.month ? ' aria-current="page"' : ''}>${esc(x.month)}${x.closed ? ` ${icon('check')}` : ''}</a>`,
          )
          .join('')}</nav>`;
  if (!m) {
    return layout(
      'Accounting',
      { ...nav, current: 'money' },
      `<div translate="no"><h1>${esc(L('Accounting', 'Muhasebe'))}</h1>
        ${owed}
        <div class="panel empty">${scene('documents')}<p>${esc(L('Nothing has been booked yet. The first month appears here with its first invoice.', 'Henüz kayıt yok. İlk ay, ilk faturayla birlikte burada görünür.'))}</p></div>
        <p><a href="/guide/accounting">${esc(L('What the accountant gets each month', 'Mali müşavir her ay ne alır'))}</a></p></div>`,
    );
  }
  const balanced = m.totals.debit === m.totals.credit;
  const file = (name: string, en: string, tr: string, rows: number) =>
    `<a class="file-link" href="/money/accounting/${m.month}/${name}.csv">${icon('download')}<span><strong>${esc(L(en, tr))}</strong><small>${String(rows)} ${esc(L('rows', 'satır'))} · CSV</small></span></a>`;
  const incomplete =
    m.incomplete.length === 0
      ? ''
      : `<div class="error"><strong>${esc(L('Missing details for a payment document', 'Ödeme belgesi için eksik bilgiler'))}</strong><ul>${m.incomplete
          .map(
            (x) =>
              `<li><a href="/agents/${attr(x.agent_id)}">${esc(x.name ?? x.agent_id)}</a>: ${esc(x.missing.map((k) => L(...(MISSING[k] ?? [k, k]))).join(', '))}</li>`,
          )
          .join('')}</ul></div>`;
  const pct = (bp: number) => `%${(bp / 100).toLocaleString('tr-TR')}`;
  const muhtasar = m.muhtasar;
  const muhtasarTable = !muhtasar
    ? ''
    : `<h2>${esc(L('Withholding return (muhtasar)', 'Muhtasar beyanname'))}</h2>
       <p class="hint">${esc(L(`Withholding on fees credited to agents this month (hesaben ödeme, GVK 94). Declare and pay by ${muhtasar.due}.`, `Bu ay görevlilere alacak yazılan ücretlerin stopajı (hesaben ödeme, GVK 94). Son beyan ve ödeme: ${muhtasar.due}.`))}</p>
       ${
         muhtasar.rows.length === 0
           ? `<p class="panel">${esc(L('Nothing to declare this month.', 'Bu ay beyan edilecek stopaj yok.'))}</p>`
           : `<table><thead><tr><th>${esc(L('Article', 'Bent'))}</th><th>${esc(L('Tax class', 'Vergi sınıfı'))}</th><th class="num">${esc(L('Rate', 'Oran'))}</th><th class="num">${esc(L('Payments', 'Ödeme'))}</th><th class="num">${esc(L('Base', 'Matrah'))}</th><th class="num">${esc(L('Withheld', 'Stopaj'))}</th></tr></thead><tbody>${muhtasar.rows
               .map(
                 (r) =>
                   `<tr><td>${esc(r.basis)}</td><td>${esc(classLabel(r.tax_class || null, ''))}</td><td class="num">${pct(r.rate_bp)}</td><td class="num">${String(r.payouts)}</td><td class="num">${lira(r.gross_kurus)}</td><td class="num">${lira(r.withheld_kurus)}</td></tr>`,
               )
               .join(
                 '',
               )}</tbody><tfoot><tr><th colspan="5">${esc(L('Total', 'Toplam'))}</th><th class="num">${lira(muhtasar.withheld_kurus)}</th></tr></tfoot></table>`
       }`;
  const k = m.kdv;
  const kdvTable = !k
    ? ''
    : `<h2>${esc(L('VAT return inputs', 'KDV beyannamesi için'))}</h2>
       ${k.due ? `<p class="hint">${esc(L(`KDV-1 for this month: declare and pay by ${k.due}. Religious holidays are not in this calendar; check them.`, `Bu ayın KDV-1 beyannamesi: son beyan ve ödeme ${k.due}. Dini bayramlar bu takvimde yok; kontrol edin.`))}</p>` : ''}
       <dl class="facts">
         <dt>${esc(L('Sales base', 'Satış matrahı'))}</dt><dd>${lira(k.sales_base_kurus)}</dd>
         <dt>${esc(L('VAT charged', 'Hesaplanan KDV'))}</dt><dd>${lira(k.sales_kdv_kurus)}</dd>
         <dt>${esc(L('Withheld by buyers (tevkifat)', 'Alıcıların tevkif ettiği KDV'))}</dt><dd>${lira(k.withheld_by_buyers_kurus)}</dd>
         <dt>${esc(L('Sales VAT we owe', 'Ödenecek satış KDV’si'))}</dt><dd>${lira(k.sales_kdv_due_kurus)}</dd>
         <dt>${esc(L('Deductible VAT, agents’ documents (191)', 'İndirilecek KDV, görevli belgeleri (191)'))}</dt><dd>${lira(k.purchase_kdv_kurus)}</dd>
         ${k.payable_kurus === undefined ? '' : `<dt>${esc(L('VAT to pay (this month alone)', 'Ödenecek KDV (yalnız bu ay)'))}</dt><dd>${lira(k.payable_kurus)}</dd>`}
         ${k.carried_forward_kurus ? `<dt>${esc(L('Carried to next month', 'Sonraki aya devreden KDV'))}</dt><dd>${lira(k.carried_forward_kurus)}</dd>` : ''}
       </dl>
       <p class="hint">${esc(L('VAT carried in from earlier months is not included: take it from the last return.', 'Önceki aylardan devreden KDV dahil değildir: son beyannameden alın.'))}</p>`;
  const waiting =
    !m.documents_missing || m.documents_missing.length === 0
      ? ''
      : `<div class="error"><strong>${esc(L('Waiting for the agent’s document: these can’t be paid', 'Görevli belgesi bekleniyor: bunlar ödenemez'))}</strong><ul>${m.documents_missing
          .map(
            (x) =>
              `<li><a href="/money/payouts/${attr(x.id)}/document">${esc(x.name ?? x.agent_id)}</a>: ${esc(L(...(DOCUMENT_KIND[x.document_kind] ?? [x.document_kind, x.document_kind])))}, ${lira(x.net_kurus)} · ${day(x.delivered_at)}</li>`,
          )
          .join('')}</ul></div>`;
  return layout(
    'Accounting',
    { ...nav, current: 'money' },
    `${notice(noticeText)}<div translate="no">
       ${crumbs([`<a href="/money">${esc(L('Money', 'Para'))}</a>`, esc(L('Accounting', 'Muhasebe'))])}
       <header class="page-head"><div><h1>${esc(L('Accounting', 'Muhasebe'))} · ${esc(m.month)}</h1>
         <p class="lede">${esc(L('Everything booked in this month, Turkey time, as the accountant enters it. Opening this page is recorded, because it reads ID numbers.', 'Bu ayda (Türkiye saati) kayda geçen her şey, mali müşavirin gireceği biçimde. Bu sayfanın açılması, kimlik numaralarını okuduğu için kaydedilir.'))}</p></div>
         <a class="button secondary" href="/guide/accounting">${icon('guide')}<span>${esc(L('How to use this', 'Nasıl kullanılır'))}</span></a></header>
       ${owed}
       ${owed ? `<h2>${esc(L('Month by month', 'Ay ay kayıtlar'))}</h2>` : ''}
       ${picker}
       ${m.closed ? `<p class="notice">${esc(L('Handed to the accountant on', 'Mali müşavire teslim edildi:'))} ${day(m.closed.at)}</p>` : ''}
       ${incomplete}
       ${waiting}
       ${stats([
         stat({
           label: esc(L('Invoiced, net', 'Faturalanan, matrah')),
           value: lira(m.totals.invoiced_net),
           tone: 'info',
           icon: icon('invoice'),
         }),
         stat({
           label: esc(L('VAT charged', 'Hesaplanan KDV')),
           value: lira(m.totals.invoiced_kdv),
           tone: 'quiet',
           icon: icon('scale'),
         }),
         stat({
           label: esc(L('Received', 'Tahsil edilen')),
           value: lira(m.totals.received),
           tone: 'good',
           icon: icon('money'),
         }),
         stat({
           label: esc(L('Paid to agents, gross', 'Görevlilere ödenen, brüt')),
           value: lira(m.totals.paid_gross),
           tone: 'quiet',
           icon: icon('wallet'),
         }),
         stat({
           label: esc(L('Withheld', 'Kesilen stopaj')),
           value: lira(m.totals.withheld),
           tone: 'wait',
           icon: icon('chart'),
         }),
       ])}
       <p class="${balanced ? 'fact-line' : 'error'}">${icon(balanced ? 'check' : 'alert')}<span>${esc(balanced ? L('The journal balances: debits equal credits.', 'Yevmiye dengede: borç ve alacak toplamları eşit.') : L('The journal doesn’t balance. Tell the developer before sending anything.', 'Yevmiye dengede değil. Bir şey göndermeden önce geliştiriciye haber verin.'))} ${lira(m.totals.debit)}</span></p>
       <h2>${esc(L('Files for the accountant', 'Mali müşavir için dosyalar'))}</h2>
       <div class="files">
         ${file('invoices', 'Sales invoices', 'Satış faturaları', m.invoices.length)}
         ${file('receipts', 'Receipts', 'Tahsilatlar', m.receipts.length)}
         ${file('payouts', 'Payments to agents', 'Görevli ödemeleri', m.payouts.length)}
         ${muhtasar ? file('muhtasar', 'Withholding return', 'Muhtasar', muhtasar.rows.length) : ''}
         ${k ? file('kdv', 'VAT summary', 'KDV özeti', 5) : ''}
         ${file('journal', 'Journal', 'Yevmiye', m.journal.length)}
       </div>
       ${muhtasarTable}
       ${kdvTable}
       <h2>${esc(L('Payments to agents', 'Görevli ödemeleri'))}</h2>
       ${
         m.payouts.length === 0
           ? `<p class="panel">${esc(L('No payment was sent this month.', 'Bu ay gönderilen ödeme yok.'))}</p>`
           : `<table><thead><tr><th>${esc(L('Paid', 'Ödeme'))}</th><th>${esc(L('Name', 'Ad soyad'))}</th><th>${esc(L('Tax class', 'Vergi sınıfı'))}</th><th>${esc(L('Document', 'Belge'))}</th><th class="num">${esc(L('Gross', 'Brüt'))}</th><th class="num">${esc(L('VAT', 'KDV'))}</th><th class="num">${esc(L('Withheld', 'Stopaj'))}</th><th class="num">${esc(L('Net', 'Net'))}</th></tr></thead><tbody>${m.payouts
               .map(
                 (p) =>
                   `<tr><td>${day(p.paid_at)}</td><td><a href="/agents/${attr(p.agent_id)}">${esc(p.name ?? '—')}</a></td><td>${esc(classLabel(p.tax_class, p.tax_profile))}</td><td>${p.document_kind === 'gider_pusulasi' ? `<a href="/money/payouts/${attr(p.id)}/document">${esc(p.document_no ?? L('Gider pusulası', 'Gider pusulası'))}</a>` : esc(p.document_no ?? '—')}</td><td class="num">${lira(p.gross_kurus)}</td><td class="num">${lira(p.kdv_kurus ?? 0)}</td><td class="num">${lira(p.withholding_kurus)}</td><td class="num">${lira(p.net_kurus)}</td></tr>`,
               )
               .join('')}</tbody></table>
              <p class="hint">${esc(L('ID numbers and addresses are in the file, not on this page.', 'Kimlik numaraları ve adresler bu sayfada değil, dosyadadır.'))}</p>`
       }
       ${
         canChange && !m.closed
           ? `<form method="post" action="/money/accounting/${m.month}/close" class="stack"><p class="hint">${esc(L('When the files have gone to the accountant, mark the month. It can be done once the month is over.', 'Dosyalar mali müşavire gidince ayı işaretleyin. Ay bittikten sonra yapılabilir.'))}</p><div><button class="secondary" type="submit">${esc(L('Mark as handed to the accountant', 'Mali müşavire teslim edildi olarak işaretle'))}</button></div></form>`
           : ''
       }
     </div>`,
  );
}

// ---- A payment's tax document ----------------------------------------------------------------------

const tlText = (kurus: number) =>
  `${(kurus / 100).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} TL`;

function docKindLabel(
  kind: string | null | undefined,
  taxClass: string | null | undefined,
): string {
  if (kind === 'gider_pusulasi')
    return L('Gider pusulası (Emanet issues)', 'Gider pusulası (Emanet düzenler)');
  if (kind === 'e_smm') return 'e-SMM';
  if (kind === 'e_fatura') {
    return taxClass === 'company' ? 'e-Fatura' : L('e-Fatura / e-Arşiv', 'e-Fatura / e-Arşiv');
  }
  return '—';
}

/**
 * Dedicated archive of all tax documents (gider pusulası, e-Fatura, e-Arşiv, e-SMM) so staff and
 * accountants can find, print, or email any agent tax document from one place.
 */
export function taxDocumentsPage(
  nav: Nav,
  payouts: PayoutRow[],
  filter: string,
  canChange: boolean,
  fresh: boolean,
  noticeText: string | null = null,
): string {
  const act = canChange && fresh;
  const activePayouts = payouts.filter((p) => p.status !== 'cancelled');
  const gpList = activePayouts.filter((p) => p.document_kind === 'gider_pusulasi');
  const efaturaList = activePayouts.filter((p) => p.document_kind === 'e_fatura');
  const esmmList = activePayouts.filter((p) => p.document_kind === 'e_smm');
  const missingList = activePayouts.filter(
    (p) => (p.document_kind === 'e_fatura' || p.document_kind === 'e_smm') && !p.document_no,
  );
  const shown =
    filter === 'gider_pusulasi'
      ? gpList
      : filter === 'e_fatura'
        ? efaturaList
        : filter === 'e_smm'
          ? esmmList
          : filter === 'missing'
            ? missingList
            : activePayouts;
  const tab = (key: string, label: string, count: number) =>
    `<a class="chip${filter === key ? ' is-active' : ''}" href="${key === 'all' ? '/money/documents' : `/money/documents?kind=${key}`}">${esc(label)} <span>${String(count)}</span></a>`;
  const rows =
    shown.length === 0
      ? `<div class="panel empty">${scene('documents')}<p>${esc(L('No tax documents in this view.', 'Bu görünümde vergi belgesi yok.'))}</p></div>`
      : `<div class="table-wrap"><table><thead><tr><th>${esc(L('Date', 'Tarih'))}</th><th>${esc(L('Agent', 'Görevli'))}</th><th>${esc(L('Tax status', 'Vergi durumu'))}</th><th>${esc(L('Document', 'Belge'))}</th><th>${esc(L('Number', 'Belge no'))}</th><th class="num">${esc(L('Gross', 'Brüt'))}</th><th class="num">${esc(L('VAT', 'KDV'))}</th><th class="num">${esc(L('Withholding', 'Stopaj'))}</th><th class="num">${esc(L('Net', 'Net'))}</th><th></th></tr></thead><tbody>${shown
          .map((p) => {
            const isGp = p.document_kind === 'gider_pusulasi';
            return `<tr>
              <td>${day(p.document_at ?? p.created_at)}</td>
              <td><a href="/agents/${attr(p.agent_id)}">${esc(p.legal_name ?? p.agent_id)}</a></td>
              <td>${esc(classLabel(p.tax_class ?? null, ''))}</td>
              <td><span class="kv-pill">${esc(docKindLabel(p.document_kind, p.tax_class))}</span></td>
              <td>${
                p.document_no
                  ? `<a href="/money/payouts/${attr(p.id)}/document"><code>${esc(p.document_no)}</code></a>${copyBtn(p.document_no)}`
                  : isGp
                    ? `<a href="/money/payouts/${attr(p.id)}/document">${esc(L('Draft (not numbered yet)', 'Taslak (numara verilmedi)'))}</a>`
                    : `<span class="status due">${esc(L('Waiting for agent', 'Görevliden bekleniyor'))}</span>`
              }</td>
              <td class="num">${lira(p.gross_kurus)}</td>
              <td class="num">${lira(p.kdv_kurus ?? 0)}</td>
              <td class="num">${lira(p.withholding_kurus)}</td>
              <td class="num"><strong>${lira(p.net_kurus)}</strong></td>
              <td class="num">${
                isGp && act
                  ? `<form method="post" action="/money/payouts/${attr(p.id)}/gider-pusulasi/send" class="inline"><input type="hidden" name="back" value="archive"><button class="secondary" type="submit">${esc(p.document_no ? L('Email copy', 'E-postayla gönder') : L('Prepare & email', 'Hazırla ve gönder'))}</button></form>`
                  : `<a class="button secondary" href="/money/payouts/${attr(p.id)}/document">${esc(L('Open', 'Aç'))}</a>`
              }</td>
            </tr>`;
          })
          .join('')}</tbody></table></div>`;
  return layout(
    'Tax documents',
    { ...nav, current: 'money' },
    `<div translate="no">
       ${notice(noticeText)}
       ${pageHead({
         above: crumbs([
           `<a href="/money">${esc(L('Money', 'Para'))}</a>`,
           esc(L('Tax documents', 'Vergi belgeleri')),
         ]),
         title: esc(L('Tax documents archive', 'Vergi belgeleri arşivi')),
         lede: esc(
           L(
             'Every gider pusulası Emanet prepares (for non-taxpayers and exempt tradespeople) and every e-Fatura, e-Arşiv or e-SMM submitted by agents is saved here.',
             'Emanet’in düzenlediği tüm gider pusulaları (vergi mükellefi olmayanlar ve esnaf muafiyeti belgeliler) ile görevlilerin ilettiği tüm e-Fatura, e-Arşiv ve e-SMM belgeleri burada saklanır.',
           ),
         ),
         actions: `<a class="button secondary" href="/money/accounting">${icon('chart')}<span>${esc(L('Accounting', 'Muhasebe'))}</span></a>`,
       })}
       ${canChange && !fresh ? confirmFirst('/money/documents') : ''}
       ${stats([
         stat({
           label: esc(L('Gider pusulası', 'Gider pusulası')),
           value: String(gpList.length),
           tone: 'info',
         }),
         stat({
           label: esc(L('e-Fatura / e-Arşiv', 'e-Fatura / e-Arşiv')),
           value: String(efaturaList.length),
           tone: 'good',
         }),
         stat({ label: esc('e-SMM'), value: String(esmmList.length), tone: 'good' }),
         stat({
           label: esc(L('Awaiting agent document', 'Görevli belgesi eksik')),
           value: String(missingList.length),
           tone: missingList.length > 0 ? 'wait' : 'quiet',
         }),
       ])}
       ${card({
         title: esc(L('Saved documents', 'Kayıtlı belgeler')),
         count: String(shown.length),
         flush: true,
         body: `<div class="chip-bar">${tab('all', L('All', 'Tümü'), activePayouts.length)}${tab('gider_pusulasi', 'Gider pusulası', gpList.length)}${tab('e_fatura', 'e-Fatura / e-Arşiv', efaturaList.length)}${tab('e_smm', 'e-SMM', esmmList.length)}${tab('missing', L('Missing', 'Belge eksik'), missingList.length)}</div>${rows}`,
       })}
     </div>`,
  );
}

/**
 * The gider pusulası we issue for a payment to someone not registered for tax (VUK 234), ready to
 * print and have the agent sign; or, for an agent registered for VAT, what their own document must
 * show. In Turkish only: it is a tax document.
 */
export function payoutDocumentPage(
  nav: Nav,
  d: PayoutDocument,
  canChange = false,
  fresh = false,
  noticeText: string | null = null,
): string {
  const act = canChange && fresh;
  const ours = d.document_kind === 'gider_pusulasi';
  const issuer = d.issuer;
  const rate = `%${(d.withholding_bp / 100).toLocaleString('tr-TR')}`;
  const agentDocTitle =
    d.document_kind === 'e_smm'
      ? 'Görevlinin e-Serbest Meslek Makbuzu (e-SMM)'
      : d.tax_class === 'company'
        ? 'Görevlinin e-Faturası'
        : 'Görevlinin e-Fatura / e-Arşiv Faturası';
  const rows = `<table class="doc-lines"><thead><tr><th>İşin mahiyeti</th><th class="num">Tutar</th></tr></thead><tbody>
      <tr><td>Araç yeri tespiti ve bildirim hizmeti${d.plate ? ` (plaka ${esc(d.plate)})` : ''}, teslim ${day(d.delivered_at)}</td><td class="num">${tlText(d.gross_kurus)}</td></tr>
      ${d.kdv_kurus > 0 ? `<tr><td>KDV</td><td class="num">${tlText(d.kdv_kurus)}</td></tr>` : ''}
      ${d.withholding_kurus > 0 ? `<tr><td>Gelir vergisi stopajı (${esc(rate)}${d.withholding_basis ? `, ${esc(d.withholding_basis)}` : ''})</td><td class="num">− ${tlText(d.withholding_kurus)}</td></tr>` : ''}
    </tbody><tfoot><tr><th>Ödenecek net tutar</th><th class="num">${tlText(d.net_kurus)}</th></tr></tfoot></table>`;
  const gpActions = `<div class="actions no-print">
    <button type="button" data-print>Yazdır / PDF kaydet</button>
    ${
      act
        ? `<form method="post" action="/money/payouts/${attr(d.id)}/gider-pusulasi/send" class="inline">
             <button class="secondary" type="submit">${esc(d.document_no ? 'Gider pusulasını görevliye e-postayla gönder' : 'Gider pusulasını hazırla ve görevliye e-postayla gönder')}</button>
           </form>`
        : canChange
          ? confirmFirst(`/money/payouts/${d.id}/document`)
          : ''
    }
  </div>`;
  const body = ours
    ? `<article class="print-doc" lang="tr">
        <header><h1>GİDER PUSULASI</h1>
          <p><strong>No:</strong> ${esc(d.document_no ?? 'Hazırlandığında veya ödeme günü verilir')} · <strong>Tarih:</strong> ${d.document_at ? day(d.document_at) : '—'}</p></header>
        ${d.document_no ? '' : `<p class="hint no-print">Taslak: numara ve tarih, “Hazırla ve e-postayla gönder” düğmesine basıldığında veya ödeme gönderildi olarak işaretlendiğinde otomatik atanır ve görevliye e-postayla iletilir.</p>`}
        <div class="doc-parties">
          <section><h2>Düzenleyen (hizmeti alan)</h2>
            ${issuer ? `<p>${esc(issuer.name)}<br>${esc(issuer.address)}<br>${esc(issuer.taxOffice)} V.D. · VKN ${esc(issuer.vkn)}</p>` : '<p class="error">Şirket bilgilerimiz Ayarlar’da girilmemiş.</p>'}</section>
          <section><h2>İşi yapan</h2>
            <p>${esc(d.agent.name ?? '—')}<br>T.C. kimlik no: ${esc(d.agent.tckn ?? '— (eksik)')}<br>${esc(d.agent.address ?? 'Adres eksik')}</p></section>
        </div>
        ${rows}
        <p class="hint">Vergi Usul Kanunu’nun 234. maddesi uyarınca, ${d.tax_class === 'esnaf_exempt' ? 'esnaf muafiyeti belgesi bulunan kişiden' : 'vergi mükellefi olmayan kişiden'} alınan hizmet için düzenlenmiştir. Kesilen stopaj, ${esc(d.delivered_at ? new Date((d.delivered_at + 3 * 3600) * 1000).toISOString().slice(0, 7) : '')} dönemi muhtasar beyannamesiyle beyan edilir.</p>
        <div class="doc-signatures"><div><span>Düzenleyen</span><span>Ad soyad, imza</span></div><div><span>İşi yapan</span><span>${esc(d.agent.name ?? '')}, imza</span></div></div>
      </article>
      ${gpActions}`
    : `<article class="print-doc" lang="tr">
        <header><h1>${esc(agentDocTitle)}</h1>
          <p><strong>No:</strong> ${esc(d.document_no ?? 'Henüz girilmedi')}${d.document_at ? ` · <strong>Tarih:</strong> ${day(d.document_at)}` : ''}</p></header>
        <p>Görevli belgeyi aşağıdaki alıcı adına düzenler; belgede aşağıdaki tutarlar görünmelidir. Belge numarası girilmeden ödeme talimatı verilemez.</p>
        <div class="doc-parties">
          <section><h2>Alıcı</h2>${issuer ? `<p>${esc(issuer.name)}<br>${esc(issuer.address)}<br>${esc(issuer.taxOffice)} V.D. · VKN ${esc(issuer.vkn)}</p>` : '<p class="error">Şirket bilgilerimiz Ayarlar’da girilmemiş.</p>'}</section>
          <section><h2>Düzenleyen</h2><p>${esc(d.agent.name ?? '—')}<br>VKN ${esc(d.agent.vkn ?? '— (eksik)')}</p></section>
        </div>
        ${rows}
      </article>`;
  return layout(
    'Payout document',
    { ...nav, current: 'money' },
    `<div translate="no">${notice(noticeText)}${crumbs([`<a href="/money">${esc(L('Money', 'Para'))}</a>`, `<a href="/money/documents">${esc(L('Tax documents', 'Vergi belgeleri'))}</a>`, esc(L('Payout document', 'Ödeme belgesi'))])}${body}</div>`,
  );
}

// ---- The lawyer's and the accountant's packs -------------------------------------------------------

const REVIEWER: Record<ReviewPack['reviewer'], [string, string]> = {
  lawyer: ['The lawyer', 'Avukat'],
  accountant: ['The accountant', 'Mali müşavir'],
};

const SIGNOFF_TITLE: Record<string, [string, string]> = {
  legal_service_agreement: ['Service agreement', 'Hizmet sözleşmesi'],
  legal_agent_agreement: [
    'Agent agreement, notice and consent',
    'Görevli sözleşmesi, aydınlatma ve rıza',
  ],
  legal_privacy: ['Privacy arrangements', 'Kişisel veri düzeni'],
  accounting_setup: ['How money is booked and taxed', 'Paranın kaydı ve vergilendirilmesi'],
};

/** Where a reviewer stands, from what the system knows: drafts left, sign-offs recorded. */
function reviewerState(pack: ReviewPack): { done: boolean; drafts: number; text: string } {
  const drafts = pack.documents.filter((d) => !d.final).length;
  const open = pack.signoffs.filter((s) => !s.ok).length;
  if (open === 0) {
    return {
      done: true,
      drafts,
      text: L(
        'Signed off for the versions in force. Nothing to do.',
        'Yürürlükteki sürümler için onaylandı. Yapılacak bir şey yok.',
      ),
    };
  }
  if (drafts > 0) {
    return {
      done: false,
      drafts,
      text: L(
        `${String(drafts)} text(s) still marked as draft. Send the pack, collect the changes, have the texts published as final, then print the pack again for the signature.`,
        `${String(drafts)} metin hâlâ taslak. Paketi gönderin, düzeltmeleri toplayın, metinleri son hâliyle yayımlatın, imza için paketi yeniden yazdırın.`,
      ),
    };
  }
  return {
    done: false,
    drafts,
    text: L(
      `Send the pack, get it signed, then record ${String(open)} sign-off(s) here.`,
      `Paketi gönderin, imzalatın, sonra ${String(open)} onayı burada kaydedin.`,
    ),
  };
}

/**
 * One reviewer's lane on the Readiness page, as a line of steps like an applicant's: who acts at
 * each step, what they look at, and the sign-offs it ends with. Only what the system can see is
 * marked done (final texts, recorded sign-offs); the reading itself is shown as open work.
 */
export function reviewerLane(pack: ReviewPack, act: boolean): string {
  const state = reviewerState(pack);
  const reviewer = L(...REVIEWER[pack.reviewer]);
  const stateOf = (key: string): 'done' | 'now' | 'todo' => {
    if (state.done) return 'done';
    if (key === 'final') return state.drafts === 0 ? 'done' : 'now';
    if (key === 'record') return state.drafts === 0 ? 'now' : 'todo';
    return 'now';
  };
  const ownerOf = (key: string) =>
    key === 'send' || key === 'record'
      ? L('You', 'Siz')
      : key === 'final'
        ? L('The developer', 'Geliştirici')
        : reviewer;
  const steps = pack.steps
    .map((st) => {
      const s = stateOf(st.key);
      const owner = ownerOf(st.key);
      return `<li class="${s}"${s === 'now' ? ' aria-current="step"' : ''}>
          <div class="journey-head"><h3>${esc(L(st.title.en, st.title.tr))}</h3><span class="journey-owner${owner === L('You', 'Siz') ? ' yours' : ''}">${esc(owner)}</span></div>
          <div class="journey-body"><p>${esc(L(st.what.en, st.what.tr))}${st.href ? ` <a href="${attr(st.href)}">${esc(L('Open', 'Aç'))}</a>` : ''}</p>${
            st.key === 'send'
              ? `<p><a class="button secondary" href="/readiness/pack/${pack.reviewer}">${icon('download')}<span>${esc(L('Open the pack to print', 'Paketi yazdırmak için aç'))}</span></a></p>`
              : st.key === 'record'
                ? `<ul class="checks-list">${pack.signoffs.map((c) => checkRow(c, act)).join('')}</ul>`
                : ''
          }</div>
        </li>`;
    })
    .join('');
  return `<section class="journey-panel reviewer" id="${pack.reviewer}">
      <h2>${esc(reviewer)}</h2>
      <p class="journey-turn ${state.done ? 'theirs' : 'yours'}">${icon(state.done ? 'check' : 'arrow')}<span>${esc(state.text)}</span></p>
      <ol class="journey">${steps}</ol>
    </section>`;
}

/** The pack itself, to print or save as PDF and have signed: in Turkish, the binding language. */
export function reviewPackPage(nav: Nav, pack: ReviewPack, at: number): string {
  const who = L(...REVIEWER[pack.reviewer]);
  const pct = (bp: number) => `%${(bp / 100).toLocaleString('tr-TR')}`;
  const docs = pack.documents
    .map(
      (d) => `<section class="pack-doc">
        <h2>${esc(d.title.tr)}</h2>
        <p class="pack-meta">Sürüm <code>${esc(d.version)}</code> · SHA-256 <code>${esc(d.sha256)}</code>${d.final ? '' : ' · <strong>TASLAK</strong>'}</p>
        ${d.sections.map((sec) => `<h3>${esc(sec.title)}</h3>${sec.paragraphs.map((p) => `<p>${esc(p)}</p>`).join('')}`).join('')}
      </section>`,
    )
    .join('');
  const facts =
    pack.facts.length === 0
      ? ''
      : `<section><h2>Kurulum</h2><dl class="facts">${pack.facts.map((f) => `<dt>${esc(f.label.tr)}</dt><dd>${esc(f.value)}</dd>`).join('')}</dl></section>`;
  const company = pack.provider
    ? `<section><h2>Şirket bilgileri</h2><dl class="facts"><dt>Unvan</dt><dd>${esc(pack.provider.name)}</dd><dt>Adres</dt><dd>${esc(pack.provider.address)}</dd><dt>Vergi dairesi</dt><dd>${esc(pack.provider.taxOffice)}</dd><dt>VKN</dt><dd>${esc(pack.provider.vkn)}</dd><dt>MERSİS</dt><dd>${esc(pack.provider.mersis)}</dd></dl></section>`
    : `<section><h2>Şirket bilgileri</h2><p class="error">Henüz girilmedi (Ayarlar).</p></section>`;
  const classes =
    pack.tax_classes.length === 0
      ? ''
      : `<section><h2>Görevli ödemeleri: vergi sınıfları</h2><table><thead><tr><th>Sınıf</th><th>Belge</th><th>KDV</th><th>Stopaj bendi</th><th class="num">Oran</th></tr></thead><tbody>${pack.tax_classes
          .map(
            (t) =>
              `<tr><td>${esc((TAX_CLASS[t.class] ?? [t.class, t.class])[1])}</td><td>${esc((DOCUMENT_KIND[t.document] ?? [t.document, t.document])[1])}</td><td>${t.kdv ? 'Eklenir' : 'Yok'}</td><td>${esc(t.basis ?? '—')}</td><td class="num">${pct(t.rate_bp)}</td></tr>`,
          )
          .join('')}</tbody></table></section>`;
  const partners =
    pack.reviewer !== 'accountant'
      ? ''
      : `<section><h2>Kurumlar ve KDV tevkifatı</h2>${
          pack.partners.length === 0
            ? '<p>Henüz kurum yok.</p>'
            : `<table><thead><tr><th>Kurum</th><th>Tür</th><th class="num">Tevkifat</th></tr></thead><tbody>${pack.partners
                .map(
                  (p) =>
                    `<tr><td>${esc(p.legal_name)}</td><td>${esc(p.kind)}</td><td class="num">${p.kdv_withholding_tenths ? `${String(p.kdv_withholding_tenths)}/10` : 'Yok'}</td></tr>`,
                )
                .join('')}</tbody></table>`
        }</section>`;
  const journal =
    pack.reviewer !== 'accountant'
      ? ''
      : `<section><h2>Yevmiye kayıtları</h2><table><thead><tr><th>Olay</th><th>Kayıt</th></tr></thead><tbody>
          <tr><td>Teslim onaylandı</td><td>740 ücret / 320.görevli ücret − stopaj / 360 stopaj</td></tr>
          <tr><td>Görevli belgesi girildi</td><td>191 KDV / 320.görevli KDV</td></tr>
          <tr><td>Fatura kesildi</td><td>120.kurum toplam / 600 matrah / 391 KDV − tevkifat</td></tr>
          <tr><td>Kurum ödedi</td><td>102 / 120.kurum</td></tr>
          <tr><td>Görevliye ödendi</td><td>320.görevli / 102</td></tr></tbody></table></section>`;
  const questions = `<section><h2>Açık sorular</h2><p>Her birine yazılı yanıt istenir; yanıtlar metinleri veya ayarları değiştirebilir.</p><ol class="pack-questions">${pack.questions
    .map((q) => `<li><p>${esc(q.tr)}</p><div class="answer-space"></div></li>`)
    .join('')}</ol></section>`;
  const sign = `<section class="pack-sign"><h2>Onay</h2>
      <p>Bu paketteki ${pack.reviewer === 'lawyer' ? 'metinleri, belirtilen sürümleri ve SHA-256 özetleriyle,' : 'muhasebe ve vergi kurgusunu, belirtilen sürüm ve oranlarla,'} inceledim. Açık sorulara yanıtlarım ektedir.</p>
      <ul>${pack.signoffs.map((s) => `<li>☐ ${esc((SIGNOFF_TITLE[s.key] ?? [s.key, s.key])[1])}: sürüm <code>${esc(s.version ?? '')}</code></li>`).join('')}</ul>
      <div class="doc-signatures"><div><span>${esc(pack.reviewer === 'lawyer' ? 'Avukat' : 'Mali müşavir')}</span><span>Ad soyad, sicil no, tarih, imza</span></div></div>
    </section>`;
  return layout(
    'Review pack',
    { ...nav, current: 'readiness' },
    `<div translate="no">${crumbs([`<a href="/readiness">${esc(L('Readiness', 'Hazırlık'))}</a>`, esc(who)])}
      <p class="no-print"><button type="button" data-print>${esc(L('Print or save as PDF', 'Yazdır ya da PDF kaydet'))}</button></p>
      <article class="print-doc pack" lang="tr">
        <header><h1>Emanet: ${esc(pack.reviewer === 'lawyer' ? 'hukuki inceleme paketi' : 'mali inceleme paketi')}</h1>
          <p>Hazırlanma: ${day(at)}. Sürümler değişirse bu paket geçersizdir; Emanet Merkez’den yenisini yazdırın.</p></header>
        <section><h2>Yapılacaklar</h2><ol>${pack.steps.map((st) => `<li><strong>${esc(st.title.tr)}.</strong> ${esc(st.what.tr)}</li>`).join('')}</ol></section>
        ${pack.reviewer === 'accountant' ? company : ''}
        ${facts}${classes}${partners}${journal}${docs}${questions}${sign}
      </article></div>`,
  );
}

// ---- CSV for the accountant ------------------------------------------------------------------------

const cell = (value: string | number | null) => {
  const text = value === null ? '' : String(value);
  // A leading =, +, - or @ would be run as a formula by a spreadsheet: keep it text.
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return /[";\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};
const tl = (kurus: number) => (kurus / 100).toFixed(2).replace('.', ',');
const date = (unix: number | null) =>
  unix === null ? '' : new Date((unix + 3 * 3600) * 1000).toISOString().slice(0, 10);

/** One of the four files, semicolon-separated with a byte-order mark so Excel reads it as UTF-8. */
export function accountingCsv(m: AccountingMonth, name: string): string | null {
  let head: string[];
  let rows: (string | number | null)[][];
  if (name === 'invoices') {
    head = [
      'Fatura No',
      'Tarih',
      'Unvan',
      'VKN',
      'Vergi Dairesi',
      'Matrah',
      'KDV',
      'Tevkifat Orani',
      'Tevkif Edilen KDV',
      'Tevkifat Kodu',
      'Tahsil Edilecek',
      'Durum',
      'Dosya Sayisi',
      'Emanet No',
    ];
    rows = m.invoices.map((i) => [
      i.number,
      date(i.issued_at),
      i.partner,
      i.vkn,
      i.tax_office,
      tl(i.net_kurus),
      tl(i.kdv_kurus),
      i.kdv_withholding_tenths ? `${String(i.kdv_withholding_tenths)}/10` : '',
      tl(i.kdv_withheld_kurus ?? 0),
      i.kdv_withholding_code ?? '',
      tl(i.total_kurus),
      i.status,
      i.cases,
      i.id,
    ]);
  } else if (name === 'receipts') {
    head = ['Valor Tarihi', 'Unvan', 'Tutar', 'Banka Referansi', 'Fatura No', 'Emanet No'];
    rows = m.receipts.map((r) => [
      r.value_date,
      r.partner,
      tl(r.amount_kurus),
      r.bank_ref,
      r.invoice_number,
      r.id,
    ]);
  } else if (name === 'payouts') {
    head = [
      'Odeme Tarihi',
      'Teslim Tarihi',
      'Ad Soyad',
      'TCKN',
      'VKN',
      'Adres',
      'Vergi Durumu',
      'Vergi Sinifi',
      'Belge Turu',
      'Belge No',
      'Belge Tarihi',
      'Brut',
      'KDV',
      'Stopaj Orani',
      'Stopaj Bendi',
      'Stopaj',
      'Net',
      'IBAN',
      'Banka Referansi',
      'Emanet No',
    ];
    rows = m.payouts.map((p) => [
      date(p.paid_at),
      date(p.delivered_at ?? null),
      p.name,
      p.tckn,
      p.vkn,
      p.address,
      p.tax_profile,
      p.tax_class ?? '',
      p.document_kind ?? '',
      p.document_no ?? '',
      date(p.document_at ?? null),
      tl(p.gross_kurus),
      tl(p.kdv_kurus ?? 0),
      p.withholding_bp === undefined ? '' : (p.withholding_bp / 100).toFixed(2).replace('.', ','),
      p.withholding_basis ?? '',
      tl(p.withholding_kurus),
      tl(p.net_kurus),
      p.iban,
      p.bank_ref,
      p.id,
    ]);
  } else if (name === 'muhtasar' && m.muhtasar) {
    head = ['Donem', 'Son Gun', 'Bent', 'Vergi Sinifi', 'Oran', 'Odeme Sayisi', 'Matrah', 'Stopaj'];
    const due = m.muhtasar.due;
    rows = m.muhtasar.rows.map((r) => [
      m.month,
      due,
      r.basis,
      r.tax_class,
      (r.rate_bp / 100).toFixed(2).replace('.', ','),
      r.payouts,
      tl(r.gross_kurus),
      tl(r.withheld_kurus),
    ]);
  } else if (name === 'kdv' && m.kdv) {
    head = ['Donem', 'Kalem', 'Tutar'];
    const k = m.kdv;
    rows = [
      [m.month, 'Satis matrahi', tl(k.sales_base_kurus)],
      [m.month, 'Hesaplanan KDV', tl(k.sales_kdv_kurus)],
      [m.month, 'Alicilarin tevkif ettigi KDV', tl(k.withheld_by_buyers_kurus)],
      [m.month, 'Odenecek satis KDV', tl(k.sales_kdv_due_kurus)],
      [m.month, 'Indirilecek KDV (gorevli belgeleri, 191)', tl(k.purchase_kdv_kurus)],
      ...(k.payable_kurus === undefined
        ? []
        : [
            [m.month, 'Odenecek KDV (yalniz bu ay)', tl(k.payable_kurus)],
            [m.month, 'Sonraki aya devreden KDV (yalniz bu ay)', tl(k.carried_forward_kurus ?? 0)],
          ]),
      ...(k.due ? [[m.month, 'Son beyan ve odeme', k.due]] : []),
    ];
  } else if (name === 'journal') {
    head = [
      'Tarih',
      'Kayit No',
      'Tur',
      'Aciklama',
      'Belge',
      'Hesap Kodu',
      'Hesap Adi',
      'Borc',
      'Alacak',
    ];
    rows = m.journal.map((j) => [
      date(j.occurred_at),
      j.entry_id,
      j.kind,
      j.memo,
      j.ref_id,
      j.account_code,
      j.account_name,
      tl(j.debit_kurus),
      tl(j.credit_kurus),
    ]);
  } else {
    return null;
  }
  return `\uFEFF${[head, ...rows].map((row) => row.map(cell).join(';')).join('\r\n')}\r\n`;
}

// ---- Search ----------------------------------------------------------------------------------------

export function searchPage(
  nav: Nav,
  q: string,
  agents: AgentRow[],
  partners: PartnerRow[],
  vehicles: VehicleRow[] = [],
): string {
  const none =
    q.length >= 2 && agents.length === 0 && partners.length === 0 && vehicles.length === 0;
  return layout(
    'Search',
    nav,
    `<div translate="no"><h1>${esc(L('Search', 'Ara'))}</h1>
       <form method="get" action="/search" class="inline"><label>${esc(L('A name, a phone, an email, a tax number, a plate', 'Ad, telefon, e-posta, vergi numarası, plaka'))} <input name="q" value="${attr(q)}" minlength="2" required autofocus></label><button type="submit">${esc(L('Search', 'Ara'))}</button></form>
       ${none ? `<div class="panel empty">${scene('inbox')}<p>${esc(L('Nothing found among agents and partners.', 'Görevliler ve kurumlar arasında sonuç yok.'))}</p></div>` : ''}
       ${
         vehicles.length > 0
           ? `<h2>${esc(L('Vehicles', 'Araçlar'))}</h2><ul class="results">${vehicles.map((v) => `<li><a href="/vehicles/${attr(v.id)}">${icon('car')}<strong>${esc(v.plate ?? '—')}</strong><span>${esc(`${v.make} ${v.model}`)}</span></a></li>`).join('')}</ul>`
           : ''
       }
       ${
         partners.length > 0
           ? `<h2>${esc(L('Partners', 'Kurumlar'))}</h2><ul class="results">${partners.map((p) => `<li><a href="/partners/${attr(p.id)}">${icon('partners')}<strong>${esc(p.legal_name)}</strong><span>${esc(p.vkn ?? '')}</span></a></li>`).join('')}</ul>`
           : ''
       }
       ${
         agents.length > 0
           ? `<h2>${esc(L('Agents', 'Saha görevlileri'))}</h2><ul class="results">${agents.map((a) => `<li><a href="/agents/${attr(a.user_id)}">${icon('agents')}<strong>${esc(a.legal_name ?? '—')}</strong><span>${esc([a.city, a.phone, a.email].filter(Boolean).join(' · '))}</span></a></li>`).join('')}</ul>`
           : ''
       }
       ${q.length >= 2 ? `<p class="hint">${esc(L('Looking for a person’s data?', 'Bir kişinin verisini mi arıyorsunuz?'))} <a href="/privacy?q=${encodeURIComponent(q)}">${esc(L('Search the records on the Privacy page (recorded)', 'Gizlilik sayfasında kayıtlarda arayın (kaydedilir)'))}</a></p>` : ''}
     </div>`,
  );
}

// ---- Activation ------------------------------------------------------------------------------------

const ACTIVATION_TEXT: Record<string, [string, string]> = {
  application: [
    'The application is complete: rules accepted, name, phone, IBAN, ID number, verified email.',
    'Başvuru tam: kurallar onaylandı; ad, telefon, IBAN, kimlik numarası ve doğrulanmış e-posta var.',
  ],
  documents: [
    'Both e-Devlet documents are verified and clear.',
    'İki e-Devlet belgesi de doğrulandı ve temiz çıktı.',
  ],
  requests: ['Every request to the agent is settled.', 'Görevliden istenenlerin hepsi sonuçlandı.'],
  signoffs: [
    'The sign-offs on the Readiness page are recorded.',
    'Hazırlık sayfasındaki onaylar kaydedildi.',
  ],
  video_call: [
    'A video call passed (advised, doesn’t block).',
    'Görüntülü görüşme başarılı (önerilir, engellemez).',
  ],
  iban: [
    'The IBAN is verified (needed before the first payout, doesn’t block).',
    'IBAN doğrulandı (ilk ödemeden önce gerekir, engellemez).',
  ],
};

/** For an application in the identity check: what is done, what is missing, and the way to finish. */
export function activationPanel(agent: AgentRow, list: ActivationChecklist, act: boolean): string {
  const l = L('en', 'tr') as 'en' | 'tr';
  const index = l === 'en' ? 0 : 1;
  const rows = list.items
    .map((item) => {
      const text = ACTIVATION_TEXT[item.key]?.[index] ?? item.key;
      const mark = item.ok ? 'check' : item.blocking ? 'alert' : 'scale';
      const extra =
        item.key === 'requests' && typeof item.detail === 'number' && item.detail > 0
          ? ` ${esc(`(${String(item.detail)})`)} <a href="#requests">${esc(L('See them', 'Göster'))}</a>`
          : item.key === 'signoffs' && Array.isArray(item.detail) && item.detail.length > 0
            ? ` <a href="/readiness">${esc(L('Open Readiness', 'Hazırlığı aç'))}</a>: ${esc(
                item.detail.map((key) => CHECK_TEXT[key]?.[l][0] ?? key).join(', '),
              )}`
            : '';
      return `<li class="${item.ok ? 'fact-line' : item.blocking ? 'error' : 'hint'}">${icon(mark)}<span>${esc(text)}${extra}</span></li>`;
    })
    .join('');
  const open = list.items.some((item) => item.key === 'signoffs' && !item.ok);
  const finish = list.ready
    ? act
      ? `<form method="post" action="/agents/${agent.user_id}/status" class="stack">
           <input type="hidden" name="status" value="active">
           <label>${esc(L('Reason', 'Gerekçe'))} <input name="reason" required maxlength="200" value="${esc(L('video call, ID matched', 'görüntülü görüşme, kimlik eşleşti'))}"></label>
           <div><button type="submit">${esc(L('Make the agent active', 'Görevliyi etkinleştir'))}</button></div>
         </form>`
      : ''
    : `<p class="hint">${esc(L('Activation is refused until every point that blocks is met.', 'Engelleyen her madde karşılanana kadar etkinleştirme reddedilir.'))}${
        open
          ? ` ${esc(L('While you are only testing, an owner can switch off “Sign-offs before admitting anyone” in Settings → Operations.', 'Yalnızca deneme yapıyorsanız sahip, Ayarlar → Operasyon altında “Kabulden önce onaylar” ayarını kapatabilir.'))}`
          : ''
      }</p>`;
  return `<div class="panel" translate="no"><h2>${esc(L('Before you activate', 'Etkinleştirmeden önce'))}</h2>
    <ul class="plain">${rows}</ul>${finish}</div>`;
}
