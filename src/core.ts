import type { AttachmentInput } from './attachments';
/**
 * The contract with emanet-core's `ControlApi` entrypoint (2earl/emanet-core src/index.ts), as this
 * console uses it, and with login's StaffDirectory. The core is the source of truth.
 */

import type { SettingGroup, SettingKey, SettingUnit } from './settings-text';

export type Result<T> = { ok: true; value: T } | { ok: false; error: string; detail?: string };

export type StaffRole = 'owner' | 'admin' | 'support';
export const STAFF_ROLES: readonly StaffRole[] = ['owner', 'admin', 'support'];
/**
 * Who someone is in Merkez: a 2earl staff role, or `team` for a member of Emanet's team in login
 * (an internal organization whose members are Emanet's own staff, login DESIGN §4.35).
 */
export type MerkezRole = StaffRole | 'team';

/**
 * What a staff member may do here, from login's authorization API (2earl/login
 * docs/AUTHORIZATION.md), across 2earl: `emanet:control.review` (every staff role by default:
 * read everything, settle identity reviews), and one permission per area that can be changed:
 * partners, agents (including an agent's bank account), deliveries, money, settings and privacy.
 * "Merkez admin" (owners and admins by default) holds all of them; "Merkez finance" holds review,
 * money and deliveries. Read live on every request.
 */
export interface SavedReply {
  id: string;
  title_en: string;
  title_tr: string;
  audience: 'all' | 'agent' | 'partner';
  body: string;
  position: number;
  updated_by: string;
  updated_at: number;
}

export type Permission =
  | 'emanet:control.review'
  | 'emanet:control.partners'
  | 'emanet:control.agents'
  | 'emanet:control.deliveries'
  | 'emanet:control.money'
  | 'emanet:control.settings'
  | 'emanet:control.privacy';
export interface Authorization {
  checkMany?(query: {
    subject: { type: 'user' | 'service_account'; id: string };
    orgId?: string | null;
    evaluations: { action: string }[];
    context?: { aal2At?: number | null; ip?: string | null };
  }): Promise<{ decision: boolean }[]>;
  permissionsOf(query: {
    subject: { type: 'user' | 'service_account'; id: string };
    orgId?: string;
    context?: { aal2At?: number | null; ip?: string | null };
  }): Promise<{ permissions: string[]; roles: string[]; baseRole: string | null }>;
  /**
   * Turns Emanet on for an organization in login (login DESIGN §4.35), as the staff member who
   * approved it; login checks they hold emanet:control.partners.
   */
  enrol(query: {
    orgId: string;
    by: string;
  }): Promise<{ status: 'active' | 'suspended'; enrolled: boolean }>;
}
export const authz = (env: Env): Authorization => env.AUTHZ as unknown as Authorization;

export interface StaffDirectory {
  roleOf(userId: string): Promise<StaffRole | null>;
}
export const staff = (env: Env): StaffDirectory => env.STAFF as unknown as StaffDirectory;

export type PartnerKind = 'bank' | 'vys' | 'law_firm' | 'leasing' | 'other';
export const PARTNER_KINDS: readonly PartnerKind[] = [
  'bank',
  'vys',
  'law_firm',
  'leasing',
  'other',
];

export interface PartnerRow {
  id: string;
  org_id: string;
  kind: PartnerKind;
  legal_name: string;
  vkn: string | null;
  tax_office: string | null;
  kep_address: string | null;
  e_invoice: number;
  status: 'invited' | 'active' | 'suspended';
  reconfirm_days: number;
  /** KDV tevkifatı the partner applies to our invoices, in tenths (5 = 5/10). */
  kdv_withholding_tenths?: number;
  created_at: number;
  active_cases: number;
  delivered_cases: number;
  /** Operations contact and invoice address, from onboarding. */
  contact_email?: string | null;
  billing_email?: string | null;
  /** 1: the contact gets delivery and expiry emails. */
  mail_notices?: number;
}

export interface PriceRule {
  make?: string;
  model?: string;
  year_from?: number;
  year_to?: number;
  fee_kurus: number;
}
export interface PriceList {
  default_kurus: number;
  rules: PriceRule[];
}

export interface FieldRow {
  id: string;
  partner_id: string | null;
  entity: 'vehicle' | 'case' | 'place';
  key: string;
  label_tr: string;
  label_en: string;
  type: string;
  enum_values: string | null;
  required: number;
  visibility: string;
  deprecated_at: number | null;
}

export interface NewField {
  partnerId: string | null;
  entity: 'vehicle' | 'case' | 'place';
  key: string;
  labelTr: string;
  labelEn: string;
  type: 'text' | 'number' | 'date' | 'enum' | 'bool' | 'phone' | 'money';
  enumValues?: string[];
  required?: boolean;
  visibility?: 'partner' | 'admin' | 'agent_after_claim';
  pii?: boolean;
}

export interface AgentRow {
  user_id: string;
  status: 'applied' | 'kyc_pending' | 'active' | 'suspended' | 'banned';
  legal_name: string | null;
  city: string | null;
  phone: string | null;
  iban: string | null;
  tax_profile: string;
  /** Within the profile (emanet-core src/tax.ts); null before tax classes or for a company. */
  tax_regime?: string | null;
  vkn: string | null;
  strikes: number;
  created_at: number;
  submitted_at: number | null;
  terms_version: string | null;
  iban_verified: number;
  open_claims: number;
  deliveries: number;
  /** The address the agent proved with a code. */
  email?: string | null;
  /** 1: an ID number is on record (as a keyed hash; the number isn't kept). */
  id_given?: number;
  birth_year?: number | null;
  /** What staff asked the applicant to correct, while the application is back with them. */
  review_note?: string | null;
  address?: string | null;
  /** When the person's data was erased; nothing can be done with the account unless re-registered. */
  erased_at?: number | null;
  /** True when the agent was banned for cause (cannot re-register after erasure). */
  banned?: boolean;
  /** Number of prior sealed erasure archive records for this account. */
  previous_erasures?: number;
  requests_open?: number;
  requests_answered?: number;
  /** Where an application stands (emanet-core src/journey.ts). */
  journey?: Journey;
  call_at?: number | null;
}

export const JOURNEY_STEPS = [
  'email',
  'details',
  'documents',
  'send',
  'review',
  'call',
  'activate',
] as const;
export type JourneyStepKey = (typeof JOURNEY_STEPS)[number];
export type JourneyPhase =
  | 'email'
  | 'details'
  | 'documents'
  | 'send'
  | 'answer_requests'
  | 'review'
  | 'book_call'
  | 'reply_call'
  | 'make_call'
  | 'rebook_call'
  | 'activate'
  | 'active'
  | 'closed';

export interface Journey {
  steps: { key: JourneyStepKey; owner: 'agent' | 'staff'; state: 'done' | 'now' | 'todo' }[];
  phase: JourneyPhase;
  turn: 'agent' | 'staff' | null;
}

export interface AgentJourney extends Journey {
  call: {
    at: number | null;
    booked_at: number | null;
    reply: 'confirmed' | 'another_time' | null;
    reply_note: string | null;
    replied_at: number | null;
  };
  call_result: 'passed' | 'failed' | 'review' | null;
  requests_open: number;
  requests_answered: number;
}

/** An agent's tax class (emanet-core src/tax.ts): decides the document and the withholding. */
export type TaxClass = 'non_taxpayer' | 'esnaf_exempt' | 'commercial' | 'professional' | 'company';
export type PayoutDocumentKind = 'gider_pusulasi' | 'e_smm' | 'e_fatura';

/** A payment's tax document (emanet-core ControlApi.payoutDocument). */
export interface PayoutDocument {
  id: string;
  document_kind: PayoutDocumentKind | null;
  document_no: string | null;
  document_at: number | null;
  tax_class: TaxClass | null;
  gross_kurus: number;
  kdv_kurus: number;
  withholding_bp: number;
  withholding_basis: string | null;
  withholding_kurus: number;
  net_kurus: number;
  status: string;
  delivered_at: number;
  paid_at: number | null;
  plate: string | null;
  agent: {
    id: string;
    name: string | null;
    address: string | null;
    vkn: string | null;
    tckn: string | null;
  };
  issuer: Provider | null;
}

export interface Bi {
  en: string;
  tr: string;
}

/** What the lawyer or the accountant reviews and signs (emanet-core src/review-pack.ts). */
export interface ReviewPack {
  reviewer: 'lawyer' | 'accountant';
  steps: { key: string; title: Bi; what: Bi; href: string | null }[];
  documents: {
    key: string;
    title: Bi;
    version: string;
    sha256: string;
    final: boolean;
    sections: { title: string; paragraphs: string[] }[];
  }[];
  facts: { label: Bi; value: string }[];
  tax_classes: {
    class: TaxClass;
    document: PayoutDocumentKind;
    kdv: boolean;
    basis: string | null;
    rate_bp: number;
  }[];
  partners: { legal_name: string; kind: string; kdv_withholding_tenths: number }[];
  questions: Bi[];
  signoffs: ReadinessCheck[];
  provider: Provider | null;
}

export interface PayoutRow {
  id: string;
  agent_id: string;
  legal_name: string | null;
  case_id: string;
  gross_kurus: number;
  withholding_kurus: number;
  /** VAT on the agent's own document (agents registered for VAT). */
  kdv_kurus?: number;
  withholding_bp?: number;
  withholding_basis?: string | null;
  tax_class?: TaxClass | null;
  /** Who issues the document: Emanet (gider pusulası) or the agent (e-Fatura, e-SMM). */
  document_kind?: PayoutDocumentKind | null;
  document_no?: string | null;
  document_at?: number | null;
  document_by?: string | null;
  /** For a gider-pusulası payout: the agent's such fees in the same year, this one included. */
  year_unregistered_gross_kurus?: number | null;
  net_kurus: number;
  status: 'awaiting_receipt' | 'ready' | 'approved' | 'sent' | 'cancelled';
  ordered_by: string | null;
  approved_by: string | null;
  /** Who confirmed the delivery: they may not order this payout. */
  confirmed_by?: string | null;
  bank_ref: string | null;
  /** The IBAN fixed when the payout was first ordered: the only one it may be sent to. */
  iban?: string | null;
  /** The agent's IBAN is no longer that one, or no longer verified. */
  iban_changed?: number | boolean;
  created_at: number;
  vehicle_id?: string;
  plate?: string | null;
  /** The creditors billed for this delivery, and whether each has paid. */
  creditors?: { legal_name: string; fee_kurus: number; paid: number | boolean }[];
}

/** One physical vehicle, as staff see it: every creditor's case on it (partners never do). */
/** A vehicle's state, as the Vehicles tabs show it. */
export type VehicleState = 'custody' | 'waiting' | 'agents';

/** An address mail couldn't reach (emanet-core mail_failures). */
export interface MailFailure {
  address: string;
  code: string;
  failures: number;
  first_at: number;
  last_at: number;
}

/** The audit log's seals, as the System page shows them. */
export interface AuditSealCheck {
  latest: { day: string; hash: string; events: number } | null;
  sealedDays: number;
  recomputed: number;
  broken: { day: string; reason: 'chain' | 'events' | 'anchor' } | null;
  /** Whether the copies in R2 were compared (only on core's daily check). */
  anchored?: boolean;
}

/** One processing activity of the inventory (kişisel veri işleme envanteri), in Turkish. */
export interface InventoryEntry {
  id: string;
  activity: string;
  role: 'veri_sorumlusu' | 'veri_isleyen';
  subjects: string[];
  categories: string[];
  special: string | null;
  purposes: string[];
  grounds: string[];
  /** Questions in the legal pack that decide this entry. */
  open: string[];
  recipients: string[];
  abroad: string;
  retention: string;
  retention_days: number | null;
  destruction: string;
}

export interface DestructionRegister {
  from: number;
  to: number;
  events: {
    at: number;
    actor: string;
    action: string;
    subject: string;
    detail: Record<string, unknown>;
  }[];
  files: { bucket: string; reason: string; erased: number }[];
  files_pending: number;
  truncated: boolean;
}

export interface Breach {
  id: string;
  title: string;
  learned_at: number;
  occurred_from: number | null;
  occurred_to: number | null;
  what: string;
  data: string;
  effects: string;
  measures: string;
  board_notified_at: number | null;
  board_reference: string | null;
  delay_reason: string | null;
  subjects_notified_at: number | null;
  subjects_method: string | null;
  closed_at: number | null;
  created_by: string;
  created_at: number;
  updated_at: number;
}

export type BreachInput = Partial<
  Omit<Breach, 'id' | 'closed_at' | 'created_by' | 'created_at' | 'updated_at'>
>;

export interface VehicleRow {
  id: string;
  vin: string | null;
  make: string;
  model: string;
  year: number | null;
  colour: string | null;
  plate: string | null;
  custody_since: number | null;
  open_cases: number;
  waiting_cases: number;
  claimed: number | boolean;
  last_change: number;
}

export interface VehicleDetail {
  vehicle: VehicleRow;
  plates: { plate: string; valid_from: number; valid_to: number | null }[];
  cases: {
    id: string;
    partner_id: string;
    legal_name: string;
    external_ref: string;
    status: 'pending_identity' | 'active' | 'delivered' | 'withdrawn' | 'expired';
    fee_kurus: number;
    created_at: number;
    /** Null for a standing case (no expiry). */
    expires_at: number | null;
    standing?: number;
    delivered_at: number | null;
    closed_reason: string | null;
    review_id: string | null;
    review_kind: ReviewItem['kind'] | null;
  }[];
  claims: {
    id: string;
    agent_name: string | null;
    state: string;
    claimed_at: number;
    expires_at: number;
    closed_at: number | null;
    close_reason: string | null;
    review_id: string | null;
  }[];
  payouts: { id: string; status: PayoutRow['status']; gross_kurus: number; created_at: number }[];
}

export interface InvoiceRow {
  id: string;
  partner_id: string;
  legal_name: string;
  number: string | null;
  issued_at: number;
  net_kurus: number;
  kdv_kurus: number;
  kdv_withholding_tenths?: number;
  /** VAT the partner withholds and pays itself; total_kurus is what it pays us. */
  kdv_withheld_kurus?: number;
  total_kurus: number;
  paid_kurus: number;
  status: 'issued' | 'paid' | 'cancelled';
  cases: number;
  created_by?: string;
  payment_notice_at?: number | null;
  payment_notice_ref?: string | null;
  payment_notice_amount_kurus?: number | null;
  payment_notice_value_date?: string | null;
  payment_notice_note?: string | null;
}

export interface UninvoicedRow {
  partner_id: string;
  legal_name: string;
  cases: number;
  net_kurus: number;
  oldest_delivery: number;
}

export interface ReviewItem {
  id: string;
  kind: 'plate_conflict' | 'missing_vin' | 'delivery' | 'in_custody';
  subject_id: string;
  detail: string | Record<string, unknown>;
  created_at: number;
  /** The plate it is about: the case's, or the delivery's claimed vehicle (core reviewQueue). */
  plate?: string | null;
}

export type EvidenceKind =
  'scene' | 'police_report' | 'tow_report' | 'yediemin_receipt' | 'yediemin_vehicle';

export interface ReviewDetail {
  item: ReviewItem & { detail: Record<string, unknown> };
  /** For a vehicle in custody: since when, and the deliveries that put it there. */
  custody?: {
    since: number | null;
    deliveries: { legal_name: string; external_ref: string; delivered_at: number }[];
  };
  case?: {
    id: string;
    legal_name: string;
    external_ref: string;
    status: string;
    vehicle_snapshot: { vin: string | null; plate: string; make: string; model: string };
  };
  vehicle?: {
    id: string;
    vin: string | null;
    make: string;
    model: string;
    plate: string | null;
  } | null;
  claim?: {
    id: string;
    agent_id: string;
    agent_name: string | null;
    plate: string | null;
    make: string;
    model: string;
    vin: string | null;
    claimed_at: number;
  };
  sightings?: {
    lat: number;
    lng: number;
    accuracy_m: number | null;
    taken_at: number;
    received_at: number;
  }[];
  evidence?: {
    id: string;
    kind: EvidenceKind;
    file_ref: string;
    sha256: string;
    exif_time: number | null;
    exif_lat: number | null;
    exif_lng: number | null;
    status: string;
    created_at: number;
    /** 1: the file was deleted (a request, or its retention ended). */
    erased?: number;
  }[];
  cases?: {
    id: string;
    legal_name: string;
    external_ref: string;
    fee_kurus: number;
    icra_office: string;
    icra_file_no: string;
  }[];
  /** What to look at twice before confirming a delivery (emanet-core src/control.ts). */
  signals?: {
    seconds_to_sighting: number | null;
    nearest_place_m: number | null;
    agent_deliveries: number;
    agent_strikes: number;
  };
}

export interface KycCheck {
  kind:
    | 'email'
    | 'id_registry'
    | 'id_nfc'
    | 'liveness'
    | 'video_call'
    | 'iban'
    | 'criminal_record'
    | 'phone';
  provider: string;
  result: 'passed' | 'failed' | 'review';
  reviewed_by: string | null;
  created_at: number;
}

type Erased = 'no' | 'due' | 'yes';

/** Everything held for one search term (emanet-core src/privacy.ts). */
export interface Inventory {
  vehicle: {
    id: string;
    plate: string | null;
    vin: string | null;
    cases: {
      id: string;
      partner: string;
      external_ref: string;
      status: string;
      places: number;
      addresses: number;
    }[];
  } | null;
  agent: {
    user_id: string;
    status: string;
    legal_name: string | null;
    email: string | null;
    phone: string | null;
    sightings: number;
    payouts: number;
  } | null;
  evidence: {
    id: string;
    claim_id: string;
    kind: EvidenceKind;
    about: 'vehicle' | 'document';
    created_at: number;
    delivered: boolean;
    erased: Erased;
  }[];
  onboardings: {
    id: string;
    company: string;
    contact_name: string;
    contact_email: string;
    status: string;
    documents: { id: string; kind: string; file_name: string; erased: Erased }[];
  }[];
}

export interface PrivacyRequest {
  id: string;
  kind: 'access' | 'erasure' | 'correction' | 'objection';
  subject_kind: 'agent' | 'vehicle' | 'contact' | 'other';
  subject_ref: string;
  channel: string;
  note: string | null;
  received_at: number;
  due_at: number;
  status: 'open' | 'done' | 'refused' | 'withdrawn';
  outcome: string | null;
  closed_at: number | null;
}

export interface OpsOverview {
  events: {
    id: string;
    at: number;
    source: string;
    level: string;
    event: string;
    detail: string;
  }[];
  heartbeats: {
    name: string;
    ok_at: number | null;
    failed_at: number | null;
    error: string | null;
  }[];
  last_day: { source: string; level: string; n: number }[];
  queues: {
    oldest_review_at: number | null;
    files_due: number;
    requests_open: number;
    requests_overdue: number;
    agents_waiting: number;
  };
}

export interface AuditRow {
  id: string;
  at: number;
  actor: string;
  action: string;
  subject: string;
  detail: Record<string, unknown>;
}

export interface BalanceRow {
  code: string;
  name: string;
  debit_kurus: number;
  credit_kurus: number;
}

export type Settings = Record<SettingKey, number>;

/** One setting as the core reports it. */
export interface SettingInfo {
  key: SettingKey;
  value: number;
  default: number;
  min: number;
  max: number;
  unit: SettingUnit;
  group: SettingGroup;
  updated_by: string | null;
  updated_at: number | null;
}

export interface AgentDocument {
  id: string;
  kind:
    | 'criminal_record'
    | 'population_record'
    | 'residence_record'
    | 'driving_licence'
    | 'tax_certificate'
    | 'bank_proof'
    | 'other';
  barcode: string;
  uploaded_at: number;
  status: 'uploaded' | 'verified' | 'rejected';
  outcome: string | null;
  decided_at: number | null;
  note: string | null;
  file_ref: string | null;
  /** The request this document answers, if staff asked for it. */
  request_id?: string | null;
}

/** An active agent's request to be paid elsewhere or otherwise; null: that part stays. */
export interface PayoutChangeRow {
  id: string;
  agent_id: string;
  iban: string | null;
  tax_class: string | null;
  vkn: string | null;
  created_at: number;
  legal_name: string | null;
  current_iban: string | null;
  current_tax_class: string;
  current_vkn: string | null;
  /** Payouts ordered to the present IBAN and not sent yet: a new IBAN waits for them. */
  payouts_in_flight: number;
}

/** One thing staff asked an agent for. */
export interface AgentRequest {
  id: string;
  agent_id: string;
  kind: 'info' | 'document';
  subject: string;
  note: string;
  status: 'open' | 'answered' | 'accepted' | 'cancelled';
  answer: string | null;
  document_id: string | null;
  created_at: number;
  due_at: number;
  answered_at: number | null;
  closed_at: number | null;
}
export interface AnsweredRequest {
  id: string;
  agent_id: string;
  legal_name: string | null;
  agent_status: string;
  kind: 'info' | 'document';
  subject: string;
  answered_at: number;
}
export interface ErasureOverview {
  request: {
    id: string;
    status: 'open' | 'done' | 'refused' | 'withdrawn';
    received_at: number;
    due_at: number;
    outcome: string | null;
    closed_at: number | null;
  } | null;
  blockers: { open_claims: number; payouts_pending: number; payouts_sent: number };
}
export interface ArchiveFile {
  ref: string;
  name: string;
  type: string;
  size: number;
}
export interface ArchiveEntry {
  id: string;
  subject_kind: 'agent';
  subject_ref: string;
  request_id: string | null;
  reason: string;
  archived_by: string;
  archived_at: number;
  purge_at: number;
  purged_at: number | null;
  files: ArchiveFile[];
  files_pending: number;
  views: number;
  last_viewed_at: number | null;
}
export interface ArchiveView {
  staff_id: string;
  what: string;
  reason: string;
  viewed_at: number;
}
export interface ArchivePayload {
  subject: 'agent';
  account_id: string;
  archived_at: number;
  reason: string;
  profile: Record<string, unknown>;
  identity_checks: Record<string, unknown>[];
  documents: Record<string, unknown>[];
  acceptances: Record<string, unknown>[];
  requests: Record<string, unknown>[];
  privacy_requests: Record<string, unknown>[];
}
export interface Acceptance {
  version: string;
  sha256: string;
  locale: string;
  accepted_at: number;
  current: boolean;
}
export interface ReadinessCheck {
  key: string;
  kind: 'auto' | 'signoff';
  ok: boolean;
  version?: string;
  by?: 'lawyer' | 'accountant';
  signer?: string | null;
  signed_at?: number | null;
  signed_version?: string | null;
  note?: string | null;
}
export interface ActivationItem {
  key: 'application' | 'documents' | 'requests' | 'signoffs' | 'video_call' | 'iban';
  ok: boolean;
  blocking: boolean;
  /** signoffs: the readiness checks still open; requests: how many are unsettled. */
  detail?: string[] | number;
}
export interface ActivationChecklist {
  items: ActivationItem[];
  ready: boolean;
}
export type TicketStatus = 'open' | 'answered' | 'closed';
export type RequesterKind = 'agent' | 'partner';

/** First-answer times over the last 30 days (core `answerTimes`); category null is the whole side. */
/** A case place core can't match to a province and district (core `unmatchedPlaces`). */
export interface UnmatchedPlace {
  city: string;
  district: string;
  cases: number;
}

export interface AnswerTimes {
  kind: RequesterKind;
  category: string | null;
  opened: number;
  answered: number;
  waiting: number;
  median: number | null;
  p75: number | null;
  within_day: number | null;
  /** Answers the requester marked, and how many helped (absent before core has them). */
  rated?: number;
  helped?: number;
}

export interface TicketRow {
  id: string;
  requester_kind: RequesterKind;
  requester_ref: string;
  subject: string;
  category: string;
  status: TicketStatus;
  created_at: number;
  updated_at: number;
  first_response_at: number | null;
  closed_at: number | null;
  /** Whether the requester said the answer helped; absent before core has it. */
  rating?: 'helped' | 'not_helped' | null;
  assigned_to: string | null;
  who: string | null;
  messages: number;
}

export interface TicketMessage {
  id: string;
  author_kind: 'requester' | 'staff' | 'note';
  body: string;
  created_at: number;
  /** Older core versions send none. */
  attachments?: { id: string; name: string; content_type: string; size: number }[];
}

export interface TicketThread {
  ticket: TicketRow;
  messages: TicketMessage[];
}

export interface RetentionRow {
  key:
    | 'failed_evidence'
    | 'delivered_evidence'
    | 'abandoned_documents'
    | 'partner_documents'
    | 'agent_documents'
    | 'case_places'
    | 'archive'
    | 'support'
    | 'invitation_requests';
  days: number;
  due: number;
  held: number;
}

export interface RetentionOverview {
  rows: RetentionRow[];
  files_waiting: number;
  open_holds: number;
}

export interface Hold {
  id: string;
  subject_kind: 'agent' | 'case' | 'onboarding';
  subject_ref: string;
  reason: string;
  set_by: string;
  set_at: number;
  released_by: string | null;
  released_at: number | null;
  release_reason: string | null;
}

export interface ApprovalItem {
  key: 'agreement' | 'details' | 'documents' | 'unique_vkn' | 'signoffs' | 'four_eyes';
  ok: boolean;
  blocking: true;
  detail?: string[];
}
export interface ApprovalChecklist {
  items: ApprovalItem[];
  ready: boolean;
}
export interface Readiness {
  checks: ReadinessCheck[];
  partners_ready: boolean;
  agents_ready: boolean;
  enforced: boolean;
}
/** One tax for one period, as owed or paid (emanet-core src/dues.ts). */
export interface TaxDue {
  tax: 'withholding' | 'vat' | 'provisional';
  period: string;
  code: string;
  due: string;
  status: 'accruing' | 'due' | 'overdue' | 'paid';
  tax_kurus: number;
  stamp_kurus: number;
  total_kurus: number;
  carried_in_kurus: number;
  paid: { amount_kurus: number; paid_on: string; reference: string | null } | null;
}
/** What is owed now: taxes, and agents' fees not sent yet. */
export interface Dues {
  taxes: TaxDue[];
  totals: { tax_office_kurus: number; provisional_kurus: number; agents_kurus: number };
  agents: {
    status: 'awaiting_receipt' | 'ready' | 'approved';
    payouts: number;
    net_kurus: number;
    documents_missing: number;
  }[];
  corporate_tax_bp: number;
  payer: { name: string; tax_office: string; vkn: string } | null;
}
export interface AccountingMonth {
  month: string;
  closed: { by: string; at: number } | null;
  invoices: {
    id: string;
    number: string | null;
    issued_at: number;
    partner: string;
    vkn: string | null;
    tax_office: string | null;
    net_kurus: number;
    kdv_kurus: number;
    kdv_withholding_tenths?: number;
    kdv_withheld_kurus?: number;
    /** GİB's tevkifat code for the e-invoice (616), or null without tevkifat. */
    kdv_withholding_code?: string | null;
    total_kurus: number;
    status: string;
    cases: number;
  }[];
  receipts: {
    id: string;
    value_date: string;
    partner: string;
    amount_kurus: number;
    bank_ref: string;
    invoice_number: string | null;
  }[];
  payouts: {
    id: string;
    paid_at: number;
    agent_id: string;
    name: string | null;
    tckn: string | null;
    address: string | null;
    tax_profile: string;
    vkn: string | null;
    iban: string | null;
    gross_kurus: number;
    withholding_kurus: number;
    net_kurus: number;
    bank_ref: string | null;
    tax_class?: TaxClass | null;
    document_kind?: PayoutDocumentKind | null;
    document_no?: string | null;
    document_at?: number | null;
    kdv_kurus?: number;
    withholding_bp?: number;
    withholding_basis?: string | null;
    delivered_at?: number;
  }[];
  journal: {
    entry_id: string;
    occurred_at: number;
    kind: string;
    memo: string;
    ref_id: string | null;
    account_code: string;
    account_name: string;
    debit_kurus: number;
    credit_kurus: number;
  }[];
  totals: {
    invoiced_net: number;
    invoiced_kdv: number;
    received: number;
    paid_gross: number;
    withheld: number;
    paid_net: number;
    debit: number;
    credit: number;
  };
  withholding: {
    tax_profile: string;
    payouts: number;
    gross_kurus: number;
    withheld_kurus: number;
  }[];
  incomplete: { agent_id: string; name: string | null; missing: string[] }[];
  /** The withholding return: fees credited in the month (hesaben ödeme), by article and rate. */
  muhtasar?: {
    due: string;
    rows: {
      basis: string;
      tax_class: string;
      rate_bp: number;
      payouts: number;
      gross_kurus: number;
      withheld_kurus: number;
    }[];
    withheld_kurus: number;
  };
  kdv?: {
    /** When the KDV-1 return is due (28th of next month, next working day). Newer cores. */
    due?: string;
    sales_base_kurus: number;
    sales_kdv_kurus: number;
    withheld_by_buyers_kurus: number;
    sales_kdv_due_kurus: number;
    purchase_kdv_kurus: number;
    /** This month alone: VAT to pay, or the excess carried to next month. Newer cores. */
    payable_kurus?: number;
    carried_forward_kurus?: number;
  };
  /** Payouts waiting for the agent's own e-Fatura or e-SMM. */
  documents_missing?: {
    id: string;
    agent_id: string;
    name: string | null;
    document_kind: string;
    net_kurus: number;
    delivered_at: number;
  }[];
}

export type QueueKey = 'delivery' | 'identity' | 'agents' | 'onboarding' | 'privacy' | 'invoicing';

/** One of the queues staff work through, measured against its service level. */
export interface Queue {
  key: QueueKey;
  open: number;
  oldest_at: number | null;
  overdue: number;
  due_soon: number;
  limit_seconds: number;
}

/** What staff tick before a delivery is confirmed (emanet-core's DELIVERY_CHECKS). */
export const DELIVERY_CHECKS = [
  'plate_matches',
  'custody_receipt',
  'place_plausible',
  'photos_original',
] as const;

export interface PayoutRule {
  share_bp?: number;
  fixed_kurus?: number;
  min_kurus?: number;
  max_kurus?: number;
}

/** emanet-core's ControlApi, reached over the CORE Service Binding. */
// ---- Onboarding (2earl/emanet-core src/onboarding.ts) ----------------------------------------

export type OnboardingStatus =
  'invited' | 'in_progress' | 'signed' | 'approved' | 'rejected' | 'cancelled' | 'expired';
export const ONBOARDING_STATUSES: readonly OnboardingStatus[] = [
  'signed',
  'in_progress',
  'invited',
  'approved',
  'rejected',
  'cancelled',
  'expired',
];

export type DocumentKind =
  'signed_contract' | 'signature_circular' | 'tax_certificate' | 'trade_registry' | 'other';
export const REQUIRED_DOCUMENTS: readonly DocumentKind[] = [
  'signature_circular',
  'tax_certificate',
];

export interface OnboardingRow {
  id: string;
  kind: PartnerKind;
  company: string;
  legal_name: string | null;
  contact_name: string;
  contact_email: string;
  locale: 'tr' | 'en';
  status: OnboardingStatus;
  invited_by: string;
  invited_at: number;
  sent_at: number;
  expires_at: number;
  signed_at: number | null;
  decided_at: number | null;
  partner_id: string | null;
  updated_at: number;
  /** Where it stands, step by step, and whose move it is (emanet-core src/company-journey.ts). */
  journey?: CompanyJourney;
}

export type CompanyStepKey = 'invite' | 'org' | 'details' | 'documents' | 'agreement' | 'approve';
export type CompanyPhase =
  | 'open_link'
  | 'org'
  | 'details'
  | 'documents'
  | 'agreement'
  | 'agreement_waits'
  | 'approve'
  | 'active'
  | 'closed';
export interface CompanyJourney {
  steps: { key: CompanyStepKey; owner: 'company' | 'staff'; state: 'done' | 'now' | 'todo' }[];
  phase: CompanyPhase;
  turn: 'company' | 'staff' | null;
}

export interface CompanyDetails {
  legalName: string;
  address: string;
  taxOffice: string;
  vkn: string;
  mersis: string | null;
  kep: string | null;
  signatoryName: string;
  signatoryTitle: string;
  billingEmail: string;
  operationsName: string;
  operationsEmail: string;
  operationsPhone: string;
  eInvoice: boolean;
}

export interface OnboardingDocument {
  id: string;
  kind: DocumentKind;
  file_ref: string;
  sha256: string;
  file_name: string;
  content_type: string;
  size: number;
  uploaded_by: string;
  uploaded_at: number;
}

export interface OnboardingDetail extends Omit<OnboardingRow, 'legal_name'> {
  price_list: PriceList | null;
  reconfirm_days: number;
  note: string | null;
  claimed_by: string | null;
  org_id: string | null;
  details: CompanyDetails | null;
  contract_version: string | null;
  contract_sha256: string | null;
  contract_text: string | null;
  signer_name: string | null;
  signer_title: string | null;
  decision_reason: string | null;
  documents: OnboardingDocument[];
  /** Every acceptance, oldest first, including ones cleared by a send-back. */
  acceptances?: {
    contract_version: string;
    contract_sha256: string;
    signer_name: string;
    signer_title: string;
    signer_ip: string | null;
    signed_at: number;
  }[];
}

export interface Invitation {
  company: string;
  kind: PartnerKind;
  contactName: string;
  contactEmail: string;
  locale: 'tr' | 'en';
  priceList: PriceList;
  reconfirmDays?: number;
  note?: string;
}

export type RequestStatus = 'new' | 'invited' | 'declined';
export const REQUEST_STATUSES: readonly RequestStatus[] = ['new', 'invited', 'declined'];
export type RequestVolume = 'small' | 'medium' | 'large';

/** Someone without an organization asking to join (emanet-core src/invitation-requests.ts). */
export interface InvitationRequest {
  id: string;
  user_id: string;
  company: string;
  kind: PartnerKind;
  contact_name: string;
  contact_email: string;
  phone: string | null;
  job_title: string | null;
  volume: RequestVolume | null;
  message: string | null;
  locale: 'tr' | 'en';
  status: RequestStatus;
  handled_by: string | null;
  handled_at: number | null;
  staff_note: string | null;
  onboarding_id: string | null;
  created_at: number;
}

/** What a request may duplicate (emanet-core src/invitation-requests.ts RequestMatches). */
export interface RequestMatches {
  partners: { id: string; legal_name: string; status: string }[];
  onboardings: { id: string; company: string; status: string }[];
  earlier: number;
}

/** Where mail to a 2earl team goes (emanet-core src/mail-routes.ts). */
export interface MailRouteView {
  key: 'invitation_requests';
  address: string;
  default: string;
  updated_by: string | null;
  updated_at: number | null;
}

/** 2earl's own company details, as the agreement names it (emanet-core src/provider.ts). */
export interface Provider {
  name: string;
  address: string;
  taxOffice: string;
  vkn: string;
  mersis: string;
  kep: string;
  email: string;
}
export interface ProviderRecord {
  details: Provider;
  updated_by: string;
  updated_at: number;
}

export interface ControlApi {
  /** An unexpected error: a route pattern and an error's name, for staff's System page. */
  reportError(event: string, detail: string): Promise<void>;
  /** Records that a staff member opened a document or evidence (personal data). */
  recordView(staffId: string, subject: string, what: string): Promise<Result<null>>;
  provider(): Promise<Result<ProviderRecord | null>>;
  setPartnerNotices(staffId: string, partnerId: string, on: boolean): Promise<Result<null>>;
  setProvider(staffId: string, input: Record<string, unknown>): Promise<Result<Provider>>;
  inviteCompany(
    staffId: string,
    input: Invitation,
    requestId?: string,
  ): Promise<Result<{ id: string; emailed: boolean }>>;
  invitationRequests(status: RequestStatus | null): Promise<Result<InvitationRequest[]>>;
  invitationRequest(id: string): Promise<Result<InvitationRequest & { matches?: RequestMatches }>>;
  declineInvitationRequest(
    staffId: string,
    id: string,
    input: { note?: string; tell?: boolean },
  ): Promise<Result<null>>;
  mailRoutes(): Promise<Result<MailRouteView[]>>;
  setMailRoute(staffId: string, key: string, address: string): Promise<Result<null>>;
  onboardings(status: OnboardingStatus | null): Promise<Result<OnboardingRow[]>>;
  onboarding(id: string): Promise<Result<OnboardingDetail>>;
  resendInvitation(staffId: string, id: string): Promise<Result<{ emailed: boolean }>>;
  cancelOnboarding(staffId: string, id: string, reason: string): Promise<Result<null>>;
  returnOnboarding(
    staffId: string,
    id: string,
    reason: string,
  ): Promise<Result<{ emailed: boolean }>>;
  approveOnboarding(
    staffId: string,
    id: string,
  ): Promise<Result<{ partnerId: string; emailed: boolean }>>;
  rejectOnboarding(
    staffId: string,
    id: string,
    reason: string,
  ): Promise<Result<{ emailed: boolean }>>;

  partners(): Promise<Result<PartnerRow[]>>;
  partner(id: string): Promise<
    Result<{
      partner: PartnerRow;
      priceList: PriceList | null;
      priceListFrom: number | null;
      fields: FieldRow[];
    }>
  >;
  updatePartner(
    staffId: string,
    partnerId: string,
    input: {
      legalName: string;
      vkn: string | null;
      taxOffice: string | null;
      kepAddress: string | null;
      eInvoice: boolean;
      reconfirmDays: number;
      kdvWithholdingTenths?: number;
    },
  ): Promise<Result<null>>;
  setPartnerStatus(
    staffId: string,
    partnerId: string,
    status: PartnerRow['status'],
  ): Promise<Result<null>>;
  setPriceList(
    staffId: string,
    partnerId: string,
    list: unknown,
    validFrom?: number,
  ): Promise<Result<PriceList>>;
  defineField(staffId: string, field: NewField): Promise<Result<null>>;
  deprecateField(staffId: string, fieldId: string): Promise<Result<null>>;
  settings(): Promise<Result<Settings>>;
  setSetting(staffId: string, key: keyof Settings, value: number): Promise<Result<null>>;
  payoutRule(): Promise<Result<{ rule: PayoutRule; valid_from: number } | null>>;
  setPayoutRule(staffId: string, rule: unknown, validFrom?: number): Promise<Result<null>>;
  agents(status: string | null): Promise<Result<AgentRow[]>>;
  setAgentStatus(
    staffId: string,
    agentId: string,
    status: AgentRow['status'],
    reason: string,
  ): Promise<Result<null>>;
  /** Verifies only the IBAN the staff member checked: iban_changed if the agent changed it since. */
  verifyIban(staffId: string, agentId: string, iban: string): Promise<Result<null>>;
  /** Changes of IBAN or tax details agents asked for, still to decide; null: everyone's. */
  payoutChanges(agentId: string | null): Promise<Result<PayoutChangeRow[]>>;
  /** Approving a new IBAN says staff checked whose it is; a refusal needs a note (5–300). */
  decidePayoutChange(
    staffId: string,
    changeId: string,
    decision: { approve: boolean; note?: string },
  ): Promise<Result<unknown>>;
  reviewQueue(limit?: number): Promise<Result<ReviewItem[]>>;
  review(id: string): Promise<Result<ReviewDetail>>;
  resolveIdentity(
    staffId: string,
    reviewId: string,
    decision:
      { action: 'accept'; vin?: string; reason?: string } | { action: 'reject'; reason: string },
  ): Promise<Result<{ case_status: string }>>;
  /** Vehicles by plate or chassis number; with no query, the most recently changed. */
  /** Who looked is recorded (a plate is personal data). */
  vehicles(
    staffId: string,
    query?: string,
    state?: VehicleState | null,
  ): Promise<Result<VehicleRow[]>>;
  /** How many vehicles are in custody, waiting for staff, and with agents. */
  vehicleCounts(): Promise<Result<Record<VehicleState, number>>>;
  vehicle(staffId: string, vehicleId: string): Promise<Result<VehicleDetail>>;
  /** The vehicle has left the custodian car park: its waiting cases go to agents. */
  releaseCustody(
    staffId: string,
    vehicleId: string,
    reason: string,
  ): Promise<Result<{ cases: number }>>;
  confirmDelivery(
    staffId: string,
    claimId: string,
    checks?: string[],
  ): Promise<
    Result<{ cases: string[]; payout: { id: string; gross_kurus: number; net_kurus: number } }>
  >;
  rejectDelivery(
    staffId: string,
    claimId: string,
    input: { reason: string; strike: boolean },
  ): Promise<Result<{ strikes: number }>>;
  uninvoiced(): Promise<Result<UninvoicedRow[]>>;
  invoices(partnerId: string | null): Promise<Result<InvoiceRow[]>>;
  setInvoiceNumber(
    staffId: string,
    invoiceId: string,
    input: { number: string; uuid?: string | null },
  ): Promise<Result<null>>;
  kycChecks(agentId: string): Promise<Result<KycCheck[]>>;
  activationChecklist(agentId: string): Promise<Result<ActivationChecklist>>;
  approvalChecklist(staffId: string, onboardingId: string): Promise<Result<ApprovalChecklist>>;
  recordVideoCall(
    staffId: string,
    agentId: string,
    passed: boolean,
    activate?: boolean,
    ibanSeen?: boolean,
  ): Promise<Result<{ activated: boolean; blocked: string | null }>>;
  agentJourney(agentId: string): Promise<Result<AgentJourney>>;
  bookCall(staffId: string, agentId: string, callAt: number): Promise<Result<{ at: number }>>;
  privacySearch(staffId: string, term: string): Promise<Result<Inventory>>;
  eraseEvidence(staffId: string, evidenceId: string, reason: string): Promise<Result<null>>;
  eraseDocument(staffId: string, documentId: string, reason: string): Promise<Result<null>>;
  redactCasePlaces(
    staffId: string,
    caseId: string,
    reason: string,
  ): Promise<Result<{ places: number }>>;
  privacyRequests(): Promise<Result<PrivacyRequest[]>>;
  openPrivacyRequest(
    staffId: string,
    input: {
      kind: string;
      subjectKind: string;
      subjectRef: string;
      channel: string;
      note?: string;
      receivedAt?: number;
    },
  ): Promise<Result<{ id: string; due_at: number }>>;
  closePrivacyRequest(
    staffId: string,
    requestId: string,
    input: { status: string; outcome: string },
  ): Promise<Result<null>>;
  filesDue(
    limit?: number,
  ): Promise<Result<{ file_ref: string; bucket: 'evidence' | 'documents' }[]>>;
  filesErased(refs: string[]): Promise<Result<{ erased: number }>>;
  /** Files to seal into an archive and move, never to delete outright. */
  archiveFilesDue(
    limit?: number,
  ): Promise<Result<{ file_ref: string; bucket: 'evidence' | 'documents'; archive_id: string }[]>>;
  sealArchiveFile(
    archiveId: string,
    fileRef: string,
    bytes: ArrayBuffer,
  ): Promise<Result<Uint8Array>>;
  archiveFileStored(
    archiveId: string,
    fileRef: string,
    stored: { ref: string; type: string; size: number },
  ): Promise<Result<null>>;
  askAgent(
    staffId: string,
    agentId: string,
    asks: { kind: string; subject: string; note: string }[],
  ): Promise<Result<{ ids: string[]; returned: boolean }>>;
  agentRequests(agentId: string): Promise<Result<AgentRequest[]>>;
  settleAgentRequest(
    staffId: string,
    requestId: string,
    status: string,
  ): Promise<Result<{ agent_id: string }>>;
  askAgentAgain(
    staffId: string,
    requestId: string,
    note: string,
  ): Promise<Result<{ agent_id: string }>>;
  answeredRequests(): Promise<Result<AnsweredRequest[]>>;
  erasureOverview(agentId: string): Promise<Result<ErasureOverview>>;
  eraseAgent(
    staffId: string,
    agentId: string,
    input: { reason: string; requestId?: string },
  ): Promise<Result<{ archive_id: string | null }>>;
  refuseErasure(
    staffId: string,
    requestId: string,
    reason: string,
  ): Promise<Result<{ agent_id: string }>>;
  archives(term?: string): Promise<Result<ArchiveEntry[]>>;
  holds(): Promise<Result<Hold[]>>;
  retentionOverview(): Promise<Result<RetentionOverview>>;
  supportTickets(filter: {
    status?: TicketStatus | 'active';
    kind?: RequesterKind;
    mine?: string;
  }): Promise<Result<TicketRow[]>>;
  supportTicket(ticketId: string): Promise<Result<TicketThread>>;
  supportTimes(): Promise<Result<AnswerTimes[]>>;
  unmatchedPlaces(): Promise<Result<UnmatchedPlace[]>>;
  supportReply(
    staffId: string,
    ticketId: string,
    body: string,
    note?: boolean,
    attachments?: AttachmentInput[],
  ): Promise<Result<null>>;
  supportAttachment(
    ticketId: string,
    attachmentId: string,
  ): Promise<Result<{ file_ref: string; name: string; content_type: string }>>;
  supportAssign(staffId: string, ticketId: string, to: string | null): Promise<Result<null>>;
  supportReplies(): Promise<Result<SavedReply[]>>;
  saveSupportReply(
    staffId: string,
    input: {
      id?: string;
      title_en: string;
      title_tr: string;
      audience: string;
      body: string;
      position?: number;
    },
  ): Promise<Result<{ id: string }>>;
  deleteSupportReply(staffId: string, replyId: string): Promise<Result<null>>;
  supportClose(staffId: string, ticketId: string, closed: boolean): Promise<Result<null>>;
  placeHold(
    staffId: string,
    kind: string,
    ref: string,
    reason: string,
  ): Promise<Result<{ id: string }>>;
  releaseHold(staffId: string, holdId: string, reason: string): Promise<Result<null>>;
  archiveViews(archiveId: string): Promise<Result<ArchiveView[]>>;
  openArchive(
    staffId: string,
    archiveId: string,
    reason: string,
  ): Promise<Result<{ entry: ArchiveEntry; payload: ArchivePayload }>>;
  archiveHasFile(archiveId: string, ref: string): Promise<Result<boolean>>;
  openArchiveFile(
    staffId: string,
    archiveId: string,
    ref: string,
    reason: string,
    bytes: ArrayBuffer,
  ): Promise<Result<{ name: string; type: string; bytes: Uint8Array }>>;
  ops(): Promise<Result<OpsOverview>>;
  /** The audit log's daily seals: the latest, and whether each links to the one before. */
  auditSeals(): Promise<Result<AuditSealCheck>>;
  /** Addresses mail couldn't reach lately, most recent first. */
  mailFailures(): Promise<Result<MailFailure[]>>;
  processingInventory(): Promise<Result<{ entries: InventoryEntry[]; measures: string[] }>>;
  destructionRegister(
    staffId: string,
    from: number,
    to: number,
  ): Promise<Result<DestructionRegister>>;
  breaches(): Promise<Result<Breach[]>>;
  breach(id: string): Promise<Result<Breach>>;
  recordBreach(staffId: string, input: BreachInput): Promise<Result<{ id: string }>>;
  updateBreach(
    staffId: string,
    id: string,
    input: BreachInput & { close?: boolean },
  ): Promise<Result<Breach>>;
  /** The work waiting for staff, each queue against its service level. */
  queues(): Promise<Result<Queue[]>>;
  agentDocuments(agentId: string): Promise<Result<AgentDocument[]>>;
  agentAcceptance(agentId: string): Promise<Result<Acceptance | null>>;
  documentFile(
    staffId: string,
    documentId: string,
  ): Promise<Result<{ file_ref: string; agent_id: string; kind: string }>>;
  decideDocument(
    staffId: string,
    documentId: string,
    input: { outcome: string; note?: string },
  ): Promise<Result<{ agent_id: string }>>;
  readiness(): Promise<Result<Readiness>>;
  signOff(
    staffId: string,
    key: string,
    input: { signer: string; note?: string },
  ): Promise<Result<null>>;
  withdrawSignoff(staffId: string, key: string): Promise<Result<null>>;
  accountingMonths(): Promise<Result<{ month: string; entries: number; closed: boolean }[]>>;
  accountingMonth(staffId: string, month: string): Promise<Result<AccountingMonth>>;
  closeMonth(staffId: string, month: string): Promise<Result<null>>;
  dues(): Promise<Result<Dues>>;
  recordTaxPayment(
    staffId: string,
    input: {
      tax: string;
      period: string;
      amount_kurus: number;
      paid_on: string;
      reference?: string;
    },
  ): Promise<Result<null>>;
  removeTaxPayment(staffId: string, tax: string, period: string): Promise<Result<null>>;
  /** Every setting with its value, default, range, unit, group and last change. */
  settingsInfo(): Promise<Result<SettingInfo[]>>;
  devMode(): Promise<Result<{ active: boolean; until: number | null }>>;
  setDevMode(
    staffId: string,
    on: boolean,
  ): Promise<Result<{ active: boolean; until: number | null }>>;
  resetSetting(staffId: string, key: keyof Settings): Promise<Result<null>>;
  /** Sends a waiting application back to the applicant with what to correct. */
  returnApplication(staffId: string, agentId: string, reason: string): Promise<Result<null>>;
  heartbeat(name: string, error: string | null): Promise<void>;
  audit(
    staffId: string,
    query: { subject?: string; actor?: string; before?: number; limit?: number },
  ): Promise<Result<{ events: AuditRow[]; next_before: number | null }>>;
  issueInvoice(
    staffId: string,
    partnerId: string,
    input?: { number?: string | null; uuid?: string | null },
  ): Promise<Result<{ id: string; number?: string | null; total_kurus: number }>>;
  recordReceipt(
    staffId: string,
    receipt: {
      partnerId: string;
      invoiceId?: string;
      amountKurus: number;
      valueDate: string;
      bankRef: string;
      source: 'manual' | 'statement' | 'bank_api';
    },
  ): Promise<Result<{ id: string; invoice_paid: boolean }>>;
  payouts(status: string | null): Promise<Result<PayoutRow[]>>;
  orderPayout(staffId: string, payoutId: string): Promise<Result<{ status: 'ready' | 'approved' }>>;
  markPayoutSent(staffId: string, payoutId: string, bankRef: string): Promise<Result<null>>;
  /** The agent's e-Fatura or e-SMM for a payment, entered by staff. */
  recordPayoutDocument(
    staffId: string,
    payoutId: string,
    input: { number: string; date: string },
  ): Promise<Result<{ document_no: string; document_at: number }>>;
  /** A payment's tax document; for a gider pusulası with the ID number (recorded). */
  payoutDocument(staffId: string, payoutId: string): Promise<Result<PayoutDocument>>;
  /** Prepares (assigns GP number if needed) and emails the gider pusulası to the agent. */
  sendGiderPusulasi(
    staffId: string,
    payoutId: string,
  ): Promise<Result<{ document_no: string; sent: boolean }>>;
  reviewPack(reviewer: string): Promise<Result<ReviewPack>>;
  trialBalance(): Promise<Result<BalanceRow[]>>;
}

export const core = (env: Env): ControlApi => env.CORE as unknown as ControlApi;
