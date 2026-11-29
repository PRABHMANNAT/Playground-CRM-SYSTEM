import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiJson, ApiError } from '../apps/beta-web/src/lib/api';

describe('chat session recovery', () => {
  let values: Map<string, string>; let expired: ReturnType<typeof vi.fn>;
  beforeEach(() => {
    vi.stubEnv('VITE_AUTH_MODE', 'required'); values = new Map([['orchestra_beta_access_token', 'old'], ['orchestra_beta_refresh_token', 'refresh']]); expired = vi.fn();
    vi.stubGlobal('window', { sessionStorage: { getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => values.set(key, value), removeItem: (key: string) => values.delete(key) }, dispatchEvent: expired });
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
    const error = await apiJson('/chat').catch((caught) => caught); expect(error).toBeInstanceOf(ApiError); expect(error.retryAfter).toBe(60); expect(fetcher).toHaveBeenCalledOnce(); expect(values.size).toBe(2);
  });
});
