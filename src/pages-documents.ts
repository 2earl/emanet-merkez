/**
 * Tax documents: one line per payment to an agent, with the gider pusulası Emanet issues or the
 * agent's own e-Fatura, e-Arşiv or e-SMM. The words are written in both languages here (L), and
 * those blocks are marked translate="no"; notices from other files stay outside them, so they are
 * translated. Opening a gider pusulası reads the agent's ID number and is recorded, so nothing on
 * this page previews or preloads one.
 */
import type { PayoutRow } from './core';
import { card, pageHead, stat, stats, tabs } from './dash';
import { icon, scene } from './icons';
import { currentLocale } from './i18n';
import { TAX_CLASS } from './tax-labels';
import {
  L,
  attr,
  confirmFirst,
  copyBtn,
  crumbs,
  day,
  error,
  esc,
  layout,
  lira,
  notice,
  type Nav,
} from './pages';

const VIEWS = ['all', 'missing', 'draft', 'gider_pusulasi', 'e_fatura', 'e_smm'] as const;
type View = (typeof VIEWS)[number];

/** What the page is narrowed to: a view, words to find, and a month (2026-12) or ''. */
export interface DocumentsFilter {
  kind: View;
  q: string;
  month: string;
}

/** Reads a filter from a query or a form; anything unknown is left out. */
export function documentsFilter(v: Record<string, string | undefined>): DocumentsFilter {
  const month = v.month ?? '';
  return {
    kind: VIEWS.find((view) => view === v.kind) ?? 'all',
    q: (v.q ?? '').trim().slice(0, 80),
    month: /^\d{4}-(0[1-9]|1[0-2])$/.test(month) ? month : '',
  };
}

/** The page's address with a filter, and the notice to show after a change. */
export function documentsPath(f: DocumentsFilter, done?: string): string {
  const query = new URLSearchParams();
  if (f.kind !== 'all') query.set('kind', f.kind);
  if (f.q) query.set('q', f.q);
  if (f.month) query.set('month', f.month);
  if (done) query.set('done', done);
  const text = query.toString();
  return `/money/documents${text ? `?${text}` : ''}`;
}

/** A document that wasn't recorded: what was typed, to correct it. */
export interface DocumentRetry {
  id: string;
  number: string;
  date: string;
}

const PAGE_LIMIT = 500;

const isMissing = (p: PayoutRow) =>
  (p.document_kind === 'e_fatura' || p.document_kind === 'e_smm') && !p.document_no;
const isDraft = (p: PayoutRow) => p.document_kind === 'gider_pusulasi' && !p.document_no;

const inView = (p: PayoutRow, view: View) =>
  view === 'all' ||
  (view === 'missing' ? isMissing(p) : view === 'draft' ? isDraft(p) : p.document_kind === view);

/** The document's own date; until it has one, the day of the delivery it is for. */
const dateOf = (p: PayoutRow) => p.document_at ?? p.created_at;
const monthOf = (p: PayoutRow) => new Date((dateOf(p) + 3 * 3600) * 1000).toISOString().slice(0, 7);

const monthName = (month: string) =>
  new Intl.DateTimeFormat(currentLocale() === 'tr' ? 'tr-TR' : 'en-GB', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${month}-01T00:00:00Z`));

/** Lower case without marks, as the lists in app.js compare: "yilmaz" finds Yılmaz. */
const fold = (text: string) =>
  text.toLocaleLowerCase('tr-TR').replace(/ı/g, 'i').normalize('NFD').replace(/\p{M}/gu, '');

function matches(p: PayoutRow, q: string): boolean {
  if (!q) return true;
  const text = fold([p.legal_name, p.document_no, p.plate].filter(Boolean).join(' '));
  const query = fold(q);
  // A plate is stored without spaces and often typed with them: 35 KL 789.
  const compact = query.replace(/\s+/g, '');
  return (
    query.split(/\s+/).every((word) => text.includes(word)) ||
    (p.plate ? fold(p.plate).includes(compact) : false)
  );
}

/** 35KL789 as it reads on the car: 35 KL 789. */
const plateText = (value: string) => value.replace(/^(\d{2})([A-Z]{1,3})(\d{2,4})$/, '$1 $2 $3');

function kindLabel(p: PayoutRow): string {
  if (p.document_kind === 'gider_pusulasi') return 'Gider pusulası';
  if (p.document_kind === 'e_smm') return 'e-SMM';
  if (p.document_kind === 'e_fatura') {
    return p.tax_class === 'company' ? 'e-Fatura' : 'e-Fatura / e-Arşiv';
  }
  return L('Kind not recorded', 'Türü kayıtlı değil');
}

/** The filter as hidden fields, so a change comes back to the same list. */
const filterFields = (f: DocumentsFilter) =>
  `<input type="hidden" name="back" value="archive"><input type="hidden" name="kind" value="${attr(f.kind)}"><input type="hidden" name="q" value="${attr(f.q)}"><input type="hidden" name="month" value="${attr(f.month)}">`;

function recordForm(p: PayoutRow, f: DocumentsFilter, typed?: DocumentRetry): string {
  return `<form method="post" action="/money/payouts/${attr(p.id)}/document" class="stack">${filterFields(f)}
    <label>${esc(L('Document number', 'Belge numarası'))}<input name="number" required pattern="[A-Za-z0-9]{3}20[0-9]{11}" maxlength="16" placeholder="ABC2026000000001" autocomplete="off" spellcheck="false" value="${attr(typed?.number ?? '')}"></label>
    <p class="hint">${esc(L('16 characters: 3 letters or digits, the year, then 9 digits.', '16 karakter: 3 harf veya rakam, yıl, ardından 9 rakam.'))}</p>
    <label>${esc(L('Document date', 'Belge tarihi'))}<input type="date" name="date" required value="${attr(typed?.date ?? '')}"></label>
    <button type="submit">${esc(L('Record the document', 'Belgeyi kaydet'))}</button>
  </form>`;
}

/** A button that opens a small window over the page (the popover attribute; no script). */
function opener(id: string, label: string, title: string, body: string): string {
  return `<button type="button" class="secondary" popovertarget="${id}">${esc(label)}</button>
    <div popover id="${id}" class="doc-pop" role="dialog" aria-labelledby="${id}-t">
      <h3 id="${id}-t">${esc(title)}</h3>${body}
      <button type="button" class="secondary" popovertarget="${id}" popovertargetaction="hide">${esc(L('Cancel', 'Vazgeç'))}</button>
    </div>`;
}

function rowActions(p: PayoutRow, f: DocumentsFilter, act: boolean): string {
  const name = p.legal_name ?? p.agent_id;
  if (!act) return '';
  const send = (label: string, className: string) =>
    `<form method="post" action="/money/payouts/${attr(p.id)}/gider-pusulasi/send" class="inline">${filterFields(f)}<button${className} type="submit">${esc(label)}</button></form>`;
  if (isMissing(p)) {
    return opener(
      `doc-${attr(p.id)}`,
      L('Enter number', 'Numarayı gir'),
      `${name}: ${kindLabel(p)}`,
      `<p>${esc(L('Copy the number and date from the document the agent sent.', 'Numarayı ve tarihi görevlinin gönderdiği belgeden yazın.'))}</p>${recordForm(p, f)}`,
    );
  }
  if (isDraft(p)) {
    return opener(
      `doc-${attr(p.id)}`,
      L('Give number', 'Numara ver'),
      L(
        'Give this gider pusulası its number now?',
        'Bu gider pusulasına şimdi numara verilsin mi?',
      ),
      `<p>${esc(L(`It gets the next official number and today’s date, which can’t be changed afterwards, and is emailed to ${name}.`, `Sıradaki resmî numara ve bugünün tarihi verilir, sonradan değiştirilemez; belge e-postayla şu kişiye gider: ${name}.`))}</p>
       <p class="hint">${esc(L('If you wait, it is numbered by itself when the payment is marked as sent.', 'Beklerseniz numara, ödeme gönderildi olarak işaretlendiğinde kendiliğinden verilir.'))}</p>
       ${send(L('Number and email', 'Numara ver ve gönder'), '')}`,
    );
  }
  return p.document_kind === 'gider_pusulasi'
    ? send(L('Email copy', 'E-postayla gönder'), ' class="secondary"')
    : '';
}

function row(p: PayoutRow, f: DocumentsFilter, act: boolean): string {
  const number = p.document_no
    ? `<span class="doc-no"><code>${esc(p.document_no)}</code>${copyBtn(p.document_no)}</span>`
    : isMissing(p)
      ? `<span class="status due">${esc(L('Waiting for the agent', 'Görevliden bekleniyor'))}</span>`
      : isDraft(p)
        ? `<span class="status">${esc(L('Draft, no number yet', 'Taslak, numarası yok'))}</span>`
        : '';
  const amount = (label: string, kurus: number, zero = false) =>
    `<td class="num" data-label="${attr(label)}">${zero && kurus === 0 ? '<span class="doc-none">—</span>' : lira(kurus)}</td>`;
  const about = [
    p.tax_class ? esc(L(...(TAX_CLASS[p.tax_class] ?? [p.tax_class, p.tax_class]))) : '',
    p.plate ? `<span class="doc-plate">${esc(plateText(p.plate))}</span>` : '',
  ]
    .filter(Boolean)
    .join(' · ');
  return `<tr>
    <td class="doc-what"><a href="/money/payouts/${attr(p.id)}/document">${esc(kindLabel(p))}</a>${number}</td>
    <td class="doc-who"><a href="/agents/${attr(p.agent_id)}">${esc(p.legal_name ?? p.agent_id)}</a>${about ? `<small>${about}</small>` : ''}</td>
    <td class="doc-when">${day(dateOf(p))}<small>${esc(p.document_at ? L('document date', 'belge tarihi') : L('delivery date', 'teslim tarihi'))}</small></td>
    ${amount(L('Gross', 'Brüt'), p.gross_kurus)}
    ${amount(L('VAT', 'KDV'), p.kdv_kurus ?? 0, true)}
    ${amount(L('Withholding', 'Stopaj'), p.withholding_kurus, true)}
    <td class="num doc-net" data-label="${attr(L('Net', 'Net'))}">${lira(p.net_kurus)}</td>
    <td class="doc-do"><div>${rowActions(p, f, act)}</div></td>
  </tr>`;
}

export function taxDocumentsPage(
  nav: Nav,
  payouts: PayoutRow[],
  filter: DocumentsFilter,
  canChange: boolean,
  fresh: boolean,
  noticeText: string | null = null,
  retry: DocumentRetry | null = null,
  errorText: string | null = null,
): string {
  const act = canChange && fresh;
  const live = payouts.filter((p) => p.status !== 'cancelled');
  const found = live.filter(
    (p) => matches(p, filter.q) && (!filter.month || monthOf(p) === filter.month),
  );
  const shown = found.filter((p) => inView(p, filter.kind));
  const missing = live.filter(isMissing).length;
  const drafts = live.filter(isDraft).length;
  const numbered = live.filter((p) => p.document_no).length;
  const narrowed = filter.q !== '' || filter.month !== '';
  // A month asked for by address stays in the list even when it has nothing.
  const months = [...new Set([...live.map(monthOf), ...(filter.month ? [filter.month] : [])])]
    .sort()
    .reverse();
  const wrong = retry ? live.find((p) => p.id === retry.id) : undefined;

  const viewLabel: Record<View, string> = {
    all: L('All', 'Tümü'),
    missing: L('Waiting for the agent', 'Görevliden beklenen'),
    draft: L('Drafts', 'Taslak'),
    gider_pusulasi: 'Gider pusulası',
    e_fatura: 'e-Fatura / e-Arşiv',
    e_smm: 'e-SMM',
  };
  const viewTabs = tabs(
    'Documents by kind',
    VIEWS.map((view) => ({
      href: attr(documentsPath({ ...filter, kind: view })),
      label: esc(viewLabel[view]),
      count: found.filter((p) => inView(p, view)).length,
      current: filter.kind === view,
    })),
  );
  const clear = documentsPath({ ...filter, q: '', month: '' });
  const tools = `<form method="get" action="/money/documents">
      ${filter.kind === 'all' ? '' : `<input type="hidden" name="kind" value="${filter.kind}">`}
      <label><span class="visually-hidden">${esc(L('Agent, plate or document number', 'Görevli, plaka veya belge no'))}</span><input type="search" name="q" translate="no" value="${attr(filter.q)}" maxlength="80" placeholder="${attr(L('Agent, plate or document number', 'Görevli, plaka veya belge no'))}" autocomplete="off"></label>
      <label><span class="visually-hidden">${esc(L('Month', 'Ay'))}</span><select name="month"><option value="">${esc(L('All months', 'Tüm aylar'))}</option>${months
        .map(
          (m) =>
            `<option value="${m}"${m === filter.month ? ' selected' : ''}>${esc(monthName(m))}</option>`,
        )
        .join('')}</select></label>
      <button class="secondary" type="submit">${esc(L('Filter', 'Süz'))}</button>
      ${narrowed ? `<a href="${attr(clear)}">${esc(L('Clear', 'Temizle'))}</a>` : ''}
    </form>`;
  const emptyText =
    live.length === 0
      ? L(
          'No documents yet. The first one appears here when a delivery is confirmed.',
          'Henüz belge yok. İlk belge, bir teslim onaylandığında burada görünür.',
        )
      : narrowed
        ? L('Nothing matches this search.', 'Bu aramayla eşleşen belge yok.')
        : filter.kind === 'missing'
          ? L('No agent owes a document.', 'Görevlilerden beklenen belge yok.')
          : filter.kind === 'draft'
            ? L(
                'Every gider pusulası has its number.',
                'Tüm gider pusulalarının numarası verilmiş.',
              )
            : L('No documents of this kind yet.', 'Bu türde henüz belge yok.');
  const list =
    shown.length === 0
      ? `<div class="panel empty">${scene('documents')}<p>${esc(emptyText)}</p>${narrowed ? `<p><a href="${attr(clear)}">${esc(L('Clear the search', 'Aramayı temizle'))}</a></p>` : ''}</div>`
      : `<div class="table-wrap"><table class="doc-table"><thead><tr><th>${esc(L('Document', 'Belge'))}</th><th>${esc(L('Agent', 'Görevli'))}</th><th>${esc(L('Date', 'Tarih'))}</th><th class="num">${esc(L('Gross', 'Brüt'))}</th><th class="num">${esc(L('VAT', 'KDV'))}</th><th class="num">${esc(L('Withholding', 'Stopaj'))}</th><th class="num">${esc(L('Net', 'Net'))}</th><th translate="no" aria-label="${attr(L('Actions', 'İşlemler'))}"></th></tr></thead><tbody>${shown.map((p) => row(p, filter, act)).join('')}</tbody></table></div>`;

  return layout(
    'Tax documents',
    { ...nav, current: 'money' },
    `${notice(noticeText)}${error(errorText)}
     <div translate="no">${pageHead({
       above: crumbs([
         `<a href="/money">${esc(L('Money', 'Para'))}</a>`,
         esc(L('Tax documents', 'Vergi belgeleri')),
       ]),
       title: esc(L('Tax documents', 'Vergi belgeleri')),
       lede: esc(
         L(
           'The document behind every payment to an agent. Emanet issues the gider pusulası; agents registered for tax send their own e-Fatura, e-Arşiv or e-SMM.',
           'Görevlilere yapılan her ödemenin belgesi. Gider pusulasını Emanet düzenler; vergi mükellefi görevliler kendi e-Fatura, e-Arşiv veya e-SMM’sini iletir.',
         ),
       ),
       actions: `<a class="button secondary" href="/money/accounting">${icon('chart')}<span>${esc(L('Accounting', 'Muhasebe'))}</span></a>`,
     })}</div>
     ${canChange && !fresh ? confirmFirst(documentsPath(filter)) : ''}
     ${
       retry && wrong
         ? `<section class="panel doc-retry" translate="no"><h2>${esc(`${wrong.legal_name ?? wrong.agent_id}: ${kindLabel(wrong)}`)}</h2>${recordForm(wrong, filter, retry)}</section>`
         : ''
     }
     <div translate="no">${stats([
       stat({
         label: esc(L('Waiting for the agent', 'Görevliden beklenen')),
         value: String(missing),
         note: esc(
           missing > 0
             ? L('Can’t be paid until the number is entered', 'Numara girilmeden ödeme yapılamaz')
             : L('Nothing is missing', 'Eksik belge yok'),
         ),
         tone: missing > 0 ? 'wait' : 'quiet',
         icon: icon('clock'),
         href: '/money/documents?kind=missing',
       }),
       stat({
         label: esc(L('Draft gider pusulası', 'Taslak gider pusulası')),
         value: String(drafts),
         note: esc(L('Numbered when the payment is sent', 'Ödeme gönderilince numara alır')),
         tone: drafts > 0 ? 'info' : 'quiet',
         icon: icon('file'),
         href: '/money/documents?kind=draft',
       }),
       stat({
         label: esc(L('Numbered documents', 'Numarası olan belgeler')),
         value: String(numbered),
         note: esc(L(`of ${String(live.length)} payments`, `${String(live.length)} ödeme içinde`)),
         tone: numbered > 0 ? 'good' : 'quiet',
         icon: icon('check'),
       }),
     ])}
     ${card({
       title: esc(L('Documents', 'Belgeler')),
       count: String(shown.length),
       tools,
       flush: true,
       body: `${viewTabs}${list}`,
       ...(payouts.length >= PAGE_LIMIT
         ? {
             foot: `<span>${esc(L(`Covers the latest ${String(PAGE_LIMIT)} payments. Older ones are in Accounting, month by month.`, `Son ${String(PAGE_LIMIT)} ödemeyi kapsar. Daha eskileri Muhasebe’de, ay ay durur.`))}</span>`,
           }
         : {}),
     })}</div>`,
  );
}
