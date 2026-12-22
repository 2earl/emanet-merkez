import { currentLocale } from './i18n';

export interface DiagnosticInfo {
  /** Short human-readable title of what went wrong. */
  summary: string;
  /** Plain-language explanation of the cause and impact. */
  explanation: string;
  /** Step-by-step mitigation suggestions for 2earl staff. */
  steps: string[];
  /** Optional direct link to the relevant Merkez page. */
  action?: { label: string; href: string };
}

const pick = (en: string, tr: string): string => (currentLocale() === 'tr' ? tr : en);

/**
 * Returns human-readable error details and actionable mitigation steps for an ops event
 * recorded in `ops_events` (emanet-core/src/ops.ts).
 */
export function describeOpsEvent(event: string, source: string, detail: string): DiagnosticInfo {
  const ev = event.toLowerCase();
  const det = detail.trim();

  if (ev.startsWith('uptime.')) {
    const appName = event.slice('uptime.'.length) || source;
    const isTimeout = /no answer|timeout|abort/i.test(det);
    const statusMatch = /status\s+(\d{3})/i.exec(det);
    const statusCode = statusMatch?.[1];
    return {
      summary: pick(
        `${appName} health check failed${statusCode ? ` (HTTP ${statusCode})` : isTimeout ? ' (no response)' : ''}`,
        `${appName} erişilebilirlik kontrolü başarısız${statusCode ? ` (HTTP ${statusCode})` : isTimeout ? ' (yanıt yok)' : ''}`,
      ),
      explanation: isTimeout
        ? pick(
            `The scheduled uptime probe could not reach ${appName} within the timeout window. Users may be unable to open the app.`,
            `Zamanlanmış erişim kontrolü ${appName} uygulamasına süre aşımı içinde ulaşamadı. Kullanıcılar uygulamayı açamıyor olabilir.`,
          )
        : pick(
            `${appName} returned an unexpected error response (${det || 'error'}). This usually indicates a runtime exception, a failed dependency (such as login or D1), or a broken deploy.`,
            `${appName} beklenmeyen bir hata yanıtı döndürdü (${det || 'hata'}). Genellikle bir çalışma zamanı hatasına, bağımlılık kesintisine (login veya D1) ya da hatalı bir dağıtıma işaret eder.`,
          ),
      steps: [
        pick(
          `Open Cloudflare Dashboard → Workers & Pages → Logs and filter by source="${source}" to inspect the stack trace.`,
          `Cloudflare Paneli → Workers & Pages → Logs bölümünde source="${source}" filtresiyle ayrıntılı hata kaydını inceleyin.`,
        ),
        pick(
          `Verify the latest GitHub Actions deployment for ${appName} and check whether login.2earl.com is reachable.`,
          `${appName} için son GitHub Actions dağıtımını kontrol edin ve login.2earl.com servisinin erişilebilir olduğunu doğrulayın.`,
        ),
        pick(
          'If a recent deploy introduced the failure, roll back to the previous Worker version in Cloudflare.',
          'Hata son dağıtımdan sonra başladıysa Cloudflare üzerinden önceki Worker sürümüne geri dönün.',
        ),
      ],
    };
  }

  if (ev.startsWith('sla.')) {
    const queue = event.slice('sla.'.length);
    const queueMap: Record<
      string,
      { en: string; tr: string; href: string; actionEn: string; actionTr: string; legal?: boolean }
    > = {
      delivery: {
        en: 'Delivery review queue exceeded SLA',
        tr: 'Teslim inceleme kuyruğu SLA süresini aştı',
        href: '/reviews',
        actionEn: 'Open Reviews',
        actionTr: 'İncelemeleri aç',
      },
      identity: {
        en: 'Identity verification queue exceeded SLA',
        tr: 'Kimlik doğrulama kuyruğu SLA süresini aştı',
        href: '/reviews',
        actionEn: 'Open Reviews',
        actionTr: 'İncelemeleri aç',
      },
      agents: {
        en: 'Field agent applications waiting past SLA',
        tr: 'Saha görevlisi başvuruları SLA süresini aştı',
        href: '/agents?turn=staff',
        actionEn: 'Open Waiting Agents',
        actionTr: 'Bekleyen görevlileri aç',
      },
      onboarding: {
        en: 'Partner onboarding approvals waiting past SLA',
        tr: 'Kurum katılım onayları SLA süresini aştı',
        href: '/onboarding',
        actionEn: 'Open Onboarding',
        actionTr: 'Katılımı aç',
      },
      privacy: {
        en: 'KVKK privacy request exceeded 30-day statutory limit',
        tr: 'KVKK veri talebi 30 günlük yasal süreyi aştı',
        href: '/privacy',
        actionEn: 'Open Privacy',
        actionTr: 'Gizlilik sayfasını aç',
        legal: true,
      },
      invoicing: {
        en: 'Delivered cases awaiting invoice past VUK 231/5 limit',
        tr: 'Teslim edilen dosyalar VUK 231/5 fatura süresini aştı',
        href: '/money',
        actionEn: 'Open Money',
        actionTr: 'Para sayfasını aç',
        legal: true,
      },
    };
    const info = queueMap[queue];
    return {
      summary: info
        ? pick(info.en, info.tr)
        : pick(`Queue SLA breached (${queue})`, `Kuyruk SLA süresi aşıldı (${queue})`),
      explanation: pick(
        `One or more items in the "${queue}" queue have been waiting longer than the configured ${info?.legal ? 'legal' : 'service-level'} limit (${det || 'overdue'}).`,
        `"${queue}" kuyruğundaki bir veya daha fazla iş, tanımlı ${info?.legal ? 'yasal' : 'hizmet seviyesi'} süresini aştı (${det || 'gecikmiş'}).`,
      ),
      steps: [
        pick(
          'Open the queue immediately and process the oldest overdue items first.',
          'İlgili kuyruğu hemen açın ve en eski gecikmiş kayıtları öncelikli olarak sonuçlandırın.',
        ),
        ...(info?.legal
          ? [
              pick(
                'This is a statutory deadline (KVKK / VUK). Notify the responsible manager if it cannot be cleared today.',
                'Bu süre yasal bir yükümlülüktür (KVKK / VUK). Bugün kapatılamayacaksa ilgili yöneticiye bilgi verin.',
              ),
            ]
          : [
              pick(
                'If workload has permanently increased, review SLA thresholds in Settings or assign additional reviewers.',
                'İş yükü kalıcı olarak arttıysa Ayarlar’dan SLA eşiklerini gözden geçirin veya ek incelemeci atayın.',
              ),
            ]),
      ],
      ...(info ? { action: { label: pick(info.actionEn, info.actionTr), href: info.href } } : {}),
    };
  }

  if (ev === 'privacy.breach_deadline' || ev.includes('breach')) {
    return {
      summary: pick(
        'KVKK 72-hour data breach notification deadline approaching',
        'KVKK 72 saatlik veri ihlali bildirim süresi yaklaşıyor',
      ),
      explanation: pick(
        `An open data breach record has not yet been reported to the Personal Data Protection Board (${det || 'deadline near'}).`,
        `Açık bir veri ihlali kaydı henüz Kişisel Verileri Koruma Kurulu’na bildirilmedi (${det || 'süre yaklaşıyor'}).`,
      ),
      steps: [
        pick(
          'Open Data Breaches immediately, review the incident scope, and submit the KVKK Board notification.',
          'Veri İhlalleri sayfasını hemen açın, olay kapsamını doğrulayın ve KVK Kurulu bildirimini yapın.',
        ),
        pick(
          'Record the Board notification date and reference number in Emanet Merkez once submitted.',
          'Bildirim yapıldıktan sonra Kurul bildirim tarihini ve referans numarasını Emanet Merkez’e kaydedin.',
        ),
      ],
      action: {
        label: pick('Open Data Breaches', 'Veri ihlallerini aç'),
        href: '/privacy/breaches',
      },
    };
  }

  if (ev === 'webhook.disabled' || ev.startsWith('webhook.')) {
    return {
      summary: pick(
        'Partner webhook failed repeatedly and was disabled',
        'Kurum webhook adresi art arda başarısız oldu ve kapatıldı',
      ),
      explanation: pick(
        `Delivery to a partner webhook endpoint (${det || 'partner endpoint'}) failed consecutively and was automatically paused to prevent queue buildup.`,
        `Bir kurumun webhook adresine (${det || 'kurum uç noktası'}) yapılan gönderimler art arda başarısız oldu ve kuyruk birikmesini önlemek için otomatik durduruldu.`,
      ),
      steps: [
        pick(
          'Confirm the partner received the automatic "Webhook disabled" email.',
          'Kuruma otomatik "Webhook kapatıldı" e-postasının ulaştığını doğrulayın.',
        ),
        pick(
          'Advise the partner to check their HTTPS endpoint (TLS certificate, 2xx status within timeout) and re-enable it in Emanet Kurumsal.',
          'Kurumdan HTTPS uç noktasını (TLS sertifikası, süre içinde 2xx yanıtı) kontrol edip Emanet Kurumsal’dan yeniden açmasını isteyin.',
        ),
        pick(
          'Remind them that missed events remain available via GET /api/v1/events.',
          'Kaçırılan olayların GET /api/v1/events üzerinden alınabileceğini hatırlatın.',
        ),
      ],
      action: {
        label: pick('Open Partners', 'Kurumları aç'),
        href: '/partners',
      },
    };
  }

  if (ev.startsWith('cron.')) {
    const job = event.slice('cron.'.length);
    return {
      summary: pick(
        `Scheduled background job failed (${job})`,
        `Zamanlanmış arka plan görevi başarısız oldu (${job})`,
      ),
      explanation: pick(
        `The scheduled cron task "${job}" threw an error during execution${det ? `: ${det}` : ''}. Dependent periodic tasks (reminders, seals, or cleanups) may be delayed until the next successful run.`,
        `"${job}" zamanlanmış görevi çalışırken hata verdi${det ? `: ${det}` : ''}. İlgili periyodik işlemler (hatırlatmalar, mühürler veya temizlik) bir sonraki başarılı çalışmaya kadar gecikebilir.`,
      ),
      steps: [
        pick(
          `Check the Jobs table above to see if "${job}" has recovered on a later run.`,
          `Yukarıdaki Görevler tablosundan "${job}" görevinin sonraki çalışmada düzelip düzelmediğini kontrol edin.`,
        ),
        pick(
          `Inspect Cloudflare Workers Logs for emanet-core with event="cron.${job}" to view the full stack trace.`,
          `Tam hata yığınını görmek için Cloudflare Workers Logs içinde emanet-core için event="cron.${job}" filtresini kullanın.`,
        ),
        pick(
          'Verify D1 database health, R2 bucket access, and Email Sending bindings if the failure repeats.',
          'Hata tekrarlıyorsa D1 veritabanı sağlığını, R2 erişimini ve E-posta Gönderim bağlantılarını kontrol edin.',
        ),
      ],
    };
  }

  if (ev.includes('seal') || ev.includes('audit')) {
    return {
      summary: pick('Audit log seal verification issue', 'Denetim kaydı mühür doğrulama sorunu'),
      explanation: pick(
        `The daily audit log hash chain or R2 anchor check reported an anomaly (${det || event}).`,
        `Günlük denetim kaydı özet zinciri veya R2 mühür kopyası kontrolü bir uyuşmazlık bildirdi (${det || event}).`,
      ),
      steps: [
        pick(
          'Do NOT modify or delete any rows in D1 or R2 until investigation completes.',
          'İnceleme tamamlanana kadar D1 veya R2 üzerindeki hiçbir kaydı değiştirmeyin veya silmeyin.',
        ),
        pick(
          'Compare the weekly audit seal email hash with the Audit log seal panel below.',
          'Haftalık denetim mührü e-postasındaki özeti aşağıdaki Denetim kaydı mührü bölümüyle karşılaştırın.',
        ),
        pick(
          'Escalate immediately to the 2earl system owner.',
          'Durumu vakit kaybetmeden 2earl sistem sahibine iletin.',
        ),
      ],
      action: {
        label: pick('Open Audit Log', 'Denetim kaydını aç'),
        href: '/audit',
      },
    };
  }

  if (ev.includes('mail') || /E_RECIPIENT_SUPPRESSED|bounce/i.test(det)) {
    return {
      summary: pick('Email delivery failure', 'E-posta gönderim hatası'),
      explanation: pick(
        `An outbound email could not be accepted by the mail provider (${det || event}).`,
        `Giden bir e-posta, posta sağlayıcısı tarafından kabul edilmedi (${det || event}).`,
      ),
      steps: [
        pick(
          'Check the "Email that couldn’t be sent" section below for suppressed or bouncing addresses.',
          'Aşağıdaki "Gönderilemeyen e-postalar" bölümünden engellenen veya geri dönen adresleri kontrol edin.',
        ),
        pick(
          'Confirm the recipient email address with the user and remove valid addresses from Cloudflare Email Sending → Suppressions.',
          'Alıcı e-posta adresini kullanıcıyla doğrulayın; geçerli adresleri Cloudflare Email Sending → Suppressions listesinden kaldırın.',
        ),
      ],
    };
  }

  return {
    summary: pick(
      `Operational ${event} reported by ${source}`,
      `${source} kaynağından "${event}" olayı bildirildi`,
    ),
    explanation: det
      ? pick(
          `The "${source}" worker recorded "${event}" with detail: ${det}.`,
          `"${source}" servisi "${event}" olayını şu ayrıntıyla kaydetti: ${det}.`,
        )
      : pick(
          `The "${source}" worker recorded "${event}" without additional detail text (personal data is intentionally stripped from ops logs).`,
          `"${source}" servisi "${event}" olayını ek metin olmadan kaydetti (kişisel veriler güvenlik gereği operasyon kayıtlarından çıkarılır).`,
        ),
    steps: [
      pick(
        `Open Cloudflare Dashboard → Workers & Pages → Observability and search for source="${source}" event="${event}".`,
        `Cloudflare Paneli → Workers & Pages → Observability bölümünde source="${source}" event="${event}" araması yapın.`,
      ),
      pick(
        'Check whether the same event repeats over the next 15 minutes; isolated single occurrences may be transient network errors.',
        'Aynı olayın sonraki 15 dakika içinde tekrarlayıp tekrarlamadığını izleyin; tekil olaylar geçici ağ kesintisi olabilir.',
      ),
      pick(
        'If it persists, inspect recent commits and Worker bindings (D1, R2, Login service binding) for the affected service.',
        'Sorun devam ederse ilgili servisin son değişikliklerini ve Worker bağlantılarını (D1, R2, Login servis bağlantısı) kontrol edin.',
      ),
    ],
  };
}

/**
 * Returns mitigation guidance for a failing or stale scheduled job in `ops_heartbeats`.
 */
export function describeJobIssue(
  name: string,
  failing: boolean,
  stale: boolean,
  errorText: string | null,
): DiagnosticInfo {
  if (failing) {
    return {
      summary: pick(
        `Job "${name}" failed on its latest run`,
        `"${name}" görevi son çalışmasında hata verdi`,
      ),
      explanation: errorText
        ? pick(
            `Last recorded failure: ${errorText}. Scheduled maintenance or notifications handled by this job are paused until it succeeds.`,
            `Son kaydedilen hata: ${errorText}. Bu görevin yürüttüğü bakım veya bildirim işlemleri başarılı bir çalışmaya kadar duraklatılmış olabilir.`,
          )
        : pick(
            'The job exited with an error without a specific message. Inspect Workers Logs for the stack trace.',
            'Görev belirli bir hata mesajı olmadan sonlandı. Ayrıntılı hata yığını için Workers Logs kayıtlarını inceleyin.',
          ),
      steps: [
        pick(
          `Filter Cloudflare Workers Logs for emanet-core around the failure timestamp with job="${name}".`,
          `Cloudflare Workers Logs içinde emanet-core için hata zamanı civarında "${name}" görevini filtreleyin.`,
        ),
        pick(
          'Check if the Errors and warnings table below shows a matching cron.* event with more context.',
          'Aşağıdaki Hatalar ve uyarılar tablosunda eşleşen bir cron.* kaydı olup olmadığını kontrol edin.',
        ),
        pick(
          'Verify D1, R2, and Mailer bindings in Cloudflare if the failure repeats across multiple runs.',
          'Hata birden fazla çalışmada tekrarlıyorsa Cloudflare üzerinde D1, R2 ve Mailer bağlantılarını doğrulayın.',
        ),
      ],
    };
  }
  return {
    summary: pick(
      `Job "${name}" has not reported recently`,
      `"${name}" görevi uzun süredir rapor vermedi`,
    ),
    explanation: pick(
      'Cron jobs run every 5–10 minutes. Silence longer than 30 minutes means the Cloudflare Cron Trigger did not fire or the Worker timed out before recording its heartbeat.',
      'Zamanlanmış görevler her 5–10 dakikada bir çalışır. 30 dakikadan uzun sessizlik, Cloudflare Cron tetikleyicisinin çalışmadığını veya görevin kalp atışını kaydetmeden zaman aşımına uğradığını gösterir.',
    ),
    steps: [
      pick(
        'Open Cloudflare Dashboard → Workers & Pages → emanet-core → Settings → Triggers and confirm Cron Triggers are active.',
        'Cloudflare Paneli → Workers & Pages → emanet-core → Settings → Triggers bölümünde Cron tetikleyicilerinin etkin olduğunu doğrulayın.',
      ),
      pick(
        'Check Cloudflare Status (cloudflarestatus.com) and Workers Observability for cron invocation errors.',
        'Cron çağrı hataları için Cloudflare Status (cloudflarestatus.com) ve Workers Observability kayıtlarını kontrol edin.',
      ),
    ],
  };
}
