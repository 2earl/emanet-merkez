import { env, exports } from 'cloudflare:workers';

export const ORIGIN = 'https://merkez.emanet.dev';
const ip = () => `198.51.100.${String(Math.floor(Math.random() * 250))}`;

/**
 * Pages are Turkish unless the reader chose English. The tests read English (the language the
 * pages are written in) unless they ask for Turkish with Accept-Language, as before.
 */
function readsEnglish(headers: Record<string, string>): Record<string, string> {
  if ((headers['Accept-Language'] ?? '').startsWith('tr')) return headers;
  const cookie = headers.Cookie ? `${headers.Cookie}; ` : '';
  return { ...headers, Cookie: `${cookie}__Host-lang=en` };
}

export function request(
  path: string,
  init: { method?: string; headers?: Record<string, string>; body?: BodyInit } = {},
): Promise<Response> {
  return exports.default.fetch(
    new Request(`${ORIGIN}${path}`, {
      method: init.method ?? 'GET',
      headers: { 'CF-Connecting-IP': ip(), ...readsEnglish(init.headers ?? {}) },
      ...(init.body === undefined ? {} : { body: init.body }),
      redirect: 'manual',
    }),
  );
}

/** A form post from our own pages. */
export function post(
  path: string,
  cookie: string,
  form: Record<string, string> = {},
  headers: Record<string, string> = {},
) {
  return request(path, {
    method: 'POST',
    headers: {
      Cookie: cookie,
      Origin: ORIGIN,
      'Content-Type': 'application/x-www-form-urlencoded',
      ...headers,
    },
    body: new URLSearchParams(form),
  });
}

const cookieFrom = (response: Response, name: string) => {
  for (const header of response.headers.getSetCookie()) {
    const [pair = ''] = header.split(';');
    if (pair.startsWith(`${name}=`)) return pair;
  }
  throw new Error(`no ${name} cookie`);
};

/** The sign-in round trip up to login's answer. */
export async function callback(uid: string, path = '/signin'): Promise<Response> {
  const start = await request(path);
  const signinCookie = cookieFrom(start, '__Host-signin');
  const location = new URL(start.headers.get('Location') ?? '');
  const state = location.searchParams.get('state') ?? '';
  const challenge = location.searchParams.get('code_challenge') ?? '';
  return request(
    `/callback?state=${encodeURIComponent(state)}&code=${encodeURIComponent(`${uid}.${challenge}`)}&iss=${encodeURIComponent('https://login.2earl.com')}`,
    { headers: { Cookie: signinCookie } },
  );
}

/** Signs in through the whole flow; `!aal2` means a fresh second factor, `!old` an hour old. */
export async function signIn(uid: string): Promise<string> {
  const response = await callback(uid);
  if (response.status !== 302) throw new Error(`callback ${String(response.status)}`);
  return cookieFrom(response, '__Host-session');
}

interface CoreTestHooks {
  testCalls(): Promise<unknown[][]>;
  testReset(): Promise<void>;
  testMovedPayout(): Promise<void>;
  /** As if the core that is live didn't have dues() yet. */
  testDuesMissing(): Promise<void>;
  testActivation(value: unknown): Promise<void>;
  testSignoffsOpen(list: string[]): Promise<void>;
  testActivateBlocked(code: string | null): Promise<void>;
  testJourney(
    agentId: string,
    phase: string | null,
    call?: { at?: number; reply?: 'confirmed' | 'another_time'; reply_note?: string },
  ): Promise<void>;
  testArchiveDue(
    files: { file_ref: string; bucket: 'evidence' | 'documents'; archive_id: string }[],
  ): Promise<void>;
  testArchiveStored(): Promise<string[]>;
  testPayoutsPending(n: number): Promise<void>;
}
export const coreHooks = () => env.CORE as unknown as CoreTestHooks;

/** The core calls of one method, without the method name. */
export async function callsOf(method: string): Promise<unknown[][]> {
  const calls = await coreHooks().testCalls();
  return calls.filter((c) => c[0] === method).map((c) => c.slice(1));
}
