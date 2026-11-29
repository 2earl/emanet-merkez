/**
 * An applicant's way in, as the seven steps Emanet Saha shows them (emanet-core src/journey.ts).
 * The first step not done is open, with its work; the others are one line each. Whose move it is
 * is said once, at the top, in the same words the list of agents uses.
 */
import type {
  AgentJourney,
  AgentRow,
  Journey,
  JourneyPhase,
  JourneyStepKey,
  KycCheck,
} from './core';
import { icon } from './icons';
import { L, confirmFirst, data, day, esc, moment } from './pages';

export const STEP_NAME: Record<JourneyStepKey, [string, string]> = {
  email: ['Email address', 'E-posta adresi'],
  details: ['Details and ID number', 'Bilgiler ve kimlik numarası'],
  documents: ['e-Devlet documents', 'e-Devlet belgeleri'],
  send: ['Rules accepted, application sent', 'Kurallar onaylandı, başvuru gönderildi'],
  review: ['Documents and answers checked', 'Belgeler ve yanıtlar kontrol edildi'],
  call: ['Video call', 'Görüntülü görüşme'],
  activate: ['Activation', 'Etkinleştirme'],
};

/** Whose move, in one sentence: the agent's page and the list of agents say the same. */
export const PHASE_TEXT: Record<JourneyPhase, [string, string]> = {
  email: [
    'The applicant confirms their email address with a code we email.',
    'Başvuran e-posta adresini, e-postayla gönderdiğimiz kodla doğrulayacak.',
  ],
  details: [
    'The applicant enters their details and ID number.',
    'Başvuran bilgilerini ve kimlik numarasını girecek.',
  ],
  documents: [
    'The applicant uploads the two e-Devlet documents.',
    'Başvuran iki e-Devlet belgesini yükleyecek.',
  ],
  send: [
    'The applicant accepts the rules and sends the application.',
    'Başvuran kuralları onaylayıp başvuruyu gönderecek.',
  ],
  answer_requests: [
    'The applicant answers what you asked for and sends the application again.',
    'Başvuran istediklerinizi yanıtlayıp başvuruyu yeniden gönderecek.',
  ],
  review: [
    'Your move: verify the documents at e-Devlet and settle the answers.',
    'Sıra sizde: belgeleri e-Devlet’te doğrulayın ve yanıtları sonuçlandırın.',
  ],
  book_call: [
    'Your move: propose a time for the video call.',
    'Sıra sizde: görüntülü görüşme için bir saat önerin.',
  ],
  reply_call: ['The applicant answers the proposed time.', 'Başvuran önerilen saati yanıtlayacak.'],
  make_call: [
    'Your move: the time is confirmed. Make the call and record it.',
    'Sıra sizde: saat onaylandı. Görüşmeyi yapın ve kaydedin.',
  ],
  rebook_call: ['Your move: propose a new time.', 'Sıra sizde: yeni bir saat önerin.'],
  activate: ['Your move: make the agent active.', 'Sıra sizde: görevliyi etkinleştirin.'],
  active: ['Active.', 'Etkin.'],
  closed: ['Closed.', 'Kapalı.'],
};

/** For the list of agents: who acts, and on what, in a few words. */
export function turnLabel(journey: Journey | undefined): string {
  if (!journey || journey.turn === null) return '—';
  const now = journey.steps.find((s) => s.state === 'now');
  const step = now ? L(...STEP_NAME[now.key]) : '';
  const who = journey.turn === 'staff' ? L('You', 'Sizde') : L('Applicant', 'Başvuranda');
  return `<span class="turn ${journey.turn === 'staff' ? 'yours' : 'theirs'}" translate="no">${esc(who)}</span> <span translate="no">${esc(step)}</span>`;
}

/** Turkey's date today, for the date picker's lower bound. */
const turkeyDate = (unix: number) => new Date((unix + 3 * 3600) * 1000).toISOString().slice(0, 10);

interface Parts {
  agent: AgentRow;
  journey: AgentJourney;
  checks: KycCheck[];
  /** The documents with their decide forms (pages-ops.ts vettingPanel). */
  documents: string;
  /** "Before you activate" (pages-ops.ts activationPanel), or '' when not open. */
  activation: string;
  canChange: boolean;
  fresh: boolean;
  now: number;
}

function stepBody(key: JourneyStepKey, state: 'done' | 'now' | 'todo', p: Parts): string {
  const a = p.agent;
  const path = `/agents/${a.user_id}`;
  const act = p.canChange && p.fresh;
  const registry = p.checks.find((c) => c.kind === 'id_registry');
  const call = p.checks.find((c) => c.kind === 'video_call');
  switch (key) {
    case 'email':
      return a.email
        ? data(a.email)
        : esc(
            L(
              'The applicant proves it with a code we email.',
              'Başvuran, e-postayla gönderdiğimiz kodla doğrular.',
            ),
          );
    case 'details':
      if (!a.id_given)
        return esc(
          L(
            'Name as on the ID card, ID number, city, mobile, IBAN and home address.',
            'Kimlikteki ad, kimlik numarası, il, cep telefonu, IBAN ve ikamet adresi.',
          ),
        );
      return esc(
        registry?.result === 'passed'
          ? L(
              'The population registry confirmed the number, name and birth year. The number itself isn’t kept.',
              'Nüfus kaydı numara, ad ve doğum yılını doğruladı. Numaranın kendisi saklanmaz.',
            )
          : L(
              'The registry didn’t answer: compare the ID card with the name on the call.',
              'Nüfus kaydı yanıt vermedi: görüşmede kimlik kartını adla karşılaştırın.',
            ),
      );
    case 'documents':
      return esc(
        state === 'done'
          ? L(
              'Criminal record and population register extract uploaded.',
              'Adli sicil kaydı ve nüfus kayıt örneği yüklendi.',
            )
          : L(
              'A criminal record and a population register extract, as barcoded PDFs.',
              'Adli sicil kaydı ve nüfus kayıt örneği, barkodlu PDF olarak.',
            ),
      );
    case 'send':
      if (state === 'done')
        return `${esc(L('Sent', 'Gönderildi'))} ${day(a.submitted_at)}${a.terms_version ? ` · ${esc(L('agreement', 'sözleşme'))} ${data(a.terms_version)}` : ''}`;
      return a.review_note
        ? `${esc(L('Sent back for correction:', 'Düzeltme için geri gönderildi:'))} ${esc(a.review_note)}`
        : esc(
            L(
              'The applicant accepts the agreement, the privacy notice and the consent, then sends.',
              'Başvuran sözleşmeyi, aydınlatma metnini ve açık rızayı onaylayıp gönderir.',
            ),
          );
    case 'review': {
      if (state === 'todo')
        return esc(
          L(
            'You verify both documents at e-Devlet and settle any answers.',
            'İki belgeyi e-Devlet’te doğrular, yanıtları sonuçlandırırsınız.',
          ),
        );
      if (state === 'done') return esc(L('Both documents are clear.', 'İki belge de temiz.'));
      const answers = p.journey.requests_answered;
      return `${p.documents}${
        answers > 0
          ? `<p class="notice">${icon('mail')} ${esc(L(`${String(answers)} answer(s) wait for you.`, `${String(answers)} yanıt sizi bekliyor.`))} <a href="#requests">${esc(L('Settle them', 'Sonuçlandırın'))}</a></p>`
          : ''
      }<p class="hint">${esc(L('A document that doesn’t match or isn’t valid goes back to the applicant as a request, with your reason.', 'Eşleşmeyen ya da geçersiz bir belge, gerekçenizle birlikte başvurana istek olarak geri gider.'))}</p>`;
    }
    case 'call':
      if (state === 'todo')
        return esc(
          L(
            'Once the documents are clear you propose a time; the applicant confirms it in Emanet Saha.',
            'Belgeler temiz olunca bir saat önerirsiniz; başvuran Emanet Saha’da onaylar.',
          ),
        );
      if (state === 'done')
        return `${esc(L('Passed', 'Başarılı'))} ${moment(call?.created_at ?? null)}`;
      return callWork(p, path, act);
    case 'activate':
      if (state === 'todo')
        return esc(
          L(
            'After a passed call: the sign-offs on the Readiness page, then the button.',
            'Başarılı görüşmeden sonra: Hazırlık sayfasındaki onaylar, ardından düğme.',
          ),
        );
      return p.activation;
  }
}

/** Step 6 while it is open: propose a time, see the answer, make and record the call. */
function callWork(p: Parts, path: string, act: boolean): string {
  const j = p.journey;
  const a = p.agent;
  const failed = j.call.at === null && j.call_result === 'failed';
  const book = (label: string) =>
    act
      ? `<form method="post" action="${path}/call" class="stack call-book">
           <div class="grid2">
             <label>${esc(L('Date', 'Tarih'))} <input type="date" name="date" required min="${turkeyDate(p.now)}"></label>
             <label>${esc(L('Time (Turkey)', 'Saat (Türkiye)'))} <input type="time" name="time" required step="900"></label>
           </div>
           <p class="hint">${esc(L('At least 30 minutes ahead. The applicant is emailed and confirms it, or asks for another time, in Emanet Saha.', 'En az 30 dakika sonrası. Başvurana e-posta gider; Emanet Saha’da onaylar ya da başka bir saat ister.'))}</p>
           <div><button type="submit">${esc(label)}</button></div>
         </form>`
      : p.canChange
        ? confirmFirst(path)
        : '';
  const status = (() => {
    if (j.phase === 'book_call')
      return failed
        ? ''
        : `<p>${esc(L('The documents are clear. Propose a time for the call.', 'Belgeler temiz. Görüşme için bir saat önerin.'))}</p>`;
    if (j.phase === 'rebook_call')
      return failed
        ? `<p class="error">${esc(L('The last call didn’t match. Propose a new time, or close the application under Decision.', 'Son görüşme eşleşmedi. Yeni bir saat önerin ya da Karar bölümünden başvuruyu kapatın.'))}</p>`
        : `<p class="error">${esc(L('The proposed time doesn’t suit the applicant. They wrote:', 'Önerilen saat başvurana uymuyor. Yazdığı:'))}</p><blockquote>${esc(j.call.reply_note ?? '')}</blockquote>`;
    if (j.phase === 'reply_call')
      return `<p class="fact-line">${icon('clock')}<span>${esc(L('Proposed:', 'Önerilen:'))} <strong>${moment(j.call.at)}</strong> · ${esc(L('waiting for the applicant’s answer', 'başvuranın yanıtı bekleniyor'))}</span></p>`;
    return `<p class="fact-line">${icon('check')}<span>${esc(L('Confirmed by the applicant:', 'Başvuran onayladı:'))} <strong>${moment(j.call.at)}</strong></span></p>`;
  })();
  const how = `<ol class="steps">
      <li>${esc(L(`Call ${a.phone ?? ''} on a video call at that time.`, `O saatte ${a.phone ?? ''} numarasını görüntülü arayın.`))}</li>
      <li>${esc(L('They hold their Turkish ID card next to their face: the photo is the person you see, and the name is the name above, letter for letter.', 'T.C. kimlik kartını yüzünün yanında tutar: fotoğraf gördüğünüz kişi, ad yukarıdaki adla harfi harfine aynı.'))}</li>
      <li>${esc(L('They open their bank’s app: the IBAN above is in that name.', 'Bankasının uygulamasını açar: yukarıdaki IBAN bu ada kayıtlı.'))}</li>
      <li>${esc(L('Don’t write down or keep the ID number or a picture of the card.', 'Kimlik numarasını ya da kartın görüntüsünü not etmeyin, saklamayın.'))}</li>
    </ol>`;
  const record = act
    ? `<form method="post" action="/agents/${a.user_id}/video-call" class="stack">
         <label class="check"><input type="checkbox" name="seen" value="1" required> ${esc(L('On a video call I saw this person hold their Turkish ID card: the photo is them, and the name is the name above.', 'Görüntülü görüşmede bu kişinin T.C. kimlik kartını tuttuğunu gördüm: fotoğraf kendisi, ad yukarıdaki adla aynı.'))}</label>
         ${a.iban && !a.iban_verified ? `<label class="check"><input type="checkbox" name="iban_seen" value="1"> ${esc(L(`In their bank’s app I saw the IBAN ${a.iban} in this name.`, `Bankasının uygulamasında ${a.iban} IBAN’ının bu ada kayıtlı olduğunu gördüm.`))}</label>` : ''}
         <label class="check"><input type="checkbox" name="activate" value="1" checked> ${esc(L('If the call passed, make the agent active now (the same checks as “Before you activate” still apply).', 'Görüşme geçtiyse görevliyi şimdi etkinleştir (“Etkinleştirmeden önce” kontrolleri yine geçerli).'))}</label>
         <div class="actions">
           <button type="submit" name="result" value="passed">${esc(L('Record the call as passed', 'Görüşmeyi başarılı olarak kaydet'))}</button>
           <button class="secondary" type="submit" name="result" value="failed">${esc(L('It didn’t match', 'Eşleşmedi'))}</button>
         </div>
       </form>`
    : '';
  if (j.phase === 'make_call') {
    return `${status}${how}${record}<details class="call-change"><summary>${esc(L('Move the call', 'Görüşmeyi ertele'))}</summary>${book(L('Propose this time instead', 'Bunun yerine bu saati öner'))}</details>`;
  }
  if (j.phase === 'reply_call') {
    return `${status}<details class="call-change"><summary>${esc(L('Change the time', 'Saati değiştir'))}</summary>${book(L('Propose this time instead', 'Bunun yerine bu saati öner'))}</details><details class="call-change"><summary>${esc(L('The call took place anyway: record it', 'Görüşme yine de yapıldı: kaydedin'))}</summary>${how}${record}</details>`;
  }
  return `${status}${book(L('Propose this time', 'Bu saati öner'))}`;
}

/** The whole way in, on the agent's page, for an application not yet active. */
export function journeyPanel(p: Parts): string {
  const j = p.journey;
  const turn =
    j.turn === null
      ? ''
      : `<p class="journey-turn ${j.turn === 'staff' ? 'yours' : 'theirs'}">${icon(j.turn === 'staff' ? 'arrow' : 'clock')}<span>${esc(L(...PHASE_TEXT[j.phase]))}</span></p>`;
  const steps = j.steps
    .map((step) => {
      const owner =
        step.owner === 'agent'
          ? L('Applicant', 'Başvuran')
          : step.key === 'call'
            ? L('You and the applicant', 'Siz ve başvuran')
            : L('You', 'Siz');
      const state =
        step.state === 'done'
          ? L('Done', 'Tamam')
          : step.state === 'now'
            ? L('In hand', 'Şu an')
            : L('Later', 'Sonra');
      return `<li class="${step.state}"${step.state === 'now' ? ' aria-current="step"' : ''}>
          <div class="journey-head"><h3>${esc(L(...STEP_NAME[step.key]))}</h3><span class="journey-owner${step.owner === 'staff' ? ' yours' : ''}">${esc(owner)}</span><span class="visually-hidden">${esc(state)}</span></div>
          <div class="journey-body">${stepBody(step.key, step.state, p)}</div>
        </li>`;
    })
    .join('');
  return `<section class="journey-panel" id="journey" translate="no">
      <h2>${esc(L('The way in', 'Başvuru süreci'))}</h2>
      ${turn}
      <ol class="journey">${steps}</ol>
    </section>`;
}
