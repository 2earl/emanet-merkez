/**
 * Asking an agent for more, erasing an agent on request, and the sealed archive of what was
 * erased (emanet-core docs/DESIGN.md §14). Words in both languages here (L); the blocks are
 * marked translate="no".
 */
import type {
  AgentRequest,
  AnswerTimes,
  AgentRow,
  AnsweredRequest,
  PayoutChangeRow,
  ArchiveEntry,
  ArchivePayload,
  ArchiveView,
  Hold,
  RetentionOverview,
  RetentionRow,
  TicketRow,
  SavedReply,
  TicketThread,
  ErasureOverview,
} from './core';
import { fileSize, MAX_FILE_BYTES, MAX_FILES } from './attachments';
import { card, facts, pageHead, split, stat, stats, tabs } from './dash';
import { icon } from './icons';
import { TAX_CLASS } from './tax-labels';
import {
  L,
  attr,
  confirmFirst,
  copyBtn,
  data,
  day,
  error,
  esc,
  lasting,
  layout,
  moment,
  notice,
  type Nav,
  crumbs,
} from './pages';

export const DOCUMENT_NAME: Record<string, [string, string]> = {
  criminal_record: ['Criminal record (adli sicil kaydı)', 'Adli sicil kaydı'],
  population_record: ['Population register extract (nüfus kayıt örneği)', 'Nüfus kayıt örneği'],
  residence_record: [
    'Residence record (yerleşim yeri belgesi)',
    'Yerleşim yeri (ikametgâh) belgesi',
  ],
  driving_licence: ['Driving licence', 'Sürücü belgesi'],
  tax_certificate: ['Tax certificate (vergi levhası)', 'Vergi levhası'],
  bank_proof: ['Proof the IBAN is theirs', 'IBAN’ın kendisine ait olduğunu gösteren belge'],
  other: ['Another document', 'Başka bir belge'],
};

export const INFO_NAME: Record<string, [string, string]> = {
  legal_name: ['Name', 'Ad soyad'],
  id_number: ['T.C. kimlik no', 'T.C. kimlik no'],
  phone: ['Mobile number', 'Cep telefonu'],
  email: ['Email address', 'E-posta adresi'],
  address: ['Home address', 'İkamet adresi'],
  city: ['City', 'Şehir'],
  iban: ['IBAN', 'IBAN'],
  tax: ['Tax details', 'Vergi bilgileri'],
  other: ['A question (answered in words)', 'Bir soru (yazıyla yanıtlanır)'],
};

/** Words staff can start from; the agent reads exactly what is sent. */
const SUGGESTIONS: [string, string][] = [
  [
    'Your address is missing the flat number; write it as on your residence record.',
    'Adresinizde daire numarası eksik; yerleşim yeri belgenizdeki gibi yazın.',
  ],
  [
    'The IBAN is not in your own name. Enter an IBAN that is yours.',
    'IBAN kendi adınıza değil. Size ait bir IBAN girin.',
  ],
  [
    'Your name must be exactly as on your ID card, including second names.',
    'Adınız, ikinci adlar dahil, kimlik kartınızdaki ile birebir aynı olmalı.',
  ],
  [
    'The document is older than 30 days. Get a new one from e-Devlet and upload it.',
    'Belge 30 günden eski. e-Devlet’ten yenisini alıp yükleyin.',
  ],
  [
    'The upload can’t be read. Upload the PDF from e-Devlet, not a photo of the screen.',
    'Yüklenen belge okunmuyor. Ekran fotoğrafı değil, e-Devlet’ten indirdiğiniz PDF’i yükleyin.',
  ],
  [
    'Upload a receipt or statement from your bank that shows your name and the IBAN together.',
    'Bankanızdan, adınızı ve IBAN’ı birlikte gösteren bir dekont ya da hesap cüzdanı yükleyin.',
  ],
];

const REQUEST_STATE: Record<AgentRequest['status'], [string, string, string]> = {
  open: ['Waiting for the agent', 'Görevliyi bekliyor', 'pending'],
  answered: ['Answered: check it', 'Yanıtlandı: inceleyin', 'kyc_pending'],
  accepted: ['Accepted', 'Kabul edildi', 'active'],
  cancelled: ['Withdrawn', 'Geri çekildi', 'cancelled'],
};

const subjectName = (r: { kind: string; subject: string }) =>
  L(...((r.kind === 'document' ? DOCUMENT_NAME : INFO_NAME)[r.subject] ?? [r.subject, r.subject]));

const ASK_ROWS = 3;

/**
 * On an agent's page: what was asked and where each request stands, and the form to ask for more.
 * Anyone who reviews can ask; an answer about a document is settled by verifying the document.
 */
export function requestsPanel(
  agent: AgentRow,
  requests: AgentRequest[],
  act: boolean,
  now: number,
  /** Support's saved replies: those for agents and short enough for a request are offered too. */
  replies: SavedReply[] = [],
): string {
  const path = `/agents/${agent.user_id}`;
  const saved = replies
    .filter((r) => r.audience !== 'partner' && r.body.trim().length >= 5 && r.body.length <= 300)
    .map((r) => r.body.trim());
  if (agent.erased_at) return '';
  const unsettled = requests.filter((r) => r.status === 'open' || r.status === 'answered');
  const settled = requests.filter((r) => r.status === 'accepted' || r.status === 'cancelled');
  const one = (r: AgentRequest) => {
    const state = REQUEST_STATE[r.status];
    const late = r.status === 'open' && r.due_at < now;
    const settle =
      !act || (r.status !== 'open' && r.status !== 'answered')
        ? ''
        : `<div class="ask-actions">
             ${
               r.status === 'answered' && r.kind === 'info'
                 ? `<form method="post" action="${path}/requests/${attr(r.id)}/settle"><input type="hidden" name="status" value="accepted"><button type="submit">${esc(L('Accept the answer', 'Yanıtı kabul et'))}</button></form>
                    <form method="post" action="${path}/requests/${attr(r.id)}/again" class="inline">
                      <label><span class="sr">${esc(L('What is still missing', 'Hâlâ eksik olan'))}</span><input name="note" required minlength="5" maxlength="300" autocomplete="off"></label>
                      <button class="secondary" type="submit">${esc(L('Ask again', 'Yeniden iste'))}</button>
                    </form>`
                 : ''
             }
             ${r.status === 'answered' && r.kind === 'document' ? `<p class="hint">${esc(L('Verify the uploaded document above: a clear result accepts this request; “doesn’t match” or “not valid” asks for it again.', 'Yukarıda yüklenen belgeyi doğrulayın: temiz sonuç bu talebi kabul eder; “eşleşmiyor” ya da “geçersiz” belgeyi yeniden ister.'))}</p>` : ''}
             <form method="post" action="${path}/requests/${attr(r.id)}/settle"><input type="hidden" name="status" value="cancelled"><button class="link" type="submit">${esc(L('Withdraw this request', 'Bu talebi geri çek'))}</button></form>
           </div>`;
    return `<li class="ask-item">
        <div class="doc-head"><strong>${icon(r.kind === 'document' ? 'file' : 'user')}${esc(subjectName(r))}</strong><span class="status ${late ? 'overdue' : state[2]}">${esc(late ? L('Late', 'Gecikti') : L(state[0], state[1]))}</span></div>
        <p class="asked"><span class="hint">${esc(L('Asked', 'İstenen'))} ${day(r.created_at)} · ${esc(L('answer by', 'son gün'))} ${day(r.due_at)}:</span> ${esc(r.note)}</p>
        ${r.answer ? `<p class="answered"><span class="hint">${esc(L('The agent wrote', 'Görevlinin yanıtı'))} ${day(r.answered_at)}:</span> ${esc(r.answer)}</p>` : r.status === 'answered' && r.kind === 'info' ? `<p class="answered"><span class="hint">${esc(L('The agent says it is corrected', 'Görevli düzelttiğini bildirdi'))} ${day(r.answered_at)}.</span> ${esc(L('Compare with the details at the top of this page.', 'Sayfanın başındaki bilgilerle karşılaştırın.'))}</p>` : ''}
        ${settle}
      </li>`;
  };
  const options = `<option value="">${esc(L('Choose', 'Seçin'))}</option>
    <optgroup label="${attr(L('A detail to correct', 'Düzeltilecek bilgi'))}">${Object.entries(
      INFO_NAME,
    )
      .map(([key, name]) => `<option value="info:${key}">${esc(L(...name))}</option>`)
      .join('')}</optgroup>
    <optgroup label="${attr(L('A document to upload', 'Yüklenecek belge'))}">${Object.entries(
      DOCUMENT_NAME,
    )
      .map(([key, name]) => `<option value="document:${key}">${esc(L(...name))}</option>`)
      .join('')}</optgroup>`;
  const rows = Array.from({ length: ASK_ROWS }, (_, i) => {
    const n = String(i + 1);
    return `<fieldset class="ask-row"><legend>${esc(L(`Request ${n}`, `Talep ${n}`))}${i === 0 ? '' : ` <span class="hint">${esc(L('(optional)', '(isteğe bağlı)'))}</span>`}</legend>
        <div class="grid2">
          <label>${esc(L('What', 'Ne'))} <select name="what${n}"${i === 0 ? ' required' : ''}>${options}</select></label>
          <label>${esc(L('Your words to the agent', 'Görevliye notunuz'))} <input name="note${n}" maxlength="300" minlength="5" list="ask-words" autocomplete="off"${i === 0 ? ' required' : ''}></label>
        </div>
      </fieldset>`;
  }).join('');
  const form = !act
    ? ''
    : agent.status === 'banned'
      ? ''
      : `<details class="ask-form"${unsettled.length === 0 ? '' : ''}>
           <summary>${icon('plus')}<span>${esc(L('Ask for a detail or a document', 'Bilgi ya da belge iste'))}</span></summary>
           <form method="post" action="${path}/ask" class="stack">
             ${rows}
             <datalist id="ask-words">${[...new Set([...SUGGESTIONS.map((x) => L(...x)), ...saved])].map((x) => `<option value="${attr(x)}">`).join('')}</datalist>
             <p class="hint">${esc(L('Start typing to pick a usual wording; the short saved replies for agents (Support → Saved replies) are offered too.', 'Alışılmış bir ifadeyi seçmek için yazmaya başlayın; görevliler için kısa kayıtlı yanıtlar (Destek → Kayıtlı yanıtlar) da önerilir.'))}</p>
             <p class="hint">${esc(
               agent.status === 'kyc_pending'
                 ? L(
                     'The application goes back to the applicant until everything is answered; they are emailed your words. Write to them as you would speak: what is wrong and what to do.',
                     'Her şey yanıtlanana kadar başvuru başvurana geri döner; yazdıklarınız kendisine e-postayla gider. Konuşur gibi yazın: ne yanlış ve ne yapmalı.',
                   )
                 : L(
                     'The agent is emailed your words and answers in Emanet Saha. An active agent keeps working meanwhile.',
                     'Yazdıklarınız görevliye e-postayla gider; Emanet Saha’dan yanıtlar. Etkin görevli bu sırada çalışmaya devam eder.',
                   ),
             )}</p>
             <div><button type="submit">${esc(L('Send the request', 'Talebi gönder'))}</button></div>
           </form>
         </details>`;
  return `<section class="vetting asks" id="requests" translate="no">
      <h2>${esc(L('Requests to the agent', 'Görevliden istenenler'))}</h2>
      ${
        unsettled.length === 0
          ? `<p class="hint">${esc(L('Nothing is asked right now. If a detail is wrong, or you need a document that isn’t here, ask for it: the agent answers in the app, never by email.', 'Şu an istenen bir şey yok. Bir bilgi yanlışsa ya da burada olmayan bir belgeye ihtiyacınız varsa isteyin: görevli e-postayla değil, uygulamadan yanıtlar.'))}</p>`
          : `<ul class="docs-list">${unsettled.map(one).join('')}</ul>`
      }
      ${form}
      ${settled.length > 0 ? `<details class="history"><summary>${esc(L('Settled requests', 'Sonuçlanan talepler'))} (${String(settled.length)})</summary><ul class="docs-list">${settled.map(one).join('')}</ul></details>` : ''}
    </section>`;
}

/** Reads the ask form: up to three rows, empty ones skipped. */
export function asksFrom(
  v: Record<string, string>,
): { kind: string; subject: string; note: string }[] {
  const asks: { kind: string; subject: string; note: string }[] = [];
  for (let i = 1; i <= ASK_ROWS; i++) {
    const what = v[`what${String(i)}`] ?? '';
    const note = v[`note${String(i)}`] ?? '';
    if (!what && !note) continue;
    const [kind = '', subject = ''] = what.split(':');
    asks.push({ kind, subject, note });
  }
  return asks;
}

/** Today: new IBANs and tax details that agents asked for. */
export function payoutChangesPanel(list: PayoutChangeRow[]): string {
  if (list.length === 0) return '';
  return `<section class="panel" id="payout-changes" translate="no">
      <h2>${icon('wallet')}<span>${esc(L('Payment changes to approve', 'Onay bekleyen ödeme değişiklikleri'))}</span></h2>
      <p class="hint">${esc(L('An agent asked for a new IBAN or another way of being paid. Nothing changes until you decide.', 'Bir görevli yeni bir IBAN ya da başka bir ödeme şekli istedi. Siz karar verene kadar hiçbir şey değişmez.'))}</p>
      <ul class="plain-list">${list
        .map(
          (r) =>
            `<li><a href="/agents/${attr(r.agent_id)}#payout-change">${esc(r.legal_name ?? '—')}</a> · ${esc([...(r.iban ? ['IBAN'] : []), ...(r.tax_class ? [L('Way of being paid', 'Ödeme şekli')] : [])].join(' + '))} · <span class="hint">${moment(r.created_at)}</span></li>`,
        )
        .join('')}</ul>
    </section>`;
}

/** The agent's page: what they asked for beside what is in force, and the decision. */
export function payoutChangePanel(
  r: PayoutChangeRow | null,
  canChange: boolean,
  fresh: boolean,
): string {
  if (r === null) return '';
  const path = `/agents/${r.agent_id}`;
  const way = (tax: string) => esc(L(...(TAX_CLASS[tax] ?? [tax, tax])));
  const row = (label: string, now: string, next: string) =>
    `<tr><th scope="row">${label}</th><td>${now}</td><td>${next}</td></tr>`;
  const blocked = r.iban !== null && r.payouts_in_flight > 0;
  const approve = blocked
    ? `<p class="error">${esc(L('A payout is already ordered to the present IBAN. Send it first, then approve this.', 'Mevcut IBAN’a verilmiş bir ödeme talimatı var. Önce onu gönderin, sonra bunu onaylayın.'))} <a href="/money#payouts">${esc(L('Open Money', 'Para sayfasını aç'))}</a></p>`
    : `<form method="post" action="${path}/payout-change" class="stack">
         <input type="hidden" name="change" value="${attr(r.id)}">
         <label class="check"><input type="checkbox" name="checked" value="1" required> ${esc(
           r.iban !== null
             ? L(
                 'I called the agent on the number above, they confirmed this request, and the new IBAN is in their name.',
                 'Görevliyi yukarıdaki numaradan aradım, bu talebi doğruladı ve yeni IBAN onun adına.',
               )
             : L(
                 'I checked that these tax details are the agent’s own.',
                 'Bu vergi bilgilerinin görevliye ait olduğunu kontrol ettim.',
               ),
         )}</label>
         <div><button type="submit" name="decision" value="approve">${esc(L('Approve the change', 'Değişikliği onayla'))}</button></div>
       </form>`;
  const refuse = `<form method="post" action="${path}/payout-change" class="stack">
         <input type="hidden" name="change" value="${attr(r.id)}">
         <label>${esc(L('Reason for refusing (the agent reads it)', 'Ret gerekçesi (görevli okur)'))} <input name="note" required minlength="5" maxlength="300"></label>
         <div><button class="secondary" type="submit" name="decision" value="refuse">${esc(L('Refuse', 'Reddet'))}</button></div>
       </form>`;
  return `<section class="panel" id="payout-change" translate="no">
      <h2>${icon('wallet')}<span>${esc(L('Payment change to approve', 'Onay bekleyen ödeme değişikliği'))}</span></h2>
      <p class="hint">${esc(L('Asked for on', 'Talep tarihi:'))} ${moment(r.created_at)}. ${esc(L('Payments go on under the present details until you decide.', 'Siz karar verene kadar ödemeler mevcut bilgilerle sürer.'))}</p>
      <div class="table-wrap"><table>
        <thead><tr><th></th><th>${esc(L('Now', 'Şu an'))}</th><th>${esc(L('Asked for', 'İstenen'))}</th></tr></thead>
        <tbody>${r.iban !== null ? row('IBAN', r.current_iban ? esc(r.current_iban) : '—', `<strong>${esc(r.iban)}</strong>${copyBtn(r.iban)}`) : ''}${
          r.tax_class !== null
            ? row(
                esc(L('Way of being paid', 'Ödeme şekli')),
                way(r.current_tax_class),
                `<strong>${way(r.tax_class)}</strong>`,
              ) +
              row(
                'VKN',
                r.current_vkn ? esc(r.current_vkn) : '—',
                r.vkn ? `<strong>${esc(r.vkn)}</strong>${copyBtn(r.vkn)}` : '—',
              )
            : ''
        }</tbody></table></div>
      ${!canChange ? `<p class="hint">${esc(L('An owner or admin decides.', 'Kararı sahip ya da yönetici verir.'))}</p>` : fresh ? approve + refuse : ''}
    </section>
    ${canChange && !fresh ? confirmFirst(path) : ''}`;
}

/** Today: answers from agents that wait for staff. */
export function answeredPanel(list: AnsweredRequest[]): string {
  if (list.length === 0) return '';
  return `<section class="panel" translate="no">
      <h2>${icon('mail')}<span>${esc(L('Answers from agents', 'Görevlilerden gelen yanıtlar'))}</span></h2>
      <p class="hint">${esc(L('An agent answered something you asked for. Check it; an application can’t go on until each is settled.', 'Bir görevli istediğiniz bir şeyi yanıtladı. İnceleyin; her biri sonuçlanmadan başvuru ilerleyemez.'))}</p>
      <ul class="plain-list">${list
        .map(
          (r) =>
            `<li><a href="/agents/${attr(r.agent_id)}#requests">${esc(r.legal_name ?? '—')}</a> · ${esc(subjectName(r))} · <span class="hint">${moment(r.answered_at)}</span></li>`,
        )
        .join('')}</ul>
    </section>`;
}

// ---- Erasing an agent -------------------------------------------------------------------------------

export function erasePage(
  nav: Nav,
  agent: AgentRow,
  o: ErasureOverview,
  isAdmin: boolean,
  fresh: boolean,
  years: number,
  errorText: string | null,
): string {
  const path = `/agents/${agent.user_id}`;
  const r = o.request?.status === 'open' ? o.request : null;
  const b = o.blockers;
  const blocked = b.payouts_pending > 0;
  const facts = `<dl class="facts">
      <dt>${esc(L('Request', 'Talep'))}</dt><dd>${r ? `${esc(L('Received', 'Alındı'))} ${day(r.received_at)} · ${esc(L('answer by', 'en geç'))} <strong>${day(r.due_at)}</strong>` : esc(L('No open request from the agent. Erase only on a written request that is recorded under Privacy, or on a legal ground you write below.', 'Görevliden açık bir talep yok. Yalnızca Gizlilik sayfasına kaydedilmiş yazılı bir talep ya da aşağıya yazacağınız hukuki bir gerekçe ile silin.'))}</dd>
      <dt>${esc(L('Open claims', 'Açık üstlenmeler'))}</dt><dd>${String(b.open_claims)}${b.open_claims > 0 ? ` · ${esc(L('released when erased', 'silinince bırakılır'))}` : ''}</dd>
      <dt>${esc(L('Payouts not sent', 'Gönderilmemiş ödemeler'))}</dt><dd>${String(b.payouts_pending)}</dd>
      <dt>${esc(L('Payouts sent', 'Gönderilmiş ödemeler'))}</dt><dd>${String(b.payouts_sent)}${b.payouts_sent > 0 ? ` · ${esc(L('ID number and address stay sealed for the tax documents', 'kimlik no ve adres vergi belgeleri için şifreli kalır'))}` : ''}</dd>
    </dl>`;
  const what = `<ul>
      <li>${esc(L('Removed from the working database: name, ID number, phone, email, address, city, IBAN, tax details, identity checks, documents, requests.', 'Çalışan veritabanından kaldırılır: ad soyad, kimlik no, telefon, e-posta, adres, şehir, IBAN, vergi bilgileri, kimlik doğrulamaları, belgeler, talepler.'))}</li>
      <li>${esc(L('Kept, as the law requires: payouts and the journal, tied to an account ID that no longer names anyone.', 'Mevzuat gereği kalır: ödemeler ve yevmiye; artık kimseyi göstermeyen bir hesap kimliğine bağlı olarak.'))}</li>
      <li>${esc(L(`Sealed into the archive for ${String(years)} years: one encrypted copy of what was removed, and the documents still in storage. A criminal-record file is destroyed, never archived.`, `${String(years)} yıl için arşive mühürlenir: kaldırılanların şifreli bir kopyası ve depoda duran belgeler. Adli sicil kaydı dosyası arşivlenmez, yok edilir.`))}</li>
      <li>${esc(L('The agent’s personal data is removed and they are emailed that it was done. Unless banned, they may apply again later.', 'Görevlinin kişisel verileri kaldırılır ve işlemin yapıldığı e-postayla bildirilir. Yasaklı değilse daha sonra yeniden başvurabilir.'))}</li>
    </ul>`;
  const forms = !isAdmin
    ? `<p class="panel">${esc(L('Only an owner or admin can erase or refuse.', 'Yalnızca sahip ya da yönetici silebilir veya reddedebilir.'))}</p>`
    : !fresh
      ? confirmFirst(`${path}/erase`)
      : `${
          blocked
            ? `<p class="error">${esc(L('Payouts are waiting. Send them first (Money → Payouts), or refuse for now and say so: erasing would remove the IBAN they are paid to.', 'Bekleyen ödemeler var. Önce onları gönderin (Para → Ödemeler) ya da şimdilik reddedip nedenini yazın: silme, ödemenin yapılacağı IBAN’ı da kaldırır.'))}</p>`
            : `<form method="post" action="${path}/erase" class="stack danger-zone">
                 <h2>${esc(L('Erase', 'Sil'))}</h2>
                 <label>${esc(L('Ground (kept with the archive and the audit log)', 'Gerekçe (arşivle ve denetim kaydıyla birlikte saklanır)'))} <input name="reason" required minlength="3" maxlength="300" value="${attr(r ? L('Data subject’s request', 'İlgili kişinin talebi') : '')}"></label>
                 <label>${esc(L('Type SİL to confirm', 'Onaylamak için SİL yazın'))} <input name="confirm" required autocomplete="off" pattern="SİL|SIL|sil"></label>
                 <p class="hint">${esc(L('This can’t be undone from here. The sealed copy is not a way back: it exists for courts, authorities and claims.', 'Bu işlem buradan geri alınamaz. Mühürlü kopya bir geri dönüş yolu değildir: mahkemeler, kurumlar ve uyuşmazlıklar için vardır.'))}</p>
                 <div><button class="danger" type="submit">${esc(L('Erase this agent’s personal data', 'Bu görevlinin kişisel verilerini sil'))}</button></div>
               </form>`
        }
        ${
          r
            ? `<form method="post" action="${path}/erase/refuse" class="stack">
                 <h2>${esc(L('Refuse the request', 'Talebi reddet'))}</h2>
                 <label>${esc(L('Reason (the agent is emailed exactly this)', 'Gerekçe (görevliye aynen e-postayla gider)'))} <input name="reason" required minlength="10" maxlength="300" list="refuse-words"></label>
                 <datalist id="refuse-words">
                   <option value="${attr(L('Payouts are waiting to be sent to you; we will erase your data once they are paid. Ask again after that.', 'Size gönderilmeyi bekleyen ödemeler var; ödendikten sonra verilerinizi sileceğiz. Sonrasında yeniden talep edin.'))}">
                   <option value="${attr(L('A delivery you reported is under review; we must keep your data until it is decided.', 'Bildirdiğiniz bir teslim incelemede; karar verilene kadar verilerinizi saklamak zorundayız.'))}">
                 </datalist>
                 <p class="hint">${esc(L('A refusal must rest on the law (KVKK art. 7, 13): say which obligation stops you, and when they can ask again.', 'Ret hukuka dayanmalıdır (KVKK m.7, 13): hangi yükümlülüğün engel olduğunu ve ne zaman yeniden başvurabileceğini yazın.'))}</p>
                 <div><button class="secondary" type="submit">${esc(L('Refuse', 'Reddet'))}</button></div>
               </form>`
            : ''
        }`;
  return layout(
    L('Erase personal data', 'Kişisel verileri sil'),
    { ...nav, current: 'agents' },
    `${crumbs([`<a href="/agents">Agents</a>`, `<a href="${path}" translate="no">${esc(agent.legal_name ?? '—')}</a>`, `<span translate="no">${esc(L('Erase', 'Sil'))}</span>`])}
     <div translate="no"><h1>${esc(L('Erase personal data', 'Kişisel verileri sil'))}</h1>
       <p class="lede">${esc(L('Carry out or refuse a request to be erased. A request is answered within thirty days (KVKK art. 13).', 'Silme talebini yerine getirin ya da reddedin. Talep otuz gün içinde yanıtlanır (KVKK m.13).'))}</p></div>
     ${error(errorText)}
     <div translate="no">
       <div class="panel">${facts}</div>
       <div class="panel"><h2>${esc(L('What erasing does', 'Silme ne yapar'))}</h2>${what}<p class="hint"><a href="/guide/erasure">${esc(L('Handbook: erasure and the sealed archive', 'El kitabı: silme ve mühürlü arşiv'))}</a></p></div>
       ${forms}
     </div>`,
  );
}

// ---- The sealed archive -----------------------------------------------------------------------------

const size = (bytes: number) =>
  bytes > 1024 * 1024
    ? `${(bytes / 1024 / 1024).toFixed(1)} MB`
    : `${String(Math.ceil(bytes / 1024))} KB`;

export function archiveList(
  nav: Nav,
  list: ArchiveEntry[],
  term: string,
  noticeText: string | null,
): string {
  const sealedCount = list.filter((a) => !a.purged_at).length;
  const purgedCount = list.filter((a) => Boolean(a.purged_at)).length;
  const totalFiles = list.reduce((sum, a) => sum + a.files.length, 0);
  const pendingFiles = list.reduce((sum, a) => sum + a.files_pending, 0);
  const rows = list
    .map((a) => {
      const destroyed = Boolean(a.purged_at);
      return `<tr data-archive-state="${destroyed ? 'destroyed' : 'sealed'}">
        <td class="audit-when">${day(a.archived_at)}</td>
        <td><div class="audit-id-row"><a class="audit-id-link" href="/privacy/archive/${attr(a.id)}" translate="no" title="${attr(a.subject_ref)}">${esc(a.subject_ref.slice(0, 13))}…</a>${copyBtn(a.subject_ref)}</div></td>
        <td>${esc(a.reason)}</td>
        <td><span class="kv-pill">${esc(a.archived_by === 'system' ? L('Account deleted at login', 'Hesap login’de silindi') : L('An admin', 'Yönetici'))}</span></td>
        <td class="num">${String(a.files.length)}${a.files_pending > 0 ? ` <span class="status pending">+${String(a.files_pending)} ${esc(L('being sealed', 'mühürleniyor'))}</span>` : ''}</td>
        <td class="num">${String(a.views)}${a.last_viewed_at ? ` <span class="hint">· ${day(a.last_viewed_at)}</span>` : ''}</td>
        <td>${destroyed ? `<span class="status expired">${esc(L('Destroyed', 'Yok edildi'))} · ${day(a.purged_at)}</span>` : `<span class="status active">${esc(L('Sealed', 'Mühürlü'))}</span> <span class="hint">${day(a.purge_at)}</span>`}</td>
        <td class="num"><a class="button secondary" href="/privacy/archive/${attr(a.id)}">${esc(destroyed ? L('View', 'Gör') : L('Open', 'İncele'))}</a></td>
      </tr>`;
    })
    .join('');
  const filterChips =
    list.length > 0
      ? `<div class="chip-bar" data-archive-filters>
          <button type="button" class="chip is-active" data-archive-filter="all">${esc(L('All', 'Tümü'))} <span>${String(list.length)}</span></button>
          <button type="button" class="chip" data-archive-filter="sealed">${esc(L('Sealed', 'Aktif mühürlü'))} <span>${String(sealedCount)}</span></button>
          <button type="button" class="chip" data-archive-filter="destroyed">${esc(L('Destroyed', 'Yok edilen'))} <span>${String(purgedCount)}</span></button>
        </div>`
      : '';
  return layout(
    L('Sealed archive', 'Mühürlü arşiv'),
    { ...nav, current: 'privacy' },
    `${notice(noticeText)}
     <div translate="no">
       ${pageHead({
         above: crumbs([
           `<a href="/privacy">${esc(L('Privacy', 'Gizlilik'))}</a>`,
           esc(L('Sealed archive', 'Mühürlü arşiv')),
         ]),
         title: esc(L('Sealed archive', 'Mühürlü arşiv')),
         lede: esc(
           L(
             'Erased records kept encrypted for a fixed statutory period to answer a court, authority, or legal dispute. This list names nobody; every opening requires a written reason, is logged, and notifies staff.',
             'Silinen veriler; mahkemeye, resmi kuruma ya da olası bir uyuşmazlığa yanıt verebilmek için yasal süre boyunca şifreli saklanır. Bu liste kimsenin adını göstermez; her açılış yazılı gerekçe gerektirir, denetim kaydına yazılır ve ekibe bildirilir.',
           ),
         ),
         actions: `<a class="button secondary" href="/guide/erasure">${icon('guide')}<span>${esc(L('Handbook: erasure & archive', 'El kitabı: silme ve arşiv'))}</span></a>`,
       })}
       ${stats([
         stat({
           label: esc(L('Total records', 'Toplam kayıt')),
           value: String(list.length),
           tone: 'info',
           icon: icon('lock'),
         }),
         stat({
           label: esc(L('Actively sealed', 'Aktif mühürlü')),
           value: String(sealedCount),
           tone: sealedCount > 0 ? 'good' : 'quiet',
           icon: icon('check'),
         }),
         stat({
           label: esc(L('Sealed files', 'Mühürlü dosya')),
           value: String(totalFiles),
           ...(pendingFiles > 0
             ? {
                 note: esc(
                   L(`${String(pendingFiles)} sealing`, `${String(pendingFiles)} mühürleniyor`),
                 ),
               }
             : {}),
           tone: pendingFiles > 0 ? 'wait' : 'quiet',
           icon: icon('file'),
         }),
         stat({
           label: esc(L('Destroyed', 'Yok edilen')),
           value: String(purgedCount),
           tone: 'quiet',
           icon: icon('clock'),
         }),
       ])}
       ${card({
         title: esc(L('Search sealed archive', 'Mühürlü arşivde ara')),
         body: `<form method="get" action="/privacy/archive" class="archive-search-form">
           <label class="archive-search-field">
             <span class="sr">${esc(L('Find', 'Bul'))}</span>
             <input name="q" maxlength="254" value="${attr(term)}" autocomplete="off" translate="no" placeholder="${attr(L('Account ID, archive ID, or previous email address…', 'Hesap kimliği, arşiv kimliği veya önceki e-posta adresi…'))}">
           </label>
           <button type="submit">${esc(L('Find', 'Ara'))}</button>
           ${term ? `<a class="button secondary" href="/privacy/archive">${esc(L('Show all', 'Tümünü göster'))}</a>` : ''}
         </form>
         <p class="hint archive-search-hint">${esc(L('Email addresses are matched via a keyed hash — the address itself is never stored in the archive index.', 'E-posta adresleri anahtarlı özetle eşleştirilir — adresin kendisi arşiv dizininde saklanmaz.'))}</p>`,
       })}
       ${card({
         title: esc(L('Archive records', 'Arşiv kayıtları')),
         count: String(list.length),
         flush: true,
         body:
           list.length === 0
             ? `<div class="panel empty"><p>${esc(term ? L('No archived record matches your search.', 'Aramanızla eşleşen arşiv kaydı bulunamadı.') : L('Nothing has been erased yet.', 'Henüz silinen bir kayıt yok.'))}</p></div>`
             : `${filterChips}<div class="table-wrap"><table data-archive-table><thead><tr><th>${esc(L('Erased', 'Silindi'))}</th><th>${esc(L('Account', 'Hesap'))}</th><th>${esc(L('Ground', 'Gerekçe'))}</th><th>${esc(L('By', 'Kim'))}</th><th class="num">${esc(L('Files', 'Dosya'))}</th><th class="num">${esc(L('Opened', 'Açılma'))}</th><th>${esc(L('Status & destruction', 'Durum ve yok edilme'))}</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>`,
       })}
     </div>`,
  );
}

export function archiveDetail(
  nav: Nav,
  a: ArchiveEntry,
  views: ArchiveView[],
  fresh: boolean,
  errorText: string | null,
  noticeText: string | null = null,
): string {
  const path = `/privacy/archive/${a.id}`;
  const gone = a.purged_at !== null;
  const reason = (id: string) =>
    `<label>${esc(L('Why you are opening it (case or letter number, who asked)', 'Neden açıyorsunuz (dosya ya da yazı numarası, kim istedi)'))} <input name="reason" required minlength="10" maxlength="300" autocomplete="off" id="${id}" translate="no" placeholder="${attr(L('e.g. Court request 2026/123 — Ankara 4th Civil Court', 'Örn. Mahkeme müzekkeresi 2026/123 — Ankara 4. Asliye Hukuk'))}"></label>`;
  const open = gone
    ? card({
        title: esc(L('Content destroyed', 'İçerik yok edildi')),
        body: `<p>${esc(L('This record’s retention period ended and its encrypted content was permanently destroyed. Only the audit metadata remains.', 'Bu kaydın saklama süresi doldu ve şifreli içeriği kalıcı olarak yok edildi. Yalnızca denetim üstverisi kaldı.'))}</p>`,
      })
    : !fresh
      ? card({
          title: esc(L('Re-authentication required', 'Yeniden doğrulama gerekiyor')),
          body: confirmFirst(path),
        })
      : `${card({
          title: esc(L('Download record as plain text', 'Kaydı düz metin olarak indir')),
          body: `<form method="post" action="${path}/download" class="stack">
            ${reason('why-record')}
            <p class="hint">${esc(L('Your name, timestamp, and reason are logged to the immutable audit log and emailed to staff before the file is generated. Delete the downloaded copy once the matter is resolved.', 'Dosya oluşturulmadan önce adınız, zaman ve bu gerekçe değiştirilemez denetim kaydına yazılır ve ekibe e-postayla bildirilir. İşlem bitince indirilen kopyayı silin.'))}</p>
            <div><button type="submit">${icon('download')}<span>${esc(L('Open and download', 'Aç ve indir'))}</span></button></div>
          </form>`,
        })}
        ${
          a.files.length === 0
            ? ''
            : card({
                title: esc(L('Sealed files', 'Mühürlü dosyalar')),
                count: String(a.files.length),
                body: a.files
                  .map(
                    (f, i) => `<form method="post" action="${path}/file" class="stack ask-row">
                      <input type="hidden" name="ref" value="${attr(f.ref)}">
                      <p><strong>${esc(L(...(DOCUMENT_NAME[f.name] ?? [f.name, f.name])))}</strong> <span class="hint">${esc(f.type)} · ${size(f.size)}</span></p>
                      ${reason(`why-file-${String(i)}`)}
                      <div><button class="secondary" type="submit">${icon('download')}<span>${esc(L('Open and download file', 'Dosyayı aç ve indir'))}</span></button></div>
                    </form>`,
                  )
                  .join(''),
              })
        }
        ${a.files_pending > 0 ? `<p class="hint">${esc(L(`${String(a.files_pending)} file(s) are still being sealed; they appear here within ten minutes.`, `${String(a.files_pending)} dosya hâlâ mühürleniyor; on dakika içinde burada görünür.`))}</p>` : ''}`;
  const log =
    views.length === 0
      ? `<p class="hint">${esc(L('Nobody has opened this record.', 'Bu kaydı henüz kimse açmadı.'))}</p>`
      : `<div class="table-wrap"><table><thead><tr><th>${esc(L('When', 'Ne zaman'))}</th><th>${esc(L('Who', 'Kim'))}</th><th>${esc(L('What', 'Ne'))}</th><th>${esc(L('Why', 'Neden'))}</th></tr></thead><tbody>${views
          .map(
            (v) =>
              `<tr><td>${moment(v.viewed_at)}</td><td><code>${esc(v.staff_id.slice(0, 13))}</code></td><td><span class="kv-pill">${esc(v.what === 'file' ? L('File', 'Dosya') : L('Record', 'Kayıt'))}</span></td><td>${esc(v.reason)}</td></tr>`,
          )
          .join('')}</tbody></table></div>`;
  const sidebar = card({
    title: esc(L('Record metadata', 'Kayıt bilgileri')),
    body: `<dl class="partner-kv">
      <div class="partner-kv-item"><dt>${esc(L('Archive ID', 'Arşiv kimliği'))}</dt><dd class="kv-copy-row"><code class="kv-code">${esc(a.id)}</code>${copyBtn(a.id)}</dd></div>
      <div class="partner-kv-item"><dt>${esc(L('Account ID', 'Hesap kimliği'))}</dt><dd class="kv-copy-row"><code class="kv-code">${esc(a.subject_ref)}</code>${copyBtn(a.subject_ref)}</dd></div>
      <div class="partner-kv-item"><dt>${esc(L('Erased', 'Silindi'))}</dt><dd>${moment(a.archived_at)}</dd></div>
      <div class="partner-kv-item"><dt>${esc(L('Ground', 'Gerekçe'))}</dt><dd>${esc(a.reason)}</dd></div>
      <div class="partner-kv-item"><dt>${esc(L('By', 'Kim'))}</dt><dd><code class="kv-code">${esc(a.archived_by)}</code></dd></div>
      <div class="partner-kv-item"><dt>${esc(L('Request', 'Talep'))}</dt><dd class="kv-copy-row">${a.request_id ? `<code class="kv-code">${esc(a.request_id)}</code>${copyBtn(a.request_id)}` : '<span class="hint">—</span>'}</dd></div>
      <div class="partner-kv-item"><dt>${esc(L('Destroyed on', 'Yok edilme tarihi'))}</dt><dd>${gone ? `<span class="status expired">${esc(L('Destroyed', 'Yok edildi'))} · ${day(a.purged_at)}</span>` : day(a.purge_at)}</dd></div>
    </dl>`,
  });
  return layout(
    L('Sealed record', 'Mühürlü kayıt'),
    { ...nav, current: 'privacy' },
    `${notice(noticeText)}
     <div translate="no">
       ${pageHead({
         above: crumbs([
           `<a href="/privacy">${esc(L('Privacy', 'Gizlilik'))}</a>`,
           `<a href="/privacy/archive">${esc(L('Sealed archive', 'Mühürlü arşiv'))}</a>`,
           `<code>${esc(a.id.slice(0, 13))}</code>`,
         ]),
         title: esc(L('Sealed record', 'Mühürlü kayıt')),
         badge: gone
           ? `<span class="status expired">${esc(L('Destroyed', 'Yok edildi'))}</span>`
           : `<span class="status active">${esc(L('Sealed', 'Mühürlü'))}</span>`,
       })}
       ${error(errorText)}
       ${split(
         `${open}${card({ title: esc(L('Access history (Who opened it)', 'Erişim geçmişi (Kim açtı)')), count: String(views.length), flush: views.length > 0, body: log })}`,
         sidebar,
         true,
       )}
     </div>`,
  );
}

const LABEL: Record<string, [string, string]> = {
  profile: ['PROFILE', 'PROFİL'],
  identity_checks: ['IDENTITY CHECKS', 'KİMLİK DOĞRULAMALARI'],
  documents: [
    'DOCUMENTS (records; files are sealed apart)',
    'BELGELER (kayıtlar; dosyalar ayrıca mühürlü)',
  ],
  acceptances: ['ACCEPTANCES', 'ONAYLAR'],
  requests: ['REQUESTS FROM STAFF', 'PERSONELİN TALEPLERİ'],
  privacy_requests: ['DATA SUBJECT REQUESTS', 'İLGİLİ KİŞİ TALEPLERİ'],
};

const TIME_KEY = /_at$/;

function value(key: string, v: unknown): string {
  if (v === null || v === undefined || v === '') return '-';
  if (typeof v === 'number' && TIME_KEY.test(key) && v > 1_000_000_000) {
    return `${new Date((v + 3 * 3600) * 1000).toISOString().slice(0, 16).replace('T', ' ')} (TR)`;
  }
  if (typeof v === 'object') return JSON.stringify(v);
  return (typeof v === 'string' ? v : JSON.stringify(v)).replace(/[\r\n]+/g, ' ');
}

/** The opened record as a plain-text file: what an auditor, a court or the person can read. */
export function archiveText(
  a: ArchiveEntry,
  p: ArchivePayload,
  opened: { by: string; at: number; reason: string },
): string {
  const lines: string[] = [];
  const rule = '='.repeat(72);
  const put = (k: string, v: unknown) => lines.push(`  ${k.padEnd(22)} ${value(k, v)}`);
  lines.push(rule, L('EMANET · SEALED ARCHIVE RECORD', 'EMANET · MÜHÜRLÜ ARŞİV KAYDI'), rule);
  put(L('archive_id', 'arsiv_kimligi'), a.id);
  put(L('account_id', 'hesap_kimligi'), p.account_id);
  put('archived_at', p.archived_at);
  put(L('ground', 'gerekce'), p.reason);
  put(
    L('destroyed_on', 'yok_edilme'),
    new Date((a.purge_at + 3 * 3600) * 1000).toISOString().slice(0, 10),
  );
  lines.push('');
  put(L('opened_by', 'acan'), opened.by);
  put('opened_at', opened.at);
  put(L('opened_why', 'acma_nedeni'), opened.reason);
  lines.push(
    '',
    L(
      'CONFIDENTIAL. Personal data under KVKK. Use only for the reason above; delete when done.',
      'GİZLİDİR. KVKK kapsamında kişisel veri içerir. Yalnızca yukarıdaki gerekçe için kullanın; iş bitince silin.',
    ),
    '',
  );
  const section = (key: keyof typeof LABEL, rows: Record<string, unknown>[]) => {
    lines.push('-'.repeat(72), L(...(LABEL[key] ?? [key, key])), '-'.repeat(72));
    if (rows.length === 0) lines.push(`  ${L('(none)', '(yok)')}`);
    rows.forEach((row, i) => {
      if (rows.length > 1) lines.push(`  [${String(i + 1)}]`);
      for (const [k, v] of Object.entries(row)) put(k, v);
    });
    lines.push('');
  };
  section('profile', [p.profile]);
  section('identity_checks', p.identity_checks);
  section('documents', p.documents);
  section('acceptances', p.acceptances);
  section('requests', p.requests);
  section('privacy_requests', p.privacy_requests);
  if (a.files.length > 0) {
    lines.push(
      '-'.repeat(72),
      L('SEALED FILES (download each apart)', 'MÜHÜRLÜ DOSYALAR (ayrı ayrı indirilir)'),
      '-'.repeat(72),
    );
    for (const f of a.files) lines.push(`  ${f.name} · ${f.type} · ${String(f.size)} bytes`);
    lines.push('');
  }
  lines.push(rule);
  return `${lines.join('\r\n')}\r\n`;
}

const HOLD_KIND: Record<Hold['subject_kind'], [string, string]> = {
  agent: ['Agent', 'Görevli'],
  case: ['Case', 'Vaka'],
  onboarding: ['Company application', 'Şirket başvurusu'],
};

/** Legal holds: what automatic deletion must leave alone while a dispute is open. */
export function holdsPage(
  nav: Nav,
  list: Hold[],
  fresh: boolean,
  errorText: string | null,
  noticeText: string | null,
): string {
  const open = list.filter((h) => h.released_at === null);
  const closed = list.filter((h) => h.released_at !== null);
  const kind = (h: Hold) => L(...HOLD_KIND[h.subject_kind]);
  const openRows = open
    .map(
      (h) => `<tr>
        <td>${esc(kind(h))}</td>
        <td><code>${esc(h.subject_ref)}</code>${copyBtn(h.subject_ref)}</td>
        <td>${esc(h.reason)}</td>
        <td>${day(h.set_at)}</td>
        <td>${
          fresh
            ? `<form method="post" action="/privacy/holds/${attr(h.id)}/release" class="inline">
                 <label><span class="sr">${esc(L('Reason to lift', 'Kaldırma gerekçesi'))}</span><input name="reason" required minlength="3" maxlength="300" placeholder="${attr(L('Why it can be lifted', 'Neden kaldırılabilir'))}"></label>
                 <button class="secondary" type="submit">${esc(L('Lift', 'Kaldır'))}</button>
               </form>`
            : confirmFirst('/privacy/holds')
        }</td>
      </tr>`,
    )
    .join('');
  const closedRows = closed
    .map(
      (h) => `<tr>
        <td>${esc(kind(h))}</td>
        <td><code>${esc(h.subject_ref)}</code>${copyBtn(h.subject_ref)}</td>
        <td>${esc(h.reason)}</td>
        <td>${day(h.set_at)} → ${h.released_at ? day(h.released_at) : ''}</td>
        <td>${esc(h.release_reason ?? '')}</td>
      </tr>`,
    )
    .join('');
  const form = fresh
    ? `<form method="post" action="/privacy/holds" class="stack">
         <div class="grid2">
           <label>${esc(L('What', 'Neyi'))} <select name="kind">
             <option value="agent">${esc(L('Agent (account ID)', 'Görevli (hesap kimliği)'))}</option>
             <option value="case">${esc(L('Case (case ID)', 'Vaka (vaka kimliği)'))}</option>
             <option value="onboarding">${esc(L('Company application (ID)', 'Şirket başvurusu (kimlik)'))}</option>
           </select></label>
           <label>${esc(L('ID', 'Kimlik'))} <input name="ref" required maxlength="100" autocomplete="off"></label>
         </div>
         <label>${esc(L('Reason (a file number helps)', 'Gerekçe (dosya numarası yardımcı olur)'))} <input name="reason" required minlength="3" maxlength="300"></label>
         <div><button type="submit">${esc(L('Place the hold', 'Tutmayı başlat'))}</button></div>
       </form>`
    : confirmFirst('/privacy/holds');
  return layout(
    L('Legal holds', 'Yasal tutma'),
    { ...nav, current: 'privacy' },
    `${notice(noticeText)}${errorText ? error(errorText) : ''}
     ${crumbs([`<a href="/privacy">Privacy</a>`, `<span translate="no">${esc(L('Legal holds', 'Yasal tutma'))}</span>`])}
     <div translate="no">
       <h1>${esc(L('Legal holds', 'Yasal tutma'))}</h1>
       <p class="lede">${esc(L('While a dispute or an investigation is open, a hold keeps the automatic deletions away from one agent, case or company application: files, addresses, the sealed archive, and erasure itself. Placing and lifting a hold need a reason and are recorded.', 'Bir uyuşmazlık ya da soruşturma sürerken tutma, bir görevli, vaka ya da şirket başvurusunu otomatik silmelerden korur: dosyalar, adresler, mühürlü arşiv ve silmenin kendisi. Tutmayı başlatmak ve kaldırmak gerekçe ister ve kaydedilir.'))}</p>
       <h2>${esc(L('Open holds', 'Açık tutmalar'))}</h2>
       ${
         open.length === 0
           ? `<p class="panel">${esc(L('Nothing is held.', 'Tutulan bir şey yok.'))}</p>`
           : `<div class="table-wrap"><table><thead><tr><th>${esc(L('What', 'Ne'))}</th><th>${esc(L('ID', 'Kimlik'))}</th><th>${esc(L('Reason', 'Gerekçe'))}</th><th>${esc(L('Since', 'Tarih'))}</th><th></th></tr></thead><tbody>${openRows}</tbody></table></div>`
       }
       <h2>${esc(L('Place a hold', 'Tutma başlat'))}</h2>
       ${form}
       <p class="hint">${esc(L('A held erasure request stays open: answer it, citing the hold. When a hold is lifted, the next nightly run applies the retention rules again; an erasure the hold refused isn’t redone on its own.', 'Tutulan bir silme talebi açık kalır: tutmaya dayanarak yanıtlayın. Tutma kalkınca bir sonraki gece çalışması saklama kurallarını yeniden uygular; tutmanın reddettiği silme kendiliğinden yapılmaz.'))}</p>
       ${
         closed.length === 0
           ? ''
           : `<h2>${esc(L('Lifted', 'Kaldırılanlar'))}</h2><div class="table-wrap"><table><thead><tr><th>${esc(L('What', 'Ne'))}</th><th>${esc(L('ID', 'Kimlik'))}</th><th>${esc(L('Reason', 'Gerekçe'))}</th><th>${esc(L('Held', 'Tutuldu'))}</th><th>${esc(L('Lifted because', 'Kaldırma gerekçesi'))}</th></tr></thead><tbody>${closedRows}</tbody></table></div>`
       }
     </div>`,
  );
}

/** The agent's page: whether the account is under a legal hold, and a way to set or lift one. */
export function holdPanel(
  agentId: string,
  hold: Hold | null,
  canChange: boolean,
  fresh: boolean,
): string {
  if (!canChange) return '';
  const back = `<input type="hidden" name="back" value="/agents/${attr(agentId)}">`;
  if (hold) {
    return `<div class="panel" translate="no"><h2>${esc(L('Legal hold', 'Yasal tutma'))}</h2>
      <p>${icon('lock')} ${esc(L('Held since', 'Tutma tarihi'))} ${day(hold.set_at)}: ${esc(hold.reason)}. ${esc(L('Automatic deletion, the sealed archive’s destruction and erasure leave this agent alone.', 'Otomatik silme, mühürlü arşivin yok edilmesi ve silme bu görevliye dokunmaz.'))}</p>
      ${
        fresh
          ? `<form method="post" action="/privacy/holds/${attr(hold.id)}/release" class="stack">${back}
               <label>${esc(L('Reason to lift', 'Kaldırma gerekçesi'))} <input name="reason" required minlength="3" maxlength="300"></label>
               <div><button class="secondary" type="submit">${esc(L('Lift the hold', 'Tutmayı kaldır'))}</button></div>
             </form>`
          : confirmFirst(`/agents/${agentId}`)
      }</div>`;
  }
  return `<div translate="no"><h2>${esc(L('Legal hold', 'Yasal tutma'))}</h2>
    ${
      fresh
        ? `<form method="post" action="/privacy/holds" class="stack">${back}
             <input type="hidden" name="kind" value="agent"><input type="hidden" name="ref" value="${attr(agentId)}">
             <label>${esc(L('Reason (a file number helps)', 'Gerekçe (dosya numarası yardımcı olur)'))} <input name="reason" required minlength="3" maxlength="300"></label>
             <p class="hint">${esc(L('Use this while a dispute or an investigation may need this person’s data. It stops deletion, not the request.', 'Bir uyuşmazlık ya da soruşturma bu kişinin verisini gerektirebilirse kullanın. Silmeyi durdurur, talebi değil.'))}</p>
             <div><button class="secondary" type="submit">${esc(L('Place a legal hold', 'Yasal tutma başlat'))}</button></div>
           </form>`
        : confirmFirst(`/agents/${agentId}`)
    }</div>`;
}

const RETENTION_TEXT: Record<RetentionRow['key'], [string, string, string, string]> = {
  failed_evidence: [
    'Photos of claims that delivered nothing',
    'Teslimatla sonuçlanmayan taleplerin fotoğrafları',
    'After the claim closes',
    'Talep kapandıktan sonra',
  ],
  delivered_evidence: [
    'Photos of deliveries',
    'Teslimat fotoğrafları',
    'After the claim closes (commercial records retention)',
    'Talep kapandıktan sonra (ticari kayıt saklama süresi)',
  ],
  abandoned_documents: [
    'Documents of companies that never became partners',
    'Ortak olmayan şirketlerin belgeleri',
    'After the application ends',
    'Başvuru sona erdikten sonra',
  ],
  partner_documents: [
    'Documents of partners',
    'Ortakların belgeleri',
    'After approval (commercial records retention)',
    'Onaydan sonra (ticari kayıt saklama süresi)',
  ],
  agent_documents: [
    'Applicants’ e-Devlet documents nobody decided on',
    'Kimsenin karara bağlamadığı başvuru e-Devlet belgeleri',
    'After upload',
    'Yüklemeden sonra',
  ],
  case_places: [
    'Debtors’ street addresses on closed cases',
    'Kapanan vakalardaki borçlu adresleri',
    'After the case closes',
    'Vaka kapandıktan sonra',
  ],
  support: [
    'Support tickets',
    'Destek talepleri',
    'After the ticket closes',
    'Talep kapandıktan sonra',
  ],
  invitation_requests: [
    'Invitation requests from people without an organization',
    'Kurumu olmayanların davet istekleri',
    'After staff answer the request',
    'İstek yanıtlandıktan sonra',
  ],
  archive: [
    'Sealed archive of erased agents',
    'Silinen görevlilerin mühürlü arşivi',
    'After erasure',
    'Silmeden sonra',
  ],
};

/** What the cron deletes on its own, and how much the next run takes. */
export function retentionPage(nav: Nav, o: RetentionOverview): string {
  const rows = o.rows
    .map((r) => {
      const t = RETENTION_TEXT[r.key];
      return `<tr>
        <td>${esc(L(t[0], t[1]))}</td>
        <td>${esc(L(t[2], t[3]))}</td>
        <td>${String(r.days)} ${esc(L('days', 'gün'))}</td>
        <td>${String(r.due)}</td>
        <td>${r.held > 0 ? `<span class="status pending">${String(r.held)}</span>` : '0'}</td>
      </tr>`;
    })
    .join('');
  return layout(
    L('What is deleted when', 'Ne zaman ne silinir'),
    { ...nav, current: 'privacy' },
    `${crumbs([`<a href="/privacy">Privacy</a>`, `<span translate="no">${esc(L('What is deleted when', 'Ne zaman ne silinir'))}</span>`])}
     <div translate="no">
       <h1>${esc(L('What is deleted when', 'Ne zaman ne silinir'))}</h1>
       <p class="lede">${esc(L('What the nightly run deletes without anyone asking. The days come from Settings → Privacy. “Next run” is how many records are past their time right now; “Held” are past their time but kept by a legal hold.', 'Gece çalışmasının kimse istemeden sildikleri. Gün sayıları Ayarlar → Gizlilik’ten gelir. “Sonraki çalışma”, süresi şu an dolmuş kayıt sayısıdır; “Tutulan”, süresi dolmuş ama yasal tutma altında kalanlardır.'))}</p>
       <div class="table-wrap"><table><thead><tr><th>${esc(L('Data', 'Veri'))}</th><th>${esc(L('Counted from', 'Başlangıç'))}</th><th>${esc(L('Kept', 'Saklama'))}</th><th>${esc(L('Next run', 'Sonraki çalışma'))}</th><th>${esc(L('Held', 'Tutulan'))}</th></tr></thead><tbody>${rows}</tbody></table></div>
       <p class="hint">${esc(L('Files queued for deletion that storage still holds:', 'Silinmek üzere kuyruğa alınmış, depoda hâlâ duran dosya:'))} ${String(o.files_waiting)}. ${esc(L('Open legal holds:', 'Açık yasal tutma:'))} <a href="/privacy/holds">${String(o.open_holds)}</a>.</p>
     </div>`,
  );
}

const CATEGORY: Record<string, [string, string]> = {
  payment: ['Payment', 'Ödeme'],
  delivery: ['Delivery', 'Teslimat'],
  account: ['Account', 'Hesap'],
  technical: ['Technical', 'Teknik'],
  other: ['Other', 'Diğer'],
  case: ['Case', 'Vaka'],
  invoice: ['Invoice', 'Fatura'],
  integration: ['Integration', 'Entegrasyon'],
};
const category = (key: string) => {
  const t = CATEGORY[key];
  return t ? L(t[0], t[1]) : key;
};
const TICKET_STATUS: Record<TicketRow['status'], [string, string]> = {
  open: ['Waiting for us', 'Bizi bekliyor'],
  answered: ['Waiting for them', 'Onları bekliyor'],
  closed: ['Closed', 'Kapalı'],
};
const who = (kind: TicketRow['requester_kind']) =>
  kind === 'agent' ? L('Agent', 'Görevli') : L('Company', 'Şirket');

/** A first-answer time, rounded so it reads at a glance. */
function took(seconds: number | null): string {
  if (seconds === null) return '—';
  if (seconds < 3600) return data(L('under 1 h', '1 saatten az'));
  const hours = Math.round(seconds / 3600);
  if (hours < 48) return data(`${String(hours)} ${L('h', 'sa')}`);
  return data(`${String(Math.round(seconds / 86_400))} ${L('d', 'gün')}`);
}

/**
 * How soon each side and category got a first answer, last 30 days (core `answerTimes`). A
 * ticket still waiting counts with its wait so far, so a backlog shows here at once.
 */
function answerTimesPanel(times: AnswerTimes[] | null): string {
  if (times === null) return '';
  const title = esc(L('Answer times, last 30 days', 'Yanıt süreleri, son 30 gün'));
  if (times.every((t) => t.opened === 0)) {
    return card({
      title,
      body: `<p>${esc(L('No questions in the last 30 days.', 'Son 30 günde soru gelmedi.'))}</p>`,
    });
  }
  const rows = times
    .filter((t) => t.opened > 0)
    .map((t) => {
      const name =
        t.category === null ? `<strong>${esc(who(t.kind))}</strong>` : esc(category(t.category));
      const share =
        t.within_day === null ? '—' : data(`${String(Math.round(t.within_day * 100))}%`);
      return `<tr${t.category === null ? ' class="total"' : ''}>
        <td>${name}</td>
        <td class="num">${String(t.opened)}</td>
        <td class="num">${String(t.answered)}</td>
        <td class="num">${t.waiting > 0 ? `<span class="status open">${String(t.waiting)}</span>` : '0'}</td>
        <td class="num">${took(t.median)}</td>
        <td class="num">${took(t.p75)}</td>
        <td class="num">${share}</td>
        <td class="num">${t.rated ? data(L(`${String(t.helped ?? 0)} of ${String(t.rated)}`, `${String(t.rated)} işaretten ${String(t.helped ?? 0)}`)) : '—'}</td>
      </tr>`;
    })
    .join('');
  return card({
    title,
    flush: true,
    body: `<div class="table-wrap"><table><thead><tr><th>${esc(L('From', 'Kimden'))}</th><th class="num">${esc(L('Opened', 'Açılan'))}</th><th class="num">${esc(L('Answered', 'Yanıtlanan'))}</th><th class="num">${esc(L('Waiting', 'Bekleyen'))}</th><th class="num">${esc(L('Median', 'Ortanca'))}</th><th class="num">${esc(L('3 in 4 within', '4’te 3’ü'))}</th><th class="num">${esc(L('Within a day', 'Bir gün içinde'))}</th><th class="num">${esc(L('Helped', 'İşe yaradı'))}</th></tr></thead><tbody>${rows}</tbody></table></div>`,
    foot: `<span>${esc(L('Time to the first answer from staff. A question still waiting counts with how long it has waited so far; a note is not an answer; one the sender closed before any answer is left out.', 'Personelin ilk yanıtına kadar geçen süre. Hâlâ bekleyen bir soru, şimdiye kadar beklediği süreyle sayılır; iç not yanıt sayılmaz; yanıt verilmeden gönderenin kapattığı sorular dışarıda kalır.'))}</span>`,
  });
}

/** The support inbox: what waits for staff first, the oldest on top. */
export function supportInbox(
  nav: Nav,
  list: TicketRow[],
  filter: { status: string; kind: string; mine: boolean },
  staffId: string,
  now: number,
  noticeText: string | null,
  times: AnswerTimes[] | null = null,
): string {
  const link = (label: string, query: Record<string, string>, on: boolean) => {
    const q = new URLSearchParams(query).toString();
    return { href: `/support${q ? `?${q}` : ''}`, label: esc(label), current: on };
  };
  const filters = tabs('Views', [
    link(L('Active', 'Açık'), {}, filter.status === 'active' && !filter.kind && !filter.mine),
    link(L('Waiting for us', 'Bizi bekleyen'), { status: 'open' }, filter.status === 'open'),
    link(L('Mine', 'Benim'), { mine: '1' }, filter.mine),
    link(L('Agents', 'Görevliler'), { kind: 'agent' }, filter.kind === 'agent'),
    link(L('Companies', 'Şirketler'), { kind: 'partner' }, filter.kind === 'partner'),
    link(L('Closed', 'Kapalı'), { status: 'closed' }, filter.status === 'closed'),
  ]);
  const rows = list
    .map((t) => {
      const waiting = t.status === 'open' ? Math.max(0, now - t.updated_at) : 0;
      const hours = Math.floor(waiting / 3600);
      return `<tr>
        <td><a href="/support/${attr(t.id)}">${esc(t.subject)}</a></td>
        <td>${esc(who(t.requester_kind))}${t.who ? `: ${data(t.who)}` : ''}</td>
        <td>${esc(category(t.category))}</td>
        <td><span class="status ${t.status === 'answered' ? 'pending' : t.status === 'closed' ? 'expired' : 'open'}">${esc(L(...TICKET_STATUS[t.status]))}</span></td>
        <td>${t.assigned_to ? (t.assigned_to === staffId ? esc(L('You', 'Siz')) : esc(t.assigned_to.slice(0, 8))) : '—'}</td>
        <td class="num">${String(t.messages)}</td>
        <td>${moment(t.updated_at)}${t.status === 'open' && hours >= 24 ? ` <span class="status expired">${esc(lasting(waiting))}</span>` : ''}</td>
      </tr>`;
    })
    .join('');
  return layout(
    L('Support', 'Destek'),
    { ...nav, current: 'support' },
    `${notice(noticeText)}
     <div translate="no">
       ${pageHead({
         title: esc(L('Support', 'Destek')),
         lede: esc(
           L(
             'Questions from agents (Saha) and companies (Kurumsal). A reply emails them that an answer is waiting; the text stays here.',
             'Görevlilerden (Saha) ve şirketlerden (Kurumsal) gelen sorular. Yanıt, e-postayla yalnızca cevap beklediğini bildirir; metin burada kalır.',
           ),
         ),
         actions: `<a class="button secondary" href="/support/replies">${esc(L('Saved replies', 'Kayıtlı yanıtlar'))}</a>`,
       })}
       ${(() => {
         const open = list.filter((t) => t.status === 'open');
         const oldestSeconds = Math.max(...open.map((t) => now - t.updated_at), 0);
         const oldest = Math.floor(oldestSeconds / 3600);
         const side = (kind: 'agent' | 'partner') =>
           times?.find((x) => x.kind === kind && x.category === null);
         const took = (secs: number | null | undefined) =>
           secs === null || secs === undefined
             ? '—'
             : secs < 3600
               ? L('<1 h', '<1 sa')
               : `${String(Math.round(secs / 3600))} ${L('h', 'sa')}`;
         return stats([
           stat({
             label: esc(L('Waiting for us', 'Bizi bekleyen')),
             value: String(open.length),
             tone: open.length > 0 ? 'wait' : 'quiet',
             href: '/support?status=open',
           }),
           stat({
             label: esc(L('Oldest waiting', 'En uzun bekleyen')),
             // In hours for a day or two, then in days: "498888 h" helps nobody.
             value: open.length === 0 ? '—' : esc(lasting(oldestSeconds)),
             tone: oldest >= 24 ? 'alert' : 'quiet',
           }),
           stat({
             label: esc(L('Agents: median first answer', 'Görevliler: ortanca ilk yanıt')),
             value: esc(took(side('agent')?.median)),
             note: esc(L('Last 30 days', 'Son 30 gün')),
           }),
           stat({
             label: esc(L('Companies: median first answer', 'Şirketler: ortanca ilk yanıt')),
             value: esc(took(side('partner')?.median)),
             note: esc(L('Last 30 days', 'Son 30 gün')),
           }),
         ]);
       })()}
       <section class="card flush">${filters}<div class="card-body">${
         list.length === 0
           ? `<p class="panel">${esc(L('Nothing here.', 'Burada bir şey yok.'))}</p>`
           : `<div class="table-wrap"><table><thead><tr><th>${esc(L('Subject', 'Konu'))}</th><th>${esc(L('From', 'Kimden'))}</th><th>${esc(L('Kind', 'Tür'))}</th><th>${esc(L('Status', 'Durum'))}</th><th>${esc(L('Assigned', 'Atanan'))}</th><th class="num">${esc(L('Messages', 'Mesaj'))}</th><th>${esc(L('Updated', 'Güncelleme'))}</th></tr></thead><tbody>${rows}</tbody></table></div>`
       }</div></section>
       ${answerTimesPanel(times)}
     </div>`,
  );
}

/**
 * Saved replies: answers staff give often, kept in core and edited under Support → Saved replies.
 * The text is Turkish because the people who write to us are; staff change it before sending.
 * Choosing one reloads the page with the text in the reply box (no script). This list is used
 * only when core has none to give (before core's migration 0015 is deployed).
 */
const BUILT_IN: {
  key: string;
  label: [string, string];
  for?: 'agent' | 'partner';
  text: string;
}[] = [
  {
    key: 'looking',
    label: ['We are looking into it', 'İnceliyoruz'],
    text: 'Merhaba,\n\nMesajınızı aldık ve inceliyoruz. Sonucu buradan bildireceğiz.\n\nEmanet Destek',
  },
  {
    key: 'payment-when',
    label: ['When a payment arrives', 'Ödeme ne zaman gelir'],
    for: 'agent',
    text: 'Merhaba,\n\nÖdemeniz, araç yediemine teslim edildikten ve alacaklı ödemesini yaptıktan sonra adınıza kayıtlı IBAN’a gönderilir. Güncel durumu Emanet Saha’da Kazançlar bölümünde görebilirsiniz; her ödemenin özeti oradan indirilebilir.\n\nEmanet Destek',
  },
  {
    key: 'documents',
    label: ['A document is missing or unreadable', 'Belge eksik ya da okunmuyor'],
    for: 'agent',
    text: 'Merhaba,\n\nTeslimi onaylayabilmemiz için çekici tutanağı ve yediemin makbuzunun, plaka ve şasi numarası okunacak şekilde çekilmiş fotoğraflarına ihtiyacımız var. Lütfen İşlerim bölümünden aracı açıp belgeleri yeniden yükleyin.\n\nEmanet Destek',
  },
  {
    key: 'application',
    label: ['Where an application stands', 'Başvuru ne durumda'],
    for: 'agent',
    text: 'Merhaba,\n\nBaşvurunuz bize ulaştı. Sıradaki adım kısa bir görüntülü görüşme: sizi kayıtlı cep telefonunuzdan arayacağız. Görüşmede T.C. kimlik kartınızı ve IBAN’ın adınıza olduğunu gösteren banka uygulamanızı hazır bulundurun.\n\nEmanet Destek',
  },
  {
    key: 'e-invoice',
    label: ['The e-invoice', 'e-Fatura'],
    for: 'partner',
    text: 'Merhaba,\n\nResmî fatura e-Fatura sistemi üzerinden muhasebenize iletilir. Emanet Kurumsal’daki Faturalar sayfası faturalanan araçları listeler; aynı listeyi CSV olarak indirebilirsiniz. e-Fatura size ulaşmadıysa fatura numarasını yazın, kontrol edelim.\n\nEmanet Destek',
  },
  {
    key: 'case-status',
    label: ['Where a case stands', 'Dosya ne durumda'],
    for: 'partner',
    text: 'Merhaba,\n\nDosyanın güncel aşamasını ve olanların zaman çizelgesini Emanet Kurumsal’da dosya sayfasında görebilirsiniz. Araç yediemine teslim edildiğinde tutanaklar aynı sayfaya eklenir ve sisteminize bildirim gider.\n\nEmanet Destek',
  },
  {
    key: 'solved',
    label: ['Solved, closing', 'Çözüldü, kapatıyoruz'],
    text: 'Merhaba,\n\nKonu çözüldüğü için bu mesajı kapatıyoruz. Başka bir sorunuz olursa 30 gün içinde buradan yanıt yazarak yeniden açabilirsiniz.\n\nEmanet Destek',
  },
];

/** Core's replies, or the built-in ones when core has none. */
export function repliesOrBuiltIn(list: SavedReply[] | null): SavedReply[] {
  if (list && list.length > 0) return list;
  return BUILT_IN.map((r, i) => ({
    id: r.key,
    title_en: r.label[0],
    title_tr: r.label[1],
    audience: r.for ?? 'all',
    body: r.text,
    position: i * 10,
    updated_by: 'system',
    updated_at: 0,
  }));
}

const AUDIENCE: Record<SavedReply['audience'], [string, string]> = {
  all: ['Everyone', 'Herkes'],
  agent: ['Agents (Saha)', 'Görevliler (Saha)'],
  partner: ['Companies (Kurumsal)', 'Şirketler (Kurumsal)'],
};

/** Support → Saved replies: every staff member can add, change and delete them; each change is audited. */
export function repliesPage(
  nav: Nav,
  list: SavedReply[],
  errorText: string | null,
  noticeText: string | null,
  /** What was typed into a form that came back with an error, keyed by the reply's id or 'new'. */
  values: { id: string; v: Record<string, string> } | null = null,
): string {
  const form = (r: SavedReply | null) => {
    const id = r?.id ?? 'new';
    const v = values?.id === id ? values.v : null;
    const val = (k: 'title_en' | 'title_tr' | 'audience' | 'body') =>
      v?.[k] ?? (r ? r[k] : k === 'audience' ? 'all' : '');
    const pos = v?.position ?? (r ? String(r.position) : '');
    return `<form method="post" action="/support/replies${r ? `/${attr(r.id)}` : ''}" class="stack">
        <div class="grid2">
          <label>${esc(L('Name in English', 'İngilizce adı'))} <input name="title_en" required minlength="2" maxlength="60" value="${attr(val('title_en'))}"></label>
          <label>${esc(L('Name in Turkish', 'Türkçe adı'))} <input name="title_tr" required minlength="2" maxlength="60" value="${attr(val('title_tr'))}"></label>
        </div>
        <div class="grid2">
          <label>${esc(L('Offered for', 'Kimin için'))} <select name="audience">${(
            ['all', 'agent', 'partner'] as const
          )
            .map(
              (a) =>
                `<option value="${a}"${val('audience') === a ? ' selected' : ''}>${esc(L(...AUDIENCE[a]))}</option>`,
            )
            .join('')}</select></label>
          <label>${esc(L('Order', 'Sıra'))} <input name="position" inputmode="numeric" pattern="[0-9]{1,4}" maxlength="4" value="${attr(pos)}">
            <span class="hint">${esc(L('Smaller comes first.', 'Küçük olan önce gelir.'))}</span></label>
        </div>
        <label>${esc(L('Text, as it is sent', 'Gönderileceği haliyle metin'))} <textarea name="body" required minlength="10" maxlength="4000" rows="8">${esc(val('body'))}</textarea></label>
        <div><button type="submit"${r ? ' class="secondary"' : ''}>${esc(r ? L('Save changes', 'Değişiklikleri kaydet') : L('Add the reply', 'Yanıtı ekle'))}</button></div>
      </form>`;
  };
  const items = list
    .map(
      (
        r,
      ) => `<details class="disclosure reply"${values?.id === r.id ? ' open' : ''}><summary><span>${esc(L(r.title_en, r.title_tr))}</span> <span class="status">${esc(L(...AUDIENCE[r.audience]))}</span></summary>
        <div>${values?.id === r.id && errorText ? error(errorText) : ''}${form(r)}
          <details class="disclosure danger-zone"><summary>${esc(L('Delete this reply', 'Bu yanıtı sil'))}</summary><div>
            <p class="hint">${esc(L('It disappears from every ticket at once. Messages already sent with it stay as they are.', 'Tüm mesajlardan hemen kalkar. Bununla gönderilmiş yanıtlar olduğu gibi kalır.'))}</p>
            <form method="post" action="/support/replies/${attr(r.id)}/delete"><button class="danger" type="submit">${esc(L('Delete', 'Sil'))}</button></form>
          </div></details>
          <p class="hint">${esc(L('Last changed', 'Son değişiklik'))} ${r.updated_at ? moment(r.updated_at) : '—'}</p>
        </div></details>`,
    )
    .join('');
  return layout(
    L('Saved replies', 'Kayıtlı yanıtlar'),
    { ...nav, current: 'support' },
    `${notice(noticeText)}
     ${crumbs([`<a href="/support" translate="no">${esc(L('Support', 'Destek'))}</a>`, `<span translate="no">${esc(L('Saved replies', 'Kayıtlı yanıtlar'))}</span>`])}
     <div translate="no">
       <h1>${esc(L('Saved replies', 'Kayıtlı yanıtlar'))}</h1>
       <p class="lede">${esc(L('Answers you give often. On a ticket, choosing one puts its text in the reply box; you change it before sending. Write them in Turkish, as the people who write to us read Turkish.', 'Sık verdiğiniz yanıtlar. Bir mesajda birini seçince metni yanıt kutusuna gelir; göndermeden önce değiştirirsiniz. Bize yazanlar Türkçe okuduğu için Türkçe yazın.'))}</p>
       ${errorText && values?.id !== 'new' && !list.some((r) => r.id === values?.id) ? error(errorText) : ''}
       <div class="reply-list">${items || `<p class="panel">${esc(L('No saved replies yet.', 'Henüz kayıtlı yanıt yok.'))}</p>`}</div>
       <details class="disclosure"${values?.id === 'new' ? ' open' : ''}><summary>${esc(L('Add a saved reply', 'Kayıtlı yanıt ekle'))}</summary><div>
         ${values?.id === 'new' && errorText ? error(errorText) : ''}${form(null)}</div></details>
     </div>`,
  );
}

export function supportThread(
  nav: Nav,
  t: TicketThread,
  staffId: string,
  errorText: string | null,
  noticeText: string | null,
  /** The key of a saved reply to put in the reply box. */
  replyKey = '',
  replies: SavedReply[] = repliesOrBuiltIn(null),
): string {
  const open = t.ticket.status !== 'closed';
  const offered = replies.filter(
    (r) => r.audience === 'all' || r.audience === t.ticket.requester_kind,
  );
  const draft = offered.find((r) => r.id === replyKey)?.body ?? '';
  const saved = `<p class="hint saved-reply-hint">${esc(L('Start from a saved reply, then make it fit:', 'Kayıtlı bir yanıtla başlayın, sonra duruma uyarlayın:'))}</p>
    <ul class="filters">${offered
      .map(
        (r) =>
          `<li><a href="/support/${attr(t.ticket.id)}?reply=${attr(r.id)}#reply"${r.id === replyKey ? ' aria-current="true"' : ''}>${esc(L(r.title_en, r.title_tr))}</a></li>`,
      )
      .join(
        '',
      )}<li><a href="/support/replies">${esc(L('Edit saved replies', 'Kayıtlı yanıtları düzenle'))}</a></li></ul>`;
  const messages = t.messages
    .map((m) => {
      const label =
        m.author_kind === 'staff'
          ? L('Emanet', 'Emanet')
          : m.author_kind === 'note'
            ? L('Internal note', 'İç not')
            : who(t.ticket.requester_kind);
      return `<li class="card ${m.author_kind === 'note' ? 'note' : ''}">
        <div class="card-head"><strong>${esc(label)}</strong><span class="hint">${moment(m.created_at)}</span></div>
        <p class="pre-wrap">${data(m.body)}</p>
        ${
          m.attachments?.length
            ? `<ul class="files">${m.attachments
                .map((f) => {
                  const href = `/support/${attr(t.ticket.id)}/files/${attr(f.id)}`;
                  return f.content_type.startsWith('image/')
                    ? `<li><a href="${href}" target="_blank" rel="noopener"><img src="${href}" alt="${attr(f.name)}" loading="lazy"></a></li>`
                    : `<li><a class="file" href="${href}">${icon('file')}<span>${data(f.name)}</span> <span class="hint">${esc(fileSize(f.size))}</span></a></li>`;
                })
                .join('')}</ul>`
            : ''
        }
      </li>`;
    })
    .join('');
  const link =
    t.ticket.requester_kind === 'agent'
      ? `<a href="/agents/${attr(t.ticket.requester_ref)}">${esc(L('Open the agent', 'Görevliyi aç'))}</a>`
      : `<a href="/partners/${attr(t.ticket.requester_ref)}">${esc(L('Open the company', 'Şirketi aç'))}</a>`;
  return layout(
    t.ticket.subject,
    { ...nav, current: 'support' },
    `${notice(noticeText)}${errorText ? error(errorText) : ''}
     <div translate="no">${pageHead({
       above: crumbs([
         `<a href="/support">${esc(L('Support', 'Destek'))}</a>`,
         `<span>${esc(t.ticket.subject)}</span>`,
       ]),
       title: esc(t.ticket.subject),
       badge: `<span class="status ${t.ticket.status === 'answered' ? 'pending' : t.ticket.status === 'closed' ? 'expired' : 'open'}">${esc(L(...TICKET_STATUS[t.ticket.status]))}</span>`,
       meta: `${esc(who(t.ticket.requester_kind))}${t.ticket.who ? `: ${data(t.ticket.who)}` : ''} · ${esc(category(t.ticket.category))}`,
     })}</div>
     <div translate="no">${split(
       `${card({ title: esc(L('Conversation', 'Yazışma')), body: `<ul class="plain cards">${messages}</ul>` })}
        ${
          open
            ? card({
                id: 'reply',
                title: esc(L('Answer', 'Yanıt')),
                body: `${saved}
              <form method="post" action="/support/${attr(t.ticket.id)}/reply" class="stack" enctype="multipart/form-data">
                <label>${esc(L('Your reply', 'Yanıtınız'))} <textarea name="body" required minlength="2" maxlength="4000" rows="${draft ? '10' : '6'}">${esc(draft)}</textarea></label>
                <div class="picker" data-picker="files" data-max-bytes="${String(MAX_FILE_BYTES)}" data-max-files="${String(MAX_FILES)}">
                  <span class="label" id="pick-files">${esc(L('Photos or PDF files (optional)', 'Fotoğraf ya da PDF dosyaları (isteğe bağlı)'))}</span>
                  <ul class="picked" data-picked hidden translate="no"></ul>
                  <label class="camera"><input type="file" name="files" multiple accept="image/jpeg,image/png,image/webp,image/heic,image/heif,application/pdf" aria-labelledby="pick-files pick-files-pick"><span class="button secondary" id="pick-files-pick" data-pick>${icon('upload')}<span>${esc(L('Choose files', 'Dosya seç'))}</span></span></label>
                  <span class="hint">${esc(L('Up to three, 10 MB each. On an internal note they stay internal.', 'En çok üç, her biri 10 MB. İç notta eklenenler içeride kalır.'))}</span>
                </div>
                <div class="actions">
                  <button type="submit" name="note" value="">${esc(L('Send to them', 'Onlara gönder'))}</button>
                  <button class="secondary" type="submit" name="note" value="1">${esc(L('Save as internal note', 'İç not olarak kaydet'))}</button>
                </div>
              </form>`,
              })
            : ''
        }`,
       card({
         title: esc(L('Details', 'Ayrıntılar')),
         body: `${facts([
           [
             esc(L('From', 'Kimden')),
             `${esc(who(t.ticket.requester_kind))}${t.ticket.who ? `: ${data(t.ticket.who)}` : ''}<br>${link}`,
           ],
           [esc(L('Kind', 'Tür')), esc(category(t.ticket.category))],
           [esc(L('Status', 'Durum')), esc(L(...TICKET_STATUS[t.ticket.status]))],
           [esc(L('Opened', 'Açıldı')), moment(t.ticket.created_at)],
           ...(t.ticket.rating === undefined
             ? []
             : [
                 [
                   esc(L('Did it help?', 'İşe yaradı mı?')),
                   t.ticket.rating === 'helped'
                     ? `<span class="status active">${esc(L('Helped', 'İşe yaradı'))}</span>`
                     : t.ticket.rating === 'not_helped'
                       ? `<span class="status rejected">${esc(L('Didn’t help', 'İşe yaramadı'))}</span>`
                       : esc(L('Not said yet', 'Henüz belirtilmedi')),
                 ] as [string, string],
               ]),
           [
             esc(L('Assigned', 'Atanan')),
             t.ticket.assigned_to
               ? t.ticket.assigned_to === staffId
                 ? esc(L('You', 'Siz'))
                 : esc(t.ticket.assigned_to.slice(0, 8))
               : '—',
           ],
         ])}
         <div class="actions-stack">
         ${
           t.ticket.assigned_to === staffId
             ? `<form method="post" action="/support/${attr(t.ticket.id)}/assign"><input type="hidden" name="to" value=""><button class="secondary" type="submit">${esc(L('Unassign me', 'Atamayı bırak'))}</button></form>`
             : `<form method="post" action="/support/${attr(t.ticket.id)}/assign"><input type="hidden" name="to" value="me"><button class="secondary" type="submit">${esc(L('Take it', 'Üstüme al'))}</button></form>`
         }
         <form method="post" action="/support/${attr(t.ticket.id)}/${open ? 'close' : 'reopen'}"><button class="secondary" type="submit">${esc(open ? L('Close', 'Kapat') : L('Reopen', 'Yeniden aç'))}</button></form>
         </div>`,
       }),
     )}</div>`,
  );
}
