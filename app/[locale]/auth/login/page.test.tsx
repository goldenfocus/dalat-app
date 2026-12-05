import { beforeEach, describe, expect, it, vi } from 'vitest';
import Page from './page';

const { getIntentDisplay, getUser } = vi.hoisted(() => ({
  getIntentDisplay: vi.fn(),
  getUser: vi.fn(),
}));
vi.mock('@/lib/auth/intent-display', () => ({ getIntentDisplay }));
vi.mock('@/lib/supabase/server', () => ({ createClient: async () => ({ auth: { getUser } }) }));
vi.mock('next/navigation', () => ({ redirect: (path: string) => { throw new Error(path); } }));
vi.mock('@/components/login-form', () => ({ LoginForm: () => null }));

describe('opening the sign-in URL in another browser', () => {
  const intent = '71000000-0000-4000-8000-000000000001';
  beforeEach(() => {
    getIntentDisplay.mockReset().mockResolvedValue(null);
    getUser.mockReset().mockResolvedValue({ data: { user: null } });
  });

  it('returns to the public event without executing the original RSVP', async () => {
    await expect(Page({ searchParams: Promise.resolve({ intent, event: '/vi/events/yoga-lily' }) }))
      .rejects.toThrow('/vi/events/yoga-lily');
    expect(getUser).not.toHaveBeenCalled();
  });

  it('keeps a bound RSVP on the login screen in Zalo', async () => {
    getIntentDisplay.mockResolvedValue({ label: 'Yoga', handoffPath: '/vi/events/yoga-lily' });
    await expect(Page({ searchParams: Promise.resolve({ intent, event: '/vi/events/yoga-lily' }) }))
      .resolves.toBeDefined();
  });

  it('resumes the exact scanned door when Safari is already signed in', async () => {
    getUser.mockResolvedValue({ data: { user: { id: 'existing' } } });
    const next = '/vi/events/yoga-lily/arrive?door=fixture';
    await expect(Page({ searchParams: Promise.resolve({ next }) }))
      .rejects.toThrow('/auth/continue?next=' + encodeURIComponent(next));
  });
});
