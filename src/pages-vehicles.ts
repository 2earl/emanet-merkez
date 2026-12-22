/**
 * Vehicles: one physical vehicle with every creditor's case on it. Only staff see cases side by
 * side; a partner never learns about another's (DESIGN §4.3). Looking a vehicle up is recorded
 * in the core's audit log, as on the Privacy page.
 */
import type { VehicleDetail, VehicleRow, VehicleState } from './core';
import { card, facts, pageHead, split, stat, stats, tabs } from './dash';
import { icon, scene } from './icons';
import {
  L,
  attr,
  confirmFirst,
  copyBtn,
  crumbs,
  data,
  day,
  error,
  esc,
  layout,
  lira,
  moment,
  notice,
  plate,
  type Nav,
} from './pages';

const CASE_STATUS: Record<VehicleDetail['cases'][number]['status'], [string, string]> = {
  pending_identity: ['Waiting for staff', 'Ekip bekleniyor'],
  active: ['With agents', 'Görevlilerde'],
  delivered: ['Delivered', 'Teslim edildi'],
  withdrawn: ['Closed', 'Kapatıldı'],
  expired: ['Expired', 'Süresi doldu'],
};

const REVIEW_NAME: Record<string, [string, string]> = {
  missing_vin: ['No chassis number', 'Şasi numarası yok'],
  plate_conflict: ['Plate conflict', 'Plaka çakışması'],
  in_custody: ['Already in custody', 'Zaten yediemin otoparkında'],
};

const CLAIM_END: Record<string, [string, string]> = {
  delivered: ['Delivered', 'Teslim edildi'],
  expired: ['Time ran out', 'Süre doldu'],
  released: ['Given up', 'Bırakıldı'],
  revoked: ['Ended by Emanet', 'Emanet sonlandırdı'],
  rejected: ['Delivery not accepted', 'Teslim kabul edilmedi'],
};

const PAYOUT_NAME: Record<string, [string, string]> = {
  awaiting_receipt: ['Waiting for payment', 'Ödeme bekleniyor'],
  ready: ['Ready to order', 'Talimata hazır'],
  approved: ['To send', 'Gönderilecek'],
  sent: ['Sent', 'Gönderildi'],
  cancelled: ['Cancelled', 'İptal'],
};

const t = (pair: [string, string]) => esc(L(...pair));

/** Where the vehicle is in its life, in one word with a colour. */
function where(v: VehicleRow): string {
  if (v.custody_since !== null) {
    return `<span class="status delivered">${esc(L('In custody', 'Yediemin otoparkında'))}</span>`;
  }
  if (v.claimed)
    return `<span class="status in_progress">${esc(L('Claimed', 'Üstlenildi'))}</span>`;
  if (v.open_cases > 0)
    return `<span class="status active">${esc(L('With agents', 'Görevlilerde'))}</span>`;
  if (v.waiting_cases > 0) {
    return `<span class="status pending_identity">${esc(L('Waiting for staff', 'Ekip bekleniyor'))}</span>`;
  }
  return `<span class="status expired">${esc(L('No open case', 'Açık dosya yok'))}</span>`;
}

const STATE_TAB: Record<VehicleState, [string, string]> = {
  custody: ['In custody', 'Yediemin otoparkında'],
  waiting: ['Waiting for staff', 'Ekip bekleniyor'],
  agents: ['With agents', 'Görevlilerde'],
};

export function vehicleList(
  nav: Nav,
  q: string,
  rows: VehicleRow[],
  state: VehicleState | null = null,
  counts: Record<VehicleState, number> | null = null,
): string {
  const table =
    rows.length === 0
      ? `<div class="panel empty">${scene('road')}<p>${esc(
          q
            ? L(
                'No vehicle with this plate or chassis number. Plates are matched whole: 34ABC123, 34 abc 123.',
                'Bu plaka ya da şasi numarasıyla araç yok. Plaka tam olarak aranır: 34ABC123, 34 abc 123.',
              )
            : L('No vehicles yet.', 'Henüz araç yok.'),
        )}</p></div>`
      : `<div class="table-wrap"><table><thead><tr><th>${esc(L('Plate', 'Plaka'))}</th><th>${esc(L('Vehicle', 'Araç'))}</th><th>${esc(L('State', 'Durum'))}</th><th class="num">${esc(L('Cases', 'Dosya'))}</th><th>${esc(L('Last change', 'Son değişiklik'))}</th></tr></thead><tbody>${rows
          .map(
            (v) => `<tr>
              <td><a href="/vehicles/${attr(v.id)}">${plate(v.plate)}</a></td>
              <td>${data(`${v.make} ${v.model}${v.year ? ` ${String(v.year)}` : ''}`)}${v.vin ? `<br><code class="hint" translate="no">${esc(v.vin)}</code>` : ''}</td>
              <td>${where(v)}</td>
              <td class="num" translate="no">${String(v.open_cases + v.waiting_cases)}</td>
              <td>${moment(v.last_change)}</td>
            </tr>`,
          )
          .join('')}</tbody></table></div>`;
  // The tabs count every vehicle in that state; the rows show the latest 100 of it.
  const stateTabs = tabs(esc(L('Vehicles by state', 'Duruma göre araçlar')), [
    {
      href: '/vehicles',
      label: esc(L('Changed most recently', 'Son değişenler')),
      current: state === null,
    },
    ...(Object.keys(STATE_TAB) as VehicleState[]).map((k) => ({
      href: `/vehicles?state=${k}`,
      label: esc(L(...STATE_TAB[k])),
      ...(counts ? { count: counts[k] } : {}),
      current: state === k,
    })),
  ]);
  return layout(
    L('Vehicles', 'Araçlar'),
    { ...nav, current: 'vehicles' },
    `<div translate="no">${pageHead({
      title: esc(L('Vehicles', 'Araçlar')),
      lede: esc(
        L(
          'One row per vehicle, with every creditor’s case on it. Only staff see them side by side. Looking a plate up is recorded.',
          'Her araç bir satır; üzerindeki her alacaklının dosyasıyla. Bunları yan yana yalnızca ekip görür. Plaka sorgusu kaydedilir.',
        ),
      ),
    })}
    ${
      counts && !q
        ? stats([
            stat({
              label: esc(L(...STATE_TAB.custody)),
              value: String(counts.custody),
              tone: counts.custody > 0 ? 'good' : 'quiet',
              href: '/vehicles?state=custody',
              icon: icon('lock'),
            }),
            stat({
              label: esc(L(...STATE_TAB.waiting)),
              value: String(counts.waiting),
              tone: counts.waiting > 0 ? 'wait' : 'quiet',
              href: '/vehicles?state=waiting',
              icon: icon('clock'),
            }),
            stat({
              label: esc(L(...STATE_TAB.agents)),
              value: String(counts.agents),
              tone: counts.agents > 0 ? 'info' : 'quiet',
              href: '/vehicles?state=agents',
              icon: icon('car'),
            }),
          ])
        : ''
    }
    ${card({
      title: esc(
        q
          ? L('Found', 'Bulunanlar')
          : state
            ? L(...STATE_TAB[state])
            : L('Changed most recently', 'Son değişenler'),
      ),
      count: String(rows.length),
      tools: `<form method="get" action="/vehicles" class="inline" role="search"><label><span class="visually-hidden">${esc(L('Plate or chassis number', 'Plaka ya da şasi numarası'))}</span><input name="q" value="${attr(q)}" placeholder="${attr(L('Plate or chassis number', 'Plaka ya da şasi numarası'))}" maxlength="40" autocomplete="off"></label><button class="secondary" type="submit">${icon('search')}<span>${esc(L('Find', 'Bul'))}</span></button>${q ? `<a class="button secondary" href="/vehicles">${esc(L('Clear', 'Temizle'))}</a>` : ''}</form>`,
      flush: true,
      body: `${q ? '' : stateTabs}${table}`,
    })}</div>`,
  );
}

export function vehicleDetail(
  nav: Nav,
  d: VehicleDetail,
  canRelease: boolean,
  fresh: boolean,
  noticeText: string | null,
  errorText: string | null,
): string {
  const v = d.vehicle;
  const cases =
    d.cases.length === 0
      ? `<p class="panel">${esc(L('No cases.', 'Dosya yok.'))}</p>`
      : `<div class="table-wrap"><table><thead><tr><th>${esc(L('Partner', 'Kurum'))}</th><th>${esc(L('Their reference', 'Kurumun numarası'))}</th><th>${esc(L('State', 'Durum'))}</th><th class="num">${esc(L('Fee', 'Ücret'))}</th><th>${esc(L('Added', 'Eklendi'))}</th><th>${esc(L('Closed', 'Kapandı'))}</th></tr></thead><tbody>${d.cases
          .map((c) => {
            const review = c.review_id
              ? `<br><a href="/reviews/${attr(c.review_id)}">${t(REVIEW_NAME[c.review_kind ?? ''] ?? ['Review', 'İnceleme'])}</a>`
              : '';
            const closed =
              c.status === 'delivered'
                ? day(c.delivered_at)
                : c.closed_reason
                  ? `<span class="hint">${data(c.closed_reason)}</span>`
                  : c.status === 'active' || c.status === 'pending_identity'
                    ? c.standing === 1 || c.expires_at === null
                      ? `<span class="hint">${esc(L('No expiry (until the partner withdraws it)', 'Süresi dolmaz (kurum geri çekene kadar)'))}</span>`
                      : `<span class="hint">${esc(L('Confirmed until', 'Teyit süresi'))} ${day(c.expires_at)}</span>`
                    : '—';
            return `<tr>
              <td><a href="/partners/${attr(c.partner_id)}">${data(c.legal_name)}</a></td>
              <td>${data(c.external_ref)}</td>
              <td><span class="status ${c.status}">${t(CASE_STATUS[c.status])}</span>${review}</td>
              <td class="num">${lira(c.fee_kurus)}</td>
              <td>${day(c.created_at)}</td>
              <td>${closed}</td>
            </tr>`;
          })
          .join('')}</tbody></table></div>`;
  const claims =
    d.claims.length === 0
      ? `<p class="panel">${esc(L('No agent has claimed it.', 'Henüz hiçbir görevli üstlenmedi.'))}</p>`
      : `<div class="table-wrap"><table><thead><tr><th>${esc(L('Agent', 'Görevli'))}</th><th>${esc(L('Claimed', 'Üstlenildi'))}</th><th>${esc(L('Ended', 'Bitti'))}</th></tr></thead><tbody>${d.claims
          .map(
            (c) => `<tr>
              <td>${c.agent_name ? data(c.agent_name) : '—'}</td>
              <td>${moment(c.claimed_at)}</td>
              <td>${
                c.closed_at === null
                  ? `<span class="status in_progress">${esc(c.state === 'reporting' ? L('Seen, reporting', 'Görüldü, bildiriyor') : L('Searching', 'Arıyor'))}</span>${c.review_id ? ` <a href="/reviews/${attr(c.review_id)}">${esc(L('Delivery to review', 'İncelenecek teslim'))}</a>` : ''}`
                  : `${moment(c.closed_at)} · ${t(CLAIM_END[c.close_reason ?? ''] ?? [c.close_reason ?? '—', c.close_reason ?? '—'])}`
              }</td>
            </tr>`,
          )
          .join('')}</tbody></table></div>`;
  const payouts =
    d.payouts.length === 0
      ? ''
      : card({
          title: esc(L('Agent payouts', 'Görevli ödemeleri')),
          flush: true,
          body: `<div class="table-wrap"><table><tbody>${d.payouts
            .map(
              (p) =>
                `<tr><td>${day(p.created_at)}</td><td class="num">${lira(p.gross_kurus)}</td><td><a href="/money#payouts"><span class="status ${p.status}">${t(PAYOUT_NAME[p.status] ?? [p.status, p.status])}</span></a></td></tr>`,
            )
            .join('')}</tbody></table></div>`,
        });
  const release =
    v.custody_since === null
      ? ''
      : !canRelease
        ? `<p class="hint">${esc(L('An owner or admin records when it leaves the car park.', 'Otoparktan çıktığını sahip ya da yönetici kaydeder.'))}</p>`
        : !fresh
          ? confirmFirst(`/vehicles/${v.id}`)
          : `<form method="post" action="/vehicles/${attr(v.id)}/release" class="stack">
              <label>${esc(L('It has left the car park. How do you know?', 'Otoparktan çıktı. Nereden biliyorsunuz?'))} <input name="reason" required maxlength="200"></label>
              <p class="hint">${esc(L('Every case waiting for this vehicle goes to agents, and it is on their lists again while a case is open.', 'Bu aracı bekleyen her dosya görevlilere gider; açık dosya oldukça araç yeniden listelerinde olur.'))}</p>
              <div><button class="secondary" type="submit">${esc(L('Record that it left custody', 'Otoparktan çıktığını kaydet'))}</button></div>
            </form>`;
  const aside = card({
    title: esc(L('The vehicle', 'Araç')),
    body: `${facts([
      [esc(L('State', 'Durum')), where(v)],
      [esc(L('In custody since', 'Otoparkta, şu tarihten beri')), day(v.custody_since)],
      [
        esc(L('Chassis number (VIN)', 'Şasi numarası')),
        v.vin ? `<code translate="no">${esc(v.vin)}</code>${copyBtn(v.vin)}` : '—',
      ],
      [esc(L('Colour', 'Renk')), v.colour ? data(v.colour) : '—'],
      [
        esc(L('Plates', 'Plakalar')),
        d.plates
          .map(
            (p) =>
              `${plate(p.plate)}${copyBtn(p.plate)}${p.valid_to ? ` <span class="hint">${esc(L('until', 'şu tarihe kadar'))} ${day(p.valid_to)}</span>` : ''}`,
          )
          .join('<br>') || '—',
      ],
    ])}${release}`,
  });
  return layout(
    v.plate ?? L('Vehicle', 'Araç'),
    { ...nav, current: 'vehicles' },
    `<div translate="no">${notice(noticeText)}${pageHead({
      above: crumbs([`<a href="/vehicles">${esc(L('Vehicles', 'Araçlar'))}</a>`, plate(v.plate)]),
      title: `${plate(v.plate, 'large')} ${data(`${v.make} ${v.model}${v.year ? ` ${String(v.year)}` : ''}`)}`,
      lede: esc(
        L(
          'Every creditor with an active case is billed when it is delivered; the agent is paid once.',
          'Teslimde etkin dosyası olan her alacaklı faturalanır; görevliye bir kez ödenir.',
        ),
      ),
    })}
    ${error(errorText)}
    ${split(
      `${card({ title: esc(L('Cases', 'Dosyalar')), count: String(d.cases.length), flush: true, body: cases })}
       ${card({ title: esc(L('Claims by agents', 'Görevli üstlenmeleri')), flush: true, body: claims })}
       ${payouts}`,
      aside,
      true,
    )}</div>`,
  );
}
