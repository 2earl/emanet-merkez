import { describe, expect, it } from 'vitest';
import { withLocale } from '../src/i18n';
import { describeJobIssue, describeOpsEvent } from '../src/system-diagnostics';
import { priceRulesEditor, systemPage } from '../src/pages';

const ctx = (locale: 'tr' | 'en') => ({
  locale,
  url: new URL('https://merkez.emanet.dev/system'),
});

describe('system diagnostics and mitigation suggestions', () => {
  it('explains uptime, SLA, cron, webhook, and breach events with actionable steps in Turkish and English', async () => {
    for (const locale of ['tr', 'en'] as const) {
      await withLocale(ctx(locale), async () => {
        const up = describeOpsEvent('uptime.saha', 'core', 'status 502');
        expect(up.summary).toContain('502');
        expect(up.steps.length).toBeGreaterThanOrEqual(2);

        const sla = describeOpsEvent('sla.privacy', 'core', 'overdue 2');
        expect(sla.action?.href).toBe('/privacy');
        expect(sla.steps.length).toBeGreaterThanOrEqual(2);

        const breach = describeOpsEvent('privacy.breach_deadline', 'core', '20 h left');
        expect(breach.action?.href).toBe('/privacy/breaches');

        const hook = describeOpsEvent('webhook.disabled', 'kurumsal', 'partner-hook');
        expect(hook.action?.href).toBe('/partners');

        const cron = describeOpsEvent('cron.alerts', 'core', 'D1_ERROR');
        expect(cron.explanation).toContain('D1_ERROR');

        const job = describeJobIssue('core.alerts', true, false, 'timeout');
        expect(job.explanation).toContain('timeout');
        expect(job.steps.length).toBeGreaterThanOrEqual(2);
        await Promise.resolve();
      });
    }
  });

  it('renders diagnostic drawers and Cloudflare filter queries on /system', async () => {
    const html = await withLocale(ctx('tr'), () =>
      Promise.resolve(
        systemPage(
          { signedIn: true, role: 'admin', current: 'system' },
          {
            events: [
              {
                id: 'ev-1',
                at: 1_760_000_000,
                source: 'core',
                level: 'error',
                event: 'uptime.kurumsal',
                detail: 'status 502',
              },
            ],
            heartbeats: [
              {
                name: 'core.alerts',
                ok_at: 1_759_990_000,
                failed_at: 1_760_000_000,
                error: 'D1_TIMEOUT',
              },
            ],
            last_day: [{ source: 'core', level: 'error', n: 1 }],
            queues: {
              oldest_review_at: null,
              files_due: 0,
              requests_open: 0,
              requests_overdue: 0,
              agents_waiting: 0,
            },
          },
          1_760_000_100,
        ),
      ),
    );
    expect(html).toContain('Hata detayı ve çözüm önerileri');
    expect(html).toContain('Önerilen çözüm adımları');
    expect(html).toContain('status 502');
    expect(html).toContain('D1_TIMEOUT');
    expect(html).toContain('source:&quot;core&quot; event:&quot;uptime.kurumsal&quot;');
  });
});

describe('price rules visual builder markup', () => {
  it('renders structured rule editor container and synced semicolon textarea', async () => {
    const html = await withLocale(ctx('tr'), () =>
      Promise.resolve(priceRulesEditor('BMW;*;2020;;25000')),
    );
    expect(html).toContain('data-price-rules');
    expect(html).toContain('Özel ücret kuralları (isteğe bağlı)');
    expect(html).toContain('Kural ekle');
    expect(html).toContain('BMW;*;2020;;25000');
  });
});
