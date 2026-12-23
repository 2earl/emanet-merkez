/**
 * The handbook (Merkez → Handbook): what Emanet is, how each flow runs, who decides what, and what
 * the words mean. Written in both languages here, not through the sentence catalogue, because it
 * is prose: each chapter is rendered whole in the reader's language and marked translate="no".
 *
 * Keep it true. When a flow or a rule changes in emanet-core, the chapter changes in the same
 * pull request. Numbers that are settings are never written here as fixed: `{{key}}` is replaced
 * with the setting's current value when the page is rendered.
 */
import type { IconName } from './icons';

export type GuideLocale = 'en' | 'tr';

export interface Chapter {
  slug: string;
  icon: IconName;
  title: Record<GuideLocale, string>;
  summary: Record<GuideLocale, string>;
  body: (l: GuideLocale) => string;
}

/** A row of steps with arrows between them: a flow at a glance. */
const flow = (steps: string[]) =>
  `<ol class="flow">${steps.map((step) => `<li>${step}</li>`).join('')}</ol>`;

const note = (text: string) => `<p class="callout">${text}</p>`;

const table = (head: string[], rows: string[][]) =>
  `<table><thead><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows
    .map((row) => `<tr>${row.map((cell) => `<td>${cell}</td>`).join('')}</tr>`)
    .join('')}</tbody></table>`;

export const CHAPTERS: Chapter[] = [
  {
    slug: 'overview',
    icon: 'home',
    title: { en: 'What Emanet is', tr: 'Emanet nedir' },
    summary: {
      en: 'The service in one page: who takes part, what each app is for, and the one rule that never bends.',
      tr: 'Tek sayfada hizmet: kimler yer alır, hangi uygulama ne işe yarar ve hiç esnemeyen tek kural.',
    },
    body: (l) =>
      l === 'tr'
        ? `<p>Emanet, üzerinde <strong>yakalama şerhi</strong> bulunan araçların bulunmasına yardım eder. Alacaklı kurum aracını ekler; kimliği doğrulanmış bir saha görevlisi aracı sokakta arar; gördüğünde fotoğraflar ve <strong>112</strong>’yi arar; kolluk aracı yakalar ve yediemine teslim eder. Kurum yalnızca yediemine ulaşan araç için ödeme yapar.</p>
${note('<strong>Hiç esnemeyen kural:</strong> Emanet ve saha görevlileri araca dokunmaz, aracı çekmez, borçluyla konuşmaz, para almaz. Yakalama ve teslim yalnızca kolluğun işidir. Emanet bir kamu kurumu değildir ve icra işlemi yapmaz.')}
<h2>Kimler yer alır</h2>
${table(
  ['Taraf', 'Kim', 'Ne yapar'],
  [
    [
      'Kurum (alacaklı)',
      'Banka, varlık yönetim şirketi, leasing şirketi, hukuk bürosu',
      'Araçlarını ekler, dosyalarını onaylar, belgelerini ve faturalarını alır.',
    ],
    [
      'Saha görevlisi',
      'Kimliği doğrulanmış gerçek kişi',
      'Şehrindeki araçları üstlenir, arar, görünce 112’yi arar ve belgeleri yükler.',
    ],
    [
      'Merkez ekibi',
      'Emanet çalışanları',
      'Kurumları ve görevlileri kabul eder, teslimleri inceler, fatura keser, ödeme yapar.',
    ],
    [
      'Kolluk ve yediemin',
      'Polis, jandarma; yediemin otoparkı',
      'Aracı yakalar, tutanağı düzenler, aracı teslim alır. Emanet’in kullanıcısı değildir.',
    ],
  ],
)}
<h2>Uygulamalar</h2>
${table(
  ['Uygulama', 'Adres', 'Kimin için'],
  [
    [
      'Emanet Kurumsal',
      'kurumsal.emanet.dev',
      'Kurumlar: dosyalar, CSV yükleme, API, webhook, faturalar, raporlar.',
    ],
    [
      'Emanet Saha',
      'saha.emanet.dev',
      'Saha görevlileri: başvuru, araçlar, üstlenme, görme bildirimi, kazançlar.',
    ],
    ['Emanet Merkez', 'merkez.emanet.dev', 'Ekip: bu konsol.'],
    ['emanet.dev', 'emanet.dev', 'Herkese açık site ve hukuki metinler.'],
  ],
)}
<p>Hepsi aynı çekirdeğe (emanet-core) bağlıdır; çekirdeğin internete açık bir adresi yoktur. Giriş kişisel hesapla yapılır; Merkez’e giriş ikinci doğrulama adımı ister.</p>
<h2>Bir aracın yolculuğu</h2>
${flow(['Kurum dosyayı ekler', 'Kimlik kontrolü', 'Görevli üstlenir', 'Görür, 112’yi arar', 'Kolluk yakalar', 'Yediemin teslim alır', 'Merkez inceler', 'Fatura ve ödeme'])}`
        : `<p>Emanet helps find vehicles that carry a <strong>seizure order</strong> (yakalama şerhi). The creditor adds its vehicle; a field agent whose identity has been verified looks for it on the street; on seeing it, the agent photographs it and calls <strong>112</strong>; the police seize it and deliver it to a custodian car park (yediemin). The creditor pays only for a vehicle that reaches custody.</p>
${note('<strong>The rule that never bends:</strong> Emanet and its agents never touch or tow a vehicle, never speak to the debtor, never take money. Seizure and delivery are the police’s work alone. Emanet is not a public authority and carries out no enforcement.')}
<h2>Who takes part</h2>
${table(
  ['Party', 'Who', 'What they do'],
  [
    [
      'Partner (creditor)',
      'Bank, asset-management company, leasing company, law firm',
      'Adds its vehicles, confirms its cases, gets the documents and the invoices.',
    ],
    [
      'Field agent',
      'A person whose identity has been verified',
      'Claims vehicles in their city, looks, calls 112 on sight and uploads the documents.',
    ],
    [
      'Merkez staff',
      'Emanet employees',
      'Admit partners and agents, review deliveries, invoice and pay.',
    ],
    [
      'Police and custodian',
      'Police, gendarmerie; the custodian car park',
      'Seize the vehicle, write the report, take it into custody. They don’t use Emanet.',
    ],
  ],
)}
<h2>The apps</h2>
${table(
  ['App', 'Address', 'For whom'],
  [
    [
      'Emanet Kurumsal',
      'kurumsal.emanet.dev',
      'Partners: cases, CSV upload, API, webhooks, invoices, reports.',
    ],
    [
      'Emanet Saha',
      'saha.emanet.dev',
      'Agents: application, vehicles, claims, sightings, earnings.',
    ],
    ['Emanet Merkez', 'merkez.emanet.dev', 'Staff: this console.'],
    ['emanet.dev', 'emanet.dev', 'The public site and the legal texts.'],
  ],
)}
<p>All of them talk to one core (emanet-core), which has no public address. Everyone signs in with their own account; Merkez also needs a second factor.</p>
<h2>A vehicle’s journey</h2>
${flow(['Partner adds the case', 'Identity check', 'Agent claims', 'Sees it, calls 112', 'Police seize', 'Custodian receives', 'Merkez reviews', 'Invoice and payout'])}`,
  },
  {
    slug: 'cases',
    icon: 'folder',
    title: { en: 'A case, start to end', tr: 'Bir dosya, baştan sona' },
    summary: {
      en: 'What a case is, the states it passes through, and what ends it.',
      tr: 'Dosya nedir, hangi durumlardan geçer ve ne ile kapanır.',
    },
    body: (l) =>
      l === 'tr'
        ? `<p>Bir <strong>dosya</strong>, bir kurumun bir araç üzerindeki alacağıdır: icra dairesi, dosya numarası, şerh tarihi, hukuki dayanak (rehin veya haciz) ve aracın aranabileceği yerler. Aynı araç için birden fazla kurumun dosyası olabilir; araç tek, dosyalar ayrıdır.</p>
<h2>Durumlar</h2>
${table(
  ['Durum', 'Anlamı', 'Sonraki adım'],
  [
    [
      'Kimlik bekliyor',
      'Şasi numarası yok ya da plaka başka bir araçta kayıtlı. Görevliler aracı görmez.',
      'Merkez İncelemeler’de aracı belirler veya dosyayı reddeder.',
    ],
    [
      'Etkin',
      'Görevliler aracı görebilir ve üstlenebilir.',
      'Teslim, geri çekme veya süre dolması.',
    ],
    ['Teslim edildi', 'Araç yediemin otoparkında; belgeler dosyada.', 'Fatura.'],
    [
      'Geri çekildi',
      'Kurum dosyayı geri çekti (borç ödendi, şerh kalktı) ya da kimlik reddedildi.',
      '—',
    ],
    [
      'Süresi doldu',
      'Kurum şerhin sürdüğünü zamanında onaylamadı.',
      'Kurum dosyayı yeniden gönderirse yeniden etkinleşir.',
    ],
  ],
)}
<h2>Onaylama (yeniden teyit)</h2>
<p>Yakalama şerhi kalkmış bir aracı aramak hukuka aykırı olur. Bu yüzden her kurum, dosyalarının hâlâ geçerli olduğunu belirli aralıklarla onaylar (kurumun sözleşmesindeki gün sayısı; genellikle 14). Onaylanmayan dosyanın süresi dolar ve görevliler aramayı bırakır. Süre dolmadan {{expiry_warning_days}} önce kurumun operasyon adresine uyarı gider.</p>
<h2>Ücret</h2>
<p>Ücret, dosya eklendiği anda kurumun fiyat listesinden belirlenir ve sabitlenir; sonradan fiyat listesi değişse de dosyanın ücreti değişmez. Ücret yalnızca teslimde doğar.</p>
<h2>Teslimden sonra</h2>
<p>Dosya kapandıktan {{place_retention_days}} sonra borçluya ait açık adresler, koordinatlar ve notlar silinir. İlçe ve il raporlar için kalır.</p>
<h2>Aynı araç, birden fazla kurum</h2>
<p>Araç teslim edildiğinde o anda etkin dosyası olan her kurum teslim edilmiş sayılır ve kendi ücretiyle faturalanır; görevliye bir kez, en yüksek ücrete göre ödenir. Kurumlar birbirinin dosyasını hiçbir zaman görmez: yalnızca ekip, <strong>Araçlar</strong> sayfasında bir aracın üzerindeki bütün dosyaları yan yana görür (her bakış kaydedilir).</p>
<h2>Zaten yedieminde olan araç</h2>
<p>Yedieminde olan araç görevlilerin listesinden düşer. Böyle bir araç için gelen dosya (sonradan gelen bir kurum, ya da araç geri verildikten sonra aynı kurum) <strong>Zaten yedieminde</strong> incelemesiyle bekler; kurum dosyayı “kontrol ediliyor” olarak görür. Ekip iki karardan birini verir:</p>
<ul>
<li><strong>Otoparktan çıktı:</strong> nereden bildiğinizi yazın (ör. icra dairesi sahibine teslim etti, ihalede satıldı). Bu aracı bekleyen her dosya görevlilere gider.</li>
<li><strong>Hâlâ orada:</strong> dosya kapanır, kurumdan ücret alınmaz. Kuruma yazılan neden tarafsız kalmalıdır; araç o kurumun kendi dosyası için teslim edilmediyse yediemin ya da başka bir alacaklıdan söz etmeyin.</li>
</ul>
${note('Bir teslim incelemedeyken o aracın etkin dosyaları değiştirilemez, geri çekilemez ve süresi dolmaz. İnceleme bitince kilit kalkar.')}`
        : `<p>A <strong>case</strong> is one creditor’s claim on one vehicle: the enforcement office, the file number, the date of the seizure order, the legal basis (pledge or attachment), and the places where the vehicle may be found. Several partners can have a case on the same vehicle; the vehicle is one, the cases are separate.</p>
<h2>States</h2>
${table(
  ['State', 'Meaning', 'Next'],
  [
    [
      'Waiting for identity',
      'No chassis number, or the plate is recorded on another vehicle. Agents don’t see it.',
      'Merkez settles which vehicle it is under Reviews, or rejects the case.',
    ],
    ['Active', 'Agents can see and claim the vehicle.', 'Delivery, withdrawal or expiry.'],
    [
      'Delivered',
      'The vehicle is in a custodian car park; the documents are on the case.',
      'Invoice.',
    ],
    [
      'Withdrawn',
      'The partner withdrew it (debt paid, order lifted), or its identity was rejected.',
      '—',
    ],
    [
      'Expired',
      'The partner didn’t confirm in time that the order still stands.',
      'Sending the case again makes it active again.',
    ],
  ],
)}
<h2>Confirming</h2>
<p>Looking for a vehicle whose seizure order has been lifted would be unlawful. So each partner confirms at intervals that its cases still stand (the number of days in the partner’s agreement, usually 14). A case that isn’t confirmed expires and agents stop looking. {{expiry_warning_days}} before, the partner’s operations contact is warned.</p>
<h2>The fee</h2>
<p>The fee is taken from the partner’s price list when the case is added and is fixed then; a later price list doesn’t change it. It is owed only on delivery.</p>
<h2>After it closes</h2>
<p>{{place_retention_days}} after a case closes, the debtor’s street addresses, coordinates and notes are erased. District and city stay for reports.</p>
<h2>One vehicle, several partners</h2>
<p>When the vehicle is delivered, every partner with an active case at that moment is delivered and invoiced its own fee; the agent is paid once, on the highest fee. Partners never see each other’s cases: only staff see every case on a vehicle side by side, on the <strong>Vehicles</strong> page (each look is recorded).</p>
<h2>A vehicle already in custody</h2>
<p>A vehicle in custody drops off agents’ lists. A case that arrives for it (a partner who came later, or the same partner after the vehicle was handed back) waits under the <strong>Already in custody</strong> review; the partner sees it as “being checked”. Staff decide one of two things:</p>
<ul>
<li><strong>It has left the car park:</strong> write how you know (released to the owner by the enforcement office, sold at auction). Every case waiting for the vehicle goes to agents.</li>
<li><strong>It is still there:</strong> the case closes and costs the partner nothing. Keep the reason neutral: unless the vehicle was delivered for that partner’s own case, don’t mention custody or another creditor.</li>
</ul>
${note('While a delivery is under review, the active cases on that vehicle can’t be changed, withdrawn, or expire. The hold ends when the review does.')}`,
  },
  {
    slug: 'agents',
    icon: 'agents',
    title: {
      en: 'Agents: joining, working, discipline',
      tr: 'Saha görevlileri: katılım, çalışma, disiplin',
    },
    summary: {
      en: 'The checks before an agent is active, how a claim runs, and what strikes and suspension mean.',
      tr: 'Görevli etkinleşmeden önceki kontroller, üstlenmenin işleyişi, ihtar ve askıya almanın anlamı.',
    },
    body: (l) =>
      l === 'tr'
        ? `<h2>Katılım</h2>
${flow(['E-posta', 'Bilgiler', 'Belgeler', 'Gönderim', 'Belge kontrolü', 'Görüntülü görüşme', 'Etkinleştirme'])}
<p>Yedi adım, sırayla. İlk dördü başvuranın, kalan üçü ekibin; görevlinin sayfasındaki <strong>Başvuru süreci</strong> ve Saha’daki başvuru ekranı aynı adımları gösterir, sıranın kimde olduğunu da söyler. Görevliler listesindeki <strong>Sıra kimde</strong> sütunu aynı bilgidir; <strong>Sizi bekleyenler</strong> sekmesi yalnızca sıranın ekipte olduğu başvuruları gösterir. Sizde iki günden uzun bekleyen başvurular ve saati geçip sonucu kaydedilmemiş görüşmeler sabah e-postasında yazar.</p>
<ol>
<li><strong>E-posta.</strong> Başvuran, adresine gelen altı haneli kodla adresini doğrular (kod {{email_code_minutes}} geçerlidir).</li>
<li><strong>Bilgiler.</strong> Ad soyad, T.C. kimlik numarası, doğum yılı, cep telefonu, IBAN, ikamet adresi. Numara önce hane kontrolünden, sonra (yanıt verirse) nüfus kayıt sorgusundan geçer. Numara şifreli saklanır (yalnızca ödeme belgeleri için) ve ayrıca anahtarlı özeti tutulur. E-posta, telefon ve kimlik numarası her biri tek hesapta bulunabilir.</li>
<li><strong>Belgeler.</strong> Adli sicil kaydı ve nüfus kayıt örneği, barkodlu PDF.</li>
<li><strong>Gönderim.</strong> Başvuran sözleşmeyi, aydınlatma metnini ve açık rızayı onaylayıp gönderir.</li>
<li><strong>Belge kontrolü.</strong> İki belgeyi e-Devlet’te doğrularsınız. Eşleşmeyen ya da geçersiz bir belge, gerekçenizle başvurana istek olarak geri gider; başvuru yeni belge yüklenip yeniden gönderilene kadar başvuranda kalır.</li>
<li><strong>Görüntülü görüşme.</strong> Belgeler temiz olunca bir saat önerirsiniz (Türkiye saati). Başvuran e-postayla haber alır, Saha’da onaylar ya da uygun zamanını yazarak başka bir saat ister; yanıtı size e-postayla bildirilir. Görüşmede kişi kimlik kartını gösterir, bankasının uygulamasında IBAN’ın kendi adına olduğunu gösterir. Sonucu ve IBAN’ı aynı formda kaydedersiniz. Onaylanan saatten üç saat önce başvurana hatırlatma gider; önerilen saat bir gün yanıtsız kalırsa yeniden sorulur.</li>
<li><strong>Etkinleştirme.</strong> Başarılı görüşme olmadan yapılamaz (geliştirme modu hariç); Hazırlık sayfasındaki onaylar da gerekir ve son 15 dakikada ikinci doğrulama ister. Her adımda <em>düzeltme için geri gönder</em> ya da reddet kararı Karar bölümündedir.</li>
</ol>
${note('SMS ile telefon doğrulaması ve kimlik kartının NFC ile okunması henüz yok; görüntülü görüşme bunların yerini tutar. Kontrol listesinde yerleri hazırdır.')}
<h2>Üstlenme</h2>
${flow(['Üstlenir', 'Arar', 'Görür: fotoğraf + konum', '112’yi arar', 'Kolluk yakalar', 'Yediemin makbuzu', 'İnceleme'])}
<ul>
<li>Bir görevli aynı anda en fazla {{max_active_claims}} araç üstlenebilir. Üstlenme {{claim_hours}} sürer; adresleri yalnızca üstlenen görevli ve yalnızca bu sürede görür. Her görüntüleme kaydedilir.</li>
<li>Görme bildirimi yapıldığında üstlenme en az {{reporting_hours}} daha sürer.</li>
<li>Üstlenme teslimsiz biterse aynı görevli aynı aracı {{cooldown_hours}} boyunca yeniden üstlenemez.</li>
<li>Görevli borcun tutarını ve borçlunun adını hiçbir zaman görmez.</li>
</ul>
<h2>İhtar ve askıya alma</h2>
<p>Onaylanmayan bir teslim, yanlış veya özensiz bildirim ise <strong>ihtar</strong> olarak işlenebilir. İhtar sayısı {{strike_limit}} olduğunda sistem hesabı askıya alır ve açık üstlenmeleri sonlandırır. Ekip ayrıca gerekçe yazarak askıya alabilir veya hesabı kapatabilir. Onaylanmış teslimlerin ödemesi bunlardan etkilenmez.</p>
<h2>Görevliye bildirimler</h2>
<p>Her karar görevlinin doğruladığı adrese, başvuru dilinde e-postayla gider: başvuru alındı, onaylandı, geri gönderildi; teslim onaylandı veya onaylanmadı (gerekçesiyle); ödeme gönderildi; hesap askıya alındı, kapatıldı, yeniden açıldı.</p>`
        : `<h2>Joining</h2>
${flow(['Email', 'Details', 'Documents', 'Send', 'Document check', 'Video call', 'Activation'])}
<p>Seven steps, in order. The first four are the applicant’s, the last three the team’s; the agent’s page (<strong>The way in</strong>) and the application in Saha show the same steps and say whose move it is. The <strong>Whose move</strong> column in the list of agents says the same; the <strong>Waiting for you</strong> tab shows only applications whose move is the team's. Applications waiting on you for more than two days, and calls past their time with no result, are in the morning email.</p>
<ol>
<li><strong>Email.</strong> The applicant proves the address with a six-digit code (valid for {{email_code_minutes}}).</li>
<li><strong>Details.</strong> Full name, T.C. kimlik no, birth year, mobile number, IBAN, home address. The number is checked by its digits and then, when the service answers, against the population registry. The number is kept encrypted (only for payment documents), and as a keyed hash. An email, a phone and an ID number can each belong to one account only.</li>
<li><strong>Documents.</strong> A criminal record and a population register extract, as barcoded PDFs.</li>
<li><strong>Send.</strong> The applicant accepts the agreement, the privacy notice and the explicit consent, and sends.</li>
<li><strong>Document check.</strong> You verify both documents at e-Devlet. One that doesn’t match or isn’t valid goes back to the applicant as a request with your reason; the application stays with them until a new one is uploaded and the application sent again.</li>
<li><strong>Video call.</strong> Once the documents are clear you propose a time (Turkey’s time). The applicant is emailed, and confirms it in Saha or asks for another time saying when suits them; you are emailed their answer. On the call they show their ID card, and their bank’s app with the IBAN in their name. You record the result and the IBAN in one form. The applicant is reminded three hours before a confirmed time, and asked again when a proposed time goes a day unanswered.</li>
<li><strong>Activation.</strong> Not possible without a passed call (development mode excepted); the sign-offs on the Readiness page are needed too, with a second factor from the last 15 minutes. Sending back for correction, or refusing, is under Decision at every step.</li>
</ol>
${note('Phone verification by SMS and reading the ID card over NFC aren’t built yet; the video call stands in for them. Their places in the checklist are ready.')}
<h2>A claim</h2>
${flow(['Claims', 'Looks', 'Sees it: photo + location', 'Calls 112', 'Police seize', 'Custodian’s receipt', 'Review'])}
<ul>
<li>An agent holds at most {{max_active_claims}} vehicles at once. A claim lasts {{claim_hours}}; only the claiming agent sees the addresses, and only for that time. Every view is recorded.</li>
<li>After a sighting the claim lasts at least another {{reporting_hours}}.</li>
<li>If a claim ends without a delivery, the same agent can’t claim that vehicle again for {{cooldown_hours}}.</li>
<li>An agent never sees the amount of the debt or the debtor’s name.</li>
</ul>
<h2>Strikes and suspension</h2>
<p>A delivery that isn’t accepted can be recorded as a <strong>strike</strong> when the report was false or careless. At {{strike_limit}} strikes the system suspends the account and ends its open claims. Staff can also suspend or close an account with a written reason. Payment for deliveries already confirmed isn’t affected.</p>
<h2>What the agent is told</h2>
<p>Every decision is mailed to the address the agent proved, in the language they applied in: application received, approved, sent back; delivery confirmed or not (with the reason); payout sent; account suspended, closed, reinstated.</p>`,
  },
  {
    slug: 'partners',
    icon: 'partners',
    title: { en: 'Partners: from invitation to active', tr: 'Kurumlar: davetten etkinliğe' },
    summary: {
      en: 'How a company joins, why the agreement can’t be skipped, and what staff set for each partner.',
      tr: 'Bir kurum nasıl katılır, sözleşme neden atlanamaz ve ekip her kurum için neleri belirler.',
    },
    body: (l) =>
      l === 'tr'
        ? `${flow(['Davet', 'Kurum hesabı bağlar', 'Bilgiler ve belgeler', 'Sözleşme onayı', 'Merkez onayı', 'Etkin'])}
<ol>
<li><strong>Davet.</strong> Ekip, Kurum kabul sayfasından kurumu davet eder: unvan, yetkili, e-posta, dil, fiyat listesi ve teyit aralığı. Davet {{invitation_days}} geçerlidir; yolda hatırlatmalar gider.</li>
<li><strong>Hesap.</strong> Yetkili, davet edilen adresle hesabına girer ve kurumun organizasyonunu bağlar.</li>
<li><strong>Bilgiler ve belgeler.</strong> Unvan, vergi dairesi ve numarası, MERSİS, KEP, adres, iletişim adresleri; imza sirküleri ve yetki belgeleri.</li>
<li><strong>Sözleşme.</strong> Yetkili Emanet Hizmet Sözleşmesi’ni okur ve onaylar. Onaylanan metnin özeti (SHA-256) saklanır; metin sonradan değişmez.</li>
<li><strong>Merkez onayı.</strong> Daveti gönderen kişiden <em>farklı</em> bir yönetici bilgileri ve belgeleri kontrol eder: onaylar, düzeltme ister ya da reddeder. İmza sirküleri ve vergi levhası yüklenmeden onay verilemez. Katılım sayfası altı adımı ve sıranın kimde olduğunu gösterir. Hedef süre {{onboarding_sla_hours}}.</li>
</ol>
${note('Sözleşme olmadan kurum etkinleştirilemez. “Kurum ekle” gibi bir kısa yol yoktur; bu bilinçli bir tercihtir: her etkin kurumun arkasında onaylanmış bir sözleşme ve iki kişinin kararı vardır.')}
<h2>Kurum sayfasında</h2>
<ul>
<li><strong>Fiyat listesi.</strong> Varsayılan ücret ve marka veya modele göre kurallar. Yeni liste yalnızca bundan sonra eklenen dosyalara uygulanır.</li>
<li><strong>Özel alanlar.</strong> Kurumun dosya, araç veya yer için istediği ek alanlar. Kişisel veri olarak işaretlenen alan veritabanında şifreli saklanır.</li>
<li><strong>Bildirimler.</strong> Teslim ve süre dolumu e-postaları açılıp kapatılabilir.</li>
<li><strong>Durum.</strong> Askıya alınan kurum giriş yapamaz, API anahtarları çalışmaz ve araçları aranmaz.</li>
</ul>
<h2>Entegrasyon</h2>
<p>Kurum, Kurumsal’da API anahtarı ve en fazla {{max_webhooks}} webhook tanımlar. Art arda {{webhook_disable_after}} kez hata veren webhook kapatılır ve kuruma e-posta gider. Anahtar ve webhook değişiklikleri Denetim kaydına işlenir.</p>`
        : `${flow(['Invitation', 'Company links its account', 'Details and documents', 'Agreement accepted', 'Merkez approves', 'Active'])}
<ol>
<li><strong>Invitation.</strong> Staff invite the company from Onboarding: legal name, contact, email, language, price list and how often cases must be confirmed. The invitation works for {{invitation_days}}; reminders go out on the way.</li>
<li><strong>Account.</strong> The contact signs in with the invited address and links the company’s organization.</li>
<li><strong>Details and documents.</strong> Legal name, tax office and number, MERSİS, KEP, address, contact addresses; the signature circular and proof of authority.</li>
<li><strong>Agreement.</strong> The contact reads and accepts the Emanet service agreement. A digest (SHA-256) of the accepted text is kept; the text can’t change afterwards.</li>
<li><strong>Merkez approval.</strong> An admin <em>other than</em> the one who sent the invitation checks the details and documents: approves, asks for a correction, or rejects. Approval needs the signature circular and the tax certificate. The onboarding page shows the six steps and whose move it is. The target is {{onboarding_sla_hours}}.</li>
</ol>
${note('A company can’t be made active without the agreement. There is no “add a partner” shortcut, on purpose: behind every active partner there is an accepted agreement and two people’s decision.')}
<h2>On the partner’s page</h2>
<ul>
<li><strong>Price list.</strong> A default fee and rules by make or model. A new list applies only to cases added from then on.</li>
<li><strong>Custom fields.</strong> Extra fields the partner wants on a case, vehicle or place. A field marked as personal data is stored encrypted.</li>
<li><strong>Notices.</strong> Emails about deliveries and expiring cases can be switched on or off.</li>
<li><strong>Status.</strong> A suspended partner can’t sign in, its API keys stop working, and its vehicles aren’t looked for.</li>
</ul>
<h2>Integration</h2>
<p>In Kurumsal the partner creates API keys and up to {{max_webhooks}} webhooks. A webhook that fails {{webhook_disable_after}} times in a row is switched off and the partner is mailed. Changes to keys and webhooks are written to the audit log.</p>`,
  },
  {
    slug: 'reviews',
    icon: 'reviews',
    title: { en: 'Reviewing a delivery', tr: 'Teslimi incelemek' },
    summary: {
      en: 'What to check before money is owed, when not to accept, and when a strike is fair.',
      tr: 'Para doğmadan önce neye bakılır, ne zaman onaylanmaz ve ihtar ne zaman yerindedir.',
    },
    body: (l) =>
      l === 'tr'
        ? `<p>Teslim onayı, Emanet’te para doğuran tek karardır: kurum faturalanır, görevliye ödeme oluşur. Bu yüzden yalnızca yönetici veya sahip rolü, son 15 dakikada ikinci doğrulamayla onaylayabilir. Hedef süre {{review_sla_hours}}.</p>
<h2>Kontrol listesi</h2>
${table(
  ['Madde', 'Neye bakılır'],
  [
    [
      'Plaka eşleşiyor',
      'Olay yeri fotoğrafındaki plaka, dosyadaki plakadır. Plaka okunmuyorsa şasi numarası veya ruhsat görülmelidir.',
    ],
    [
      'Yediemin makbuzu',
      'Makbuz bu aracı (plaka veya şasi) ve yediemin otoparkını gösterir; tarih üstlenmeden sonradır.',
    ],
    [
      'Yer ve zaman tutarlı',
      'Görme bildiriminin konumu ve saati, fotoğrafların saatiyle ve bilinen adreslerle çelişmiyor.',
    ],
    [
      'Fotoğraflar özgün',
      'Ekran görüntüsü, internetten alınmış veya başka bir teslimde kullanılmış görüntü değil. Sistem aynı dosyayı ikinci kez kabul etmez.',
    ],
  ],
)}
<p>Sayfadaki <strong>işaretler</strong> yardımcıdır: üstlenmeden görmeye geçen süre (çok kısa ise iki kez bakın), en yakın bilinen yere uzaklık, görevlinin ihtar ve teslim geçmişi, üstlenmeden önce çekilmiş fotoğraf.</p>
<h2>Onaylamamak</h2>
<p>Kanıt yetmiyorsa teslimi onaylamayın ve görevlinin okuyacağı kısa, somut bir gerekçe yazın (“Makbuzdaki plaka 34 ABC 123; dosya 34 ABD 123”). Üstlenme biter, fotoğraflar yeniden kullanılamaz, hiçbir kurum bilgilendirilmez ve hiçbir şey kayda geçmez.</p>
<h2>İhtar ne zaman</h2>
<ul>
<li><strong>Evet:</strong> başka araca ait fotoğraf, sahte veya değiştirilmiş belge, kolluk olmadan “teslim” bildirimi, kurala aykırı davranış (araca dokunma, borçluyla konuşma).</li>
<li><strong>Hayır:</strong> eksik ama düzeltilebilir belge, okunmayan fotoğraf, iyi niyetli hata. Bunlarda gerekçe yeter.</li>
</ul>
<h2>Araç kimliği incelemeleri</h2>
<p>Şasi numarası olmayan veya plakası başka araçta görünen dosya görevlilere açılmaz. Ruhsat veya icra dosyasından şasi numarasını girip kabul edin ya da kuruma gerekçesiyle reddedin. Hedef süre {{identity_sla_hours}}.</p>`
        : `<p>Confirming a delivery is the one decision in Emanet that creates money: the partner is invoiced and the agent’s payout is created. So only an admin or owner can confirm, with a second factor from the last 15 minutes. The target is {{review_sla_hours}}.</p>
<h2>The checklist</h2>
${table(
  ['Point', 'What to look at'],
  [
    [
      'The plate matches',
      'The plate in the scene photo is the case’s plate. If it can’t be read, the chassis number or the registration must be visible.',
    ],
    [
      'The custodian’s receipt',
      'The receipt names this vehicle (plate or chassis number) and the custodian car park, and is dated after the claim.',
    ],
    [
      'Place and time are plausible',
      'The sighting’s location and time don’t contradict the photos’ times or the known addresses.',
    ],
    [
      'The photos are originals',
      'Not a screenshot, not taken from the internet, not used in another delivery. The system refuses the same file twice.',
    ],
  ],
)}
<p>The <strong>signals</strong> on the page help: the time from claim to sighting (look twice if very short), the distance to the nearest known place, the agent’s record of strikes and deliveries, a photo taken before the claim.</p>
<h2>Not accepting</h2>
<p>If the evidence isn’t enough, don’t accept, and write a short, concrete reason the agent will read (“The receipt says 34 ABC 123; the case is 34 ABD 123”). The claim ends, the photos can’t be used again, no partner is told and nothing is booked.</p>
<h2>When a strike is fair</h2>
<ul>
<li><strong>Yes:</strong> a photo of another vehicle, a forged or altered document, a “delivery” reported without the police, a breach of the rule (touching the vehicle, speaking to the debtor).</li>
<li><strong>No:</strong> a document that is missing but can be supplied, an unreadable photo, an honest mistake. The reason is enough.</li>
</ul>
<h2>Vehicle-identity reviews</h2>
<p>A case without a chassis number, or whose plate appears on another vehicle, isn’t shown to agents. Enter the chassis number from the registration or the enforcement file and accept, or reject it to the partner with a reason. The target is {{identity_sla_hours}}.</p>`,
  },
  {
    slug: 'money',
    icon: 'money',
    title: { en: 'Money: invoices and payouts', tr: 'Para: faturalar ve ödemeler' },
    summary: {
      en: 'From a confirmed delivery to an invoice paid and an agent paid, and where two people are needed.',
      tr: 'Onaylanan teslimden ödenen faturaya ve ödenen görevliye; iki kişinin gerektiği yerler.',
    },
    body: (l) =>
      l === 'tr'
        ? `${flow(['Teslim onaylandı', 'Fatura kesilir', 'e-Fatura numarası', 'Tahsilat kaydı', 'Ödeme talimatı', 'İkinci onay', 'Ödeme gönderildi'])}
<h2>Fatura</h2>
<ul>
<li>Teslim edilen dosyalar kurum bazında <strong>Faturalanacaklar</strong>’da birikir. Fatura, teslimden itibaren {{invoice_days}} içinde kesilmelidir (VUK 231/5); Bugün sayfası yaklaşanları ve gecikenleri gösterir.</li>
<li>Faturaya {{kdv_bp}} KDV eklenir; banka gibi belirlenmiş alıcılar KDV’nin bir kısmını kendileri öder (tevkifat, kurum sayfasında). Fatura Merkez’de oluşturulur; e-Fatura sistemindeki numara sonradan faturaya işlenir.</li>
<li>Kurumdan gelen ödeme <strong>tahsilat</strong> olarak kaydedilir; fatura “ödendi” olur.</li>
</ul>
<h2>Görevli ödemesi</h2>
<ul>
<li>Ödeme tutarı, teslim onaylandığı anda geçerli olan <strong>ödeme kuralından</strong> hesaplanır (ücretin bir yüzdesi veya sabit tutar; alt ve üst sınırla). Bir araçta birden fazla dosya varsa görevliye en yüksek ücret üzerinden bir kez ödenir. Ödeme, o dosyanın faturası ödenince ya da aynı teslimin ödenen faturaları ödemeyi karşılayınca hazır olur: görevli en yavaş kurumu beklemez.</li>
<li>Görevlinin vergi sınıfına göre belge, KDV ve stopaj belirlenir: mükellef olmayana gider pusulası ve {{withholding_non_taxpayer_bp}} stopaj, serbest meslek erbabına e-SMM ve {{withholding_professional_bp}}; KDV mükellefi görevli ücrete {{agent_kdv_bp}} KDV ekler ve belgesi girilmeden ödenmez. Ayrıntı: Mali müşavirin ayı.</li>
<li>Ödeme yalnızca ekipçe doğrulanmış IBAN’a yapılır. Etkin bir görevli IBAN’ını ya da ödeme şeklini kendi başına değiştiremez: talebi <strong>Bugün</strong> sayfasına düşer. Görevliyi kayıtlı numarasından arayın, IBAN’ın onun adına olduğunu kontrol edin, sonra görevli sayfasında onaylayın ya da gerekçesiyle reddedin. Karara kadar ödemeler eski bilgilerle sürer.</li>
<li>{{dual_approval_kurus}} ve üzeri ödemelerde talimatı veren ile onaylayan farklı iki yönetici olmalıdır.</li>
<li>Banka havalesi yapıldıktan sonra dekont numarasıyla “gönderildi” işaretlenir; görevliye e-posta gider.</li>
</ul>
${note('Kayıtlar çift taraflıdır: her fatura, tahsilat ve ödeme büyük deftere borç ve alacak olarak aynı anda yazılır ve değiştirilemez. Yanlış kayıt, ters kayıtla düzeltilir. Mizan sayfası her an sıfıra denk gelmelidir.')}`
        : `${flow(['Delivery confirmed', 'Invoice issued', 'E-invoice number', 'Receipt recorded', 'Payout ordered', 'Second approval', 'Payout sent'])}
<h2>Invoices</h2>
<ul>
<li>Delivered cases gather per partner under <strong>To invoice</strong>. An invoice must be issued within {{invoice_days}} of the delivery (VUK 231/5); Today shows what is close and what is late.</li>
<li>{{kdv_bp}} VAT is added; buyers such as banks pay part of it themselves (tevkifat, on the partner page). The invoice is created in Merkez; its number in the e-invoice system is recorded on it afterwards.</li>
<li>The partner’s payment is recorded as a <strong>receipt</strong>, and the invoice becomes paid.</li>
</ul>
<h2>Paying the agent</h2>
<ul>
<li>The amount comes from the <strong>payout rule</strong> in force when the delivery is confirmed (a share of the fee or a fixed amount, with a floor and a ceiling). When a vehicle has several cases, the agent is paid once, on the highest fee. The payout is ready when the invoice of that case is paid, or as soon as the paid invoices of the same delivery cover it: the agent doesn’t wait for the slowest partner.</li>
<li>The agent’s tax class decides the document, the VAT and the withholding: a gider pusulası and {{withholding_non_taxpayer_bp}} for someone not registered, an e-SMM and {{withholding_professional_bp}} for a profession; an agent registered for VAT adds {{agent_kdv_bp}} VAT and isn’t paid before their document is entered. More in The accountant’s month.</li>
<li>Money goes only to an IBAN staff have verified. An active agent can’t change their IBAN or way of being paid alone: the request comes up on <strong>Today</strong>. Call the agent on the number on file, check the IBAN is in their name, then approve it on the agent’s page or refuse it with a reason. Until then payments go on under the old details.</li>
<li>For payouts of {{dual_approval_kurus}} or more, the admin who orders and the admin who approves must be two different people.</li>
<li>After the bank transfer, the payout is marked sent with the bank’s reference, and the agent is mailed.</li>
</ul>
${note('The books are double-entry: every invoice, receipt and payout is written to the ledger as debits and credits at once and can’t be edited. A wrong entry is corrected by a reversing one. The trial balance must net to zero at any moment.')}`,
  },
  {
    slug: 'privacy',
    icon: 'privacy',
    title: { en: 'Privacy and data subjects’ requests', tr: 'Gizlilik ve ilgili kişi başvuruları' },
    summary: {
      en: 'What personal data Emanet holds, how long, and how to answer a request step by step.',
      tr: 'Emanet hangi kişisel verileri, ne kadar süre tutar ve bir başvuru adım adım nasıl yanıtlanır.',
    },
    body: (l) =>
      l === 'tr'
        ? `<h2>Ne tutulur, ne kadar</h2>
${table(
  ['Veri', 'Nerede', 'Ne kadar'],
  [
    [
      'Borçlunun adresleri, notlar',
      'Dosyanın yerleri',
      'Dosya kapandıktan {{place_retention_days}} sonra silinir.',
    ],
    [
      'Kişisel veri işaretli özel alanlar',
      'Dosya, araç, yer',
      'Şifreli saklanır; dosyayla birlikte silinir.',
    ],
    [
      'Teslim fotoğrafları ve belgeleri',
      'Kanıt deposu',
      '{{evidence_retention_days}} (ticari kayıt).',
    ],
    [
      'Teslimle bitmeyen üstlenmenin fotoğrafları',
      'Kanıt deposu',
      '{{failed_claim_evidence_days}}.',
    ],
    [
      'Kurum belgeleri',
      'Belge deposu',
      'Etkin kurum: {{evidence_retention_days}}. Tamamlanmayan başvuru: {{abandoned_onboarding_days}}.',
    ],
    [
      'Görevli kimliği',
      'Görevli kaydı',
      'T.C. kimlik no ve adres şifreli/kayıtlı tutulur, çünkü ödeme belgesinde yer almaları gerekir; ödeme yapılmamış hesap silinince bunlar da silinir. e-Devlet belgeleri incelenince silinir.',
    ],
    ['Hata kayıtları', 'Sistem', '{{ops_keep_days}}; kişisel veri içermez.'],
  ],
)}
<h2>Başvuru nasıl yanıtlanır</h2>
<ol>
<li><strong>Kaydet.</strong> Gizlilik → Başvurular’da başvuruyu açın: türü (erişim, silme, düzeltme, itiraz), kimin hakkında, hangi kanaldan ve hangi tarihte geldiği. Son tarih kendiliğinden hesaplanır: geliş tarihinden itibaren {{privacy_request_days}} (kanuni üst sınır 30 gün).</li>
<li><strong>Kimliği doğrula.</strong> Başvuranın, verinin sahibi olduğundan emin olun (KEP, ıslak imza veya kayıtlı e-posta).</li>
<li><strong>Ara.</strong> Gizlilik sayfasında plaka, şasi numarası, hesap kimliği veya adresle arayın. Arama, bulunan her kaydı ve dosyayı listeler; her arama denetim kaydına işlenir.</li>
<li><strong>Karar ver.</strong> Ticari saklama yükümlülüğü olan teslim kayıtları silinmeyebilir; bu durumda başvuru gerekçesiyle reddedilir. Diğerlerinde dosyayı gerekçe yazarak silin; kapanmış dosyanın adreslerini hemen temizleyin.</li>
<li><strong>Yanıtla ve kapat.</strong> Başvurana aynı kanaldan yanıt verin; başvuruyu sonucuyla kapatın.</li>
</ol>
${note('Silme geri alınamaz. Her silme gerekçe ve son 15 dakikada ikinci doğrulama ister; dosya depodan birkaç dakika içinde kalkar ve kurumun gördüğü listeden hemen düşer.')}`
        : `<h2>What is held, and for how long</h2>
${table(
  ['Data', 'Where', 'How long'],
  [
    [
      'The debtor’s addresses, notes',
      'The case’s places',
      'Erased {{place_retention_days}} after the case closes.',
    ],
    [
      'Custom fields marked as personal',
      'Case, vehicle, place',
      'Stored encrypted; erased with the case.',
    ],
    [
      'Photos and documents of a delivery',
      'Evidence storage',
      '{{evidence_retention_days}} (a commercial record).',
    ],
    [
      'Photos of a claim that didn’t end in delivery',
      'Evidence storage',
      '{{failed_claim_evidence_days}}.',
    ],
    [
      'A partner’s documents',
      'Document storage',
      'Active partner: {{evidence_retention_days}}. Unfinished onboarding: {{abandoned_onboarding_days}}.',
    ],
    [
      'An agent’s identity',
      'The agent’s record',
      'The T.C. kimlik no (encrypted) and the address are kept because a payment document must carry them; when an account that was never paid is deleted, they go too. The e-Devlet documents are deleted once checked.',
    ],
    ['Error records', 'System', '{{ops_keep_days}}; no personal data.'],
  ],
)}
<h2>Answering a request</h2>
<ol>
<li><strong>Record it.</strong> Under Privacy → Requests, open the request: its kind (access, erasure, correction, objection), whom it is about, how and when it arrived. The deadline is worked out for you: {{privacy_request_days}} from the day it arrived (the law’s ceiling is 30 days).</li>
<li><strong>Verify who is asking.</strong> Be sure the person is the one the data is about (KEP, wet signature, or the address on record).</li>
<li><strong>Search.</strong> On the Privacy page, search by plate, chassis number, account ID or address. The search lists every record and file found; each search is written to the audit log.</li>
<li><strong>Decide.</strong> Delivery records that commercial law requires us to keep may not be erased; then the request is refused with that reason. Otherwise erase the file with a written reason, and clear a closed case’s addresses at once.</li>
<li><strong>Answer and close.</strong> Reply through the channel the request came by, and close the request with its outcome.</li>
</ol>
${note('Erasing can’t be undone. Each erasure needs a reason and a second factor from the last 15 minutes; the file leaves storage within minutes and disappears from the partner’s list at once.')}`,
  },
  {
    slug: 'operations',
    icon: 'system',
    title: { en: 'Running the day', tr: 'Günü yürütmek' },
    summary: {
      en: 'What to look at each morning, what each queue’s deadline is, and what to do when an alert arrives.',
      tr: 'Her sabah neye bakılır, her kuyruğun süresi nedir ve uyarı geldiğinde ne yapılır.',
    },
    body: (l) =>
      l === 'tr'
        ? `<h2>Her gün</h2>
<ol>
<li><strong>Bugün</strong> sayfasını açın. Her kuyruk süresine göre renklenir: yeşil zamanında, sarı yaklaşıyor, kırmızı gecikmiş.</li>
<li>Önce kırmızıları, sonra en eski bekleyeni alın.</li>
<li>Faturalanacakları ve gönderilecek ödemeleri kapatın.</li>
<li><strong>Sistem</strong> sayfasında bir işin durup durmadığına bakın.</li>
</ol>
<h2>Kuyruklar ve süreleri</h2>
${table(
  ['Kuyruk', 'Süre', 'Neden'],
  [
    ['Teslim incelemeleri', '{{review_sla_hours}}', 'Görevli ödemesini, kurum belgelerini bekler.'],
    ['Araç kimliği incelemeleri', '{{identity_sla_hours}}', 'Karar verilene kadar araç aranmaz.'],
    ['Görevli başvuruları', '{{agent_sla_hours}}', 'Başvurana bu sürede aranacağı bildirildi.'],
    [
      'Onay bekleyen kurumlar',
      '{{onboarding_sla_hours}}',
      'Kurum sözleşmeyi onayladı, başlamak için bekliyor.',
    ],
    ['İlgili kişi başvuruları', '{{privacy_request_days}}', 'Kanuni süre (KVKK 13).'],
    ['Faturalanacak teslimler', '{{invoice_days}}', 'Kanuni süre (VUK 231/5).'],
  ],
)}
<p>Süresi aşan kuyruk günde bir kez hata olarak kaydedilir ve uyarı e-postasına girer. Uyarı e-postaları en sık {{alert_interval_minutes}} arayla gider.</p>
<h2>Uyarı geldiğinde</h2>
${table(
  ['Uyarı', 'Anlamı', 'Ne yapılır'],
  [
    [
      '<code>sla.*</code>',
      'Bir kuyrukta süresi aşan iş var.',
      'Bugün sayfasından o kuyruğu açın ve en eskiyi alın.',
    ],
    [
      '<code>cron.*</code>',
      'Zamanlanmış bir iş hata verdi.',
      'Sistem → İşler: iş bir sonraki turda düzeldiyse bir şey gerekmez. İki turdur duruyorsa geliştiriciye haber verin.',
    ],
    [
      '<code>GET /…</code>, <code>POST /…</code>',
      'Bir sayfa veya form hata verdi.',
      'Aynı hata tekrarlıyorsa adresi ve saati geliştiriciye iletin. Kayıtlarda kişisel veri yoktur.',
    ],
    [
      '<code>webhook.disabled</code>',
      'Bir kurumun webhook’u kapatıldı.',
      'Kuruma e-posta zaten gitti; sorarlarsa Kurumsal → Entegrasyonlar’dan yeniden açabileceklerini söyleyin.',
    ],
  ],
)}
<h2>Karar kaydı</h2>
<p>Yaptığınız her değişiklik adınızla <strong>Denetim</strong> kaydına yazılır ve silinemez. Bir kararın neden verildiği sorulduğunda yanıt orada olmalıdır: gerekçe alanlarını boş veya “tamam” gibi anlamsız bırakmayın.</p>
<h2>Klavye kısayolları ve konsol araçları</h2>
${table(
  ['Kısayol / araç', 'Ne yapar'],
  [
    [
      '<kbd>⌘K</kbd> / <kbd>Ctrl+K</kbd>',
      'Komut paletini açar: herhangi bir sayfaya atlar veya plaka, görevli, kurum arar.',
    ],
    ['<kbd>/</kbd>', 'Üst çubuktaki arama kutusuna odaklanır.'],
    [
      '<kbd>j</kbd> / <kbd>k</kbd> ve <kbd>Enter</kbd>',
      'İnceleme listesinde aşağı/yukarı gezinir ve seçili kaydı açar.',
    ],
    ['<kbd>n</kbd>', 'Bir inceleme sayfasındayken sıradaki incelemeye geçer.'],
    [
      '<kbd>←</kbd> / <kbd>→</kbd> ve <kbd>z</kbd>',
      'Teslim kanıtı ışık kutusunda fotoğraflar arasında gezinir ve 2× yakınlaştırır.',
    ],
    [
      'Sütun başlıkları &amp; Kopyala',
      'Tablo başlıklarına tıklayarak sıralayın; plaka, şasi no, VKN ve IBAN yanındaki Kopyala düğmeleriyle tek tıkla kopyalayın.',
    ],
  ],
)}`
        : `<h2>Every day</h2>
<ol>
<li>Open <strong>Today</strong>. Each queue is coloured by its deadline: green on time, amber due soon, red overdue.</li>
<li>Take the red ones first, then whatever has waited longest.</li>
<li>Clear what is to invoice and the payouts to send.</li>
<li>Look at <strong>System</strong> to see whether a job has stopped.</li>
</ol>
<h2>Queues and their limits</h2>
${table(
  ['Queue', 'Limit', 'Why'],
  [
    [
      'Delivery reviews',
      '{{review_sla_hours}}',
      'The agent waits for payment, the partner for its documents.',
    ],
    [
      'Vehicle-identity reviews',
      '{{identity_sla_hours}}',
      'Nobody looks for the vehicle until this is decided.',
    ],
    [
      'Agent applications',
      '{{agent_sla_hours}}',
      'The applicant was told to expect a call within this time.',
    ],
    [
      'Companies to approve',
      '{{onboarding_sla_hours}}',
      'The company accepted the agreement and waits to start.',
    ],
    ['Data subjects’ requests', '{{privacy_request_days}}', 'A legal deadline (KVKK 13).'],
    ['Deliveries to invoice', '{{invoice_days}}', 'A legal deadline (VUK 231/5).'],
  ],
)}
<p>A queue past its limit is recorded as an error once a day and goes into the alert email. Alert emails go out at most once every {{alert_interval_minutes}}.</p>
<h2>When an alert arrives</h2>
${table(
  ['Alert', 'Meaning', 'What to do'],
  [
    [
      '<code>sla.*</code>',
      'A queue has overdue work.',
      'Open that queue from Today and take the oldest item.',
    ],
    [
      '<code>cron.*</code>',
      'A scheduled job failed.',
      'System → Jobs: if it recovered on its next run, nothing is needed. If it has failed twice, tell the developer.',
    ],
    [
      '<code>GET /…</code>, <code>POST /…</code>',
      'A page or a form failed.',
      'If it repeats, pass the address and the time to the developer. The records hold no personal data.',
    ],
    [
      '<code>webhook.disabled</code>',
      'A partner’s webhook was switched off.',
      'The partner was mailed already; if they ask, they can switch it back on under Kurumsal → Integrations.',
    ],
  ],
)}
<h2>The record of decisions</h2>
<p>Every change you make is written to the <strong>Audit</strong> log with your name and can’t be removed. When someone asks why a decision was made, the answer has to be there: don’t leave a reason empty or meaningless.</p>
<h2>Keyboard shortcuts and console tools</h2>
${table(
  ['Shortcut / tool', 'What it does'],
  [
    [
      '<kbd>⌘K</kbd> / <kbd>Ctrl+K</kbd>',
      'Opens the command palette: jump to any section or search plates, agents, and companies.',
    ],
    ['<kbd>/</kbd>', 'Focuses the search box in the top bar.'],
    [
      '<kbd>j</kbd> / <kbd>k</kbd> and <kbd>Enter</kbd>',
      'Moves down and up the review list and opens the highlighted review.',
    ],
    ['<kbd>n</kbd>', 'On a review page, opens the next review in the queue.'],
    [
      '<kbd>←</kbd> / <kbd>→</kbd> and <kbd>z</kbd>',
      'Steps through photos and toggles 2× zoom in the delivery evidence lightbox.',
    ],
    [
      'Column headers &amp; Copy buttons',
      'Click table headers to sort; use Copy buttons next to plates, VINs, VKNs, and IBANs for one-click copy.',
    ],
  ],
)}`,
  },
  {
    slug: 'documents',
    icon: 'file',
    title: { en: 'Verifying e-Devlet documents', tr: 'e-Devlet belgelerini doğrulamak' },
    summary: {
      en: 'How to check an applicant’s criminal record and population register extract at e-Devlet, and what to record.',
      tr: 'Başvuranın adli sicil kaydı ve nüfus kayıt örneği e-Devlet’te nasıl doğrulanır ve ne kaydedilir.',
    },
    body: (l) =>
      l === 'tr'
        ? `<p>Başvuran iki belge yükler: <strong>adli sicil kaydı</strong> ve <strong>nüfus kayıt örneği</strong>. İkisi de e-Devlet Kapısı’ndan alınmış, üzerinde barkod numarası ve karekod bulunan belgeler olmalıdır. Yüklenen dosyaya güvenilmez: bir PDF kolayca değiştirilebilir. Güvenilen, e-Devlet’in kendi kaydıdır. Doğrulama, e-Devlet’in gösterdiği belgeyi yüklenenle karşılaştırmaktır.</p>
<h2>Yöntem 1: e-Devlet mobil uygulaması (karekod)</h2>
<ol>
<li>Telefonunuzda <strong>e-Devlet</strong> uygulamasını açın. Giriş yapmanız gerekmez.</li>
<li>Açılış ekranında <strong>“Barkodlu Belge Doğrulama”</strong>yı seçin.</li>
<li>Merkez’de görevlinin sayfasından belgeyi açın ve ekrandaki <strong>karekodu</strong> telefonla okutun.</li>
<li>Uygulama, belgenin e-Devlet’teki hâlini gösterir: kime ait olduğu, hangi kurumun verdiği, veriliş tarihi.</li>
</ol>
<h2>Yöntem 2: turkiye.gov.tr (barkod numarası)</h2>
<ol>
<li><strong>turkiye.gov.tr/belge-dogrulama</strong> adresini açın. Giriş gerekmez.</li>
<li>Belgedeki <strong>barkod numarasını</strong> girin (başvuranın yazdığı numara Merkez’de belgenin yanında görünür; belgedekiyle aynı olmalıdır).</li>
<li>İstenirse belge sahibinin <strong>T.C. kimlik numarasını</strong> girin. Bunu görüntülü görüşmede başvurandan isteyin; Merkez numarayı göstermez.</li>
<li>e-Devlet belgenin kendi kaydındaki hâlini gösterir.</li>
</ol>
<h2>Neyi karşılaştırırsınız</h2>
${table(
  ['Bakılacak', 'Olması gereken'],
  [
    ['Ad soyad', 'Başvurudaki adla harfi harfine aynı.'],
    ['Belge türü', 'Adli sicil kaydı / nüfus kayıt örneği; başka bir belge değil.'],
    ['Veriliş tarihi', 'Son 30 gün içinde.'],
    [
      'İçerik',
      'e-Devlet’in gösterdiği ile yüklenen dosya aynı. Fark varsa dosya değiştirilmiştir.',
    ],
    ['Adres (nüfus kayıt örneği)', 'Başvurudaki ikamet adresiyle tutarlı.'],
  ],
)}
<h2>Sonucu kaydetmek</h2>
${table(
  ['Sonuç', 'Ne zaman', 'Ne olur'],
  [
    [
      'Temiz',
      'Belge geçerli, kişiyle eşleşiyor ve adli sicil kaydı yok / nüfus kaydı tutarlı.',
      'Belge doğrulanmış sayılır.',
    ],
    [
      'Kaydı var',
      'Adli sicil kaydında kayıt görünüyor.',
      'Başvuru bu hâliyle etkinleştirilemez. Kısa bir gerekçe yazın; kaydın ne olduğunu yazmayın.',
    ],
    [
      'Eşleşmiyor',
      'Belge başka birine ait ya da e-Devlet’teki hâlinden farklı.',
      'Belge reddedilir; başvuran yenisini yükleyebilir. Sahtecilik şüphesinde hesabı kapatın.',
    ],
    [
      'Geçersiz',
      'Barkod bulunamadı, belge eski ya da okunamıyor.',
      'Belge reddedilir; başvuran yenisini yükler.',
    ],
  ],
)}
${note('<strong>Adli sicil kaydı özel nitelikli kişisel veridir.</strong> Yalnızca başvuranın açık rızasıyla, yalnızca bu inceleme için işlenir. Kararı kaydettiğiniz anda dosya silinmek üzere sıraya alınır; geriye yalnızca sonuç ve tarihi kalır. Kayıtta ne yazdığını hiçbir yere not etmeyin, ekran görüntüsü almayın, kimseyle paylaşmayın. Belgeyi her açışınız denetim kaydına işlenir.')}
<h2>Hangi kayıt engeldir?</h2>
<p>Bu bir hukuki değerlendirmedir ve ölçütü avukatınızla belirleyip burada yazılı hâle getirmeniz gerekir. O zamana kadar: kayıt varsa etkinleştirmeyin ve kararı bir yöneticiye bırakın.</p>`
        : `<p>An applicant uploads two documents: a <strong>criminal record</strong> (adli sicil kaydı) and a <strong>population register extract</strong> (nüfus kayıt örneği). Both must come from e-Devlet and carry a barcode number and a QR code. The uploaded file isn’t trusted: a PDF is easy to alter. What is trusted is e-Devlet’s own record. Verifying means comparing what e-Devlet shows with what was uploaded.</p>
<h2>Way 1: the e-Devlet mobile app (QR code)</h2>
<ol>
<li>Open the <strong>e-Devlet</strong> app on your phone. You don’t need to sign in.</li>
<li>On the opening screen choose <strong>“Barkodlu Belge Doğrulama”</strong>.</li>
<li>In Merkez, open the document from the agent’s page and scan the <strong>QR code</strong> on your screen with the phone.</li>
<li>The app shows the document as e-Devlet has it: whose it is, which authority issued it, and when.</li>
</ol>
<h2>Way 2: turkiye.gov.tr (barcode number)</h2>
<ol>
<li>Open <strong>turkiye.gov.tr/belge-dogrulama</strong>. No sign-in is needed.</li>
<li>Enter the document’s <strong>barcode number</strong> (the number the applicant typed is shown beside the document in Merkez; it must be the one on the document).</li>
<li>If asked, enter the holder’s <strong>T.C. kimlik no</strong>. Ask the applicant for it on the video call; Merkez doesn’t show it.</li>
<li>e-Devlet shows the document as it is on record.</li>
</ol>
<h2>What you compare</h2>
${table(
  ['Look at', 'It should be'],
  [
    ['Name', 'The name on the application, letter for letter.'],
    ['Kind of document', 'A criminal record / a population register extract, not something else.'],
    ['Date of issue', 'Within the last 30 days.'],
    [
      'Content',
      'What e-Devlet shows and the uploaded file are the same. If they differ, the file was altered.',
    ],
    ['Address (register extract)', 'Consistent with the home address on the application.'],
  ],
)}
<h2>Recording the outcome</h2>
${table(
  ['Outcome', 'When', 'What happens'],
  [
    [
      'Clear',
      'The document is valid, matches the person, and shows no criminal record / a consistent register entry.',
      'The document counts as verified.',
    ],
    [
      'Has a record',
      'The criminal record shows an entry.',
      'The application can’t be activated as it stands. Write a short reason; don’t write what the record is.',
    ],
    [
      'Doesn’t match',
      'The document is someone else’s, or differs from what e-Devlet shows.',
      'It is refused; the applicant can upload another. If you suspect forgery, close the account.',
    ],
    [
      'Not valid',
      'The barcode isn’t found, or the document is old or unreadable.',
      'It is refused; the applicant uploads another.',
    ],
  ],
)}
${note('<strong>A criminal record is special-category personal data.</strong> It is processed only on the applicant’s explicit consent and only for this check. The moment you record the decision the file is queued for deletion; only the outcome and its date remain. Don’t note anywhere what the record says, don’t take a screenshot, don’t share it. Each time you open the document is written to the audit log.')}
<h2>Which record is a bar?</h2>
<p>That is a legal judgement, and the criterion has to be set with your lawyer and written down here. Until then: if there is a record, don’t activate, and leave the decision to an admin.</p>`,
  },
  {
    slug: 'requests',
    icon: 'mail',
    title: { en: 'Asking an agent for more', tr: 'Görevliden bilgi ve belge istemek' },
    summary: {
      en: 'How to ask an applicant or an agent to correct a detail or give a document, and how each request is settled.',
      tr: 'Başvurandan ya da görevliden bir bilgiyi düzeltmesi ya da belge vermesi nasıl istenir ve her talep nasıl sonuçlanır.',
    },
    body: (l) =>
      l === 'tr'
        ? `<p>Bir başvuruda bir bilgi yanlışsa, bir belge eksikse ya da karar verebilmek için başka bir belge görmeniz gerekiyorsa, bunu telefonda ya da e-postayla değil <strong>Merkez’den</strong> istersiniz. Böylece ne istendiği, ne zaman istendiği ve ne yanıt verildiği kayıt altında olur; belge e-postayla dolaşmaz.</p>
${flow(['Görevlinin sayfası → “Bilgi ya da belge iste”', 'Görevliye e-posta gider', 'Görevli Emanet Saha’dan yanıtlar', 'Siz incelersiniz', 'Kabul / yeniden iste / geri çek'])}
<h2>Ne isteyebilirsiniz</h2>
${table(
  ['Tür', 'Seçenekler', 'Görevli nasıl yanıtlar'],
  [
    [
      'Düzeltilecek bilgi',
      'Ad soyad, T.C. kimlik no, telefon, e-posta, adres, şehir, IBAN, vergi bilgileri',
      'Bilgilerini düzeltir ve “Düzelttim” der; isterse not yazar.',
    ],
    ['Bir soru', '“Bir soru (yazıyla yanıtlanır)”', 'Yazıyla yanıtlar.'],
    [
      'Belge',
      'Adli sicil kaydı, nüfus kayıt örneği, yerleşim yeri belgesi, sürücü belgesi, vergi levhası, IBAN belgesi, başka bir belge',
      'Dosyayı yükler; e-Devlet belgelerinde barkod numarasını da yazar.',
    ],
  ],
)}
<p>Bir seferde en çok üç şey isteyebilirsiniz; her biri ayrı bir taleptir ve ayrı sonuçlanır. Her talep için görevliye <strong>bir not</strong> yazarsınız. Görevli tam olarak bunu okur: neyin yanlış olduğunu ve ne yapması gerektiğini, konuşur gibi yazın. Adli sicil kaydında ne yazdığını asla nota yazmayın.</p>
<h2>İstediğinizde ne olur</h2>
<ul>
<li><strong>Başvuru incelemedeyse</strong> (kimlik doğrulaması bekliyor), başvuru başvurana geri döner. Her şeyi yanıtlayıp başvuruyu yeniden gönderene kadar sırada görünmez. Girdiği hiçbir şey kaybolmaz.</li>
<li><strong>Görevli etkinse</strong>, çalışmaya devam eder. Etkin bir görevlinin kilitli bilgileri (ad, şehir, vergi bilgileri, kimlik no) yalnızca siz o bilgiyi istediğiniz sürece değiştirilebilir.</li>
<li>Görevliye yanıt için {{agent_request_days}} verilir. Süre geçince talep sayfada “Gecikti” görünür; kendiliğinden bir şey olmaz. Arayın ya da talebi geri çekip başvuruyu reddedin.</li>
</ul>
<h2>Yanıt geldiğinde</h2>
<p>Yanıtlar <strong>Bugün</strong> sayfasında “Görevlilerden gelen yanıtlar” altında görünür.</p>
<ul>
<li><strong>Bilgi:</strong> sayfanın başındaki bilgilerle karşılaştırın. Doğruysa “Yanıtı kabul et”. Değilse neyin hâlâ eksik olduğunu yazıp “Yeniden iste”.</li>
<li><strong>Belge:</strong> belge, “Sözleşme ve belgeler” bölümünde görünür. Açın, doğrulayın, sonucu kaydedin. “Temiz” sonucu talebi kabul eder. “Eşleşmiyor” ya da “Geçersiz” belgeyi kendiliğinden yeniden ister ve görevliye e-posta gider. Karardan sonra dosya silinir.</li>
<li>Artık gerek kalmadıysa “Bu talebi geri çek”.</li>
</ul>
${note('Sonuçlanmamış talebi olan bir başvuru yeniden gönderilemez ve görevli etkinleştirilemez. Etkinleştirmeden önce her talebi kabul edin ya da geri çekin.')}`
        : `<p>When a detail in an application is wrong, a document is missing, or you need to see another document before you can decide, you ask for it <strong>in Merkez</strong>, not by phone or email. Then what was asked, when, and what was answered is on record, and no document travels by email.</p>
${flow(['Agent’s page → “Ask for a detail or a document”', 'The agent is emailed', 'The agent answers in Emanet Saha', 'You check it', 'Accept / ask again / withdraw'])}
<h2>What you can ask for</h2>
${table(
  ['Kind', 'Choices', 'How the agent answers'],
  [
    [
      'A detail to correct',
      'Name, T.C. kimlik no, phone, email, address, city, IBAN, tax details',
      'Corrects their details and says “I corrected it”, with a note if they want.',
    ],
    ['A question', '“A question (answered in words)”', 'Answers in words.'],
    [
      'A document',
      'Criminal record, population register extract, residence record, driving licence, tax certificate, proof of IBAN, another document',
      'Uploads the file; for e-Devlet documents also types the barcode number.',
    ],
  ],
)}
<p>You can ask for up to three things at once; each is its own request and is settled on its own. For each you write <strong>a note</strong> to the agent. They read exactly that: say what is wrong and what to do, as you would speak. Never write what a criminal record says.</p>
<h2>What happens when you ask</h2>
<ul>
<li><strong>An application under review</strong> (waiting for the identity check) goes back to the applicant. It leaves the queue until they have answered everything and sent it again. Nothing they entered is lost.</li>
<li><strong>An active agent</strong> keeps working. An active agent’s locked details (name, city, tax details, ID number) can be changed only while you are asking for that detail.</li>
<li>The agent is given {{agent_request_days}} to answer. After that the request shows “Late” on the page; nothing happens by itself. Call them, or withdraw the request and reject the application.</li>
</ul>
<h2>When the answer comes</h2>
<p>Answers appear on <strong>Today</strong> under “Answers from agents”.</p>
<ul>
<li><strong>A detail:</strong> compare with the details at the top of the page. If right, “Accept the answer”. If not, write what is still missing and “Ask again”.</li>
<li><strong>A document:</strong> it appears under “Agreement and documents”. Open it, verify it, record the result. “Clear” accepts the request. “Doesn’t match” or “Not valid” asks for it again by itself and emails the agent. The file is deleted with the decision.</li>
<li>If you no longer need it, “Withdraw this request”.</li>
</ul>
${note('An application with an unsettled request can’t be sent again and the agent can’t be activated. Accept or withdraw every request before you activate.')}`,
  },
  {
    slug: 'erasure',
    icon: 'lock',
    title: { en: 'Erasure and the sealed archive', tr: 'Silme ve mühürlü arşiv' },
    summary: {
      en: 'How an agent’s request to be erased is carried out or refused, what is removed, what is kept sealed, and who may open it.',
      tr: 'Görevlinin silme talebi nasıl yerine getirilir ya da reddedilir; ne kaldırılır, ne mühürlü saklanır ve kim açabilir.',
    },
    body: (l) =>
      l === 'tr'
        ? `<p>Her görevli, Emanet Saha’daki <strong>“Verilerim”</strong> sayfasından kişisel verilerinin silinmesini isteyebilir. Talep kendiliğinden <strong>Gizlilik → Talepler</strong> listesine düşer ve {{privacy_request_days}} içinde yanıtlanmak zorundadır (KVKK m.13). Görevli, karar verilene kadar talebini geri alabilir.</p>
${flow(['Görevli talep eder', 'Gizlilik → Talepler', 'Yönetici: “Yerine getir ya da reddet”', 'Silinir ve mühürlenir', 'Görevliye e-posta'])}
<h2>Karar: yalnızca sahip ya da yönetici</h2>
<p>Silme sayfası, silmenin neyi durduracağını gösterir:</p>
${table(
  ['Durum', 'Ne yaparsınız'],
  [
    [
      'Gönderilmemiş ödeme var',
      'Silme, ödemenin yapılacağı IBAN’ı da kaldırır; sistem silmeye izin vermez. Önce ödemeyi gönderin, sonra silin. Otuz gün yetmeyecekse talebi gerekçesiyle reddedin ve ödeme sonrası yeniden başvurabileceğini yazın.',
    ],
    ['Açık üstlenme var', 'Silmeyle birlikte bırakılır. Engel değildir.'],
    [
      'Gönderilmiş ödeme var',
      'Engel değildir. Vergi belgeleri için kimlik numarası ve adres şifreli olarak yerinde kalır; diğer her şey gider.',
    ],
    ['İncelemede bir teslim var', 'Önce incelemeyi sonuçlandırın.'],
  ],
)}
<p>Reddederseniz gerekçeniz görevliye <strong>aynen</strong> e-postayla gider. Ret hukuka dayanmalıdır: hangi yükümlülüğün engel olduğunu ve ne zaman yeniden başvurabileceğini yazın.</p>
<h2>Silme ne yapar</h2>
<ul>
<li><strong>Kaldırılır:</strong> ad soyad, kimlik numarası, telefon, e-posta, adres, şehir, IBAN, vergi bilgileri, kimlik doğrulama kayıtları, belgeler, personelin talepleri. Hesap kalıcı olarak kapanır.</li>
<li><strong>Kalır:</strong> ödemeler ve yevmiye (VUK 253, TTK 82). Artık kimseyi göstermeyen bir hesap kimliğine bağlıdır.</li>
<li><strong>Mühürlenir:</strong> kaldırılanların şifreli bir kopyası ve depoda duran belgeler, mühürlü arşive alınır.</li>
<li><strong>Yok edilir:</strong> adli sicil kaydı dosyası. Arşive alınmaz; özel nitelikli veridir ve açık rızaya dayanır, silme talebi bu rızayı geri alır.</li>
</ul>
<p>Görevli giriş hesabını silerse aynı işlem sorulmadan yapılır.</p>
<h2>Mühürlü arşiv nedir, ne değildir</h2>
<p>Arşiv, silinen verilerin <strong>şifreli</strong> bir kopyasıdır. Tek amacı; mahkeme, savcılık, bir kurum ya da bir uyuşmazlık sorduğunda yanıt verebilmektir. Ürünün hiçbir yeri arşivi okumaz; listede kimsenin adı görünmez. {{erasure_archive_days}} sonra içerik ve dosyalar kendiliğinden yok edilir; yalnızca “şu tarihte silindi, şu tarihte yok edildi” satırı kalır.</p>
${note('Bu, KVKK m.7 anlamında silme değil, erişimi kısıtlı saklamadır. Görevlilere verilen aydınlatma metni bunu açıkça söyler. Hukuki dayanağı ve süresi avukatın onayına bağlıdır (Hazırlık sayfası).')}
<h2>Arşivden bir kaydı açmak</h2>
<ol>
<li><strong>Gizlilik → Silinen verilerin mühürlü arşivi.</strong> Yalnızca sahip ve yönetici görür.</li>
<li>Kaydı hesap kimliği, arşiv kimliği ya da kişinin o zamanki e-posta adresi ile bulun.</li>
<li><strong>Gerekçeyi yazın:</strong> dosya ya da yazı numarası ve kimin istediği (“İzmir 3. Asliye Hukuk 2027/123 sayılı yazı”). En az on karakter. “Bakmak için” bir gerekçe değildir.</li>
<li>“Aç ve indir”: kayıt düz metin (.txt) olarak iner. Dosyalar ayrı ayrı, her biri kendi gerekçesiyle indirilir.</li>
</ol>
<p>Her açılış, dosya oluşturulmadan <strong>önce</strong> kaydedilir: kim, ne zaman, neyi, neden. Bu kayıt arşiv sayfasında ve denetim kaydında görünür ve değiştirilemez. İndirdiğiniz dosya artık sizin sorumluluğunuzdadır: yalnızca iş gerektirdiği sürece saklayın, paylaşırken şifreli kanal kullanın, iş bitince silin.</p>
${table(
  ['Soru', 'Yanıt'],
  [
    [
      'Arşivden veri geri yüklenebilir mi?',
      'Hayır. Arşiv bir geri dönüş yolu değildir; görevli yeniden çalışmak isterse yeni bir hesapla baştan başvurur.',
    ],
    [
      'Kişi “arşivdeki kopyamı da silin” derse?',
      'Talebi Gizlilik sayfasına kaydedin ve avukata sorun. Karar hukuki bir değerlendirmedir.',
    ],
    [
      'Destek personeli arşivi görebilir mi?',
      'Hayır. Liste de kayıtlar da yalnızca sahip ve yöneticiye açıktır; indirme için ayrıca son 15 dakika içinde ikinci doğrulama gerekir.',
    ],
  ],
)}`
        : `<p>Every agent can ask for their personal data to be erased, on the <strong>“My data”</strong> page in Emanet Saha. The request arrives by itself under <strong>Privacy → Requests</strong> and must be answered within {{privacy_request_days}} (KVKK art. 13). The agent can withdraw it until it is decided.</p>
${flow(['The agent asks', 'Privacy → Requests', 'An admin: “Carry out or refuse”', 'Erased and sealed', 'The agent is emailed'])}
<h2>The decision: owner or admin only</h2>
<p>The erase page shows what erasing would stop:</p>
${table(
  ['Situation', 'What you do'],
  [
    [
      'A payout is not sent yet',
      'Erasing removes the IBAN it would be paid to, so the system won’t erase. Send the payout first, then erase. If thirty days won’t be enough, refuse with the reason and say they can ask again once paid.',
    ],
    ['An open claim', 'Released with the erasure. Not an obstacle.'],
    [
      'A payout was sent',
      'Not an obstacle. The ID number and address stay sealed in place for the tax documents; everything else goes.',
    ],
    ['A delivery under review', 'Decide the review first.'],
  ],
)}
<p>If you refuse, the agent is emailed your reason <strong>word for word</strong>. A refusal must rest on the law: say which obligation stops you and when they can ask again.</p>
<h2>What erasing does</h2>
<ul>
<li><strong>Removed:</strong> name, ID number, phone, email, address, city, IBAN, tax details, identity-check records, documents, requests from staff. The account is closed for good.</li>
<li><strong>Kept:</strong> payouts and the journal (VUK 253, TTK 82), tied to an account ID that no longer names anyone.</li>
<li><strong>Sealed:</strong> one encrypted copy of what was removed, and the documents still in storage, go into the sealed archive.</li>
<li><strong>Destroyed:</strong> the file of a criminal record. It is never archived: it is special-category data held on explicit consent, and a request to erase withdraws that consent.</li>
</ul>
<p>If the agent deletes their sign-in account, the same happens without asking.</p>
<h2>What the sealed archive is, and isn’t</h2>
<p>The archive is an <strong>encrypted</strong> copy of what was erased. Its only purpose is to answer a court, a prosecutor, an authority or a claim. Nothing in the product reads it, and its list names nobody. After {{erasure_archive_days}} the content and files are destroyed by themselves; only the line “erased on, destroyed on” remains.</p>
${note('This is restricted storage, not deletion in the sense of KVKK art. 7. The privacy notice given to agents says so plainly. Its legal basis and its period depend on the lawyer’s sign-off (the Readiness page).')}
<h2>Opening a record</h2>
<ol>
<li><strong>Privacy → Sealed archive of erased data.</strong> Only owners and admins see it.</li>
<li>Find the record by the account ID, the archive ID, or the email address the person had.</li>
<li><strong>Write the reason:</strong> the case or letter number and who asked (“İzmir 3rd Civil Court, letter 2027/123”). At least ten characters. “To have a look” is not a reason.</li>
<li>“Open and download”: the record comes as plain text (.txt). Files are downloaded one by one, each with its own reason.</li>
</ol>
<p>Every opening is recorded <strong>before</strong> the file is made: who, when, what, why. That record shows on the archive page and in the audit log and can’t be changed. The downloaded file is now your responsibility: keep it only as long as the matter needs, share it over an encrypted channel, delete it when done.</p>
${table(
  ['Question', 'Answer'],
  [
    [
      'Can data be restored from the archive?',
      'No. The archive is not a way back; an agent who wants to work again applies from the start with a new account.',
    ],
    [
      'What if the person says “erase the archived copy too”?',
      'Record the request under Privacy and ask the lawyer. The decision is a legal assessment.',
    ],
    [
      'Can support staff see the archive?',
      'No. The list and the records are open to owners and admins only; a download also needs a second factor from the last 15 minutes.',
    ],
  ],
)}`,
  },
  {
    slug: 'readiness',
    icon: 'scale',
    title: { en: 'Before the first customer', tr: 'İlk müşteriden önce' },
    summary: {
      en: 'What the law asks of a service like this, what Emanet already does about each point, and what only a lawyer or an accountant can sign.',
      tr: 'Mevzuatın böyle bir hizmetten ne istediği, Emanet’in her başlıkta ne yaptığı ve yalnızca avukatın ya da mali müşavirin imzalayabileceği şeyler.',
    },
    body: (l) =>
      l === 'tr'
        ? `<p><strong>Hazırlık</strong> sayfası iki tür kontrol gösterir: sistemin kendisinin görebildikleri ve bir kişinin kaydettiği onaylar. Onay, verildiği sürüm için geçerlidir; metin değişince onay düşer. Ayar açıkken onaylar tamamlanmadan kurum onaylanamaz, görevli etkinleştirilemez.</p>
<h2>Avukat ve mali müşavir için süreç</h2>
<ol>
<li><strong>Paketi gönderin.</strong> Hazırlık sayfasında her inceleyenin bir şeridi vardır; “Paketi yazdırmak için aç” ile paketi yazdırın ya da PDF kaydedin. Avukatın paketinde sözleşmelerin tam metni, sürümü ve SHA-256 özeti; mali müşavirin paketinde şirket bilgileri, vergi sınıfları ve oranlar, kurumların KDV tevkifatı, yevmiye kayıtları ve süreler vardır. İkisinde de açık sorular ve imza sayfası bulunur.</li>
<li><strong>İnceleme ve düzeltmeler.</strong> İnceleyen soruları yazılı yanıtlar. Metin değişikliğini geliştirici yapar; oran değişikliğini siz Ayarlar’da yaparsınız.</li>
<li><strong>Son metin.</strong> Metinler “taslak” ibaresi kaldırılarak yayımlanır; sürüm değiştiği için paket yeniden yazdırılır ve imzalatılır.</li>
<li><strong>Onayı kaydedin.</strong> İmzalı paket gelince şeritteki onayı inceleyenin adıyla kaydedin; nota imzalı paketin tarihini yazın.</li>
</ol>
<h2>Mevzuat haritası</h2>
${table(
  ['Konu', 'Dayanak', 'Emanet ne yapıyor', 'Kimin imzası'],
  [
    [
      'Yakalamayı kim yapar',
      'İİK; kolluğun yetkisi',
      'Görevli araca dokunmaz, yalnızca görür ve 112’yi arar. Sözleşme ve kurallar bunu kesin yasak olarak yazar.',
      'Avukat',
    ],
    [
      'Israrlı takip, özel hayat',
      'TCK 123/A, 132–136',
      'Kişi değil araç aranır; adresler yalnızca üstlenen görevliye, süreyle sınırlı gösterilir; her görüntüleme kaydedilir.',
      'Avukat',
    ],
    [
      'Kişisel veriler',
      'KVKK m.4–5, 10, 12',
      'Aydınlatma metinleri; saklama süreleri ayarlardan; silme ve başvuru kaydı; alan düzeyinde şifreleme.',
      'Avukat',
    ],
    [
      'Özel nitelikli veri (adli sicil)',
      'KVKK m.6',
      'Ayrı açık rıza; yalnızca sonuç saklanır; dosya kararla birlikte silinir.',
      'Avukat',
    ],
    [
      'Yurt dışına aktarım',
      'KVKK m.9',
      'Veriler AB’de saklanır. Standart sözleşme imzalanmalı ve 5 iş günü içinde Kurul’a bildirilmelidir.',
      'Avukat',
    ],
    ['VERBİS', 'KVKK m.16', 'Kayıt yükümlülüğü ve istisnalar değerlendirilmelidir.', 'Avukat'],
    [
      'Bankaların destek hizmeti alımı',
      'BDDK destek hizmetleri mevzuatı',
      'Hizmet sözleşmesi taslağı; denetim, gizlilik ve alt yüklenici hükümleri gözden geçirilmelidir.',
      'Avukat',
    ],
    [
      'Görevlinin statüsü',
      'İş Kanunu, 5510, TBK',
      'Bağımsız çalışma, iş ve süre taahhüdü yok, yalnızca teslimde ödeme. Bağımlılık ilişkisi doğmaması için uygulamanın da böyle kalması gerekir.',
      'Avukat',
    ],
    [
      'Fatura',
      'VUK 231/5, e-Fatura',
      'Teslimden itibaren 7 gün uyarısı; e-Fatura numarası kaydı.',
      'Mali müşavir',
    ],
    [
      'Görevli ödemelerinin belgesi',
      'VUK 234, GVK 94',
      'Ödeme başına ad, kimlik/vergi no, adres, brüt, stopaj, net dökümü. Belgeyi (e-gider pusulası ya da görevlinin faturası/SMM’si) mali müşavir düzenler.',
      'Mali müşavir',
    ],
    [
      'Stopaj oranları',
      'GVK 94',
      'Üç ayar; varsayılan %0. Oranı mali müşavir belirler.',
      'Mali müşavir',
    ],
    [
      'Defter ve saklama',
      'TTK 82, VUK 253',
      'Değiştirilemeyen çift taraflı kayıt; on yıl saklama.',
      'Mali müşavir',
    ],
  ],
)}
${note('Bu tablo bir yol haritasıdır, hukuki görüş değildir. Her satırın karşısındaki kişi metni okuyup onayladığında Hazırlık sayfasına adıyla işlenir.')}
<h2>Dört onay</h2>
<ul>
<li><strong>Hizmet sözleşmesi</strong> (avukat): kurumların onayladığı metin.</li>
<li><strong>Saha görevlisi sözleşmesi</strong> (avukat): görevlinin onayladığı sözleşme, aydınlatma ve açık rıza.</li>
<li><strong>Gizlilik</strong> (avukat): aydınlatma metinleri, VERBİS değerlendirmesi, yurt dışı aktarım düzeni, saklama süreleri.</li>
<li><strong>Muhasebe</strong> (mali müşavir): KDV ve stopaj oranları, belge akışı, hesap planı eşlemesi.</li>
</ul>`
        : `<p>The <strong>Readiness</strong> page shows two kinds of checks: ones the system can see for itself, and sign-offs a person records. A sign-off holds for the version it was given for; when the text changes, it lapses. While the setting is on, no company can be approved and no agent activated without them.</p>
<h2>The process for the lawyer and the accountant</h2>
<ol>
<li><strong>Send the pack.</strong> Each reviewer has a lane on the Readiness page; “Open the pack to print” prints it or saves it as PDF. The lawyer’s pack holds the agreements in full with their version and SHA-256 digest; the accountant’s holds the company details, the tax classes and rates, each partner’s VAT withholding, the journal entries and the deadlines. Both carry the open questions and a signature page.</li>
<li><strong>Review and changes.</strong> The reviewer answers the questions in writing. The developer changes a text; you change a rate in Settings.</li>
<li><strong>Final texts.</strong> The texts are published without the “draft” mark; the version changes, so the pack is printed and signed again.</li>
<li><strong>Record the sign-off.</strong> When the signed pack is back, record the sign-off in the lane with the reviewer’s name; put the signed pack’s date in the note.</li>
</ol>
<h2>The map of the law</h2>
${table(
  ['Subject', 'Basis', 'What Emanet does', 'Whose signature'],
  [
    [
      'Who seizes',
      'Enforcement law; police powers',
      'An agent never touches a vehicle, only sees it and calls 112. The agreement and the rules make that an absolute prohibition.',
      'Lawyer',
    ],
    [
      'Stalking, private life',
      'Penal Code 123/A, 132–136',
      'Vehicles are looked for, not people; addresses are shown only to the claiming agent, for a limited time; each view is recorded.',
      'Lawyer',
    ],
    [
      'Personal data',
      'KVKK arts. 4–5, 10, 12',
      'Privacy notices; retention from settings; erasure and a request register; field-level encryption.',
      'Lawyer',
    ],
    [
      'Special-category data (criminal record)',
      'KVKK art. 6',
      'A separate explicit consent; only the outcome is kept; the file goes with the decision.',
      'Lawyer',
    ],
    [
      'Transfer abroad',
      'KVKK art. 9',
      'Data is stored in the EU. The standard contract must be signed and the Board notified within 5 working days.',
      'Lawyer',
    ],
    [
      'VERBİS',
      'KVKK art. 16',
      'The duty to register, and its exemptions, must be assessed.',
      'Lawyer',
    ],
    [
      'Banks buying support services',
      'BDDK outsourcing rules',
      'The service agreement draft; its audit, confidentiality and subcontractor clauses need review.',
      'Lawyer',
    ],
    [
      'The agent’s status',
      'Labour law, social security law, Code of Obligations',
      'Independent work, no promised work or hours, payment only on delivery. Practice must stay that way so that no employment arises.',
      'Lawyer',
    ],
    [
      'Invoices',
      'VUK 231/5, e-invoice',
      'A seven-day warning from delivery; the e-invoice number is recorded.',
      'Accountant',
    ],
    [
      'Documents for agent payments',
      'VUK 234, GVK 94',
      'Per payment: name, ID or tax number, address, gross, withholding, net. The accountant issues the document (an e-gider pusulası, or the agent’s invoice or receipt).',
      'Accountant',
    ],
    [
      'Withholding rates',
      'GVK 94',
      'Three settings, 0 % by default. The accountant sets the rate.',
      'Accountant',
    ],
    [
      'Books and retention',
      'TTK 82, VUK 253',
      'A double-entry record that can’t be edited; kept ten years.',
      'Accountant',
    ],
  ],
)}
${note('This table is a map, not legal advice. When the person named in a row has read and confirmed the text, it is recorded on the Readiness page with their name.')}
<h2>The four sign-offs</h2>
<ul>
<li><strong>Service agreement</strong> (lawyer): the text companies accept.</li>
<li><strong>Agent agreement</strong> (lawyer): the agreement, notice and explicit consent an agent accepts.</li>
<li><strong>Privacy</strong> (lawyer): the notices, the VERBİS assessment, the transfer arrangement, the retention periods.</li>
<li><strong>Accounting</strong> (accountant): VAT and withholding rates, the document flow, the chart-of-accounts mapping.</li>
</ul>`,
  },
  {
    slug: 'accounting',
    icon: 'chart',
    title: { en: 'The accountant’s month', tr: 'Mali müşavirin ayı' },
    summary: {
      en: 'What to hand the accountant each month, what each file holds, and which document belongs to which payment.',
      tr: 'Her ay mali müşavire ne verilir, her dosyada ne vardır ve hangi ödemeye hangi belge düzenlenir.',
    },
    body: (l) =>
      l === 'tr'
        ? `<p><strong>Para → Muhasebe</strong> sayfası bir takvim ayında (Türkiye saati) kayda geçen her şeyi, mali müşavirin kendi programına gireceği biçimde verir. Hiçbir şeyi değiştirmez. Sayfayı her açış, T.C. kimlik numaraları gösterildiği için denetim kaydına işlenir.</p>
<h2>Altı dosya</h2>
${table(
  ['Dosya', 'İçeriği', 'Ne için'],
  [
    [
      'Satış faturaları',
      'Fatura no, tarih, kurum unvanı, VKN, vergi dairesi, matrah, KDV, tevkifat oranı, tutarı ve kodu, tahsil edilecek toplam, durum.',
      'KDV beyannamesi (tevkifatlı işlemler dahil), cari hesap.',
    ],
    ['Tahsilatlar', 'Valör tarihi, kurum, tutar, banka referansı, fatura no.', 'Banka mutabakatı.'],
    [
      'Görevli ödemeleri',
      'Ödeme ve teslim tarihi, ad soyad, T.C. kimlik no veya VKN, adres, vergi sınıfı, belge türü ve no, brüt, KDV, stopaj oranı ve bendi, stopaj, net, IBAN, banka referansı.',
      'Gider pusulası ya da görevlinin e-Fatura/e-SMM’si; muhtasar.',
    ],
    [
      'Muhtasar',
      'Ayda alacaklandırılan ücretlerin stopajı, GVK 94 bendine ve orana göre.',
      'Muhtasar ve prim hizmet beyannamesi (izleyen ayın 26’sı; tatilse ilk iş günü).',
    ],
    [
      'KDV özeti',
      'Satış matrahı ve KDV’si, alıcıların tevkif ettiği KDV, ödenecek KDV, görevli belgelerindeki indirilecek KDV, yalnız bu ayın ödenecek ya da devreden KDV’si, son gün.',
      'KDV beyannamesi (izleyen ayın 28’i; tatilse ilk iş günü).',
    ],
    [
      'Yevmiye',
      'Her kaydın tarihi, türü, açıklaması, hesap kodu ve adı, borç, alacak.',
      'Defter kayıtları, mizan kontrolü.',
    ],
  ],
)}
<p>Dosyalar noktalı virgülle ayrılmış CSV’dir (UTF-8); tutarlar virgüllü ondalıkla liradır. Excel’de doğrudan açılır. Ba/Bs formları Eylül 2024’ten beri verilmiyor (VUK Genel Tebliği 565).</p>
<h2>Hangi ödemeye hangi belge</h2>
<p>Görevli Saha’da vergi durumunu seçer; ödemenin vergi sınıfı ücret kaydedildiği anda sabitlenir. Görevliye gösterilen tutar KDV hariçtir; stopaj bu tutar üzerinden kesilir.</p>
${table(
  ['Vergi sınıfı', 'Belge', 'KDV', 'Stopaj'],
  [
    [
      'Mükellef değil',
      'Gider pusulası; Emanet ödeme günü düzenler (GP-yıl-sıra), görevli imzalar.',
      'Yok',
      'GVK 94/2-b, {{withholding_non_taxpayer_bp}}',
    ],
    ['Esnaf muafiyeti', 'Gider pusulası.', 'Yok', 'GVK 94/13-d, {{withholding_esnaf_exempt_bp}}'],
    [
      'Ticari kazanç',
      'Görevlinin e-Fatura / e-Arşiv faturası.',
      '{{agent_kdv_bp}} eklenir',
      '{{withholding_commercial_bp}}',
    ],
    [
      'Serbest meslek',
      'Görevlinin e-SMM’si.',
      '{{agent_kdv_bp}} eklenir',
      'GVK 94/2-b, {{withholding_professional_bp}}',
    ],
    ['Şirket', 'Görevlinin e-Faturası.', '{{agent_kdv_bp}} eklenir', '{{withholding_company_bp}}'],
  ],
)}
${note('KDV mükellefi görevliye, belgesinin numarası girilmeden (görevli Saha’dan ya da siz ödeme sayfasından) ödeme talimatı verilemez. Belgedeki KDV o anda 191’e kaydedilir. Oranlar ve bentler araştırılmış varsayılanlardır; Hazırlık’taki muhasebe paketiyle mali müşavire onaylatılır.')}
<p>Mali müşavir Ayarlar’da yıllık bir uyarı sınırı belirleyebilir ({{unregistered_yearly_limit_kurus}}): gider pusulasıyla ödenen bir görevlinin yıllık kazancı bunu aşınca ödeme satırında uyarı görünür, görevliye de Saha’da vergi kaydı açmayı düşünmesi söylenir. Ödeme reddedilmez; karar mali müşavirindir.</p>
<h2>Stopaj hangi ay beyan edilir</h2>
<p>Ücret, teslim onaylandığında görevlinin hesabına (320) alacak yazılır. GVK 94’e göre bu “hesaben ödeme”dir; stopaj, ödeme ayı değil teslim ayı için beyan edilir. Muhtasar dosyası bu yüzden ayda alacaklandırılan ücretleri gösterir. Mali müşavir 381’de tahakkuk ettirmeyi tercih ederse Hazırlık’taki soruya yazsın.</p>
<h2>KDV tevkifatı</h2>
<p>Bankalar “belirlenmiş alıcı”dır ve hizmet alımlarında KDV’nin 5/10’unu kendileri öder. Faturada KDV’nin tamamı görünür; kurum bize matrah + KDV − tevkifatı öder, tevkif edilen kısım 391’e yazılmaz. Her kurumun oranı kurum sayfasındadır (bankalarda varsayılan 5/10). e-Faturada tevkifat kodu 616’dır (diğer hizmetler, KDV GUT I/C-2.1.3.2.13). KDV dahil toplamı {{kdv_withholding_min_kurus}} tutarını aşmayan faturada tevkifat uygulanmaz (I/C-2.1.3.4.1; VUK 232’deki yıllık fatura sınırı, her ocak Ayarlar’da güncellenir).</p>
<h2>Şu an ödenecekler</h2>
<p>Sayfanın başında tüm ayların toplamı durur: vergi dairesine yaklaşık borç (stopaj, KDV ve beyannamelerin damga vergisi), geçici vergi tahmini ve görevlilere henüz gönderilmeyen ücretler; her verginin son günü, kodu ve nereye ödeneceği. Tutarlar tahmindir: Emanet dışındaki giderler ve KDV’leri bilinmediğinden KDV ve geçici vergi en fazla bu kadardır; kesin tutar beyannamededir. Vergi ödenince <strong>Ödendi olarak işaretle</strong> ile gerçek tutarı girin. Bu işaret yevmiyeye kayıt düşmez; kaydı mali müşavir yapar.</p>
<h2>Aylık sıra</h2>
<ol>
<li>Ay bitince <strong>Para → Muhasebe</strong>’de ayı seçin.</li>
<li><strong>Eksik bilgiler</strong> ve <strong>belge bekleyen ödemeler</strong> uyarısı varsa önce onları tamamlayın.</li>
<li>Borç ve alacak toplamlarının eşit olduğunu kontrol edin.</li>
<li>Dosyaları indirip mali müşavire gönderin; muhtasar son günü sayfada yazar.</li>
<li><strong>Ayı teslim edildi olarak işaretleyin.</strong> Geçmiş bir aya zaten kayıt düşülemez; bu işaret, paketin kim tarafından ve ne zaman alındığını kaydeder.</li>
</ol>
<h2>Hesaplar</h2>
${table(
  ['Olay', 'Kayıt'],
  [
    ['Teslim onaylandı', '740 ücret / 320.görevli ücret − stopaj / 360 stopaj'],
    ['Görevli belgesi girildi', '191 KDV / 320.görevli KDV'],
    ['Fatura kesildi', '120.kurum toplam / 600 matrah / 391 KDV − tevkifat'],
    ['Kurum ödedi', '102 / 120.kurum'],
    ['Görevliye ödendi', '320.görevli / 102'],
  ],
)}
<p>Kayıtlar Tekdüzen Hesap Planı kodlarıyla tutulur. Mali müşavir farklı bir eşleme isterse hesap adlarını bildirmeniz yeterlidir.</p>`
        : `<p><strong>Money → Accounting</strong> gives everything booked in one calendar month (Turkey time) in the shape an accountant enters into their own system. It changes nothing. Each opening of the page is written to the audit log, because it shows national ID numbers.</p>
<h2>Six files</h2>
${table(
  ['File', 'What it holds', 'What for'],
  [
    [
      'Sales invoices',
      'Number, date, the partner’s legal name, tax number, tax office, net, VAT, the VAT share the partner withholds, total to collect, status.',
      'The VAT return (including withheld VAT), receivables.',
    ],
    [
      'Receipts',
      'Value date, partner, amount, bank reference, invoice number.',
      'Bank reconciliation.',
    ],
    [
      'Payments to agents',
      'Dates paid and delivered, name, national ID or tax number, address, tax class, document kind and number, gross, VAT, withholding rate and article, withholding, net, IBAN, bank reference.',
      'The gider pusulası, or the agent’s e-Fatura/e-SMM; the withholding return.',
    ],
    [
      'Withholding return',
      'Withholding on fees credited in the month, by GVK 94 article and rate.',
      'The muhtasar return (26th of the next month).',
    ],
    [
      'VAT summary',
      'Sales base and VAT, VAT withheld by buyers, VAT due, deductible VAT on agents’ documents.',
      'The VAT return.',
    ],
    [
      'Journal',
      'Each entry’s date, kind, memo, account code and name, debit, credit.',
      'The books; checking the trial balance.',
    ],
  ],
)}
<p>The files are semicolon-separated CSV (UTF-8); amounts are lira with a decimal comma. They open directly in Excel. Ba/Bs forms were abolished in September 2024 (VUK General Communiqué 565).</p>
<h2>Which document for which payment</h2>
<p>The agent chooses their tax status in Saha; the payment’s tax class is fixed when the fee is booked. The amount shown to the agent is before VAT; withholding is on that amount.</p>
${table(
  ['Tax class', 'Document', 'VAT', 'Withholding'],
  [
    [
      'Not registered',
      'A gider pusulası Emanet issues on the day of payment (GP-year-number); the agent signs it.',
      'None',
      'GVK 94/2-b, {{withholding_non_taxpayer_bp}}',
    ],
    [
      'Esnaf muafiyeti',
      'A gider pusulası.',
      'None',
      'GVK 94/13-d, {{withholding_esnaf_exempt_bp}}',
    ],
    [
      'Commercial',
      'The agent’s e-Fatura / e-Arşiv invoice.',
      '{{agent_kdv_bp}} added',
      '{{withholding_commercial_bp}}',
    ],
    [
      'Profession',
      'The agent’s e-SMM.',
      '{{agent_kdv_bp}} added',
      'GVK 94/2-b, {{withholding_professional_bp}}',
    ],
    ['Company', 'The agent’s e-Fatura.', '{{agent_kdv_bp}} added', '{{withholding_company_bp}}'],
  ],
)}
${note('A payout to an agent registered for VAT can’t be ordered until their document’s number is entered (by them in Saha, or by you on the payout page). Its VAT is booked to 191 then. The rates and articles are researched defaults; the accountant confirms them with the accounting pack under Readiness.')}
<p>The accountant can set a yearly warning limit in Settings ({{unregistered_yearly_limit_kurus}}): when an agent paid on a gider pusulası earns more than that in a year, the payout row shows a warning and Saha tells the agent to consider registering for tax. Nothing is refused; the decision is the accountant’s.</p>
<h2>Which month the withholding is declared for</h2>
<p>The fee is credited to the agent’s account (320) when the delivery is confirmed. Under GVK 94 that is “hesaben ödeme”: the withholding is declared for the month of delivery, not of payment. So the withholding file shows fees credited in the month. If the accountant prefers accruing to 381, they answer the question in the pack.</p>
<h2>KDV tevkifatı</h2>
<p>Banks are “belirlenmiş alıcılar” and pay 5/10 of the VAT on services themselves. The invoice shows all the VAT; the partner pays us net + VAT − the withheld share, and that share isn’t booked to 391. Each partner’s share is on its page (banks start at 5/10). On the e-invoice the tevkifat code is 616 (other services, KDV GUT I/C-2.1.3.2.13). An invoice whose total with VAT does not exceed {{kdv_withholding_min_kurus}} has no tevkifat (I/C-2.1.3.4.1; the year’s VUK 232 invoice limit, updated in Settings each January).</p>
<h2>What is owed now</h2>
<p>The top of the page adds up all months: about how much is owed to the tax office (withholding, VAT and stamp duty on the returns), an estimate of provisional tax, and agents’ fees not sent yet; with each tax’s last day, its code and where to pay it. These are estimates: costs outside Emanet and their VAT aren’t known, so VAT and provisional tax are at most this; the return has the exact amount. When a tax is paid, enter the real amount with <strong>Mark as paid</strong>. That books nothing in the journal; the accountant does.</p>
<h2>Each month</h2>
<ol>
<li>When the month is over, choose it under <strong>Money → Accounting</strong>.</li>
<li>If there is a <strong>missing details</strong> or <strong>waiting for a document</strong> warning, deal with those first.</li>
<li>Check that debits equal credits.</li>
<li>Download the files and send them to the accountant; the page shows the withholding return’s due date.</li>
<li><strong>Mark the month as handed over.</strong> Nothing can be booked into a past month anyway; the mark records who took the pack and when.</li>
</ol>
<h2>Accounts</h2>
${table(
  ['Event', 'Entry'],
  [
    ['Delivery confirmed', '740 fee / 320.agent fee − withholding / 360 withholding'],
    ['Agent’s document entered', '191 VAT / 320.agent VAT'],
    ['Invoice issued', '120.partner total / 600 net / 391 VAT − withheld VAT'],
    ['Partner pays', '102 / 120.partner'],
    ['Agent paid', '320.agent / 102'],
  ],
)}
<p>Entries use codes from the Uniform Chart of Accounts. If the accountant wants a different mapping, the account names are all that needs to change.</p>`,
  },
  {
    slug: 'roles',
    icon: 'lock',
    title: { en: 'Roles and who decides', tr: 'Roller ve karar yetkisi' },
    summary: {
      en: 'What support, admins and owners can do, where a second person is needed, and why the second factor is asked again.',
      tr: 'Destek, yönetici ve sahip neler yapabilir, ikinci kişi nerede gerekir ve ikinci doğrulama neden yeniden istenir.',
    },
    body: (l) =>
      l === 'tr'
        ? `${table(
            ['İş', 'Destek', 'Yönetici', 'Sahip'],
            [
              ['Her sayfayı görmek, belgeleri açmak', '✓', '✓', '✓'],
              ['Kurum davet etmek', '—', '✓', '✓'],
              ['Sözleşmeyi onaylamak (davet edenden farklı kişi)', '—', '✓', '✓'],
              ['Araç kimliği kararı', '—', '✓', '✓'],
              ['Teslimi onaylamak veya onaylamamak', '—', '✓ ²', '✓ ²'],
              ['Görevli durumu, IBAN doğrulama', '—', '✓ ²', '✓ ²'],
              ['Fatura, tahsilat, ödeme', '—', '✓ ²', '✓ ²'],
              ['Ayarlar, fiyat listesi, ödeme kuralı', '—', '✓ ²', '✓ ²'],
              ['Kişisel veri silmek', '—', '✓ ²', '✓ ²'],
            ],
          )}
<p>² Son 15 dakikada yapılmış ikinci doğrulama ister. Oturum açıkken yeniden istenmesinin nedeni budur: açık bırakılmış bir ekrandan para veya kural değiştirilemesin.</p>
<h2>İki kişi kuralı</h2>
<ul>
<li><strong>Kurum onayı:</strong> daveti gönderen ile onaylayan farklı olmalıdır.</li>
<li><strong>Büyük ödemeler:</strong> {{dual_approval_kurus}} ve üzeri ödemede talimatı veren ile onaylayan farklı olmalıdır.</li>
</ul>
<p>Roller giriş hizmetinde, Emanet ekibi organizasyonundaki üyelikten gelir; Merkez’de ayrıca tanımlanmaz. Bir kişinin erişimini kaldırmak için organizasyon üyeliğini kaldırın.</p>`
        : `${table(
            ['Task', 'Support', 'Admin', 'Owner'],
            [
              ['See every page, open documents', '✓', '✓', '✓'],
              ['Invite a company', '—', '✓', '✓'],
              ['Approve an agreement (not the person who invited)', '—', '✓', '✓'],
              ['Decide a vehicle’s identity', '—', '✓', '✓'],
              ['Confirm or not accept a delivery', '—', '✓ ²', '✓ ²'],
              ['Agent status, verifying an IBAN', '—', '✓ ²', '✓ ²'],
              ['Invoices, receipts, payouts', '—', '✓ ²', '✓ ²'],
              ['Settings, price lists, the payout rule', '—', '✓ ²', '✓ ²'],
              ['Erase personal data', '—', '✓ ²', '✓ ²'],
            ],
          )}
<p>² Needs a second factor from the last 15 minutes. That is why it is asked again while you are signed in: a screen left open must not be able to move money or change rules.</p>
<h2>The two-person rule</h2>
<ul>
<li><strong>Approving a company:</strong> the person who invited and the person who approves must differ.</li>
<li><strong>Large payouts:</strong> for {{dual_approval_kurus}} or more, the person who orders and the person who approves must differ.</li>
</ul>
<p>Roles come from membership of the Emanet staff organization in the sign-in service; they aren’t set in Merkez. To remove someone’s access, remove their membership there.</p>`,
  },
  {
    slug: 'glossary',
    icon: 'guide',
    title: { en: 'Glossary', tr: 'Sözlük' },
    summary: {
      en: 'The legal and product words used in Emanet, in Turkish and English.',
      tr: 'Emanet’te geçen hukuki ve ürüne özgü terimler, Türkçe ve İngilizce.',
    },
    body: (l) => {
      const terms: [string, string, string, string][] = [
        [
          'Yakalama şerhi',
          'Seizure order',
          'İcra dairesinin araç kaydına koydurduğu, kolluğun aracı gördüğünde yakalamasını sağlayan şerh.',
          'The note an enforcement office has put on a vehicle’s registration, on which the police seize it on sight.',
        ],
        [
          'İcra dairesi',
          'Enforcement office',
          'Alacağın tahsili için takibi yürüten resmî daire. Her dosyada dairenin adı ve dosya numarası bulunur.',
          'The public office that runs the collection proceedings. Every case carries its name and file number.',
        ],
        [
          'Rehin / Haciz',
          'Pledge / Attachment',
          'Dosyanın hukuki dayanağı: araç üzerinde rehin hakkı ya da icra yoluyla haciz.',
          'A case’s legal basis: a pledge over the vehicle, or an attachment in enforcement.',
        ],
        [
          'Kolluk',
          'Police',
          'Polis ve jandarma. Aracı yakalayan ve tutanağı düzenleyen yalnızca kolluktur.',
          'Police and gendarmerie. Only they seize the vehicle and write the report.',
        ],
        [
          'Yediemin',
          'Custodian',
          'Yakalanan aracın teslim edildiği yetkili otopark. Teslimde makbuz verir.',
          'The authorized car park a seized vehicle is delivered to. It issues a receipt.',
        ],
        [
          'Tutanak',
          'Report',
          'Kolluğun yakalama sırasında düzenlediği belge.',
          'The document the police write at the seizure.',
        ],
        [
          'Kurum',
          'Partner',
          'Araçlarını ekleyen alacaklı: banka, varlık yönetim şirketi, leasing şirketi, hukuk bürosu.',
          'The creditor that adds its vehicles: bank, asset-management company, leasing company, law firm.',
        ],
        [
          'Dosya',
          'Case',
          'Bir kurumun bir araç üzerindeki alacağı.',
          'One partner’s claim on one vehicle.',
        ],
        [
          'Üstlenme',
          'Claim',
          'Bir görevlinin bir aracı belirli süre için aramayı üzerine alması.',
          'An agent taking on the search for one vehicle for a set time.',
        ],
        [
          'Görme bildirimi',
          'Sighting',
          'Görevlinin aracı gördüğünü konum ve fotoğrafla bildirmesi; ardından 112 aranır.',
          'The agent’s report, with location and photo, of having seen the vehicle; 112 is called next.',
        ],
        [
          'Teslim',
          'Delivery',
          'Aracın kollukça yakalanıp yediemine bırakılması; Merkez inceleyip onaylar.',
          'The vehicle seized by the police and left with the custodian; Merkez reviews and confirms it.',
        ],
        [
          'İhtar',
          'Strike',
          'Yanlış veya özensiz teslim bildirimi nedeniyle görevliye işlenen kayıt.',
          'A mark against an agent for a false or careless delivery report.',
        ],
        [
          'Bekleme süresi',
          'Cooldown',
          'Teslimsiz biten üstlenmeden sonra aynı görevlinin aynı aracı yeniden üstlenemediği süre.',
          'The time after a claim without delivery in which the same agent can’t claim that vehicle again.',
        ],
        [
          'Teyit',
          'Confirmation',
          'Kurumun, dosyasındaki şerhin sürdüğünü belirli aralıklarla onaylaması.',
          'The partner confirming at intervals that the order on its case still stands.',
        ],
        [
          'Kurum kabul',
          'Onboarding',
          'Kurumun davetten sözleşme onayına ve etkinleşmeye kadar geçtiği süreç.',
          'The steps a company takes from invitation to accepted agreement and activation.',
        ],
        [
          'Ödeme kuralı',
          'Payout rule',
          'Görevliye teslim başına ne ödeneceğini belirleyen kural.',
          'The rule that sets what an agent is paid per delivery.',
        ],
        [
          'Stopaj',
          'Withholding',
          'Görevli ödemesinden kaynakta kesilen gelir vergisi.',
          'Income tax withheld at source from an agent’s payout.',
        ],
        [
          'KDV',
          'VAT',
          'Katma değer vergisi; faturada ücrete eklenir.',
          'Value-added tax; added to the fee on the invoice.',
        ],
        [
          'VKN / TCKN',
          'Tax number / ID number',
          'Vergi kimlik numarası (10 hane) ve T.C. kimlik numarası (11 hane).',
          'The tax identification number (10 digits) and the national ID number (11 digits).',
        ],
        [
          'MERSİS',
          'MERSİS',
          'Şirketin merkezi sicil numarası (16 hane).',
          'A company’s central registry number (16 digits).',
        ],
        [
          'KEP',
          'KEP',
          'Kayıtlı elektronik posta: hukuken geçerli resmî e-posta adresi.',
          'Registered electronic mail: an official address with legal effect.',
        ],
        [
          'KVKK',
          'KVKK',
          '6698 sayılı Kişisel Verilerin Korunması Kanunu.',
          'Turkey’s personal data protection law, no. 6698.',
        ],
        [
          'İlgili kişi',
          'Data subject',
          'Kişisel verisi işlenen gerçek kişi: borçlu, görevli, kurum yetkilisi.',
          'The person the data is about: a debtor, an agent, a partner’s contact.',
        ],
        [
          'İkinci doğrulama',
          'Second factor',
          'Paroladan sonra istenen ikinci adım (kod veya anahtar). Para ve kural değişikliklerinde son 15 dakikada yapılmış olmalıdır.',
          'The second step after the password (a code or a key). For money and rules it must be from the last 15 minutes.',
        ],
        [
          'Webhook',
          'Webhook',
          'Emanet’in bir olayı kurumun sistemine kendiliğinden bildirdiği adres.',
          'An address at which Emanet tells the partner’s system about an event as it happens.',
        ],
        [
          'Denetim kaydı',
          'Audit log',
          'Kimin neyi ne zaman değiştirdiğinin silinemeyen kaydı.',
          'The record, which can’t be removed, of who changed what and when.',
        ],
      ];
      const sorted = [...terms].sort((a, b) =>
        (l === 'tr' ? a[0] : a[1]).localeCompare(l === 'tr' ? b[0] : b[1], l),
      );
      return `<dl class="glossary">${sorted
        .map(([tr, en, trText, enText]) =>
          l === 'tr'
            ? `<div><dt>${tr} <span class="alt">${en}</span></dt><dd>${trText}</dd></div>`
            : `<div><dt>${en} <span class="alt" lang="tr">${tr}</span></dt><dd>${enText}</dd></div>`,
        )
        .join('')}</dl>`;
    },
  },
];

export const chapter = (slug: string) => CHAPTERS.find((c) => c.slug === slug) ?? null;

/** Replaces `{{setting_key}}` with the setting's current value, as a person reads it. */
export function withValues(html: string, value: (key: string) => string | null): string {
  return html.replace(/\{\{([a-z_]+)\}\}/g, (whole, key: string) => {
    const shown = value(key);
    return shown === null ? whole : `<strong class="live">${shown}</strong>`;
  });
}
