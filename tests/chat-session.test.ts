import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiJson, ApiError, BROWSER_SESSION_KEY, logout, restoreSession } from '../apps/beta-web/src/lib/api.js';

describe('chat session recovery', () => {
  let values: Map<string, string>; let browser: Map<string, string>; let expired: ReturnType<typeof vi.fn>;
  beforeEach(() => {
    vi.stubEnv('VITE_AUTH_MODE', 'required'); values = new Map([['orchestra_beta_access_token', 'old'], ['orchestra_beta_refresh_token', 'refresh']]); expired = vi.fn();
    browser = new Map();
    const storage = (map: Map<string, string>) => ({ getItem: (key: string) => map.get(key) ?? null, setItem: (key: string, value: string) => map.set(key, value), removeItem: (key: string) => map.delete(key) });
    vi.stubGlobal('window', { sessionStorage: storage(values), localStorage: storage(browser), dispatchEvent: expired });
  });
  afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });
  it('shares one refresh across simultaneous requests', async () => {
    let refreshes = 0;
    vi.stubGlobal('fetch', vi.fn(async (path: string, options: RequestInit) => {
      if (path.endsWith('/auth/refresh')) { refreshes++; await new Promise((resolve) => setTimeout(resolve, 10)); return Response.json({ data: { accessToken: 'new', refreshToken: 'next' } }); }
      return (options.headers as Record<string,string>).Authorization === 'Bearer new' ? Response.json({ data: 'ready' }) : Response.json({ error: { message: 'Expired' } }, { status: 401 });
    }));
    expect(await Promise.all([apiJson('/one'), apiJson('/two'), apiJson('/three')])).toEqual(['ready', 'ready', 'ready']); expect(refreshes).toBe(1); expect(expired).not.toHaveBeenCalled();
  });
  it('clears rejected refresh credentials and signals login once', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ error: { message: 'Refresh token expired' } }, { status: 401 })));
    await expect(apiJson('/chat')).rejects.toThrow('Refresh token expired'); expect(values.size).toBe(0); expect(expired).toHaveBeenCalledOnce();
  });
  it('preserves Retry-After without refreshing a rate-limited request', async () => {
    const fetcher = vi.fn(async () => Response.json({ error: { message: 'Wait' } }, { status: 429, headers: { 'Retry-After': '60' } })); vi.stubGlobal('fetch', fetcher);
    const error = await apiJson('/chat').catch((caught) => caught); expect(error).toBeInstanceOf(ApiError); expect((error as ApiError).retryAfter).toBe(60); expect(fetcher).toHaveBeenCalledOnce(); expect(values.size).toBe(2);
  });
  it('restores a browser session with empty tab storage and stores only the access token', async () => {
    values.clear();
    const fetcher = vi.fn(async () => Response.json({ data: { accessToken: 'new' } }));
    vi.stubGlobal('fetch', fetcher);
    expect(await restoreSession()).toBe(true);
    expect(fetcher).toHaveBeenCalledWith('/v1/auth/refresh', expect.objectContaining({ body: '{}', credentials: 'same-origin', headers: expect.objectContaining({ 'X-Playground-Session': 'browser' }) }));
    expect([...values]).toEqual([['orchestra_beta_access_token', 'new']]);
  });
  it('can retry a temporary restore failure without treating it as expired', async () => {
    values.clear();
    const fetcher = vi.fn().mockRejectedValueOnce(new TypeError('Network error')).mockResolvedValueOnce(Response.json({ data: { accessToken: 'new' } }));
    vi.stubGlobal('fetch', fetcher);
    await expect(restoreSession()).rejects.toThrow('Network error');
    expect(expired).not.toHaveBeenCalled();
    expect(await restoreSession()).toBe(true);
  });
  it('honors explicit sign-out locally even when revocation cannot reach the server', async () => {
    const fetcher = vi.fn().mockRejectedValue(new TypeError('Disconnected'));
    vi.stubGlobal('fetch', fetcher);
    await expect(logout()).rejects.toThrow('Disconnected');
    expect(browser.get(BROWSER_SESSION_KEY)).toBe('signed-out');
    expect(values.size).toBe(0);
    expect(await restoreSession()).toBe(false);
    expect(fetcher).toHaveBeenCalledOnce();
  });
});
