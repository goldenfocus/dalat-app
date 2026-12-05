import { redirect } from 'next/navigation';
import { LoginForm } from '@/components/login-form';
import { authContinuation, publicEventPath } from '@/lib/auth/continuation';
import { getIntentDisplay } from '@/lib/auth/intent-display';
import { createClient } from '@/lib/supabase/server';

type Search = Record<string, string | string[] | undefined>;

export default async function Page({ searchParams }: { searchParams: Promise<Search> }) {
  const query = new URLSearchParams();
  for (const [name, value] of Object.entries(await searchParams)) {
    if (typeof value === 'string') query.set(name, value);
    else if (value?.length) query.set(name, value[0]);
  }
  const intent = query.get('intent');
  const display = await getIntentDisplay(intent ?? undefined);
  const event = publicEventPath(query.get('event'));

  // A native "Open in Safari" forwards the displayed address. Safari can
  // reopen the event and create its own RSVP intent without Zalo's cookie.
  if (intent && event && !display) redirect(event);
  if (intent || query.has('next') || query.has('redirect')) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (user && !user.is_anonymous) redirect(authContinuation(query));
  }

  return <div className="flex min-h-svh w-full items-center justify-center p-6 md:p-10">
    <div className="w-full max-w-sm space-y-6">
      {display?.label && <p className="text-center text-2xl font-semibold">{display.label}</p>}
      <LoginForm handoffPath={display?.handoffPath} />
    </div>
  </div>;
}
