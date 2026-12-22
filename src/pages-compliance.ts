/**
 * Privacy → the records KVKK asks a controller to keep and show: the processing inventory, the
 * register of destruction and the register of breaches. Bilingual chrome (L); the inventory's own
 * text is Turkish, as the VERBİS entry and the policy it feeds are.
 */
import type { Breach, DestructionRegister, InventoryEntry, Provider } from './core';
import { dateText, dateTimeText } from './dates';
import { card, pageHead } from './dash';
import { icon } from './icons';
import { L, attr, crumbs, data, error, esc, layout, notice, type Nav } from './pages';

const HOUR = 3600;
const BOARD_HOURS = 72;

const head = (title: string, lede: string, actions = '') =>
  `<div translate="no">${pageHead({
    above: crumbs([`<a href="/privacy">Privacy</a>`, esc(title)]),
    title: esc(title),
    lede: esc(lede),
    ...(actions ? { actions } : {}),
  })}</div>`;

const list = (items: string[]) =>
  items.length
    ? `<ul class="plain-list">${items.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>`
    : '—';

// ---- Inventory -------------------------------------------------------------------------------------

export function inventoryPage(
  nav: Nav,
  inv: { entries: InventoryEntry[]; measures: string[] },
): string {
  const title = L('Processing inventory', 'Kişisel veri işleme envanteri');
  const cards = inv.entries
    .map(
      (e) => `<section class="card inventory-entry" id="${attr(e.id)}" lang="tr" translate="no">
        <div class="card-head"><h2>${esc(e.activity)}</h2>${
          e.role === 'veri_isleyen'
            ? `<span class="status pending">${esc(L('Processor (creditor is controller)', 'Veri işleyen (sorumlu: alacaklı)'))}</span>`
            : `<span class="status active">${esc(L('Controller', 'Veri sorumlusu'))}</span>`
        }</div>
        <div class="card-body"><dl class="facts">
          <dt>İlgili kişiler</dt><dd>${list(e.subjects)}</dd>
          <dt>Veri kategorileri</dt><dd>${list(e.categories)}</dd>
          ${e.special ? `<dt>Özel nitelikli</dt><dd>${esc(e.special)}</dd>` : ''}
          <dt>Amaçlar</dt><dd>${list(e.purposes)}</dd>
          <dt>Hukuki sebep</dt><dd>${list(e.grounds)}${
            e.open.length
              ? `<p class="hint">${esc(L('To confirm with the lawyer: legal pack', 'Avukatla netleşecek: hukuk paketi'))} ${esc(e.open.join(', '))}</p>`
              : ''
          }</dd>
          <dt>Alıcılar</dt><dd>${list(e.recipients)}</dd>
          <dt>Yurt dışına aktarım</dt><dd>${esc(e.abroad)}</dd>
          <dt>Saklama süresi</dt><dd>${esc(e.retention)}</dd>
          <dt>İmha yöntemi</dt><dd>${esc(e.destruction)}</dd>
        </dl></div></section>`,
    )
    .join('');
  return layout(
    title,
    { ...nav, current: 'privacy' },
    `${head(
      title,
      L(
        'What Emanet processes, about whom, why, on which ground, who receives it and how long it is kept: the base for the VERBİS entry and the retention and destruction policy. Periods are read from Settings → Privacy. A draft from the product as built: grounds with a question number wait for the lawyer.',
        'Emanet’in kimin hangi verisini, neden, hangi hukuki sebeple işlediği, kime aktardığı ve ne kadar sakladığı: VERBİS kaydının ve saklama ve imha politikasının temeli. Süreler Ayarlar → Gizlilik’ten okunur. Ürünün bugünkü hâlinden çıkarılmış bir taslaktır; soru numarası olan hukuki sebepler avukatı bekliyor.',
      ),
      `<a class="button secondary" href="/privacy/inventory.csv">${icon('download')}<span>${esc(L('Download (CSV)', 'İndir (CSV)'))}</span></a>`,
    )}
     ${cards}
     <section class="card" lang="tr" translate="no"><div class="card-head"><h2>Teknik ve idari tedbirler (m.12)</h2></div>
       <div class="card-body">${list(inv.measures)}</div></section>`,
  );
}

const cell = (value: string | number | null) => {
  const text = value === null ? '' : String(value);
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return /[";\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};
const csv = (head: string[], rows: (string | number | null)[][]) =>
  `\uFEFF${[head, ...rows].map((r) => r.map(cell).join(';')).join('\r\n')}\r\n`;

/** The inventory as a spreadsheet, one row per activity, in VERBİS's terms. */
export function inventoryCsv(inv: { entries: InventoryEntry[] }): string {
  return csv(
    [
      'Faaliyet',
      'Rol',
      'İlgili kişiler',
      'Veri kategorileri',
      'Özel nitelikli',
      'Amaçlar',
      'Hukuki sebep',
      'Açık soru',
      'Alıcılar',
      'Yurt dışı',
      'Saklama',
      'Saklama (gün)',
      'İmha yöntemi',
    ],
    inv.entries.map((e) => [
      e.activity,
      e.role === 'veri_isleyen' ? 'Veri işleyen' : 'Veri sorumlusu',
      e.subjects.join(' | '),
      e.categories.join(' | '),
      e.special,
      e.purposes.join(' | '),
      e.grounds.join(' | '),
      e.open.join(', '),
      e.recipients.join(' | '),
      e.abroad,
      e.retention,
      e.retention_days,
      e.destruction,
    ]),
  );
}

// ---- Register of destruction -----------------------------------------------------------------------

const ACTION_TEXT: Record<string, [string, string]> = {
  'privacy.agent_erased': ['An agent’s data erased', 'Görevli verisi silindi'],
  'privacy.archive_destroyed': [
    'A sealed archive record destroyed',
    'Mühürlü arşiv kaydı yok edildi',
  ],
  'privacy.document_erased': ['A document erased', 'Belge silindi'],
  'privacy.evidence_erased': ['A photo erased', 'Fotoğraf silindi'],
  'privacy.files_erased': ['Files removed from storage', 'Dosyalar depodan silindi'],
  'privacy.places_redacted': [
    'A case’s addresses erased on request',
    'Talep üzerine dosya adresleri silindi',
  ],
  'retention.places_redacted': [
    'Closed cases’ addresses erased',
    'Kapanan dosyaların adresleri silindi',
  ],
  'retention.support_purged': ['Old support tickets deleted', 'Eski destek talepleri silindi'],
  'retention.invitation_requests_purged': [
    'Old invitation requests deleted',
    'Eski davet talepleri silindi',
  ],
  'retention.deleted_accounts_purged': [
    'Deleted-accounts list emptied',
    'Silinen hesaplar listesi boşaltıldı',
  ],
  'retention.webhook_deliveries_purged': [
    'Old webhook deliveries deleted (Kurumsal)',
    'Eski webhook gönderimleri silindi (Kurumsal)',
  ],
  'retention.csv_uploads_purged': [
    'Unconfirmed CSV uploads deleted (Kurumsal)',
    'Onaylanmamış CSV yüklemeleri silindi (Kurumsal)',
  ],
};
const action = (key: string) => {
  const t = ACTION_TEXT[key];
  return t ? L(t[0], t[1]) : key;
};
const counts = (detail: Record<string, unknown>) =>
  Object.entries(detail)
    .filter(([, v]) => typeof v === 'number')
    .map(([k, v]) => `${k}: ${String(v)}`)
    .join(', ');

/** The month to show, as YYYY-MM, and its bounds in Turkey time. */
export function monthBounds(
  month: string | undefined,
  now: number,
): { month: string; from: number; to: number } {
  const fallback = new Date((now + 3 * HOUR) * 1000).toISOString().slice(0, 7);
  const m = month && /^\d{4}-(0[1-9]|1[0-2])$/.test(month) ? month : fallback;
  const [y, mo] = m.split('-').map(Number) as [number, number];
  const from = Date.UTC(y, mo - 1, 1) / 1000 - 3 * HOUR;
  const to = Date.UTC(y, mo, 1) / 1000 - 3 * HOUR;
  return { month: m, from, to };
}

export function destructionPage(nav: Nav, month: string, r: DestructionRegister): string {
  const title = L('Register of destruction', 'İmha kayıtları');
  const rows = r.events
    .map(
      (e) =>
        `<tr><td>${esc(dateTimeText(e.at))}</td><td>${esc(action(e.action))}</td><td>${data(e.actor)}</td><td>${data(e.subject)}</td><td>${esc(counts(e.detail)) || '—'}</td></tr>`,
    )
    .join('');
  const files = r.files
    .map(
      (f) =>
        `<tr><td>${data(f.bucket)}</td><td>${data(f.reason)}</td><td class="num">${String(f.erased)}</td></tr>`,
    )
    .join('');
  return layout(
    title,
    { ...nav, current: 'privacy' },
    `${head(
      title,
      L(
        'Every deletion, destruction and anonymisation of personal data, from the audit log and the list of files removed from storage. The law asks for these records to be kept at least three years; the audit log keeps them and is sealed daily. Counts only, never the data.',
        'Kişisel verilerin her silinmesi, yok edilmesi ve anonim hâle getirilmesi; denetim kaydından ve depodan silinen dosyalar listesinden. Mevzuat bu kayıtların en az üç yıl saklanmasını ister; denetim kaydı bunları tutar ve günlük mühürlenir. Yalnızca sayılar, veri değil.',
      ),
      `<a class="button secondary" href="/privacy/destruction.csv?month=${attr(month)}">${icon('download')}<span>${esc(L('Download (CSV)', 'İndir (CSV)'))}</span></a>`,
    )}
     <form method="get" class="inline" translate="no"><label>${esc(L('Month', 'Ay'))} <input type="month" name="month" value="${attr(month)}" required></label><button type="submit" class="secondary">${esc(L('Show', 'Göster'))}</button></form>
     <div translate="no">
       <h2>${esc(L('Records destroyed', 'İmha edilen kayıtlar'))}</h2>
       ${
         rows
           ? `<div class="table-wrap"><table><thead><tr><th>${esc(L('When', 'Ne zaman'))}</th><th>${esc(L('What', 'Ne'))}</th><th>${esc(L('By', 'Yapan'))}</th><th>${esc(L('Concerning', 'Konu'))}</th><th>${esc(L('How many', 'Kaç'))}</th></tr></thead><tbody>${rows}</tbody></table></div>`
           : `<p class="panel">${esc(L('Nothing destroyed in this month.', 'Bu ay imha edilen bir şey yok.'))}</p>`
       }
       ${r.truncated ? `<p class="hint">${esc(L('Only the first 1,000 are shown; the CSV has the same limit.', 'Yalnızca ilk 1.000 kayıt gösteriliyor; CSV’de de aynı sınır var.'))}</p>` : ''}
       <h2>${esc(L('Files removed from storage', 'Depodan silinen dosyalar'))}</h2>
       ${
         files
           ? `<div class="table-wrap"><table><thead><tr><th>${esc(L('Storage', 'Depo'))}</th><th>${esc(L('Why', 'Neden'))}</th><th>${esc(L('Files', 'Dosya'))}</th></tr></thead><tbody>${files}</tbody></table></div>`
           : `<p class="panel">${esc(L('No files removed in this month.', 'Bu ay silinen dosya yok.'))}</p>`
       }
       <p class="hint">${esc(L('Files waiting to be removed right now:', 'Şu an silinmeyi bekleyen dosya:'))} ${String(r.files_pending)}.</p>
     </div>`,
  );
}

export function destructionCsv(r: DestructionRegister): string {
  return csv(
    ['Zaman (TSİ)', 'İşlem', 'Kod', 'Yapan', 'Konu', 'Sayılar'],
    r.events.map((e) => [
      dateTimeText(e.at),
      action(e.action),
      e.action,
      e.actor,
      e.subject,
      counts(e.detail),
    ]),
  );
}

// ---- Breaches --------------------------------------------------------------------------------------

/** Where a breach stands against the Board's 72 hours. */
function boardState(b: Breach, now: number): { tone: string; text: string } {
  const deadline = b.learned_at + BOARD_HOURS * HOUR;
  if (b.board_notified_at !== null) {
    return {
      tone: b.board_notified_at <= deadline ? 'active' : 'pending',
      text: L(
        `Board told ${dateTimeText(b.board_notified_at)}`,
        `Kurula bildirildi: ${dateTimeText(b.board_notified_at)}`,
      ),
    };
  }
  if (b.closed_at !== null)
    return { tone: 'pending', text: L('Closed without notice', 'Bildirimsiz kapatıldı') };
  const left = Math.floor((deadline - now) / HOUR);
  return left >= 0
    ? {
        tone: left < 24 ? 'failed' : 'due',
        text: L(
          `Tell the Board within ${String(left)} h`,
          `Kurula ${String(left)} saat içinde bildirin`,
        ),
      }
    : {
        tone: 'failed',
        text: L(
          `${String(-left)} h past the Board’s deadline`,
          `Kurul süresi ${String(-left)} saat geçti`,
        ),
      };
}

export function breachesPage(
  nav: Nav,
  list: Breach[],
  now: number,
  canChange: boolean,
  noticeText: string | null,
): string {
  const title = L('Data breaches', 'Veri ihlalleri');
  const rows = list
    .map((b) => {
      const s = boardState(b, now);
      return `<tr><td><a href="/privacy/breaches/${attr(b.id)}">${data(b.title)}</a></td><td>${esc(dateTimeText(b.learned_at))}</td><td><span class="status ${s.tone}">${esc(s.text)}</span></td><td>${b.closed_at ? esc(L('Closed', 'Kapalı')) : esc(L('Open', 'Açık'))}</td></tr>`;
    })
    .join('');
  return layout(
    title,
    { ...nav, current: 'privacy' },
    `${notice(noticeText)}${head(
      title,
      L(
        'Any loss, leak or unlawful access to personal data. Record it as soon as you learn of it: the Board must be told without delay and at the latest 72 hours after Emanet learned of it (a later notice must say why), and the people concerned as soon as they are known. Everything here is recorded in the audit log.',
        'Kişisel verinin her kaybı, sızması veya hukuka aykırı erişimi. Öğrenir öğrenmez kaydedin: Kurula gecikmeksizin ve Emanet’in öğrenmesinden itibaren en geç 72 saat içinde bildirilmeli (sonraki bildirim gecikmenin nedenini söylemeli), ilgili kişilere de belirlenir belirlenmez. Buradaki her şey denetim kaydına yazılır.',
      ),
    )}
     <div translate="no">
     ${
       rows
         ? `<div class="table-wrap"><table><thead><tr><th>${esc(L('Breach', 'İhlal'))}</th><th>${esc(L('Learned of', 'Öğrenilme'))}</th><th>${esc(L('The Board', 'Kurul'))}</th><th>${esc(L('State', 'Durum'))}</th></tr></thead><tbody>${rows}</tbody></table></div>`
         : `<p class="panel">${esc(L('No breach recorded.', 'Kayıtlı ihlal yok.'))}</p>`
     }
     ${canChange ? `<h2>${esc(L('Record a breach', 'İhlal kaydet'))}</h2>${breachForm(null, now)}` : ''}
     <p class="hint">${esc(L('The Board’s notification form is at kvkk.gov.tr (Veri İhlali Bildirimi). Write the notice to the people concerned in plain words: what happened, which data, what it may mean for them, what Emanet did, and whom to contact.', 'Kurulun bildirim formu kvkk.gov.tr adresindedir (Veri İhlali Bildirimi). İlgili kişilere bildirimi sade yazın: ne oldu, hangi veriler, onlar için ne anlama gelebilir, Emanet ne yaptı ve kime başvurabilirler.'))}</p>
     </div>`,
  );
}

/** Turkey-time value for a datetime-local field. */
const local = (unix: number | null) =>
  unix === null ? '' : new Date((unix + 3 * HOUR) * 1000).toISOString().slice(0, 16);

function breachForm(b: Breach | null, now: number): string {
  const text = (
    name: string,
    label: [string, string],
    value: string | null,
    rows = 3,
    required = false,
  ) =>
    `<label>${esc(L(...label))}<textarea name="${name}" rows="${String(rows)}"${required ? ' required' : ''}>${esc(value ?? '')}</textarea></label>`;
  const when = (name: string, label: [string, string], value: number | null, required = false) =>
    `<label>${esc(L(...label))} <span class="hint">${esc(L('(Turkey time)', '(Türkiye saati)'))}</span><input type="datetime-local" name="${name}" value="${local(value)}"${required ? ' required' : ''}></label>`;
  return `<form method="post" action="${b ? `/privacy/breaches/${attr(b.id)}` : '/privacy/breaches'}" class="stack">
    <label>${esc(L('Short title', 'Kısa başlık'))}<input name="title" maxlength="200" required value="${attr(b?.title ?? '')}"></label>
    ${when('learned_at', ['When Emanet learned of it', 'Emanet’in öğrendiği an'], b?.learned_at ?? now, true)}
    ${when('occurred_from', ['It began', 'Başlangıç'], b?.occurred_from ?? null)}
    ${when('occurred_to', ['It ended', 'Bitiş'], b?.occurred_to ?? null)}
    ${text('what', ['What happened and how it was found', 'Ne oldu, nasıl fark edildi'], b?.what ?? null, 4, true)}
    ${text('data', ['Which data and which people, and how many (an estimate is fine)', 'Hangi veriler, hangi kişiler, kaç kişi (tahmin olabilir)'], b?.data ?? null)}
    ${text('effects', ['What it may mean for them', 'Kişiler için olası sonuçları'], b?.effects ?? null)}
    ${text('measures', ['Measures taken and planned', 'Alınan ve alınacak önlemler'], b?.measures ?? null, 4)}
    ${
      b
        ? `${when('board_notified_at', ['Board told', 'Kurula bildirim'], b.board_notified_at)}
           <label>${esc(L('Board’s reference', 'Kurul bildirim numarası'))}<input name="board_reference" maxlength="100" value="${attr(b.board_reference ?? '')}"></label>
           ${text('delay_reason', ['Why later than 72 hours (when it was)', '72 saatten sonra bildirildiyse nedeni'], b.delay_reason, 2)}
           ${when('subjects_notified_at', ['People told', 'İlgili kişilere bildirim'], b.subjects_notified_at)}
           <label>${esc(L('How they were told', 'Nasıl bildirildi'))}<input name="subjects_method" maxlength="500" value="${attr(b.subjects_method ?? '')}"></label>
           <p class="hint">${esc(L('For example: an email to each person; a notice on emanet.dev for those who can’t be reached.', 'Örneğin: her kişiye e-posta; ulaşılamayanlar için emanet.dev’de duyuru.'))}</p>`
        : ''
    }
    <div class="actions"><button type="submit">${esc(b ? L('Save', 'Kaydet') : L('Record the breach', 'İhlali kaydet'))}</button>${
      b
        ? `<button type="submit" name="close" value="1" class="secondary">${esc(L('Save and close', 'Kaydet ve kapat'))}</button>`
        : ''
    }</div>
  </form>`;
}

/** Turkey time, as the Board's form and the letter write it. */
const trTime = (unix: number | null) => {
  if (unix === null) return 'bilinmiyor';
  // Always 29.11.2026 14:05 here, whatever the page's language: the drafts are Turkish.
  const d = new Date((unix + 3 * HOUR) * 1000);
  const two = (n: number) => String(n).padStart(2, '0');
  return `${two(d.getUTCDate())}.${two(d.getUTCMonth() + 1)}.${String(d.getUTCFullYear())} ${two(d.getUTCHours())}:${two(d.getUTCMinutes())} (TSİ)`;
};
const or = (text: string | null | undefined, missing: string) =>
  text?.trim() ? text.trim() : `[${missing}]`;

/**
 * The answers for the Board's breach notification form (kvkk.gov.tr, Veri İhlali Bildirimi),
 * filled from the record. Brackets mark what is still missing. A draft: staff read and correct
 * it, then copy it into the form.
 */
export function boardDraft(b: Breach, provider: Provider | null): string {
  const late =
    b.board_notified_at !== null && b.board_notified_at > b.learned_at + BOARD_HOURS * HOUR;
  return [
    'VERİ İHLALİ BİLDİRİMİ – TASLAK',
    '',
    `Veri sorumlusu: ${or(provider?.name, 'şirket unvanı')}`,
    `Adres: ${or(provider?.address, 'adres')}`,
    `MERSİS: ${or(provider?.mersis, 'MERSİS no')}`,
    `İrtibat: ${or(provider?.email, 'e-posta')}${provider?.kep ? `, KEP: ${provider.kep}` : ''}`,
    '',
    `İhlalin başlangıcı: ${trTime(b.occurred_from)}`,
    `İhlalin bitişi: ${trTime(b.occurred_to)}`,
    `İhlalin öğrenildiği an: ${trTime(b.learned_at)}`,
    '',
    'İhlalin nasıl gerçekleştiği ve nasıl fark edildiği:',
    or(b.what, 'açıklama'),
    '',
    'Etkilenen kişisel veri kategorileri, kişi grupları ve yaklaşık sayıları:',
    or(b.data, 'veri ve kişi sayısı'),
    '',
    'İlgili kişiler için olası sonuçlar:',
    or(b.effects, 'olası sonuçlar'),
    '',
    'Alınan ve alınacak önlemler:',
    or(b.measures, 'önlemler'),
    '',
    `İlgili kişilere bildirim: ${
      b.subjects_notified_at === null
        ? '[henüz yapılmadı; ne zaman ve nasıl yapılacağı]'
        : `${trTime(b.subjects_notified_at)}, ${or(b.subjects_method, 'yöntem')}`
    }`,
    ...(late
      ? ['', 'Bildirimin 72 saatten sonra yapılma nedeni:', or(b.delay_reason, 'gecikme nedeni')]
      : []),
  ].join('\n');
}

/**
 * The notice to the people concerned, in plain Turkish: what happened, which data, what it may
 * mean for them, what 2earl did, what they can do, and whom to ask. A draft.
 */
export function peopleDraft(b: Breach, provider: Provider | null): string {
  const company = or(provider?.name, 'şirket unvanı');
  const when =
    b.occurred_from === null
      ? `${trTime(b.learned_at)} tarihinde fark ettik`
      : `${trTime(b.occurred_from)}${b.occurred_to === null ? '' : ` – ${trTime(b.occurred_to)}`}`;
  return [
    'Konu: Kişisel verilerinizle ilgili bir güvenlik olayı',
    '',
    'Merhaba,',
    '',
    `${company} olarak, Emanet hizmetimizde kişisel verilerinizi etkileyen bir güvenlik olayını size bildirmek istiyoruz.`,
    '',
    `Ne oldu: ${or(b.what, 'olayın sade bir anlatımı')}`,
    `Ne zaman: ${when}.`,
    '',
    `Hangi verileriniz: ${or(b.data, 'bu kişiyle ilgili veri kategorileri')}`,
    '',
    `Sizin için ne anlama gelebilir: ${or(b.effects, 'olası sonuçlar, sade bir dille')}`,
    '',
    `Ne yaptık: ${or(b.measures, 'alınan önlemler')} Olayı Kişisel Verileri Koruma Kurulu’na bildirdik${
      b.board_notified_at === null ? ' [bildirim yapılınca]' : ''
    }.`,
    '',
    'Sizin yapabilecekleriniz: [ör. beklenmedik arama ve mesajlara karşı dikkatli olmak; bizden geldiğini söyleyip şifre ya da kod isteyen hiçbir mesaja yanıt vermemek].',
    '',
    `Sorularınız ve KVKK m.11 kapsamındaki başvurularınız için: ${or(provider?.email, 'iletişim adresi')}.`,
    '',
    'Saygılarımızla,',
    company,
  ].join('\n');
}

export function breachPage(
  nav: Nav,
  b: Breach,
  now: number,
  canChange: boolean,
  errorText: string | null,
  noticeText: string | null,
  provider: Provider | null = null,
): string {
  const s = boardState(b, now);
  const fact = (label: [string, string], value: string) =>
    `<dt>${esc(L(...label))}</dt><dd>${value}</dd>`;
  const time = (unix: number | null) => (unix === null ? '—' : esc(dateTimeText(unix)));
  return layout(
    b.title,
    { ...nav, current: 'privacy' },
    `<div translate="no">
     ${pageHead({
       above: crumbs([
         `<a href="/privacy">${esc(L('Privacy', 'Gizlilik'))}</a>`,
         `<a href="/privacy/breaches">${esc(L('Data breaches', 'Veri ihlalleri'))}</a>`,
         data(b.title),
       ]),
       title: data(b.title),
       badge: `<span class="status ${s.tone}">${esc(s.text)}</span>${b.closed_at ? ` <span class="status pending">${esc(L(`Closed ${dateText(b.closed_at)}`, `Kapatıldı: ${dateText(b.closed_at)}`))}</span>` : ''}`,
     })}
     ${notice(noticeText)}${error(errorText)}
     ${card({
       body: `<dl class="facts">
       ${fact(['Learned of', 'Öğrenilme'], time(b.learned_at))}
       ${fact(['Board’s deadline', 'Kurul son anı'], time(b.learned_at + BOARD_HOURS * HOUR))}
       ${b.occurred_from === null && b.occurred_to === null ? '' : fact(['Period', 'Dönem'], `${time(b.occurred_from)} – ${time(b.occurred_to)}`)}
       ${fact(['Board told', 'Kurula bildirim'], `${time(b.board_notified_at)}${b.board_reference ? ` · ${data(b.board_reference)}` : ''}`)}
       ${b.delay_reason ? fact(['Why late', 'Gecikme nedeni'], data(b.delay_reason)) : ''}
       ${fact(['People told', 'İlgili kişilere bildirim'], `${time(b.subjects_notified_at)}${b.subjects_method ? ` · ${data(b.subjects_method)}` : ''}`)}
       ${fact(['Recorded by', 'Kaydeden'], data(b.created_by))}
     </dl>`,
     })}
     ${
       canChange && b.closed_at === null
         ? card({
             title: esc(L('Keep it up to date', 'Güncel tutun')),
             body: breachForm(b, now),
           })
         : card({
             body: `<h2>${esc(L('What happened', 'Ne oldu'))}</h2><p class="pre">${data(b.what)}</p>
            <h2>${esc(L('Data and people', 'Veriler ve kişiler'))}</h2><p class="pre">${data(b.data || '—')}</p>
            <h2>${esc(L('Likely effects', 'Olası sonuçlar'))}</h2><p class="pre">${data(b.effects || '—')}</p>
            <h2>${esc(L('Measures', 'Önlemler'))}</h2><p class="pre">${data(b.measures || '—')}</p>`,
           })
     }
     ${
       canChange
         ? card({
             title: esc(L('Drafts in Turkish', 'Türkçe taslaklar')),
             body: `<p class="hint">${esc(L('Filled from this record; brackets mark what is missing. Read and correct before using: the Board’s form at kvkk.gov.tr, and the notice to the people concerned (email, or on emanet.dev for those who can’t be reached).', 'Bu kayıttan doldurulur; köşeli parantezler eksikleri gösterir. Kullanmadan önce okuyup düzeltin: kvkk.gov.tr’deki Kurul formu ve ilgili kişilere bildirim (e-posta ya da ulaşılamayanlar için emanet.dev).'))}</p>
            <div class="draft-block">
              <div class="draft-head"><label for="draft-board">${esc(L('For the Board’s form', 'Kurul formu için'))}</label><button type="button" class="secondary copy-btn" data-copy-target="draft-board">${esc(L('Copy', 'Kopyala'))}</button></div>
              <textarea id="draft-board" class="draft" rows="14" readonly lang="tr">${esc(boardDraft(b, provider))}</textarea>
            </div>
            <div class="draft-block">
              <div class="draft-head"><label for="draft-people">${esc(L('For the people concerned', 'İlgili kişiler için'))}</label><button type="button" class="secondary copy-btn" data-copy-target="draft-people">${esc(L('Copy', 'Kopyala'))}</button></div>
              <textarea id="draft-people" class="draft" rows="14" readonly lang="tr">${esc(peopleDraft(b, provider))}</textarea>
            </div>`,
           })
         : ''
     }
     </div>`,
  );
}

/** The form's datetime-local fields (Turkey time) as unix seconds; empty is null. */
export function breachInput(v: Record<string, string>): Record<string, string | number | null> {
  const out: Record<string, string | number | null> = {};
  for (const key of [
    'title',
    'what',
    'data',
    'effects',
    'measures',
    'board_reference',
    'delay_reason',
    'subjects_method',
  ]) {
    if (v[key] !== undefined) out[key] = v[key];
  }
  for (const key of [
    'learned_at',
    'occurred_from',
    'occurred_to',
    'board_notified_at',
    'subjects_notified_at',
  ]) {
    const value = v[key];
    if (value === undefined) continue;
    const parsed = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)
      ? Date.parse(`${value}:00+03:00`) / 1000
      : NaN;
    out[key] = value === '' ? null : Number.isFinite(parsed) ? parsed : -1;
  }
  return out;
}
