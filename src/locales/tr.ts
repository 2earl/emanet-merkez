import type { Catalog } from '../i18n';

/** Turkish for Emanet Merkez. Keys are the English sentences exactly as the pages write them. */
export const tr: Catalog = {
  months: [
    'Ocak',
    'Şubat',
    'Mart',
    'Nisan',
    'Mayıs',
    'Haziran',
    'Temmuz',
    'Ağustos',
    'Eylül',
    'Ekim',
    'Kasım',
    'Aralık',
  ],
  monthsShort: ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'],
  messages: {
    ABC2026000000001: 'ABC2026000000001',
    'The VAT withholding is a whole number of tenths, 0 to 10.':
      'KDV tevkifatı 0 ile 10 arasında tam sayı (onda) olmalıdır.',
    'This agent is registered for VAT: enter their e-Fatura or e-SMM number before ordering the payout.':
      'Bu görevli KDV mükellefi: ödeme talimatından önce e-Fatura veya e-SMM numarasını girin.',
    'That isn’t an e-document number: three characters, the year and nine digits, like ABC2026000000001.':
      'Bu bir e-belge numarası değil: üç karakter, yıl ve dokuz rakam, ör. ABC2026000000001.',
    'The document’s date must be on or after the delivery and not in the future.':
      'Belge tarihi teslimden önce ve ileri bir tarih olamaz.',
    'That document number is already recorded on another payout.':
      'Bu belge numarası başka bir ödemede kayıtlı.',
    'We issue the document for this payout (a gider pusulası); there is nothing to enter.':
      'Bu ödemenin belgesini biz düzenleriz (gider pusulası); girilecek bir şey yok.',
    'This payout is sent or cancelled: its document can’t change.':
      'Bu ödeme gönderildi ya da iptal edildi: belgesi değiştirilemez.',
    'The agent’s document is recorded; its VAT is booked.':
      'Görevlinin belgesi kaydedildi; KDV’si deftere işlendi.',
    'The gider pusulası is prepared, archived and emailed to the agent.':
      'Gider pusulası hazırlandı, arşivlendi ve görevliye e-postayla gönderildi.',
    'The gider pusulası is prepared and archived, but the email didn’t go out. Check the agent’s email address, then send it again.':
      'Gider pusulası hazırlandı ve arşivlendi, ama e-posta gönderilemedi. Görevlinin e-posta adresini kontrol edip yeniden gönderin.',
    'Tax documents': 'Vergi belgeleri',
    'Documents by kind': 'Türüne göre belgeler',
    'VAT withheld (tevkifat)': 'Tevkif edilen KDV',
    'Send to IBAN': 'Gönderilecek IBAN',
    'The agent changed their IBAN: it isn’t the one that was checked or approved. Don’t send money; verify the new IBAN with the agent first.':
      'Görevli IBAN’ını değiştirdi: kontrol edilen ya da onaylanan IBAN bu değil. Para göndermeyin; önce yeni IBAN’ı görevliyle doğrulayın.',
    'You confirmed this delivery: another admin orders the payout':
      'Bu teslimi siz onayladınız: ödemeyi başka bir yönetici verir',
    'The agent’s IBAN changed after approval. Don’t send: ask the agent and verify the new IBAN.':
      'Görevlinin IBAN’ı onaydan sonra değişti. Göndermeyin: görevliye sorun ve yeni IBAN’ı doğrulayın.',
    'You confirmed this delivery, so another admin orders its payout.':
      'Bu teslimi siz onayladınız; ödemesini başka bir yönetici verir.',
    'A partner with a similar name is already on Emanet: <0><1/></0>. Ask that partner’s administrator instead of making a second one.':
      'Emanet’te benzer adlı bir iş ortağı zaten var: <0><1/></0>. İkincisini oluşturmak yerine o iş ortağının yöneticisine sorun.',
    'An onboarding is open for a similar name or this address: <0><1/></0>.':
      'Benzer bir ad ya da bu adres için açık bir başvuru var: <0><1/></0>.',
    'Anyone with an account can ask in any organization’s name. The invitation only goes to this person’s own address, and approval needs the company’s documents and agreement, but check who they are before you invite.':
      'Hesabı olan herkes herhangi bir kurum adına isteyebilir. Davet yalnızca bu kişinin kendi adresine gider ve onay için şirketin belgeleri ve sözleşmesi gerekir; yine de davet etmeden önce kim olduğunu doğrulayın.',
    'Before inviting': 'Davet etmeden önce',
    'Keys: <0/> and <1/> move down and up the list, <2/> opens a review, <3/> on a review opens the next one, <4/> goes to search.':
      'Tuşlar: <0/> ve <1/> listede aşağı ve yukarı gider, <2/> incelemeyi açar, <3/> bir incelemedeyken sıradakini açar, <4/> aramaya gider.',
    'Email that couldn’t be sent': 'Gönderilemeyen e-postalar',
    Last: 'Son',
    Times: 'Kez',
    'Suppressed by Cloudflare (a hard bounce or a spam complaint)':
      'Cloudflare engelledi (kalıcı geri dönüş ya da spam şikâyeti)',
    'These people get no email from Emanet: notices, codes and replies don’t reach them. Check the address with the person (in the app, or by phone) and correct it where it is kept. If Cloudflare suppressed it and the mailbox works again, remove it under Email Sending → Suppressions in the Cloudflare dashboard. A row goes once an email gets through, or 90 days after the last failure.':
      'Bu kişilere Emanet’ten e-posta ulaşmıyor: bildirimler, kodlar ve yanıtlar gitmiyor. Adresi kişiyle (uygulamada ya da telefonla) doğrulayın ve tutulduğu yerde düzeltin. Cloudflare engellediyse ve posta kutusu yeniden çalışıyorsa, Cloudflare panelinde Email Sending → Suppressions altından kaldırın. Satır, bir e-posta ulaştığında ya da son hatadan 90 gün sonra kalkar.',
    'Every recent email was accepted.': 'Son e-postaların hepsi kabul edildi.',
    'Audit log seal': 'Denetim kaydı mührü',
    'The audit log doesn’t match its seal from <0/> on: the seal differs from its locked copy in storage, or a copy is missing or has no seal. Tell the owner, and don’t change anything in the database until it is looked at.':
      'Denetim kaydı <0/> tarihinden itibaren mührüyle uyuşmuyor: mühür depodaki kilitli kopyasından farklı ya da bir kopya eksik veya mühürsüz. Sahibine haber verin ve incelenene kadar veritabanında hiçbir şeyi değiştirmeyin.',
    'Give a title and say what happened.': 'Bir başlık verin ve ne olduğunu yazın.',
    'One of the times is not a real time, or is in the future.':
      'Zamanlardan biri geçerli değil ya da ileri bir tarih.',
    'One of the texts is too long.': 'Metinlerden biri çok uzun.',
    'The Board was told after 72 hours: say why.':
      'Kurula 72 saatten sonra bildirildi: nedenini yazın.',
    'Record when the Board was told (or why it wasn’t) before closing.':
      'Kapatmadan önce Kurula ne zaman bildirildiğini (ya da neden bildirilmediğini) kaydedin.',
    'This breach is closed; it can’t be changed.': 'Bu ihlal kapatıldı; değiştirilemez.',
    'Recorded. Now fill in what you know, and tell the Board within 72 hours.':
      'Kaydedildi. Şimdi bildiklerinizi doldurun ve Kurula 72 saat içinde bildirin.',
    'Not recorded': 'Kaydedilmedi',
    'Each ended day’s audit events are hashed in order and chained to the day before, so a change to an old record shows here. The last 60 days are hashed again every morning and compared with the seals’ locked copies in storage; a mismatch is also mailed as an error. On Mondays staff get the latest hash by email: keep those emails too.':
      'Biten her günün denetim kayıtları sırayla özetlenir (hash) ve bir önceki güne zincirlenir; eski bir kayıtta yapılan değişiklik burada görünür. Son 60 gün her sabah yeniden hesaplanır ve mühürlerin depodaki kilitli kopyalarıyla karşılaştırılır; uyuşmazlık hata olarak e-postayla da bildirilir. Pazartesileri ekibe son özet e-postayla gider: bu e-postaları da saklayın.',
    'Latest hash': 'Son özet',
    'Sealed and linked through <0/> (<1/> days).':
      '<0/> tarihine kadar mühürlü ve zincirli (<1/> gün).',
    'Nothing sealed yet. Each day is sealed an hour after it ends (UTC).':
      'Henüz mühürlü gün yok. Her gün, bitişinden bir saat sonra mühürlenir (UTC).',
    'The audit log doesn’t match its seal from <0/> on: a seal is missing or doesn’t follow the one before. Tell the owner, and don’t change anything in the database until it is looked at.':
      'Denetim kaydı <0/> tarihinden itibaren mührüyle uyuşmuyor: bir mühür eksik ya da bir öncekini izlemiyor. Sahibine haber verin ve incelenene kadar veritabanında hiçbir şeyi değiştirmeyin.',
    'The audit log doesn’t match its seal from <0/> on: an event of that day was changed, added or removed. Tell the owner, and don’t change anything in the database until it is looked at.':
      'Denetim kaydı <0/> tarihinden itibaren mührüyle uyuşmuyor: o günün bir kaydı değiştirilmiş, eklenmiş ya da silinmiş. Sahibine haber verin ve incelenene kadar veritabanında hiçbir şeyi değiştirmeyin.',
    'Next review': 'Sıradaki inceleme',
    'The address is a free email account, not the organization’s own domain. Confirm by phone, on a number you find yourself, that <0/> works there.':
      'Adres, kurumun kendi alan adı değil, ücretsiz bir e-posta hesabı. <0/> kişisinin orada çalıştığını, numarasını kendiniz bulduğunuz bir telefonla doğrulayın.',
    'This account asked before: <0/> earlier requests.':
      'Bu hesap daha önce de istedi: <0/> önceki istek.',
    'Nothing on Emanet looks like this organization, and the address isn’t a free email account.':
      'Emanet’te bu kuruma benzeyen bir kayıt yok ve adres ücretsiz bir e-posta hesabı değil.',
    'No partner on Emanet already has this tax number.':
      'Emanet’te bu vergi numarasıyla başka bir iş ortağı yok.',
    'A partner with this tax number is already on Emanet. One company is one partner: check who this is.':
      'Bu vergi numarasıyla bir iş ortağı Emanet’te zaten var. Bir şirket tek bir iş ortağıdır: bunun kim olduğunu kontrol edin.',
    'Answered by': 'Yanıtlayan',
    'Answered on': 'Yanıt tarihi',
    '100 to 1,000 a year': 'Yılda 100 ile 1.000',
    'Up to 100 a year': 'Yılda 100’e kadar',
    'More than 1,000 a year': 'Yılda 1.000’den fazla',
    'Not said': 'Belirtilmedi',
    'All requests': 'Tüm istekler',
    Asked: 'İstendi',
    Decline: 'Reddet',
    'Decline the request': 'İsteği reddet',
    Declined: 'Reddedildi',
    'Declined. They are emailed that Emanet can’t go ahead now.':
      'Reddedildi. Kendisine Emanet’in şimdilik ilerleyemeyeceği e-postayla bildirildi.',
    'Declined. They were not emailed.': 'Reddedildi. Kendisine e-posta gönderilmedi.',
    'Email them that Emanet can’t go ahead now':
      'Emanet’in şimdilik ilerleyemeyeceğini e-postayla bildir',
    'Filled in from the request for <0/>, sent by <1/>. Check the name and address, add the fees, then send.':
      '<0/> için <1/> tarafından gönderilen istekten dolduruldu. Adı ve adresi kontrol edin, ücretleri ekleyin, sonra gönderin.',
    Handled: 'Yanıtlandı',
    'Internal note': 'İç not',
    'Internal note (optional)': 'İç not (isteğe bağlı)',
    'Invitation requests': 'Davet istekleri',
    'Invitation requests to answer': 'Yanıtlanacak davet istekleri',
    'New invitation requests': 'Yeni davet istekleri',
    Invite: 'Davet et',
    'Invite this organization': 'Bu kurumu davet et',
    New: 'Yeni',
    'No new requests.': 'Yeni istek yok.',
    'No requests here.': 'Burada istek yok.',
    'Only owners and admins invite or decline.':
      'Yalnızca sahipler ve yöneticiler davet eder ya da reddeder.',
    'Only staff see it. The person is never told the reason.':
      'Yalnızca personel görür. Kişiye gerekçe asla söylenmez.',
    'Opens the invitation form with this organization and contact filled in. Add the fees, then send it. The request is marked invited when the invitation goes out.':
      'Davet formunu bu kurum ve kişi doldurulmuş olarak açar. Ücretleri ekleyin, sonra gönderin. Davet gidince istek davet edildi olarak işaretlenir.',
    'People who signed in to Emanet Kurumsal without an organization and asked Emanet to invite theirs. Invite the ones that fit; decline the rest.':
      'Emanet Kurumsal’a kurumu olmadan giriş yapıp Emanet’ten kurumunu davet etmesini isteyenler. Uygun olanları davet edin, diğerlerini reddedin.',
    Phone: 'Telefon',
    'Requests by status': 'Durumlarına göre istekler',
    'Saved. Emails go to the new address from now on.':
      'Kaydedildi. E-postalar bundan sonra yeni adrese gider.',
    'That isn’t an email address.': 'Bu bir e-posta adresi değil.',
    'There is no such email route.': 'Böyle bir e-posta yönü yok.',
    'This request was already handled.': 'Bu istek zaten yanıtlandı.',
    Vehicles: 'Araçlar',
    'What they wrote': 'Ne yazdılar',
    'Who is asking': 'Kim istiyor',
    'Nothing beyond the form.': 'Formdakilerden başka bir şey yok.',
    'Give the reply a name of 2 to 60 characters, in both languages.':
      'Yanıta iki dilde de 2 ile 60 karakter arasında bir ad verin.',
    'Choose who the reply is offered for.': 'Yanıtın kimin için sunulacağını seçin.',
    'There are 30 saved replies already. Delete one first.':
      'Zaten 30 kayıtlı yanıt var. Önce birini silin.',
    'Saved. It is offered on tickets from now on.': 'Kaydedildi. Bundan sonra mesajlarda sunulur.',
    'Deleted. Messages already sent with it are unchanged.':
      'Silindi. Bununla gönderilmiş yanıtlar değişmedi.',
    Waiting: 'Bekliyor',
    Review: 'İncele',
    Breadcrumb: 'Sayfa yolu',
    'Support messages to answer': 'Yanıtlanacak destek mesajları',
    'Nothing to do here. Every list is empty.': 'Burada yapılacak bir şey yok. Bütün listeler boş.',
    'Choose what to ask for, and write the agent a few words for each (5 to 300 characters).':
      'Ne istediğinizi seçin ve her biri için görevliye birkaç kelime yazın (5-300 karakter).',
    'Erased. The sealed record is below; the agent was told.':
      'Silindi. Mühürlü kayıt aşağıda; görevliye bildirildi.',
    'Payouts are waiting for this agent. Send them first, or refuse the request.':
      'Bu görevlinin bekleyen ödemeleri var. Önce onları gönderin ya da talebi reddedin.',
    'Refused. The agent is emailed your reason.':
      'Reddedildi. Gerekçeniz görevliye e-postayla gider.',
    'Sent. The agent is emailed what you asked for.':
      'Gönderildi. İstedikleriniz görevliye e-postayla bildirilir.',
    'This record’s time ended and its content was destroyed.':
      'Bu kaydın süresi doldu ve içeriği yok edildi.',
    'This request is already settled.': 'Bu talep zaten sonuçlandı.',
    'Type SİL to confirm.': 'Onaylamak için SİL yazın.',
    Withdrawn: 'Geri alındı',
    'Requests to this agent are not settled yet. Accept the answers or withdraw the requests first.':
      'Bu görevliden istenenler henüz sonuçlanmadı. Önce yanıtları kabul edin ya da talepleri geri çekin.',
    'This agent’s data is already erased.': 'Bu görevlinin verileri zaten silindi.',
    'This account is closed; nothing can be asked of it.':
      'Bu hesap kapalı; kendisinden bir şey istenemez.',
    Readiness: 'Hazırlık',
    Accounting: 'Muhasebe',
    'Both e-Devlet documents must be verified as clear first.':
      'Önce iki e-Devlet belgesi de doğrulanıp temiz bulunmalı.',
    'The video call hasn’t passed yet. Record a passed call first.':
      'Görüntülü görüşme henüz başarılı değil. Önce başarılı bir görüşme kaydedin.',
    'Not yet: the call is booked once both documents are clear and every answer is settled.':
      'Henüz değil: görüşme, iki belge de temiz olup tüm yanıtlar sonuçlandığında ayarlanır.',
    'Choose a time at least 30 minutes ahead and within 30 days, in Turkey’s time.':
      'Türkiye saatiyle en az 30 dakika sonrası ve en fazla 30 gün içinde bir zaman seçin.',
    'Not yet: the sign-offs on the Readiness page are missing. Record them there, or while you are only testing an owner can switch off “Sign-offs before admitting anyone” in Settings → Operations.':
      'Henüz değil: Hazırlık sayfasındaki onaylar eksik. Onayları orada kaydedin; yalnızca deneme yapıyorsanız sahip, Ayarlar → Operasyon altında “Kabulden önce onaylar” ayarını kapatabilir.',
    'Enter who confirmed it.': 'Kimin onayladığını girin.',
    'Choose what e-Devlet showed.': 'e-Devlet’in ne gösterdiğini seçin.',
    'This document was decided already.': 'Bu belge hakkında zaten karar verilmiş.',
    'That month isn’t over yet.': 'O ay henüz bitmedi.',
    'Result recorded. The file is being deleted.': 'Sonuç kaydedildi. Dosya siliniyor.',
    'Sign-off recorded.': 'Onay kaydedildi.',
    'Sign-off withdrawn.': 'Onay geri alındı.',
    'Marked as paid.': 'Ödendi olarak işaretlendi.',
    'The payment mark was removed.': 'Ödeme işareti kaldırıldı.',
    'This tax is already marked as paid.': 'Bu vergi zaten ödendi olarak işaretli.',
    'Enter the day it was paid, today at the latest.':
      'Ödendiği günü girin; bugünden sonra olamaz.',
    'Marked as handed to the accountant.': 'Mali müşavire teslim edildi olarak işaretlendi.',
    Work: 'İş',
    Records: 'Kayıtlar',
    Control: 'Denetim ve ayar',
    Help: 'Yardım',
    Handbook: 'El kitabı',
    Queues: 'Kuyruklar',
    'To do': 'Yapılacaklar',
    'Tick every point of the checklist before confirming.':
      'Onaylamadan önce kontrol listesindeki her maddeyi işaretleyin.',
    'Back to the default.': 'Varsayılana döndürüldü.',
    'Sent back. The applicant is told what to correct.':
      'Geri gönderildi. Başvurana neyi düzelteceği bildirildi.',
    'Suspending or banning ends the agent’s open claims at once. The agent is emailed the decision and your reason.':
      'Askıya alma veya yasaklama görevlinin açık üstlenmelerini hemen sonlandırır. Karar ve gerekçeniz görevliye e-postayla bildirilir.',
    '{0} · Emanet Merkez': '{0} · Emanet Merkez',
    'Emanet Merkez': 'Emanet Merkez',
    'Staff console': 'Personel konsolu',
    Sections: 'Bölümler',
    Today: 'Bugün',
    Reviews: 'İncelemeler',
    Partners: 'Kurumlar',
    Partner: 'Kurum',
    Agents: 'Saha ajanları',
    Agent: 'Saha ajanı',
    Money: 'Para',
    Settings: 'Ayarlar',
    'Sign in': 'Giriş yap',
    'Sign out': 'Çıkış yap',
    Owner: 'Sahip',
    Admin: 'Yönetici',
    Support: 'Destek',
    Language: 'Dil',
    'Emanet staff only. Every change is recorded with your name.':
      'Yalnızca Emanet personeli. Her değişiklik adınızla kaydedilir.',
    'The staff console for Emanet: partners, agents, reviews, invoices and payouts. Sign in with your account and its second factor.':
      'Emanet personel konsolu: kurumlar, saha ajanları, incelemeler, faturalar ve ödemeler. Hesabınız ve ikinci doğrulama adımınızla giriş yapın.',
    'Back to the start': 'Başa dön',
    'Confirm it’s you': 'Kimliğinizi doğrulayın',
    'To change money or rules, confirm it’s you first. <0>Confirm it’s you</0>':
      'Parayla veya kurallarla ilgili bir değişiklik için önce kimliğinizi doğrulayın. <0>Kimliğinizi doğrulayın</0>',
    'Not allowed': 'İzin verilmiyor',
    'Not found': 'Bulunamadı',
    'This page doesn’t exist.': 'Bu sayfa yok.',
    'This form must be sent from Emanet Merkez.': 'Bu form Emanet Merkez’den gönderilmelidir.',
    'Staff only': 'Yalnızca personel',
    'Approved, and the contact is told. Emanet couldn’t be turned on for the organization in login: do it under Admin → Organizations in the sign-in service.':
      'Onaylandı ve ilgili kişiye bildirildi. Emanet, login’de kuruluş için açılamadı: giriş hizmetinde Yönetim → Kurumlar bölümünden açın.',
    'Approved, and the contact is told. The organization’s use of Emanet is paused in login: resume it there under Admin → Organizations.':
      'Onaylandı ve ilgili kişiye bildirildi. Kuruluşun Emanet kullanımı login’de durdurulmuş: orada Yönetim → Kurumlar bölümünden devam ettirin.',
    'Your account isn’t on Emanet’s team. Emanet Merkez is only for the people who run Emanet.':
      'Hesabınız Emanet ekibinde değil. Emanet Merkez yalnızca Emanet’i yürütenler içindir.',
    'Emanet team': 'Emanet ekibi',
    'Your staff role doesn’t allow this.': 'Personel rolünüz buna izin vermiyor.',
    'Too many attempts': 'Çok fazla deneme',
    'Wait a minute and try again.': 'Bir dakika bekleyip yeniden deneyin.',
    'Not signed in': 'Giriş yapılmadı',
    'Sign-in was cancelled or not allowed.': 'Giriş iptal edildi veya izin verilmedi.',
    'Sign-in didn’t complete. Start again.': 'Giriş tamamlanmadı. Yeniden başlayın.',
    'Second factor needed': 'İkinci doğrulama adımı gerekli',
    'Emanet Merkez needs your second factor (passkey or authenticator app). Add one to your account and sign in again.':
      'Emanet Merkez ikinci doğrulama adımınızı (geçiş anahtarı veya doğrulama uygulaması) ister. Hesabınıza bir tane ekleyip yeniden giriş yapın.',
    'Deliveries to confirm': 'Onaylanacak teslimler',
    'Vehicles without a chassis number': 'Şasi numarası olmayan araçlar',
    'Plates on another vehicle': 'Başka araçta görünen plakalar',
    'Applications waiting for you': 'Sizi bekleyen başvurular',
    'Waiting for you': 'Sizi bekleyenler',
    'No application waits for you.': 'Sizi bekleyen başvuru yok.',
    'Payouts to order': 'Talimatı verilecek ödemeler',
    'Payouts to send': 'Gönderilecek ödemeler',
    'To invoice': 'Faturalanacaklar',
    'Every delivered case is invoiced.': 'Teslim edilen her dosya faturalandı.',
    'Some deliveries are close to the seven-day invoicing limit.':
      'Bazı teslimler yedi günlük fatura süresinin sonuna yaklaştı.',
    Cases: 'Dosyalar',
    Net: 'Net',
    'Oldest delivery': 'En eski teslim',
    'Issue invoice': 'Fatura kes',
    All: 'Tümü',
    Delivery: 'Teslim',
    'No chassis number': 'Şasi numarası yok',
    'No chassis number.': 'Şasi numarası yok.',
    'Plate conflict': 'Plaka çakışması',
    'Already in custody': 'Zaten yediemin otoparkında',
    'Cases for vehicles already in custody': 'Zaten yediemin otoparkındaki araçların dosyaları',
    Kind: 'Tür',
    'Waiting since': 'Bekleme başlangıcı',
    Details: 'Ayrıntılar',
    'Nothing to review.': 'İncelenecek bir şey yok.',
    'Cases wait here until their vehicle is certain, and deliveries until the evidence shows the vehicle in a custodian car park. Oldest first.':
      'Dosyalar, araçları kesinleşene kadar; teslimler de kanıtlar aracı yediemin otoparkında gösterene kadar burada bekler. En eskisi önce.',
    'Photo at the scene': 'Olay yerinde fotoğraf',
    'Police report': 'Polis tutanağı',
    'Tow report': 'Çekici tutanağı',
    'Custodian’s receipt': 'Yediemin teslim tutanağı',
    'Vehicle in the car park': 'Otoparktaki araç',
    'No evidence uploaded yet.': 'Henüz kanıt yüklenmedi.',
    'Taken {0} · received {1}': 'Çekildi {0} · alındı {1}',
    'Delivery: {0}': 'Teslim: {0}',
    'Chassis number (VIN)': 'Şasi numarası (VIN)',
    Claimed: 'Üstlenildi',
    Evidence: 'Kanıtlar',
    'Check that the plate and chassis number on the custodian’s receipt match this vehicle, and that the photos were taken after the claim.':
      'Yediemin tutanağındaki plaka ve şasi numarasının bu araçla eşleştiğini, fotoğrafların da üstlenmeden sonra çekildiğini kontrol edin.',
    Sightings: 'Görülmeler',
    'No sightings.': 'Görülme yok.',
    Taken: 'Çekildi',
    Received: 'Alındı',
    Location: 'Konum',
    Accuracy: 'Doğruluk',
    'Cases delivered by this': 'Bununla teslim edilen dosyalar',
    'No active case on this vehicle any more. It can’t be delivered.':
      'Bu araçta artık etkin dosya yok. Teslim edilemez.',
    'Their reference': 'Kurumun referansı',
    'Enforcement file': 'İcra dosyası',
    Fee: 'Ücret',
    'Confirm the vehicle is in custody': 'Aracın yediemin’de olduğunu onayla',
    'Every case above is closed as delivered, each partner is told and invoiced, and the agent’s payout is created.':
      'Yukarıdaki her dosya teslim edildi olarak kapanır, her kuruma bildirilir ve faturalanır, saha ajanının ödemesi oluşturulur.',
    'An owner or admin confirms deliveries.': 'Teslimleri bir sahip veya yönetici onaylar.',
    'The partner sent this vehicle without a chassis number. Agents don’t see it until staff confirm which vehicle it is.':
      'Kurum bu aracı şasi numarası olmadan gönderdi. Personel hangi araç olduğunu onaylayana kadar saha ajanları onu görmez.',
    'The partner’s plate is recorded on another vehicle. Decide which vehicle it belongs to now.':
      'Kurumun bildirdiği plaka başka bir araçta kayıtlı. Plakanın şimdi hangi araca ait olduğuna karar verin.',
    'The partner says': 'Kurumun bildirdiği',
    'Emanet has': 'Emanet’teki kayıt',
    Plate: 'Plaka',
    Vehicle: 'Araç',
    Why: 'Neden',
    'The partner reports a new plate for this vehicle.':
      'Kurum bu araç için yeni bir plaka bildiriyor.',
    'Another vehicle has this plate now.': 'Bu plaka şu anda başka bir araçta.',
    Accept: 'Kabul et',
    'From the registration (ruhsat) or the enforcement file. If another vehicle has this chassis number, the case joins it, and the plate moves to it.':
      'Ruhsattan veya icra dosyasından. Bu şasi numarası başka bir araçtaysa dosya o araca bağlanır, plaka da ona geçer.',
    'Accept and let agents look': 'Kabul et ve saha ajanları arasın',
    Reject: 'Reddet',
    'Reason for the partner': 'Kuruma bildirilecek neden',
    'Reject the case': 'Dosyayı reddet',
    Bank: 'Banka',
    'Asset management company': 'Varlık yönetim şirketi',
    'Law firm': 'Hukuk bürosu',
    'Leasing company': 'Finansal kiralama şirketi',
    Other: 'Diğer',
    Invited: 'Davet edildi',
    Active: 'Etkin',
    Suspended: 'Askıya alındı',
    'No partners yet.': 'Henüz kurum yok.',
    Status: 'Durum',
    'Open cases': 'Açık dosyalar',
    Delivered: 'Teslim edildi',
    'Add a partner': 'Kurum ekle',
    'First create the organization in the sign-in service and invite its people. Then add it here with the organization’s ID. It starts as invited: set its price list, then activate it.':
      'Önce kuruluşu giriş hizmetinde oluşturun ve çalışanlarını davet edin. Ardından kuruluş kimliğiyle buraya ekleyin. Davet edildi durumunda başlar: fiyat listesini belirleyin, sonra etkinleştirin.',
    'Login organization ID': 'Giriş kuruluş kimliği',
    'Legal name': 'Ticari unvan',
    'Add partner': 'Kurumu ekle',
    'Tax number (VKN)': 'Vergi kimlik numarası (VKN)',
    'Tax office': 'Vergi dairesi',
    'KEP address': 'KEP adresi',
    'Re-confirm cases every (days)': 'Dosyaların yeniden onay sıklığı (gün)',
    'Registered for e-invoices (e-Fatura)': 'e-Fatura mükellefi',
    Case: 'Dosya',
    Place: 'Adres',
    'Partner and staff': 'Kurum ve personel',
    'Also the agent, after a claim': 'Üstlenmeden sonra saha ajanı da',
    Activate: 'Etkinleştir',
    Suspend: 'Askıya al',
    'Suspending stops its people from signing in to Emanet Kurumsal and its API keys from working. Its cases stay as they are.':
      'Askıya almak, çalışanlarının Emanet Kurumsal’a girişini ve API anahtarlarının çalışmasını durdurur. Dosyaları olduğu gibi kalır.',
    'Price list': 'Fiyat listesi',
    'Default fee': 'Varsayılan ücret',
    'Valid from': 'Geçerlilik başlangıcı',
    Make: 'Marka',
    Model: 'Model',
    Years: 'Yıllar',
    'No price list. The partner can’t add cases until it has one.':
      'Fiyat listesi yok. Kurum, bir liste olana kadar dosya ekleyemez.',
    'Rules, one per line': 'Kurallar, her satıra bir tane',
    'Make;Model;From year;To year;Fee. Use * for any make or model and leave years empty for any year. The most specific rule wins. A new list applies to cases added from now on; open cases keep their fee.':
      'Marka;Model;Başlangıç yılı;Bitiş yılı;Ücret. Her marka veya model için * yazın, her yıl için yılları boş bırakın. En belirgin kural geçerli olur. Yeni liste bundan sonra eklenen dosyalara uygulanır; açık dosyalar ücretlerini korur.',
    'Save price list': 'Fiyat listesini kaydet',
    'No custom fields.': 'Özel alan yok.',
    'Applies to': 'Uygulandığı yer',
    Key: 'Anahtar',
    Label: 'Etiket',
    Type: 'Tür',
    'Who sees it': 'Kimler görür',
    '(all partners)': '(tüm kurumlar)',
    required: 'zorunlu',
    Retired: 'Kullanımdan kaldırıldı',
    Retire: 'Kullanımdan kaldır',
    'Add a field': 'Alan ekle',
    'Label in Turkish': 'Türkçe etiket',
    'Label in English': 'İngilizce etiket',
    Text: 'Metin',
    Number: 'Sayı',
    Date: 'Tarih',
    'One of a list': 'Listeden biri',
    'Yes or no': 'Evet veya hayır',
    'Phone number': 'Telefon numarası',
    'Amount in lira': 'Lira tutarı',
    'Allowed values, for “one of a list”': 'İzin verilen değerler (“listeden biri” için)',
    'Separate the values with commas. A field is never deleted, only retired, so old values keep their meaning.':
      'Değerleri virgülle ayırın. Bir alan hiç silinmez, yalnızca kullanımdan kaldırılır; böylece eski değerler anlamını korur.',
    Required: 'Zorunlu',
    'Personal data (never shown to agents before a claim)':
      'Kişisel veri (üstlenmeden önce saha ajanlarına asla gösterilmez)',
    'Add field': 'Alanı ekle',
    'Edit details': 'Bilgileri düzenle',
    'Save details': 'Bilgileri kaydet',
    'Login organization': 'Giriş kuruluşu',
    'E-invoices': 'e-Fatura',
    Yes: 'Evet',
    No: 'Hayır',
    'Re-confirm cases every': 'Dosyaların yeniden onay sıklığı',
    '<0/> days': '<0/> gün',
    'Custom fields': 'Özel alanlar',
    'Invoices for this partner': 'Bu kurumun faturaları',
    Applied: 'Başvurdu',
    'Checking identity': 'Kimlik kontrol ediliyor',
    Banned: 'Yasaklandı',
    Individual: 'Bireysel',
    'Sole trader': 'Şahıs işletmesi',
    Company: 'Şirket',
    'New status': 'Yeni durum',
    Reason: 'Neden',
    Change: 'Değiştir',
    'No agents here.': 'Burada saha ajanı yok.',
    'Not verified': 'Doğrulanmadı',
    Verified: 'Doğrulandı',
    City: 'Şehir',
    Tax: 'Vergi',
    IBAN: 'IBAN',
    'Whose move': 'Sıra kimde',
    'The signature circular and the tax certificate must be uploaded before approval. Send it back to ask for them.':
      'Onaydan önce imza sirküleri ve vergi levhası yüklenmeli. İstemek için geri gönderin.',
    'Open claims': 'Açık üstlenmeler',
    Deliveries: 'Teslimler',
    Strikes: 'İhtarlar',
    Since: 'Kayıt',
    'An agent can claim vehicles only when active: identity checked with the chip of their ID card, a selfie, and an IBAN in their own name.':
      'Bir saha ajanı araçları yalnızca etkinken üstlenebilir: kimliği kimlik kartının çipiyle ve özçekimle doğrulanmış, kendi adına bir IBAN’ı olmalıdır.',
    Open: 'Açık',
    Paid: 'Ödendi',
    Cancelled: 'İptal edildi',
    'Waiting for the partner’s payment': 'Kurumun ödemesi bekleniyor',
    'Ready to order': 'Talimata hazır',
    'Approved, to send': 'Onaylandı, gönderilecek',
    Sent: 'Gönderildi',
    'No invoices yet.': 'Henüz fatura yok.',
    Issued: 'Düzenlendi',
    'Waiting for the e-invoice number': 'e-Fatura numarası bekleniyor',
    Total: 'Toplam',
    'Record a payment from a partner': 'Kurumdan gelen ödemeyi kaydet',
    'Copy it from the bank statement. The bank reference is recorded once, so the same payment can’t be counted twice.':
      'Banka ekstresinden aktarın. Banka referansı bir kez kaydedilir; aynı ödeme iki kez sayılamaz.',
    Invoice: 'Fatura',
    'Amount (₺)': 'Tutar (₺)',
    'Value date': 'Valör tarihi',
    'Bank reference': 'Banka referansı',
    'Record payment': 'Ödemeyi kaydet',
    'Waiting for a second admin': 'İkinci bir yönetici bekleniyor',
    Approve: 'Onayla',
    Order: 'Talimat ver',
    'Mark as sent': 'Gönderildi olarak işaretle',
    'No payouts yet.': 'Henüz ödeme yok.',
    Created: 'Oluşturuldu',
    Gross: 'Brüt',
    Withholding: 'Stopaj',
    'All partners': 'Tüm kurumlar',
    Show: 'Göster',
    'Partners are invoiced for delivered vehicles. An agent is paid after the partner’s payment is in the bank: order the payout here, send it from the bank, then record its reference.':
      'Kurumlar teslim edilen araçlar için faturalanır. Saha ajanına, kurumun ödemesi bankaya geçtikten sonra ödeme yapılır: talimatı burada verin, bankadan gönderin, sonra referansını kaydedin.',
    'Trial balance': 'Mizan',
    Invoices: 'Faturalar',
    'Invoices · {0}': 'Faturalar · {0}',
    Payouts: 'Ödemeler',
    'Payouts of <0/> or more need a second admin to approve them.':
      '<0/> ve üzeri ödemeleri ikinci bir yöneticinin onaylaması gerekir.',
    'Every journal entry, by account of the Uniform Chart of Accounts (Tek Düzen Hesap Planı). Entries are never changed; a mistake is corrected by a new entry.':
      'Tek Düzen Hesap Planı hesaplarına göre bütün yevmiye kayıtları. Kayıtlar hiç değiştirilmez; bir hata yeni bir kayıtla düzeltilir.',
    Account: 'Hesap',
    Name: 'Ad',
    Debit: 'Borç',
    Credit: 'Alacak',
    Balance: 'Bakiye',
    Balanced: 'Denk',
    'Not balanced': 'Denk değil',
    'Claim lasts': 'Üstlenme süresi',
    'How long an agent holds a vehicle before it is free for others.':
      'Bir saha ajanının aracı, başkalarına açılmadan önce ne kadar süre tuttuğu.',
    'Report a sighting within': 'Görülme bildirimi süresi',
    'After a claim, the agent must send a located sighting within this time.':
      'Üstlenmeden sonra saha ajanı bu süre içinde konumlu bir görülme göndermelidir.',
    'Cooldown after a released claim': 'Bırakılan üstlenmeden sonra bekleme',
    'The same agent can’t claim the same vehicle again for this long.':
      'Aynı saha ajanı aynı aracı bu süre boyunca yeniden üstlenemez.',
    'Claims an agent may hold at once': 'Bir saha ajanının aynı anda tutabileceği üstlenme sayısı',
    'More would let one agent keep vehicles from others.':
      'Daha fazlası, bir saha ajanının araçları başkalarından alıkoymasına yol açar.',
    'VAT (KDV) on invoices': 'Faturalarda KDV',
    'The current general rate.': 'Geçerli genel oran.',
    'Second approval for payouts from': 'Şu tutardan itibaren ikinci onay',
    'Payouts of this amount or more need two different admins.':
      'Bu tutar ve üzerindeki ödemeler iki farklı yönetici ister.',
    'Withholding for individuals': 'Bireyler için stopaj',
    'Income tax withheld from payouts to agents paid as individuals, as the accountant advises.':
      'Birey olarak ödeme alan saha ajanlarının ödemelerinden, mali müşavirin önerisine göre kesilen gelir vergisi.',
    'Withholding for sole traders': 'Şahıs işletmeleri için stopaj',
    'For agents who issue a self-employment receipt.':
      'Serbest meslek makbuzu düzenleyen saha ajanları için.',
    'Withholding for companies': 'Şirketler için stopaj',
    'Usually none: the company invoices Emanet.': 'Genellikle yok: şirket Emanet’e fatura keser.',
    '{0} (hours)': '{0} (saat)',
    '{0} (%)': '{0} (%)',
    '{0} (₺)': '{0} (₺)',
    '<0/> hours': '<0/> saat',
    Rules: 'Kurallar',
    'Save settings': 'Ayarları kaydet',
    'Agents’ pay': 'Saha ajanlarının ücreti',
    '<0/> of the partner’s fee': 'Kurum ücretinin <0/> kadarı',
    '<0/> per delivery': 'Teslim başına <0/>',
    'None. Deliveries can’t be confirmed without a payout rule.':
      'Yok. Ödeme kuralı olmadan teslimler onaylanamaz.',
    'Paid per delivery': 'Teslim başına ödenen',
    'At least': 'En az',
    'At most': 'En çok',
    'Share of the fee (%)': 'Ücretten pay (%)',
    'Or a fixed amount (₺)': 'Ya da sabit tutar (₺)',
    'At least (₺)': 'En az (₺)',
    'At most (₺)': 'En çok (₺)',
    'Fill in a share or a fixed amount, not both. A payout is never more than the partner’s fee. The new rule applies to deliveries confirmed from now on.':
      'Bir pay ya da sabit bir tutar girin, ikisini birden değil. Ödeme hiçbir zaman kurumun ücretini aşmaz. Yeni kural bundan sonra onaylanan teslimlere uygulanır.',
    'Save payout rule': 'Ödeme kuralını kaydet',
    'Accepted. Agents can look for the vehicle now.':
      'Kabul edildi. Saha ajanları artık aracı arayabilir.',
    'Rejected. The partner is told why.': 'Reddedildi. Kuruma nedeni bildirildi.',
    'Accepted. The vehicle is in a custodian car park, so the case now waits for that decision.':
      'Kabul edildi. Araç bir yediemin otoparkında; dosya şimdi bu karar için bekliyor.',
    'Recorded. The vehicle is on agents’ lists again while a case is open.':
      'Kaydedildi. Açık dosya oldukça araç yeniden görevlilerin listelerinde.',
    'Payouts ordered. The ones at or above the second-approval amount wait for another admin; the rest are approved to send.':
      'Ödeme talimatları verildi. İkinci onay tutarına eşit ya da üstündekiler başka bir yöneticiyi bekliyor; diğerleri gönderilmek üzere onaylandı.',
    'Pick at least one payout.': 'En az bir ödeme seçin.',
    'The vehicle isn’t in custody any more.': 'Araç artık yediemin otoparkında değil.',
    'Delivered. The partners are told, and the agent’s payout is created.':
      'Teslim edildi. Kurumlara bildirildi, saha ajanının ödemesi oluşturuldu.',
    'Saved.': 'Kaydedildi.',
    'Activated. Its people can use Emanet Kurumsal now.':
      'Etkinleştirildi. Çalışanları artık Emanet Kurumsal’ı kullanabilir.',
    'Suspended.': 'Askıya alındı.',
    'Invoice issued. Send it through the e-invoice provider and record its number.':
      'Fatura düzenlendi. e-Fatura entegratörü üzerinden gönderip numarasını kaydedin.',
    'Payment recorded.': 'Ödeme kaydedildi.',
    'Payout approved. Send it from the bank, then mark it as sent.':
      'Ödeme onaylandı. Bankadan gönderin, sonra gönderildi olarak işaretleyin.',
    'Payout ordered. A second admin must approve it.':
      'Ödeme talimatı verildi. İkinci bir yöneticinin onaylaması gerekiyor.',
    'Marked as sent.': 'Gönderildi olarak işaretlendi.',
    'That didn’t work.': 'Bu işlem yapılamadı.',
    'That didn’t work. ({0})': 'Bu işlem yapılamadı. ({0})',
    'It isn’t there any more. Someone may have dealt with it already.':
      'Artık orada değil. Belki başka biri ilgilendi.',
    'Enter the legal name.': 'Ticari unvanı girin.',
    'The tax number has 10 digits (11 for a person).':
      'Vergi kimlik numarası 10 hanelidir (kişiler için 11).',
    'Re-confirming must be every 1 to 90 days.': 'Yeniden onay 1 ile 90 gün arasında olmalıdır.',
    'This login organization is already a partner.': 'Bu giriş kuruluşu zaten bir kurum.',
    'The price list isn’t valid.': 'Fiyat listesi geçerli değil.',
    'The price list isn’t valid. ({0})': 'Fiyat listesi geçerli değil. ({0})',
    'The key uses a to z, 0 to 9 and _, starting with a letter.':
      'Anahtar a–z, 0–9 ve _ kullanır ve bir harfle başlar.',
    'This key is one of Emanet’s own fields.': 'Bu anahtar Emanet’in kendi alanlarından biri.',
    'This partner already has a field with this key.':
      'Bu kurumun bu anahtarla bir alanı zaten var.',
    'Enter both labels.': 'İki etiketi de girin.',
    'Enter the allowed values, separated by commas.':
      'İzin verilen değerleri virgülle ayırarak girin.',
    'Allowed values are only for “one of a list”.':
      'İzin verilen değerler yalnızca “listeden biri” için.',
    'That value isn’t allowed.': 'Bu değere izin verilmiyor.',
    'That value isn’t allowed. ({0})': 'Bu değere izin verilmiyor. ({0})',
    'The payout rule isn’t valid.': 'Ödeme kuralı geçerli değil.',
    'The payout rule isn’t valid. ({0})': 'Ödeme kuralı geçerli değil. ({0})',
    'This case isn’t waiting for a review any more.': 'Bu dosya artık inceleme beklemiyor.',
    'The chassis number must be 17 letters and digits, without I, O or Q.':
      'Şasi numarası I, O veya Q içermeyen 17 harf ve rakamdan oluşmalıdır.',
    'Enter a reason of at most 200 characters.': 'En çok 200 karakterlik bir neden girin.',
    'The partner already has an open case on that vehicle. Reject this one.':
      'Kurumun o araçta zaten açık bir dosyası var. Bunu reddedin.',
    'No active case on this vehicle any more.': 'Bu araçta artık etkin dosya yok.',
    'Set the agents’ payout rule in Settings first.':
      'Önce Ayarlar’da saha ajanlarının ödeme kuralını belirleyin.',
    'Evidence is missing.': 'Kanıt eksik.',
    'Evidence is missing. ({0})': 'Kanıt eksik. ({0})',
    'Nothing to invoice for this partner.': 'Bu kurum için faturalanacak bir şey yok.',
    'Enter an amount in lira.': 'Lira cinsinden bir tutar girin.',
    'Enter the value date.': 'Valör tarihini girin.',
    'Enter the bank reference.': 'Banka referansını girin.',
    'This invoice is already paid or cancelled.': 'Bu fatura zaten ödendi veya iptal edildi.',
    'This bank reference is already recorded.': 'Bu banka referansı zaten kayıtlı.',
    'This payout can’t be ordered now.': 'Bu ödeme için şu anda talimat verilemez.',
    'This payout isn’t approved yet.': 'Bu ödeme henüz onaylanmadı.',
    'A second admin, not you, must approve this payout.':
      'Bu ödemeyi sizin dışınızda ikinci bir yönetici onaylamalıdır.',
    'Someone changed this at the same moment. Try again.':
      'Biri bunu aynı anda değiştirdi. Yeniden deneyin.',
    'Enter the login organization ID.': 'Giriş kuruluş kimliğini girin.',
    'The default fee isn’t an amount.': 'Varsayılan ücret bir tutar değil.',
    'Line {0} isn’t Make;Model;From;To;Fee.':
      '{0}. satır Marka;Model;Başlangıç;Bitiş;Ücret biçiminde değil.',
    'Fill in a share or a fixed amount, not both.':
      'Bir pay ya da sabit bir tutar girin, ikisini birden değil.',
    'The share isn’t a percentage.': 'Pay bir yüzde değil.',
    'The fixed amount isn’t an amount.': 'Sabit tutar bir tutar değil.',
    'A bound isn’t an amount.': 'Sınırlardan biri bir tutar değil.',
    'The lower bound is above the upper bound.': 'Alt sınır üst sınırdan büyük.',
    'An agent can claim vehicles only when active: identity checked in a video call with their ID card, and an IBAN in their own name.':
      'Bir saha ajanı araçları yalnızca etkinken üstlenebilir: kimliği kimlik kartıyla görüntülü görüşmede doğrulanmış ve kendi adına bir IBAN’ı olmalıdır.',
    'Call the agent on a video call at the number above.':
      'Ajanı yukarıdaki numaradan görüntülü arayın.',
    'Change status': 'Durumu değiştir',
    'Check the IBAN is in that name: the bank’s name check, or a small test transfer whose reference they read back to you. Then mark it verified below.':
      'IBAN’ın bu adda olduğunu doğrulayın: bankanın isim sorgusuyla ya da açıklamasını size okuyacakları küçük bir deneme havalesiyle. Sonra aşağıda doğrulandı olarak işaretleyin.',
    'Confirm you checked the new details.': 'Yeni bilgileri kontrol ettiğinizi onaylayın.',
    'This change was already decided, or the agent withdrew it. Nothing was changed.':
      'Bu değişikliğe zaten karar verildi ya da görevli geri çekti. Hiçbir şey değiştirilmedi.',
    'A payout is already ordered to the present IBAN. Send it first, then approve the new IBAN.':
      'Mevcut IBAN’a verilmiş bir ödeme talimatı var. Önce onu gönderin, sonra yeni IBAN’ı onaylayın.',
    'Write the reason, 5 to 300 characters. The agent reads it.':
      'Gerekçeyi yazın (5–300 karakter). Görevli bunu okur.',
    'Approved. Payments follow the new details from now on, and the agent is emailed.':
      'Onaylandı. Ödemeler artık yeni bilgilere göre yapılır; görevliye e-posta gitti.',
    'Refused. Nothing changed, and the agent is emailed your reason.':
      'Reddedildi. Hiçbir şey değişmedi; gerekçeniz görevliye e-postayla gitti.',
    'Confirm you checked the IBAN.': 'IBAN’ı kontrol ettiğinizi onaylayın.',
    'Don’t write down or keep the ID number or a picture of the card.':
      'Kimlik numarasını veya kartın görüntüsünü not etmeyin, saklamayın.',
    'I checked that this IBAN is in the name above.':
      'Bu IBAN’ın yukarıdaki ad adına olduğunu kontrol ettim.',
    'Identity check': 'Kimlik doğrulaması',
    'If everything matches, make the agent active with a short reason, like “video call, ID matched”.':
      'Her şey eşleşiyorsa ajanı “görüntülü görüşme, kimlik eşleşti” gibi kısa bir nedenle etkinleştirin.',
    'Mark the IBAN verified': 'IBAN’ı doğrulandı olarak işaretle',
    Mobile: 'Cep telefonu',
    'Rules accepted': 'Kabul edilen kurallar',
    'Suspending or banning ends the agent’s open claims at once.':
      'Askıya almak veya yasaklamak ajanın açık üstlenmelerini hemen sonlandırır.',
    'They hold their Turkish ID card next to their face: the photo is the person you see, and the name is the name above, letter for letter.':
      'T.C. kimlik kartını yüzünün yanında tutar: fotoğraf gördüğünüz kişidir ve ad, harfi harfine yukarıdaki addır.',
    'The agent’s IBAN isn’t verified yet. Verify it on the agent’s page first.':
      'Ajanın IBAN’ı henüz doğrulanmadı. Önce ajanın sayfasında doğrulayın.',
    'No name yet': 'Henüz ad yok',

    // Onboarding
    Onboarding: 'Katılım',
    'Companies to approve': 'Onay bekleyen şirketler',
    'Filling in': 'Dolduruyor',
    'To approve': 'Onay bekliyor',
    Approved: 'Onaylandı',
    Rejected: 'Reddedildi',
    Expired: 'Süresi doldu',
    'Signature circular': 'İmza sirküleri',
    'Tax certificate': 'Vergi levhası',
    'Trade Registry Gazette': 'Ticaret Sicili Gazetesi',
    'Wet-signed agreement': 'Islak imzalı sözleşme',
    'Other document': 'Diğer belge',
    'No companies here.': 'Burada şirket yok.',
    Contact: 'İletişim kişisi',
    'Link valid until': 'Bağlantının son geçerlilik tarihi',
    'Invite a company': 'Şirket davet et',
    'Emanet emails the contact a link, valid for 14 days, with reminders after 3 and 7 days. They sign in with that address, create the company’s organization, give its details and documents, and accept the agreement with these fees. Another admin then approves it here.':
      'Emanet, iletişim kişisine 14 gün geçerli bir bağlantı gönderir; 3. ve 7. günlerde hatırlatır. Kişi bu adresle giriş yapar, şirketin kuruluşunu oluşturur, bilgilerini ve belgelerini verir ve sözleşmeyi bu ücretlerle onaylar. Ardından başka bir yönetici burada onaylar.',
    'Contact name': 'İletişim kişisinin adı',
    'Contact email': 'İletişim e-postası',
    'Language of the emails': 'E-postaların dili',
    'Fees offered (Annex 2 of the agreement)': 'Önerilen ücretler (sözleşmenin Ek-2’si)',
    'Default fee (₺)': 'Varsayılan ücret (₺)',
    'Make;Model;From year;To year;Fee. Use * for any make or model and leave years empty for any year.':
      'Marka;Model;Başlangıç yılı;Bitiş yılı;Ücret. Her marka veya model için * kullanın; her yıl için yılları boş bırakın.',
    'Note for staff': 'Personel notu',
    'Send the invitation': 'Daveti gönder',
    'Invitation sent.': 'Davet gönderildi.',
    'Saved, but the email didn’t go out. Send a new link.':
      'Kaydedildi ama e-posta gitmedi. Yeni bir bağlantı gönderin.',
    'A new link was sent.': 'Yeni bir bağlantı gönderildi.',
    'Sent back. The contact is told what to change.':
      'Geri gönderildi. İletişim kişisine neyin değişmesi gerektiği bildirildi.',
    'Approved. The partner is active and the contact is told.':
      'Onaylandı. İş ortağı etkin ve iletişim kişisine bildirildi.',
    'Rejected. The contact is told why.': 'Reddedildi. İletişim kişisine nedeni bildirildi.',
    'Cancelled.': 'İptal edildi.',
    'Last link sent': 'Son bağlantı gönderimi',
    Organization: 'Kuruluş',
    Note: 'Not',
    'Reason given': 'Belirtilen neden',
    'Open the partner': 'İş ortağını aç',
    'Fees offered': 'Önerilen ücretler',
    'Any vehicle': 'Tüm araçlar',
    'Company details': 'Şirket bilgileri',
    Address: 'Adres',
    'Tax office and number': 'Vergi dairesi ve numarası',
    MERSİS: 'MERSİS',
    KEP: 'KEP',
    'e-Fatura': 'e-Fatura',
    Signatory: 'İmza yetkilisi',
    'Invoices to': 'Fatura adresi',
    Operations: 'Operasyon',
    'Not given yet.': 'Henüz verilmedi.',
    Documents: 'Belgeler',
    Missing: 'Eksik',
    Document: 'Belge',
    File: 'Dosya',
    Added: 'Eklenme',
    'SHA-256': 'SHA-256',
    'No documents yet.': 'Henüz belge yok.',
    Agreement: 'Sözleşme',
    'Accepted by <0/> (<1/>) on <2/>. Version <3/>.':
      '<2/> tarihinde <0/> (<1/>) tarafından onaylandı. Sürüm <3/>.',
    'SHA-256 <0/>': 'SHA-256 <0/>',
    'The person who accepted isn’t the signatory named in the details. Check the signature circular.':
      'Onaylayan kişi, bilgilerde adı geçen imza yetkilisi değil. İmza sirkülerini kontrol edin.',
    'Read the accepted text': 'Onaylanan metni oku',
    'You invited this company, so another admin approves it.':
      'Bu şirketi siz davet ettiniz; onayı başka bir yönetici verir.',
    'Approve and activate': 'Onayla ve etkinleştir',
    'Creates the partner, active, with these details and fees. The contact is emailed.':
      'İş ortağını bu bilgiler ve ücretlerle etkin olarak oluşturur. İletişim kişisine e-posta gider.',
    'Ask for a change': 'Düzeltme iste',
    'The acceptance is cleared; they correct it and accept again.':
      'Onay silinir; düzeltip yeniden onaylarlar.',
    'What needs changing': 'Neyin değişmesi gerekiyor',
    'Send back': 'Geri gönder',
    'Reason, sent to the contact': 'Neden (iletişim kişisine gönderilir)',
    'Send a new link': 'Yeni bağlantı gönder',
    'The old link stops working. The new one is valid for 14 days.':
      'Eski bağlantı çalışmaz olur. Yenisi 14 gün geçerlidir.',
    Cancel: 'İptal',
    'Reason, for staff': 'Neden (personel için)',
    'Cancel the invitation': 'Daveti iptal et',
    Decide: 'Karar',
    'All companies': 'Tüm şirketler',
    'Enter the company’s name.': 'Şirketin adını girin.',
    'Choose a kind.': 'Bir tür seçin.',
    'Enter the contact’s name.': 'İletişim kişisinin adını girin.',
    'The contact email isn’t an email address.':
      'İletişim e-postası geçerli bir e-posta adresi değil.',
    'Choose a language.': 'Bir dil seçin.',
    'This address already has an open invitation.': 'Bu adrese açık bir davet var.',
    'This invitation is closed.': 'Bu davet kapandı.',
    'A link went out less than ten minutes ago.':
      'On dakikadan kısa süre önce bir bağlantı gönderildi.',
    'The company hasn’t accepted the agreement (or it was decided already).':
      'Şirket sözleşmeyi onaylamadı (ya da karar zaten verildi).',
    'The company’s organization, details or fees are missing.':
      'Şirketin kuruluşu, bilgileri veya ücretleri eksik.',
    'You invited this company, so another admin must approve it.':
      'Bu şirketi siz davet ettiniz; başka bir yöneticinin onaylaması gerekir.',

    // 2earl’s company details
    'Our company details': 'Şirket bilgilerimiz',
    'A company’s tax number has 10 digits.': 'Şirketlerin vergi kimlik numarası 10 hanelidir.',
    'Companies can’t accept the agreement until our company details are set. <0>Set them in Settings</0>':
      'Şirket bilgilerimiz girilene kadar şirketler sözleşmeyi onaylayamaz. <0>Ayarlar’dan girin</0>',
    'Set them in Settings': 'Ayarlar’dan girin',
    'Email for notices': 'Bildirim e-postası',
    'Last changed': 'Son değişiklik',
    'MERSİS number': 'MERSİS numarası',
    'Not set yet: no company can accept the agreement.':
      'Henüz girilmedi: hiçbir şirket sözleşmeyi onaylayamaz.',
    'Registered address': 'Kayıtlı adres',
    'Save company details': 'Şirket bilgilerini kaydet',
    'The agreement companies accept names us with these details. Until they are set, companies can read the agreement but not accept it. A change applies to agreements accepted from now on; accepted ones keep their text.':
      'Şirketlerin onayladığı sözleşmede bu bilgilerle anılırız. Bilgiler girilene kadar şirketler sözleşmeyi okuyabilir ama onaylayamaz. Değişiklik bundan sonra onaylanan sözleşmelere uygulanır; onaylanmış olanların metni değişmez.',
    'A company detail isn’t valid.': 'Şirket bilgilerinden biri geçersiz.',
    'Enter our legal name.': 'Ticaret unvanımızı girin.',
    'Enter the registered address.': 'Kayıtlı adresi girin.',
    'Enter the tax office.': 'Vergi dairesini girin.',
    'The MERSİS number has 16 digits.': 'MERSİS numarası 16 hanelidir.',
    'The KEP address isn’t an email address.': 'KEP adresi geçerli bir e-posta adresi değil.',
    'The email for notices isn’t an email address.':
      'Bildirim e-postası geçerli bir e-posta adresi değil.',
    'Earlier acceptances': 'Önceki onaylar',
    Accepted: 'Onaylanma',
    By: 'Onaylayan',
    Version: 'Sürüm',
    IP: 'IP',
    'Emanet staff only. Every change is recorded with your name. Times are Turkey time.':
      'Yalnızca Emanet personeli. Her değişiklik adınızla kaydedilir. Saatler Türkiye saatidir.',
    'Privacy notice': 'Gizlilik',
    'Skip to content': 'İçeriğe geç',
    'Terms of use': 'Kullanım şartları',
    'Email notices': 'E-posta bildirimleri',
    Notices: 'Bildirimler',
    'Operations contact': 'Operasyon sorumlusu',
    'On: vehicles in custody (hourly), cases about to expire (daily)':
      'Açık: yediemine ulaşan araçlar (saatlik), süresi dolmak üzere olan dosyalar (günlük)',
    Off: 'Kapalı',
    'No contact to send to': 'Gönderilecek iletişim adresi yok',
    'Turn notices on': 'Bildirimleri aç',
    'Turn notices off': 'Bildirimleri kapat',
    Audit: 'Denetim kaydı',
    'Before you decide': 'Karar vermeden önce',
    'From claim to sighting': 'Üstlenmeden görme bildirimine',
    'Sighting to the nearest known place': 'Görülen yer ile bilinen en yakın adres arası',
    'No place with coordinates': 'Koordinatı olan adres yok',
    'Agent’s deliveries': 'Saha ajanının teslimleri',
    'Agent’s strikes': 'Saha ajanının ihtarları',
    'Look twice': 'Dikkatle bakın',
    'Taken before the claim': 'Üstlenmeden önce çekilmiş',
    Confirm: 'Onayla',
    'Don’t accept': 'Kabul etme',
    'Don’t accept this delivery': 'Bu teslimi kabul etme',
    'Reason for the agent': 'Saha ajanına bildirilecek neden',
    'Count a strike against the agent (a false or careless report).':
      'Saha ajanına ihtar yaz (asılsız veya özensiz bildirim).',
    'The claim ends and these photos can’t be used again. The agent reads your reason and can’t take this vehicle again for a while. No partner is told and nothing is booked.':
      'Üstlenme sona erer ve bu fotoğraflar yeniden kullanılamaz. Saha ajanı nedeninizi görür ve bu aracı bir süre yeniden üstlenemez. Hiçbir kuruma bildirim gitmez, muhasebe kaydı oluşmaz.',
    'Not accepted. The agent reads your reason; nothing was booked.':
      'Kabul edilmedi. Saha ajanı nedeninizi görür; muhasebe kaydı oluşmadı.',
    'E-invoice number': 'e-Fatura numarası',
    'Save number': 'Numarayı kaydet',
    'Invoice number saved.': 'Fatura numarası kaydedildi.',
    'Enter the e-invoice number: 3 to 32 letters and digits.':
      'e-Fatura numarasını girin: 3–32 harf ve rakam.',
    'The ETTN is the invoice’s UUID, like 123e4567-e89b-12d3-a456-426614174000.':
      'ETTN, faturanın UUID’sidir; örneğin 123e4567-e89b-12d3-a456-426614174000.',
    'Another invoice already has this number.': 'Bu numara başka bir faturada kayıtlı.',
    'An agent becomes active only after sending their application, from the identity check or a suspension.':
      'Saha ajanı yalnızca başvurusunu gönderdikten sonra, kimlik kontrolünden veya askıdan etkin duruma geçer.',
    'Choose a status.': 'Bir durum seçin.',
    'The agent hasn’t reported a sighting on this claim.':
      'Saha ajanı bu üstlenme için görme bildirimi yapmadı.',
    'That isn’t a subject or actor from the log.': 'Bu, kayıttaki bir konu veya kişi değil.',
    'Everything done in Emanet, newest first: by staff, partners’ people, agents and the system. Nothing here can be changed or removed. Looking someone up is recorded too.':
      'Emanet’te yapılan her işlem, en yenisi başta: personel, kurum çalışanları, saha ajanları ve sistem. Buradaki hiçbir kayıt değiştirilemez veya silinemez. Birini aramanız da kaydedilir.',
    'On (subject)': 'Konu',
    'By (actor)': 'Yapan',
    'Show everything': 'Tümünü göster',
    'Nothing recorded here.': 'Burada kayıt yok.',
    Older: 'Daha eski',
    When: 'Ne zaman',
    Who: 'Kim',
    What: 'Ne',
    'partner:… claim:… agent:…': 'partner:… claim:… agent:…',
    'staff:… agent:…': 'staff:… agent:…',
    On: 'Konu',
    'Something went wrong': 'Bir sorun oluştu',
    'That didn’t work, and we’ve been told. Try again in a moment.':
      'İşlem tamamlanamadı; ekibimize bildirildi. Biraz sonra yeniden deneyin.',
    'A company becomes a partner only through its onboarding: it accepts the agreement, and a second staff member approves it. <0>Invite a company</0>':
      'Bir şirket yalnızca katılım süreciyle kurum olur: sözleşmeyi onaylar ve ikinci bir personel başvuruyu onaylar. <0>Şirket davet et</0>',
    'No partners yet. A company becomes a partner when its onboarding is approved.':
      'Henüz kurum yok. Bir şirket, katılım başvurusu onaylandığında kurum olur.',
    'A company’s contact person': 'Şirketin iletişim kişisi',
    'A document that can name people': 'Kişi adı içerebilen belge',
    'A vehicle’s owner (through the partner)': 'Araç sahibi (kurum aracılığıyla)',
    About: 'Kim hakkında',
    'An agent': 'Saha ajanı',
    'An agent deletes their account themselves in their sign-in account: profile, ID hash, email, phone and the photos of claims that delivered nothing go at once. Payouts and the books stay for the legal retention period.':
      'Saha ajanı hesabını giriş hesabından kendisi siler: profil, kimlik özeti, e-posta, telefon ve teslimle sonuçlanmayan üstlenmelerin fotoğrafları hemen silinir. Ödemeler ve defter kayıtları yasal saklama süresince kalır.',
    'Answer by': 'Son yanıt tarihi',
    Answered: 'Yanıtlandı',
    'Bank name check or a test transfer, then mark it verified.':
      'Bankanın ad kontrolü veya deneme havalesi; sonra doğrulandı olarak işaretleyin.',
    'Being deleted': 'Siliniyor',
    'Birth year': 'Doğum yılı',
    'By SMS, once the SMS provider is set up. Until then the call to this number is the check.':
      'SMS sağlayıcısı kurulduğunda SMS ile. O zamana kadar bu numaraya yapılan arama kontrol sayılır.',
    'Check it yourself': 'Kendiniz kontrol edin',
    'Commercial records are kept ten years (3650 days). After that the files are deleted.':
      'Ticari kayıtlar on yıl (3650 gün) saklanır. Sonrasında dosyalar silinir.',
    'Confirm what you saw on the call.': 'Görüşmede gördüğünüzü onaylayın.',
    'Correct my data': 'Verilerimi düzeltin',
    'Delete my data': 'Verilerimi silin',
    'Delete the file': 'Dosyayı sil',
    Deleted: 'Silindi',
    Email: 'E-posta',
    'Email address': 'E-posta adresi',
    'Email, KEP, post, partner': 'E-posta, KEP, posta, kurum',
    'Enter a plate, a chassis number, an account ID or an email address.':
      'Plaka, şasi numarası, hesap kimliği veya e-posta adresi girin.',
    'Erase the addresses': 'Adresleri sil',
    Error: 'Hata',
    'Errors and warnings': 'Hatalar ve uyarılar',
    'Errors in the last 24 hours': 'Son 24 saatteki hatalar',
    Failed: 'Başarısız',
    Failing: 'Hata veriyor',
    'Files waiting to be deleted': 'Silinmeyi bekleyen dosyalar',
    'Fill in what the request is, who it is about and how it arrived.':
      'Talebin ne olduğunu, kim hakkında olduğunu ve nasıl ulaştığını girin.',
    'Find everything Emanet holds about a person, and remove what a request or the law says must go. Every search and every deletion is recorded.':
      'Emanet’in bir kişi hakkında tuttuğu her şeyi bulun; talep veya mevzuat gereği silinmesi gerekeni silin. Her arama ve her silme kaydedilir.',
    'For a debtor’s data the partner is the controller: pass the request to the partner and act on its instruction. An open case’s addresses are changed or withdrawn by the partner.':
      'Borçlu verilerinde veri sorumlusu kurumdur: talebi kuruma iletin ve kurumun talimatıyla hareket edin. Açık bir dosyanın adreslerini kurum değiştirir veya geri çeker.',
    'How it arrived': 'Nasıl ulaştı',
    'IBAN in their own name': 'Kendi adına IBAN',
    'ID number against the population registry':
      'Kimlik numarasının nüfus kaydıyla karşılaştırılması',
    'Identity checks': 'Kimlik kontrolleri',
    'It didn’t match': 'Eşleşmedi',
    Job: 'İş',
    Jobs: 'İşler',
    'Keep a delivery’s photos and a partner’s documents for':
      'Teslim fotoğraflarını ve kurum belgelerini saklama süresi',
    'Keep a delivery’s photos and a partner’s documents for (days)':
      'Teslim fotoğraflarını ve kurum belgelerini saklama süresi (gün)',
    '{0} days': '{0} gün',
    days: 'gün',
    'Kept because': 'Saklanma nedeni',
    'Last failure': 'Son hata',
    'Last ran': 'Son çalışma',
    Level: 'Düzey',
    'No delivery: deleted after 30 days': 'Teslim yok: 30 gün sonra silinir',
    'Not done': 'Yapılmadı',
    'Not running': 'Çalışmıyor',
    'Nothing is held for this.': 'Bununla ilgili tutulan veri yok.',
    Objection: 'İtiraz',
    'Oldest review waiting': 'En eski bekleyen inceleme',
    'On a video call I saw this person hold their Turkish ID card: the photo is them, and the name is the name above.':
      'Görüntülü görüşmede bu kişinin T.C. kimlik kartını tuttuğunu gördüm: fotoğraf kendisine ait ve ad yukarıdaki adla aynı.',
    'Open the agent': 'Saha ajanını aç',
    'Open the onboarding': 'Katılım başvurusunu aç',
    Overdue: 'Süresi geçti',
    Passed: 'Geçti',
    'Personal data': 'Kişisel veri',
    'Phone by SMS': 'SMS ile telefon',
    Photos: 'Fotoğraflar',
    'Places with an address': 'Adresi olan yerler',
    'Plate, chassis number, agent ID or email':
      'Plaka, şasi numarası, saha ajanı kimliği veya e-posta',
    Privacy: 'Kişisel veriler',
    'Privacy requests open': 'Açık kişisel veri talepleri',
    'Privacy requests overdue': 'Süresi geçen kişisel veri talepleri',
    'Proof of a delivery (commercial record)': 'Teslim kanıtı (ticari kayıt)',
    'Queued. The file is deleted within minutes; the record stays without it.':
      'Sıraya alındı. Dosya dakikalar içinde silinir; kayıt dosyasız kalır.',
    'Reason (request no.)': 'Neden (talep no.)',
    'Received on': 'Ulaştığı tarih',
    'Record a request': 'Talep kaydet',
    'Record every request the day it arrives (KVKK art. 13: answered within 30 days, free of charge).':
      'Her talebi ulaştığı gün kaydedin (KVKK m. 13: 30 gün içinde, ücretsiz yanıtlanır).',
    'Record it below after the call.': 'Görüşmeden sonra aşağıdan kaydedin.',
    'Record the call as passed': 'Görüşmeyi başarılı olarak kaydet',
    'Record the request': 'Talebi kaydet',
    Refused: 'Reddedildi',
    Request: 'Talep',
    'Request closed.': 'Talep kapatıldı.',
    'Request recorded. It must be answered within 30 days.':
      'Talep kaydedildi. 30 gün içinde yanıtlanmalıdır.',
    Requests: 'Talepler',
    Running: 'Çalışıyor',
    Search: 'Ara',
    'Search term for them': 'Arama terimi',
    'Shows a vehicle and its plate': 'Araç ve plakası görünüyor',
    'Sightings (locations)': 'Görme bildirimleri (konum)',
    'Someone else': 'Başka biri',
    State: 'Durum',
    System: 'Sistem',
    'The addresses are erased.': 'Adresler silindi.',
    'The registry didn’t answer. Compare the number on the card with what the agent reads out on the call.':
      'Nüfus kaydı sorgusu yanıt vermedi. Karttaki numarayı, saha ajanının görüşmede okuduğu numarayla karşılaştırın.',
    'Number, name and birth year belong together. The number itself isn’t kept.':
      'Numara, ad ve doğum yılı birbiriyle uyumlu. Numaranın kendisi saklanmaz.',
    'The agent hasn’t given an ID number.': 'Saha ajanı kimlik numarası vermedi.',
    'The agent proves it with a code we mail.':
      'Saha ajanı, e-postayla gönderdiğimiz kodla doğrular.',
    'Verified.': 'Doğrulandı.',
    'This case is still open. Its partner changes or withdraws it; closed cases can be erased here.':
      'Bu dosya hâlâ açık. Kurum değiştirir veya geri çeker; kapalı dosyalar buradan silinebilir.',
    'Video call recorded.': 'Görüntülü görüşme kaydedildi.',
    'Held. Automatic deletion leaves it alone until you lift the hold.':
      'Tutuldu. Siz tutmayı kaldırana kadar otomatik silme buna dokunmaz.',
    'Lifted. The retention rules apply again from the next run.':
      'Kaldırıldı. Saklama kuralları bir sonraki çalışmadan itibaren yeniden uygulanır.',
    'This is under a legal hold. Lift it under Privacy → Legal holds first, and answer the request citing the hold.':
      'Bu, yasal tutma altında. Önce Gizlilik → Yasal tutma bölümünden kaldırın ya da talebi tutmaya dayanarak yanıtlayın.',
    'It is already held.': 'Zaten tutuluyor.',
    'Choose what to hold.': 'Neyin tutulacağını seçin.',
    'Video call recorded. The agent is not active yet: use “Before you activate” below.':
      'Görüntülü görüşme kaydedildi. Görevli henüz etkin değil: aşağıdaki “Etkinleştirmeden önce” bölümünü kullanın.',
    'Video call recorded and the agent is active. The agent is emailed.':
      'Görüntülü görüşme kaydedildi ve görevli etkin. Görevliye e-posta gönderilir.',
    'Time proposed. The applicant is emailed and answers in Emanet Saha.':
      'Saat önerildi. Başvurana e-posta gider; Emanet Saha’da yanıtlar.',
    'Video call recorded, but the agent was not activated.':
      'Görüntülü görüşme kaydedildi ama görevli etkinleştirilmedi.',
    'If the call passed, make the agent active now (the same checks as “Before you activate” still apply).':
      'Görüşme geçtiyse görevliyi şimdi etkinleştir (“Etkinleştirmeden önce” kontrolleri yine geçerli).',
    'Video call with the ID card': 'Kimlik kartıyla görüntülü görüşme',
    'ID card chip (NFC)': 'Kimlik kartı çipi (NFC)',
    'Liveness check': 'Canlılık kontrolü',
    'Criminal record certificate': 'Adli sicil belgesi',
    'What do you hold about me?': 'Hakkımda hangi veriler var?',
    'What they ask': 'Ne talep ediyor',
    'What was done': 'Ne yapıldı',
    Where: 'Nerede',
    'Whether Emanet’s jobs are running and what has failed. Errors are also mailed to staff, at most once an hour. Full logs and traces are in Cloudflare (Workers → Observability), kept seven days; none of it holds personal data.':
      'Emanet’in işlerinin çalışıp çalışmadığı ve nelerin hata verdiği. Hatalar ayrıca personele en fazla saatte bir e-postayla bildirilir. Tüm günlükler ve izler Cloudflare’de (Workers → Observability) yedi gün saklanır; hiçbiri kişisel veri içermez.',
    'Who they are': 'Kim',
    'No job has reported yet.': 'Henüz hiçbir iş bildirim yapmadı.',
    'No errors or warnings in the last 30 days.': 'Son 30 günde hata veya uyarı yok.',
    'No requests recorded.': 'Kayıtlı talep yok.',
    'File deleted': 'Dosya silindi',
    'Vehicle {0}': 'Araç {0}',
    'This company hasn’t accepted the agreement. Invite it under Onboarding; it becomes active when its onboarding is approved.':
      'Bu şirket sözleşmeyi onaylamadı. Katılım bölümünden davet edin; başvurusu onaylandığında etkinleşir.',
    Places: 'Yerler',
    District: 'İlçe',
    'Every case place is a province and one of its districts.':
      'Her dosya yeri bir il ve o ilin ilçelerinden biri.',
    'Places not in the list': 'Listede olmayan yerler',
    'Case places whose city isn’t one of Turkey’s 81 provinces, or whose district isn’t in that province. Other spellings are corrected once a day; these match nothing. Agents filtering by place miss them. Ask the company to send the case again with the right place.':
      'İli Türkiye’nin 81 ilinden biri olmayan ya da ilçesi o ilde bulunmayan dosya yerleri. Farklı yazımlar günde bir kez düzeltilir; bunlar hiçbir şeyle eşleşmiyor. Yere göre arayan görevliler bunları kaçırır. Şirketten dosyayı doğru yerle yeniden göndermesini isteyin.',
    'Past their deadline': 'Süresi geçen',
    'Take these first': 'Önce bunlar',
    'All within time': 'Hepsi süresinde',
    'Reviews waiting': 'Bekleyen incelemeler',
    'Support to answer': 'Yanıt bekleyen destek',
    'Deliveries to invoice': 'Faturalanacak teslimler',
    'Close to the 7-day limit': '7 günlük sınıra yakın',
    'Open Money': 'Para’yı aç',
    'Queues against their deadlines': 'Süreye karşı kuyruklar',
    'Delivered, not invoiced': 'Teslim edildi, faturalanmadı',
    'Invoices to be paid': 'Ödenmesi beklenen faturalar',
    '{0} vehicles': '{0} araç',
    '{0} open': '{0} açık',
    '{0} shown': '{0} gösteriliyor',
    'Emanet staff': 'Emanet personeli',
    'Agents by status': 'Duruma göre görevliler',
    'Companies by status': 'Duruma göre şirketler',
    'Companies join by invitation: they accept the agreement, and a second staff member approves them.':
      'Şirketler davetle katılır: sözleşmeyi onaylarlar, ikinci bir personel de başvuruyu onaylar.',
    'Kinds of review': 'İnceleme türleri',
    Menu: 'Menü',
    'Search plates, agents, companies': 'Plaka, görevli, şirket ara',
    Views: 'Görünümler',
    Copy: 'Kopyala',
    'Emanet staff · Internal console': 'Emanet ekibi · İç yönetim paneli',
    'Console areas': 'Panel alanları',
    'Partners and onboarding': 'Kurumlar ve katılım',
    'Field agents and KYC': 'Saha görevlileri ve kimlik doğrulama',
    'Delivery reviews': 'Teslim incelemeleri',
    'Invoices and payouts': 'Faturalar ve ödemeler',
    'Second factor required · Every view and action is recorded in the audit log.':
      'İki adımlı doğrulama zorunludur · Her görüntüleme ve işlem denetim kaydına yazılır.',
    'Looking for the public site?': 'Genel siteyi mi arıyorsunuz?',
    'A company becomes a partner only through its onboarding: it accepts the agreement, and a second staff member approves it.':
      'Bir şirket yalnızca katılım sürecinden geçerek iş ortağı olur: sözleşmeyi onaylar, ikinci bir personel de başvuruyu onaylar.',
  },
};
