import { card, pageHead, split, stat, stats, tabs, wrapTables } from './dash';
import type {
  AgentRow,
  AuditRow,
  AuditSealCheck,
  MailFailure,
  Inventory,
  KycCheck,
  OpsOverview,
  UnmatchedPlace,
  PrivacyRequest,
  BalanceRow,
  EvidenceKind,
  FieldRow,
  InvoiceRow,
  PartnerRow,
  PayoutRow,
  PriceList,
  ReviewDetail,
  ReviewItem,
  MerkezRole,
  UninvoicedRow,
  PayoutChangeRow,
} from './core';
import { icon, scene, type IconName } from './icons';
import { DOCUMENT_KIND, TAX_CLASS } from './tax-labels';
import { currentLocale, languageSwitcher } from './i18n';
import { dateText, dateTimeText, isoTurkey } from './dates';
import { DELIVERY_CHECKS, type Queue, type QueueKey } from './core';
import { turnLabel } from './pages-journey';
import { payoutChangePanel } from './pages-requests';
import { describeJobIssue, describeOpsEvent, type DiagnosticInfo } from './system-diagnostics';

/**
 * Server-rendered pages. Every dynamic value goes through `esc`, and data (names, plates, amounts)
 * is marked translate="no" so the language engine leaves it alone. No scripts (CSP).
 */

export function esc(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Text written in both languages where it is used (prose, explanations, the handbook), instead of
 * through the sentence catalogue. Whatever shows it marks it translate="no".
 */
export const L = (en: string, tr: string) => (currentLocale() === 'tr' ? tr : en);
/** The same, as an element the translator leaves alone. */
export const both = (en: string, tr: string) => `<span translate="no">${esc(L(en, tr))}</span>`;

export const data = (value: string) => `<span translate="no">${esc(value)}</span>`;
export const attr = (value: string) => esc(value);

/** One-click copy button (handled by public/app.js); works inside or outside translate="no". */
export const copyBtn = (value: string) =>
  `<button type="button" class="secondary copy-btn" data-copy="${attr(value)}" translate="no">${esc(L('Copy', 'Kopyala'))}</button>`;

const MARK =
  '<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">' +
  '<path fill="#F15A24" d="M0 0 50 50V100L0 50Z"/>' +
  '<path fill="#F7931E" d="M100 0 50 50V100L100 50Z"/>' +
  '<path fill="#ED1C24" d="M0 50 50 100H15A15 15 0 0 1 0 85Z"/>' +
  '<path fill="#FBB03B" d="M100 50V85A15 15 0 0 1 85 100H50Z"/>' +
  // Emanet: the 2earl hands holding something entrusted to them.
  '<path fill="#ED1C24" d="M50 7 66 23 50 39 34 23Z"/>' +
  '</svg>';

export type Section =
  | 'home'
  | 'reviews'
  | 'onboarding'
  | 'support'
  | 'partners'
  | 'vehicles'
  | 'agents'
  | 'money'
  | 'settings'
  | 'audit'
  | 'privacy'
  | 'system'
  | 'guide'
  | 'readiness';

export interface Nav {
  signedIn: boolean;
  role?: MerkezRole;
  current?: Section;
  /** Development mode is on until this time (Unix seconds). */
  dev?: number | null;
}

export function plate(value: string | null, size: '' | 'large' = ''): string {
  if (!value) return '—';
  const m = /^(\d{2})([A-Z]{1,3})(\d{2,4})$/.exec(value);
  const text = m ? `${m[1] ?? ''} ${m[2] ?? ''} ${m[3] ?? ''}` : value;
  return `<span class="plate${size ? ` ${size}` : ''}" translate="no"><span>${esc(text)}</span></span>`;
}

/** Turkish lira in the page's language: ₺10,000.00 in English, ₺10.000,00 in Turkish. */
export const lira = (kurus: number) =>
  `<span translate="no">₺${(kurus / 100).toLocaleString(currentLocale() === 'tr' ? 'tr-TR' : 'en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>`;

/** Lira as a form shows it for editing: 12500.00 */
export const liraInput = (kurus: number) => (kurus / 100).toFixed(2);

/** A date, and a date with its time, in Turkey's time and the page's language (src/dates.ts). */
export const day = (unix: number | null) =>
  unix === null
    ? '—'
    : `<time translate="no" datetime="${isoTurkey(unix)}">${dateText(unix)}</time>`;

export const moment = (unix: number | null) =>
  unix === null
    ? '—'
    : `<time translate="no" datetime="${isoTurkey(unix)}">${dateTimeText(unix)}</time>`;

const ROLE_LABEL: Record<MerkezRole, string> = {
  owner: 'Owner',
  admin: 'Admin',
  support: 'Support',
  team: 'Emanet team',
};

/** Shown on every staff page while development mode is on, so nobody forgets it is. */
function devBanner(until: number): string {
  const time = new Intl.DateTimeFormat(currentLocale() === 'tr' ? 'tr-TR' : 'en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Europe/Istanbul',
  }).format(new Date(until * 1000));
  return `<p class="dev-banner" role="status" translate="no">${icon('alert')}<span><strong>${esc(L('Development mode is on.', 'Geliştirme modu açık.'))}</strong> ${esc(L(`Sign-off and document checks are lifted, an inviter can approve their own company, and payouts need no second admin. It ends by itself at ${time} (Istanbul). Use test data only.`, `Onay ve belge kontrolleri kalktı; daveti gönderen kendi şirketini onaylayabilir, ödemelerde ikinci yönetici gerekmez. Saat ${time} (İstanbul) olunca kendiliğinden kapanır. Yalnızca deneme verisi kullanın.`))} <a href="/settings#g-dev">${esc(L('Switch off', 'Kapat'))}</a></span></p>`;
}

const SECTION_LABEL: Record<Section, string> = {
  home: 'Today',
  reviews: 'Reviews',
  onboarding: 'Onboarding',
  support: 'Support',
  partners: 'Partners',
  vehicles: 'Vehicles',
  agents: 'Agents',
  money: 'Money',
  settings: 'Settings',
  audit: 'Audit',
  privacy: 'Privacy',
  system: 'System',
  guide: 'Handbook',
  readiness: 'Readiness',
};

const SECTION_GROUP: Record<Section, string> = {
  home: 'Work',
  reviews: 'Work',
  onboarding: 'Work',
  support: 'Work',
  partners: 'Records',
  vehicles: 'Records',
  agents: 'Records',
  money: 'Records',
  settings: 'Control',
  audit: 'Control',
  privacy: 'Control',
  system: 'Control',
  readiness: 'Control',
  guide: 'Help',
};

/**
 * Every staff page (2earl dashboard layout): the sections in a rail on the left (a menu on a
 * phone), a top bar with where you are and the search, then the page.
 */
export function layout(title: string, nav: Nav, body: string): string {
  const link = (key: Section, href: string, glyph: IconName) =>
    `<a href="${href}"${nav.current === key ? ' aria-current="page"' : ''}>${icon(glyph)}<span>${SECTION_LABEL[key]}</span></a>`;
  const group = (label: string) => `<span class="group">${label}</span>`;
  const sections = nav.role
    ? `<nav aria-label="Sections">
        ${group('Work')}
        ${link('home', '/', 'today')}
        ${link('reviews', '/reviews', 'reviews')}
        ${link('onboarding', '/onboarding', 'onboarding')}
        ${link('support', '/support', 'mail')}
        ${group('Records')}
        ${link('partners', '/partners', 'partners')}
        ${link('vehicles', '/vehicles', 'car')}
        ${link('agents', '/agents', 'agents')}
        ${link('money', '/money', 'money')}
        ${group('Control')}
        ${link('settings', '/settings', 'settings')}
        ${link('audit', '/audit', 'audit')}
        ${link('privacy', '/privacy', 'privacy')}
        ${link('system', '/system', 'system')}
        ${link('readiness', '/readiness', 'scale')}
        ${group('Help')}
        ${link('guide', '/guide', 'guide')}
      </nav>`
    : '';
  const account = nav.signedIn
    ? `<div class="account">${nav.role ? `<span><span class="who-name">Emanet staff</span><span class="who-role">${ROLE_LABEL[nav.role]}</span></span>` : ''}
        <form method="post" action="/signout"><button class="link" type="submit">Sign out</button></form></div>`
    : // Signed out: one way to sign in per page. A page that offers it itself (the start page)
      // gets no second button in the rail; any other page keeps the rail's.
      body.includes('href="/signin"')
      ? ''
      : `<div class="account"><a class="button" href="/signin">Sign in</a></div>`;
  const where = nav.current
    ? `<p class="where"><span>${SECTION_GROUP[nav.current]}</span> / <strong>${SECTION_LABEL[nav.current]}</strong></p>`
    : '';
  const topbar = nav.role
    ? `<div class="topbar">${where}<div class="tools"><form class="search" method="get" action="/search" role="search"><label><span class="visually-hidden">Search</span>${icon('search')}<input name="q" type="search" minlength="2" placeholder="Search plates, agents, companies" autocomplete="off"></label></form></div></div>`
    : '';
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<meta name="color-scheme" content="light dark">
<meta name="theme-color" content="#f6f7f9" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#0d0e11" media="(prefers-color-scheme: dark)">
<title>${esc(title)} · Emanet Merkez</title>
<link rel="stylesheet" href="/app.css">
<script src="/app.js" defer></script>
<link rel="icon" href="/icon.svg" type="image/svg+xml">
</head>
<body class="shell${account ? '' : ' bare'}">
<a class="skip" href="#main">Skip to content</a>
<header class="rail">
  <a class="brand" href="/">${MARK}<span translate="no">Emanet Merkez</span></a>
  ${
    nav.role
      ? `<details class="menu"><summary>${icon('menu')}<span>Menu</span></summary></details><div class="menu-body">${sections}${account}</div>`
      : account
  }
</header>
<div class="frame">
${topbar}
<main id="main">
${nav.dev ? devBanner(nav.dev) : ''}
${wrapTables(body)}
</main>
<footer>
  <span>Emanet staff only. Every change is recorded with your name. Times are Turkey time.</span>
  <span><a href="https://emanet.dev/gizlilik">Privacy notice</a> · <a href="https://emanet.dev/kullanim-sartlari">Terms of use</a></span>
  ${languageSwitcher()}
</footer>
</div>
</body>
</html>`;
}

export const notice = (text: string | null) => (text ? `<p class="notice">${esc(text)}</p>` : '');
export const error = (text: string | null) =>
  text ? `<p class="error" role="alert">${esc(text)}</p>` : '';

/** Shown in place of forms that need a second factor from the last 15 minutes. */
export function confirmFirst(returnTo: string): string {
  return `<p class="panel">To change money or rules, confirm it’s you first. <a class="button secondary" href="/signin?second_factor=1&amp;return=${encodeURIComponent(returnTo)}">Confirm it’s you</a></p>`;
}

/**
 * The breadcrumb (2earl design system): parents as links, then this page. Each item is HTML
 * already made safe by the caller. On a phone only the direct parent shows, as one step back.
 */
export function crumbs(items: string[]): string {
  const last = items.length - 1;
  return `<nav class="crumbs" aria-label="Breadcrumb"><ol>${items
    .map((item, i) =>
      i === last
        ? `<li><span aria-current="page">${item}</span></li>`
        : `<li${i === last - 1 ? ' class="back-to"' : ''}>${item}</li>`,
    )
    .join('')}</ol></nav>`;
}

export function problem(nav: Nav, title: string, text: string): string {
  return layout(
    title,
    nav,
    `<h1>${esc(title)}</h1><p class="lede">${esc(text)}</p><p><a href="/">Back to the start</a></p>`,
  );
}

export function home(): string {
  return layout(
    'Staff console',
    { signedIn: false },
    `<section class="auth-gate auth-center">
      <div class="auth-card auth-card-staff">
        <div class="auth-staff-head">
          <span class="auth-emblem">${icon('privacy')}</span>
          <p class="auth-eyebrow">Emanet staff · Internal console</p>
          <h1>Emanet Merkez</h1>
          <p class="lede">The staff console for Emanet: partners, agents, reviews, invoices and payouts. Sign in with your account and its second factor.</p>
        </div>
        <ul class="auth-scope" aria-label="Console areas">
          <li>${icon('partners')}<span>Partners and onboarding</span></li>
          <li>${icon('agents')}<span>Field agents and KYC</span></li>
          <li>${icon('reviews')}<span>Delivery reviews</span></li>
          <li>${icon('money')}<span>Invoices and payouts</span></li>
        </ul>
        <a class="button auth-cta" href="/signin"><span>Sign in</span>${icon('arrow')}</a>
        <p class="auth-trust">${icon('lock')}<span>Second factor required · Every view and action is recorded in the audit log.</span></p>
      </div>
      <p class="auth-outside">Looking for the public site? <a href="https://emanet.dev">emanet.dev</a></p>
    </section>`,
  );
}

// ---- Today ----------------------------------------------------------------------------------------

export interface Today {
  reviews: Record<ReviewItem['kind'], number>;
  uninvoiced: UninvoicedRow[];
  payoutsReady: number;
  payoutsApproved: number;
  agentsWaiting: number;
  onboardingsSigned: number;
  /** Support messages waiting for staff. */
  supportWaiting?: number;
  requestsWaiting?: number;
}

const REVIEW_LABEL: Record<ReviewItem['kind'], string> = {
  delivery: 'Deliveries to confirm',
  missing_vin: 'Vehicles without a chassis number',
  plate_conflict: 'Plates on another vehicle',
  in_custody: 'Cases for vehicles already in custody',
};

const REVIEW_KIND: Record<ReviewItem['kind'], string> = {
  delivery: 'Delivery',
  missing_vin: 'No chassis number',
  plate_conflict: 'Plate conflict',
  in_custody: 'Already in custody',
};

/** Turkish law wants an invoice within seven days of the service (VUK 231/5). */
const INVOICE_DAYS = 7;

const QUEUE_TEXT: Record<QueueKey, { en: string; tr: string; href: string; icon: IconName }> = {
  delivery: {
    en: 'Deliveries to review',
    tr: 'İncelenecek teslimler',
    href: '/reviews?kind=delivery',
    icon: 'camera',
  },
  identity: {
    en: 'Vehicle-identity questions',
    tr: 'Araç kimliği soruları',
    href: '/reviews',
    icon: 'car',
  },
  agents: {
    en: 'Agent applications',
    tr: 'Görevli başvuruları',
    href: '/agents?status=kyc_pending',
    icon: 'agents',
  },
  onboarding: {
    en: 'Companies to approve',
    tr: 'Onay bekleyen kurumlar',
    href: '/onboarding?status=signed',
    icon: 'onboarding',
  },
  privacy: {
    en: 'Data subjects’ requests',
    tr: 'İlgili kişi başvuruları',
    href: '/privacy#requests',
    icon: 'privacy',
  },
  invoicing: {
    en: 'Deliveries to invoice',
    tr: 'Faturalanacak teslimler',
    href: '/money',
    icon: 'invoice',
  },
};

/** A length of time in the reader's words: 5 hours, 3 days. */
export function lasting(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  if (s < 3600) return `${String(Math.max(1, Math.round(s / 60)))} ${L('min', 'dk')}`;
  if (s < 48 * 3600) return `${String(Math.round(s / 3600))} ${L('hours', 'saat')}`;
  return `${String(Math.round(s / 86_400))} ${L('days', 'gün')}`;
}

/** The queues against their service levels: what waits, how long, and what is late. */
export function queueCards(queues: Queue[], now: number): string {
  const cards = queues
    .map((q) => {
      const text = QUEUE_TEXT[q.key];
      const state = q.overdue > 0 ? 'late' : q.due_soon > 0 ? 'soon' : q.open > 0 ? 'ok' : 'clear';
      const waited = q.oldest_at === null ? 0 : now - q.oldest_at;
      const used =
        q.oldest_at === null ? 0 : Math.min(100, Math.round((waited / q.limit_seconds) * 100));
      const line =
        q.open === 0
          ? L('Nothing waiting', 'Bekleyen yok')
          : q.overdue > 0
            ? L(`${String(q.overdue)} overdue`, `${String(q.overdue)} gecikmiş`)
            : q.due_soon > 0
              ? L(`${String(q.due_soon)} due soon`, `${String(q.due_soon)} yaklaşıyor`)
              : L('On time', 'Zamanında');
      const oldest =
        q.oldest_at === null
          ? ''
          : `<span class="queue-age">${esc(L(`Oldest waits ${lasting(waited)} of ${lasting(q.limit_seconds)}`, `En eski ${lasting(waited)} bekliyor; süre ${lasting(q.limit_seconds)}`))}</span>`;
      return `<a class="queue ${state}" href="${text.href}">
        <span class="queue-icon">${icon(text.icon)}</span>
        <strong>${String(q.open)}</strong>
        <span class="queue-name">${esc(L(text.en, text.tr))}</span>
        <span class="queue-state">${esc(line)}</span>
        <progress class="meter-bar" value="${String(used)}" max="100" aria-hidden="true"></progress><span class="visually-hidden">${esc(L(`${String(used)} percent of the time used`, `Sürenin yüzde ${String(used)} kadarı doldu`))}</span>
        ${oldest}
      </a>`;
    })
    .join('');
  return `<div class="queues" translate="no">${cards}</div>`;
}

export function today(
  nav: Nav,
  t: Today,
  now: number,
  queues: Queue[] = [],
  /** Whether the lawyer's and accountant's sign-offs are in; null when unknown. */
  ready: boolean | null = null,
  /** More to do, drawn elsewhere: answers from agents (src/pages-requests.ts). */
  extra = '',
): string {
  // What has work in it comes first; empty rows stay, dimmed, so the list is familiar.
  const row = (href: string, count: number, label: string, glyph: IconName) => ({
    count,
    html: `<li${count === 0 ? ' class="is-quiet"' : ''}><a class="row-link" href="${href}"><span class="row-icon">${icon(glyph)}</span><span class="row-text"><strong>${label}</strong></span><span class="row-end"><span class="num" translate="no">${String(count)}</span></span></a></li>`,
  });
  const late = t.uninvoiced.filter((u) => now - u.oldest_delivery > (INVOICE_DAYS - 2) * 86_400);
  const overdue = queues.reduce((sum, q) => sum + q.overdue, 0);
  const reviews =
    t.reviews.delivery + t.reviews.missing_vin + t.reviews.plate_conflict + t.reviews.in_custody;
  const support = t.supportWaiting ?? 0;
  const toInvoice = t.uninvoiced.reduce((sum, u) => sum + u.cases, 0);
  const summary =
    queues.length === 0
      ? undefined
      : overdue > 0
        ? `<span translate="no">${esc(L(overdue === 1 ? 'One item is past its deadline. Take it first.' : `${String(overdue)} items are past their deadline. Take those first.`, `${String(overdue)} iş süresini aştı. Önce ${overdue === 1 ? 'onu' : 'onları'} alın.`))}</span>`
        : `<span translate="no">${esc(L('Everything is within its deadline.', 'Her şey süresi içinde.'))}</span>`;
  const rows = [
    row('/reviews?kind=delivery', t.reviews.delivery, REVIEW_LABEL.delivery, 'camera'),
    row('/reviews?kind=missing_vin', t.reviews.missing_vin, REVIEW_LABEL.missing_vin, 'car'),
    row(
      '/reviews?kind=plate_conflict',
      t.reviews.plate_conflict,
      REVIEW_LABEL.plate_conflict,
      'alert',
    ),
    row('/reviews?kind=in_custody', t.reviews.in_custody, REVIEW_LABEL.in_custody, 'lock'),
    row('/support?status=open', support, 'Support messages to answer', 'mail'),
    row('/onboarding?status=signed', t.onboardingsSigned, 'Companies to approve', 'onboarding'),
    row(
      '/onboarding/requests',
      t.requestsWaiting ?? 0,
      'Invitation requests to answer',
      'onboarding',
    ),
    row('/agents?turn=staff', t.agentsWaiting, 'Applications waiting for you', 'agents'),
    row('/money#payouts', t.payoutsReady, 'Payouts to order', 'wallet'),
    row('/money#payouts', t.payoutsApproved, 'Payouts to send', 'money'),
  ];
  const busy = rows.filter((x) => x.count > 0);
  const idle = rows.filter((x) => x.count === 0);
  const todo = card({
    title: esc('To do'),
    ...(busy.length > 0 ? { count: String(busy.length) } : {}),
    flush: true,
    body: `${busy.length === 0 ? '<p class="panel">Nothing to do here. Every list is empty.</p>' : ''}<ul class="rows">${[...busy, ...idle].map((x) => x.html).join('')}</ul>`,
  });
  const invoicing = card({
    title: esc('To invoice'),
    flush: true,
    tools: `<a class="button secondary" href="/money">${esc('Open Money')}</a>`,
    body:
      t.uninvoiced.length === 0
        ? `<div class="panel empty">${scene('inbox')}<p>Every delivered case is invoiced.</p></div>`
        : `${late.length > 0 ? '<p class="error">Some deliveries are close to the seven-day invoicing limit.</p>' : ''}<div class="table-wrap">${uninvoicedTable(t.uninvoiced, now, false)}</div>`,
  });
  return layout(
    'Today',
    { ...nav, current: 'home' },
    `${pageHead({
      title: 'Today',
      ...(summary ? { lede: summary } : {}),
      actions: `${reviews > 0 ? `<a class="button" href="/reviews">${icon('reviews')}<span translate="no">${esc(L('Open reviews', 'İncelemeleri aç'))}</span></a>` : ''}<a class="button secondary" href="/guide/operations">${icon('guide')}<span translate="no">${esc(L('How the day runs', 'Gün nasıl yürür'))}</span></a>`,
    })}
     ${ready === false ? `<a class="banner" href="/readiness" translate="no">${icon('scale')}<span><strong>${esc(L('Not ready for the first customer yet.', 'İlk müşteri için henüz hazır değil.'))}</strong> ${esc(L('Sign-offs or set-up are missing: companies can’t be approved and agents can’t be activated. See what is open.', 'Onaylar ya da kurulum eksik: kurum onaylanamaz, görevli etkinleştirilemez. Açık olanlara bakın.'))}</span>${icon('arrow')}</a>` : ''}
     ${stats([
       stat({
         label: esc('Past their deadline'),
         value: String(overdue),
         tone: overdue > 0 ? 'alert' : 'good',
         note: esc(overdue > 0 ? 'Take these first' : 'All within time'),
         icon: icon('clock'),
       }),
       stat({
         label: esc('Reviews waiting'),
         value: String(reviews),
         tone: reviews > 0 ? 'wait' : 'quiet',
         href: '/reviews',
         icon: icon('reviews'),
       }),
       stat({
         label: esc('Support to answer'),
         value: String(support),
         tone: support > 0 ? 'wait' : 'quiet',
         href: '/support?status=open',
         icon: icon('mail'),
       }),
       stat({
         label: esc('Deliveries to invoice'),
         value: String(toInvoice),
         tone: late.length > 0 ? 'alert' : toInvoice > 0 ? 'info' : 'quiet',
         ...(late.length > 0 ? { note: esc('Close to the 7-day limit') } : {}),
         href: '/money',
         icon: icon('invoice'),
       }),
     ])}
     ${split(
       `${queues.length > 0 ? card({ title: esc('Queues against their deadlines'), body: queueCards(queues, now) }) : ''}
        ${extra}
        ${invoicing}`,
       todo,
     )}`,
  );
}

function uninvoicedTable(rows: UninvoicedRow[], now: number, withActions: boolean): string {
  return `<table>
    <thead><tr><th>Partner</th><th class="num">Cases</th><th class="num">Net</th><th>Oldest delivery</th>${withActions ? '<th></th>' : ''}</tr></thead>
    <tbody>${rows
      .map((u) => {
        const daysLeft = INVOICE_DAYS - Math.floor((now - u.oldest_delivery) / 86_400);
        const deadlineBadge =
          daysLeft < 0
            ? `<span class="vuk-badge is-overdue" translate="no">${esc(L(`${String(Math.abs(daysLeft))}d overdue`, `${String(Math.abs(daysLeft))} gün gecikti`))}</span>`
            : daysLeft === 0
              ? `<span class="vuk-badge is-overdue" translate="no">${esc(L('Due today', 'Bugün son gün'))}</span>`
              : daysLeft <= 2
                ? `<span class="vuk-badge is-soon" translate="no">${esc(L(`${String(daysLeft)}d left`, `${String(daysLeft)} gün kaldı`))}</span>`
                : `<span class="vuk-badge" translate="no">${esc(L(`${String(daysLeft)}d left`, `${String(daysLeft)} gün kaldı`))}</span>`;
        return `<tr${daysLeft <= 2 ? ' class="late"' : ''}>
          <td><a href="/partners/${attr(u.partner_id)}">${data(u.legal_name)}</a></td>
          <td class="num" translate="no">${String(u.cases)}</td>
          <td class="num">${lira(u.net_kurus)}</td>
          <td><div class="date-with-badge">${day(u.oldest_delivery)} ${deadlineBadge}</div></td>
          ${
            withActions
              ? `<td><form method="post" action="/money/invoices" class="inline uninvoiced-form">
                  <input type="hidden" name="partner_id" value="${attr(u.partner_id)}">
                  <label class="sr" translate="no">${esc(L('Optional e-invoice number', 'İsteğe bağlı e-Fatura no'))}<input name="number" maxlength="32" autocomplete="off" translate="no" placeholder="${attr(L('e-Fatura no (optional)', 'e-Fatura no (isteğe bağlı)'))}"></label>
                  <button type="submit">Issue invoice</button></form></td>`
              : ''
          }
        </tr>`;
      })
      .join('')}</tbody></table>`;
}

// ---- Reviews --------------------------------------------------------------------------------------

export function reviewList(
  nav: Nav,
  items: ReviewItem[],
  kind: ReviewItem['kind'] | null,
  noticeText: string | null,
  /** The time and each queue's limit, so a review shows how long it has waited and whether it is late. */
  now: number | null = null,
  queues: Queue[] = [],
): string {
  const limit = (k: ReviewItem['kind']) =>
    queues.find((q) => q.key === (k === 'delivery' ? 'delivery' : 'identity'))?.limit_seconds ??
    null;
  const waited = (i: ReviewItem) => {
    if (now === null) return moment(i.created_at);
    const seconds = now - i.created_at;
    const max = limit(i.kind);
    const state =
      max === null ? '' : seconds > max ? ' overdue' : seconds > max * 0.75 ? ' due' : '';
    const label =
      state === ' overdue'
        ? L('Late', 'Gecikti')
        : state === ' due'
          ? L('Due soon', 'Yaklaşıyor')
          : '';
    return `<span translate="no">${esc(lasting(seconds))}</span>${label ? ` <span class="status${state}" translate="no">${esc(label)}</span>` : ''}<br><span class="hint">${moment(i.created_at)}</span>`;
  };
  const filters = tabs('Kinds of review', [
    { href: '/reviews', label: 'All', count: items.length, current: kind === null },
    ...(['delivery', 'missing_vin', 'plate_conflict', 'in_custody'] as const).map((k) => ({
      href: `/reviews?kind=${k}`,
      label: REVIEW_KIND[k],
      count: items.filter((i) => i.kind === k).length,
      current: kind === k,
    })),
  ]);
  const shown = kind ? items.filter((i) => i.kind === kind) : items;
  const table =
    shown.length === 0
      ? `<div class="panel empty">${scene('inbox')}<p>Nothing to review.</p></div>`
      : `<table><thead><tr><th>Kind</th><th>Waiting</th><th>Details</th><th></th></tr></thead><tbody>${shown
          .map(
            (i) => `<tr>
              <td><a href="/reviews/${attr(i.id)}" data-row>${REVIEW_KIND[i.kind]}</a></td>
              <td>${waited(i)}</td>
              <td>${reviewSummary(i)}</td>
              <td><a class="button secondary" href="/reviews/${attr(i.id)}">Review</a></td>
            </tr>`,
          )
          .join('')}</tbody></table>`;
  return layout(
    'Reviews',
    { ...nav, current: 'reviews' },
    `${notice(noticeText)}${pageHead({
      title: 'Reviews',
      lede: 'Cases wait here until their vehicle is certain, and deliveries until the evidence shows the vehicle in a custodian car park. Oldest first.',
    })}
     <section class="card flush">${filters}<div class="card-body"><div class="table-wrap">${table}</div></div></section>
     ${shown.length ? '<p class="hint keys">Keys: <kbd>j</kbd> and <kbd>k</kbd> move down and up the list, <kbd>Enter</kbd> opens a review, <kbd>n</kbd> on a review opens the next one, <kbd>/</kbd> goes to search.</p>' : ''}`,
  );
}

function detailOf(item: ReviewItem): Record<string, unknown> {
  if (typeof item.detail !== 'string') return item.detail;
  try {
    return JSON.parse(item.detail) as Record<string, unknown>;
  } catch {
    return {};
  }
}

function reviewSummary(item: ReviewItem): string {
  const d = detailOf(item);
  const value = (key: string) => (typeof d[key] === 'string' ? d[key] : '');
  if (item.plate) return plate(item.plate);
  if (value('plate')) return plate(value('plate'));
  if (value('vin')) return data(value('vin'));
  return '—';
}

const EVIDENCE_LABEL: Record<EvidenceKind, string> = {
  scene: 'Photo at the scene',
  police_report: 'Police report',
  tow_report: 'Tow report',
  yediemin_receipt: 'Custodian’s receipt',
  yediemin_vehicle: 'Vehicle in the car park',
};

/** Minutes or hours, for how soon after claiming an agent reported a sighting. */
function span(seconds: number): string {
  const minutes = Math.round(seconds / 60);
  if (minutes < 90) return data(`${String(minutes)} ${L('min', 'dk')}`);
  return data(`${(seconds / 3600).toFixed(1)} ${L('h', 'sa')}`);
}

const metres = (m: number) => data(m < 1000 ? `${String(m)} m` : `${(m / 1000).toFixed(1)} km`);

/** A report within this of claiming, or this far from every known place, deserves a second look. */
const SOON_SECONDS = 15 * 60;
const FAR_METRES = 5000;

function signalsPanel(s: ReviewDetail['signals']): string {
  if (!s) return '';
  const flag = (on: boolean) => (on ? ' <span class="status rejected">Look twice</span>' : '');
  return `<h2>Before you decide</h2>
    <div class="panel"><dl class="facts">
      <dt>From claim to sighting</dt><dd>${s.seconds_to_sighting === null ? '—' : `${span(s.seconds_to_sighting)}${flag(s.seconds_to_sighting < SOON_SECONDS)}`}</dd>
      <dt>Sighting to the nearest known place</dt><dd>${s.nearest_place_m === null ? 'No place with coordinates' : `${metres(s.nearest_place_m)}${flag(s.nearest_place_m > FAR_METRES)}`}</dd>
      <dt>Agent’s deliveries</dt><dd translate="no">${String(s.agent_deliveries)}</dd>
      <dt>Agent’s strikes</dt><dd translate="no">${String(s.agent_strikes)}${flag(s.agent_strikes > 0)}</dd>
    </dl></div>`;
}

const CHECK_TEXT: Record<(typeof DELIVERY_CHECKS)[number], { en: string; tr: string }> = {
  plate_matches: {
    en: 'The plate in the scene photo is this case’s plate (or the chassis number is visible and matches).',
    tr: 'Olay yeri fotoğrafındaki plaka bu dosyanın plakası (ya da şasi numarası görünüyor ve eşleşiyor).',
  },
  custody_receipt: {
    en: 'The custodian’s receipt names this vehicle and the car park, and is dated after the claim.',
    tr: 'Yediemin makbuzu bu aracı ve otoparkı gösteriyor; tarihi üstlenmeden sonra.',
  },
  place_plausible: {
    en: 'The sighting’s place and time don’t contradict the photos or the known addresses.',
    tr: 'Görme bildiriminin yeri ve saati fotoğraflarla ve bilinen adreslerle çelişmiyor.',
  },
  photos_original: {
    en: 'The photos are originals: not screenshots, not taken from elsewhere.',
    tr: 'Fotoğraflar özgün: ekran görüntüsü veya başka yerden alınmış değil.',
  },
};

/** What staff tick before confirming; the core refuses a confirmation without all of them. */
function deliveryChecklist(): string {
  return `<fieldset class="checks" translate="no"><legend>${esc(L('Before you confirm', 'Onaylamadan önce'))}</legend>${DELIVERY_CHECKS.map(
    (check) =>
      `<label class="check"><input type="checkbox" name="check_${check}" value="1" required> ${esc(L(CHECK_TEXT[check].en, CHECK_TEXT[check].tr))}</label>`,
  ).join(
    '',
  )}<p class="hint"><a href="/guide/reviews">${esc(L('What each point means', 'Her madde ne anlama gelir'))}</a></p></fieldset>`;
}

/** Usual reasons, offered as suggestions; staff can always write their own. */
/** Ways a vehicle leaves a custodian car park, offered when staff record it. */
const LEFT_CUSTODY: [string, string][] = [
  ['Released to the owner by the enforcement office', 'İcra dairesi araç sahibine teslim etti'],
  ['Sold at auction', 'İhalede satıldı'],
  ['The seizure was lifted', 'Yakalama kaldırıldı'],
  ['Moved under another order', 'Başka bir kararla çıkarıldı'],
];

const REFUSAL_REASONS: [string, string][] = [
  [
    'The plate in the photos is not this case’s plate.',
    'Fotoğraflardaki plaka bu dosyanın plakası değil.',
  ],
  ['The custodian’s receipt is missing or unreadable.', 'Yediemin makbuzu eksik veya okunmuyor.'],
  ['The receipt names a different vehicle.', 'Makbuz başka bir aracı gösteriyor.'],
  ['The photos were taken before the claim.', 'Fotoğraflar üstlenmeden önce çekilmiş.'],
  ['There is no police report of the seizure.', 'Yakalamaya ilişkin kolluk tutanağı yok.'],
];
const STATUS_REASONS: [string, string][] = [
  ['Video call: ID card and IBAN matched.', 'Görüntülü görüşme: kimlik kartı ve IBAN eşleşti.'],
  [
    'The person on the call isn’t the person on the ID card.',
    'Görüşmedeki kişi kimlik kartındaki kişi değil.',
  ],
  ['Repeated false delivery reports.', 'Tekrarlayan yanlış teslim bildirimleri.'],
  [
    'Breach of the field rules (contact with the debtor or the vehicle).',
    'Saha kurallarının ihlali (borçluyla veya araçla temas).',
  ],
  ['Reinstated after review.', 'İnceleme sonrası yeniden etkinleştirildi.'],
];
const RETURN_REASONS: [string, string][] = [
  [
    'The name doesn’t match the ID card letter for letter.',
    'Ad, kimlik kartıyla harfi harfine eşleşmiyor.',
  ],
  ['The IBAN is not in your own name.', 'IBAN kendi adınıza değil.'],
  ['We couldn’t reach you at this mobile number.', 'Bu cep telefonu numarasından size ulaşamadık.'],
];

function reasonList(id: string, reasons: [string, string][]): string {
  return `<datalist id="${id}" translate="no">${reasons.map(([en, tr]) => `<option value="${attr(L(en, tr))}"></option>`).join('')}</datalist>`;
}

export function reviewDetail(
  nav: Nav,
  r: ReviewDetail,
  changeAllowed: boolean,
  fresh: boolean,
  errorText: string | null,
  /** The review to open next (the oldest other one, of the same kind first), if any. */
  nextId: string | null = null,
): string {
  const kind = r.item.kind;
  let body: string;
  if (kind === 'delivery') {
    const claim = r.claim;
    const evidence = r.evidence ?? [];
    const sightings = r.sightings ?? [];
    const cases = r.cases ?? [];
    const gallery =
      evidence.length === 0
        ? '<p class="panel">No evidence uploaded yet.</p>'
        : `<ul class="evidence" data-plate="${attr(claim?.plate ?? '')}" data-vin="${attr(claim?.vin ?? '')}">${evidence
            .map((e) =>
              e.erased === 1
                ? `<li><span>${EVIDENCE_LABEL[e.kind]}</span><span class="status expired">File deleted</span></li>`
                : `<li>
                <a href="/reviews/${attr(r.item.id)}/evidence/${attr(e.id)}"><img src="/reviews/${attr(r.item.id)}/evidence/${attr(e.id)}" alt="${attr(EVIDENCE_LABEL[e.kind])}" loading="lazy"></a>
                <span>${EVIDENCE_LABEL[e.kind]}</span>
                <span class="hint">Taken ${moment(e.exif_time)} · received ${moment(e.created_at)}</span>
                ${claim && e.exif_time !== null && e.exif_time < claim.claimed_at - 600 ? '<span class="status rejected">Taken before the claim</span>' : ''}
              </li>`,
            )
            .join('')}</ul>`;
    body = `<p class="copy-inline">${plate(claim?.plate ?? null, 'large')}${claim?.plate ? copyBtn(claim.plate) : ''}</p>
      <h1>Delivery: ${data(`${claim?.make ?? ''} ${claim?.model ?? ''}`)}</h1>
      <div class="workspace"><div class="workspace-main">
      <div class="panel"><dl class="facts">
        <dt>Chassis number (VIN)</dt><dd>${claim?.vin ? `${data(claim.vin)}${copyBtn(claim.vin)}` : '—'}</dd>
        <dt>Agent</dt><dd>${claim?.agent_name ? data(claim.agent_name) : '—'}</dd>
        <dt>Claimed</dt><dd>${moment(claim?.claimed_at ?? null)}</dd>
      </dl></div>
      ${signalsPanel(r.signals)}
      <h2>Evidence</h2>
      <p class="hint">Check that the plate and chassis number on the custodian’s receipt match this vehicle, and that the photos were taken after the claim.</p>
      ${gallery}
      <h2>Sightings</h2>
      ${
        sightings.length === 0
          ? '<p class="panel">No sightings.</p>'
          : `<table><thead><tr><th>Taken</th><th>Received</th><th>Location</th><th class="num">Accuracy</th></tr></thead><tbody>${sightings
              .map(
                (s) => `<tr><td>${moment(s.taken_at)}</td><td>${moment(s.received_at)}</td>
                  <td>${data(`${s.lat.toFixed(5)}, ${s.lng.toFixed(5)}`)}</td>
                  <td class="num">${s.accuracy_m === null ? '—' : data(`${String(Math.round(s.accuracy_m))} m`)}</td></tr>`,
              )
              .join('')}</tbody></table>`
      }
      <h2>Cases delivered by this</h2>
      ${
        cases.length === 0
          ? '<p class="panel">No active case on this vehicle any more. It can’t be delivered.</p>'
          : `<table><thead><tr><th>Partner</th><th>Their reference</th><th>Enforcement file</th><th class="num">Fee</th></tr></thead><tbody>${cases
              .map(
                (c) => `<tr><td>${data(c.legal_name)}</td><td>${data(c.external_ref)}</td>
                  <td>${data(`${c.icra_office} ${c.icra_file_no}`)}</td><td class="num">${lira(c.fee_kurus)}</td></tr>`,
              )
              .join('')}</tbody></table>`
      }
      </div>
      <aside class="workspace-side"><div class="panel decision">
      ${error(errorText)}
      ${
        !changeAllowed
          ? '<p class="hint">An owner or admin confirms deliveries.</p>'
          : !claim
            ? ''
            : !fresh
              ? confirmFirst(`/reviews/${r.item.id}`)
              : `${
                  cases.length > 0
                    ? `<h2>Confirm</h2>
                       <form method="post" action="/reviews/${attr(r.item.id)}/deliver" class="stack">
                         ${deliveryChecklist()}
                         <div><button type="submit">Confirm the vehicle is in custody</button></div>
                       </form>
                       <p class="hint">Every case above is closed as delivered, each partner is told and invoiced, and the agent’s payout is created.</p>`
                    : ''
                }
                <h2>Don’t accept</h2>
                <form method="post" action="/reviews/${attr(r.item.id)}/dismiss" class="stack">
                  <label>Reason for the agent <input name="reason" required maxlength="200" list="refusal-reasons"></label>
                  ${reasonList('refusal-reasons', REFUSAL_REASONS)}
                  <label class="check"><input type="checkbox" name="strike" value="1"> Count a strike against the agent (a false or careless report).</label>
                  <p class="hint">The claim ends and these photos can’t be used again. The agent reads your reason and can’t take this vehicle again for a while. No partner is told and nothing is booked.</p>
                  <div><button class="secondary" type="submit">Don’t accept this delivery</button></div>
                </form>`
      }
      </div></aside></div>`;
  } else if (kind === 'in_custody') {
    const c = r.case;
    const v = r.vehicle;
    const deliveries = r.custody?.deliveries ?? [];
    // The partner's own delivery may be named; anyone else's would tell it about another
    // creditor (the no-oracle rule, DESIGN §4.3).
    const own = c ? deliveries.find((dl) => dl.legal_name === c.legal_name) : undefined;
    const closeReason = own
      ? L(
          `This vehicle is already in a custodian car park: it was delivered for your case ${own.external_ref}.`,
          `Bu araç zaten bir yediemin otoparkında: ${own.external_ref} numaralı dosyanız için teslim edildi.`,
        )
      : L('We can’t search for this vehicle at the moment.', 'Bu aracı şu anda arayamıyoruz.');
    const custodyPlate = c?.vehicle_snapshot.plate ?? v?.plate ?? null;
    body = `<p class="copy-inline">${plate(custodyPlate, 'large')}${custodyPlate ? copyBtn(custodyPlate) : ''}</p>
      <h1>${REVIEW_KIND[kind]}</h1>
      <p class="lede">This vehicle went to a custodian car park ${day(r.custody?.since ?? null)}. Agents don’t see vehicles in custody, so this case waits for you: has it left the car park since?</p>
      <div class="workspace"><div class="workspace-main">
      <div class="grid2">
        <div class="panel"><h2>The new case</h2><dl class="facts">
          <dt>Partner</dt><dd>${c ? data(c.legal_name) : '—'}</dd>
          <dt>Their reference</dt><dd>${c ? `${data(c.external_ref)}${copyBtn(c.external_ref)}` : '—'}</dd>
          <dt>Vehicle</dt><dd>${c ? data(`${c.vehicle_snapshot.make} ${c.vehicle_snapshot.model}`) : '—'}</dd>
          <dt>Chassis number (VIN)</dt><dd>${v?.vin ? `${data(v.vin)}${copyBtn(v.vin)}` : '—'}</dd>
        </dl></div>
        <div class="panel"><h2>In custody because of</h2>${
          deliveries.length === 0
            ? '<p class="hint">No delivery recorded.</p>'
            : `<ul class="plain-list">${deliveries
                .map(
                  (dl) =>
                    `<li>${data(dl.legal_name)} · ${data(dl.external_ref)} · ${day(dl.delivered_at)}</li>`,
                )
                .join('')}</ul>`
        }${v ? `<p><a href="/vehicles/${attr(v.id)}">All cases on this vehicle</a></p>` : ''}</div>
      </div>
      </div>
      <aside class="workspace-side"><div class="panel decision">
      ${error(errorText)}
      <h2>It has left the car park</h2>
      <form method="post" action="/reviews/${attr(r.item.id)}/accept" class="stack">
        <label>How do you know? <input name="reason" required maxlength="200" list="left-custody"></label>
        ${reasonList('left-custody', LEFT_CUSTODY)}
        <p class="hint">Recorded in the audit log. Every case waiting for this vehicle goes to agents, and the vehicle is on their lists again.</p>
        <div><button type="submit">Let agents look for it again</button></div>
      </form>
      <h2>It is still there</h2>
      <form method="post" action="/reviews/${attr(r.item.id)}/reject" class="stack">
        <label>Reason for the partner <input name="reason" required maxlength="200" value="${attr(closeReason)}"></label>
        <p class="hint">${
          own
            ? 'The vehicle was delivered for this partner’s own case, so you may say so.'
            : 'Don’t mention custody or another creditor: that would tell this partner about someone else’s debt.'
        } The case closes and costs the partner nothing.</p>
        <div><button class="secondary" type="submit">Close the case</button></div>
      </form>
      </div></aside></div>`;
  } else {
    const c = r.case;
    const v = r.vehicle;
    const d = r.item.detail;
    const why =
      d.reason === 'plate_change'
        ? 'The partner reports a new plate for this vehicle.'
        : d.reason === 'plate_on_other_vehicle'
          ? 'Another vehicle has this plate now.'
          : 'No chassis number.';
    const casePlate = c?.vehicle_snapshot.plate ?? null;
    body = `<p class="copy-inline">${plate(casePlate, 'large')}${casePlate ? copyBtn(casePlate) : ''}</p>
      <h1>${REVIEW_KIND[kind]}</h1>
      <p class="lede">${
        kind === 'missing_vin'
          ? 'The partner sent this vehicle without a chassis number. Agents don’t see it until staff confirm which vehicle it is.'
          : 'The partner’s plate is recorded on another vehicle. Decide which vehicle it belongs to now.'
      }</p>
      <div class="workspace"><div class="workspace-main">
      <div class="grid2">
        <div class="panel"><h2>The partner says</h2><dl class="facts">
          <dt>Partner</dt><dd>${c ? data(c.legal_name) : '—'}</dd>
          <dt>Their reference</dt><dd>${c ? `${data(c.external_ref)}${copyBtn(c.external_ref)}` : '—'}</dd>
          <dt>Plate</dt><dd>${plate(casePlate)}</dd>
          <dt>Chassis number (VIN)</dt><dd>${c?.vehicle_snapshot.vin ? `${data(c.vehicle_snapshot.vin)}${copyBtn(c.vehicle_snapshot.vin)}` : '—'}</dd>
          <dt>Vehicle</dt><dd>${c ? data(`${c.vehicle_snapshot.make} ${c.vehicle_snapshot.model}`) : '—'}</dd>
        </dl></div>
        <div class="panel"><h2>Emanet has</h2><dl class="facts">
          <dt>Plate</dt><dd>${plate(typeof d.recorded === 'string' ? d.recorded : (v?.plate ?? null))}</dd>
          <dt>Chassis number (VIN)</dt><dd>${v?.vin ? `${data(v.vin)}${copyBtn(v.vin)}` : '—'}</dd>
          <dt>Vehicle</dt><dd>${v ? data(`${v.make} ${v.model}`) : '—'}</dd>
          <dt>Why</dt><dd>${why}</dd>
        </dl></div>
      </div>
      </div>
      <aside class="workspace-side"><div class="panel decision">
      ${error(errorText)}
      <h2>Accept</h2>
      <form method="post" action="/reviews/${attr(r.item.id)}/accept" class="stack">
        <label>Chassis number (VIN) <input name="vin" maxlength="17" autocomplete="off" value="${attr(c?.vehicle_snapshot.vin ?? '')}"></label>
        <p class="hint">From the registration (ruhsat) or the enforcement file. If another vehicle has this chassis number, the case joins it, and the plate moves to it.</p>
        <div><button type="submit">Accept and let agents look</button></div>
      </form>
      <h2>Reject</h2>
      <form method="post" action="/reviews/${attr(r.item.id)}/reject" class="stack">
        <label>Reason for the partner <input name="reason" required maxlength="200"></label>
        <div><button class="secondary" type="submit">Reject the case</button></div>
      </form>
      </div></aside></div>`;
  }
  // The page's own heading follows; above it, the way back and the way on.
  const head = `<div class="review-bar">${crumbs(['<a href="/reviews">Reviews</a>', REVIEW_KIND[kind]])}${
    nextId
      ? `<a class="button secondary" href="/reviews/${attr(nextId)}" rel="next" data-key="n" aria-keyshortcuts="n">Next review ${icon('arrow')}</a>`
      : ''
  }</div>`;
  return layout(REVIEW_KIND[kind], { ...nav, current: 'reviews' }, `${head}${body}`);
}

// ---- Partners -------------------------------------------------------------------------------------

export const KIND_LABEL: Record<PartnerRow['kind'], string> = {
  bank: 'Bank',
  vys: 'Asset management company',
  law_firm: 'Law firm',
  leasing: 'Leasing company',
  other: 'Other',
};

const KIND_LABEL_TR: Record<PartnerRow['kind'], string> = {
  bank: 'Banka',
  vys: 'Varlık yönetim şirketi',
  law_firm: 'Hukuk bürosu',
  leasing: 'Finansal kiralama şirketi',
  other: 'Diğer',
};

const kindLabelLocalized = (kind: PartnerRow['kind']) =>
  currentLocale() === 'tr' ? KIND_LABEL_TR[kind] : KIND_LABEL[kind];

const PARTNER_STATUS: Record<PartnerRow['status'], string> = {
  invited: 'Invited',
  active: 'Active',
  suspended: 'Suspended',
};

const partnerStatus = (s: PartnerRow['status']) =>
  `<span class="status ${s}">${PARTNER_STATUS[s]}</span>`;

export function partnerList(nav: Nav, partners: PartnerRow[]): string {
  const activeCount = partners.filter((p) => p.status === 'active').length;
  const openCases = partners.reduce((sum, p) => sum + p.active_cases, 0);
  const deliveredCases = partners.reduce((sum, p) => sum + p.delivered_cases, 0);
  const table =
    partners.length === 0
      ? `<div class="panel empty">${scene('documents')}<p>No partners yet. A company becomes a partner when its onboarding is approved.</p></div>`
      : `<table><thead><tr><th>Partner</th><th>Kind</th><th>Status</th><th class="num">Open cases</th><th class="num">Delivered</th></tr></thead><tbody>${partners
          .map(
            (p) => `<tr>
              <td><a href="/partners/${attr(p.id)}">${data(p.legal_name)}</a></td>
              <td>${KIND_LABEL[p.kind]}</td>
              <td>${partnerStatus(p.status)}</td>
              <td class="num" translate="no">${String(p.active_cases)}</td>
              <td class="num" translate="no">${String(p.delivered_cases)}</td>
            </tr>`,
          )
          .join('')}</tbody></table>`;
  return layout(
    'Partners',
    { ...nav, current: 'partners' },
    `${pageHead({
      title: 'Partners',
      lede: 'A company becomes a partner only through its onboarding: it accepts the agreement, and a second staff member approves it.',
      actions: `<a class="button" href="/onboarding">${icon('plus')}<span>Invite a company</span></a>`,
    })}
     ${stats([
       stat({
         label: `<span translate="no">${esc(L('Active partners', 'Etkin kurumlar'))}</span>`,
         value: String(activeCount),
         note: `<span translate="no">${esc(L(`${String(partners.length)} total`, `toplam ${String(partners.length)}`))}</span>`,
         tone: activeCount > 0 ? 'good' : 'quiet',
         icon: icon('partners'),
       }),
       stat({
         label: 'Open cases',
         value: String(openCases),
         tone: openCases > 0 ? 'info' : 'quiet',
         href: '/vehicles?state=agents',
         icon: icon('car'),
       }),
       stat({
         label: 'Delivered',
         value: String(deliveredCases),
         tone: deliveredCases > 0 ? 'good' : 'quiet',
         href: '/vehicles?state=custody',
         icon: icon('check'),
       }),
     ])}
     ${card({
       title: 'Partners',
       count: String(partners.length),
       flush: true,
       body: table,
     })}`,
  );
}

function taxFields(values: Record<string, string>): string {
  return `<div class="grid2">
      <label>Tax number (VKN) <input name="vkn" inputmode="numeric" pattern="[0-9]{10,11}" maxlength="11" value="${attr(values.vkn ?? '')}"></label>
      <label>Tax office <input name="tax_office" maxlength="100" value="${attr(values.tax_office ?? '')}"></label>
      <label>KEP address <input name="kep_address" type="email" maxlength="200" value="${attr(values.kep_address ?? '')}"></label>
      <label>Re-confirm cases every (days) <input name="reconfirm_days" type="number" min="1" max="90" required value="${attr(values.reconfirm_days ?? '14')}"></label>
      ${
        values.kdv_withholding_tenths === undefined
          ? ''
          : `<label><span translate="no">${esc(L('VAT the partner withholds (tevkifat, tenths)', 'Kurumun tevkif ettiği KDV (onda)'))}</span> <input name="kdv_withholding_tenths" type="number" min="0" max="10" required value="${attr(values.kdv_withholding_tenths)}"><small class="hint" translate="no">${esc(L('Banks: 5 (5/10). 0 if the partner doesn’t withhold. Applies to invoices issued from now on.', 'Bankalar: 5 (5/10). Kurum tevkifat yapmıyorsa 0. Bundan sonra kesilen faturalara uygulanır.'))}</small></label>`
      }
    </div>
    <label class="check"><input type="checkbox" name="e_invoice" value="1"${values.e_invoice === '1' ? ' checked' : ''}> Registered for e-invoices (e-Fatura)</label>`;
}

const ENTITY_LABEL: Record<FieldRow['entity'], string> = {
  vehicle: 'Vehicle',
  case: 'Case',
  place: 'Place',
};

const TYPE_LABEL: Record<string, string> = {
  text: 'Text',
  number: 'Number',
  date: 'Date',
  enum: 'One of a list',
  bool: 'Yes or no',
  phone: 'Phone number',
  money: 'Amount in lira',
};

const VISIBILITY_LABEL: Record<string, string> = {
  partner: 'Partner and staff',
  admin: 'Staff only',
  agent_after_claim: 'Also the agent, after a claim',
};

/**
 * Visual rule-builder + synced raw textarea for price list overrides (used in Onboarding and
 * Partner Price List). Progressively enhanced by public/app.js (`[data-price-rules]`):
 * staff add structured rows (Make, Model, From year, To year, Fee ₺) with live plain-language
 * previews, while the canonical semicolon-delimited `<textarea name="rules">` stays synced
 * inside a collapsible section so bulk paste and no-JS fallback always work.
 */
export function priceRulesEditor(rawRules: string, rows = 4): string {
  return `<div class="rules-editor" data-price-rules translate="no">
    <div class="rules-head">
      <div>
        <strong class="rules-title">${esc(L('Custom fee rules (optional)', 'Özel ücret kuralları (isteğe bağlı)'))}</strong>
        <p class="hint">${esc(
          L(
            'Override the default fee for specific makes, models, or year ranges. Leave make or model empty (or *) for any; leave years empty for any year. If multiple rules match, the most specific one wins.',
            'Varsayılan ücretten farklı fiyatlandırılacak marka, model veya yıl aralıklarını tanımlayın. Tüm marka/modeller için boş bırakın (veya * yazın); tüm yıllar için yıl alanlarını boş bırakın. Birden fazla kural eşleşirse en özel kural uygulanır.',
          ),
        )}</p>
      </div>
      <div class="rules-head-actions">
        <button type="button" class="secondary rules-add-btn">${icon('plus')}<span>${esc(L('Add rule', 'Kural ekle'))}</span></button>
        <button type="button" class="secondary rules-example-btn">${esc(L('Add example', 'Örnek ekle'))}</button>
      </div>
    </div>
    <div class="rules-rows" data-rules-rows></div>
    <details class="rules-raw">
      <summary>${esc(L('Edit or paste as text (semicolon format)', 'Metin olarak düzenle veya toplu yapıştır (satır biçimi)'))}</summary>
      <label class="rules-raw-label">${esc(L('Rules, one per line', 'Kurallar (her satıra bir kural)'))}
        <textarea name="rules" rows="${String(rows)}" spellcheck="false" translate="no" placeholder="BMW;*;2020;;25000&#10;Mercedes;C200;2018;2024;30000">${esc(rawRules)}</textarea>
      </label>
      <p class="hint">${esc(
        L(
          'Format: Make;Model;From year;To year;Fee (₺). Examples: "BMW;*;2020;;25000" (any BMW from 2020 onward → ₺25.000), "*;*;2022;;18000" (any vehicle from 2022 onward → ₺18.000).',
          'Biçim: Marka;Model;Başlangıç yılı;Bitiş yılı;Ücret (₺). Örnekler: "BMW;*;2020;;25000" (2020 ve sonrası tüm BMW → ₺25.000), "*;*;2022;;18000" (2022 ve sonrası tüm araçlar → ₺18.000).',
        ),
      )}</p>
    </details>
  </div>`;
}

export function partnerDetail(
  nav: Nav,
  d: {
    partner: PartnerRow;
    priceList: PriceList | null;
    priceListFrom: number | null;
    fields: FieldRow[];
  },
  canChange: boolean,
  fresh: boolean,
  noticeText: string | null,
  errorText: string | null,
): string {
  const p = d.partner;
  const path = `/partners/${p.id}`;
  const statusActions = canChange
    ? `<form method="post" action="${path}/status" class="actions">
        ${p.status !== 'active' ? '<button type="submit" name="status" value="active">Activate</button>' : ''}
        ${p.status === 'active' ? '<button class="secondary" type="submit" name="status" value="suspended">Suspend</button>' : ''}
      </form>
      ${p.status === 'active' ? '<p class="hint">Suspending stops its people from signing in to Emanet Kurumsal and its API keys from working. Its cases stay as they are.</p>' : ''}`
    : '';
  const rules = d.priceList?.rules ?? [];
  const priceRows = rules
    .map(
      (r) =>
        `${r.make ?? '*'};${r.model ?? '*'};${r.year_from === undefined ? '' : String(r.year_from)};${r.year_to === undefined ? '' : String(r.year_to)};${liraInput(r.fee_kurus)}`,
    )
    .join('\n');
  const price = `<h2>Price list</h2>
    ${
      d.priceList
        ? `<div class="panel"><dl class="facts">
            <dt>Default fee</dt><dd>${lira(d.priceList.default_kurus)}</dd>
            <dt>Valid from</dt><dd>${day(d.priceListFrom)}</dd>
          </dl>
          ${
            rules.length
              ? `<table><thead><tr><th>Make</th><th>Model</th><th>Years</th><th class="num">Fee</th></tr></thead><tbody>${rules
                  .map(
                    (r) => `<tr><td>${data(r.make ?? '*')}</td><td>${data(r.model ?? '*')}</td>
                      <td>${data(r.year_from === undefined && r.year_to === undefined ? '*' : `${r.year_from === undefined ? '' : String(r.year_from)}–${r.year_to === undefined ? '' : String(r.year_to)}`)}</td>
                      <td class="num">${lira(r.fee_kurus)}</td></tr>`,
                  )
                  .join('')}</tbody></table>`
              : ''
          }</div>`
        : '<p class="panel">No price list. The partner can’t add cases until it has one.</p>'
    }
    ${
      canChange
        ? fresh
          ? `<form method="post" action="${path}/prices" class="stack">
              <label>Default fee (₺) <input name="default" required inputmode="decimal" value="${attr(d.priceList ? liraInput(d.priceList.default_kurus) : '')}"></label>
              ${priceRulesEditor(priceRows, 6)}
              <p class="hint" translate="no">${esc(L('A new list applies to cases added from now on; open cases keep their fee.', 'Yeni tarife bundan sonra eklenen dosyalara uygulanır; açık dosyaların ücreti değişmez.'))}</p>
              <div><button type="submit">Save price list</button></div>
            </form>`
          : confirmFirst(path)
        : ''
    }`;
  const fields = d.fields;
  const fieldTable =
    fields.length === 0
      ? '<p class="panel">No custom fields.</p>'
      : `<table><thead><tr><th>Applies to</th><th>Key</th><th>Label</th><th>Type</th><th>Who sees it</th><th></th></tr></thead><tbody>${fields
          .map(
            (f) => `<tr${f.deprecated_at ? ' class="retired"' : ''}>
              <td>${ENTITY_LABEL[f.entity]}${f.partner_id ? '' : ' <span class="hint">(all partners)</span>'}</td>
              <td>${data(f.key)}${f.required ? ' <span class="hint">required</span>' : ''}</td>
              <td>${data(currentLocale() === 'tr' ? f.label_tr : f.label_en)}</td>
              <td>${TYPE_LABEL[f.type] ?? data(f.type)}</td>
              <td>${VISIBILITY_LABEL[f.visibility] ?? data(f.visibility)}</td>
              <td>${
                f.deprecated_at
                  ? 'Retired'
                  : canChange && f.partner_id
                    ? `<form method="post" action="${path}/fields/${attr(f.id)}/retire" class="inline"><button class="link" type="submit">Retire</button></form>`
                    : ''
              }</td>
            </tr>`,
          )
          .join('')}</tbody></table>`;
  const fieldForm = canChange
    ? `<details><summary>Add a field</summary>
        <form method="post" action="${path}/fields" class="stack">
          <div class="grid2">
            <label>Applies to <select name="entity">
              <option value="case">Case</option><option value="vehicle">Vehicle</option><option value="place">Place</option>
            </select></label>
            <label>Key <input name="key" required pattern="[a-z][a-z0-9_]{0,39}" maxlength="40" autocomplete="off"></label>
            <label>Label in Turkish <input name="label_tr" required maxlength="80"></label>
            <label>Label in English <input name="label_en" required maxlength="80"></label>
            <label>Type <select name="type">
              <option value="text">Text</option><option value="number">Number</option><option value="date">Date</option>
              <option value="enum">One of a list</option><option value="bool">Yes or no</option>
              <option value="phone">Phone number</option><option value="money">Amount in lira</option>
            </select></label>
            <label>Who sees it <select name="visibility">
              <option value="partner">Partner and staff</option><option value="admin">Staff only</option>
              <option value="agent_after_claim">Also the agent, after a claim</option>
            </select></label>
          </div>
          <label>Allowed values, for “one of a list” <input name="enum_values" maxlength="500"></label>
          <p class="hint">Separate the values with commas. A field is never deleted, only retired, so old values keep their meaning.</p>
          <label class="check"><input type="checkbox" name="required" value="1"> Required</label>
          <label class="check"><input type="checkbox" name="pii" value="1"> Personal data (never shown to agents before a claim)</label>
          <div><button type="submit">Add field</button></div>
        </form></details>`
    : '';
  const edit = canChange
    ? `<details><summary>Edit details</summary>
        <form method="post" action="${path}" class="stack">
          <label>Legal name <input name="legal_name" required maxlength="200" value="${attr(p.legal_name)}"></label>
          ${taxFields({
            vkn: p.vkn ?? '',
            tax_office: p.tax_office ?? '',
            kep_address: p.kep_address ?? '',
            reconfirm_days: String(p.reconfirm_days),
            kdv_withholding_tenths: String(p.kdv_withholding_tenths ?? 0),
            e_invoice: p.e_invoice ? '1' : '',
          })}
          <div><button type="submit">Save details</button></div>
        </form></details>`
    : '';
  return layout(
    'Partner',
    { ...nav, current: 'partners' },
    `${notice(noticeText)}
     ${pageHead({
       above: crumbs(['<a href="/partners">Partners</a>', data(p.legal_name)]),
       title: data(p.legal_name),
       badge: partnerStatus(p.status),
       actions: `<a class="button secondary" href="/money?partner=${attr(p.id)}">${icon('invoice')}<span>Invoices for this partner</span></a>`,
     })}
     ${error(errorText)}
     ${split(
       `${card({
         title: 'Price list',
         body: price.replace(/^<h2>Price list<\/h2>\s*/, ''),
       })}
       ${card({
         title: 'Custom fields',
         count: String(fields.length),
         body: `${fieldTable}${fieldForm}`,
       })}`,
       `${card({
         title: `<span translate="no">${esc(L('Partner details', 'Kurum bilgileri'))}</span>`,
         body: `<div class="partner-summary-metrics" translate="no">
           <div class="partner-metric">
             <span class="partner-metric-val">${String(p.active_cases)}</span>
             <span class="partner-metric-lbl">${esc(L('Open cases', 'Açık dosya'))}</span>
           </div>
           <div class="partner-metric">
             <span class="partner-metric-val">${String(p.delivered_cases)}</span>
             <span class="partner-metric-lbl">${esc(L('Delivered', 'Teslim edilen'))}</span>
           </div>
         </div>
         <div class="partner-kv-group" translate="no">
           <h3 class="partner-kv-heading">${esc(L('Identity & organization', 'Kimlik ve kuruluş'))}</h3>
           <dl class="partner-kv">
             <div class="partner-kv-item">
               <dt>${esc(L('Kind', 'Kurum türü'))}</dt>
               <dd><span class="kv-pill">${esc(kindLabelLocalized(p.kind))}</span></dd>
             </div>
             <div class="partner-kv-item">
               <dt>${esc(L('Login organization', 'Giriş kuruluşu'))}</dt>
               <dd class="kv-copy-row"><code class="kv-code">${esc(p.org_id)}</code>${copyBtn(p.org_id)}</dd>
             </div>
             <div class="partner-kv-item">
               <dt>${esc(L('Re-confirm cases every', 'Dosya teyit sıklığı'))}</dt>
               <dd><strong>${esc(String(p.reconfirm_days))}</strong> ${esc(L('days', 'gün'))}</dd>
             </div>
           </dl>
         </div>
         <div class="partner-kv-group" translate="no">
           <h3 class="partner-kv-heading">${esc(L('Tax & billing', 'Vergi ve fatura'))}</h3>
           <dl class="partner-kv">
             <div class="partner-kv-item">
               <dt>${esc(L('Tax number (VKN)', 'Vergi numarası (VKN)'))}</dt>
               <dd class="kv-copy-row">${p.vkn ? `<code class="kv-code">${esc(p.vkn)}</code>${copyBtn(p.vkn)}` : '<span class="hint">—</span>'}</dd>
             </div>
             <div class="partner-kv-item">
               <dt>${esc(L('Tax office', 'Vergi dairesi'))}</dt>
               <dd>${p.tax_office ? esc(p.tax_office) : '<span class="hint">—</span>'}</dd>
             </div>
             <div class="partner-kv-item">
               <dt>${esc(L('KEP address', 'KEP adresi'))}</dt>
               <dd class="kv-copy-row">${p.kep_address ? `<code class="kv-code">${esc(p.kep_address)}</code>${copyBtn(p.kep_address)}` : '<span class="hint">—</span>'}</dd>
             </div>
             <div class="partner-kv-item">
               <dt>${esc(L('E-invoices', 'E-fatura mükellefi'))}</dt>
               <dd><span class="status ${p.e_invoice ? 'active' : 'expired'}">${esc(p.e_invoice ? L('Yes', 'Evet') : L('No', 'Hayır'))}</span></dd>
             </div>
             <div class="partner-kv-item">
               <dt>${esc(L('VAT withheld (tevkifat)', 'KDV tevkifatı'))}</dt>
               <dd>${p.kdv_withholding_tenths ? `<span class="kv-pill">${String(p.kdv_withholding_tenths)}/10</span>` : `<span class="hint">${esc(L('None', 'Yok'))}</span>`}</dd>
             </div>
           </dl>
         </div>
         <div class="partner-card-footer">${statusActions}${edit}</div>`,
       })}
       ${card({
         title: 'Email notices',
         body: `<dl class="partner-kv" translate="no">
           <div class="partner-kv-item">
             <dt>${esc(L('Operations contact', 'Operasyon iletişim'))}</dt>
             <dd class="kv-copy-row">${p.contact_email ? `<code class="kv-code">${esc(p.contact_email)}</code>${copyBtn(p.contact_email)}` : '<span class="hint">—</span>'}</dd>
           </div>
           <div class="partner-kv-item">
             <dt>${esc(L('Invoices to', 'Fatura e-postası'))}</dt>
             <dd class="kv-copy-row">${p.billing_email ? `<code class="kv-code">${esc(p.billing_email)}</code>${copyBtn(p.billing_email)}` : '<span class="hint">—</span>'}</dd>
           </div>
           <div class="partner-kv-item">
             <dt>${esc(L('Notices', 'Bildirim durumu'))}</dt>
             <dd>${
               p.mail_notices === 0
                 ? `<span class="status expired">${esc(L('Off', 'Kapalı'))}</span>`
                 : p.contact_email
                   ? `<span class="status active">${esc(L('On', 'Açık'))}</span><span class="hint kv-sub">${esc(L('Vehicles in custody (hourly), cases expiring (daily)', 'Yediemine teslim (saatlik), süresi dolanlar (günlük)'))}</span>`
                   : `<span class="hint">${esc(L('No contact to send to', 'Gönderilecek iletişim adresi yok'))}</span>`
             }</dd>
           </div>
         </dl>${
           canChange && p.contact_email
             ? `<form method="post" action="${path}/notices" class="actions partner-card-footer">
                 <input type="hidden" name="on" value="${p.mail_notices === 0 ? '1' : '0'}">
                 <button class="secondary" type="submit">${p.mail_notices === 0 ? 'Turn notices on' : 'Turn notices off'}</button>
               </form>`
             : ''
         }`,
       })}`,
       true,
     )}`,
  );
}

// ---- Agents ---------------------------------------------------------------------------------------

export const AGENT_STATUSES = ['applied', 'kyc_pending', 'active', 'suspended', 'banned'] as const;

const AGENT_STATUS: Record<AgentRow['status'], string> = {
  applied: 'Applied',
  kyc_pending: 'Checking identity',
  active: 'Active',
  suspended: 'Suspended',
  banned: 'Banned',
};

const TAX_LABEL: Record<string, string> = {
  individual: 'Individual',
  sole_trader: 'Sole trader',
  company: 'Company',
};

export function agentList(
  nav: Nav,
  agents: AgentRow[],
  filter: AgentRow['status'] | null,
  noticeText: string | null,
  /** Only applications whose move is the team's. */
  yours = false,
): string {
  const filters = tabs('Agents by status', [
    { href: '/agents', label: 'All', current: filter === null && !yours },
    { href: '/agents?turn=staff', label: 'Waiting for you', current: yours },
    ...AGENT_STATUSES.map((st) => ({
      href: `/agents?status=${st}`,
      label: AGENT_STATUS[st],
      current: filter === st,
    })),
  ]);
  const table =
    agents.length === 0
      ? `<div class="panel empty">${scene('inbox')}<p>${yours ? 'No application waits for you.' : 'No agents here.'}</p></div>`
      : `<table><thead><tr><th>Agent</th><th>City</th><th>Status</th><th>Whose move</th><th>IBAN</th><th class="num">Open claims</th><th class="num">Deliveries</th><th class="num">Strikes</th><th>Since</th></tr></thead><tbody>${agents
          .map(
            (a) => `<tr>
              <td><a href="/agents/${attr(a.user_id)}">${a.legal_name ? data(a.legal_name) : 'No name yet'}</a></td>
              <td>${a.city ? data(a.city) : '—'}</td>
              <td><span class="status ${a.status}">${AGENT_STATUS[a.status]}</span></td>
              <td>${turnLabel(a.journey)}</td>
              <td>${a.iban_verified ? 'Verified' : 'Not verified'}</td>
              <td class="num" translate="no">${String(a.open_claims)}</td>
              <td class="num" translate="no">${String(a.deliveries)}</td>
              <td class="num" translate="no">${String(a.strikes)}</td>
              <td>${day(a.created_at)}</td>
            </tr>`,
          )
          .join('')}</tbody></table>`;
  return layout(
    'Agents',
    { ...nav, current: 'agents' },
    `${notice(noticeText)}${pageHead({
      title: 'Agents',
      lede: 'An agent can claim vehicles only when active: identity checked in a video call with their ID card, and an IBAN in their own name.',
    })}
     <section class="card flush">${filters}<div class="card-body"><div class="table-wrap">${table}</div></div><div class="card-foot"><span translate="no">${esc(L(`${String(agents.length)} shown`, `${String(agents.length)} gösteriliyor`))}</span></div></section>`,
  );
}

const KYC_LABEL: Record<KycCheck['kind'], string> = {
  email: 'Email address',
  id_registry: 'ID number against the population registry',
  video_call: 'Video call with the ID card',
  iban: 'IBAN in their own name',
  phone: 'Phone by SMS',
  id_nfc: 'ID card chip (NFC)',
  liveness: 'Liveness check',
  criminal_record: 'Criminal record certificate',
};
const KYC_RESULT: Record<KycCheck['result'], string> = {
  passed: 'Passed',
  failed: 'Failed',
  review: 'Check it yourself',
};

/** What is checked before an agent can be made active, and where each check stands. */
function kycList(a: AgentRow, checks: KycCheck[]): string {
  const of = (kind: KycCheck['kind']) => checks.find((c) => c.kind === kind);
  const stamp = (state: 'passed' | 'failed' | 'review' | 'none') =>
    state === 'none'
      ? '<span class="status pending">Not done</span>'
      : `<span class="status ${state === 'passed' ? 'active' : state === 'failed' ? 'rejected' : 'pending'}">${KYC_RESULT[state]}</span>`;
  const registry = of('id_registry');
  const call = of('video_call');
  const rows: [string, string, string][] = [
    [
      KYC_LABEL.email,
      stamp(a.email ? 'passed' : 'none'),
      a.email ? data(a.email) : 'The agent proves it with a code we mail.',
    ],
    [
      KYC_LABEL.id_registry,
      stamp(!a.id_given ? 'none' : (registry?.result ?? 'review')),
      !a.id_given
        ? 'The agent hasn’t given an ID number.'
        : registry?.result === 'passed'
          ? 'Number, name and birth year belong together. The number itself isn’t kept.'
          : 'The registry didn’t answer. Compare the number on the card with what the agent reads out on the call.',
    ],
    [
      KYC_LABEL.video_call,
      stamp(call?.result ?? 'none'),
      call ? moment(call.created_at) : 'Record it below after the call.',
    ],
    [
      KYC_LABEL.iban,
      stamp(a.iban_verified ? 'passed' : 'none'),
      a.iban_verified ? 'Verified.' : 'Bank name check or a test transfer, then mark it verified.',
    ],
    [
      KYC_LABEL.phone,
      stamp('none'),
      'By SMS, once the SMS provider is set up. Until then the call to this number is the check.',
    ],
  ];
  return `<h2>Identity checks</h2>
    <ol class="checklist">${rows
      .map(
        ([label, state, note]) =>
          `<li><strong>${label}</strong>${state}<span class="hint">${note}</span></li>`,
      )
      .join('')}</ol>`;
}

export function agentDetail(
  nav: Nav,
  a: AgentRow,
  checks: KycCheck[],
  canChange: boolean,
  fresh: boolean,
  noticeText: string | null,
  errorText: string | null,
  /** The agreement and documents part (src/pages-ops.ts). */
  vetting = '',
  /** An application not yet active: the way in (src/pages-journey.ts) replaces the checks below. */
  journey: string | null = null,
  /** A new IBAN or way of being paid the agent asked for, still to decide. */
  change: PayoutChangeRow | null = null,
): string {
  const path = `/agents/${a.user_id}`;
  const check =
    journey === null && a.status === 'kyc_pending'
      ? `<h2>Identity check</h2>
         <ol class="steps">
           <li>Call the agent on a video call at the number above.</li>
           <li>They hold their Turkish ID card next to their face: the photo is the person you see, and the name is the name above, letter for letter.</li>
           <li>Don’t write down or keep the ID number or a picture of the card.</li>
           <li>Check the IBAN is in that name: the bank’s name check, or a small test transfer whose reference they read back to you. Then mark it verified below.</li>
           <li>If everything matches, make the agent active with a short reason, like “video call, ID matched”.</li>
         </ol>`
      : '';
  const iban =
    journey === null && a.iban && !a.iban_verified && canChange
      ? fresh
        ? `<form method="post" action="${path}/iban" class="stack">
            <input type="hidden" name="iban" value="${attr(a.iban)}">
            <label class="check"><input type="checkbox" name="checked" value="1" required> I checked that this IBAN is in the name above.</label>
            <div><button type="submit">Mark the IBAN verified</button></div>
          </form>`
        : confirmFirst(path)
      : '';
  const erased = Boolean(a.erased_at);
  const needsConfirm = canChange && !fresh && !erased;
  const call =
    journey === null &&
    !erased &&
    canChange &&
    fresh &&
    (a.status === 'kyc_pending' || a.status === 'suspended')
      ? `<form method="post" action="${path}/video-call" class="stack">
           <label class="check"><input type="checkbox" name="seen" value="1" required> On a video call I saw this person hold their Turkish ID card: the photo is them, and the name is the name above.</label>
           ${
             a.status === 'kyc_pending'
               ? `<label class="check"><input type="checkbox" name="activate" value="1" checked> If the call passed, make the agent active now (the same checks as “Before you activate” still apply).</label>`
               : ''
           }
           <div class="actions">
             <button type="submit" name="result" value="passed">Record the call as passed</button>
             <button class="secondary" type="submit" name="result" value="failed">It didn’t match</button>
           </div>
         </form>`
      : '';
  const status =
    canChange && fresh && !erased
      ? `<h2>Change status</h2>
       <form method="post" action="${path}/status" class="stack">
         <div class="grid2">
           <label>New status <select name="status">${AGENT_STATUSES.filter((s) => s !== a.status)
             .map((s) => `<option value="${s}">${AGENT_STATUS[s]}</option>`)
             .join('')}</select></label>
           <label>Reason <input name="reason" required maxlength="200" list="status-reasons"></label>
         </div>
         ${reasonList('status-reasons', STATUS_REASONS)}
         <p class="hint">Suspending or banning ends the agent’s open claims at once. The agent is emailed the decision and your reason.</p>
         <div><button class="secondary" type="submit">Change status</button></div>
       </form>`
      : '';
  const sendBack =
    canChange && fresh && a.status === 'kyc_pending'
      ? `<div translate="no"><h2>${esc(L('Send back for correction', 'Düzeltme için geri gönder'))}</h2>
         <form method="post" action="${path}/return" class="stack">
           <label>${esc(L('What should the applicant correct?', 'Başvuran neyi düzeltmeli?'))} <input name="reason" required maxlength="300" list="return-reasons"></label>
           ${reasonList('return-reasons', RETURN_REASONS)}
           <p class="hint">${esc(L('The applicant is emailed your note, corrects their details and sends the application again. Nothing they entered is lost.', 'Başvurana notunuz e-postayla gider; bilgilerini düzeltip başvuruyu yeniden gönderir. Girdiği hiçbir şey kaybolmaz.'))}</p>
           <div><button class="secondary" type="submit">${esc(L('Send back', 'Geri gönder'))}</button></div>
         </form></div>`
      : '';
  const returned =
    a.status === 'applied' && a.review_note
      ? `<p class="notice" translate="no">${esc(L('Sent back for correction:', 'Düzeltme için geri gönderildi:'))} ${esc(a.review_note)}</p>`
      : '';
  return layout(
    'Agent',
    { ...nav, current: 'agents' },
    `${notice(noticeText)}
     ${pageHead({
       above: crumbs([`<a href="/agents">Agents</a>`, a.legal_name ? data(a.legal_name) : '—']),
       title: a.legal_name ? data(a.legal_name) : 'No name yet',
       badge: `<span class="status ${a.status}">${AGENT_STATUS[a.status]}</span>`,
       meta: [
         a.city ? data(a.city) : '',
         a.phone ? `<a href="tel:${attr(a.phone)}" translate="no">${esc(a.phone)}</a>` : '',
       ]
         .filter(Boolean)
         .join(' · '),
     })}
     ${error(errorText)}
     ${returned}
     ${erased ? `<p class="notice" translate="no">${icon('lock')} ${esc(L('This person’s data was erased on', 'Bu kişinin verileri silindi:'))} ${day(a.erased_at ?? null)}. ${esc(L('What remains here names nobody. Admins find the sealed record under Privacy → Sealed archive.', 'Burada kalanlar kimseyi göstermez. Yöneticiler mühürlü kaydı Gizlilik → Mühürlü arşiv altında bulur.'))} ${esc(a.banned ? L('Banned accounts cannot register again.', 'Yasaklı hesaplar yeniden kaydolamaz.') : L('They may register again with a fresh application.', 'Yeni bir başvuruyla yeniden kaydolabilir.'))}</p>` : ''}
     ${!erased && (a.previous_erasures ?? 0) > 0 ? `<p class="notice" translate="no">${icon('info')} ${esc(L(`This account previously had personal data erased (${String(a.previous_erasures)} sealed archive record(s)). This is a fresh application.`, `Bu hesapta daha önce kişisel veri silme işlemi yapıldı (${String(a.previous_erasures)} mühürlü arşiv kaydı). Bu yeni bir başvurudur.`))}</p>` : ''}
     ${!erased && (a.requests_open ?? 0) + (a.requests_answered ?? 0) > 0 ? `<p class="notice" translate="no">${icon('mail')} ${esc(L(`${String(a.requests_open ?? 0)} request(s) wait for the agent, ${String(a.requests_answered ?? 0)} answer(s) wait for you.`, `${String(a.requests_open ?? 0)} talep görevliyi, ${String(a.requests_answered ?? 0)} yanıt sizi bekliyor.`))} <a href="#requests">${esc(L('See them', 'Göster'))}</a></p>` : ''}
     <div class="workspace"><div class="workspace-main">
     <div class="panel"><dl class="facts">
       <dt>Mobile</dt><dd>${a.phone ? `<a href="tel:${attr(a.phone)}" translate="no">${esc(a.phone)}</a>${copyBtn(a.phone)}` : '—'}</dd>
       <dt>Email</dt><dd>${a.email ? `${data(a.email)}${copyBtn(a.email)}` : '—'}</dd>
       <dt>Birth year</dt><dd>${a.birth_year ? data(String(a.birth_year)) : '—'}</dd>
       <dt>City</dt><dd>${a.city ? data(a.city) : '—'}</dd>
       <dt translate="no">${esc(L('Home address', 'İkamet adresi'))}</dt><dd>${a.address ? data(a.address) : '—'}</dd>
       <dt>IBAN</dt><dd>${a.iban ? `${data(a.iban)}${copyBtn(a.iban)}` : '—'} ${a.iban ? (a.iban_verified ? '<span class="status active">Verified</span>' : '<span class="status kyc_pending">Not verified</span>') : ''}</dd>
       <dt>Tax</dt><dd>${TAX_LABEL[a.tax_profile] ?? data(a.tax_profile)}${a.tax_profile === 'company' || a.tax_regime ? ` · <span translate="no">${esc(L(...(TAX_CLASS[a.tax_profile === 'company' ? 'company' : (a.tax_regime ?? '')] ?? ['', ''])))}</span>` : ''}${a.vkn ? ` · ${data(a.vkn)}${copyBtn(a.vkn)}` : ''}</dd>
       <dt>Applied</dt><dd>${day(a.submitted_at)}</dd>
       <dt>Rules accepted</dt><dd>${a.terms_version ? data(a.terms_version) : '—'}</dd>
       <dt>Open claims</dt><dd translate="no">${String(a.open_claims)}</dd>
       <dt>Deliveries</dt><dd translate="no">${String(a.deliveries)}</dd>
       <dt>Strikes</dt><dd translate="no">${String(a.strikes)}</dd>
     </dl></div>
     ${payoutChangePanel(change, canChange, fresh)}
     ${journey ?? ''}
     ${vetting}
     ${journey === null ? kycList(a, checks) : ''}
     ${check}
     ${call}
     ${iban}
     </div>
     <aside class="workspace-side">
       <div class="panel decision"><h2 translate="no">${esc(L('Decision', 'Karar'))}</h2>
         ${needsConfirm ? confirmFirst(path) : ''}
         ${!canChange ? `<p class="hint" translate="no">${esc(L('An owner or admin decides.', 'Kararı sahip ya da yönetici verir.'))}</p>` : ''}
         ${sendBack}
         ${status}
         ${journey !== null ? '' : `<p class="hint" translate="no">${esc(L('Activation needs: a verified email, an ID number, both e-Devlet documents clear, every request to the agent settled, a passed video call, a verified IBAN, and the sign-offs on the Readiness page.', 'Etkinleştirme için: doğrulanmış e-posta, kimlik numarası, iki e-Devlet belgesinin de temiz olması, görevliden istenenlerin tümünün sonuçlanması, başarılı görüntülü görüşme, doğrulanmış IBAN ve Hazırlık sayfasındaki onaylar gerekir.'))}</p>`}
         <p class="hint" translate="no">${esc(L('Is a detail wrong or a document missing?', 'Bir bilgi yanlış ya da bir belge eksik mi?'))} <a href="#requests">${esc(L('Ask the agent for it', 'Görevliden isteyin'))}</a></p>
       </div>
       ${canChange && !erased ? `<div class="panel" translate="no"><h2>${esc(L('Personal data', 'Kişisel veriler'))}</h2><p class="hint">${esc(L('On the person’s request, or when the law says so, erase their data. A sealed copy is archived.', 'Kişinin talebi üzerine ya da mevzuat gerektirdiğinde verilerini silin. Mühürlü bir kopya arşivlenir.'))}</p><p><a class="button secondary" href="${path}/erase">${icon('lock')}<span>${esc(L('Erase personal data', 'Kişisel verileri sil'))}</span></a></p></div>` : ''}
     </aside></div>`,
  );
}

// ---- Money ----------------------------------------------------------------------------------------

const INVOICE_STATUS: Record<InvoiceRow['status'], string> = {
  issued: 'Open',
  paid: 'Paid',
  cancelled: 'Cancelled',
};

const PAYOUT_STATUS: Record<PayoutRow['status'], string> = {
  awaiting_receipt: 'Waiting for the partner’s payment',
  ready: 'Ready to order',
  approved: 'Approved, to send',
  sent: 'Sent',
  cancelled: 'Cancelled',
};

/** Whose move a payout is: the reader's, another admin's, or the partners' (their payment). */
type PayoutTurn = 'order' | 'send' | 'other' | 'blocked' | 'payment' | 'document' | 'done';

/** A payout to an agent registered for VAT, still without their e-Fatura or e-SMM. */
const needsDocument = (p: PayoutRow) =>
  (p.document_kind === 'e_fatura' || p.document_kind === 'e_smm') && !p.document_no;

function payoutTurn(p: PayoutRow, staffId: string, alone: boolean): PayoutTurn {
  if (p.status === 'awaiting_receipt') return 'payment';
  if (p.status === 'sent' || p.status === 'cancelled') return 'done';
  if (p.status === 'ready' && needsDocument(p)) return 'document';
  if (p.status === 'approved') return p.iban_changed ? 'blocked' : 'send';
  // Ready: ordered by this admin (a second must approve), or the delivery they confirmed. In
  // development mode one admin does both, so it stays theirs.
  if (alone) return 'order';
  if (p.ordered_by === staffId || p.confirmed_by === staffId) return 'other';
  return 'order';
}

/**
 * The payouts, grouped by whose move it is, so an admin sees at once what is theirs: to order or
 * approve (pick several, one click each row, then one button), to send from the bank, waiting
 * for someone else, waiting for the partners' payment, and done.
 */
function payoutBoard(
  payouts: PayoutRow[],
  staffId: string,
  act: boolean,
  dualApprovalKurus: number,
  unregisteredLimitKurus = 0,
  /** Development mode: one admin orders and approves alone. */
  alone = false,
): string {
  const by = (turn: PayoutTurn) => payouts.filter((p) => payoutTurn(p, staffId, alone) === turn);
  // Over the accountant's yearly limit for payments on a gider pusulası: a warning, not a stop.
  const overLimit = (p: PayoutRow) =>
    unregisteredLimitKurus > 0 &&
    p.status !== 'sent' &&
    p.status !== 'cancelled' &&
    (p.year_unregistered_gross_kurus ?? 0) > unregisteredLimitKurus;
  const liraText = (kurus: number) =>
    `${(kurus / 100).toLocaleString('tr-TR', { maximumFractionDigits: 0 })} TL`;
  const who = (p: PayoutRow) =>
    `<span class="payout-who">${p.legal_name ? data(p.legal_name) : '—'}${p.plate ? ` ${plate(p.plate)}` : ''}</span>`;
  const money = (p: PayoutRow) =>
    `<span class="payout-net">${lira(p.net_kurus)}</span><span class="hint" translate="no">${esc(L('fee', 'ücret'))} ${lira(p.gross_kurus)}${(p.kdv_kurus ?? 0) > 0 ? ` · ${esc(L('VAT', 'KDV'))} ${lira(p.kdv_kurus ?? 0)}` : ''}${p.withholding_kurus > 0 ? ` · ${esc(L('withholding', 'stopaj'))} ${lira(p.withholding_kurus)}${p.withholding_basis ? ` (${esc(p.withholding_basis)})` : ''}` : ''}${p.document_kind ? ` · <a href="/money/payouts/${attr(p.id)}/document">${esc(p.document_no ?? L(...(DOCUMENT_KIND[p.document_kind] ?? [p.document_kind, p.document_kind])))}</a>` : ''}${needsDocument(p) ? ` · <strong>${esc(L('document missing', 'belge eksik'))}</strong>` : ''}${overLimit(p) ? `<strong class="payout-warn">${esc(L(`This year on gider pusulası: ${liraText(p.year_unregistered_gross_kurus ?? 0)}, over the ${liraText(unregisteredLimitKurus)} limit. Ask the agent to register for tax; ask the accountant before paying more.`, `Bu yıl gider pusulasıyla: ${liraText(p.year_unregistered_gross_kurus ?? 0)}; ${liraText(unregisteredLimitKurus)} sınırının üstünde. Görevliden vergi kaydı açmasını isteyin; daha fazla ödemeden önce mali müşavire danışın.`))}</strong>` : ''}</span>`;
  const creditors = (p: PayoutRow) =>
    (p.creditors ?? []).length === 0
      ? ''
      : `<span class="payout-creditors" translate="no">${(p.creditors ?? [])
          .map(
            (c) =>
              `<span class="status ${c.paid ? 'paid' : 'issued'}">${esc(c.legal_name)} · ${esc(c.paid ? L('paid', 'ödedi') : L('not paid yet', 'henüz ödemedi'))}</span>`,
          )
          .join(' ')}</span>`;
  const iban = (p: PayoutRow) =>
    p.iban
      ? `<code class="payout-iban" translate="no">${esc(p.iban.replace(/(.{4})/g, '$1 ').trim())}</code> <button type="button" class="secondary copy-btn" data-copy="${attr(p.iban)}">Copy</button>`
      : '—';

  // Yours to order or approve: each row is one big target; tick several, then one button.
  const toOrder = by('order');
  const orderRows = toOrder
    .map((p) => {
      const second = p.ordered_by !== null;
      const tag = second
        ? `<span class="status approved" translate="no">${esc(p.ordered_by === staffId ? L('Approve: you ordered it', 'Onayla: talimatı siz verdiniz') : L('Approve: another admin ordered it', 'Onayla: başka bir yönetici talimat verdi'))}</span>`
        : `<span class="status ready" translate="no">${esc(L('Order', 'Talimat ver'))}</span>`;
      const body = `${who(p)}<span class="payout-money">${money(p)}</span>${tag}${creditors(p)}`;
      return act
        ? `<li><label class="payout-row pick"><input type="checkbox" name="ids" value="${attr(p.id)}">${body}</label></li>`
        : `<li><div class="payout-row">${body}</div></li>`;
    })
    .join('');
  const orderBlock =
    toOrder.length === 0
      ? ''
      : act
        ? `<form method="post" action="/money/payouts/order" class="payout-pick">
             <ul class="payout-list">${orderRows}</ul>
             <div class="payout-bar" translate="no">
               <span class="payout-count"><span class="payout-counter"></span> ${esc(L('selected', 'seçili'))}</span>
               <button type="submit">${esc(L('Order the selected payouts', 'Seçili ödemelere talimat ver'))}</button>
             </div>
           </form>`
        : `<ul class="payout-list">${orderRows}</ul>`;

  // Yours to send: approved, with the IBAN fixed at ordering and the bank's reference to record.
  const toSend = by('send');
  const sendBlock = toSend
    .map(
      (p) => `<li><div class="payout-row">
        ${who(p)}<span class="payout-money">${money(p)}</span>
        <span class="payout-to" translate="no">${esc(L('To', 'Alıcı IBAN'))} ${iban(p)}</span>
        ${
          act
            ? `<form method="post" action="/money/payouts/${attr(p.id)}/sent" class="inline payout-send" translate="no">
                 <label><span class="visually-hidden">${esc(L('Bank reference', 'Banka referansı'))}</span><input name="bank_ref" required maxlength="100" placeholder="${attr(L('Bank reference', 'Banka referansı'))}" autocomplete="off"></label>
                 <button type="submit">${esc(L('Mark as sent', 'Gönderildi olarak işaretle'))}</button></form>`
            : ''
        }
      </div></li>`,
    )
    .join('');

  const others = [...by('other'), ...by('blocked')];
  const otherRows = others
    .map((p) => {
      const why =
        p.status === 'approved'
          ? `<span class="error" translate="no">${esc(L('The agent’s IBAN changed after approval. Don’t send: ask the agent and verify the new IBAN.', 'Onaydan sonra görevlinin IBAN’ı değişti. Göndermeyin: görevliye sorun ve yeni IBAN’ı doğrulayın.'))}</span>`
          : p.ordered_by === staffId
            ? `<span class="hint" translate="no">${esc(L('You ordered it: a second admin approves.', 'Talimatı siz verdiniz: ikinci bir yönetici onaylar.'))}</span>`
            : `<span class="hint" translate="no">${esc(L('You confirmed this delivery: another admin orders its payout.', 'Bu teslimi siz onayladınız: ödeme talimatını başka bir yönetici verir.'))}</span>`;
      const to =
        p.status === 'approved'
          ? `<span class="payout-to" translate="no">${esc(L('To', 'Alıcı IBAN'))} ${iban(p)}</span>`
          : '';
      return `<li><div class="payout-row">${who(p)}<span class="payout-money">${money(p)}</span>${to}${why}</div></li>`;
    })
    .join('');

  // Waiting for the agent's own document: entered here or by the agent in Saha.
  const toDocument = by('document');
  const documentRows = toDocument
    .map(
      (p) => `<li><div class="payout-row">${who(p)}<span class="payout-money">${money(p)}</span>
        ${
          act
            ? `<form method="post" action="/money/payouts/${attr(p.id)}/document" class="inline payout-send" translate="no">
                 <label><span class="visually-hidden">${esc(L('Document number', 'Belge numarası'))}</span><input name="number" required pattern="[A-Za-z0-9]{3}20[0-9]{11}" maxlength="16" placeholder="ABC2026000000001" autocomplete="off"></label>
                 <label><span class="visually-hidden">${esc(L('Document date', 'Belge tarihi'))}</span><input type="date" name="date" required></label>
                 <button type="submit">${esc(L('Record the document', 'Belgeyi kaydet'))}</button></form>`
            : ''
        }</div></li>`,
    )
    .join('');

  const waiting = by('payment');
  const waitingRows = waiting
    .map(
      (p) =>
        `<li><div class="payout-row">${who(p)}<span class="payout-money">${money(p)}</span>${creditors(p)}</div></li>`,
    )
    .join('');

  const finished = by('done');
  const doneTable =
    finished.length === 0
      ? ''
      : `<details class="payout-done"><summary translate="no">${esc(L(`Sent and cancelled (${String(finished.length)})`, `Gönderilen ve iptal edilen (${String(finished.length)})`))}</summary>
          <div class="table-wrap"><table><thead><tr><th>Created</th><th>Agent</th><th class="num">Net</th><th>Status</th><th>Document</th><th>Send to IBAN</th><th>Bank reference</th></tr></thead><tbody>${finished
            .map(
              (
                p,
              ) => `<tr><td>${day(p.created_at)}</td><td>${p.legal_name ? data(p.legal_name) : '—'}</td>
                <td class="num">${lira(p.net_kurus)}</td><td><span class="status ${p.status}">${PAYOUT_STATUS[p.status]}</span></td>
                <td>${p.document_kind ? `<a href="/money/payouts/${attr(p.id)}/document">${esc(p.document_no ?? '—')}</a>` : '—'}</td>
                <td>${iban(p)}</td><td>${p.bank_ref ? data(p.bank_ref) : '—'}</td></tr>`,
            )
            .join('')}</tbody></table></div></details>`;

  const group = (title: string, hint: string, count: number, body: string, tone: string) =>
    count === 0
      ? ''
      : `<section class="payout-group ${tone}" translate="no"><h3>${esc(title)} <span class="count">${String(count)}</span></h3><p class="hint">${esc(hint)}</p>${body}</section>`;
  const yours = act ? L('Your turn: ', 'Sıra sizde: ') : '';
  const stageSummary =
    payouts.length === 0
      ? ''
      : `<div class="payout-stages" translate="no">
          <span class="payout-stage${toOrder.length ? ' is-active' : ''}">${esc(L('Order / approve', 'Talimat / onay'))} <strong>${String(toOrder.length)}</strong></span>
          <span class="payout-stage${toSend.length ? ' is-alert' : ''}">${esc(L('Send from bank', 'Bankadan gönder'))} <strong>${String(toSend.length)}</strong></span>
          <span class="payout-stage${toDocument.length ? ' is-warn' : ''}">${esc(L('Agent document', 'Görevli belgesi'))} <strong>${String(toDocument.length)}</strong></span>
          <span class="payout-stage">${esc(L('Other admin', 'Başka yönetici'))} <strong>${String(others.length)}</strong></span>
          <span class="payout-stage">${esc(L('Waiting partner', 'Kurum ödemesi'))} <strong>${String(waiting.length)}</strong></span>
          <span class="payout-stage">${esc(L('Completed', 'Tamamlanan'))} <strong>${String(finished.length)}</strong></span>
        </div>`;
  const body =
    payouts.length === 0
      ? '<p class="panel">No payouts yet.</p>'
      : `${stageSummary}${group(
          `${yours}${L('order or approve', 'talimat ver ya da onayla')}`,
          alone
            ? L(
                'Click the rows to pick them, then order them together. Development mode is on: no second admin is needed.',
                'Satırlara tıklayarak seçin, ardından birlikte talimat verin. Geliştirme modu açık: ikinci yönetici gerekmez.',
              )
            : L(
                'Click the rows to pick them, then order them together. Each needs its own admin: not the one who confirmed the delivery.',
                'Satırlara tıklayarak seçin, ardından birlikte talimat verin. Teslimi onaylayan kişi o ödemeye talimat veremez.',
              ),
          toOrder.length,
          orderBlock,
          'is-yours',
        )}${group(
          `${yours}${L('send from the bank', 'bankadan gönder')}`,
          L(
            'Send each to the IBAN shown (fixed when it was ordered), then record the bank’s reference.',
            'Her birini gösterilen IBAN’a gönderin (talimatta sabitlendi), ardından bankanın referansını kaydedin.',
          ),
          toSend.length,
          `<ul class="payout-list">${sendBlock}</ul>`,
          'is-yours',
        )}${group(
          `${yours}${L('the agent’s document', 'görevlinin belgesi')}`,
          L(
            'The agent is registered for VAT: they are paid against their own e-Fatura or e-SMM, with the VAT and withholding shown. Enter its number when it arrives (they can also enter it in Saha).',
            'Görevli KDV mükellefi: kendi e-Faturası veya e-SMM’si karşılığında, gösterilen KDV ve stopajla ödenir. Belge gelince numarasını girin (görevli de Saha’dan girebilir).',
          ),
          toDocument.length,
          `<ul class="payout-list">${documentRows}</ul>`,
          'is-yours',
        )}${group(
          L('Waiting for another admin', 'Başka bir yönetici bekleniyor'),
          L('Nothing for you to do on these.', 'Bunlarda size düşen bir şey yok.'),
          others.length,
          `<ul class="payout-list">${otherRows}</ul>`,
          'is-others',
        )}${group(
          L('Waiting for the partners’ payment', 'Kurumların ödemesi bekleniyor'),
          L(
            'Ready once the invoice of the case it was priced on is paid, or once paid invoices for this vehicle cover it.',
            'Ücretin dayandığı dosyanın faturası ödenince ya da bu araç için ödenen faturalar ödemeyi karşılayınca hazır olur.',
          ),
          waiting.length,
          `<ul class="payout-list">${waitingRows}</ul>`,
          'is-waiting-payment',
        )}${doneTable}`;
  return card({
    id: 'payouts',
    title: 'Payouts',
    body,
    foot: alone
      ? `<span translate="no">${esc(L('Development mode is on: one admin can order and approve every payout.', 'Geliştirme modu açık: bütün ödemelerde talimatı ve onayı tek yönetici verebilir.'))}</span>`
      : `<span>Payouts of ${lira(dualApprovalKurus)} or more need a second admin to approve them.</span>`,
  });
}

export interface Money {
  uninvoiced: UninvoicedRow[];
  invoices: InvoiceRow[];
  payouts: PayoutRow[];
  partners: PartnerRow[];
  partnerFilter: string | null;
  dualApprovalKurus: number;
  /** The yearly warning limit for gider-pusulası payments; 0 when none. */
  unregisteredLimitKurus?: number;
  doneKey?: string | null;
}

export function money(
  nav: Nav,
  m: Money,
  staffId: string,
  canChange: boolean,
  fresh: boolean,
  now: number,
  noticeText: string | null,
  errorText: string | null,
): string {
  const act = canChange && fresh;
  const filter = m.partnerFilter ? m.partners.find((p) => p.id === m.partnerFilter) : undefined;
  const open = m.invoices.filter((i) => i.status === 'issued');
  const notified = open.filter((i) => i.payment_notice_at != null);
  const paidCount = m.invoices.filter((i) => i.status === 'paid').length;
  const missingNumberCount = m.invoices.filter((i) => !i.number && i.status !== 'cancelled').length;

  const paymentNoticesCard =
    notified.length > 0
      ? card({
          id: 'payment-notices',
          title: `<span translate="no">${esc(L('Partner payment notices — verify in bank', 'Kurum ödeme bildirimleri — bankadan doğrula'))}</span>`,
          count: String(notified.length),
          body: `<p class="hint" translate="no">${esc(
            L(
              'Partners reported these bank transfers via Kurumsal or the API. Check your bank statement first; only Merkez marks an invoice Paid, which notifies the partner and unlocks agent payouts.',
              'Kurumlar bu havaleleri Kurumsal arayüzünden veya API üzerinden bildirdi. Önce banka hareketini kontrol edin; faturayı yalnızca Merkez Ödendi işaretler, bu işlem kuruma bildirim gönderir ve görevli ödemesini açar.',
            ),
          )}</p>
          <div class="notice-verify-list" translate="no">${notified
            .map((i) => {
              const remaining = Math.max(0, i.total_kurus - i.paid_kurus);
              const reportedAmount = i.payment_notice_amount_kurus ?? remaining;
              const reportedDate = i.payment_notice_value_date ?? isoTurkey(now);
              const reportedRef = i.payment_notice_ref ?? '';
              const amountDiffers = reportedAmount !== remaining;
              return `<div class="notice-verify-card">
                <div class="notice-verify-head">
                  <div>
                    <strong><a href="/partners/${attr(i.partner_id)}">${data(i.legal_name)}</a></strong>
                    <span class="hint"> · ${i.number ? data(i.number) : esc(L('No e-Fatura no. yet', 'e-Fatura no yok'))} · ${esc(`${String(i.cases)} ${L('vehicles', 'araç')}`)}</span>
                  </div>
                  <span class="status active">${esc(L('Payment notified', 'Ödeme bildirildi'))}</span>
                </div>
                <div class="notice-verify-meta">
                  <span><span class="hint">${esc(L('Bank reference', 'Banka referansı'))}:</span> <code>${esc(reportedRef)}</code> ${copyBtn(reportedRef)}</span>
                  <span><span class="hint">${esc(L('Reported amount', 'Bildirilen tutar'))}:</span> <strong>${lira(reportedAmount)}</strong>${amountDiffers ? ` <span class="vuk-badge is-soon">${esc(L('Remaining', 'Kalan'))} ${lira(remaining)}</span>` : ''}</span>
                  <span><span class="hint">${esc(L('Payment date', 'Ödeme tarihi'))}:</span> ${esc(reportedDate)}</span>
                  ${i.payment_notice_at ? `<span><span class="hint">${esc(L('Notified', 'Bildirim'))}:</span> ${moment(i.payment_notice_at)}</span>` : ''}
                </div>
                ${i.payment_notice_note ? `<p class="notice-verify-note">“${esc(i.payment_notice_note)}”</p>` : ''}
                ${
                  act
                    ? `<form method="post" action="/money/receipts" class="notice-verify-form">
                         <input type="hidden" name="invoice_id" value="${attr(i.id)}">
                         <input type="hidden" name="amount" value="${attr(liraInput(reportedAmount))}">
                         <input type="hidden" name="value_date" value="${attr(reportedDate)}">
                         <input type="hidden" name="bank_ref" value="${attr(reportedRef)}">
                         <button type="submit">${icon('check')}<span>${esc(L('Verify bank receipt & mark Paid', 'Bankadan doğrula ve Ödendi işaretle'))}</span></button>
                         <button type="button" class="secondary" data-fill-invoice="${attr(i.id)}" data-fill-amount="${attr(liraInput(reportedAmount))}" data-fill-ref="${attr(reportedRef)}" data-fill-date="${attr(reportedDate)}">${esc(L('Edit details in form', 'Formda düzenle'))}</button>
                       </form>`
                    : ''
                }
              </div>`;
            })
            .join('')}</div>`,
        })
      : open.length > 0
        ? `<div class="notice-empty-strip" id="payment-notices" translate="no">
             <span><strong>${esc(L('Partner payment notices:', 'Kurum ödeme bildirimleri:'))}</strong> ${esc(
               L(
                 '0 awaiting verification. When a partner reports a transfer from Kurumsal or the API, it appears here for 1-click bank verification. Only Merkez marks invoices Paid.',
                 'Doğrulama bekleyen bildirim yok. Kurumlar Kurumsal’dan veya API üzerinden ödeme bildirdiğinde burada tek tıkla banka doğrulaması için görünür. Faturayı yalnızca Merkez Ödendi işaretler.',
               ),
             )}</span>
           </div>`
        : '';

  const invoiceFilters =
    m.invoices.length > 0
      ? `<div class="chip-bar" data-invoice-filters translate="no">
          <button type="button" class="chip is-active" data-inv-filter="all">${esc(L('All', 'Tümü'))} <span>${String(m.invoices.length)}</span></button>
          <button type="button" class="chip" data-inv-filter="issued">${esc(L('Open', 'Açık'))} <span>${String(open.length)}</span></button>
          <button type="button" class="chip${notified.length > 0 ? ' is-highlight' : ''}" data-inv-filter="notified">${esc(L('Payment notified', 'Ödeme bildirildi'))} <span>${String(notified.length)}</span></button>
          <button type="button" class="chip" data-inv-filter="paid">${esc(L('Paid', 'Ödendi'))} <span>${String(paidCount)}</span></button>
          ${missingNumberCount > 0 ? `<button type="button" class="chip" data-inv-filter="no-number">${esc(L('Missing e-invoice no.', 'E-fatura no eksik'))} <span>${String(missingNumberCount)}</span></button>` : ''}
        </div>`
      : '';
  const invoices =
    m.invoices.length === 0
      ? '<p class="panel">No invoices yet.</p>'
      : `${invoiceFilters}<div class="table-wrap"><table data-invoice-table><thead><tr><th>Issued</th><th>Partner</th><th>Number</th><th class="num">Cases</th><th class="num">Total</th><th class="num" translate="no">${esc(L('Remaining', 'Kalan'))}</th><th>Status</th>${act ? '<th></th>' : ''}</tr></thead><tbody>${m.invoices
          .map((i) => {
            const remaining = Math.max(0, i.total_kurus - i.paid_kurus);
            const hasNotice = i.status === 'issued' && i.payment_notice_at != null;
            const fromPartner = i.created_by?.startsWith('partner:') ?? false;
            const originBadge = ` <span class="origin-pill${fromPartner ? ' is-partner' : ''}" translate="no">${esc(fromPartner ? 'Kurumsal' : 'Merkez')}</span>`;
            const noticeHint = hasNotice
              ? `<div class="inv-notice-sub" translate="no"><span class="status active">${esc(L('Payment notified', 'Ödeme bildirildi'))}</span> <code>${esc(i.payment_notice_ref ?? '')}</code></div>`
              : '';
            return `<tr data-inv-status="${attr(i.status)}" data-inv-missing-no="${!i.number && i.status !== 'cancelled' ? '1' : '0'}" data-inv-notified="${hasNotice ? '1' : '0'}">
              <td>${day(i.issued_at)}${originBadge}</td>
              <td><a href="/partners/${attr(i.partner_id)}">${data(i.legal_name)}</a></td>
              <td>${
                i.number
                  ? `<span class="copy-inline">${data(i.number)}${copyBtn(i.number)}</span>`
                  : act && i.status !== 'cancelled'
                    ? `<form method="post" action="/money/invoices/${attr(i.id)}/number" class="inline inv-num-form">
                        <label class="sr">E-invoice number <input name="number" required maxlength="32" placeholder="E-invoice number" autocomplete="off"></label>
                        <button class="secondary" type="submit">Save number</button></form>`
                    : '<span class="hint">Waiting for the e-invoice number</span>'
              }</td>
              <td class="num" translate="no">${String(i.cases)}</td>
              <td class="num">${lira(i.total_kurus)}</td>
              <td class="num">${remaining > 0 ? `<strong>${lira(remaining)}</strong>` : lira(0)}</td>
              <td><span class="status ${i.status}">${INVOICE_STATUS[i.status]}</span>${noticeHint}</td>
              ${
                act
                  ? `<td class="num">${
                      i.status === 'issued' && remaining > 0
                        ? `<button type="button" class="secondary quick-pay-btn" translate="no" data-fill-invoice="${attr(i.id)}" data-fill-amount="${attr(liraInput(i.payment_notice_amount_kurus ?? remaining))}"${i.payment_notice_ref ? ` data-fill-ref="${attr(i.payment_notice_ref)}"` : ''}${i.payment_notice_value_date ? ` data-fill-date="${attr(i.payment_notice_value_date)}"` : ''}>${esc(hasNotice ? L('Verify payment', 'Ödemeyi doğrula') : L('Record payment', 'Ödeme kaydet'))}</button>`
                        : ''
                    }</td>`
                  : ''
              }
            </tr>`;
          })
          .join('')}</tbody></table></div>`;
  const receipt = act
    ? `<p class="hint">Copy it from the bank statement. The bank reference is recorded once, so the same payment can’t be counted twice.</p>
       <form method="post" action="/money/receipts" class="stack" data-receipt-form>
         <div class="grid2">
           <label>Invoice <select name="invoice_id" required data-combo>${open
             .map(
               (i) =>
                 `<option value="${attr(i.id)}" data-remaining="${attr(liraInput(Math.max(0, i.total_kurus - i.paid_kurus)))}" translate="no">${esc(`${i.legal_name} · ${i.number ?? i.id.slice(0, 8)} · ${liraInput(i.total_kurus - i.paid_kurus)}${i.payment_notice_ref ? ` · ${i.payment_notice_ref}` : ''}`)}</option>`,
             )
             .join('')}</select></label>
           <label>Amount (₺) <input name="amount" required inputmode="decimal" placeholder="${attr(open[0] ? liraInput(Math.max(0, open[0].total_kurus - open[0].paid_kurus)) : '')}"></label>
           <label>Value date <input name="value_date" type="date" required value="${attr(isoTurkey(now))}"></label>
           <label>Bank reference <input name="bank_ref" required maxlength="100" autocomplete="off" translate="no" placeholder="${attr(L('e.g. EFT-2026-001234', 'Örn. EFT-2026-001234'))}"></label>
         </div>
         <div class="actions">
           <button type="submit"${open.length === 0 ? ' disabled' : ''}>Record payment</button>
           ${open.length > 0 ? `<button type="button" class="secondary" data-fill-remaining translate="no">${esc(L('Fill remaining balance', 'Kalan tutarı doldur'))}</button>` : ''}
         </div>
       </form>`
    : '';
  const payouts = payoutBoard(
    m.payouts,
    staffId,
    act,
    m.dualApprovalKurus,
    m.unregisteredLimitKurus ?? 0,
    nav.dev != null,
  );
  const partnerFilter = `<form method="get" action="/money" class="inline">
      <label>Partner <select name="partner"><option value="">All partners</option>${m.partners
        .map(
          (p) =>
            `<option value="${attr(p.id)}"${p.id === m.partnerFilter ? ' selected' : ''} translate="no">${esc(p.legal_name)}</option>`,
        )
        .join('')}</select></label>
      <button class="secondary" type="submit">Show</button></form>`;
  const uninvoicedTotal = m.uninvoiced.reduce((sum, u) => sum + u.net_kurus, 0);
  const uninvoicedCases = m.uninvoiced.reduce((sum, u) => sum + u.cases, 0);
  const openTotal = open.reduce((sum, i) => sum + Math.max(0, i.total_kurus - i.paid_kurus), 0);
  const actionablePayouts = m.payouts.filter(
    (p) => p.status === 'ready' || p.status === 'approved',
  );
  const actionablePayoutTotal = actionablePayouts.reduce((sum, p) => sum + p.net_kurus, 0);
  const nextStepBar =
    m.doneKey === 'invoiced'
      ? `<div class="money-next-bar" translate="no">
           <span><strong>${esc(L('Next steps:', 'Sonraki adımlar:'))}</strong> ${esc(
             L(
               'The partner was emailed automatically. Record the e-Fatura number below if not entered yet, then verify the bank receipt once the partner notifies payment.',
               'Kuruma otomatik e-posta gönderildi. Henüz girilmediyse aşağıdan e-Fatura numarasını kaydedin; kurum ödeme bildirdiğinde bankadan doğrulayıp Ödendi işaretleyin.',
             ),
           )}</span>
           <div class="actions">
             <a class="button secondary" href="#invoices">${esc(L('Go to invoices', 'Faturalara git'))}</a>
             ${act && open.length > 0 ? `<a class="button secondary" href="#record-payment">${esc(L('Record bank receipt', 'Banka ödemesi kaydet'))}</a>` : ''}
           </div>
         </div>`
      : '';
  const moneyFlow = `<nav class="money-flow" aria-label="${attr(L('Money flow steps', 'Para akışı adımları'))}" translate="no">
    <a class="flow-step${m.uninvoiced.length > 0 ? ' is-pending' : ''}" href="#to-invoice">
      <span class="flow-num">1</span>
      <span class="flow-body">
        <strong>${esc(L('Invoice partners', 'Kurumları faturalandır'))}</strong>
        <span class="flow-meta">${lira(uninvoicedTotal)} · ${esc(`${String(uninvoicedCases)} ${L('vehicles', 'araç')}`)}</span>
      </span>
    </a>
    <span class="flow-arrow" aria-hidden="true">→</span>
    <a class="flow-step${notified.length > 0 ? ' is-alert' : open.length > 0 ? ' is-pending' : ''}" href="${notified.length > 0 ? '#payment-notices' : '#invoices'}">
      <span class="flow-num">2</span>
      <span class="flow-body">
        <strong>${esc(notified.length > 0 ? L('Verify payment notices', 'Ödeme bildirimlerini doğrula') : L('Collect invoices', 'Fatura tahsilatı'))}</strong>
        <span class="flow-meta">${notified.length > 0 ? esc(`${String(notified.length)} ${L('partner notices waiting', 'kurum bildirimi bekliyor')}`) : `${lira(openTotal)} · ${esc(`${String(open.length)} ${L('open', 'açık')}`)}`}</span>
      </span>
    </a>
    <span class="flow-arrow" aria-hidden="true">→</span>
    <a class="flow-step${act && open.length > 0 ? ' is-pending' : ''}" href="#record-payment">
      <span class="flow-num">3</span>
      <span class="flow-body">
        <strong>${esc(L('Record bank receipt', 'Banka ödemesini işle'))}</strong>
        <span class="flow-meta">${esc(open.length > 0 ? L('Only Merkez marks Paid', 'Yalnızca Merkez Ödendi yapar') : L('All open invoices paid', 'Tüm açık faturalar ödendi'))}</span>
      </span>
    </a>
    <span class="flow-arrow" aria-hidden="true">→</span>
    <a class="flow-step${actionablePayouts.length > 0 ? ' is-alert' : ''}" href="#payouts">
      <span class="flow-num">4</span>
      <span class="flow-body">
        <strong>${esc(L('Pay field agents', 'Görevlilere öde'))}</strong>
        <span class="flow-meta">${lira(actionablePayoutTotal)} · ${esc(`${String(actionablePayouts.length)} ${L('ready / approved', 'hazır / onaylı')}`)}</span>
      </span>
    </a>
  </nav>`;
  return layout(
    'Money',
    { ...nav, current: 'money' },
    `${notice(noticeText)}${nextStepBar}${pageHead({
      title: 'Money',
      lede: 'Partners are invoiced for delivered vehicles. An agent is paid after the partner’s payment is in the bank: order the payout here, send it from the bank, then record its reference.',
      actions: `<a class="button secondary" href="/money/documents" translate="no">${icon('file')}<span>${esc(L('Tax documents', 'Vergi belgeleri'))}</span></a><a class="button secondary" href="/money/ledger">Trial balance</a><a class="button secondary" href="/money/accounting" translate="no">${icon('chart')}<span>${esc(L('Accounting: the month for the accountant', 'Muhasebe: mali müşavirin ayı'))}</span></a>`,
    })}
     ${error(errorText)}
     ${canChange && !fresh ? confirmFirst('/money') : ''}
     ${moneyFlow}
     ${stats([
       stat({
         label: esc('Delivered, not invoiced'),
         value: lira(uninvoicedTotal),
         note: esc(`${String(uninvoicedCases)} vehicles`),
         tone: m.uninvoiced.length > 0 ? 'info' : 'quiet',
         href: '#to-invoice',
       }),
       stat({
         label: esc('Invoices to be paid'),
         value: lira(openTotal),
         note:
           notified.length > 0
             ? `<span translate="no">${esc(`${String(open.length)} ${L('open', 'açık')} · ${String(notified.length)} ${L('notified', 'bildirildi')}`)}</span>`
             : esc(`${String(open.length)} open`),
         tone: notified.length > 0 ? 'alert' : open.length > 0 ? 'wait' : 'quiet',
         href: notified.length > 0 ? '#payment-notices' : '#invoices',
       }),
       stat({
         label: esc('Payouts to order'),
         value: String(m.payouts.filter((p) => p.status === 'ready').length),
         tone: m.payouts.some((p) => p.status === 'ready') ? 'wait' : 'quiet',
         href: '#payouts',
       }),
       stat({
         label: esc('Payouts to send'),
         value: String(m.payouts.filter((p) => p.status === 'approved').length),
         tone: m.payouts.some((p) => p.status === 'approved') ? 'alert' : 'quiet',
         href: '#payouts',
       }),
     ])}
     ${paymentNoticesCard}
     ${
       m.uninvoiced.length > 0 && m.doneKey !== 'invoiced'
         ? card({
             id: 'to-invoice',
             title: 'To invoice',
             count: String(m.uninvoiced.length),
             flush: true,
             body: `<div class="table-wrap">${uninvoicedTable(m.uninvoiced, now, act)}</div>`,
           })
         : ''
     }
     ${card({
       id: 'invoices',
       title: `Invoices${filter ? ` · ${data(filter.legal_name)}` : ''}`,
       count: String(m.invoices.length),
       tools: partnerFilter,
       flush: true,
       body: invoices,
     })}
     ${
       m.uninvoiced.length === 0 || m.doneKey === 'invoiced'
         ? card({
             id: 'to-invoice',
             title: 'To invoice',
             count: String(m.uninvoiced.length),
             flush: true,
             body:
               m.uninvoiced.length === 0
                 ? '<p class="panel">Every delivered case is invoiced.</p>'
                 : `<div class="table-wrap">${uninvoicedTable(m.uninvoiced, now, act)}</div>`,
           })
         : ''
     }
     ${receipt ? card({ id: 'record-payment', title: 'Record a payment from a partner', body: receipt }) : ''}
     ${payouts}`,
  );
}

export function ledger(nav: Nav, rows: BalanceRow[]): string {
  const debit = rows.reduce((sum, r) => sum + r.debit_kurus, 0);
  const credit = rows.reduce((sum, r) => sum + r.credit_kurus, 0);
  const balanced = debit === credit;
  return layout(
    'Trial balance',
    { ...nav, current: 'money' },
    `${pageHead({
      above: crumbs(['<a href="/money">Money</a>', 'Trial balance']),
      title: 'Trial balance',
      lede: 'Every journal entry, by account of the Uniform Chart of Accounts (Tek Düzen Hesap Planı). Entries are never changed; a mistake is corrected by a new entry.',
    })}
     ${stats([
       stat({ label: 'Debit', value: lira(debit), tone: 'info', icon: icon('chart') }),
       stat({ label: 'Credit', value: lira(credit), tone: 'info', icon: icon('chart') }),
       stat({
         label: 'Balance',
         value: balanced ? 'Balanced' : 'Not balanced',
         tone: balanced ? 'good' : 'alert',
         icon: icon(balanced ? 'check' : 'alert'),
       }),
     ])}
     ${card({
       title: 'Trial balance',
       count: String(rows.length),
       flush: true,
       body: `<table><thead><tr><th>Account</th><th>Name</th><th class="num">Debit</th><th class="num">Credit</th><th class="num">Balance</th></tr></thead>
     <tbody>${rows
       .map(
         (r) => `<tr><td translate="no">${esc(r.code)}</td><td>${data(r.name)}</td>
           <td class="num">${lira(r.debit_kurus)}</td><td class="num">${lira(r.credit_kurus)}</td>
           <td class="num">${lira(r.debit_kurus - r.credit_kurus)}</td></tr>`,
       )
       .join('')}</tbody>
     <tfoot><tr><th colspan="2">Total</th><th class="num">${lira(debit)}</th><th class="num">${lira(credit)}</th><th class="num">${balanced ? 'Balanced' : '<span class="error">Not balanced</span>'}</th></tr></tfoot>
     </table>`,
     })}`,
  );
}

// ---- Audit ----------------------------------------------------------------------------------------

const AUDIT_DETAIL_KEYS: Record<string, [string, string]> = {
  before: ['Before', 'Önceki'],
  after: ['After', 'Sonraki'],
  reason: ['Reason', 'Gerekçe'],
  status: ['Status', 'Durum'],
  document_no: ['Doc no', 'Belge no'],
  subject: ['Subject', 'Hedef'],
  actor: ['Actor', 'Yapan'],
  from: ['From', 'Başlangıç'],
  to: ['To', 'Bitiş'],
  plate: ['Plate', 'Plaka'],
  amount: ['Amount', 'Tutar'],
  sent: ['Sent', 'Gönderildi'],
  kind: ['Kind', 'Tür'],
  company: ['Company', 'Kurum'],
  email: ['Email', 'E-posta'],
  vkn: ['VKN', 'VKN'],
  key: ['Key', 'Anahtar'],
  value: ['Value', 'Değer'],
  version: ['Version', 'Sürüm'],
  outcome: ['Outcome', 'Sonuç'],
  method: ['Method', 'Yöntem'],
  ref: ['Ref', 'Ref'],
  count: ['Count', 'Adet'],
};

const AUDIT_ACTIONS: Record<string, [string, string]> = {
  'staff.viewed': ['Viewed record', 'Kayıt görüntülendi'],
  'onboarding.invited': ['Partner invited', 'Kurum davet edildi'],
  'onboarding.claimed': ['Invitation claimed', 'Davet kabul edildi'],
  'onboarding.signed': ['Agreement signed', 'Sözleşme onaylandı'],
  'onboarding.approved': ['Partner approved', 'Kurum onaylandı'],
  'onboarding.rejected': ['Onboarding rejected', 'Katılım reddedildi'],
  'onboarding.reopened': ['Sent back for changes', 'Düzeltme istendi'],
  'onboarding.cancelled': ['Invitation cancelled', 'Davet iptal edildi'],
  'partner.updated': ['Partner updated', 'Kurum güncellendi'],
  'partner.suspended': ['Partner suspended', 'Kurum askıya alındı'],
  'partner.reactivated': ['Partner reactivated', 'Kurum yeniden etkinleştirildi'],
  'partner.prices_updated': ['Price list updated', 'Fiyat tarifesi güncellendi'],
  'agent.approved': ['Agent approved', 'Görevli onaylandı'],
  'agent.returned': ['Application returned', 'Başvuru iade edildi'],
  'agent.suspended': ['Agent suspended', 'Görevli askıya alındı'],
  'agent.banned': ['Agent banned', 'Görevli kapatıldı'],
  'agent.reinstated': ['Agent reinstated', 'Görevli yeniden etkinleştirildi'],
  'agent.erased': ['Agent data erased', 'Görevli verisi silindi'],
  'invoice.issued': ['Invoice issued', 'Fatura kesildi'],
  'invoice.numbered': ['E-invoice numbered', 'E-fatura no girildi'],
  'receipt.recorded': ['Payment recorded', 'Tahsilat işlendi'],
  'payout.ordered': ['Payout ordered', 'Ödeme talimatı verildi'],
  'payout.approved': ['Payout approved', 'Ödeme onaylandı'],
  'payout.sent': ['Payout sent', 'Ödeme gönderildi'],
  'payout.document_recorded': ['Tax document recorded', 'Vergi belgesi kaydedildi'],
  'payout.document_read': ['Tax document opened', 'Vergi belgesi görüntülendi'],
  'payout.gider_pusulasi_prepared': ['Gider pusulası prepared', 'Gider pusulası hazırlandı'],
  'payout.gider_pusulasi_mailed': ['Gider pusulası emailed', 'Gider pusulası e-postalandı'],
  'archive.opened': ['Sealed archive opened', 'Mühürlü arşiv açıldı'],
  'archive.file_opened': ['Sealed file opened', 'Mühürlü dosya açıldı'],
  'setting.changed': ['Setting changed', 'Ayar değiştirildi'],
  'dev_mode.enabled': ['Dev mode enabled', 'Geliştirme modu açıldı'],
  'dev_mode.disabled': ['Dev mode disabled', 'Geliştirme modu kapatıldı'],
};

function auditActionLabel(action: string): string {
  const exact = AUDIT_ACTIONS[action];
  if (exact) return L(exact[0], exact[1]);
  const parts = action.split('.');
  const last = parts.at(-1) ?? action;
  return last.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase());
}

/** Structured key-value chips for an audit event's detail object. */
function auditDetailChips(detail: Record<string, unknown>): string {
  const chips: string[] = [];
  for (const [key, value] of Object.entries(detail)) {
    if (value === null || value === undefined || value === '') continue;
    const shown =
      typeof value === 'boolean'
        ? L(value ? 'Yes' : 'No', value ? 'Evet' : 'Hayır')
        : typeof value === 'string' || typeof value === 'number'
          ? String(value)
          : JSON.stringify(value);
    const trimmed = shown.length > 72 ? `${shown.slice(0, 72)}…` : shown;
    const labelPair = AUDIT_DETAIL_KEYS[key];
    const keyLabel = labelPair ? L(labelPair[0], labelPair[1]) : key;
    chips.push(
      `<span class="audit-kv" translate="no"><span class="audit-k">${esc(keyLabel)}</span><span class="audit-v" translate="no" title="${attr(shown)}">${esc(trimmed)}</span></span>`,
    );
  }
  return chips.length === 0
    ? '<span class="hint">—</span>'
    : `<div class="audit-kv-list">${chips.join('')}</div>`;
}

function auditEntityBadge(raw: string): { role: string; label: string; shortId: string } {
  const idx = raw.indexOf(':');
  const prefix = idx > 0 ? raw.slice(0, idx) : raw;
  const id = idx > 0 ? raw.slice(idx + 1) : '';
  const labels: Record<string, [string, string]> = {
    staff: ['Staff', 'Personel'],
    agent: ['Agent', 'Görevli'],
    partner: ['Partner', 'Kurum'],
    onboarding: ['Onboarding', 'Katılım'],
    payout: ['Payout', 'Ödeme'],
    invoice: ['Invoice', 'Fatura'],
    receipt: ['Receipt', 'Tahsilat'],
    case: ['Case', 'Dosya'],
    claim: ['Claim', 'Üstlenme'],
    vehicle: ['Vehicle', 'Araç'],
    review: ['Review', 'İnceleme'],
    archive: ['Archive', 'Arşiv'],
    privacy: ['Privacy', 'Gizlilik'],
    breach: ['Breach', 'İhlal'],
    ticket: ['Support', 'Destek'],
    setting: ['Setting', 'Ayar'],
    audit: ['Audit', 'Denetim'],
    destruction: ['Destruction', 'İmha'],
    system: ['System', 'Sistem'],
    cron: ['Cron', 'Zamanlayıcı'],
  };
  const pair = labels[prefix];
  const shortId = id.length > 14 ? `${id.slice(0, 12)}…` : id;
  return {
    role: pair ? prefix : 'other',
    label: pair ? L(pair[0], pair[1]) : prefix,
    shortId,
  };
}

function auditWhenCell(unix: number): string {
  const locale = currentLocale() === 'tr' ? 'tr-TR' : 'en-GB';
  const d = new Date(unix * 1000);
  const datePart = d.toLocaleDateString(locale, {
    timeZone: 'Europe/Istanbul',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  const timePart = d.toLocaleTimeString(locale, {
    timeZone: 'Europe/Istanbul',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  return `<time class="audit-time" translate="no" datetime="${isoTurkey(unix)}"><span>${esc(datePart)}</span><small>${esc(timePart)}</small></time>`;
}

function auditActionTone(action: string): string {
  const a = action.toLowerCase();
  if (/approv|activ|accept|paid|sent|reinstate|confirm|close|sign/.test(a)) return 'good';
  if (/reject|ban|suspend|cancel|erase|delete|breach|refus|fail|disable/.test(a)) return 'alert';
  if (/return|reopen|update|edit|change|order|issue|remind|hold/.test(a)) return 'wait';
  return 'neutral';
}

function auditCategory(action: string): string {
  const a = action.toLowerCase();
  if (/onboarding|invit|partner/.test(a)) return 'onboarding';
  if (/invoice|receipt|payout|money|month|tax/.test(a)) return 'money';
  if (/privacy|erasure|archive|breach|hold|retention/.test(a)) return 'privacy';
  if (/agent|call|kyc|vetting/.test(a)) return 'agents';
  return 'other';
}

export function auditPage(
  nav: Nav,
  events: AuditRow[],
  nextBefore: number | null,
  filter: { subject: string; actor: string },
  errorText: string | null,
): string {
  const query = (extra: Record<string, string>) => {
    const params = new URLSearchParams();
    if (filter.subject) params.set('subject', filter.subject);
    if (filter.actor) params.set('actor', filter.actor);
    for (const [key, value] of Object.entries(extra)) params.set(key, value);
    const text = params.toString();
    return text ? `/audit?${esc(text)}` : '/audit';
  };
  const entityCell = (key: 'subject' | 'actor', raw: string) => {
    const info = auditEntityBadge(raw);
    const badgeClass = key === 'actor' ? `role-badge role-${info.role}` : 'subj-badge';
    const idHtml = info.shortId
      ? `<span class="audit-id-row"><a class="audit-id-link" href="/audit?${key}=${encodeURIComponent(raw)}" title="${attr(raw)}" translate="no">${esc(info.shortId)}</a>${copyBtn(raw)}</span>`
      : `<a class="audit-id-link" href="/audit?${key}=${encodeURIComponent(raw)}" title="${attr(raw)}" translate="no">${esc(raw)}</a>`;
    return `<div class="audit-entity"><span class="${badgeClass}" translate="no">${esc(info.label)}</span>${idHtml}</div>`;
  };
  const activeFilters =
    filter.subject || filter.actor
      ? `<div class="audit-active-bar" translate="no">
          <span class="hint">${esc(L('Active filters:', 'Etkin filtreler:'))}</span>
          ${filter.subject ? `<a class="active-chip" href="${filter.actor ? `/audit?actor=${encodeURIComponent(filter.actor)}` : '/audit'}">${esc(L('On', 'Hedef'))}: <code>${esc(filter.subject)}</code> ×</a>` : ''}
          ${filter.actor ? `<a class="active-chip" href="${filter.subject ? `/audit?subject=${encodeURIComponent(filter.subject)}` : '/audit'}">${esc(L('By', 'Yapan'))}: <code>${esc(filter.actor)}</code> ×</a>` : ''}
          <a class="link" href="/audit">${esc(L('Clear all', 'Tümünü temizle'))}</a>
        </div>`
      : '';
  const liveFilterBar =
    events.length > 0
      ? `<div class="audit-toolbar" data-audit-toolbar translate="no">
          <div class="chip-bar">
            <button type="button" class="chip is-active" data-audit-cat="all">${esc(L('All', 'Tümü'))} <span>${String(events.length)}</span></button>
            <button type="button" class="chip" data-audit-cat="onboarding">${esc(L('Onboarding & Partners', 'Katılım ve Kurumlar'))}</button>
            <button type="button" class="chip" data-audit-cat="money">${esc(L('Money', 'Para'))}</button>
            <button type="button" class="chip" data-audit-cat="agents">${esc(L('Agents', 'Görevliler'))}</button>
            <button type="button" class="chip" data-audit-cat="privacy">${esc(L('Privacy', 'Gizlilik'))}</button>
          </div>
          <label class="audit-quick-search">
            <span class="sr">${esc(L('Filter loaded events', 'Yüklü kayıtları filtrele'))}</span>
            <input type="search" data-audit-search translate="no" placeholder="${attr(L('Search action, person, target, detail…', 'İşlem, kişi, hedef veya detay ara…'))}" autocomplete="off">
          </label>
        </div>`
      : '';
  const table =
    events.length === 0
      ? `<div class="panel empty">${scene('documents')}<p>Nothing recorded here.</p></div>`
      : `${liveFilterBar}<div class="table-wrap"><table class="audit-table" data-audit-table><thead><tr><th class="col-when">When</th><th class="col-who">Who</th><th class="col-what">What</th><th class="col-on">On</th><th class="col-details">Details</th></tr></thead><tbody>${events
          .map((e) => {
            const tone = auditActionTone(e.action);
            const cat = auditCategory(e.action);
            const label = auditActionLabel(e.action);
            return `<tr data-audit-cat="${cat}" data-audit-text="${attr(`${e.actor} ${e.action} ${label} ${e.subject} ${JSON.stringify(e.detail)}`.toLowerCase())}">
              <td class="audit-when">${auditWhenCell(e.at)}</td>
              <td class="audit-actor">${entityCell('actor', e.actor)}</td>
              <td class="audit-what"><div class="audit-action-stack"><span class="audit-action tone-${tone}" translate="no">${esc(label)}</span><code class="audit-action-code" translate="no">${esc(e.action)}</code></div></td>
              <td class="audit-subject">${entityCell('subject', e.subject)}</td>
              <td class="audit-details">${auditDetailChips(e.detail)}</td>
            </tr>`;
          })
          .join('')}</tbody></table></div>`;
  return layout(
    'Audit',
    { ...nav, current: 'audit' },
    `${pageHead({
      title: 'Audit',
      lede: 'Everything done in Emanet, newest first: by staff, partners’ people, agents and the system. Nothing here can be changed or removed. Looking someone up is recorded too.',
    })}
     ${error(errorText)}
     ${card({
       body: `<form method="get" action="/audit" class="stack">
       <div class="grid2">
         <label>On (subject) <input name="subject" maxlength="120" autocomplete="off" placeholder="partner:… claim:… agent:…" value="${attr(filter.subject)}"></label>
         <label>By (actor) <input name="actor" maxlength="120" autocomplete="off" placeholder="staff:… agent:…" value="${attr(filter.actor)}"></label>
       </div>
       <div class="actions"><button type="submit">Show</button> ${filter.subject || filter.actor ? '<a class="button secondary" href="/audit">Show everything</a>' : ''}</div>
     </form>${activeFilters}`,
     })}
     ${card({
       title: 'Audit',
       count: String(events.length),
       flush: true,
       body: table,
       ...(nextBefore === null
         ? {}
         : {
             foot: `<a class="button secondary" href="${query({ before: String(nextBefore) })}">Older</a>`,
           }),
     })}`,
  );
}

// ---- Privacy --------------------------------------------------------------------------------------

const REQUEST_KIND: Record<PrivacyRequest['kind'], string> = {
  access: 'What do you hold about me?',
  erasure: 'Delete my data',
  correction: 'Correct my data',
  objection: 'Objection',
};
const SUBJECT_KIND: Record<PrivacyRequest['subject_kind'], string> = {
  agent: 'An agent',
  vehicle: 'A vehicle’s owner (through the partner)',
  contact: 'A company’s contact person',
  other: 'Someone else',
};
const ERASED_LABEL = { no: '', due: 'Being deleted', yes: 'Deleted' } as const;
const ABOUT_LABEL = {
  vehicle: 'Shows a vehicle and its plate',
  document: 'A document that can name people',
} as const;

export interface PrivacyView {
  term: string;
  found: Inventory | null;
  requests: PrivacyRequest[];
}

export function privacyPage(
  nav: Nav,
  v: PrivacyView,
  canChange: boolean,
  fresh: boolean,
  now: number,
  noticeText: string | null,
  errorText: string | null,
): string {
  const act = canChange && fresh;
  const eraseForm = (action: string, label: string) =>
    act
      ? `<form method="post" action="${action}" class="inline">
           <input type="hidden" name="q" value="${attr(v.term)}">
           <label class="sr">Reason <input name="reason" required maxlength="200" placeholder="Reason (request no.)" autocomplete="off"></label>
           <button class="secondary" type="submit">${label}</button></form>`
      : '';
  const erased = (state: 'no' | 'due' | 'yes') =>
    state === 'no'
      ? ''
      : `<span class="status ${state === 'due' ? 'due' : 'expired'}">${ERASED_LABEL[state]}</span>`;
  const f = v.found;
  const nothing = f && !f.vehicle && !f.agent && f.onboardings.length === 0;
  const vehicle = f?.vehicle
    ? `<h3>Vehicle ${plate(f.vehicle.plate)}</h3>
       <table><thead><tr><th>Partner</th><th>Their reference</th><th>Status</th><th class="num">Places with an address</th><th></th></tr></thead><tbody>${f.vehicle.cases
         .map(
           (
             c,
           ) => `<tr><td>${data(c.partner)}</td><td>${data(c.external_ref)}</td><td>${data(c.status)}</td>
             <td class="num" translate="no">${String(c.addresses)} / ${String(c.places)}</td>
             <td>${c.addresses > 0 && c.status !== 'active' && c.status !== 'pending_identity' ? eraseForm(`/privacy/cases/${attr(c.id)}/erase`, 'Erase the addresses') : ''}</td></tr>`,
         )
         .join('')}</tbody></table>
       <p class="hint">For a debtor’s data the partner is the controller: pass the request to the partner and act on its instruction. An open case’s addresses are changed or withdrawn by the partner.</p>`
    : '';
  const agent = f?.agent
    ? `<h3>Agent</h3>
       <div class="panel"><dl class="facts">
         <dt>Name</dt><dd>${f.agent.legal_name ? data(f.agent.legal_name) : '—'}</dd>
         <dt>Email</dt><dd>${f.agent.email ? data(f.agent.email) : '—'}</dd>
         <dt>Mobile</dt><dd>${f.agent.phone ? data(f.agent.phone) : '—'}</dd>
         <dt>Sightings (locations)</dt><dd translate="no">${String(f.agent.sightings)}</dd>
         <dt>Payouts</dt><dd translate="no">${String(f.agent.payouts)}</dd>
       </dl>
       <p><a href="/agents/${attr(f.agent.user_id)}">Open the agent</a></p>
       <p class="hint">An agent deletes their account themselves in their sign-in account: profile, ID hash, email, phone and the photos of claims that delivered nothing go at once. Payouts and the books stay for the legal retention period.</p></div>`
    : '';
  const evidence =
    f && f.evidence.length > 0
      ? `<h3>Photos</h3>
         <table><thead><tr><th>Kind</th><th>Personal data</th><th>Taken</th><th>Kept because</th><th></th></tr></thead><tbody>${f.evidence
           .map(
             (
               e,
             ) => `<tr><td>${EVIDENCE_LABEL[e.kind]}</td><td>${ABOUT_LABEL[e.about]}</td><td>${moment(e.created_at)}</td>
               <td>${e.delivered ? 'Proof of a delivery (commercial record)' : 'No delivery: deleted after 30 days'}</td>
               <td>${e.erased === 'no' ? eraseForm(`/privacy/evidence/${attr(e.id)}/erase`, 'Delete the file') : erased(e.erased)}</td></tr>`,
           )
           .join('')}</tbody></table>`
      : '';
  const onboardings = (f?.onboardings ?? [])
    .map(
      (o) => `<h3>${data(o.company)}</h3>
        <p>${data(o.contact_name)} · ${data(o.contact_email)} · <a href="/onboarding/${attr(o.id)}">Open the onboarding</a></p>
        ${
          o.documents.length === 0
            ? ''
            : `<table><thead><tr><th>Document</th><th>File</th><th></th></tr></thead><tbody>${o.documents
                .map(
                  (d) => `<tr><td>${data(d.kind)}</td><td>${data(d.file_name)}</td>
                    <td>${d.erased === 'no' ? eraseForm(`/privacy/documents/${attr(d.id)}/erase`, 'Delete the file') : erased(d.erased)}</td></tr>`,
                )
                .join('')}</tbody></table>`
        }`,
    )
    .join('');
  const requests =
    v.requests.length === 0
      ? '<p class="panel">No requests recorded.</p>'
      : `<table><thead><tr><th>Received</th><th>Request</th><th>How it arrived</th><th>About</th><th>Who they are</th><th>Answer by</th><th>Status</th><th>What was done</th><th></th></tr></thead><tbody>${v.requests
          .map((r) => {
            const overdue = r.status === 'open' && r.due_at < now;
            return `<tr${overdue ? ' class="late"' : ''}>
              <td>${day(r.received_at)}</td>
              <td>${REQUEST_KIND[r.kind]}</td>
              <td>${data(r.channel)}</td>
              <td><a href="/privacy?q=${encodeURIComponent(r.subject_ref)}" translate="no">${esc(r.subject_ref)}</a></td>
              <td>${SUBJECT_KIND[r.subject_kind]}</td>
              <td>${day(r.due_at)}</td>
              <td><span class="status ${overdue ? 'overdue' : r.status}">${overdue ? 'Overdue' : r.status === 'open' ? 'Open' : r.status === 'done' ? 'Answered' : r.status === 'withdrawn' ? 'Withdrawn' : 'Refused'}</span></td>
              <td>${r.outcome ? data(r.outcome) : ''}</td>
              <td>${
                r.status === 'open' &&
                canChange &&
                r.kind === 'erasure' &&
                r.subject_kind === 'agent' &&
                r.channel === 'saha'
                  ? `<a class="button" href="/agents/${attr(r.subject_ref)}/erase" translate="no">${esc(L('Carry out or refuse', 'Yerine getir ya da reddet'))}</a>`
                  : r.status === 'open' && canChange
                    ? `<form method="post" action="/privacy/requests/${attr(r.id)}/close" class="inline">
                      <label class="sr">What was done <input name="outcome" required maxlength="1000" placeholder="What was done" autocomplete="off"></label>
                      <button type="submit" name="status" value="done">Answered</button>
                      <button class="secondary" type="submit" name="status" value="refused">Refused</button></form>`
                    : ''
              }</td></tr>`;
          })
          .join('')}</tbody></table>`;
  const option = (map: Record<string, string>) =>
    Object.entries(map)
      .map(([value, label]) => `<option value="${value}">${label}</option>`)
      .join('');
  const openReqs = v.requests.filter((r) => r.status === 'open');
  const overdueReqs = openReqs.filter((r) => r.due_at < now);
  return layout(
    'Privacy',
    { ...nav, current: 'privacy' },
    `${notice(noticeText)}${pageHead({
      title: 'Privacy',
      lede: 'Find everything Emanet holds about a person, and remove what a request or the law says must go. Every search and every deletion is recorded.',
      ...(canChange
        ? {
            actions: `<span translate="no" class="page-actions-group"><a class="button secondary" href="/privacy/retention">${icon('scale')}<span>${esc(L('What is deleted when', 'Ne zaman ne silinir'))}</span></a><a class="button secondary" href="/privacy/holds">${icon('lock')}<span>${esc(L('Legal holds', 'Yasal tutma'))}</span></a><a class="button secondary" href="/privacy/archive">${icon('lock')}<span>${esc(L('Sealed archive', 'Mühürlü arşiv'))}</span></a></span>`,
          }
        : {}),
    })}
     <p class="record-links" translate="no">${esc(L('Records:', 'Kayıtlar:'))} ${
       canChange
         ? `<a href="/privacy/inventory">${esc(L('Processing inventory', 'Veri işleme envanteri'))}</a> · <a href="/privacy/destruction">${esc(L('Register of destruction', 'İmha kayıtları'))}</a> · `
         : ''
     }<a href="/privacy/breaches">${esc(L('Data breaches', 'Veri ihlalleri'))}</a></p>
     ${stats([
       stat({
         label: 'Privacy requests open',
         value: String(openReqs.length),
         tone: openReqs.length > 0 ? 'wait' : 'good',
         href: '#requests',
         icon: icon('privacy'),
       }),
       stat({
         label: 'Privacy requests overdue',
         value: String(overdueReqs.length),
         tone: overdueReqs.length > 0 ? 'alert' : 'good',
         href: '#requests',
         icon: icon('clock'),
       }),
     ])}
     ${error(errorText)}
     ${card({
       title: 'Search',
       body: `<form method="get" action="/privacy" class="inline">
         <label class="sr">Search <input name="q" required minlength="3" maxlength="254" placeholder="Plate, chassis number, agent ID or email" value="${attr(v.term)}" autocomplete="off"></label>
         <button type="submit">Search</button>
       </form>
       ${canChange && !fresh && f ? confirmFirst(`/privacy?q=${v.term}`) : ''}
       ${nothing ? '<p class="panel">Nothing is held for this.</p>' : ''}
       ${vehicle}${agent}${evidence}${onboardings}`,
     })}
     ${card({
       id: 'requests',
       title: 'Requests',
       count: String(v.requests.length),
       flush: v.requests.length > 0,
       body: `<p class="hint">Record every request the day it arrives (KVKK art. 13: answered within 30 days, free of charge).</p>
         <p class="hint" translate="no">${esc(L('An agent’s own request to be erased arrives here from Emanet Saha by itself.', 'Bir görevlinin kendi silme talebi buraya Emanet Saha’dan kendiliğinden düşer.'))}</p>
         ${requests}`,
     })}
     ${
       canChange
         ? card({
             title: 'Record a request',
             body: `<form method="post" action="/privacy/requests" class="stack">
               <div class="grid2">
                 <label>What they ask <select name="kind">${option(REQUEST_KIND)}</select></label>
                 <label>Who they are <select name="subject_kind">${option(SUBJECT_KIND)}</select></label>
                 <label>Search term for them <input name="subject_ref" required maxlength="254" placeholder="Plate, chassis number, agent ID or email" autocomplete="off"></label>
                 <label>How it arrived <input name="channel" required maxlength="60" placeholder="Email, KEP, post, partner" autocomplete="off"></label>
                 <label>Received on <input name="received_at" type="date"></label>
                 <label>Note <input name="note" maxlength="1000" autocomplete="off"></label>
               </div>
               <div><button type="submit">Record the request</button></div>
             </form>`,
           })
         : ''
     }`,
  );
}

// ---- System ---------------------------------------------------------------------------------------

/** Jobs run every 5 or 10 minutes: one silent for longer than this has stopped. */
const STALE_SECONDS = 30 * 60;

/** Places written before the list of provinces that still match nothing in it. */
function placesPanel(unmatched: UnmatchedPlace[] | null): string {
  if (unmatched === null) return '';
  if (unmatched.length === 0) {
    return `<h2>Places</h2><p class="panel">Every case place is a province and one of its districts.</p>`;
  }
  return `<h2>Places not in the list</h2>
    <p class="hint">Case places whose city isn’t one of Turkey’s 81 provinces, or whose district isn’t in that province. Other spellings are corrected once a day; these match nothing. Agents filtering by place miss them. Ask the company to send the case again with the right place.</p>
    <div class="table-wrap"><table><thead><tr><th>City</th><th>District</th><th class="num">Cases</th></tr></thead><tbody>
      ${unmatched.map((p) => `<tr><td>${data(p.city)}</td><td>${data(p.district)}</td><td class="num" translate="no">${String(p.cases)}</td></tr>`).join('')}
    </tbody></table></div>`;
}

export function systemPage(
  nav: Nav,
  o: OpsOverview,
  now: number,
  /** Case places core can't match to a province and district; null before core offers them. */
  unmatched: UnmatchedPlace[] | null = null,
  /** The audit log's seals; null before core seals. */
  seals: AuditSealCheck | null = null,
  /** Addresses mail couldn't reach; null before core records them. */
  mail: MailFailure[] | null = null,
): string {
  const why = (code: string) =>
    code === 'E_RECIPIENT_SUPPRESSED'
      ? 'Suppressed by Cloudflare (a hard bounce or a spam complaint)'
      : code;
  const mailPanel = !mail
    ? ''
    : `<h2>Email that couldn’t be sent</h2>
       ${
         mail.length
           ? `<div class="table-wrap"><table><thead><tr><th>Address</th><th>Why</th><th class="num">Times</th><th>Since</th><th>Last</th></tr></thead><tbody>${mail
               .map(
                 (m) =>
                   `<tr><td>${data(m.address)}</td><td>${esc(why(m.code))}</td><td class="num" translate="no">${String(m.failures)}</td><td>${day(m.first_at)}</td><td>${moment(m.last_at)}</td></tr>`,
               )
               .join('')}</tbody></table></div>
             <p class="hint">These people get no email from Emanet: notices, codes and replies don’t reach them. Check the address with the person (in the app, or by phone) and correct it where it is kept. If Cloudflare suppressed it and the mailbox works again, remove it under Email Sending → Suppressions in the Cloudflare dashboard. A row goes once an email gets through, or 90 days after the last failure.</p>`
           : '<p class="panel">Every recent email was accepted.</p>'
       }`;
  const sealDay = (day: string) =>
    `<span translate="no">${dateText(Date.parse(`${day}T00:00:00Z`) / 1000)}</span>`;
  const sealPanel = !seals
    ? ''
    : `<h2>Audit log seal</h2>
       ${
         seals.broken
           ? `<p class="error" role="alert">The audit log doesn’t match its seal from ${sealDay(seals.broken.day)} on: ${seals.broken.reason === 'chain' ? 'a seal is missing or doesn’t follow the one before' : seals.broken.reason === 'anchor' ? 'the seal differs from its locked copy in storage, or a copy is missing or has no seal' : 'an event of that day was changed, added or removed'}. Tell the owner, and don’t change anything in the database until it is looked at.</p>`
           : seals.latest
             ? `<p class="notice" role="status">Sealed and linked through ${sealDay(seals.latest.day)} (${data(String(seals.sealedDays))} days).</p>`
             : '<p class="panel">Nothing sealed yet. Each day is sealed an hour after it ends (UTC).</p>'
       }
       <p class="hint">Each ended day’s audit events are hashed in order and chained to the day before, so a change to an old record shows here. The last 60 days are hashed again every morning and compared with the seals’ locked copies in storage; a mismatch is also mailed as an error. On Mondays staff get the latest hash by email: keep those emails too.</p>
       ${seals.latest ? `<p class="seal-hash"><span>Latest hash</span> <code translate="no">${esc(seals.latest.hash)}</code>${copyBtn(seals.latest.hash)}</p>` : ''}`;
  const renderDiag = (diag: DiagnosticInfo, tech?: { query: string; meta: string }): string =>
    `<details class="diag-box" translate="no">
      <summary>${esc(L('Details & mitigation', 'Hata detayı ve çözüm önerileri'))}</summary>
      <div class="diag-body">
        <p class="diag-explain">${esc(diag.explanation)}</p>
        ${
          tech
            ? `<div class="diag-tech">
                 <div class="diag-meta">${tech.meta}</div>
                 <div class="diag-query"><span>${esc(L('Cloudflare Logs filter:', 'Cloudflare Logs filtresi:'))}</span> <code>${esc(tech.query)}</code>${copyBtn(tech.query)}</div>
               </div>`
            : ''
        }
        <div class="diag-steps">
          <strong>${esc(L('Suggested mitigation', 'Önerilen çözüm adımları'))}</strong>
          <ol>${diag.steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>
        </div>
        ${diag.action ? `<div class="diag-action"><a class="button secondary" href="${attr(diag.action.href)}">${esc(diag.action.label)}</a></div>` : ''}
      </div>
    </details>`;
  const jobs =
    o.heartbeats.length === 0
      ? '<p class="panel">No job has reported yet.</p>'
      : `<div class="table-wrap"><table><thead><tr><th>Job</th><th>Last ran</th><th>State</th><th>Last failure</th></tr></thead><tbody>${o.heartbeats
          .map((h) => {
            const failing = h.failed_at !== null && (h.ok_at === null || h.failed_at >= h.ok_at);
            const stale = h.ok_at === null || now - h.ok_at > STALE_SECONDS;
            const diag =
              failing || stale ? describeJobIssue(h.name, failing, stale, h.error) : null;
            return `<tr${failing || stale ? ' class="late"' : ''}><td>${data(h.name)}</td><td>${moment(h.ok_at)}</td>
              <td><span class="status ${failing ? 'failed' : stale ? 'due' : 'active'}">${failing ? 'Failing' : stale ? 'Not running' : 'Running'}</span></td>
              <td>${
                h.failed_at === null && !stale
                  ? '—'
                  : `<div class="sys-err-cell">
                      ${h.failed_at !== null ? `<div>${moment(h.failed_at)} ${h.error ? `<code class="err-code" translate="no">${esc(h.error)}</code>` : ''}</div>` : ''}
                      ${diag ? renderDiag(diag, { query: `event:"cron.${h.name.replace(/^core\./, '')}"`, meta: `<span>${esc(L('Job', 'Görev'))}: <code>${esc(h.name)}</code></span>` }) : ''}
                    </div>`
              }</td></tr>`;
          })
          .join('')}</tbody></table></div>`;
  const errorCount = o.events.filter((e) => e.level === 'error').length;
  const warnCount = o.events.filter((e) => e.level !== 'error').length;
  const eventFilters =
    o.events.length > 0
      ? `<div class="chip-bar" data-ops-filters translate="no">
          <button type="button" class="chip is-active" data-ops-level="all">${esc(L('All', 'Tümü'))} <span>${String(o.events.length)}</span></button>
          <button type="button" class="chip" data-ops-level="error">${esc(L('Errors', 'Hatalar'))} <span>${String(errorCount)}</span></button>
          <button type="button" class="chip" data-ops-level="warn">${esc(L('Warnings', 'Uyarılar'))} <span>${String(warnCount)}</span></button>
        </div>`
      : '';
  const events =
    o.events.length === 0
      ? '<p class="panel">No errors or warnings in the last 30 days.</p>'
      : `${eventFilters}<div class="table-wrap"><table data-ops-table><thead><tr><th>When</th><th>Where</th><th>Level</th><th translate="no">${esc(L('What & Details', 'Olay ve ayrıntılar'))}</th></tr></thead><tbody>${o.events
          .map((e) => {
            const diag = describeOpsEvent(e.event, e.source, e.detail);
            const utc = new Date(e.at * 1000).toISOString();
            const cfQuery = `source:"${e.source}" event:"${e.event}"`;
            const techMeta = [
              `<span>${esc(L('Event', 'Olay'))}: <code>${esc(e.event)}</code></span>`,
              `<span>${esc(L('Source', 'Kaynak'))}: <code>${esc(e.source)}</code></span>`,
              `<span>${esc(L('Raw detail', 'Ham detay'))}: <code>${esc(e.detail || '—')}</code></span>`,
              `<span>UTC: <code>${esc(utc)}</code></span>`,
              `<span>ID: <code>${esc(e.id)}</code></span>`,
            ].join('');
            return `<tr data-ops-level="${e.level === 'error' ? 'error' : 'warn'}">
              <td class="sys-when">${moment(e.at)}</td>
              <td><span class="kv-pill" translate="no">${esc(e.source)}</span></td>
              <td><span class="status ${e.level === 'error' ? 'failed' : 'pending'}">${data(e.level)}</span></td>
              <td>
                <div class="sys-err-cell">
                  <div class="sys-err-head" translate="no">
                    <strong>${esc(diag.summary)}</strong>
                    <code class="err-code">${esc(e.event)}${e.detail ? ` · ${esc(e.detail)}` : ''}</code>
                  </div>
                  ${renderDiag(diag, { query: cfQuery, meta: techMeta })}
                </div>
              </td>
            </tr>`;
          })
          .join('')}</tbody></table></div>`;
  const errors = o.last_day.filter((d) => d.level === 'error').reduce((sum, d) => sum + d.n, 0);
  const waiting =
    o.queues.oldest_review_at === null
      ? '—'
      : `${String(Math.max(0, Math.round((now - o.queues.oldest_review_at) / 3600)))} h`;
  return layout(
    'System',
    { ...nav, current: 'system' },
    `${pageHead({
      title: 'System',
      lede: 'Whether Emanet’s jobs are running and what has failed. Errors are also mailed to staff, at most once an hour. Full logs and traces are in Cloudflare (Workers → Observability), kept seven days; none of it holds personal data.',
    })}
     ${stats([
       stat({
         label: 'Errors in the last 24 hours',
         value: String(errors),
         tone: errors > 0 ? 'alert' : 'good',
         icon: icon(errors > 0 ? 'alert' : 'check'),
       }),
       stat({
         label: 'Oldest review waiting',
         value: waiting,
         tone: o.queues.oldest_review_at !== null ? 'wait' : 'quiet',
         href: '/reviews',
         icon: icon('clock'),
       }),
       stat({
         label: 'Applications waiting for you',
         value: String(o.queues.agents_waiting),
         tone: o.queues.agents_waiting > 0 ? 'wait' : 'quiet',
         href: '/agents?turn=staff',
         icon: icon('agents'),
       }),
       stat({
         label: 'Privacy requests open',
         value: String(o.queues.requests_open),
         tone:
           o.queues.requests_overdue > 0 ? 'alert' : o.queues.requests_open > 0 ? 'wait' : 'good',
         ...(o.queues.requests_overdue > 0
           ? {
               note: `<span translate="no">${esc(L(`${String(o.queues.requests_overdue)} overdue`, `${String(o.queues.requests_overdue)} gecikmiş`))}</span>`,
             }
           : {}),
         href: '/privacy',
         icon: icon('privacy'),
       }),
       stat({
         label: 'Files waiting to be deleted',
         value: String(o.queues.files_due),
         tone: o.queues.files_due > 0 ? 'info' : 'quiet',
         icon: icon('file'),
       }),
     ])}
     ${card({ title: 'Jobs', count: String(o.heartbeats.length), flush: o.heartbeats.length > 0, body: jobs })}
     ${card({ title: 'Errors and warnings', count: String(o.events.length), flush: o.events.length > 0, body: events })}
     ${mailPanel ? card({ body: mailPanel }) : ''}
     ${sealPanel ? card({ body: sealPanel }) : ''}
     ${placesPanel(unmatched) ? card({ body: placesPanel(unmatched) }) : ''}`,
  );
}
