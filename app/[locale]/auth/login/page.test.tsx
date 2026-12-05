import { beforeEach, describe, expect, it, vi } from 'vitest';
import Page from './page';

const { getIntentDisplay } = vi.hoisted(() => ({
  getIntentDisplay: vi.fn(),
}));
vi.mock('@/lib/auth/intent-display', () => ({ getIntentDisplay }));
vi.mock('next/navigation', () => ({ redirect: (path: string) => { throw new Error(path); } }));
vi.mock('@/components/login-form', () => ({ LoginForm: () => null }));

describe('opening the sign-in URL in another browser', () => {
  const intent = '71000000-0000-4000-8000-000000000001';
  beforeEach(() => {
    getIntentDisplay.mockReset().mockResolvedValue(null);
  });

  it('returns to the public event without executing the original RSVP', async () => {
    await expect(Page({ searchParams: Promise.resolve({ intent, event: '/vi/events/yoga-lily' }) }))
      .rejects.toThrow('/vi/events/yoga-lily');
  });

  it('keeps a bound RSVP on the login screen in Zalo', async () => {
    getIntentDisplay.mockResolvedValue({ label: 'Yoga', handoffPath: '/vi/events/yoga-lily' });
    await expect(Page({ searchParams: Promise.resolve({ intent, event: '/vi/events/yoga-lily' }) }))
      .resolves.toBeDefined();
  });
});
