/**
 * What is owed now, at the top of the accountant's page: taxes with their last days and where to
 * pay them, and agents' fees not sent yet (emanet-core src/dues.ts). Its words are written in both
 * languages here (L); the caller marks the block translate="no".
 */
import type { Dues, TaxDue } from './core';
import { stat, stats } from './dash';
import { icon } from './icons';
import { L, attr, confirmFirst, day, esc, lira, liraInput } from './pages';

const TAX: Record<TaxDue['tax'], [en: string, tr: string]> = {
  withholding: ['Withholding (muhtasar)', 'Stopaj (muhtasar)'],
  vat: ['VAT (KDV-1)', 'KDV (KDV-1)'],
  provisional: ['Provisional corporate tax', 'Kurum geçici vergisi'],
};

const STATUS: Record<TaxDue['status'], [cls: string, en: string, tr: string]> = {
  accruing: ['expired', 'Still adding up', 'Dönem sürüyor'],
  due: ['due', 'To pay', 'Ödenecek'],
  overdue: ['overdue', 'Last day passed', 'Son gün geçti'],
  paid: ['paid', 'Paid', 'Ödendi'],
};

const AGENT_STATE: Record<Dues['agents'][number]['status'], [en: string, tr: string]> = {
  awaiting_receipt: ['Waiting for the partner’s payment', 'Kurumun ödemesi bekleniyor'],
  ready: ['Ready to order', 'Ödeme talimatı verilebilir'],
  approved: ['Approved, to be sent from the bank', 'Onaylandı, bankadan gönderilecek'],
};

/** An ISO day as the page writes dates. */
const isoDay = (iso: string) => day(Date.parse(`${iso}T12:00:00+03:00`) / 1000);

/** '2026-12' → 12/2026, '2026-Q4' → 2026, 4th quarter: as the tax office names a period. */
const periodText = (period: string) => {
  const [year = '', part = ''] = period.split('-');
  return part.startsWith('Q')
    ? L(`Quarter ${part.slice(1)}, ${year}`, `${year} ${part.slice(1)}. çeyrek`)
    : `${part}/${year}`;
};

function breakdown(t: TaxDue): string {
  const parts = [
    ...(t.stamp_kurus > 0
      ? [
          `${L('Tax', 'Vergi')} ${lira(t.tax_kurus)} + ${L('stamp duty', 'damga vergisi')} ${lira(t.stamp_kurus)}`,
        ]
      : []),
    ...(t.carried_in_kurus > 0
      ? [
          `${L('VAT carried in, deducted:', 'Önceki aydan devreden KDV düşüldü:')} ${lira(t.carried_in_kurus)}`,
        ]
      : []),
    ...(t.tax === 'provisional'
      ? [
          L(
            'At most: costs Emanet doesn’t know are not deducted',
            'En fazla bu kadar: Emanet’in bilmediği giderler düşülmedi',
          ),
        ]
      : []),
  ];
  return parts.map((p) => `<small>${p}</small>`).join('');
}

function payForm(t: TaxDue, today: string): string {
  const id = `${t.tax}-${t.period}`;
  return `<details class="due-pay"><summary>${esc(L('Mark as paid', 'Ödendi olarak işaretle'))}</summary>
    <form method="post" action="/money/taxes/paid" class="stack">
      <input type="hidden" name="tax" value="${attr(t.tax)}"><input type="hidden" name="period" value="${attr(t.period)}">
      <label for="amount-${attr(id)}">${esc(L('Amount paid (TL)', 'Ödenen tutar (TL)'))}</label>
      <input id="amount-${attr(id)}" name="amount" required inputmode="decimal" value="${liraInput(t.total_kurus)}">
      <label for="on-${attr(id)}">${esc(L('Paid on', 'Ödeme tarihi'))}</label>
      <input id="on-${attr(id)}" name="paid_on" type="date" required max="${attr(today)}" value="${attr(today)}">
      <label for="ref-${attr(id)}">${esc(L('Receipt or accrual number (optional)', 'Makbuz veya tahakkuk no (isteğe bağlı)'))}</label>
      <input id="ref-${attr(id)}" name="reference" maxlength="100" autocomplete="off">
      <p class="hint">${esc(L('Enter what the return said, if it differs from the estimate.', 'Beyannamedeki tutar tahminden farklıysa onu yazın.'))}</p>
      <div><button type="submit">${esc(L('Save', 'Kaydet'))}</button></div>
    </form></details>`;
}

function taxRow(t: TaxDue, act: boolean, today: string): string {
  const [cls, en, tr] = STATUS[t.status];
  const [taxEn, taxTr] = TAX[t.tax];
  return `<li class="due-row">
    <div class="due-what"><strong>${esc(L(taxEn, taxTr))}</strong><span>${esc(periodText(t.period))} · ${esc(L('tax code', 'vergi kodu'))} ${esc(t.code)}</span></div>
    <div class="due-when"><span class="status ${cls}">${esc(L(en, tr))}</span><span>${esc(L('Last day', 'Son gün'))}: ${isoDay(t.due)}</span></div>
    <div class="due-sum"><strong>≈ ${lira(t.total_kurus)}</strong>${breakdown(t)}</div>
    ${act && (t.status === 'due' || t.status === 'overdue') ? payForm(t, today) : ''}
  </li>`;
}

function paidRow(t: TaxDue, act: boolean): string {
  if (!t.paid) return '';
  const [en, tr] = TAX[t.tax];
  return `<li class="due-row">
    <div class="due-what"><strong>${esc(L(en, tr))}</strong><span>${esc(periodText(t.period))}</span></div>
    <div class="due-when"><span class="status paid">${esc(L('Paid', 'Ödendi'))}</span><span>${isoDay(t.paid.paid_on)}${t.paid.reference ? ` · ${esc(t.paid.reference)}` : ''}</span></div>
    <div class="due-sum"><strong>${lira(t.paid.amount_kurus)}</strong></div>
    ${
      act
        ? `<form method="post" action="/money/taxes/unpaid" class="due-undo"><input type="hidden" name="tax" value="${attr(t.tax)}"><input type="hidden" name="period" value="${attr(t.period)}"><button class="link" type="submit">${esc(L('Not paid after all', 'Ödenmedi, geri al'))}</button></form>`
        : ''
    }
  </li>`;
}

/** `d` is null when the core that is live doesn't know this yet: then nothing shows. */
export function duesPanel(d: Dues | null, canChange: boolean, fresh: boolean, now: number): string {
  if (!d) return '';
  const today = new Date((now + 3 * 3600) * 1000).toISOString().slice(0, 10);
  const act = canChange && fresh;
  const open = d.taxes.filter((t) => t.status !== 'paid');
  const paid = d.taxes.filter((t) => t.status === 'paid').reverse();
  const late = open.filter((t) => t.status === 'overdue');
  const next = open.find((t) => t.status !== 'overdue');
  const nextName = next ? L(...TAX[next.tax]) : '';
  const payer = d.payer;
  return `<section class="dues" aria-labelledby="dues-title">
    <h2 id="dues-title">${esc(L('What is owed now', 'Şu an ödenecekler'))}</h2>
    <p class="hint">${esc(L('All months together, worked out from what is booked in Emanet. An estimate: the return your accountant files decides the amount.', 'Tüm aylar birlikte, Emanet’teki kayıtlardan hesaplanır. Tahmindir: kesin tutarı mali müşavirin verdiği beyanname belirler.'))}</p>
    ${stats([
      stat({
        label: esc(L('To the tax office, about', 'Vergi dairesine, yaklaşık')),
        value: lira(d.totals.tax_office_kurus),
        note: esc(L('Withholding, VAT and stamp duty', 'Stopaj, KDV ve damga vergisi')),
        tone: late.length > 0 ? 'alert' : d.totals.tax_office_kurus > 0 ? 'wait' : 'quiet',
        icon: icon('scale'),
      }),
      stat({
        label: esc(L('Provisional tax, at most', 'Geçici vergi, en fazla')),
        value: lira(d.totals.provisional_kurus),
        note: esc(
          L(
            `Profit booked here × ${String(d.corporate_tax_bp / 100)}%`,
            `Buradaki kâr × %${(d.corporate_tax_bp / 100).toLocaleString('tr-TR')}`,
          ),
        ),
        tone: 'quiet',
        icon: icon('chart'),
      }),
      stat({
        label: esc(L('To agents', 'Görevlilere')),
        value: lira(d.totals.agents_kurus),
        note: esc(L('Fees not sent yet', 'Henüz gönderilmeyen ücretler')),
        tone: d.totals.agents_kurus > 0 ? 'info' : 'quiet',
        icon: icon('wallet'),
      }),
      stat({
        label: esc(L('Next last day', 'Sıradaki son gün')),
        value: next ? isoDay(next.due) : '—',
        note: esc(nextName),
        tone: 'quiet',
        icon: icon('invoice'),
      }),
    ])}
    ${
      late.length > 0
        ? `<p class="error">${esc(L('The last day has passed for a tax that isn’t marked as paid. If it was paid, mark it; if not, late interest is running and isn’t included here.', 'Son günü geçmiş, ödendi olarak işaretlenmemiş vergi var. Ödendiyse işaretleyin; ödenmediyse gecikme zammı işliyor ve bu tutarlara dahil değil.'))}</p>`
        : ''
    }
    <h3>${esc(L('To the tax office', 'Vergi dairesine'))}</h3>
    ${canChange && !fresh && open.some((t) => t.status === 'due' || t.status === 'overdue') ? confirmFirst('/money/accounting') : ''}
    ${
      open.length === 0
        ? `<p class="panel">${esc(L('No tax is owed from what is booked.', 'Kayıtlara göre ödenecek vergi yok.'))}</p>`
        : `<ul class="due-list">${open.map((t) => taxRow(t, act, today)).join('')}</ul>`
    }
    ${paid.length > 0 ? `<details><summary>${esc(L('Paid taxes', 'Ödenen vergiler'))} (${String(paid.length)})</summary><ul class="due-list">${paid.map((t) => paidRow(t, act)).join('')}</ul></details>` : ''}
    <div class="panel due-where"><h3>${esc(L('Where to pay the taxes', 'Vergiler nereye ödenir'))}</h3>
      <dl class="facts">
        <dt>${esc(L('Tax office', 'Vergi dairesi'))}</dt><dd>${
          payer
            ? `${esc(payer.tax_office)} · VKN ${esc(payer.vkn)}<br><small>${esc(payer.name)}</small>`
            : `${esc(L('Not known: the company details are missing.', 'Bilinmiyor: şirket bilgileri girilmemiş.'))} <a href="/settings">${esc(L('Enter them in Settings', 'Ayarlar’da girin'))}</a>`
        }</dd>
        <dt>${esc(L('Online', 'İnternetten'))}</dt><dd><a href="https://dijital.gib.gov.tr" target="_blank" rel="noopener noreferrer">dijital.gib.gov.tr</a>: ${esc(L('sign in, open the debts and choose “Öde”. It takes the bank cards and accounts GİB has agreed with.', 'giriş yapıp borçlardan “Öde”yi seçin. Anlaşmalı bankaların kartı veya hesabıyla ödenir.'))}</dd>
        <dt>${esc(L('At a bank', 'Bankadan'))}</dt><dd>${esc(L('The tax payments menu or a branch of a bank GİB has agreed with. Have the tax number, the tax code and the period above at hand.', 'Anlaşmalı bankanın vergi ödeme menüsü veya şubesi. VKN, yukarıdaki vergi kodu ve dönem elinizde olsun.'))}</dd>
        <dt>${esc(L('In person', 'Şahsen'))}</dt><dd>${esc(L('Any tax office, or PTT.', 'Herhangi bir vergi dairesi veya PTT.'))}</dd>
      </dl>
      <p class="hint">${esc(L('The debt appears there after the accountant files the return. Religious holidays and extensions by GİB can move a last day; they aren’t in this calendar.', 'Borç, mali müşavir beyannameyi verince orada görünür. Dini bayramlar ve GİB’in süre uzatımları son günü değiştirebilir; bu takvimde yoktur.'))}</p>
    </div>
    <h3>${esc(L('To agents', 'Görevlilere'))}</h3>
    ${
      d.agents.length === 0
        ? `<p class="panel">${esc(L('No fee is waiting to be sent.', 'Gönderilmeyi bekleyen ücret yok.'))}</p>`
        : `<ul class="due-list">${d.agents
            .map(
              (a) =>
                `<li class="due-row"><div class="due-what"><strong>${esc(L(...AGENT_STATE[a.status]))}</strong><span>${esc(L(`${String(a.payouts)} payouts`, `${String(a.payouts)} ödeme`))}${a.documents_missing > 0 ? ` · ${esc(L(`${String(a.documents_missing)} without the agent’s document`, `${String(a.documents_missing)} tanesinde görevlinin belgesi eksik`))}` : ''}</span></div><div class="due-sum"><strong>${lira(a.net_kurus)}</strong></div></li>`,
            )
            .join(
              '',
            )}</ul><p class="hint">${esc(L('Paid by bank transfer to each agent’s checked IBAN.', 'Her görevlinin doğrulanmış IBAN’ına havaleyle ödenir.'))} <a href="/money">${esc(L('Open the payouts', 'Ödemeleri aç'))}</a></p>`
    }
    <details><summary>${esc(L('What these amounts leave out', 'Bu tutarlara dahil olmayanlar'))}</summary><ul>
      <li>${esc(L('Costs booked outside Emanet (rent, software, the accountant) and their VAT. With them, VAT and provisional tax come out lower.', 'Emanet dışında kaydedilen giderler (kira, yazılım, mali müşavir) ve KDV’leri. Bunlarla KDV ve geçici vergi daha düşük çıkar.'))}</li>
      <li>${esc(L('Social security premiums and staff pay.', 'SGK primleri ve personel ücretleri.'))}</li>
      <li>${esc(L('Stamp duty on contracts, and on the provisional tax return.', 'Sözleşmelerin ve geçici vergi beyannamesinin damga vergisi.'))}</li>
      <li>${esc(L('Late interest and penalties.', 'Gecikme zammı ve cezalar.'))}</li>
    </ul></details>
  </section>`;
}
